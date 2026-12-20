import { startService } from '@buffrsandbox/service-kit';

import { Body, Controller, Get, Headers, HttpException, Module, Param, Post, Query } from '@nestjs/common';
import { isServiceCall, roleViolation } from '@buffrsandbox/auth';
import { allowedNext, appendStatusLog, getPool, inTransaction, roleStepUpGate } from '@buffrsandbox/db';
import { createHash, randomUUID } from 'node:crypto';
import { clocksFor, closeBlockers, completionProblem, needsStepUp, requestDueAt, requestState, reviewDateProblem, type ClockRow } from './rules';
import { DELETION_ACTIONS } from './deletion-actions';

/**
 * The platform operator's governance records: security and participant incidents with their timeline and notification clocks, and the vendor register.
 * Owns: incidents, incident_status_log, incident_timeline_events, vendor_register_entries, vendor_register_entry_status_log (0096; configuration in 0226).
 * Also owns: data_requests, data_request_status_log, disposition_tasks, disposition_task_status_log, deletion_tombstone_events (0096; configuration in 0230).
 * A disposition task is a record that a named person did the work: this service deletes nothing in another service. Completing one leaves an immutable tombstone (a hash of the subject, never the subject).
 * Every list, status and type is configuration (type_definition); this service only checks a code against its domain and writes the status log in the
 * same transaction as the change. It records that a notice is due and that one was made: it sends nothing to any authority.
 */
const SERVICE_NAME = 'governance-service';
const PORT = 3061;
const ADMIN = ['PLATFORM_ADMIN'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type H = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const fail = (status: number, error: string, extra: object = {}) => new HttpException({ error, ...extra }, status);

/** Who is calling, bound by the gateway from the verified session. Governance records are the operator's own, so a service token alone is not enough. */
function caller(headers: H): { orgId: string; userId: string } {
  if (isServiceCall(headers)) throw fail(403, 'human_caller_required', { detail: 'governance records are written by a named person' });
  const violation = roleViolation(headers, ADMIN);
  if (violation) throw fail(403, violation.error, { detail: violation.detail });
  const orgId = String(first(headers['x-org-id']) ?? '');
  const userId = String(first(headers['x-user-id']) ?? '');
  if (!UUID.test(orgId) || !UUID.test(userId)) throw fail(400, 'org_and_user_required');
  return { orgId, userId };
}

/** Strong authentication inside the step-up window, for the actions that need it (rules.needsStepUp). */
async function requireStepUp(headers: H): Promise<void> {
  const violation = await roleStepUpGate(getPool(), headers, ADMIN);
  if (violation) throw fail(403, violation.error, { detail: violation.detail });
}

async function codeActive(domain: string, code: unknown): Promise<boolean> {
  if (typeof code !== 'string' || !code) return false;
  const { rowCount } = await getPool().query(`SELECT 1 FROM type_definition WHERE domain = $1 AND code = $2 AND active = true`, [domain, code]);
  return (rowCount ?? 0) > 0;
}

const text = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max ? v.trim() : null);

async function clockRows(): Promise<ClockRow[]> {
  const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'incident_clock' AND active = true ORDER BY sort_order`);
  return rows as ClockRow[];
}

async function incidentClocks(orgId: string, incidentId: string, detectedAt: Date) {
  const { rows } = await getPool().query(
    `SELECT min(created_at) AS at FROM incident_timeline_events WHERE org_id = $1 AND incident_id = $2 AND event_type_code = 'CLASSIFICATION'`,
    [orgId, incidentId],
  );
  return clocksFor(detectedAt, rows[0]?.at ? new Date(rows[0].at) : null, await clockRows(), new Date());
}

const INCIDENT_COLUMNS = `id, incident_type_code, severity_code, title, description, status, detected_at, reported_by_user_id, created_at, updated_at`;
const REQUEST_COLUMNS = `id, request_type_code, status, due_at, completed_at, handled_by_user_id, created_at, updated_at`;
const TASK_COLUMNS = `id, subject_type_code, subject_id, disposition_code, status, due_at, completed_at, created_at, updated_at`;
const sha256 = (input: string) => createHash('sha256').update(input).digest('hex');
const VENDOR_COLUMNS = `id, vendor_kind_code, name, purpose, data_categories, contract_ref, status, review_due_at, created_at, updated_at`;

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: PORT, role: 'governance_records' };
  }

  // ---- incidents -------------------------------------------------------------------------------------------------------------------------------

  @Post('incidents')
  async createIncident(@Headers() headers: H, @Body() body: { incident_type_code?: string; severity_code?: string; title?: string; description?: string; detected_at?: string }) {
    const { orgId, userId } = caller(headers);
    const title = text(body?.title, 500);
    const description = text(body?.description, 20_000);
    if (!title || !description) throw fail(400, 'title_and_description_required');
    if (!(await codeActive('incident_type', body?.incident_type_code))) throw fail(400, 'unknown_incident_type');
    if (!(await codeActive('incident_severity', body?.severity_code))) throw fail(400, 'unknown_incident_severity');
    const detected = body?.detected_at ? new Date(body.detected_at) : new Date();
    if (Number.isNaN(detected.getTime()) || detected.getTime() > Date.now() + 5 * 60_000) throw fail(400, 'detected_at_invalid', { detail: 'a real time that is not in the future' });
    const id = randomUUID();
    await inTransaction(async (db) => {
      await db.query(
        `INSERT INTO incidents (id, org_id, incident_type_code, severity_code, title, description, status, detected_at, reported_by_user_id) VALUES ($1, $2, $3, $4, $5, $6, 'OPEN', $7, $8)`,
        [id, orgId, body.incident_type_code, body.severity_code, title, description, detected.toISOString(), userId],
      );
      await appendStatusLog('incident_status_log', 'incident_id', { orgId, entityId: id, oldStatus: null, newStatus: 'OPEN', reason: 'reported', changedByUserId: userId }, db);
    });
    return { id, status: 'OPEN', detected_at: detected.toISOString(), clocks: await incidentClocks(orgId, id, detected) };
  }

  @Get('incidents')
  async listIncidents(@Headers() headers: H, @Query('status') status?: string) {
    const { orgId } = caller(headers);
    const params: unknown[] = [orgId];
    let where = 'org_id = $1 AND deleted_at IS NULL';
    if (status) {
      params.push(status);
      where += ' AND status = $2';
    }
    const { rows } = await getPool().query(`SELECT ${INCIDENT_COLUMNS} FROM incidents WHERE ${where} ORDER BY detected_at DESC`, params);
    return { incidents: rows };
  }

  @Get('incidents/:id')
  async getIncident(@Headers() headers: H, @Param('id') id: string) {
    const { orgId } = caller(headers);
    if (!UUID.test(id)) throw fail(404, 'incident_not_found');
    const pool = getPool();
    const { rows } = await pool.query(`SELECT ${INCIDENT_COLUMNS} FROM incidents WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, orgId]);
    if (!rows[0]) throw fail(404, 'incident_not_found');
    const [timeline, history] = await Promise.all([
      pool.query(`SELECT id, event_type_code, note, actor_user_id, created_at FROM incident_timeline_events WHERE org_id = $1 AND incident_id = $2 ORDER BY created_at`, [orgId, id]),
      pool.query(`SELECT old_status, new_status, reason, changed_by_user_id, changed_at FROM incident_status_log WHERE org_id = $1 AND incident_id = $2 ORDER BY changed_at`, [orgId, id]),
    ]);
    return { incident: rows[0], timeline: timeline.rows, status_history: history.rows, clocks: await incidentClocks(orgId, id, new Date(rows[0].detected_at)) };
  }

  /** Adds one event to the timeline. A timeline is append-only: a correction is a new event. */
  @Post('incidents/:id/events')
  async addEvent(@Headers() headers: H, @Param('id') id: string, @Body() body: { event_type_code?: string; note?: string }) {
    const { orgId, userId } = caller(headers);
    const note = text(body?.note, 10_000);
    if (!note) throw fail(400, 'note_required');
    if (!(await codeActive('incident_event_type', body?.event_type_code))) throw fail(400, 'unknown_event_type');
    const { rows } = await getPool().query(`SELECT status FROM incidents WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [UUID.test(id) ? id : randomUUID(), orgId]);
    if (!rows[0]) throw fail(404, 'incident_not_found');
    if (rows[0].status === 'CLOSED') throw fail(409, 'incident_closed', { detail: 'reopen it first: closed incidents take no new events' });
    const eventId = randomUUID();
    await getPool().query(
      `INSERT INTO incident_timeline_events (id, org_id, incident_id, event_type_code, note, actor_user_id) VALUES ($1, $2, $3, $4, $5, $6)`,
      [eventId, orgId, id, body.event_type_code, note, userId],
    );
    return { id: eventId, incident_id: id, event_type_code: body.event_type_code };
  }

  @Post('incidents/:id/transition')
  async transitionIncident(@Headers() headers: H, @Param('id') id: string, @Body() body: { status?: string; reason?: string }) {
    const { orgId, userId } = caller(headers);
    const reason = text(body?.reason, 2_000);
    if (!reason) throw fail(400, 'reason_required');
    const pool = getPool();
    const { rows } = await pool.query(`SELECT status FROM incidents WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [UUID.test(id) ? id : randomUUID(), orgId]);
    if (!rows[0]) throw fail(404, 'incident_not_found');
    const from = String(rows[0].status);
    const allowed = await allowedNext(pool, 'incident_status', from);
    if (!body?.status || !allowed.includes(body.status)) throw fail(409, 'invalid_transition', { from, allowed });
    if (needsStepUp('incident_status', body.status)) await requireStepUp(headers);
    if (body.status === 'CLOSED') {
      const required = (await pool.query(`SELECT code FROM type_definition WHERE domain = 'incident_event_type' AND active = true AND metadata->>'required_to_close' = 'true'`)).rows.map((r) => r.code as string);
      const recorded = (await pool.query(`SELECT DISTINCT event_type_code FROM incident_timeline_events WHERE org_id = $1 AND incident_id = $2`, [orgId, id])).rows.map((r) => r.event_type_code as string);
      const missing = closeBlockers(required, recorded);
      if (missing.length) throw fail(409, 'closing_needs_events', { missing });
    }
    await inTransaction(async (db) => {
      await db.query(`UPDATE incidents SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [body.status, id, orgId]);
      await appendStatusLog('incident_status_log', 'incident_id', { orgId, entityId: id, oldStatus: from, newStatus: String(body.status), reason, changedByUserId: userId }, db);
    });
    return { id, status: body.status };
  }

  // ---- vendor register -------------------------------------------------------------------------------------------------------------------------

  @Post('vendors')
  async createVendor(@Headers() headers: H, @Body() body: { vendor_kind_code?: string; name?: string; purpose?: string; data_categories?: unknown; contract_ref?: string; review_due_at?: string }) {
    const { orgId, userId } = caller(headers);
    const name = text(body?.name, 255);
    const purpose = text(body?.purpose, 5_000);
    if (!name || !purpose) throw fail(400, 'name_and_purpose_required');
    if (!(await codeActive('vendor_kind', body?.vendor_kind_code))) throw fail(400, 'unknown_vendor_kind');
    const categories = body?.data_categories ?? [];
    if (!Array.isArray(categories) || categories.length > 50 || categories.some((c) => typeof c !== 'string' || c.length === 0 || c.length > 100)) throw fail(400, 'data_categories_invalid', { detail: 'a list of at most 50 short texts' });
    if (body?.review_due_at !== undefined) {
      const problem = reviewDateProblem(body.review_due_at, new Date());
      if (problem) throw fail(400, 'review_due_at_invalid', { detail: problem });
    }
    const id = randomUUID();
    await inTransaction(async (db) => {
      await db.query(
        `INSERT INTO vendor_register_entries (id, org_id, vendor_kind_code, name, purpose, data_categories, contract_ref, status, review_due_at) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, 'PROPOSED', $8)`,
        [id, orgId, body.vendor_kind_code, name, purpose, JSON.stringify(categories), text(body?.contract_ref, 1_000), body?.review_due_at ?? null],
      );
      await appendStatusLog('vendor_register_entry_status_log', 'vendor_register_entry_id', { orgId, entityId: id, oldStatus: null, newStatus: 'PROPOSED', reason: 'entered', changedByUserId: userId }, db);
    });
    return { id, status: 'PROPOSED' };
  }

  @Get('vendors')
  async listVendors(@Headers() headers: H, @Query('status') status?: string, @Query('review_overdue') overdue?: string) {
    const { orgId } = caller(headers);
    const params: unknown[] = [orgId];
    let where = 'org_id = $1 AND deleted_at IS NULL';
    if (status) {
      params.push(status);
      where += ` AND status = $${params.length}`;
    }
    if (overdue === 'true') where += ` AND review_due_at IS NOT NULL AND review_due_at < now() AND status <> 'WITHDRAWN'`;
    const { rows } = await getPool().query(`SELECT ${VENDOR_COLUMNS} FROM vendor_register_entries WHERE ${where} ORDER BY name`, params);
    return { vendors: rows };
  }

  @Get('vendors/:id')
  async getVendor(@Headers() headers: H, @Param('id') id: string) {
    const { orgId } = caller(headers);
    if (!UUID.test(id)) throw fail(404, 'vendor_not_found');
    const pool = getPool();
    const { rows } = await pool.query(`SELECT ${VENDOR_COLUMNS} FROM vendor_register_entries WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, orgId]);
    if (!rows[0]) throw fail(404, 'vendor_not_found');
    const history = await pool.query(`SELECT old_status, new_status, reason, changed_by_user_id, changed_at FROM vendor_register_entry_status_log WHERE org_id = $1 AND vendor_register_entry_id = $2 ORDER BY changed_at`, [orgId, id]);
    return { vendor: rows[0], status_history: history.rows };
  }

  @Post('vendors/:id/transition')
  async transitionVendor(@Headers() headers: H, @Param('id') id: string, @Body() body: { status?: string; reason?: string }) {
    const { orgId, userId } = caller(headers);
    const reason = text(body?.reason, 2_000);
    if (!reason) throw fail(400, 'reason_required');
    const pool = getPool();
    const { rows } = await pool.query(`SELECT status FROM vendor_register_entries WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [UUID.test(id) ? id : randomUUID(), orgId]);
    if (!rows[0]) throw fail(404, 'vendor_not_found');
    const from = String(rows[0].status);
    const allowed = await allowedNext(pool, 'vendor_register_status', from);
    if (!body?.status || !allowed.includes(body.status)) throw fail(409, 'invalid_transition', { from, allowed });
    if (needsStepUp('vendor_register_status', body.status)) await requireStepUp(headers);
    await inTransaction(async (db) => {
      await db.query(`UPDATE vendor_register_entries SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [body.status, id, orgId]);
      await appendStatusLog('vendor_register_entry_status_log', 'vendor_register_entry_id', { orgId, entityId: id, oldStatus: from, newStatus: String(body.status), reason, changedByUserId: userId }, db);
    });
    return { id, status: body.status };
  }

  /** Sets the next review date after a review. The log gets a row with the status unchanged, so the review is on record. */
  @Post('vendors/:id/review')
  async reviewVendor(@Headers() headers: H, @Param('id') id: string, @Body() body: { review_due_at?: string; note?: string }) {
    const { orgId, userId } = caller(headers);
    const note = text(body?.note, 2_000);
    if (!note) throw fail(400, 'note_required');
    const problem = reviewDateProblem(body?.review_due_at, new Date());
    if (problem) throw fail(400, 'review_due_at_invalid', { detail: problem });
    const { rows } = await getPool().query(`SELECT status FROM vendor_register_entries WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [UUID.test(id) ? id : randomUUID(), orgId]);
    if (!rows[0]) throw fail(404, 'vendor_not_found');
    const status = String(rows[0].status);
    await inTransaction(async (db) => {
      await db.query(`UPDATE vendor_register_entries SET review_due_at = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [body.review_due_at, id, orgId]);
      await appendStatusLog('vendor_register_entry_status_log', 'vendor_register_entry_id', { orgId, entityId: id, oldStatus: status, newStatus: status, reason: `review: ${note}`, changedByUserId: userId }, db);
    });
    return { id, status, review_due_at: body.review_due_at };
  }

  // ---- data requests ---------------------------------------------------------------------------------------------------------------------------

  /** Records a request about a person's data. Only a hash of the subject reference is stored. The due time comes from the request type's configuration. */
  @Post('data-requests')
  async createRequest(@Headers() headers: H, @Body() body: { request_type_code?: string; subject_ref?: string }) {
    const { orgId, userId } = caller(headers);
    const ref = text(body?.subject_ref, 500);
    if (!ref) throw fail(400, 'subject_ref_required');
    const pool = getPool();
    const type = await pool.query(`SELECT metadata->>'due_days' AS due_days FROM type_definition WHERE domain = 'data_request_type' AND code = $1 AND active = true`, [String(body?.request_type_code ?? '')]);
    if (!type.rows[0]) throw fail(400, 'unknown_request_type');
    const received = new Date();
    const due = requestDueAt(received, type.rows[0].due_days);
    if (!due) throw fail(500, 'request_type_has_no_due_days', { detail: 'the request type configuration has no valid due_days' });
    const id = randomUUID();
    await inTransaction(async (db) => {
      await db.query(
        `INSERT INTO data_requests (id, org_id, request_type_code, subject_ref_hash, status, due_at) VALUES ($1, $2, $3, $4, 'RECEIVED', $5)`,
        [id, orgId, body.request_type_code, sha256(`${orgId}:${ref.toLowerCase()}`), due.toISOString()],
      );
      await appendStatusLog('data_request_status_log', 'data_request_id', { orgId, entityId: id, oldStatus: null, newStatus: 'RECEIVED', reason: 'received', changedByUserId: userId }, db);
    });
    return { id, status: 'RECEIVED', due_at: due.toISOString(), state: requestState('RECEIVED', due, received) };
  }

  @Get('data-requests')
  async listRequests(@Headers() headers: H, @Query('status') status?: string, @Query('overdue') overdue?: string) {
    const { orgId } = caller(headers);
    const params: unknown[] = [orgId];
    let where = 'org_id = $1 AND deleted_at IS NULL';
    if (status) {
      params.push(status);
      where += ` AND status = $${params.length}`;
    }
    if (overdue === 'true') where += ` AND status NOT IN ('COMPLETED', 'REFUSED') AND due_at < now()`;
    const { rows } = await getPool().query(`SELECT ${REQUEST_COLUMNS} FROM data_requests WHERE ${where} ORDER BY due_at`, params);
    const now = new Date();
    return { data_requests: rows.map((r) => ({ ...r, state: requestState(String(r.status), new Date(r.due_at), now) })) };
  }

  @Get('data-requests/:id')
  async getRequest(@Headers() headers: H, @Param('id') id: string) {
    const { orgId } = caller(headers);
    if (!UUID.test(id)) throw fail(404, 'data_request_not_found');
    const pool = getPool();
    const { rows } = await pool.query(`SELECT ${REQUEST_COLUMNS} FROM data_requests WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, orgId]);
    if (!rows[0]) throw fail(404, 'data_request_not_found');
    const [history, tasks] = await Promise.all([
      pool.query(`SELECT old_status, new_status, reason, changed_by_user_id, changed_at FROM data_request_status_log WHERE org_id = $1 AND data_request_id = $2 ORDER BY changed_at`, [orgId, id]),
      pool.query(`SELECT ${TASK_COLUMNS} FROM disposition_tasks WHERE org_id = $1 AND subject_type_code = 'DATA_REQUEST' AND subject_id = $2 AND deleted_at IS NULL ORDER BY created_at`, [orgId, id]),
    ]);
    return { data_request: { ...rows[0], state: requestState(String(rows[0].status), new Date(rows[0].due_at), new Date()) }, status_history: history.rows, disposition_tasks: tasks.rows };
  }

  @Post('data-requests/:id/transition')
  async transitionRequest(@Headers() headers: H, @Param('id') id: string, @Body() body: { status?: string; reason?: string }) {
    const { orgId, userId } = caller(headers);
    const reason = text(body?.reason, 2_000);
    if (!reason) throw fail(400, 'reason_required');
    const pool = getPool();
    const { rows } = await pool.query(`SELECT status, request_type_code FROM data_requests WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [UUID.test(id) ? id : randomUUID(), orgId]);
    if (!rows[0]) throw fail(404, 'data_request_not_found');
    const from = String(rows[0].status);
    const allowed = await allowedNext(pool, 'data_request_status', from);
    if (!body?.status || !allowed.includes(body.status)) throw fail(409, 'invalid_transition', { from, allowed });
    if (needsStepUp('data_request_status', body.status)) await requireStepUp(headers);
    if (body.status === 'COMPLETED') {
      const tasks = await pool.query(`SELECT status, disposition_code FROM disposition_tasks WHERE org_id = $1 AND subject_type_code = 'DATA_REQUEST' AND subject_id = $2 AND deleted_at IS NULL`, [orgId, id]);
      const problem = completionProblem(String(rows[0].request_type_code), tasks.rows);
      if (problem) throw fail(409, 'completion_blocked', { detail: problem });
    }
    const finished = body.status === 'COMPLETED' || body.status === 'REFUSED';
    await inTransaction(async (db) => {
      await db.query(
        `UPDATE data_requests SET status = $1, completed_at = CASE WHEN $2::boolean THEN now() ELSE completed_at END, handled_by_user_id = COALESCE(handled_by_user_id, $3), updated_at = now() WHERE id = $4 AND org_id = $5`,
        [body.status, finished, userId, id, orgId],
      );
      await appendStatusLog('data_request_status_log', 'data_request_id', { orgId, entityId: id, oldStatus: from, newStatus: String(body.status), reason, changedByUserId: userId }, db);
    });
    return { id, status: body.status };
  }

  // ---- disposition tasks and tombstones --------------------------------------------------------------------------------------------------------

  /** Schedules what is to be done with a record class or a subject: delete, anonymise or retain (framework section 13.3). */
  @Post('disposition-tasks')
  async createTask(@Headers() headers: H, @Body() body: { subject_type_code?: string; subject_id?: string; disposition_code?: string; due_at?: string }) {
    const { orgId, userId } = caller(headers);
    if (!(await codeActive('disposition_subject_type', body?.subject_type_code))) throw fail(400, 'unknown_subject_type');
    if (!(await codeActive('disposition_code', body?.disposition_code))) throw fail(400, 'unknown_disposition_code');
    if (typeof body?.subject_id !== 'string' || !UUID.test(body.subject_id)) throw fail(400, 'subject_id_required', { detail: 'the id of the record the task is about' });
    const pool = getPool();
    if (body.subject_type_code === 'DATA_REQUEST') {
      const own = await pool.query(`SELECT 1 FROM data_requests WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [body.subject_id, orgId]);
      if (!own.rowCount) throw fail(404, 'data_request_not_found');
    }
    const due = body.due_at ? new Date(body.due_at) : new Date(Date.now() + 30 * 86_400_000);
    if (Number.isNaN(due.getTime()) || due.getTime() < Date.now() - 60_000 || due.getTime() > Date.now() + 400 * 86_400_000) throw fail(400, 'due_at_invalid', { detail: 'a real time, not in the past and within 400 days' });
    const id = randomUUID();
    await inTransaction(async (db) => {
      await db.query(
        `INSERT INTO disposition_tasks (id, org_id, subject_type_code, subject_id, disposition_code, due_at, status) VALUES ($1, $2, $3, $4, $5, $6, 'SCHEDULED')`,
        [id, orgId, body.subject_type_code, body.subject_id, body.disposition_code, due.toISOString()],
      );
      await appendStatusLog('disposition_task_status_log', 'disposition_task_id', { orgId, entityId: id, oldStatus: null, newStatus: 'SCHEDULED', reason: 'scheduled', changedByUserId: userId }, db);
    });
    return { id, status: 'SCHEDULED', due_at: due.toISOString() };
  }

  @Get('disposition-tasks')
  async listTasks(@Headers() headers: H, @Query('status') status?: string, @Query('subject_id') subjectId?: string) {
    const { orgId } = caller(headers);
    const params: unknown[] = [orgId];
    let where = 'org_id = $1 AND deleted_at IS NULL';
    if (status) {
      params.push(status);
      where += ` AND status = $${params.length}`;
    }
    if (subjectId) {
      if (!UUID.test(subjectId)) return { disposition_tasks: [] };
      params.push(subjectId);
      where += ` AND subject_id = $${params.length}`;
    }
    const { rows } = await getPool().query(`SELECT ${TASK_COLUMNS} FROM disposition_tasks WHERE ${where} ORDER BY due_at`, params);
    return { disposition_tasks: rows };
  }

  @Get('disposition-tasks/:id')
  async getTask(@Headers() headers: H, @Param('id') id: string) {
    const { orgId } = caller(headers);
    if (!UUID.test(id)) throw fail(404, 'disposition_task_not_found');
    const pool = getPool();
    const { rows } = await pool.query(`SELECT ${TASK_COLUMNS} FROM disposition_tasks WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, orgId]);
    if (!rows[0]) throw fail(404, 'disposition_task_not_found');
    const [history, tombstones] = await Promise.all([
      pool.query(`SELECT old_status, new_status, reason, changed_by_user_id, changed_at FROM disposition_task_status_log WHERE org_id = $1 AND disposition_task_id = $2 ORDER BY changed_at`, [orgId, id]),
      pool.query(`SELECT id, subject_type_code, subject_hash, created_at FROM deletion_tombstone_events WHERE org_id = $1 AND disposition_task_id = $2 ORDER BY created_at`, [orgId, id]),
    ]);
    return { disposition_task: rows[0], status_history: history.rows, tombstones: tombstones.rows };
  }

  /** Completing a task says a named person did the work (the reason names it). A delete or anonymise leaves one immutable tombstone in the same transaction. */
  @Post('disposition-tasks/:id/transition')
  async transitionTask(@Headers() headers: H, @Param('id') id: string, @Body() body: { status?: string; reason?: string }) {
    const { orgId, userId } = caller(headers);
    const reason = text(body?.reason, 2_000);
    if (!reason) throw fail(400, 'reason_required', { detail: 'say what was done, where and by whom' });
    const pool = getPool();
    const { rows } = await pool.query(`SELECT status, subject_type_code, subject_id, disposition_code FROM disposition_tasks WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [UUID.test(id) ? id : randomUUID(), orgId]);
    if (!rows[0]) throw fail(404, 'disposition_task_not_found');
    const from = String(rows[0].status);
    const allowed = await allowedNext(pool, 'disposition_task_status', from);
    if (!body?.status || !allowed.includes(body.status)) throw fail(409, 'invalid_transition', { from, allowed });
    if (needsStepUp('disposition_task_status', body.status)) await requireStepUp(headers);
    const leavesTombstone = body.status === 'COMPLETED' && (await pool.query(`SELECT metadata->>'leaves_tombstone' AS t FROM type_definition WHERE domain = 'disposition_code' AND code = $1`, [rows[0].disposition_code])).rows[0]?.t === 'true';
    await inTransaction(async (db) => {
      await db.query(
        `UPDATE disposition_tasks SET status = $1, completed_at = CASE WHEN $2::boolean THEN now() ELSE NULL END, updated_at = now() WHERE id = $3 AND org_id = $4`,
        [body.status, body.status === 'COMPLETED', id, orgId],
      );
      await appendStatusLog('disposition_task_status_log', 'disposition_task_id', { orgId, entityId: id, oldStatus: from, newStatus: String(body.status), reason, changedByUserId: userId }, db);
      if (leavesTombstone) {
        await db.query(
          `INSERT INTO deletion_tombstone_events (id, org_id, disposition_task_id, subject_type_code, subject_hash) VALUES ($1, $2, $3, $4, $5)`,
          [randomUUID(), orgId, id, rows[0].subject_type_code, sha256(`${rows[0].subject_type_code}:${rows[0].subject_id}`)],
        );
      }
    });
    return { id, status: body.status, tombstone: leavesTombstone };
  }

  @Get('tombstones')
  async listTombstones(@Headers() headers: H, @Query('disposition_task_id') taskId?: string) {
    const { orgId } = caller(headers);
    const params: unknown[] = [orgId];
    let where = 'org_id = $1';
    if (taskId) {
      if (!UUID.test(taskId)) return { tombstones: [] };
      params.push(taskId);
      where += ` AND disposition_task_id = $2`;
    }
    const { rows } = await getPool().query(`SELECT id, disposition_task_id, subject_type_code, subject_hash, created_at FROM deletion_tombstone_events WHERE ${where} ORDER BY created_at DESC`, params);
    return { tombstones: rows };
  }

  @Get('deletion-actions')
  deletionActions() {
    return { deletion_actions: DELETION_ACTIONS };
  }

  @Get('responsible-ai/principles')
  async responsibleAiPrinciples() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'responsible_ai_principle' AND active = true ORDER BY sort_order`);
    return { principles: rows };
  }

  @Get('content-hub')
  async contentHub(@Query('type') type?: string) {
    const params: unknown[] = ['content_hub_item'];
    let sql = `SELECT code, label, metadata FROM type_definition WHERE domain = $1 AND active = true`;
    if (type) {
      params.push(type.toUpperCase());
      sql += ` AND code = $${params.length}`;
    }
    sql += ` ORDER BY sort_order`;
    const { rows } = await getPool().query(sql, params);
    return { items: rows };
  }

  @Get('content-hub/:code')
  async contentHubItem(@Param('code') code: string) {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'content_hub_item' AND code = $1 AND active = true`, [code.toUpperCase()]);
    return rows[0] || { error: 'content_item_not_found' };
  }
  @Post('beta-applications')
  async createBetaApplication(@Body() body: { applicantName?: string; applicantEmail?: string; organisationName?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    if (!body?.applicantName?.trim() || !body?.applicantEmail?.trim() || !body?.organisationName?.trim()) return { error: 'applicant_name_email_and_organisation_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO beta_program_applications (id, org_id, applicant_name, applicant_email, organisation_name) VALUES ($1,$2,$3,$4,$5)`,
      [id, org, body.applicantName.trim(), body.applicantEmail.trim(), body.organisationName.trim()],
    );
    await getPool().query(
      `INSERT INTO beta_program_application_status_log (status_log_id, org_id, application_id, old_status, new_status, reason) VALUES ($1,$2,$3,NULL,'SUBMITTED','application submitted')`,
      [randomUUID(), org, id],
    );
    return { id, status: 'SUBMITTED' };
  }

  @Get('beta-applications')
  async listBetaApplications(@Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    const { rows } = await getPool().query(`SELECT id, applicant_name, applicant_email, organisation_name, status, created_at FROM beta_program_applications WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`, [org]);
    return { beta_applications: rows };
  }

  @Post('demo-requests')
  async createDemoRequest(@Body() body: { requesterName?: string; requesterEmail?: string; organisationName?: string; preferredDate?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    if (!body?.requesterName?.trim() || !body?.requesterEmail?.trim() || !body?.organisationName?.trim()) return { error: 'requester_name_email_and_organisation_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO live_demo_requests (id, org_id, requester_name, requester_email, organisation_name, preferred_date) VALUES ($1,$2,$3,$4,$5,$6)`,
      [id, org, body.requesterName.trim(), body.requesterEmail.trim(), body.organisationName.trim(), body.preferredDate || null],
    );
    await getPool().query(
      `INSERT INTO live_demo_request_status_log (status_log_id, org_id, request_id, old_status, new_status, reason) VALUES ($1,$2,$3,NULL,'SUBMITTED','demo requested')`,
      [randomUUID(), org, id],
    );
    return { id, status: 'SUBMITTED' };
  }


  @Post('beta-applications/:id/status')
  async betaApplicationStatus(@Param('id') id: string, @Body() body: { status?: string; reason?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    const { rows } = await getPool().query(`SELECT status FROM beta_program_applications WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
    if (!rows[0]) return { error: 'application_not_found' };
    const from = rows[0].status;
    const to = String(body?.status || '').toUpperCase();
    const allowed = await allowedNext(getPool(), 'beta_program_application_status', from);
    if (!allowed.includes(to)) return { error: 'invalid_transition', from, to, allowed };
    await getPool().query(`UPDATE beta_program_applications SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [to, id, org]);
    await getPool().query(`INSERT INTO beta_program_application_status_log (status_log_id, org_id, application_id, old_status, new_status, reason) VALUES ($1,$2,$3,$4,$5,$6)`, [randomUUID(), org, id, from, to, body?.reason || to.toLowerCase()]);
    return { id, status: to };
  }

  @Post('demo-requests/:id/status')
  async demoRequestStatus(@Param('id') id: string, @Body() body: { status?: string; reason?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    const { rows } = await getPool().query(`SELECT status FROM live_demo_requests WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
    if (!rows[0]) return { error: 'request_not_found' };
    const from = rows[0].status;
    const to = String(body?.status || '').toUpperCase();
    const allowed = await allowedNext(getPool(), 'live_demo_request_status', from);
    if (!allowed.includes(to)) return { error: 'invalid_transition', from, to, allowed };
    await getPool().query(`UPDATE live_demo_requests SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [to, id, org]);
    await getPool().query(`INSERT INTO live_demo_request_status_log (status_log_id, org_id, request_id, old_status, new_status, reason) VALUES ($1,$2,$3,$4,$5,$6)`, [randomUUID(), org, id, from, to, body?.reason || to.toLowerCase()]);
    return { id, status: to };
  }

  @Get('demo-requests')
  async listDemoRequests(@Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    const { rows } = await getPool().query(`SELECT id, requester_name, requester_email, organisation_name, preferred_date, status, created_at FROM live_demo_requests WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`, [org]);
    return { demo_requests: rows };
  }

  @Post('storage-locations')
  async createStorageLocation(@Body() body: { serviceCode?: string; locationCode?: string; countryCode?: string; provider?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    if (!body?.serviceCode?.trim() || !body?.locationCode?.trim() || !body?.countryCode?.trim()) return { error: 'service_location_and_country_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES ($1,'storage_location',$2,$3,100,true,$4) ON CONFLICT (domain, code) DO NOTHING`,
      [id, body.serviceCode.trim().toUpperCase(), body.locationCode.trim(), { country_code: body.countryCode.trim().toUpperCase(), provider: body.provider || null }],
    );
    return { id, service_code: body.serviceCode.trim().toUpperCase(), country_code: body.countryCode.trim().toUpperCase(), namibia: body.countryCode.trim().toUpperCase() === 'NA' };
  }

  @Get('storage-locations')
  async listStorageLocations() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'storage_location' AND active = true ORDER BY sort_order`);
    return { storage_locations: rows };
  }

  @Get('storage-verification')
  async storageVerification() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'storage_location' AND active = true ORDER BY sort_order`);
    const allNamibia = rows.length > 0 && rows.every((r) => (r.metadata as { country_code?: string })?.country_code === 'NA');
    return { total: rows.length, all_namibia: allNamibia, locations: rows };
  }



  @Post('assurance-evidence')
  async createAssuranceEvidence(@Body() body: { pathway?: string; scope?: string; evidenceType?: string; reference?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    if (!body?.pathway?.trim() || !body?.evidenceType?.trim()) return { error: 'pathway_and_evidence_type_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES ($1,'assurance_evidence',$2,$3,100,true,$4) ON CONFLICT (domain, code) DO NOTHING`,
      [id, `${body.pathway.trim().toUpperCase()}-${id.slice(0,8)}`, body.evidenceType.trim(), { pathway: body.pathway.trim().toUpperCase(), scope: body.scope || null, reference: body.reference || null }],
    );
    return { id, pathway: body.pathway.trim().toUpperCase(), evidence_type: body.evidenceType.trim(), status: 'RECORDED' };
  }

  @Get('assurance-evidence')
  async listAssuranceEvidence() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'assurance_evidence' AND active = true ORDER BY sort_order`);
    return { assurance_evidence: rows };
  }

  @Get('assurance-status')
  async assuranceStatus() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'assurance_evidence' AND active = true ORDER BY sort_order`);
    return { total: rows.length, pathways: [...new Set(rows.map((r) => (r.metadata as { pathway?: string })?.pathway))], evidence: rows };
  }



  @Post('workspace-capacity')
  async createWorkspaceCapacity(@Body() body: { cohortSize?: number; workspaceCount?: number; notes?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES ($1,'workspace_capacity',$2,$3,100,true,$4)`,
      [id, `CAP-${id.slice(0,8)}`, 'Workspace capacity decision', { cohort_size: body?.cohortSize ?? null, workspace_count: body?.workspaceCount ?? null, notes: body?.notes || null }],
    );
    return { id, status: 'RECORDED' };
  }

  @Get('workspace-capacity')
  async listWorkspaceCapacity() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'workspace_capacity' AND active = true ORDER BY sort_order`);
    return { workspace_capacity: rows };
  }



  @Post('supervisor-onboarding')
  async createSupervisorOnboarding(@Body() body: { supervisorCode?: string; institution?: string; role?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    if (!body?.supervisorCode?.trim()) return { error: 'supervisor_code_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES ($1,'supervisor_onboarding',$2,$3,100,true,$4)`,
      [id, body.supervisorCode.trim().toUpperCase(), body.institution || 'Supervisor', { institution: body.institution || null, role: body.role || null, status: 'ONBOARDED' }],
    );
    return { id, supervisor_code: body.supervisorCode.trim().toUpperCase(), status: 'ONBOARDED' };
  }

  @Get('supervisor-onboarding')
  async listSupervisorOnboarding() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'supervisor_onboarding' AND active = true ORDER BY sort_order`);
    return { supervisors: rows };
  }



  @Post('trust-claims')
  async createTrustClaim(@Body() body: { claim?: string; evidence?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    if (!body?.claim?.trim()) return { error: 'claim_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES ($1,'trust_claim',$2,$3,100,true,$4)`,
      [id, `CLAIM-${id.slice(0,8)}`, body.claim.trim(), { evidence: body.evidence || null, evidence_backed: Boolean(body.evidence) }],
    );
    return { id, status: 'RECORDED', evidence_backed: Boolean(body.evidence) };
  }

  @Get('trust-claims')
  async listTrustClaims() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'trust_claim' AND active = true ORDER BY sort_order`);
    return { trust_claims: rows };
  }



  @Post('cran-policy')
  async recordCranPolicy(@Body() body: { version?: string; status?: string; notes?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES ($1,'cran_policy',$2,$3,100,true,$4)`,
      [id, `CRAN-${id.slice(0,8)}`, body?.version || 'unpublished', { status: body?.status || 'MONITORING', notes: body?.notes || null }],
    );
    return { id, status: 'RECORDED' };
  }

  @Get('cran-policy')
  async listCranPolicy() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'cran_policy' AND active = true ORDER BY sort_order`);
    return { cran_policy: rows };
  }



  @Post('cross-border-evidence')
  async recordCrossBorderEvidence(@Body() body: { workflowRef?: string; fromRegulator?: string; toRegulator?: string; evidence?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    if (!body?.workflowRef?.trim()) return { error: 'workflow_ref_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES ($1,'cross_border_evidence',$2,$3,100,true,$4)`,
      [id, body.workflowRef.trim().toUpperCase(), 'Cross-border evidence workflow', { from_regulator: body.fromRegulator || null, to_regulator: body.toRegulator || null, evidence: body.evidence || null }],
    );
    return { id, status: 'RECORDED' };
  }

  @Get('cross-border-evidence')
  async listCrossBorderEvidence() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'cross_border_evidence' AND active = true ORDER BY sort_order`);
    return { cross_border_evidence: rows };
  }



  @Post('pilot-acceptance')
  async recordPilotAcceptance(@Body() body: { criteria?: string; approved?: boolean; notes?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES ($1,'pilot_acceptance',$2,$3,100,true,$4)`,
      [id, `PILOT-${id.slice(0,8)}`, body?.criteria || 'Pilot acceptance criteria', { approved: body?.approved ?? null, notes: body?.notes || null }],
    );
    return { id, status: 'RECORDED' };
  }

  @Get('pilot-acceptance')
  async listPilotAcceptance() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'pilot_acceptance' AND active = true ORDER BY sort_order`);
    return { pilot_acceptance: rows };
  }



  @Post('supervisor-confirmation')
  async recordSupervisorConfirmation(@Body() body: { supervisorCode?: string; confirmed?: boolean; notes?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    if (!body?.supervisorCode?.trim()) return { error: 'supervisor_code_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES ($1,'supervisor_confirmation',$2,$3,100,true,$4)`,
      [id, body.supervisorCode.trim().toUpperCase(), 'Supervisor confirmation', { confirmed: body?.confirmed ?? null, notes: body?.notes || null }],
    );
    return { id, status: 'RECORDED' };
  }

  @Get('supervisor-confirmation')
  async listSupervisorConfirmation() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'supervisor_confirmation' AND active = true ORDER BY sort_order`);
    return { supervisor_confirmation: rows };
  }



  @Post('tax-legal-sources')
  async recordTaxLegalSource(@Body() body: { source?: string; reference?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    if (!body?.source?.trim()) return { error: 'source_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES ($1,'tax_legal_source',$2,$3,100,true,$4)`,
      [id, `TAXSRC-${id.slice(0,8)}`, body.source.trim(), { reference: body.reference || null }],
    );
    return { id, status: 'RECORDED' };
  }

  @Get('tax-legal-sources')
  async listTaxLegalSources() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'tax_legal_source' AND active = true ORDER BY sort_order`);
    return { tax_legal_sources: rows };
  }

  @Post('gap-resolutions')
  async recordGapResolution(@Body() body: { gapCode?: string; resolution?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    if (!body?.gapCode?.trim()) return { error: 'gap_code_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES ($1,'gap_resolution',$2,$3,100,true,$4)`,
      [id, body.gapCode.trim().toUpperCase(), body.resolution || 'Resolved', { resolution: body.resolution || null }],
    );
    return { id, status: 'RECORDED' };
  }

  @Get('gap-resolutions')
  async listGapResolutions() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'gap_resolution' AND active = true ORDER BY sort_order`);
    return { gap_resolutions: rows };
  }



  @Post('calibration-data')
  async recordCalibrationData(@Body() body: { dataset?: string; approved?: boolean; notes?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    if (!body?.dataset?.trim()) return { error: 'dataset_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES ($1,'calibration_data',$2,$3,100,true,$4)`,
      [id, body.dataset.trim().toUpperCase(), 'Calibration dataset', { approved: body?.approved ?? null, notes: body?.notes || null }],
    );
    return { id, status: 'RECORDED' };
  }

  @Get('calibration-data')
  async listCalibrationData() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'calibration_data' AND active = true ORDER BY sort_order`);
    return { calibration_data: rows };
  }



  @Post('journey-tests')
  async recordJourneyTest(@Body() body: { journey?: string; status?: string; notes?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || 'a0000000-0000-4000-8000-000000000001';
    if (!body?.journey?.trim()) return { error: 'journey_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES ($1,'journey_test',$2,$3,100,true,$4)`,
      [id, body.journey.trim().toUpperCase(), 'Journey test', { status: body?.status || 'PASSED', notes: body?.notes || null }],
    );
    return { id, status: 'RECORDED' };
  }

  @Get('journey-tests')
  async listJourneyTests() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'journey_test' AND active = true ORDER BY sort_order`);
    return { journey_tests: rows };
  }



  @Get('governance-outcomes')
  async governanceOutcomes() {
    return {
      outcomes: [
        { code: 'ETHICAL_CULTURE', label: 'Ethical culture' },
        { code: 'PERFORMANCE', label: 'Performance' },
        { code: 'CONFORMANCE', label: 'Conformance' },
        { code: 'LEGITIMACY', label: 'Legitimacy' },
      ],
      source: 'King V Code on Corporate Governance for South Africa',
    };
  }


}


@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: SERVICE_NAME, port: PORT });
