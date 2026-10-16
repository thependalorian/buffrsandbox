import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Query, Module, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';
import { createTenantMiddleware, restrictedAccess } from '@buffrsandbox/auth';
import { matchBasis, normaliseName } from './matching';

/**
 * Financial intelligence (AML/CFT) sandbox tooling. Owns fi_* (0078).
 *  - Sanctions screening against a SYNTHETIC fixture list only.
 *  - Suspicious transaction report (STR) drafts from escalated AML cases in risk-service
 *    (read over HTTP, no shared SQL), reviewed by a human before a SIMULATED submission.
 * Nothing here files with the Financial Intelligence Centre. No Financial Intelligence Act
 * section numbers are cited: the Act text was not in the sandbox corpus when this was built.
 */
const SERVICE_NAME = 'financial-intelligence-service';
const PORT = Number(process.env.PORT) || 3049;
const UPSTREAM_RISK = process.env.UPSTREAM_RISK || 'http://127.0.0.1:3031';
const STR_ROLES = ['REGULATOR', 'PLATFORM_ADMIN'];
const SIMULATION_NOTE =
  'Sandbox simulation. Not a filing with the Financial Intelligence Centre and not evidence of compliance.';
const FIELD_MAPPING_NOTE =
  'Field mapping is a sandbox draft (sandbox-0.1-unconfirmed), to be confirmed against FIC reporting guidance.';

type Queryable = { query: (sql: string, params?: unknown[]) => Promise<{ rows: any[]; rowCount: number | null }> };

async function domainCodes(pool: Queryable, domain: string): Promise<string[]> {
  const { rows } = await pool.query(
    `SELECT code FROM type_definition WHERE domain = $1 AND active = true ORDER BY sort_order`,
    [domain],
  );
  return rows.map((r) => r.code as string);
}

async function nextStatuses(pool: Queryable, domain: string, from: string): Promise<string[]> {
  const { rows } = await pool.query(
    `SELECT metadata->'next' AS next FROM type_definition WHERE domain = $1 AND code = $2 AND active = true`,
    [domain, from],
  );
  const next = rows[0]?.next;
  return Array.isArray(next) ? next.map(String) : [];
}

function guard(req: Request, res: Response): { basis: string } | null {
  const access = restrictedAccess(req.headers as Record<string, string | string[] | undefined>, STR_ROLES);
  if (!access.allowed) {
    res.status(403).json({ error: 'str_access_restricted', detail: access.detail });
    return null;
  }
  return { basis: access.basis };
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: PORT, role: 'FINANCIAL_INTELLIGENCE_SANDBOX' };
  }

  @Get('sanctions/list')
  async listEntries(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, list_source_code, full_name, aliases, entry_type_code, listed_on
       FROM fi_sanctions_list_entries
       WHERE org_id IN ($1, $2) AND deleted_at IS NULL ORDER BY full_name`,
      [orgId || PLATFORM_OPERATOR_ORG_ID, PLATFORM_OPERATOR_ORG_ID],
    );
    return { entries: rows, note: 'Synthetic fixture list. Invented names; not a real sanctions list.' };
  }

  @Post('screenings')
  async screen(
    @Body() body: { subject_ref: string; name: string },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    if (!body?.subject_ref || !body?.name || !body.name.trim()) return { error: 'subject_ref_and_name_required' };
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const screened = normaliseName(body.name);
    const { rows: entries } = await pool.query(
      `SELECT id, normalised_name, aliases FROM fi_sanctions_list_entries
       WHERE org_id IN ($1, $2) AND deleted_at IS NULL`,
      [org, PLATFORM_OPERATOR_ORG_ID],
    );
    const matches: Array<{ id: string; basis: string }> = [];
    for (const e of entries) {
      const basis = matchBasis(screened, { normalised_name: e.normalised_name, aliases: e.aliases || [] });
      if (basis) matches.push({ id: e.id, basis });
    }
    const status = matches.length > 0 ? 'POTENTIAL_MATCH' : 'CLEAR';
    const id = randomUUID();
    await pool.query(
      `INSERT INTO fi_sanctions_screenings
         (id, org_id, subject_ref, screened_name, normalised_name, status, matched_entry_ids, match_basis)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, org, body.subject_ref, body.name, screened, status, JSON.stringify(matches.map((m) => m.id)), matches[0]?.basis || null],
    );
    await pool.query(
      `INSERT INTO fi_sanctions_screening_status_log
         (status_log_id, org_id, screening_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, NULL, $4, 'screened', $5)`,
      [randomUUID(), org, id, status, userId || null],
    );
    return {
      id,
      status,
      matches,
      explanation:
        matches.length > 0
          ? `Matched ${matches.length} synthetic list entr${matches.length === 1 ? 'y' : 'ies'} by ${matches.map((m) => m.basis).join(', ')}. A reviewer must confirm or clear it.`
          : 'No match on the synthetic fixture list.',
      note: SIMULATION_NOTE,
    };
  }

  @Get('screenings')
  async listScreenings(@Query('status') status?: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, subject_ref, screened_name, status, matched_entry_ids, match_basis, created_at
       FROM fi_sanctions_screenings
       WHERE org_id = $1 AND deleted_at IS NULL ${status ? 'AND status = $2' : ''}
       ORDER BY created_at DESC LIMIT 100`,
      status ? [org, status] : [org],
    );
    return { screenings: rows };
  }

  /** Reviewer resolves a potential match. */
  @Post('screenings/:id/resolve')
  async resolveScreening(
    @Param('id') id: string,
    @Body() body: { status: string; reason?: string },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    if (!['CONFIRMED_MATCH', 'FALSE_POSITIVE'].includes(body?.status)) {
      return { error: 'invalid_status', valid: ['CONFIRMED_MATCH', 'FALSE_POSITIVE'] };
    }
    if (!body.reason || !body.reason.trim()) return { error: 'reason_required' };
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const current = await pool.query(
      `SELECT status FROM fi_sanctions_screenings WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'screening_not_found' };
    if (current.rows[0].status !== 'POTENTIAL_MATCH') {
      return { error: 'invalid_state', expected: 'POTENTIAL_MATCH', current: current.rows[0].status };
    }
    await pool.query(
      `INSERT INTO fi_sanctions_screening_status_log
         (status_log_id, org_id, screening_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, 'POTENTIAL_MATCH', $4, $5, $6)`,
      [randomUUID(), org, id, body.status, body.reason, userId || null],
    );
    await pool.query(`UPDATE fi_sanctions_screenings SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [body.status, id, org]);
    return { id, status: body.status };
  }

  @Post('str-reports')
  async createStr(
    @Req() req: Request,
    @Res() res: Response,
    @Body()
    body: {
      risk_case_id?: string;
      subject_ref?: string;
      ground_codes?: string[];
      narrative?: string;
      transactions?: Array<{ ref: string; amount: number; date: string }>;
      currency_code?: string;
    },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    const access = guard(req, res);
    if (!access) return;
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const grounds = body?.ground_codes || [];
    const validGrounds = await domainCodes(pool, 'fi_str_ground');
    const badGrounds = grounds.filter((g) => !validGrounds.includes(g));
    if (grounds.length === 0 || badGrounds.length > 0) {
      res.status(400).json({ error: 'ground_codes_invalid', invalid: badGrounds, valid: validGrounds });
      return;
    }
    let subjectRef = body.subject_ref || '';
    if (body.risk_case_id) {
      // AML case is owned by risk-service: read over HTTP, never shared SQL.
      let caseData: any;
      try {
        const r = await serviceFetch(`${UPSTREAM_RISK}/cases/${body.risk_case_id}`, { headers: { 'x-org-id': org } });
        caseData = await r.json();
      } catch {
        res.status(502).json({ error: 'risk_service_unavailable' });
        return;
      }
      if (!caseData?.case) {
        res.status(404).json({ error: 'risk_case_not_found' });
        return;
      }
      if (caseData.case.case_type_code !== 'AML' || caseData.case.status !== 'ESCALATED') {
        res.status(409).json({
          error: 'risk_case_must_be_escalated_aml',
          case_type_code: caseData.case.case_type_code,
          status: caseData.case.status,
        });
        return;
      }
      subjectRef =
        subjectRef ||
        caseData.source_alert?.account_id ||
        caseData.source_alert?.transaction_ref ||
        `risk_case:${body.risk_case_id}`;
    }
    if (!subjectRef) {
      res.status(400).json({ error: 'subject_ref_or_risk_case_id_required' });
      return;
    }
    const transactions = Array.isArray(body.transactions) ? body.transactions : [];
    for (const t of transactions) {
      if (!t || typeof t.amount !== 'number' || !Number.isFinite(t.amount) || t.amount < 0) {
        res.status(400).json({ error: 'transaction_amount_invalid' });
        return;
      }
    }
    const total = transactions.reduce((s, t) => s + t.amount, 0);
    const id = randomUUID();
    try {
      await pool.query(
        `INSERT INTO fi_str_reports
           (id, org_id, risk_case_id, subject_ref, status, ground_codes, narrative, transactions, total_amount, currency_code)
         VALUES ($1, $2, $3, $4, 'DRAFT', $5, $6, $7, $8, $9)`,
        [
          id,
          org,
          body.risk_case_id || null,
          subjectRef,
          JSON.stringify(grounds),
          body.narrative || null,
          JSON.stringify(transactions),
          transactions.length > 0 ? total.toFixed(2) : null,
          body.currency_code || 'NAD',
        ],
      );
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes('uq_fi_str_reports_case')) {
        res.status(409).json({ error: 'str_already_exists_for_case', risk_case_id: body.risk_case_id });
        return;
      }
      throw e;
    }
    await pool.query(
      `INSERT INTO fi_str_report_status_log (status_log_id, org_id, report_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, NULL, 'DRAFT', 'created', $4)`,
      [randomUUID(), org, id, userId || null],
    );
    res.json({ id, status: 'DRAFT', subject_ref: subjectRef, access_basis: access.basis, note: SIMULATION_NOTE });
  }

  @Get('str-reports')
  async listStr(@Req() req: Request, @Res() res: Response, @Headers('x-org-id') orgId?: string) {
    const access = guard(req, res);
    if (!access) return;
    const { rows } = await getPool().query(
      `SELECT id, risk_case_id, subject_ref, status, ground_codes, total_amount, currency_code,
              simulated_reference, created_at, updated_at
       FROM fi_str_reports WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 100`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    res.json({ reports: rows, access_basis: access.basis, note: SIMULATION_NOTE });
  }

  @Get('str-reports/:id')
  async getStr(@Req() req: Request, @Res() res: Response, @Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const access = guard(req, res);
    if (!access) return;
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT * FROM fi_str_reports WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) {
      res.status(404).json({ error: 'str_not_found' });
      return;
    }
    const log = await pool.query(
      `SELECT old_status, new_status, reason, changed_by_user_id, changed_at
       FROM fi_str_report_status_log WHERE report_id = $1 AND org_id = $2 ORDER BY changed_at`,
      [id, org],
    );
    res.json({ report: rows[0], status_log: log.rows, access_basis: access.basis, note: SIMULATION_NOTE });
  }

  /** DRAFT -> READY -> HITL_APPROVED -> SUBMITTED_SIMULATED (transitions from config, 0078). */
  @Post('str-reports/:id/transition')
  async transitionStr(
    @Req() req: Request,
    @Res() res: Response,
    @Param('id') id: string,
    @Body() body: { status: string; reason?: string; narrative?: string },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    const access = guard(req, res);
    if (!access) return;
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const current = await pool.query(
      `SELECT status, narrative FROM fi_str_reports WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) {
      res.status(404).json({ error: 'str_not_found' });
      return;
    }
    const from = current.rows[0].status as string;
    const allowed = await nextStatuses(pool, 'fi_str_status', from);
    if (!allowed.includes(body?.status)) {
      res.status(409).json({ error: 'invalid_transition', from, to: body?.status, allowed });
      return;
    }
    // A draft created without a narrative gets one on its way to READY. The case allows one draft,
    // so drafting again is not an option.
    const narrative = body.status === 'READY' && body.narrative?.trim() ? body.narrative.trim() : null;
    if (body.status === 'READY' && !narrative && !current.rows[0].narrative) {
      res.status(400).json({ error: 'narrative_required_before_ready' });
      return;
    }
    if (body.status === 'HITL_APPROVED' && (!body.reason || !body.reason.trim())) {
      res.status(400).json({ error: 'review_reason_required' });
      return;
    }
    const simulatedRef =
      body.status === 'SUBMITTED_SIMULATED'
        ? `SIM-STR-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${id.slice(0, 8)}`
        : null;
    await pool.query(
      `INSERT INTO fi_str_report_status_log (status_log_id, org_id, report_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [randomUUID(), org, id, from, body.status, body.reason || null, userId || null],
    );
    await pool.query(
      `UPDATE fi_str_reports
       SET status = $1, updated_at = now(),
           simulated_reference = COALESCE($2, simulated_reference),
           reviewed_by_user_id = COALESCE($3, reviewed_by_user_id),
           narrative = COALESCE($4, narrative)
       WHERE id = $5 AND org_id = $6`,
      [body.status, simulatedRef, body.status === 'HITL_APPROVED' ? userId || null : null, narrative, id, org],
    );
    res.json({ id, status: body.status, simulated_reference: simulatedRef, access_basis: access.basis, note: SIMULATION_NOTE });
  }

  /** Structured export of an approved draft. Field names are a sandbox draft, not the FIC schema. */
  @Get('str-reports/:id/export')
  async exportStr(@Req() req: Request, @Res() res: Response, @Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const access = guard(req, res);
    if (!access) return;
    const { rows } = await getPool().query(
      `SELECT * FROM fi_str_reports WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    if (rows.length === 0) {
      res.status(404).json({ error: 'str_not_found' });
      return;
    }
    const r = rows[0];
    if (!['HITL_APPROVED', 'SUBMITTED_SIMULATED'].includes(r.status)) {
      res.status(409).json({ error: 'export_requires_reviewer_approval', status: r.status });
      return;
    }
    res.json({
      field_mapping_version: r.field_mapping_version,
      field_mapping_note: FIELD_MAPPING_NOTE,
      report: {
        report_reference: r.simulated_reference,
        reporting_entity_org_id: r.org_id,
        subject_reference: r.subject_ref,
        grounds_for_suspicion: r.ground_codes,
        narrative: r.narrative,
        transactions: r.transactions,
        total_amount: r.total_amount,
        currency: r.currency_code,
      },
      note: SIMULATION_NOTE,
    });
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('financial-intelligence-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  app.enableCors(corsOptions());
  await app.listen(PORT, '0.0.0.0');
  console.log(`${SERVICE_NAME} listening on ${PORT}`);
}

bootstrap();
