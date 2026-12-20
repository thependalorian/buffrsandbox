import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { createLogger } from '@buffrsandbox/telemetry';
import { NestFactory } from '@nestjs/core';
import { Controller, ForbiddenException, Get, Post, Body, Param, Headers, Query, Module, Res } from '@nestjs/common';
import { randomUUID, createHash } from 'node:crypto';
import type { Response } from 'express';
import { decisionGate, getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware, requirePlatformAdmin } from '@buffrsandbox/auth';
import { authorizedApplication, authorizedChild, isSupervisorFor } from './access.js';

const UPSTREAM_IDENTITY = process.env.UPSTREAM_IDENTITY || 'http://127.0.0.1:3001';
const UPSTREAM_WORKSPACES = process.env.UPSTREAM_WORKSPACES || 'http://127.0.0.1:3010';

type Queryable = { query: (sql: string, params?: unknown[]) => Promise<{ rows: any[]; rowCount: number | null }> };

/** Active codes for a type_definition domain (Wiebe: fixed lists are config rows, not code). */
async function domainCodes(pool: Queryable, domain: string): Promise<string[]> {
  const { rows } = await pool.query(
    `SELECT code FROM type_definition WHERE domain = $1 AND active = true ORDER BY sort_order`,
    [domain],
  );
  return rows.map((r) => r.code as string);
}

/** Allowed next statuses, from sandbox_application_status metadata.next (0077). */
async function allowedTransitions(pool: Queryable, fromStatus: string): Promise<string[]> {
  const { rows } = await pool.query(
    `SELECT metadata->'next' AS next FROM type_definition
     WHERE domain = 'sandbox_application_status' AND code = $1 AND active = true`,
    [fromStatus],
  );
  const next = rows[0]?.next;
  return Array.isArray(next) ? next.map(String) : [];
}

/** Codes of the regulators assigned to an application. */
async function assignedRegulatorCodes(pool: Queryable, applicationId: string): Promise<string[]> {
  const { rows } = await pool.query(
    `SELECT r.code FROM application_regulators ar JOIN regulators r ON r.id = ar.regulator_id
     WHERE ar.application_id = $1 AND ar.deleted_at IS NULL`,
    [applicationId],
  );
  return rows.map((r) => r.code as string);
}

/** Required Stage 1 items for the assigned regulators that have no accepted/provided evidence. */
async function missingRequirements(pool: Queryable, applicationId: string, regulatorCodes: string[]) {
  if (regulatorCodes.length === 0) return [];
  const { rows } = await pool.query(
    `SELECT td.code, td.label, td.metadata->>'regulator_code' AS regulator_code
     FROM type_definition td JOIN sandbox_applications app ON app.id = $1 AND app.deleted_at IS NULL
     WHERE td.domain = 'sandbox_application_requirement' AND td.active = true
       AND (td.metadata->>'required')::boolean = true
       AND td.metadata->>'regulator_code' = ANY($2::text[])
       AND (td.metadata->>'cohort_code' IS NULL OR td.metadata->>'cohort_code' = app.cohort_code)
       AND (td.metadata->>'category_code' IS NULL OR td.metadata->>'category_code' = app.form_payload->>'category_code')
       AND NOT EXISTS (
         SELECT 1 FROM sandbox_application_items i
         WHERE i.application_id = $1 AND i.requirement_code = td.code
           AND i.status IN ('PROVIDED', 'ACCEPTED') AND i.deleted_at IS NULL)
     ORDER BY td.sort_order`,
    [applicationId, regulatorCodes],
  );
  return rows;
}

/** Latest effective parameter for a regulator's sandbox process (0077 sandbox_process_parameters). */
async function processParameter(pool: Queryable, regulatorCode: string, key: string, cohortCode: string | null = null): Promise<number | null> {
  // A parameter set for the application's cohort wins over one that applies to every cohort of the regulator.
  const { rows } = await pool.query(
    `SELECT value_numeric FROM sandbox_process_parameters
     WHERE org_id = $1 AND regulator_code = $2 AND param_key = $3 AND (cohort_code IS NULL OR cohort_code = $4)
       AND effective_from <= current_date AND (effective_to IS NULL OR effective_to > current_date)
     ORDER BY (cohort_code IS NOT NULL) DESC, effective_from DESC LIMIT 1`,
    [PLATFORM_OPERATOR_ORG_ID, regulatorCode, key, cohortCode],
  );
  return rows[0]?.value_numeric != null ? Number(rows[0].value_numeric) : null;
}

/** Regulators whose process requires progress reports before exit (config-driven). */
async function reportingRegulators(pool: Queryable, regulatorCodes: string[]): Promise<string[]> {
  if (regulatorCodes.length === 0) return [];
  const { rows } = await pool.query(
    `SELECT DISTINCT metadata->>'regulator_code' AS code FROM type_definition
     WHERE domain = 'progress_report_section' AND active = true
       AND metadata->>'regulator_code' = ANY($1::text[])`,
    [regulatorCodes],
  );
  return rows.map((r) => r.code as string);
}

/** A DUE report past its due date becomes LATE (logged), computed on read. */
async function markLateReports(pool: Queryable, applicationId: string) {
  const { rows } = await pool.query(
    `SELECT id, org_id FROM sandbox_progress_reports
     WHERE application_id = $1 AND status = 'DUE' AND due_at < now() AND deleted_at IS NULL`,
    [applicationId],
  );
  for (const r of rows) {
    await pool.query(
      `INSERT INTO sandbox_progress_report_status_log (status_log_id, org_id, report_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'DUE', 'LATE', 'past_due_not_submitted')`,
      [randomUUID(), r.org_id, r.id],
    );
    await pool.query(`UPDATE sandbox_progress_reports SET status = 'LATE', updated_at = now() WHERE id = $1 AND org_id = $2`, [r.id, r.org_id]);
  }
}

async function requireDecision(headers: Record<string, string | string[] | undefined>): Promise<void> {
  const v = await decisionGate(getPool(), headers);
  if (v) throw new ForbiddenException(v);
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'sandbox-lifecycle-service', port: 3006 };
  }

  @Get('applications')
  async list(@Query('status') status?: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = status
      ? await pool.query(
          `SELECT id, title, track, status, submitted_at, created_at
           FROM sandbox_applications
           WHERE org_id = $1 AND status = $2 AND deleted_at IS NULL
           ORDER BY created_at DESC`,
          [org, status],
        )
      : await pool.query(
          `SELECT id, title, track, status, submitted_at, created_at
           FROM sandbox_applications
           WHERE org_id = $1 AND deleted_at IS NULL
           ORDER BY created_at DESC`,
          [org],
        );
    return { applications: rows };
  }

  /** Org-scoped exit-certificate listing with parent application timestamps — feeds
   *  observation-deck-service's cross-cohort leaderboard (docs/PRD.md gap #8). */
  @Get('exit-certificates')
  async listExitCertificates(@Query('status') status?: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await pool.query(
      `SELECT c.id, c.application_id, c.status, c.onward_path, c.issued_at, c.created_at,
              a.title AS application_title, a.created_at AS application_created_at
       FROM sandbox_exit_certificates c
       JOIN sandbox_applications a ON a.id = c.application_id
       WHERE c.org_id = $1 AND c.deleted_at IS NULL ${status ? 'AND c.status = $2' : ''}
       ORDER BY c.created_at DESC`,
      status ? [org, status] : [org],
    );
    return { certificates: rows };
  }

  @Post('applications')
  async create(
    @Body() body: { title: string; track?: string; applicant_org_id?: string; cohort_code?: string; category_code?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    // A NAMFISA cohort and, within it, the applicant's category (for example a crowdfunding platform operator) decide the checklist.
    if (body.category_code && !body.cohort_code) return { error: 'cohort_code_required_with_category_code' };
    if (body.cohort_code) {
      const cohort = await pool.query(`SELECT 1 FROM type_definition WHERE domain = 'namfisa_cohort' AND code = $1 AND active = true`, [body.cohort_code]);
      if (cohort.rowCount === 0) return { error: 'invalid_cohort_code', code: body.cohort_code };
      if (body.category_code) {
        const category = await pool.query(`SELECT 1 FROM type_definition WHERE domain = 'namfisa_cohort_category' AND code = $1 AND metadata->>'cohort_code' = $2 AND active = true`, [body.category_code, body.cohort_code]);
        if (category.rowCount === 0) return { error: 'invalid_category_code_for_cohort', cohort_code: body.cohort_code, code: body.category_code };
      }
    }
    await pool.query(
      `INSERT INTO sandbox_applications (id, org_id, applicant_org_id, track, status, title, cohort_code, form_payload)
       VALUES ($1, $2, $3, $4, 'DRAFT', $5, $6, $7::jsonb)`,
      [id, org, body.applicant_org_id || org, body.track || 'FULL', body.title, body.cohort_code || null, JSON.stringify(body.category_code ? { category_code: body.category_code } : {})],
    );
    await pool.query(
      `INSERT INTO sandbox_application_status_log (status_log_id, org_id, application_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'DRAFT', 'created')`,
      [randomUUID(), org, id],
    );
    return { id, status: 'DRAFT', title: body.title, cohort_code: body.cohort_code || null, category_code: body.category_code || null };
  }

  @Get('applications/:id')
  async detail(@Param('id') id: string, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const app = await authorizedApplication(pool, id, callerOrg, 'read');
    if (app.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    const [regulators, railProducts, testingAgreement] = await Promise.all([
      pool.query(
        `SELECT r.code, r.name, ar.regulator_id, ar.review_status, ar.reviewed_at
         FROM application_regulators ar JOIN regulators r ON r.id = ar.regulator_id
         WHERE ar.application_id = $1 AND ar.deleted_at IS NULL`,
        [id],
      ),
      pool.query(
        `SELECT rp.code, rp.name, rp.category
         FROM application_rail_products arp JOIN rail_products rp ON rp.id = arp.rail_product_id
         WHERE arp.application_id = $1 AND arp.deleted_at IS NULL`,
        [id],
      ),
      pool.query(
        `SELECT consumer_cap, max_txn_value, currency_code, starts_at, ends_at, signed_at,
                regulator_code, total_value_cap, txn_volume_cap, report_frequency_days, kpis,
                capital_safeguard_amount, disclosure_confirmed_at, participant_consent_count
         FROM testing_agreements WHERE application_id = $1 AND deleted_at IS NULL
         ORDER BY created_at DESC LIMIT 1`,
        [id],
      ),
    ]);
    return {
      ...app.rows[0],
      regulators: regulators.rows,
      rail_products: railProducts.rows,
      testing_agreement: testingAgreement.rows[0] || null,
    };
  }

  /** Stage 1 checklist: every requirement for the assigned regulators, with evidence status. */
  @Get('applications/:id/requirements')
  async requirements(@Param('id') id: string, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const app = await authorizedApplication(pool, id, callerOrg, 'read');
    if (app.rowCount === 0) return { error: 'application_not_found' };
    const regulatorCodes = await assignedRegulatorCodes(pool, id);
    const { rows } = await pool.query(
      `SELECT td.code, td.label, td.sort_order, td.metadata->>'regulator_code' AS regulator_code,
              COALESCE((td.metadata->>'required')::boolean, false) AS required,
              i.id AS item_id, i.status, i.storage_uri, i.content_sha256, i.note, i.provided_at
       FROM type_definition td
       JOIN sandbox_applications app ON app.id = $1 AND app.deleted_at IS NULL
       LEFT JOIN sandbox_application_items i
         ON i.requirement_code = td.code AND i.application_id = $1 AND i.deleted_at IS NULL
       WHERE td.domain = 'sandbox_application_requirement' AND td.active = true
         AND td.metadata->>'regulator_code' = ANY($2::text[])
         AND (td.metadata->>'cohort_code' IS NULL OR td.metadata->>'cohort_code' = app.cohort_code)
         AND (td.metadata->>'category_code' IS NULL OR td.metadata->>'category_code' = app.form_payload->>'category_code')
       ORDER BY td.sort_order`,
      [id, regulatorCodes],
    );
    const missing = rows.filter((r) => r.required && !['PROVIDED', 'ACCEPTED'].includes(r.status));
    return {
      application_id: id,
      regulators: regulatorCodes,
      requirements: rows,
      missing_required: missing.map((r) => r.code),
      complete: missing.length === 0,
      note:
        regulatorCodes.length === 0
          ? 'No regulator assigned yet; requirements appear once a regulator with a Stage 1 catalogue is assigned.'
          : 'Evidence checklist only. Completeness does not admit, approve, or license anything.',
    };
  }

  @Post('applications/:id/requirements')
  async provideRequirement(
    @Param('id') id: string,
    @Body() body: { requirement_code: string; storage_uri?: string; content_sha256?: string; note?: string },
    @Headers('x-user-id') userId?: string,
   @Headers('x-org-id') callerOrg?: string) {
    if (!body?.requirement_code) return { error: 'requirement_code_required' };
    const pool = getPool();
    const app = await authorizedApplication(pool, id, callerOrg, 'applicant');
    if (app.rowCount === 0) return { error: 'application_not_found' };
    const valid = await domainCodes(pool, 'sandbox_application_requirement');
    if (!valid.includes(body.requirement_code)) {
      return { error: 'unknown_requirement_code', valid };
    }
    if (body.content_sha256 && !/^[0-9a-f]{64}$/.test(body.content_sha256)) {
      return { error: 'content_sha256_must_be_64_hex_chars' };
    }
    const org = app.rows[0].org_id;
    const existing = await pool.query(
      `SELECT id, status FROM sandbox_application_items
       WHERE application_id = $1 AND requirement_code = $2 AND deleted_at IS NULL`,
      [id, body.requirement_code],
    );
    let itemId: string;
    let oldStatus: string | null = null;
    if (existing.rowCount && existing.rowCount > 0) {
      itemId = existing.rows[0].id;
      oldStatus = existing.rows[0].status;
      await pool.query(
        `UPDATE sandbox_application_items
         SET status = 'PROVIDED', storage_uri = $2, content_sha256 = $3, note = $4, provided_at = now(), updated_at = now()
         WHERE id = $1 AND org_id = $5`,
        [itemId, body.storage_uri || null, body.content_sha256 || null, body.note || null, app.rows[0].org_id],
      );
    } else {
      itemId = randomUUID();
      await pool.query(
        `INSERT INTO sandbox_application_items
           (id, org_id, application_id, requirement_code, status, storage_uri, content_sha256, note)
         VALUES ($1, $2, $3, $4, 'PROVIDED', $5, $6, $7)`,
        [itemId, org, id, body.requirement_code, body.storage_uri || null, body.content_sha256 || null, body.note || null],
      );
    }
    await pool.query(
      `INSERT INTO sandbox_application_item_status_log
         (status_log_id, org_id, item_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, $4, 'PROVIDED', 'evidence_provided', $5)`,
      [randomUUID(), org, itemId, oldStatus, userId || null],
    );
    return { id: itemId, application_id: id, requirement_code: body.requirement_code, status: 'PROVIDED' };
  }

  /** Case officer accepts or returns a Stage 1 item. */
  @Post('application-items/:itemId/review')
  async reviewRequirement(
    @Param('itemId') itemId: string,
    @Body() body: { status: string; reason?: string },
    @Headers('x-user-id') userId?: string,
    @Headers() headers: Record<string, string | string[] | undefined> = {},
   @Headers('x-org-id') callerOrg?: string) {
    await requireDecision(headers);
    const pool = getPool();
    const valid = (await domainCodes(pool, 'sandbox_application_item_status')).filter((c) => c !== 'PROVIDED');
    if (!valid.includes(body?.status)) return { error: 'invalid_status', valid };
    const item = await authorizedChild(pool, 'sandbox_application_items', itemId, callerOrg, 'supervisor');
    if (item.rowCount === 0) return { error: 'item_not_found' };
    await pool.query(
      `INSERT INTO sandbox_application_item_status_log
         (status_log_id, org_id, item_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [randomUUID(), item.rows[0].org_id, itemId, item.rows[0].status, body.status, body.reason || null, userId || null],
    );
    await pool.query(`UPDATE sandbox_application_items SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [
      body.status,
      itemId, item.rows[0].org_id]);
    return { id: itemId, status: body.status };
  }

  @Post('applications/:id/regulators')
  async assignRegulator(@Param('id') id: string, @Body() body: { regulator_code: string }, @Headers() headers: Record<string, string | string[] | undefined> = {}, @Headers('x-org-id') callerOrg?: string) {
    await requireDecision(headers);
    const pool = getPool();
    const app = await authorizedApplication(pool, id, callerOrg, 'read');
    if (app.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    const org = app.rows[0].org_id;
    // Jurisdiction pack catalogue lives under PLATFORM_OPERATOR, not the application tenant.
    const regulator = await pool.query(
      `SELECT id FROM regulators WHERE org_id = $1 AND code = $2 AND deleted_at IS NULL`,
      [PLATFORM_OPERATOR_ORG_ID, body.regulator_code],
    );
    if (regulator.rowCount === 0) {
      return { error: 'regulator_not_found', code: body.regulator_code };
    }
    const regulatorId = regulator.rows[0].id;
    // A participating authority (NamRA, DEC-21) advises through the Observation Deck: it never admits, assigns tracks or exits.
    const advisory = await pool.query(
      `SELECT 1 FROM organizations WHERE org_type = 'REGULATOR' AND metadata->>'regulator_code' = $1
         AND metadata->>'participant_authority' = 'true' AND deleted_at IS NULL`,
      [body.regulator_code],
    );
    if ((advisory.rowCount ?? 0) > 0) {
      return { error: 'participant_authority_not_assignable', code: body.regulator_code };
    }
    await pool.query(
      `INSERT INTO application_regulators (id, org_id, application_id, regulator_id, review_status)
       VALUES ($1, $2, $3, $4, 'PENDING')
       ON CONFLICT (org_id, application_id, regulator_id) DO NOTHING`,
      [randomUUID(), org, id, regulatorId],
    );
    // An application that reaches NAMFISA without naming a cohort is a Cohort 1 (microlending) application, as before cohorts existed.
    if (body.regulator_code === 'NAMFISA') {
      await pool.query(`UPDATE sandbox_applications SET cohort_code = 'MICROLENDING', updated_at = now() WHERE id = $1 AND org_id = $2 AND cohort_code IS NULL`, [id, org]);
    }
    return { application_id: id, regulator_id: regulatorId, regulator_code: body.regulator_code, review_status: 'PENDING' };
  }

  /** The supervisor's own act of placing an application on a track. Append-only event; the track column follows. */
  @Post('applications/:id/track-assignment')
  async assignTrack(
    @Param('id') id: string,
    @Body() body: { regulator_id?: string; track_code?: string; instrument_ref?: string; reason?: string },
    @Headers('x-user-id') userId?: string,
    @Headers('x-org-id') callerOrg?: string,
    @Headers() headers: Record<string, string | string[] | undefined> = {},
  ) {
    await requireDecision(headers);
    const pool = getPool();
    const auth = await authorizedApplication(pool, id, callerOrg, 'supervisor');
    if (auth.rowCount === 0) return { error: 'application_not_found' };
    if (!body.regulator_id || !(await isSupervisorFor(pool, body.regulator_id, callerOrg))) return { error: 'regulator_not_assigned' };
    const tracks = await domainCodes(pool, 'sandbox_track');
    if (!body.track_code || !tracks.includes(body.track_code)) return { error: 'invalid_track_code', valid: tracks };
    if (!body.instrument_ref?.trim() || !body.reason?.trim() || !userId) return { error: 'instrument_ref_and_reason_required' };
    const eventId = randomUUID();
    await pool.query(
      `INSERT INTO track_assignment_events (id, org_id, application_id, regulator_id, track_code, assigned_by_org_id, assigned_by_user_id, instrument_ref, reason)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [eventId, auth.rows[0].org_id, id, body.regulator_id, body.track_code, callerOrg, userId, body.instrument_ref.trim(), body.reason.trim()],
    );
    await pool.query(`UPDATE sandbox_applications SET track = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [body.track_code, id, auth.rows[0].org_id]);
    return { id: eventId, application_id: id, track_code: body.track_code };
  }

  /** A supervisor decision: named human, fresh MFA, an instrument and a reason. Append-only. */
  @Post('applications/:id/regulator-decisions')
  async recordDecision(
    @Param('id') id: string,
    @Body() body: { regulator_id?: string; decision_type_code?: string; decision_code?: string; instrument_ref?: string; reason?: string },
    @Headers('x-user-id') userId?: string,
    @Headers('x-org-id') callerOrg?: string,
    @Headers() headers: Record<string, string | string[] | undefined> = {},
  ) {
    await requireDecision(headers);
    const pool = getPool();
    const auth = await authorizedApplication(pool, id, callerOrg, 'supervisor');
    if (auth.rowCount === 0) return { error: 'application_not_found' };
    if (!body.regulator_id || !(await isSupervisorFor(pool, body.regulator_id, callerOrg))) return { error: 'regulator_not_assigned' };
    const types = await pool.query(`SELECT code, metadata->>'decision_domain' AS dom FROM type_definition WHERE domain = 'regulator_decision_type' AND active = true`);
    const type = types.rows.find((t) => t.code === body.decision_type_code);
    if (!type) return { error: 'invalid_decision_type_code', valid: types.rows.map((t) => t.code) };
    const codes = await domainCodes(pool, type.dom);
    if (!body.decision_code || !codes.includes(body.decision_code)) return { error: 'invalid_decision_code', valid: codes };
    if (!body.instrument_ref?.trim() || !body.reason?.trim()) return { error: 'instrument_ref_and_reason_required' };
    const mfa = String(headers['x-mfa-verified-at'] || '');
    if (!userId || !mfa) return { error: 'named_reviewer_required' };
    const eventId = randomUUID();
    await pool.query(
      `INSERT INTO regulator_decision_events (id, org_id, application_id, regulator_id, decision_type_code, decision_code, instrument_ref, reason, decided_by_user_id, mfa_verified_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [eventId, auth.rows[0].org_id, id, body.regulator_id, body.decision_type_code, body.decision_code, body.instrument_ref.trim(), body.reason.trim(), userId, mfa],
    );
    return { id: eventId, application_id: id, decision_type_code: body.decision_type_code, decision_code: body.decision_code };
  }

  @Get('applications/:id/regulator-decisions')
  async listDecisions(@Param('id') id: string, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const auth = await authorizedApplication(pool, id, callerOrg, 'read');
    if (auth.rowCount === 0) return { error: 'application_not_found' };
    const [decisions, tracks] = await Promise.all([
      pool.query(`SELECT * FROM regulator_decision_events WHERE application_id = $1 AND org_id = $2 ORDER BY created_at`, [id, auth.rows[0].org_id]),
      pool.query(`SELECT * FROM track_assignment_events WHERE application_id = $1 AND org_id = $2 ORDER BY created_at`, [id, auth.rows[0].org_id]),
    ]);
    return { decisions: decisions.rows, track_assignments: tracks.rows };
  }

  @Post('applications/:id/regulators/:regulatorId/review')
  async reviewRegulator(
    @Param('id') id: string,
    @Param('regulatorId') regulatorId: string,
    @Body() body: { review_status: string; reason?: string },
    @Headers('x-user-id') userId?: string,
    @Headers() headers: Record<string, string | string[] | undefined> = {},
   @Headers('x-org-id') callerOrg?: string) {
    await requireDecision(headers);
    const pool = getPool();
    if (!(await isSupervisorFor(pool, regulatorId, callerOrg))) return { error: 'assignment_not_found' };
    const reviewStatuses = await domainCodes(pool, 'application_regulator_review_status');
    if (!reviewStatuses.includes(body.review_status)) {
      return { error: 'invalid_review_status', valid: reviewStatuses };
    }
    const current = await pool.query(
      `SELECT id, org_id, review_status FROM application_regulators
       WHERE application_id = $1 AND regulator_id = $2 AND deleted_at IS NULL`,
      [id, regulatorId],
    );
    if (current.rowCount === 0) {
      return { error: 'assignment_not_found' };
    }
    const assignment = current.rows[0];
    await pool.query(
      `INSERT INTO application_regulator_review_log
         (status_log_id, org_id, application_regulator_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [randomUUID(), assignment.org_id, assignment.id, assignment.review_status, body.review_status, body.reason || null, userId || null],
    );
    await pool.query(
      `UPDATE application_regulators SET review_status = $1, reviewed_at = now(), updated_at = now() WHERE id = $2 AND org_id = $3`,
      [body.review_status, assignment.id, assignment.org_id],
    );
    return { application_id: id, regulator_id: regulatorId, review_status: body.review_status };
  }

  /** Each assigned supervisor's own position on one application, with the latest recorded
   *  reason. Two supervisors who disagree are shown side by side. The platform computes no
   *  combined verdict and names no lead. */
  @Get('applications/:id/supervisor-positions')
  async supervisorPositions(@Param('id') id: string, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const app = await authorizedApplication(pool, id, callerOrg, 'read');
    if (app.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    const { rows } = await pool.query(
      `SELECT ar.regulator_id, r.code AS regulator_code, r.name AS regulator_name, ar.review_status, ar.reviewed_at,
              (SELECT l.reason FROM application_regulator_review_log l
                WHERE l.application_regulator_id = ar.id ORDER BY l.changed_at DESC LIMIT 1) AS latest_reason
       FROM application_regulators ar JOIN regulators r ON r.id = ar.regulator_id
       WHERE ar.application_id = $1 AND ar.deleted_at IS NULL ORDER BY r.code`,
      [id],
    );
    const decided = new Set(rows.map((r) => r.review_status).filter((x) => x === 'APPROVED' || x === 'REJECTED'));
    return { application_id: id, positions: rows, disagreement: decided.size > 1, note: 'Each supervisor decides independently. No combined verdict is computed.' };
  }

  @Post('applications/:id/rail-products')
  async attachRailProduct(@Param('id') id: string, @Body() body: { rail_code: string }, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const app = await authorizedApplication(pool, id, callerOrg, 'applicant');
    if (app.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    const org = app.rows[0].org_id;
    const rail = await pool.query(
      `SELECT id FROM rail_products WHERE org_id = $1 AND code = $2 AND deleted_at IS NULL`,
      [PLATFORM_OPERATOR_ORG_ID, body.rail_code],
    );
    if (rail.rowCount === 0) {
      return { error: 'rail_product_not_found', code: body.rail_code };
    }
    await pool.query(
      `INSERT INTO application_rail_products (id, org_id, application_id, rail_product_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (org_id, application_id, rail_product_id) DO NOTHING`,
      [randomUUID(), org, id, rail.rows[0].id],
    );
    return { application_id: id, rail_code: body.rail_code };
  }

  /** Exit paths from config, so the console never hardcodes the list. */
  @Get('application-rejection-reasons')
  async applicationRejectionReasons() {
    const { rows } = await getPool().query(
      `SELECT code, label FROM type_definition WHERE domain = 'application_rejection_reason' AND active = true ORDER BY sort_order`,
    );
    return { reasons: rows };
  }

  /** The BoN FinTech Innovations Regulatory Framework as configuration: programmes, stages, risk considerations, outcomes and periods, each with its source. */
  @Get('regulatory-programmes')
  async regulatoryProgrammes() {
    const { rows } = await getPool().query(
      `SELECT domain, code, label, metadata FROM type_definition
       WHERE domain IN ('fintech_programme','fintech_framework_stage','fintech_risk_consideration','fintech_programme_outcome','fintech_framework_policy') AND active = true
       ORDER BY domain, sort_order`,
    );
    const by = (d: string) => rows.filter((r) => r.domain === d).map(({ code, label, metadata }) => ({ code, label, ...metadata }));
    return {
      programmes: by('fintech_programme'),
      stages: by('fintech_framework_stage'),
      risk_considerations: by('fintech_risk_consideration'),
      outcomes: by('fintech_programme_outcome'),
      policy: Object.fromEntries(rows.filter((r) => r.domain === 'fintech_framework_policy').map((r) => [r.code, r.metadata.value])),
    };
  }

  /** Observation Deck KPIs per cohort: applications by status, active tests, testing time used against the cohort limit, and progress reports due, late and submitted. Org scoped. */
  @Get('cohort-kpis')
  async cohortKpis(@Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const [apps, agreements, reports, limits] = await Promise.all([
      pool.query(`SELECT COALESCE(cohort_code, 'NONE') AS cohort, status, count(*)::int AS n FROM sandbox_applications WHERE org_id = $1 AND deleted_at IS NULL GROUP BY 1, 2`, [org]),
      pool.query(
        `SELECT COALESCE(a.cohort_code, 'NONE') AS cohort, t.starts_at, t.ends_at, t.status
         FROM testing_agreements t JOIN sandbox_applications a ON a.id = t.application_id
         WHERE t.org_id = $1 AND t.deleted_at IS NULL AND a.deleted_at IS NULL`,
        [org],
      ),
      pool.query(
        `SELECT COALESCE(a.cohort_code, 'NONE') AS cohort, r.status, count(*)::int AS n, COALESCE(sum(r.complaints_count), 0)::int AS complaints
         FROM sandbox_progress_reports r JOIN sandbox_applications a ON a.id = r.application_id
         WHERE r.org_id = $1 AND r.deleted_at IS NULL AND a.deleted_at IS NULL GROUP BY 1, 2`,
        [org],
      ),
      pool.query(`SELECT COALESCE(cohort_code, 'NONE') AS cohort, value_numeric FROM sandbox_process_parameters WHERE param_key = 'max_testing_months' AND effective_to IS NULL`),
    ]);
    const active = ['SUBMITTED', 'UNDER_REVIEW', 'SELECTED', 'AGREEMENT', 'TESTING', 'REPORTING'];
    const limitBy = new Map<string, number>(limits.rows.map((r) => [r.cohort, Number(r.value_numeric)]));
    const cohorts = new Map<string, any>();
    const get = (c: string) => {
      if (!cohorts.has(c)) cohorts.set(c, { cohort: c, applications: { total: 0, active_tests: 0, by_status: {} as Record<string, number> }, testing: { agreements: 0, limit_months: limitBy.get(c) ?? null, over_limit: 0, longest_months: 0 }, reports: { by_status: {} as Record<string, number>, complaints: 0 } });
      return cohorts.get(c);
    };
    for (const r of apps.rows) {
      const c = get(r.cohort);
      c.applications.total += r.n;
      c.applications.by_status[r.status] = r.n;
      if (active.includes(r.status)) c.applications.active_tests += r.n;
    }
    const now = Date.now();
    for (const r of agreements.rows) {
      if (!r.starts_at) continue;
      const c = get(r.cohort);
      const end = r.ends_at ? Math.min(new Date(r.ends_at).getTime(), now) : now;
      const months = Math.max(0, (end - new Date(r.starts_at).getTime()) / (30.4375 * 86_400_000));
      c.testing.agreements += 1;
      c.testing.longest_months = Math.max(c.testing.longest_months, Math.round(months * 10) / 10);
      if (c.testing.limit_months != null && months > c.testing.limit_months) c.testing.over_limit += 1;
    }
    for (const r of reports.rows) {
      const c = get(r.cohort);
      c.reports.by_status[r.status] = r.n;
      c.reports.complaints += r.complaints;
    }
    return { org_id: org, generated_at: new Date().toISOString(), cohorts: [...cohorts.values()] };
  }

  @Get('exit-onward-paths')
  async exitOnwardPaths() {
    const { rows } = await getPool().query(
      `SELECT code, label, metadata->>'regulator_code' AS regulator_code FROM type_definition
       WHERE domain = 'exit_onward_path' AND active = true ORDER BY sort_order`,
    );
    return { onward_paths: rows };
  }

  /** Rubric catalogue: the generic default plus regulator-specific rubrics (0077). */
  @Get('eligibility-rubrics')
  async listRubrics() {
    const { rows } = await getPool().query(
      `SELECT id, name, regulator_code, weights, pass_threshold, min_dimension, metadata
       FROM eligibility_rubric_configs WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY regulator_code NULLS FIRST, created_at`,
      [PLATFORM_OPERATOR_ORG_ID],
    );
    return { rubrics: rows, note: 'Advisory scoring only. The regulator decides admission.' };
  }

  @Post('applications/:id/eligibility-check')
  async eligibilityCheck(
    @Param('id') id: string,
    @Body() body: { scores: Record<string, number>; regulator_code?: string },
    @Query('regulator_code') regulatorQuery?: string,
   @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const app = await authorizedApplication(pool, id, callerOrg, 'read');
    if (app.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    // Regulator-specific rubric when requested; otherwise the generic default (regulator_code NULL).
    // Previously this always took the oldest rubric row regardless of which supervisor was reviewing.
    const regulatorCode = (regulatorQuery || body?.regulator_code || '').trim() || null;
    const rubric = regulatorCode
      ? await pool.query(
          `SELECT name, regulator_code, weights, pass_threshold, min_dimension, metadata FROM eligibility_rubric_configs
           WHERE org_id = $1 AND regulator_code = $2 AND (cohort_code IS NULL OR cohort_code = $3) AND deleted_at IS NULL
           ORDER BY (cohort_code IS NOT NULL) DESC, created_at DESC LIMIT 1`,
          [PLATFORM_OPERATOR_ORG_ID, regulatorCode, app.rows[0].cohort_code],
        )
      : await pool.query(
          `SELECT name, regulator_code, weights, pass_threshold, min_dimension, metadata FROM eligibility_rubric_configs
           WHERE org_id = $1 AND regulator_code IS NULL AND deleted_at IS NULL ORDER BY created_at LIMIT 1`,
          [PLATFORM_OPERATOR_ORG_ID],
        );
    if (rubric.rowCount === 0) {
      return { error: 'no_rubric_configured', regulator_code: regulatorCode };
    }
    const weights: Record<string, number> = rubric.rows[0].weights;
    const unknownDimensions = Object.keys(body?.scores || {}).filter((d) => !(d in weights));
    if (unknownDimensions.length > 0) {
      return { error: 'unknown_rubric_dimensions', unknown: unknownDimensions, expected: Object.keys(weights) };
    }
    const outOfRange = Object.entries(body?.scores || {}).filter(([, v]) => typeof v !== 'number' || v < 0 || v > 100);
    if (outOfRange.length > 0) {
      return { error: 'scores_must_be_numbers_0_to_100', invalid: outOfRange.map(([k]) => k) };
    }
    const passThreshold = Number(rubric.rows[0].pass_threshold);
    const minDimension = Number(rubric.rows[0].min_dimension);
    let weighted = 0;
    let minScore = 100;
    for (const [dimension, weight] of Object.entries(weights)) {
      const score = Number(body.scores?.[dimension] ?? 0);
      weighted += (score * Number(weight)) / 100;
      minScore = Math.min(minScore, score);
    }
    const passed = weighted >= passThreshold && minScore >= minDimension;
    const snapshot = {
      rubric_name: rubric.rows[0].name,
      regulator_code: rubric.rows[0].regulator_code || null,
      dimensions: rubric.rows[0].metadata?.dimensions || null,
      scores: body.scores,
      weighted_score: Math.round(weighted * 100) / 100,
      min_dimension_score: minScore,
      pass_threshold: passThreshold,
      min_dimension: minDimension,
      passed,
      evaluated_at: new Date().toISOString(),
      // H63/docs/PRD.md: this score is advisory input to the regulator's own
      // decision, never a track-assignment mechanism — labeled on every snapshot
      // so the fintech sees the same "advisory, not a decision" framing as the API.
      advisory_only: true,
      advisory_note:
        'This score is advisory input to the assigned regulator\'s own decision. It is never used to set or change sandbox_applications.track, and does not itself approve, reject, or license anything.',
    };
    await pool.query(`UPDATE sandbox_applications SET eligibility_snapshot = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [
      JSON.stringify(snapshot),
      id, app.rows[0].org_id]);
    return snapshot;
  }

  @Post('applications/:id/transition')
  async transition(@Param('id') id: string, @Body() body: { status: string; reason?: string; reason_code?: string }, @Headers() headers: Record<string, string | string[] | undefined> = {}, @Headers('x-org-id') callerOrg?: string) {
    const applicantTargets = (await getPool().query(`SELECT code FROM type_definition WHERE domain = 'applicant_transition_target' AND active = true`)).rows.map((r: { code: string }) => r.code);
    // Submitting or withdrawing is the applicant's own act. Every other status is a regulator decision.
    if (!applicantTargets.includes(String(body?.status))) await requireDecision(headers);
    const pool = getPool();
    const current = await authorizedApplication(pool, id, callerOrg, applicantTargets.includes(String(body?.status)) ? 'applicant' : 'supervisor');
    if (current.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    const orgId = current.rows[0].org_id;
    const fromStatus = current.rows[0].status;
    const allowed = await allowedTransitions(pool, fromStatus);
    if (!allowed.includes(body.status)) {
      return { error: 'invalid_transition', from: fromStatus, to: body.status, allowed };
    }
    // A refusal states its reasons: a code from the catalogue and written reasons.
    if (body.status === 'REJECTED') {
      const codes = await domainCodes(pool, 'application_rejection_reason');
      if (!body.reason_code || !codes.includes(body.reason_code)) {
        return { error: 'rejection_reason_code_required', allowed: codes };
      }
      if (!body.reason || !body.reason.trim()) {
        return { error: 'rejection_written_reasons_required' };
      }
    }
    // G-056: SUBMITTED requires an ACTIVE innovator_profile for the applicant org (fail closed).
    if (body.status === 'SUBMITTED') {
      const profileOrgId = current.rows[0].applicant_org_id || current.rows[0].org_id;
      // identity-service owns innovator_profile: read it over HTTP, fail closed when it is unreachable.
      let active = false;
      try {
        const r = await serviceFetch(`${UPSTREAM_IDENTITY}/innovator-profiles/${profileOrgId}/active`);
        active = r.ok && (await r.json()).active === true;
      } catch { active = false; }
      if (!active) {
        return { error: 'innovator_profile_required' };
      }
    }
    // Stage 1 gate: a regulator with a requirements catalogue (e.g. NAMFISA) must have every
    // required item evidenced before submission, and again before selection (a regulator can
    // be assigned after submission).
    if (body.status === 'SUBMITTED' || (fromStatus === 'UNDER_REVIEW' && body.status === 'SELECTED')) {
      const missing = await missingRequirements(pool, id, await assignedRegulatorCodes(pool, id));
      if (missing.length > 0) {
        return {
          error: 'application_requirements_incomplete',
          missing: missing.map((m) => ({ code: m.code, label: m.label, regulator_code: m.regulator_code })),
        };
      }
    }
    // Stage 6 gate: regulators whose process has progress reports require an ACCEPTED final
    // report before exit.
    if (fromStatus === 'REPORTING' && body.status === 'EXITED') {
      const reporting = await reportingRegulators(pool, await assignedRegulatorCodes(pool, id));
      if (reporting.length > 0) {
        const finalReport = await pool.query(
          `SELECT 1 FROM sandbox_progress_reports
           WHERE application_id = $1 AND report_type_code = 'FINAL' AND status = 'ACCEPTED' AND deleted_at IS NULL
           LIMIT 1`,
          [id],
        );
        if (finalReport.rowCount === 0) {
          return { error: 'final_progress_report_not_accepted', regulators: reporting };
        }
      }
    }
    if (fromStatus === 'UNDER_REVIEW' && body.status === 'SELECTED') {
      const regs = await pool.query(
        `SELECT r.code, ar.review_status
         FROM application_regulators ar JOIN regulators r ON r.id = ar.regulator_id
         WHERE ar.application_id = $1 AND ar.deleted_at IS NULL`,
        [id],
      );
      if (regs.rowCount === 0) {
        return { error: 'no_regulators_assigned' };
      }
      const notApproved = regs.rows.filter((r) => r.review_status !== 'APPROVED');
      if (notApproved.length > 0) {
        return {
          error: 'dual_regulator_approval_required',
          pending: notApproved.map((r) => ({ regulator: r.code, review_status: r.review_status })),
        };
      }
    }
    await pool.query(
      `INSERT INTO sandbox_application_status_log (status_log_id, org_id, application_id, old_status, new_status, reason, reason_code)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [randomUUID(), orgId, id, fromStatus, body.status, body.reason || null, body.status === 'REJECTED' ? body.reason_code : null],
    );
    const submittedAtClause = body.status === 'SUBMITTED' ? ', submitted_at = now()' : '';
    await pool.query(
      `UPDATE sandbox_applications SET status = $1, updated_at = now()${submittedAtClause} WHERE id = $2 AND org_id = $3`,
      [body.status, id, current.rows[0].org_id],
    );

    // U140: withdrawal suspends any linked workspace (audit trail preserved) rather
    // than leaving it running or requiring a separate manual cleanup step. Destroy
    // stays a deliberate human action.
    if (body.status === 'WITHDRAWN') {
      try {
        const wsResp = await serviceFetch(`${UPSTREAM_WORKSPACES}?application_id=${id}`, {
          headers: { 'x-org-id': orgId },
        });
        const wsList = wsResp.ok ? await wsResp.json() : { workspaces: [] };
        const active = (wsList.workspaces || []).filter((w: { status: string }) => w.status === 'READY');
        for (const w of active) {
          await serviceFetch(`${UPSTREAM_WORKSPACES}/${w.id}/transition`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-org-id': orgId },
            body: JSON.stringify({ status: 'SUSPENDED', reason: 'application_withdrawn' }),
          });
        }
      } catch {
        // Best-effort — the application's own status transition is the source of
        // truth; a workspace cleanup failure must not roll it back.
      }
    }

    // R121: an SLA clock note lands in sandbox_activity_logs either way (see
    // request-info/info-received below) — no extra work needed here.
    return { id, status: body.status };
  }

  /** R121 — requesting more info pauses the SLA clock (H64): the fintech's own
   *  activity_summary and applications/:id already surface info_requested_at, and
   *  the SLA reporting math treats time spent info_requested as excluded once
   *  info-received clears it (see the note on sla_due_at below). */
  @Post('applications/:id/request-info')
  async requestInfo(@Param('id') id: string, @Body() body: { note?: string }, @Headers() headers: Record<string, string | string[] | undefined> = {}, @Headers('x-org-id') callerOrg?: string) {
    await requireDecision(headers);
    const pool = getPool();
    const app = await authorizedApplication(pool, id, callerOrg, 'supervisor');
    if (app.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    if (app.rows[0].info_requested_at) {
      return { error: 'info_already_requested', since: app.rows[0].info_requested_at };
    }
    await pool.query(`UPDATE sandbox_applications SET info_requested_at = now(), updated_at = now() WHERE id = $1 AND org_id = $2`, [id, app.rows[0].org_id]);
    await pool.query(
      `INSERT INTO sandbox_activity_logs (id, org_id, application_id, activity_type, summary)
       VALUES ($1, $2, $3, 'INFO_REQUESTED', $4)`,
      [randomUUID(), app.rows[0].org_id, id, body.note || null],
    );
    return { id, info_requested_at: new Date().toISOString(), note: 'SLA clock paused until info-received' };
  }

  @Post('applications/:id/info-received')
  async infoReceived(@Param('id') id: string, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const app = await authorizedApplication(pool, id, callerOrg, 'applicant');
    if (app.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    if (!app.rows[0].info_requested_at) {
      return { error: 'info_not_currently_requested' };
    }
    await pool.query(`UPDATE sandbox_applications SET info_requested_at = NULL, updated_at = now() WHERE id = $1 AND org_id = $2`, [id, app.rows[0].org_id]);
    await pool.query(
      `INSERT INTO sandbox_activity_logs (id, org_id, application_id, activity_type, summary)
       VALUES ($1, $2, $3, 'INFO_RECEIVED', NULL)`,
      [randomUUID(), app.rows[0].org_id, id],
    );
    return { id, info_requested_at: null, note: 'SLA clock resumed' };
  }

  /** R119 — case officer assignment. Round-robin by current open caseload among
   *  REGULATOR-role users (docs/open-questions.md: "sector expertise" routing needs
   *  a real staffing model this sandbox doesn't have; least-loaded is the honest
   *  MVP rule). Re-assignable by an admin passing user_id explicitly. */
  @Post('applications/:id/assign-case-officer')
  async assignCaseOfficer(
    @Param('id') id: string,
    @Body() body: { user_id?: string },
    @Headers('x-member-role') memberRole?: string,
   @Headers('x-org-id') callerOrg?: string) {
    if (!requirePlatformAdmin(memberRole)) {
      return { error: 'forbidden', detail: 'PLATFORM_ADMIN role required' };
    }
    const pool = getPool();
    const app = await authorizedApplication(pool, id, callerOrg, 'operator');
    if (app.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    let userId = body.user_id;
    if (!userId) {
      const { rows } = await pool.query(
        `SELECT u.id, count(sa.id)::int AS open_caseload
         FROM users u
         LEFT JOIN sandbox_applications sa
           ON sa.assigned_case_officer_user_id = u.id
          AND sa.status NOT IN ('EXITED', 'REJECTED', 'WITHDRAWN')
          AND sa.deleted_at IS NULL
         WHERE u.role = 'REGULATOR' AND u.deleted_at IS NULL
         GROUP BY u.id
         ORDER BY open_caseload ASC, u.id ASC
         LIMIT 1`,
      );
      if (rows.length === 0) {
        return { error: 'no_regulator_users_available' };
      }
      userId = rows[0].id;
    }
    await pool.query(`UPDATE sandbox_applications SET assigned_case_officer_user_id = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [
      userId,
      id, app.rows[0].org_id]);
    await pool.query(
      `INSERT INTO sandbox_application_status_log (status_log_id, org_id, application_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, $4, $4, $5, $6)`,
      [randomUUID(), app.rows[0].org_id, id, app.rows[0].status, `case_officer_reassigned:${memberRole}:${userId}`, userId],
    );
    return { id, assigned_case_officer_user_id: userId };
  }

  /** R127 — a case officer's caseload, visible instead of invisible-to-the-system. */
  @Get('case-officers/:userId/caseload')
  async caseOfficerCaseload(@Param('userId') userId: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, title, status, submitted_at FROM sandbox_applications
       WHERE assigned_case_officer_user_id = $1 AND status NOT IN ('EXITED', 'REJECTED', 'WITHDRAWN') AND deleted_at IS NULL
       ORDER BY submitted_at ASC NULLS LAST`,
      [userId],
    );
    return { user_id: userId, active_caseload: rows.length, applications: rows };
  }

  @Post('applications/:id/testing-agreement')
  async createTestingAgreement(
    @Param('id') id: string,
    @Body()
    body: {
      consumer_cap?: number;
      max_txn_value?: number;
      starts_at?: string;
      ends_at?: string;
      regulator_code?: string;
      total_value_cap?: number;
      txn_volume_cap?: number;
      report_frequency_days?: number;
      kpis?: Array<{ code: string; target: string }>;
      capital_safeguard_amount?: number;
      disclosure_confirmed?: boolean;
      participant_consent_count?: number;
    },
    @Headers() headers: Record<string, string | string[] | undefined> = {},
   @Headers('x-org-id') callerOrg?: string) {
    await requireDecision(headers);
    const pool = getPool();
    const app = await authorizedApplication(pool, id, callerOrg, 'supervisor');
    if (app.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    if (app.rows[0].status !== 'AGREEMENT') {
      return { error: 'invalid_state', expected: 'AGREEMENT', current: app.rows[0].status };
    }
    const assigned = await assignedRegulatorCodes(pool, id);
    const regulatorCode = body.regulator_code || (assigned.includes('NAMFISA') ? 'NAMFISA' : assigned[0] || null);
    if (regulatorCode && !assigned.includes(regulatorCode)) {
      return { error: 'regulator_not_assigned', regulator_code: regulatorCode, assigned };
    }
    for (const [field, value] of Object.entries({
      total_value_cap: body.total_value_cap,
      txn_volume_cap: body.txn_volume_cap,
      report_frequency_days: body.report_frequency_days,
      capital_safeguard_amount: body.capital_safeguard_amount,
      participant_consent_count: body.participant_consent_count,
    })) {
      if (value != null && (typeof value !== 'number' || !Number.isFinite(value) || value < 0)) {
        return { error: 'invalid_safeguard_value', field };
      }
    }
    // Testing period limit from the regulator's process parameters (NAMFISA: 24 months).
    if (regulatorCode && body.starts_at && body.ends_at) {
      const maxMonths = await processParameter(pool, regulatorCode, 'max_testing_months', app.rows[0].cohort_code);
      const start = new Date(body.starts_at);
      const end = new Date(body.ends_at);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
        return { error: 'invalid_testing_period', detail: 'ends_at must be after starts_at' };
      }
      if (maxMonths != null) {
        const limit = new Date(start);
        limit.setMonth(limit.getMonth() + maxMonths);
        if (end > limit) {
          return {
            error: 'testing_period_exceeds_regulator_maximum',
            regulator_code: regulatorCode,
            max_testing_months: maxMonths,
            latest_allowed_end: limit.toISOString(),
          };
        }
      }
    }
    const reportFrequency =
      body.report_frequency_days ??
      (regulatorCode ? await processParameter(pool, regulatorCode, 'default_report_frequency_days', app.rows[0].cohort_code) : null);
    const consumerCap = body.consumer_cap ?? 100;
    const limit = await pool.query(
      `SELECT metadata->>'value' AS v FROM type_definition
       WHERE domain = 'testing_agreement_limit' AND code = 'CONSUMER_CAP_MAX' AND active = true`,
    );
    const capMax = Number(limit.rows[0]?.v);
    if (!Number.isFinite(capMax)) {
      return { error: 'consumer_cap_limit_not_configured' };
    }
    if (!Number.isInteger(consumerCap) || consumerCap < 1 || consumerCap > capMax) {
      return { error: 'consumer_cap_out_of_range', min: 1, max: capMax };
    }
    const taId = randomUUID();
    try {
      await pool.query(
        `INSERT INTO testing_agreements
           (id, org_id, application_id, consumer_cap, max_txn_value, starts_at, ends_at, signed_at,
            regulator_code, total_value_cap, txn_volume_cap, report_frequency_days, kpis,
            capital_safeguard_amount, disclosure_confirmed_at, participant_consent_count)
         VALUES ($1, $2, $3, $4, $5, $6, $7, now(), $8, $9, $10, $11, $12, $13, $14, $15)`,
        [
          taId,
          app.rows[0].org_id,
          id,
          consumerCap,
          body.max_txn_value ?? null,
          body.starts_at ?? null,
          body.ends_at ?? null,
          regulatorCode,
          body.total_value_cap ?? null,
          body.txn_volume_cap ?? null,
          reportFrequency,
          JSON.stringify(body.kpis || []),
          body.capital_safeguard_amount ?? null,
          body.disclosure_confirmed ? new Date().toISOString() : null,
          body.participant_consent_count ?? 0,
        ],
      );
    } catch (e: unknown) {
      const detail = e instanceof Error ? e.message : String(e);
      return { error: 'testing_agreement_invalid', detail };
    }
    return {
      id: taId,
      application_id: id,
      status: 'SIGNED',
      regulator_code: regulatorCode,
      report_frequency_days: reportFrequency,
      note: 'Records the safeguards the regulator set. Buffr enforces them; it does not set them.',
    };
  }

  /** Stage 5/6: schedule a periodic or final progress report. */
  @Post('applications/:id/progress-reports')
  async createProgressReport(
    @Param('id') id: string,
    @Body() body: { report_type_code?: string; due_at?: string; period_start?: string; period_end?: string; regulator_code?: string },
   @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const app = await authorizedApplication(pool, id, callerOrg, 'supervisor');
    if (app.rowCount === 0) return { error: 'application_not_found' };
    if (!['TESTING', 'REPORTING'].includes(app.rows[0].status)) {
      return { error: 'invalid_state', expected: ['TESTING', 'REPORTING'], current: app.rows[0].status };
    }
    const type = body.report_type_code || 'PERIODIC';
    const types = await domainCodes(pool, 'progress_report_type');
    if (!types.includes(type)) return { error: 'invalid_report_type', valid: types };
    const due = body.due_at ? new Date(body.due_at) : null;
    if (!due || Number.isNaN(due.getTime())) return { error: 'due_at_required' };
    const reportId = randomUUID();
    const org = app.rows[0].org_id;
    await pool.query(
      `INSERT INTO sandbox_progress_reports
         (id, org_id, application_id, regulator_code, report_type_code, status, period_start, period_end, due_at)
       VALUES ($1, $2, $3, $4, $5, 'DUE', $6, $7, $8)`,
      [reportId, org, id, body.regulator_code || null, type, body.period_start || null, body.period_end || null, due.toISOString()],
    );
    await pool.query(
      `INSERT INTO sandbox_progress_report_status_log (status_log_id, org_id, report_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'DUE', 'scheduled')`,
      [randomUUID(), org, reportId],
    );
    return { id: reportId, application_id: id, report_type_code: type, status: 'DUE', due_at: due.toISOString() };
  }

  @Get('applications/:id/progress-reports')
  async listProgressReports(@Param('id') id: string, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    if ((await authorizedApplication(pool, id, callerOrg, 'read')).rowCount === 0) return { error: 'application_not_found' };
    await markLateReports(pool, id);
    const { rows } = await pool.query(
      `SELECT id, regulator_code, report_type_code, status, period_start, period_end, due_at, submitted_at,
              sections, kpi_results, complaints_count, reviewer_note, created_at
       FROM sandbox_progress_reports WHERE application_id = $1 AND deleted_at IS NULL
       ORDER BY due_at`,
      [id],
    );
    const sections = await pool.query(
      `SELECT code, label, COALESCE((metadata->>'required')::boolean, false) AS required
       FROM type_definition WHERE domain = 'progress_report_section' AND active = true ORDER BY sort_order`,
    );
    return {
      application_id: id,
      reports: rows,
      required_sections: sections.rows,
      late_count: rows.filter((r) => r.status === 'LATE').length,
    };
  }

  /** Participant submits the report; every required section must be present. */
  @Post('progress-reports/:reportId/submit')
  async submitProgressReport(
    @Param('reportId') reportId: string,
    @Body() body: { sections?: Record<string, string>; kpi_results?: unknown[]; complaints_count?: number },
    @Headers('x-user-id') userId?: string,
   @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const report = await authorizedChild(pool, 'sandbox_progress_reports', reportId, callerOrg, 'applicant');
    if (report.rowCount === 0) return { error: 'report_not_found' };
    const r = report.rows[0];
    if (!['DUE', 'LATE', 'RETURNED'].includes(r.status)) {
      return { error: 'invalid_state', expected: ['DUE', 'LATE', 'RETURNED'], current: r.status };
    }
    const required = await pool.query(
      `SELECT code FROM type_definition WHERE domain = 'progress_report_section' AND active = true
       AND COALESCE((metadata->>'required')::boolean, false) = true`,
    );
    const provided = body?.sections || {};
    const missing = required.rows
      .map((x) => x.code as string)
      .filter((code) => !provided[code] || String(provided[code]).trim() === '');
    if (missing.length > 0) return { error: 'progress_report_sections_missing', missing };
    if (body.complaints_count != null && (!Number.isInteger(body.complaints_count) || body.complaints_count < 0)) {
      return { error: 'complaints_count_must_be_non_negative_integer' };
    }
    await pool.query(
      `INSERT INTO sandbox_progress_report_status_log
         (status_log_id, org_id, report_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, $4, 'SUBMITTED', $5, $6)`,
      [randomUUID(), r.org_id, reportId, r.status, r.status === 'LATE' ? 'submitted_late' : 'submitted', userId || null],
    );
    await pool.query(
      `UPDATE sandbox_progress_reports
       SET status = 'SUBMITTED', submitted_at = now(), sections = $2, kpi_results = $3, complaints_count = $4, updated_at = now()
       WHERE id = $1 AND org_id = $5`,
      [reportId, JSON.stringify(provided), JSON.stringify(body.kpi_results || []), body.complaints_count ?? null, report.rows[0].org_id],
    );
    return { id: reportId, status: 'SUBMITTED', submitted_late: r.status === 'LATE' };
  }

  /** Regulator accepts or returns a submitted report. */
  @Post('progress-reports/:reportId/review')
  async reviewProgressReport(
    @Param('reportId') reportId: string,
    @Body() body: { status: string; reviewer_note?: string },
    @Headers('x-user-id') userId?: string,
    @Headers() headers: Record<string, string | string[] | undefined> = {},
   @Headers('x-org-id') callerOrg?: string) {
    await requireDecision(headers);
    if (!['ACCEPTED', 'RETURNED'].includes(body?.status)) {
      return { error: 'invalid_status', valid: ['ACCEPTED', 'RETURNED'] };
    }
    const pool = getPool();
    const report = await authorizedChild(pool, 'sandbox_progress_reports', reportId, callerOrg, 'supervisor');
    if (report.rowCount === 0) return { error: 'report_not_found' };
    if (report.rows[0].status !== 'SUBMITTED') {
      return { error: 'invalid_state', expected: 'SUBMITTED', current: report.rows[0].status };
    }
    await pool.query(
      `INSERT INTO sandbox_progress_report_status_log
         (status_log_id, org_id, report_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, 'SUBMITTED', $4, $5, $6)`,
      [randomUUID(), report.rows[0].org_id, reportId, body.status, body.reviewer_note || null, userId || null],
    );
    await pool.query(
      `UPDATE sandbox_progress_reports SET status = $1, reviewer_note = $2, updated_at = now() WHERE id = $3 AND org_id = $4`,
      [body.status, body.reviewer_note || null, reportId, report.rows[0].org_id],
    );
    return { id: reportId, status: body.status };
  }

  @Post('applications/:id/activity')
  async logActivity(
    @Param('id') id: string,
    @Body() body: { activity_type: string; summary?: string; metrics?: Record<string, unknown> },
   @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const app = await authorizedApplication(pool, id, callerOrg, 'applicant');
    if (app.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    const activityId = randomUUID();
    await pool.query(
      `INSERT INTO sandbox_activity_logs (id, org_id, application_id, activity_type, summary, metrics)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [activityId, app.rows[0].org_id, id, body.activity_type, body.summary || null, JSON.stringify(body.metrics || {})],
    );
    return { id: activityId, application_id: id, activity_type: body.activity_type };
  }

  @Get('applications/:id/activity-summary')
  async activitySummary(@Param('id') id: string, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    if ((await authorizedApplication(pool, id, callerOrg, 'read')).rowCount === 0) return { error: 'application_not_found' };
    const { rows } = await pool.query(
      `SELECT
         COALESCE(SUM((metrics->>'consumer_count')::numeric), 0) AS consumer_count,
         COALESCE(SUM((metrics->>'txn_value')::numeric), 0) AS txn_value,
         COALESCE(SUM((metrics->>'txn_count')::numeric), 0) AS txn_count,
         count(*) AS activity_count
       FROM sandbox_activity_logs
       WHERE application_id = $1`,
      [id],
    );
    return {
      application_id: id,
      consumer_count: Number(rows[0].consumer_count),
      txn_value: Number(rows[0].txn_value),
      txn_count: Number(rows[0].txn_count),
      activity_count: Number(rows[0].activity_count),
    };
  }

  @Post('applications/:id/exit-certificate')
  async createExitCertificate(
    @Param('id') id: string,
    @Body() body: { onward_path: string; evidence?: Record<string, unknown> },
    @Headers() headers: Record<string, string | string[] | undefined> = {},
   @Headers('x-org-id') callerOrg?: string) {
    await requireDecision(headers);
    const pool = getPool();
    const onwardPaths = await domainCodes(pool, 'exit_onward_path');
    if (!body.onward_path || !onwardPaths.includes(body.onward_path)) {
      return {
        error: 'onward_path_required',
        allowed: onwardPaths,
        note: 'Exit evidence only. Never a licence.',
      };
    }
    const app = await authorizedApplication(pool, id, callerOrg, 'supervisor');
    if (app.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    if (!['REPORTING', 'EXITED'].includes(app.rows[0].status)) {
      return { error: 'invalid_state', expected: 'REPORTING', current: app.rows[0].status };
    }
    const certId = randomUUID();
    await pool.query(
      `INSERT INTO sandbox_exit_certificates (id, org_id, application_id, status, onward_path, evidence)
       VALUES ($1, $2, $3, 'DRAFT', $4, $5)`,
      [certId, app.rows[0].org_id, id, body.onward_path, JSON.stringify(body.evidence || {})],
    );
    await pool.query(
      `INSERT INTO sandbox_exit_certificate_status_log (status_log_id, org_id, certificate_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'DRAFT', 'created')`,
      [randomUUID(), app.rows[0].org_id, certId],
    );
    return {
      id: certId,
      application_id: id,
      status: 'DRAFT',
      onward_path: body.onward_path,
      note: 'Hand-assembled certificate. The case officer supplies the evidence. Never an automatic licence.',
    };
  }

  @Post('exit-certificates/:id/issue')
  async issueExitCertificate(@Param('id') id: string, @Headers() headers: Record<string, string | string[] | undefined> = {}, @Headers('x-org-id') callerOrg?: string) {
    await requireDecision(headers);
    const pool = getPool();
    const cert = await authorizedChild(pool, 'sandbox_exit_certificates', id, callerOrg, 'supervisor');
    if (cert.rowCount === 0) {
      return { error: 'certificate_not_found' };
    }
    if (cert.rows[0].status !== 'DRAFT') {
      return { error: 'invalid_state', expected: 'DRAFT', current: cert.rows[0].status };
    }
    await pool.query(
      `INSERT INTO sandbox_exit_certificate_status_log (status_log_id, org_id, certificate_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'DRAFT', 'ISSUED', 'issued_sandbox_exit_evidence_not_a_licence')`,
      [randomUUID(), cert.rows[0].org_id, id],
    );
    await pool.query(
      `UPDATE sandbox_exit_certificates SET status = 'ISSUED', issued_at = now(), updated_at = now() WHERE id = $1 AND org_id = $2`,
      [id, cert.rows[0].org_id],
    );
    return {
      id,
      status: 'ISSUED',
      note: 'Sandbox exit evidence ISSUED. Not a BoN, NAMFISA or CRAN licence.',
    };
  }

  @Post('exit-certificates/:id/revoke')
  async revokeExitCertificate(
    @Param('id') id: string,
    @Body() body: { reason?: string },
    @Headers() headers: Record<string, string | string[] | undefined> = {},
   @Headers('x-org-id') callerOrg?: string) {
    await requireDecision(headers);
    const pool = getPool();
    const cert = await authorizedChild(pool, 'sandbox_exit_certificates', id, callerOrg, 'supervisor');
    if (cert.rowCount === 0) {
      return { error: 'certificate_not_found' };
    }
    if (cert.rows[0].status !== 'ISSUED') {
      return { error: 'invalid_state', expected: 'ISSUED', current: cert.rows[0].status };
    }
    await pool.query(
      `INSERT INTO sandbox_exit_certificate_status_log (status_log_id, org_id, certificate_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'ISSUED', 'REVOKED', $4)`,
      [randomUUID(), cert.rows[0].org_id, id, body.reason || 'revoked'],
    );
    await pool.query(
      `UPDATE sandbox_exit_certificates SET status = 'REVOKED', updated_at = now() WHERE id = $1 AND org_id = $2`,
      [id, cert.rows[0].org_id],
    );
    return { id, status: 'REVOKED', note: 'Certificate revoked after issue. Sandbox evidence only.' };
  }

  @Post('exit-certificates/:id/reject')
  async rejectExitCertificate(
    @Param('id') id: string,
    @Body() body: { reject_reason_code: string; reject_notes?: string },
    @Headers() headers: Record<string, string | string[] | undefined> = {},
   @Headers('x-org-id') callerOrg?: string) {
    await requireDecision(headers);
    const pool = getPool();
    const allowed = await domainCodes(pool, 'exit_reject_reason');
    if (!body.reject_reason_code || !allowed.includes(body.reject_reason_code)) {
      return { error: 'reject_reason_code_required', allowed };
    }
    const cert = await authorizedChild(pool, 'sandbox_exit_certificates', id, callerOrg, 'supervisor');
    if (cert.rowCount === 0) {
      return { error: 'certificate_not_found' };
    }
    if (!['DRAFT', 'ISSUED'].includes(cert.rows[0].status)) {
      return { error: 'invalid_state', current: cert.rows[0].status };
    }
    const old = cert.rows[0].status as string;
    await pool.query(
      `UPDATE sandbox_exit_certificates
       SET status = 'REVOKED', reject_reason_code = $2, reject_notes = $3, updated_at = now()
       WHERE id = $1 AND org_id = $4`,
      [id, body.reject_reason_code, body.reject_notes || null, cert.rows[0].org_id],
    );
    await pool.query(
      `INSERT INTO sandbox_exit_certificate_status_log (status_log_id, org_id, certificate_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, $4, 'REVOKED', $5)`,
      [
        randomUUID(),
        cert.rows[0].org_id,
        id,
        old,
        `reject:${body.reject_reason_code}`,
      ],
    );
    return {
      id,
      status: 'REVOKED',
      reject_reason_code: body.reject_reason_code,
      note: 'Rejected with a reason from the exit_reject_reason catalogue. Not a licence denial.',
    };
  }

  @Get('applications/:id/exit-pack')
  async exitPack(@Param('id') id: string, @Res() res: Response, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const app = await authorizedApplication(pool, id, callerOrg, 'read');
    if (app.rowCount === 0) {
      res.status(404).json({ error: 'application_not_found' });
      return;
    }
    await markLateReports(pool, id);
    const [regulators, railProducts, testingAgreement, activity, certificates, items, reports] = await Promise.all([
      pool.query(
        `SELECT r.code, r.name, ar.review_status, ar.reviewed_at
         FROM application_regulators ar JOIN regulators r ON r.id = ar.regulator_id
         WHERE ar.application_id = $1 AND ar.deleted_at IS NULL`,
        [id],
      ),
      pool.query(
        `SELECT rp.code, rp.name, rp.category
         FROM application_rail_products arp JOIN rail_products rp ON rp.id = arp.rail_product_id
         WHERE arp.application_id = $1 AND arp.deleted_at IS NULL`,
        [id],
      ),
      pool.query(
        `SELECT consumer_cap, max_txn_value, currency_code, starts_at, ends_at, signed_at,
                regulator_code, total_value_cap, txn_volume_cap, report_frequency_days, kpis,
                capital_safeguard_amount, disclosure_confirmed_at, participant_consent_count
         FROM testing_agreements WHERE application_id = $1 AND deleted_at IS NULL
         ORDER BY created_at DESC LIMIT 1`,
        [id],
      ),
      pool.query(
        `SELECT activity_type, summary, metrics, created_at
         FROM sandbox_activity_logs WHERE application_id = $1 ORDER BY created_at`,
        [id],
      ),
      pool.query(
        `SELECT id, status, onward_path, evidence, issued_at
         FROM sandbox_exit_certificates WHERE application_id = $1 AND deleted_at IS NULL
         ORDER BY created_at DESC`,
        [id],
      ),
      pool.query(
        `SELECT requirement_code, status, storage_uri, content_sha256, provided_at
         FROM sandbox_application_items WHERE application_id = $1 AND deleted_at IS NULL
         ORDER BY requirement_code`,
        [id],
      ),
      pool.query(
        `SELECT report_type_code, status, period_start, period_end, due_at, submitted_at, complaints_count
         FROM sandbox_progress_reports WHERE application_id = $1 AND deleted_at IS NULL
         ORDER BY due_at`,
        [id],
      ),
    ]);
    const pack = {
      application: app.rows[0],
      regulator_reviews: regulators.rows,
      rail_products: railProducts.rows,
      application_requirements: items.rows,
      testing_agreement: testingAgreement.rows[0] || null,
      progress_reports: reports.rows,
      activity_log: activity.rows,
      exit_certificates: certificates.rows,
      generated_at: new Date().toISOString(),
    };
    const payload = JSON.stringify(pack, null, 2);
    const contentHash = createHash('sha256').update(payload).digest('hex');
    await pool.query(
      `INSERT INTO exit_pack_artifacts (id, org_id, application_id, artifact_type, storage_uri)
       VALUES ($1, $2, $3, 'exit_pack_json', $4)`,
      [randomUUID(), app.rows[0].org_id, id, `sha256:${contentHash}`],
    );
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="exit-pack-${id}.json"`);
    res.send(payload);
  }

  @Get('evidence-packs')
  async listEvidencePacks(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, title, capability_code, status, application_id, nps_2030_theme_code,
              hitl_approved, created_at
       FROM evidence_packs
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { packs: rows, note: 'Evidence packs. Never an automatic licence.' };
  }

  @Post('evidence-packs')
  async createEvidencePack(
    @Body()
    body: {
      title: string;
      capability_code: string;
      application_id?: string;
      nps_2030_theme_code?: string;
      legal_basis_summary?: string;
      items?: Array<{ kind_code: string; title: string; body?: string; reference_uri?: string }>;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body.title || !body.capability_code) {
      return { error: 'title_and_capability_code_required' };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    const pool = getPool();
    if (body.application_id && (await authorizedApplication(pool, body.application_id, org, 'read')).rowCount === 0) {
      return { error: 'application_not_found' };
    }
    await pool.query(
      `INSERT INTO evidence_packs
         (id, org_id, title, capability_code, status, application_id, nps_2030_theme_code,
          legal_basis_summary, hitl_approved)
       VALUES ($1,$2,$3,$4,'DRAFT',$5,$6,$7,false)`,
      [
        id,
        org,
        body.title,
        body.capability_code,
        body.application_id || null,
        body.nps_2030_theme_code || null,
        body.legal_basis_summary || null,
      ],
    );
    await pool.query(
      `INSERT INTO evidence_pack_status_log
         (status_log_id, org_id, pack_id, old_status, new_status, reason)
       VALUES ($1,$2,$3,NULL,'DRAFT','created')`,
      [randomUUID(), org, id],
    );
    for (const item of body.items || []) {
      await pool.query(
        `INSERT INTO evidence_pack_items
           (id, org_id, pack_id, kind_code, title, body, reference_uri)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          randomUUID(),
          org,
          id,
          item.kind_code,
          item.title,
          item.body || null,
          item.reference_uri || null,
        ],
      );
    }
    return { id, status: 'DRAFT', note: 'HITL required before APPROVED; never a licence' };
  }

  @Get('evidence-packs/:id')
  async getEvidencePack(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT * FROM evidence_packs WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'evidence_pack_not_found' };
    const items = await pool.query(
      `SELECT id, kind_code, title, body, reference_uri, created_at
       FROM evidence_pack_items WHERE pack_id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    return { pack: rows[0], items: items.rows };
  }

  @Post('evidence-packs/:id/ready')
  async readyEvidencePack(@Param('id') id: string, @Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    await requireDecision(headers);
    return this.transitionEvidencePack(id, 'DRAFT', 'READY', orgId);
  }

  @Post('evidence-packs/:id/hitl-approve')
  async approveEvidencePack(@Param('id') id: string, @Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    await requireDecision(headers);
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const result = await this.transitionEvidencePack(id, 'READY', 'APPROVED', orgId);
    if (!('error' in result)) {
      await getPool().query(
        `UPDATE evidence_packs SET hitl_approved = true, updated_at = now() WHERE id = $1 AND org_id = $2`,
        [id, org],
      );
    }
    return { ...result, note: 'Sandbox human review only. Not a BoN, NAMFISA or CRAN licence.' };
  }

  private async transitionEvidencePack(
    id: string,
    from: string,
    to: string,
    orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const current = await pool.query(
      `SELECT status FROM evidence_packs WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'evidence_pack_not_found' };
    if (current.rows[0].status !== from) {
      return { error: 'invalid_transition', current_status: current.rows[0].status, expected: from };
    }
    await pool.query(
      `INSERT INTO evidence_pack_status_log
         (status_log_id, org_id, pack_id, old_status, new_status, reason)
       VALUES ($1,$2,$3,$4,$5,'transition')`,
      [randomUUID(), org, id, from, to],
    );
    await pool.query(
      `UPDATE evidence_packs SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`,
      [to, id, org],
    );
    return { id, status: to };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('sandbox-lifecycle-service');

async function bootstrap() {
  enforceBootGuard('sandbox-lifecycle-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'sandbox-lifecycle-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  const port = Number(process.env.PORT) || 3006;
  await app.listen(port, '0.0.0.0');
  logger.info('listening', { port: port });
}
bootstrap();
