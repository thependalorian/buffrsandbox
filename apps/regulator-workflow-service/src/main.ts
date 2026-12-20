import { corsOptions, enforceBootGuard, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { createLogger } from '@buffrsandbox/telemetry';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Query, Module, ForbiddenException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { decisionGate, getPool, PLATFORM_OPERATOR_ORG_ID, hardenService, allowedNext } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';

async function requireDecision(headers: Record<string, string | string[] | undefined>): Promise<void> {
  const v = await decisionGate(getPool(), headers);
  if (v) throw new ForbiddenException(v);
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'regulator-workflow-service', port: 3003 };
  }

  @Get()
  async list() {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, code, name, jurisdiction, contact_email, status
       FROM regulators
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY code`,
      [PLATFORM_OPERATOR_ORG_ID],
    );
    return { regulators: rows };
  }

  /** How real each named module is: its class, what it is and which service owns it. Read-only here: an entry changes through an additive migration that also writes its status log row. */
  @Get('capability-register')
  async capabilityRegister() {
    const { rows } = await getPool().query(
      `SELECT e.code, e.capability_sentence, e.owning_service, e.status AS class_code, c.label AS class_label, c.metadata->>'meaning' AS class_meaning, e.updated_at
       FROM capability_register_entries e
       LEFT JOIN type_definition c ON c.domain = 'capability_class' AND c.code = e.status
       WHERE e.org_id = $1 AND e.deleted_at IS NULL
       ORDER BY c.sort_order, e.code`,
      [PLATFORM_OPERATOR_ORG_ID],
    );
    return { capabilities: rows };
  }

  @Get('mous')
  async listMous(@Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, regulator_a_code, regulator_b_code, title, signed_date, status, join_when
       FROM regulator_mou
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY signed_date`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { mous: rows };
  }

  @Get('mous/:id')
  async getMou(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, regulator_a_code, regulator_b_code, title, signed_date, scope_summary, join_when, status, source_reference
       FROM regulator_mou
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    if (rows.length === 0) return { error: 'mou_not_found' };
    return rows[0];
  }

  /** Commitments under one MoU with implementation measured per MoU (CRAN ISBP 2023-2026 KPI:
   *  "Percentage implementation of MoUs in areas of collaboration - to be measured per MoU").
   *  Statuses come from type_definition regulator_mou_commitment_status (0080). */
  @Get('mous/:id/implementation')
  async mouImplementation(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const mou = await pool.query(
      `SELECT id, title, regulator_a_code, regulator_b_code FROM regulator_mou
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (mou.rowCount === 0) return { error: 'mou_not_found' };
    const { rows } = await pool.query(
      `SELECT c.id, c.topic_code, c.description, c.lead_regulator_code, c.status, c.evidence_reference, c.updated_at,
              COALESCE((td.metadata->>'counts_toward_total')::boolean, true) AS counts,
              COALESCE((td.metadata->>'implemented')::boolean, false) AS implemented
       FROM regulator_mou_commitments c
       LEFT JOIN type_definition td ON td.domain = 'regulator_mou_commitment_status' AND td.code = c.status
       WHERE c.mou_id = $1 AND c.org_id = $2 AND c.deleted_at IS NULL
       ORDER BY c.topic_code`,
      [id, org],
    );
    const counted = rows.filter((r) => r.counts);
    const done = counted.filter((r) => r.implemented).length;
    return {
      mou: mou.rows[0],
      commitments: rows.map(({ counts, implemented, ...r }) => r),
      implementation_percent: counted.length > 0 ? Math.round((done / counted.length) * 1000) / 10 : null,
      implemented_count: done,
      counted_total: counted.length,
      measure_source: 'CRAN Integrated Strategic Business Plan 2023-2026, strategic performance measures (MoU implementation, measured per MoU)',
      note: 'Recorded status only. NOT_STARTED means not yet recorded here, not a statement about real-world progress.',
    };
  }

  @Post('mou-commitments/:commitmentId/status')
  async setCommitmentStatus(
    @Param('commitmentId') commitmentId: string,
    @Body() body: { status: string; reason?: string; evidence_reference?: string },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
    @Headers() headers: Record<string, string | string[] | undefined> = {},
  ) {
    await requireDecision(headers);
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const valid = await pool.query(
      `SELECT code FROM type_definition WHERE domain = 'regulator_mou_commitment_status' AND active = true ORDER BY sort_order`,
    );
    const codes = valid.rows.map((r) => r.code as string);
    if (!codes.includes(body?.status)) return { error: 'invalid_status', valid: codes };
    if (body.status === 'IMPLEMENTED' && !body.evidence_reference) {
      return { error: 'evidence_reference_required_for_implemented' };
    }
    const current = await pool.query(
      `SELECT status FROM regulator_mou_commitments WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [commitmentId, org],
    );
    if (current.rowCount === 0) return { error: 'commitment_not_found' };
    await pool.query(
      `INSERT INTO regulator_mou_commitment_status_log
         (status_log_id, org_id, commitment_id, old_status, new_status, reason, evidence_reference, changed_by_user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [randomUUID(), org, commitmentId, current.rows[0].status, body.status, body.reason || null, body.evidence_reference || null, userId || null],
    );
    await pool.query(
      `UPDATE regulator_mou_commitments
       SET status = $1, evidence_reference = COALESCE($2, evidence_reference), updated_at = now()
       WHERE id = $3 AND org_id = $4`,
      [body.status, body.evidence_reference || null, commitmentId, org],
    );
    return { id: commitmentId, status: body.status };
  }

  @Get('directives')
  async directives(@Query('status') status?: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rows } = status
      ? await pool.query(
          `SELECT id, application_id, regulator_id, action, status, body, due_at, created_at
           FROM regulator_directives
           WHERE org_id = $1 AND status = $2 AND deleted_at IS NULL
           ORDER BY created_at DESC`,
          [orgId || PLATFORM_OPERATOR_ORG_ID, status],
        )
      : await pool.query(
          `SELECT id, application_id, regulator_id, action, status, body, due_at, created_at
           FROM regulator_directives
           WHERE org_id = $1 AND deleted_at IS NULL
           ORDER BY created_at DESC`,
          [orgId || PLATFORM_OPERATOR_ORG_ID],
        );
    return { directives: rows };
  }

  @Post('directives')
  async createDirective(
    @Body() body: { application_id?: string; regulator_id: string; action: string; body: string; due_at?: string },
    @Headers('x-org-id') orgId?: string,
    @Headers() headers: Record<string, string | string[] | undefined> = {},
  ) {
    await requireDecision(headers);
    const pool = getPool();
    const id = randomUUID();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    await pool.query(
      `INSERT INTO regulator_directives (id, org_id, application_id, regulator_id, action, status, body, due_at)
       VALUES ($1, $2, $3, $4, $5, 'OPEN', $6, $7)`,
      [id, org, body.application_id || null, body.regulator_id, body.action, body.body, body.due_at || null],
    );
    await pool.query(
      `INSERT INTO regulator_directive_status_log (status_log_id, org_id, directive_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'OPEN', 'created')`,
      [randomUUID(), org, id],
    );
    return { id, status: 'OPEN' };
  }

  @Post('directives/:id/acknowledge')
  async acknowledgeDirective(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    return this.transitionDirective(id, 'OPEN', 'ACKNOWLEDGED', orgId);
  }

  @Post('directives/:id/close')
  async closeDirective(@Param('id') id: string, @Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    await requireDecision(headers);
    return this.transitionDirective(id, 'ACKNOWLEDGED', 'CLOSED', orgId);
  }

  private async transitionDirective(id: string, from: string, to: string, orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await pool.query(`SELECT status FROM regulator_directives WHERE id = $1 AND org_id = $2`, [id, org]);
    if (current.rowCount === 0) {
      return { error: 'directive_not_found' };
    }
    if (current.rows[0].status !== from) {
      return { error: 'invalid_transition', current_status: current.rows[0].status, expected: from };
    }
    await pool.query(
      `INSERT INTO regulator_directive_status_log (status_log_id, org_id, directive_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, $4, $5, 'transition')`,
      [randomUUID(), org, id, from, to],
    );
    await pool.query(`UPDATE regulator_directives SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [to, id, org]);
    return { id, status: to };
  }

  @Get('meetings')
  async meetings(@Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, title, status, scheduled_at, action_items
       FROM committee_meetings
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY scheduled_at DESC`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { meetings: rows };
  }

  @Post('meetings')
  async createMeeting(@Body() body: { title: string; scheduled_at: string }, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const id = randomUUID();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    await pool.query(
      `INSERT INTO committee_meetings (id, org_id, title, status, scheduled_at)
       VALUES ($1, $2, $3, 'SCHEDULED', $4)`,
      [id, org, body.title, body.scheduled_at],
    );
    await pool.query(
      `INSERT INTO committee_meeting_status_log (status_log_id, org_id, meeting_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'SCHEDULED', 'created')`,
      [randomUUID(), org, id],
    );
    return { id, status: 'SCHEDULED' };
  }

  @Post('meetings/:id/cancel')
  async cancelMeeting(@Param('id') id: string, @Body() body: { reason?: string }, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await pool.query(`SELECT status FROM committee_meetings WHERE id = $1 AND org_id = $2`, [id, org]);
    if (current.rowCount === 0) {
      return { error: 'meeting_not_found' };
    }
    if (current.rows[0].status !== 'SCHEDULED') {
      return { error: 'invalid_transition', current_status: current.rows[0].status, expected: 'SCHEDULED' };
    }
    await pool.query(
      `INSERT INTO committee_meeting_status_log (status_log_id, org_id, meeting_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'SCHEDULED', 'CANCELLED', $4)`,
      [randomUUID(), org, id, body.reason || null],
    );
    await pool.query(
      `UPDATE committee_meetings SET status = 'CANCELLED', cancelled_at = now(), cancellation_reason = $1, updated_at = now() WHERE id = $2 AND org_id = $3`,
      [body.reason || null, id, org],
    );
    return { id, status: 'CANCELLED' };
  }

  @Get('fmi/authorisations')
  async listFmiAuthorisations(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, applicant_name, system_code, status, metadata, created_at
       FROM fmi_authorisation_applications
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { applications: rows, note: 'PSD-6 sandbox artefacts; never auto-licence' };
  }

  @Post('fmi/authorisations')
  async createFmiAuthorisation(
    @Body() body: { applicant_name: string; system_code: string; metadata?: Record<string, unknown> },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body.applicant_name || !body.system_code) {
      return { error: 'applicant_name_and_system_code_required' };
    }
    const pool = getPool();
    const id = randomUUID();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    await pool.query(
      `INSERT INTO fmi_authorisation_applications (id, org_id, applicant_name, system_code, status, metadata)
       VALUES ($1, $2, $3, $4, 'DRAFT', $5)`,
      [id, org, body.applicant_name, body.system_code, JSON.stringify(body.metadata || {})],
    );
    await pool.query(
      `INSERT INTO fmi_authorisation_application_status_log
         (status_log_id, org_id, application_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'DRAFT', 'created')`,
      [randomUUID(), org, id],
    );
    return { id, status: 'DRAFT', note: 'PSD-6; exit never auto-authorises PSO/PSP' };
  }

  @Post('fmi/authorisations/:id/submit')
  async submitFmiAuthorisation(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    return this.transitionFmiAuth(id, 'DRAFT', 'SUBMITTED', orgId);
  }

  @Post('fmi/authorisations/:id/review')
  async reviewFmiAuthorisation(@Param('id') id: string, @Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    await requireDecision(headers);
    return this.transitionFmiAuth(id, 'SUBMITTED', 'UNDER_REVIEW', orgId);
  }

  @Post('fmi/authorisations/:id/sandbox-approve')
  async sandboxApproveFmiAuthorisation(@Param('id') id: string, @Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    await requireDecision(headers);
    return this.transitionFmiAuth(id, 'UNDER_REVIEW', 'APPROVED_SANDBOX', orgId);
  }

  private async transitionFmiAuth(id: string, from: string, to: string, orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await pool.query(
      `SELECT status FROM fmi_authorisation_applications WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'application_not_found' };
    if (current.rows[0].status !== from) {
      return { error: 'invalid_transition', current_status: current.rows[0].status, expected: from };
    }
    await pool.query(
      `INSERT INTO fmi_authorisation_application_status_log
         (status_log_id, org_id, application_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, $4, $5, 'transition')`,
      [randomUUID(), org, id, from, to],
    );
    await pool.query(
      `UPDATE fmi_authorisation_applications SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`,
      [to, id, org],
    );
    return { id, status: to, note: to === 'APPROVED_SANDBOX' ? 'sandbox_only_not_live_licence' : undefined };
  }

  @Get('fmi/designations')
  async listFmiDesignations(@Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, system_code, status, metadata, created_at
       FROM fmi_designations
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY system_code`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { designations: rows, note: 'PSD-13 sandbox config only' };
  }

  @Get('fmi/penalties')
  async listFmiPenalties(@Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, subject_name, status, amount, currency_code, body, created_at
       FROM fmi_penalty_notices
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { penalties: rows, note: 'PSD-8 administrative penalties (not STP)' };
  }

  @Post('fmi/penalties')
  async createFmiPenalty(
    @Body()
    body: {
      subject_name: string;
      body: string;
      amount?: number;
      currency_code?: string;
      metadata?: Record<string, unknown>;
    },
    @Headers('x-org-id') orgId?: string,
    @Headers() headers: Record<string, string | string[] | undefined> = {},
  ) {
    await requireDecision(headers);
    if (!body.subject_name || !body.body) {
      return { error: 'subject_name_and_body_required' };
    }
    const pool = getPool();
    const id = randomUUID();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    await pool.query(
      `INSERT INTO fmi_penalty_notices
         (id, org_id, subject_name, status, amount, currency_code, body, metadata)
       VALUES ($1, $2, $3, 'ISSUED', $4, $5, $6, $7)`,
      [
        id,
        org,
        body.subject_name,
        body.amount ?? null,
        body.currency_code || 'NAD',
        body.body,
        JSON.stringify({ ...(body.metadata || {}), psd: 'PSD-8' }),
      ],
    );
    return { id, status: 'ISSUED' };
  }

  @Post('fmi/eft-attestations')
  async createEftAttestation(
    @Body() body: { participant_code: string; metadata?: Record<string, unknown> },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body.participant_code) return { error: 'participant_code_required' };
    const id = randomUUID();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    await getPool().query(
      `INSERT INTO fmi_eft_conduct_attestations (id, org_id, participant_code, metadata)
       VALUES ($1, $2, $3, $4)`,
      [id, org, body.participant_code, JSON.stringify({ ...(body.metadata || {}), psd: 'PSD-9' })],
    );
    return { id, psd: 'PSD-9' };
  }

  @Post('fmi/stp-attestations')
  async createStpAttestation(
    @Body() body: { participant_code: string; metadata?: Record<string, unknown> },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body.participant_code) return { error: 'participant_code_required' };
    const id = randomUUID();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    await getPool().query(
      `INSERT INTO fmi_stp_attestations (id, org_id, participant_code, metadata)
       VALUES ($1, $2, $3, $4)`,
      [
        id,
        org,
        body.participant_code,
        JSON.stringify({ ...(body.metadata || {}), note: 'operational_stp_not_psd8' }),
      ],
    );
    return { id, note: 'STP is an operational attestation, not PSD-8.' };
  }

  @Get('fmi/pfmi-assessments')
  async listPfmi(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, system_code, title, hitl_published, metadata, created_at
       FROM fmi_pfmi_self_assessments
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { assessments: rows, note: 'HITL required; never auto-publish' };
  }

  @Post('fmi/pfmi-assessments')
  async createPfmi(
    @Body() body: { system_code: string; title: string; metadata?: Record<string, unknown> },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body.system_code || !body.title) return { error: 'system_code_and_title_required' };
    const id = randomUUID();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    await getPool().query(
      `INSERT INTO fmi_pfmi_self_assessments (id, org_id, system_code, title, hitl_published, metadata)
       VALUES ($1, $2, $3, $4, false, $5)`,
      [id, org, body.system_code, body.title, JSON.stringify(body.metadata || {})],
    );
    return { id, hitl_published: false };
  }

  @Get('fmi/compliance-summary')
  async fmiComplianceSummary(@Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const [auth, des, pen, eft, stp, pfmi] = await Promise.all([
      pool.query(
        `SELECT status, count(*)::int AS n FROM fmi_authorisation_applications
         WHERE org_id = $1 AND deleted_at IS NULL GROUP BY status`,
        [org],
      ),
      pool.query(
        `SELECT status, count(*)::int AS n FROM fmi_designations
         WHERE org_id = $1 AND deleted_at IS NULL GROUP BY status`,
        [org],
      ),
      pool.query(
        `SELECT count(*)::int AS n FROM fmi_penalty_notices
         WHERE org_id = $1 AND deleted_at IS NULL`,
        [org],
      ),
      pool.query(
        `SELECT count(*)::int AS n FROM fmi_eft_conduct_attestations
         WHERE org_id = $1 AND deleted_at IS NULL`,
        [org],
      ),
      pool.query(
        `SELECT count(*)::int AS n FROM fmi_stp_attestations
         WHERE org_id = $1 AND deleted_at IS NULL`,
        [org],
      ),
      pool.query(
        `SELECT count(*)::int AS n FROM fmi_pfmi_self_assessments
         WHERE org_id = $1 AND deleted_at IS NULL AND hitl_published = true`,
        [org],
      ),
    ]);
    return {
      psd_map: {
        'PSD-6': 'authorisation_applications',
        'PSD-8': 'administrative_penalties',
        'PSD-9': 'eft_conduct_attestations',
        'PSD-11': 'interchange_type_definitions',
        'PSD-13': 'designations',
      },
      authorisations_by_status: auth.rows,
      designations_by_status: des.rows,
      penalty_notices: pen.rows[0]?.n ?? 0,
      eft_attestations: eft.rows[0]?.n ?? 0,
      stp_attestations: stp.rows[0]?.n ?? 0,
      pfmi_hitl_published: pfmi.rows[0]?.n ?? 0,
      note: 'Sandbox artefacts only; never auto-licence or auto-designate',
    };
  }

  @Get('gfin/shares')
  async listGfinShares(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, application_id, peer_jurisdiction, partner_regulator_code, mou_reference, status, metadata, created_at
       FROM gfin_share_records
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { shares: rows };
  }

  @Post('gfin/shares')
  async createGfinShare(
    @Body()
    body: {
      application_id?: string;
      peer_jurisdiction: string;
      partner_regulator_code?: string;
      mou_reference?: string;
      metadata?: Record<string, unknown>;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body.peer_jurisdiction) return { error: 'peer_jurisdiction_required' };
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO gfin_share_records
         (id, org_id, application_id, peer_jurisdiction, partner_regulator_code, mou_reference, status, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, 'DRAFT', $7)`,
      [
        id,
        org,
        body.application_id || null,
        body.peer_jurisdiction,
        body.partner_regulator_code || null,
        body.mou_reference || null,
        JSON.stringify(body.metadata || {}),
      ],
    );
    await getPool().query(
      `INSERT INTO gfin_share_record_status_log (status_log_id, org_id, share_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'DRAFT', 'created')`,
      [randomUUID(), org, id],
    );
    return { id, status: 'DRAFT', peer_jurisdiction: body.peer_jurisdiction };
  }

  @Post('gfin/shares/:id/share')
  async publishGfinShare(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await pool.query(
      `SELECT status FROM gfin_share_records WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'gfin_share_not_found' };
    if (current.rows[0].status !== 'DRAFT') {
      return { error: 'invalid_transition', status: current.rows[0].status };
    }
    await pool.query(
      `UPDATE gfin_share_records SET status = 'SHARED', updated_at = now() WHERE id = $1 AND org_id = $2`,
      [id, org],
    );
    await pool.query(
      `INSERT INTO gfin_share_record_status_log (status_log_id, org_id, share_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'DRAFT', 'SHARED', 'shared')`,
      [randomUUID(), org, id],
    );
    return { id, status: 'SHARED' };
  }

  @Post('cross-border-evidence')
  async createCrossBorderEvidence(@Body() body: { applicationId?: string; sourceRegulatorCode?: string; targetJurisdiction?: string; evidenceTypeCode?: string; payload?: Record<string, unknown> }, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    if (!body?.evidenceTypeCode?.trim()) return { error: 'evidence_type_code_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO cross_border_evidence_records (id, org_id, application_id, source_regulator_code, target_jurisdiction, evidence_type_code, payload) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [id, org, body.applicationId || null, body.sourceRegulatorCode?.trim().toUpperCase() || null, body.targetJurisdiction?.trim() || null, body.evidenceTypeCode.trim().toUpperCase(), body.payload || {}],
    );
    await getPool().query(
      `INSERT INTO cross_border_evidence_status_log (status_log_id, org_id, cross_border_evidence_id, old_status, new_status, reason) VALUES ($1,$2,$3,NULL,'RECORDED',$4)`,
      [randomUUID(), org, id, 'created'],
    );
    return { id, status: 'RECORDED' };
  }

  @Get('cross-border-evidence')
  async listCrossBorderEvidence(@Query('status') status?: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const params: unknown[] = [org];
    let sql = `SELECT id, application_id, source_regulator_code, target_jurisdiction, evidence_type_code, status, created_at FROM cross_border_evidence_records WHERE org_id = $1 AND deleted_at IS NULL`;
    if (status) {
      params.push(status.toUpperCase());
      sql += ` AND status = $${params.length}`;
    }
    sql += ` ORDER BY created_at DESC`;
    const { rows } = await getPool().query(sql, params);
    return { cross_border_evidence: rows };
  }

  @Post('cross-border-evidence/:id/status')
  async crossBorderEvidenceStatus(@Param('id') id: string, @Body() body: { status?: string; reason?: string }, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(`SELECT status FROM cross_border_evidence_records WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
    if (!rows.length) return { error: 'cross_border_evidence_not_found' };
    const from = rows[0].status;
    const to = String(body?.status || '').toUpperCase();
    const allowed = await allowedNext(getPool(), 'cross_border_evidence_status', from);
    if (!allowed.includes(to)) return { error: 'invalid_transition', from, to, allowed };
    await getPool().query(`INSERT INTO cross_border_evidence_status_log (status_log_id, org_id, cross_border_evidence_id, old_status, new_status, reason) VALUES ($1,$2,$3,$4,$5,$6)`, [randomUUID(), org, id, from, to, body?.reason || to.toLowerCase()]);
    await getPool().query(`UPDATE cross_border_evidence_records SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [to, id, org]);
    return { id, status: to };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('regulator-workflow-service');

async function bootstrap() {
  enforceBootGuard('regulator-workflow-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'regulator-workflow-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  await app.listen(Number(process.env.PORT) || 3003, '0.0.0.0');
  logger.info('listening', { port: Number(process.env.PORT) || 3003 });
}
bootstrap();
