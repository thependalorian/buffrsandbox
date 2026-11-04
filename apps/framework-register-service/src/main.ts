import { startService } from '@buffrsandbox/service-kit';

import { Body, Controller, ForbiddenException, Get, Headers, Module, Param, Post, Query } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DEFAULT_STEP_UP_MINUTES, roleViolation, stepUpViolation } from '@buffrsandbox/auth';
import { recordAuditEvent } from '@buffrsandbox/audit';
import { allowedNext, decisionGate, getPool } from '@buffrsandbox/db';

/**
 * The framework register the national sandbox framework (section 1.2) gives its custodian: the authoritative text and a dated version
 * register, the register of which supervisor adopted which sections, and change control. The custodian decides no case, admits no
 * firm, grants no licence and sees no application (sections 1.2 and 6.1): this service holds no application data.
 * Brand-agnostic rule: a change that names a product, vendor or operator is refused (configuration domain framework_forbidden_term).
 * Owns: framework_versions, framework_adoptions, framework_change_requests, framework_change_review_events and their status logs (0146, 0151).
 */
const SERVICE_NAME = 'framework-register-service';
type Headers_ = Record<string, string | undefined>;

/** The custodian: a named user in an organisation of type CUSTODIAN with strong authentication inside the step-up window. */
async function requireCustodian(headers: Headers_): Promise<string> {
  const org = String(headers['x-org-id'] || '');
  const { rows } = await getPool().query(`SELECT org_type FROM organizations WHERE org_id = $1 AND deleted_at IS NULL`, [org]);
  if (!headers['x-user-id'] || rows[0]?.org_type !== 'CUSTODIAN') throw new ForbiddenException('framework_register_writes_need_the_custodian');
  // The custodian's officers are not regulators, so the decision-role gate does not fit: the same step-up window applies to their own role.
  const window = await getPool().query(`SELECT metadata->>'value' AS v FROM type_definition WHERE domain = 'mfa_policy' AND code = 'STEP_UP_WINDOW_MINUTES' AND active = true`);
  const minutes = Number(window.rows[0]?.v);
  const violation = roleViolation(headers, ['CUSTODIAN_OFFICER', 'PLATFORM_ADMIN']) ?? stepUpViolation(headers, Number.isFinite(minutes) ? minutes : DEFAULT_STEP_UP_MINUTES);
  if (violation) throw new ForbiddenException(violation);
  return org;
}

/** The supervisor code of the caller's organisation, or null when the caller is not a supervisor. */
async function supervisorCode(headers: Headers_): Promise<string | null> {
  const { rows } = await getPool().query(`SELECT metadata->>'regulator_code' AS code FROM organizations WHERE org_id = $1 AND org_type = 'REGULATOR' AND deleted_at IS NULL`, [String(headers['x-org-id'] || '')]);
  return rows[0]?.code || null;
}

async function custodianOrg(): Promise<string | null> {
  const { rows } = await getPool().query(`SELECT org_id FROM organizations WHERE org_type = 'CUSTODIAN' AND deleted_at IS NULL ORDER BY created_at LIMIT 1`);
  return rows[0]?.org_id || null;
}

async function setStatus(table: 'framework_versions' | 'framework_adoptions' | 'framework_change_requests', log: string, fk: string, domain: string, org: string, id: string, from: string, to: string, reason: string, userId?: string): Promise<boolean> {
  if (!(await allowedNext(getPool(), domain, from)).includes(to)) return false;
  await getPool().query(`INSERT INTO ${log} (status_log_id, org_id, ${fk}, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [randomUUID(), org, id, from, to, reason, userId || null]);
  await getPool().query(`UPDATE ${table} SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [to, id, org]);
  return true;
}

/** Words from the configured forbidden terms found in the text (whole-word, case-insensitive). */
async function forbiddenTerms(text: string): Promise<string[]> {
  const { rows } = await getPool().query(`SELECT label FROM type_definition WHERE domain = 'framework_forbidden_term' AND active = true`);
  return rows.map((r) => r.label as string).filter((term) => new RegExp(`(^|[^A-Za-z0-9])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^A-Za-z0-9]|$)`, 'i').test(text));
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3058, note: 'The custodian holds the text and the registers. It decides no case and sees no application.' };
  }

  // ---------------------------------------------------------------- versions
  /** The legal basis of each capability under the Electronic Transactions Act 4 of 2019, from the same register guard:legal-basis reads. ?service= narrows to one service. */
  @Get('legal-basis')
  async legalBasis(@Query('service') service?: string) {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'electronic_transaction_basis' AND active = true ORDER BY sort_order`);
    const bases = rows.filter((r) => !service || (r.metadata.services as string[]).includes(service)).map((r) => ({ code: r.code, label: r.label, ...r.metadata }));
    return { bases };
  }

  @Get('versions')
  async versions() {
    const { rows } = await getPool().query(`SELECT id, version_number, issued_on, summary, document_ref, document_sha256, status FROM framework_versions WHERE deleted_at IS NULL ORDER BY version_number DESC`);
    return { versions: rows };
  }

  @Get('versions/current')
  async current() {
    const { rows } = await getPool().query(
      `SELECT id, version_number, issued_on, summary, document_ref, document_sha256, status FROM framework_versions WHERE deleted_at IS NULL AND status <> 'SUPERSEDED' ORDER BY (status = 'PUBLISHED') DESC, version_number DESC LIMIT 1`,
    );
    return rows[0] || { error: 'no_version' };
  }

  @Post('versions')
  async addVersion(@Body() body: { version_number?: number; issued_on?: string; summary?: string; document_ref?: string; document_sha256?: string }, @Headers('x-user-id') userId?: string, @Headers() headers: Headers_ = {}) {
    const org = await requireCustodian(headers);
    if (!Number.isInteger(body?.version_number) || !body.issued_on || !body.summary?.trim() || !body.document_ref?.trim()) return { error: 'version_number_date_summary_and_document_ref_required' };
    if (body.document_sha256 && !/^[0-9a-f]{64}$/.test(body.document_sha256)) return { error: 'document_sha256_must_be_64_hex_chars' };
    const hits = await forbiddenTerms(`${body.summary} ${body.document_ref}`);
    if (hits.length) return { error: 'names_a_product_or_vendor', terms: hits };
    const dup = await getPool().query(`SELECT 1 FROM framework_versions WHERE org_id = $1 AND version_number = $2 AND deleted_at IS NULL`, [org, body.version_number]);
    if (dup.rowCount) return { error: 'version_exists' };
    const id = randomUUID();
    await getPool().query(`INSERT INTO framework_versions (id, org_id, version_number, issued_on, summary, document_ref, document_sha256, status) VALUES ($1,$2,$3,$4,$5,$6,$7,'DRAFT')`, [id, org, body.version_number, body.issued_on, body.summary.trim(), body.document_ref.trim(), body.document_sha256 || null]);
    await getPool().query(`INSERT INTO framework_version_status_log (status_log_id, org_id, framework_version_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'DRAFT','added',$4)`, [randomUUID(), org, id, userId || null]);
    return { id, version_number: body.version_number, status: 'DRAFT' };
  }

  /** Publishing is the custodian's dated act. The version it replaces becomes superseded. */
  @Post('versions/:id/publish')
  async publish(@Param('id') id: string, @Headers('x-user-id') userId?: string, @Headers() headers: Headers_ = {}) {
    const org = await requireCustodian(headers);
    const v = (await getPool().query(`SELECT id, status FROM framework_versions WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org])).rows[0];
    if (!v) return { error: 'version_not_found' };
    const prior = (await getPool().query(`SELECT id FROM framework_versions WHERE org_id = $1 AND status = 'PUBLISHED' AND id <> $2 AND deleted_at IS NULL`, [org, id])).rows;
    if (!(await setStatus('framework_versions', 'framework_version_status_log', 'framework_version_id', 'framework_version_status', org, id, v.status, 'PUBLISHED', 'published_by_custodian', userId))) return { error: 'invalid_transition', from: v.status };
    for (const p of prior) await setStatus('framework_versions', 'framework_version_status_log', 'framework_version_id', 'framework_version_status', org, p.id, 'PUBLISHED', 'SUPERSEDED', 'replaced_by_' + id, userId);
    await recordAuditEvent({ orgId: org, eventType: 'FRAMEWORK_VERSION_PUBLISHED', resourceType: 'framework_version', resourceId: id, payload: { superseded: prior.map((p) => p.id) } });
    return { id, status: 'PUBLISHED', superseded: prior.map((p) => p.id) };
  }

  // ---------------------------------------------------------------- adoptions
  @Get('adoptions')
  async adoptions(@Query('regulator_code') code?: string) {
    const { rows } = code
      ? await getPool().query(`SELECT id, framework_version_id, regulator_code, sections_adopted, amendments, adopted_on, status FROM framework_adoptions WHERE regulator_code = $1 AND deleted_at IS NULL ORDER BY adopted_on DESC`, [code])
      : await getPool().query(`SELECT id, framework_version_id, regulator_code, sections_adopted, amendments, adopted_on, status FROM framework_adoptions WHERE deleted_at IS NULL ORDER BY adopted_on DESC`);
    return { adoptions: rows, note: rows.length === 0 ? 'No supervisor has adopted any part of the framework.' : undefined };
  }

  /** A supervisor adopts part of the framework for itself: a dated entry naming the sections and any amendments. */
  @Post('adoptions')
  async adopt(@Body() body: { framework_version_id?: string; sections_adopted?: string[]; amendments?: string; adopted_on?: string }, @Headers('x-user-id') userId?: string, @Headers() headers: Headers_ = {}) {
    const code = await supervisorCode(headers);
    if (!code || !userId) return { error: 'adoption_is_a_supervisor_act' };
    const violation = await decisionGate(getPool(), headers);
    if (violation) throw new ForbiddenException(violation);
    const custodian = await custodianOrg();
    if (!custodian) return { error: 'no_custodian' };
    const version = body?.framework_version_id ? (await getPool().query(`SELECT id FROM framework_versions WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [body.framework_version_id, custodian])).rows[0] : null;
    if (!version) return { error: 'version_not_found' };
    if (!Array.isArray(body.sections_adopted) || body.sections_adopted.length === 0) return { error: 'sections_adopted_required' };
    const id = randomUUID();
    const status = body.amendments?.trim() ? 'AMENDED' : 'ADOPTED';
    await getPool().query(
      `INSERT INTO framework_adoptions (id, org_id, framework_version_id, regulator_code, sections_adopted, amendments, adopted_on, status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [id, custodian, version.id, code, JSON.stringify(body.sections_adopted), body.amendments?.trim() || null, body.adopted_on || new Date().toISOString().slice(0, 10), status],
    );
    await getPool().query(`INSERT INTO framework_adoption_status_log (status_log_id, org_id, framework_adoption_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,$4,'adopted',$5)`, [randomUUID(), custodian, id, status, userId]);
    await recordAuditEvent({ orgId: custodian, eventType: 'FRAMEWORK_ADOPTED', resourceType: 'framework_adoption', resourceId: id, payload: { regulator_code: code, version_id: version.id } });
    return { id, regulator_code: code, status };
  }

  // ---------------------------------------------------------------- change control
  @Get('change-requests')
  async changes() {
    const { rows } = await getPool().query(`SELECT id, proposed_by_regulator_code, title, touches_regulator_codes, brand_check_passed, status, created_at FROM framework_change_requests WHERE deleted_at IS NULL ORDER BY created_at DESC`);
    return { change_requests: rows };
  }

  /** A supervisor proposes a change in writing. A change that names a product, vendor or operator is refused and recorded as refused. */
  @Post('change-requests')
  async propose(@Body() body: { title?: string; description?: string; target_version_id?: string; touches_regulator_codes?: string[] }, @Headers('x-user-id') userId?: string, @Headers() headers: Headers_ = {}) {
    const code = await supervisorCode(headers);
    if (!code || !userId) return { error: 'a_change_is_proposed_by_a_supervisor' };
    if (!body?.title?.trim() || !body.description?.trim()) return { error: 'title_and_description_required' };
    const custodian = await custodianOrg();
    if (!custodian) return { error: 'no_custodian' };
    const touches = Array.from(new Set([code, ...(body.touches_regulator_codes || [])]));
    const hits = await forbiddenTerms(`${body.title} ${body.description}`);
    const id = randomUUID();
    const status = hits.length ? 'REFUSED' : 'PROPOSED';
    await getPool().query(
      `INSERT INTO framework_change_requests (id, org_id, proposed_by_regulator_code, title, description, target_version_id, touches_regulator_codes, brand_check_passed, status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [id, custodian, code, body.title.trim(), body.description.trim(), body.target_version_id || null, JSON.stringify(touches), hits.length === 0, status],
    );
    await getPool().query(`INSERT INTO framework_change_request_status_log (status_log_id, org_id, framework_change_request_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,$4,$5,$6)`, [randomUUID(), custodian, id, status, hits.length ? 'names_a_product_or_vendor: ' + hits.join(', ') : 'proposed_in_writing', userId]);
    if (hits.length) return { id, status: 'REFUSED', error: 'names_a_product_or_vendor', terms: hits, note: 'The framework names no product, vendor or operator.' };
    return { id, status: 'PROPOSED', touches_regulator_codes: touches };
  }

  /** Each supervisor the change touches reviews it: a named person, the instrument relied on, a reason and fresh authentication. */
  @Post('change-requests/:id/review')
  async review(@Param('id') id: string, @Body() body: { decision_code?: string; instrument_ref?: string; reason?: string }, @Headers('x-user-id') userId?: string, @Headers('x-mfa-verified-at') mfa?: string, @Headers() headers: Headers_ = {}) {
    const code = await supervisorCode(headers);
    if (!code || !userId) return { error: 'a_review_is_a_supervisor_act' };
    const violation = await decisionGate(getPool(), headers);
    if (violation) throw new ForbiddenException(violation);
    const decisions = (await getPool().query(`SELECT code FROM type_definition WHERE domain = 'framework_review_decision' AND active = true`)).rows.map((r) => r.code as string);
    if (!body?.decision_code || !decisions.includes(body.decision_code)) return { error: 'invalid_decision_code', valid: decisions };
    if (!body.instrument_ref?.trim() || !body.reason?.trim()) return { error: 'instrument_ref_and_reason_required' };
    const custodian = await custodianOrg();
    const req = custodian ? (await getPool().query(`SELECT id, status, touches_regulator_codes FROM framework_change_requests WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, custodian])).rows[0] : null;
    if (!req) return { error: 'change_request_not_found' };
    if (!(req.touches_regulator_codes as string[]).includes(code)) return { error: 'this_change_does_not_touch_your_supervisor' };
    if (!['PROPOSED', 'UNDER_REVIEW'].includes(req.status)) return { error: 'change_not_open_for_review', status: req.status };
    const eventId = randomUUID();
    await getPool().query(
      `INSERT INTO framework_change_review_events (id, org_id, framework_change_request_id, regulator_code, decision_code, instrument_ref, reason, decided_by_user_id, mfa_verified_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [eventId, custodian, id, code, body.decision_code, body.instrument_ref.trim(), body.reason.trim(), userId, mfa],
    );
    if (req.status === 'PROPOSED') await setStatus('framework_change_requests', 'framework_change_request_status_log', 'framework_change_request_id', 'framework_change_status', custodian!, id, 'PROPOSED', 'UNDER_REVIEW', 'first_review', userId);
    return { id: eventId, regulator_code: code, decision_code: body.decision_code };
  }

  /** The custodian's dated decision. Approval needs a review from every supervisor the change touches. */
  @Post('change-requests/:id/decision')
  async decide(@Param('id') id: string, @Body() body: { status?: string; reason?: string }, @Headers('x-user-id') userId?: string, @Headers() headers: Headers_ = {}) {
    const org = await requireCustodian(headers);
    const req = (await getPool().query(`SELECT id, status, touches_regulator_codes FROM framework_change_requests WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org])).rows[0];
    if (!req) return { error: 'change_request_not_found' };
    const to = String(body?.status || '');
    if (!body?.reason?.trim()) return { error: 'reason_required' };
    if (to === 'APPROVED') {
      const reviewed = new Set((await getPool().query(`SELECT DISTINCT regulator_code FROM framework_change_review_events WHERE framework_change_request_id = $1 AND org_id = $2`, [id, org])).rows.map((r) => r.regulator_code as string));
      const missing = (req.touches_regulator_codes as string[]).filter((c) => !reviewed.has(c));
      if (missing.length) return { error: 'reviews_missing', supervisors: missing };
    }
    if (!(await setStatus('framework_change_requests', 'framework_change_request_status_log', 'framework_change_request_id', 'framework_change_status', org, id, req.status, to, body.reason.trim(), userId))) return { error: 'invalid_transition', from: req.status, to };
    await recordAuditEvent({ orgId: org, eventType: 'FRAMEWORK_CHANGE_DECISION', resourceType: 'framework_change_request', resourceId: id, payload: { status: to } });
    return { id, status: to };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: 'framework-register-service', port: 3058, requiredEnv: ['SANDBOX_SERVICE_TOKEN'] }).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });
