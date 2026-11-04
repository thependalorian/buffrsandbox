import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Query, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createLogger, createTraceMiddleware } from '@buffrsandbox/telemetry';
import { createTenantMiddleware } from '@buffrsandbox/auth';

/**
 * Fraud / AML case engine — B5. Owns risk_*. Wiebe: AML and FRAUD share risk_cases via case_type_code.
 */
const SERVICE_NAME = 'risk-service';
const PORT = Number(process.env.PORT) || 3031;
const UPSTREAM_FINANCIAL_INTELLIGENCE =
  process.env.UPSTREAM_FINANCIAL_INTELLIGENCE || 'http://127.0.0.1:3049';


@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: PORT, role: 'RISK_CASES' };
  }

  @Post('alerts')
  async createAlert(
    @Body()
    body: {
      case_type_code: string;
      vector_code?: string;
      action_code?: string;
      risk_score?: number;
      transaction_ref?: string;
      account_id?: string;
      payment_order_id?: string;
      rule_hits?: unknown[];
      create_case?: boolean;
      priority_code?: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body.case_type_code || !['FRAUD', 'AML'].includes(body.case_type_code)) {
      return { error: 'case_type_code_must_be_FRAUD_or_AML' };
    }
    // risk_alerts.risk_score is NUMERIC(5,4) -- a normalized 0-1 probability,
    // the same convention card-service uses (default 0.35, decision
    // threshold 0.5), not a 0-100 scale. The schema is correct as designed;
    // this is the missing application-layer guard that was letting an
    // out-of-range caller value (e.g. 85 instead of 0.85) fall through to a
    // raw Postgres "numeric field overflow" 500 instead of a clear error
    // (found live 2026-09-08, see docs/DESIGN_SYSTEM.md Section 6).
    if (
      body.risk_score != null &&
      (typeof body.risk_score !== 'number' ||
        Number.isNaN(body.risk_score) ||
        body.risk_score < 0 ||
        body.risk_score > 1)
    ) {
      return { error: 'risk_score_must_be_a_number_between_0_and_1' };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const alertId = randomUUID();
    const action = body.action_code || (body.create_case ? 'CASE_CREATE' : 'MONITOR');
    await getPool().query(
      `INSERT INTO risk_alerts
         (id, org_id, case_type_code, vector_code, action_code, risk_score,
          transaction_ref, account_id, payment_order_id, rule_hits)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        alertId,
        org,
        body.case_type_code,
        body.vector_code || 'OTHER',
        action,
        body.risk_score ?? null,
        body.transaction_ref || null,
        body.account_id || null,
        body.payment_order_id || null,
        JSON.stringify(body.rule_hits || []),
      ],
    );

    let caseId: string | null = null;
    if (action === 'CASE_CREATE' || body.create_case) {
      caseId = randomUUID();
      const priority = body.priority_code || 'P2';
      const slaHours = priority === 'P1' ? 4 : priority === 'P3' ? 72 : 24;
      const slaDue = new Date(Date.now() + slaHours * 3600 * 1000);
      await getPool().query(
        `INSERT INTO risk_cases
           (id, org_id, case_type_code, status, priority_code, source_alert_id, queue_code, sla_due_at)
         VALUES ($1,$2,$3,'OPEN',$4,$5,$6,$7)`,
        [
          caseId,
          org,
          body.case_type_code,
          priority,
          alertId,
          `${body.case_type_code.toLowerCase()}_ops`,
          slaDue.toISOString(),
        ],
      );
      await getPool().query(
        `INSERT INTO risk_case_status_log
           (status_log_id, org_id, case_id, old_status, new_status, reason)
         VALUES ($1,$2,$3,NULL,'OPEN','from_alert')`,
        [randomUUID(), org, caseId],
      );
    }

    return { alert_id: alertId, action_code: action, case_id: caseId };
  }

  /** Allowed next statuses per case status, from config (0078), so the console shows only valid actions. */
  @Get('case-statuses')
  async caseStatuses() {
    const { rows } = await getPool().query(
      `SELECT code, label, COALESCE(metadata->'next', '[]'::jsonb) AS next
       FROM type_definition WHERE domain = 'risk_case_status' AND active = true ORDER BY sort_order`,
    );
    return { statuses: rows };
  }

  @Get('cases')
  async listCases(
    @Query('status') status?: string,
    @Query('case_type_code') caseType?: string,
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const clauses = ['org_id = $1', 'deleted_at IS NULL'];
    const params: string[] = [org];
    if (status) {
      params.push(status);
      clauses.push(`status = $${params.length}`);
    }
    if (caseType) {
      params.push(caseType);
      clauses.push(`case_type_code = $${params.length}`);
    }
    const { rows } = await getPool().query(
      `SELECT id, case_type_code, status, priority_code, queue_code, sla_due_at, created_at
       FROM risk_cases WHERE ${clauses.join(' AND ')}
       ORDER BY created_at DESC LIMIT 100`,
      params,
    );
    return { cases: rows };
  }

  @Get('cases/:id')
  async getCase(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT * FROM risk_cases WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'case_not_found' };
    const log = await getPool().query(
      `SELECT old_status, new_status, reason, changed_at
       FROM risk_case_status_log WHERE case_id = $1 AND org_id = $2 ORDER BY changed_at`,
      [id, org],
    );
    // Explainability (docs/DESIGN_SYSTEM.md Appendix A3): a case officer must
    // be able to see *why* a case was raised, not just that it was. The
    // originating alert (vector_code, risk_score, rule_hits) previously had
    // no way to be looked up again after creation -- this closes that gap.
    let alert: unknown = null;
    if (rows[0].source_alert_id) {
      const alertRows = await getPool().query(
        `SELECT id, vector_code, action_code, risk_score, rule_hits, transaction_ref, account_id, created_at
         FROM risk_alerts WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
        [rows[0].source_alert_id, org],
      );
      alert = alertRows.rows[0] || null;
    }
    return { case: rows[0], status_log: log.rows, source_alert: alert };
  }

  @Post('cases/:id/transition')
  async transition(
    @Param('id') id: string,
    @Body() body: { status: string; reason?: string; disposition_code?: string; disposition_rationale?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const current = await pool.query(
      `SELECT status FROM risk_cases WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'case_not_found' };
    const from = current.rows[0].status;
    // Allowed transitions are config (type_definition risk_case_status metadata.next, 0078);
    // previously any status could jump to any other, including reopening a CLOSED case.
    const next = await pool.query(
      `SELECT metadata->'next' AS next FROM type_definition
       WHERE domain = 'risk_case_status' AND code = $1 AND active = true`,
      [from],
    );
    const allowed: string[] = Array.isArray(next.rows[0]?.next) ? next.rows[0].next : [];
    if (!body.status || !allowed.includes(body.status)) {
      return { error: 'invalid_transition', from, to: body.status || null, allowed };
    }
    await pool.query(
      `INSERT INTO risk_case_status_log
         (status_log_id, org_id, case_id, old_status, new_status, reason)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [randomUUID(), org, id, from, body.status, body.reason || 'transition'],
    );
    const closed =
      body.status === 'CLOSED' || body.status === 'FALSE_POSITIVE' ? ', closed_at = now()' : '';
    await pool.query(
      `UPDATE risk_cases
       SET status = $1, disposition_code = COALESCE($2, disposition_code),
           disposition_rationale = COALESCE($3, disposition_rationale),
           updated_at = now()${closed}
       WHERE id = $4 AND org_id = $5`,
      [body.status, body.disposition_code || null, body.disposition_rationale || null, id, org],
    );
    return { id, status: body.status };
  }

  /** Escalated AML case -> suspicious transaction report draft in financial-intelligence-service
   *  (owns fi_*; HTTP, no shared SQL). The draft still needs human review before any simulated
   *  submission. */
  @Post('cases/:id/str-draft')
  async createStrDraft(
    @Param('id') id: string,
    @Body() body: { ground_codes?: string[]; narrative?: string },
    @Headers('x-org-id') orgId?: string,
    @Headers('authorization') authorization?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT case_type_code, status FROM risk_cases WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'case_not_found' };
    if (rows[0].case_type_code !== 'AML' || rows[0].status !== 'ESCALATED') {
      return { error: 'case_must_be_escalated_aml', case_type_code: rows[0].case_type_code, status: rows[0].status };
    }
    try {
      const r = await serviceFetch(`${UPSTREAM_FINANCIAL_INTELLIGENCE}/str-reports`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-org-id': org,
          ...(authorization ? { authorization } : {}),
        },
        body: JSON.stringify({
          risk_case_id: id,
          ground_codes: body?.ground_codes?.length ? body.ground_codes : ['OTHER'],
          narrative: body?.narrative || null,
        }),
      });
      return await r.json();
    } catch {
      return { error: 'financial_intelligence_service_unavailable' };
    }
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('risk-service');

async function bootstrap() {
  enforceBootGuard('risk-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'risk-service');
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  app.enableCors(corsOptions());
  await app.listen(PORT, '0.0.0.0');
  logger.info('listening', { port: PORT });
}
bootstrap();
