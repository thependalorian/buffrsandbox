import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Query, Module, Res } from '@nestjs/common';
import { randomUUID, createHash } from 'node:crypto';
import type { Response } from 'express';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';

const VALID_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ['SUBMITTED', 'WITHDRAWN'],
  SUBMITTED: ['UNDER_REVIEW', 'WITHDRAWN'],
  UNDER_REVIEW: ['SELECTED', 'REJECTED', 'WITHDRAWN'],
  SELECTED: ['AGREEMENT', 'WITHDRAWN'],
  AGREEMENT: ['TESTING', 'WITHDRAWN'],
  TESTING: ['REPORTING'],
  REPORTING: ['EXITED'],
  EXITED: [],
  REJECTED: [],
  WITHDRAWN: [],
};

const REVIEW_STATUSES = ['PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED'];
const UPSTREAM_WORKSPACES = process.env.UPSTREAM_WORKSPACES || 'http://127.0.0.1:3010';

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
   *  observation-deck-service's cross-cohort leaderboard (docs/prd.md gap #8). */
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
    @Body() body: { title: string; track?: string; applicant_org_id?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await pool.query(
      `INSERT INTO sandbox_applications (id, org_id, applicant_org_id, track, status, title)
       VALUES ($1, $2, $3, $4, 'DRAFT', $5)`,
      [id, org, body.applicant_org_id || org, body.track || 'FULL', body.title],
    );
    await pool.query(
      `INSERT INTO sandbox_application_status_log (status_log_id, org_id, application_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'DRAFT', 'created')`,
      [randomUUID(), org, id],
    );
    return { id, status: 'DRAFT', title: body.title };
  }

  @Get('applications/:id')
  async detail(@Param('id') id: string) {
    const pool = getPool();
    const app = await pool.query(`SELECT * FROM sandbox_applications WHERE id = $1 AND deleted_at IS NULL`, [id]);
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
        `SELECT consumer_cap, max_txn_value, currency_code, starts_at, ends_at, signed_at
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

  @Post('applications/:id/regulators')
  async assignRegulator(@Param('id') id: string, @Body() body: { regulator_code: string }) {
    const pool = getPool();
    const app = await pool.query(`SELECT org_id FROM sandbox_applications WHERE id = $1 AND deleted_at IS NULL`, [id]);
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
    await pool.query(
      `INSERT INTO application_regulators (id, org_id, application_id, regulator_id, review_status)
       VALUES ($1, $2, $3, $4, 'PENDING')
       ON CONFLICT (application_id, regulator_id) DO NOTHING`,
      [randomUUID(), org, id, regulatorId],
    );
    return { application_id: id, regulator_id: regulatorId, regulator_code: body.regulator_code, review_status: 'PENDING' };
  }

  @Post('applications/:id/regulators/:regulatorId/review')
  async reviewRegulator(
    @Param('id') id: string,
    @Param('regulatorId') regulatorId: string,
    @Body() body: { review_status: string },
  ) {
    if (!REVIEW_STATUSES.includes(body.review_status)) {
      return { error: 'invalid_review_status', valid: REVIEW_STATUSES };
    }
    const pool = getPool();
    const result = await pool.query(
      `UPDATE application_regulators SET review_status = $1, reviewed_at = now(), updated_at = now()
       WHERE application_id = $2 AND regulator_id = $3 AND deleted_at IS NULL
       RETURNING id`,
      [body.review_status, id, regulatorId],
    );
    if (result.rowCount === 0) {
      return { error: 'assignment_not_found' };
    }
    return { application_id: id, regulator_id: regulatorId, review_status: body.review_status };
  }

  @Post('applications/:id/rail-products')
  async attachRailProduct(@Param('id') id: string, @Body() body: { rail_code: string }) {
    const pool = getPool();
    const app = await pool.query(`SELECT org_id FROM sandbox_applications WHERE id = $1 AND deleted_at IS NULL`, [id]);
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
       ON CONFLICT (application_id, rail_product_id) DO NOTHING`,
      [randomUUID(), org, id, rail.rows[0].id],
    );
    return { application_id: id, rail_code: body.rail_code };
  }

  @Post('applications/:id/eligibility-check')
  async eligibilityCheck(@Param('id') id: string, @Body() body: { scores: Record<string, number> }) {
    const pool = getPool();
    const app = await pool.query(`SELECT org_id FROM sandbox_applications WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (app.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    const rubric = await pool.query(
      `SELECT weights, pass_threshold, min_dimension FROM eligibility_rubric_configs
       WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at LIMIT 1`,
      [PLATFORM_OPERATOR_ORG_ID],
    );
    if (rubric.rowCount === 0) {
      return { error: 'no_rubric_configured' };
    }
    const weights: Record<string, number> = rubric.rows[0].weights;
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
      scores: body.scores,
      weighted_score: Math.round(weighted * 100) / 100,
      min_dimension_score: minScore,
      pass_threshold: passThreshold,
      min_dimension: minDimension,
      passed,
      evaluated_at: new Date().toISOString(),
      // H63/docs/prd.md: this score is advisory input to the regulator's own
      // decision, never a track-assignment mechanism — labeled on every snapshot
      // so the fintech sees the same "advisory, not a decision" framing as the API.
      advisory_only: true,
      advisory_note:
        'This score is advisory input to the assigned regulator\'s own decision. It is never used to set or change sandbox_applications.track, and does not itself approve, reject, or license anything.',
    };
    await pool.query(`UPDATE sandbox_applications SET eligibility_snapshot = $1, updated_at = now() WHERE id = $2`, [
      JSON.stringify(snapshot),
      id,
    ]);
    return snapshot;
  }

  @Post('applications/:id/transition')
  async transition(@Param('id') id: string, @Body() body: { status: string; reason?: string }) {
    const pool = getPool();
    const current = await pool.query(
      `SELECT org_id, status FROM sandbox_applications WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (current.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    const orgId = current.rows[0].org_id;
    const fromStatus = current.rows[0].status;
    const allowed = VALID_TRANSITIONS[fromStatus] || [];
    if (!allowed.includes(body.status)) {
      return { error: 'invalid_transition', from: fromStatus, to: body.status, allowed };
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
      `INSERT INTO sandbox_application_status_log (status_log_id, org_id, application_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [randomUUID(), orgId, id, fromStatus, body.status, body.reason || null],
    );
    const submittedAtClause = body.status === 'SUBMITTED' ? ', submitted_at = now()' : '';
    await pool.query(
      `UPDATE sandbox_applications SET status = $1, updated_at = now()${submittedAtClause} WHERE id = $2`,
      [body.status, id],
    );

    // U140: withdrawal suspends any linked workspace (audit trail preserved) rather
    // than leaving it running or requiring a separate manual cleanup step. Destroy
    // stays a deliberate human action.
    if (body.status === 'WITHDRAWN') {
      try {
        const wsResp = await fetch(`${UPSTREAM_WORKSPACES}?application_id=${id}`, {
          headers: { 'x-org-id': orgId },
        });
        const wsList = wsResp.ok ? await wsResp.json() : { workspaces: [] };
        const active = (wsList.workspaces || []).filter((w: { status: string }) => w.status === 'READY');
        for (const w of active) {
          await fetch(`${UPSTREAM_WORKSPACES}/${w.id}/transition`, {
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
  async requestInfo(@Param('id') id: string, @Body() body: { note?: string }) {
    const pool = getPool();
    const app = await pool.query(`SELECT org_id, info_requested_at FROM sandbox_applications WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (app.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    if (app.rows[0].info_requested_at) {
      return { error: 'info_already_requested', since: app.rows[0].info_requested_at };
    }
    await pool.query(`UPDATE sandbox_applications SET info_requested_at = now(), updated_at = now() WHERE id = $1`, [id]);
    await pool.query(
      `INSERT INTO sandbox_activity_logs (id, org_id, application_id, activity_type, summary)
       VALUES ($1, $2, $3, 'INFO_REQUESTED', $4)`,
      [randomUUID(), app.rows[0].org_id, id, body.note || null],
    );
    return { id, info_requested_at: new Date().toISOString(), note: 'SLA clock paused until info-received' };
  }

  @Post('applications/:id/info-received')
  async infoReceived(@Param('id') id: string) {
    const pool = getPool();
    const app = await pool.query(`SELECT org_id, info_requested_at FROM sandbox_applications WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (app.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    if (!app.rows[0].info_requested_at) {
      return { error: 'info_not_currently_requested' };
    }
    await pool.query(`UPDATE sandbox_applications SET info_requested_at = NULL, updated_at = now() WHERE id = $1`, [id]);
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
  async assignCaseOfficer(@Param('id') id: string, @Body() body: { user_id?: string }) {
    const pool = getPool();
    const app = await pool.query(`SELECT org_id FROM sandbox_applications WHERE id = $1 AND deleted_at IS NULL`, [id]);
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
    await pool.query(`UPDATE sandbox_applications SET assigned_case_officer_user_id = $1, updated_at = now() WHERE id = $2`, [
      userId,
      id,
    ]);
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
    @Body() body: { consumer_cap?: number; max_txn_value?: number; starts_at?: string; ends_at?: string },
  ) {
    const pool = getPool();
    const app = await pool.query(
      `SELECT org_id, status FROM sandbox_applications WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (app.rowCount === 0) {
      return { error: 'application_not_found' };
    }
    if (app.rows[0].status !== 'AGREEMENT') {
      return { error: 'invalid_state', expected: 'AGREEMENT', current: app.rows[0].status };
    }
    const taId = randomUUID();
    try {
      await pool.query(
        `INSERT INTO testing_agreements (id, org_id, application_id, consumer_cap, max_txn_value, starts_at, ends_at, signed_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, now())`,
        [
          taId,
          app.rows[0].org_id,
          id,
          body.consumer_cap ?? 100,
          body.max_txn_value ?? null,
          body.starts_at ?? null,
          body.ends_at ?? null,
        ],
      );
    } catch (e: unknown) {
      const detail = e instanceof Error ? e.message : String(e);
      return { error: 'testing_agreement_invalid', detail };
    }
    return { id: taId, application_id: id, status: 'SIGNED' };
  }

  @Post('applications/:id/activity')
  async logActivity(
    @Param('id') id: string,
    @Body() body: { activity_type: string; summary?: string; metrics?: Record<string, unknown> },
  ) {
    const pool = getPool();
    const app = await pool.query(`SELECT org_id FROM sandbox_applications WHERE id = $1 AND deleted_at IS NULL`, [id]);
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
  async activitySummary(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT
         COALESCE(SUM((metrics->>'consumer_count')::numeric), 0) AS consumer_count,
         COALESCE(SUM((metrics->>'txn_value')::numeric), 0) AS txn_value,
         count(*) AS activity_count
       FROM sandbox_activity_logs
       WHERE application_id = $1`,
      [id],
    );
    return {
      application_id: id,
      consumer_count: Number(rows[0].consumer_count),
      txn_value: Number(rows[0].txn_value),
      activity_count: Number(rows[0].activity_count),
    };
  }

  @Post('applications/:id/exit-certificate')
  async createExitCertificate(
    @Param('id') id: string,
    @Body() body: { onward_path: string; evidence?: Record<string, unknown> },
  ) {
    if (!body.onward_path) {
      return {
        error: 'onward_path_required',
        allowed: ['PILOT', 'STATUTORY', 'WIND_DOWN', 'REJECT'],
        note: 'Exit evidence only — never a licence',
      };
    }
    const pool = getPool();
    const app = await pool.query(
      `SELECT org_id, status FROM sandbox_applications WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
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
      note: 'Hand-assembled certificate — case officer supplies evidence; never auto-licence',
    };
  }

  @Post('exit-certificates/:id/issue')
  async issueExitCertificate(@Param('id') id: string) {
    const pool = getPool();
    const cert = await pool.query(
      `SELECT org_id, status FROM sandbox_exit_certificates WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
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
      `UPDATE sandbox_exit_certificates SET status = 'ISSUED', issued_at = now(), updated_at = now() WHERE id = $1`,
      [id],
    );
    return {
      id,
      status: 'ISSUED',
      note: 'Sandbox exit evidence ISSUED — not a BoN/NAMFISA/CRAN licence',
    };
  }

  @Post('exit-certificates/:id/revoke')
  async revokeExitCertificate(
    @Param('id') id: string,
    @Body() body: { reason?: string },
  ) {
    const pool = getPool();
    const cert = await pool.query(
      `SELECT org_id, status FROM sandbox_exit_certificates WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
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
      `UPDATE sandbox_exit_certificates SET status = 'REVOKED', updated_at = now() WHERE id = $1`,
      [id],
    );
    return { id, status: 'REVOKED', note: 'Certificate revoked after issue — sandbox evidence only' };
  }

  @Post('exit-certificates/:id/reject')
  async rejectExitCertificate(
    @Param('id') id: string,
    @Body() body: { reject_reason_code: string; reject_notes?: string },
  ) {
    const allowed = [
      'INCOMPLETE_EVIDENCE',
      'CAP_BREACH',
      'RISK_FINDING',
      'SCOPE_MISMATCH',
      'WITHDRAWN',
      'OTHER',
    ];
    if (!body.reject_reason_code || !allowed.includes(body.reject_reason_code)) {
      return { error: 'reject_reason_code_required', allowed };
    }
    const pool = getPool();
    const cert = await pool.query(
      `SELECT org_id, status FROM sandbox_exit_certificates WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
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
       WHERE id = $1`,
      [id, body.reject_reason_code, body.reject_notes || null],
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
      note: 'Reject uses exit_reject_reason catalogue — not a licence denial',
    };
  }

  @Get('applications/:id/exit-pack')
  async exitPack(@Param('id') id: string, @Res() res: Response) {
    const pool = getPool();
    const app = await pool.query(`SELECT * FROM sandbox_applications WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (app.rowCount === 0) {
      res.status(404).json({ error: 'application_not_found' });
      return;
    }
    const [regulators, railProducts, testingAgreement, activity, certificates] = await Promise.all([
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
        `SELECT consumer_cap, max_txn_value, currency_code, starts_at, ends_at, signed_at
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
    ]);
    const pack = {
      application: app.rows[0],
      regulator_reviews: regulators.rows,
      rail_products: railProducts.rows,
      testing_agreement: testingAgreement.rows[0] || null,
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
    return { packs: rows, note: 'B10 evidence packs — never auto-licence' };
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
  async readyEvidencePack(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    return this.transitionEvidencePack(id, 'DRAFT', 'READY', orgId);
  }

  @Post('evidence-packs/:id/hitl-approve')
  async approveEvidencePack(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const result = await this.transitionEvidencePack(id, 'READY', 'APPROVED', orgId);
    if (!('error' in result)) {
      await getPool().query(
        `UPDATE evidence_packs SET hitl_approved = true, updated_at = now() WHERE id = $1 AND org_id = $2`,
        [id, org],
      );
    }
    return { ...result, note: 'Sandbox HITL only — not a BoN/NAMFISA/CRAN licence' };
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
      `UPDATE evidence_packs SET status = $1, updated_at = now() WHERE id = $2`,
      [to, id],
    );
    return { id, status: to };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  app.use(createTenantMiddleware());
  await app.listen(3006, '0.0.0.0');
  console.log('sandbox-lifecycle-service listening on 3006');
}
bootstrap();
