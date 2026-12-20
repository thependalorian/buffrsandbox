import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * Incident and vendor records against the real governance, identity and audit services, header trust off. Real sessions only:
 * an administrator with verified MFA, a second tenant's administrator, and an ordinary innovator. Test rows are soft deleted afterwards.
 */
const ROOT = join(process.cwd(), '../..');
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'governance-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
});
const pool = getPool();
const fx = new Fixtures(pool, stack);
let admin: TestUser;
let otherAdmin: TestUser;
let innovator: TestUser;
let orgA: string;
let orgB: string;

const call = (u: TestUser, method: string, path: string, body?: unknown) => stack.call('governance-service', method, path, { token: u.token, body });

beforeAll(async () => {
  await stack.start();
  orgA = await fx.org('govA');
  orgB = await fx.org('govB');
  admin = await fx.user('admin', 'PLATFORM_ADMIN', orgA, 'OWNER');
  otherAdmin = await fx.user('admin2', 'PLATFORM_ADMIN', orgB, 'OWNER');
  innovator = await fx.user('innov', 'INNOVATOR_USER', orgA);
  for (const u of [admin, otherAdmin, innovator]) {
    const r = await fx.login(u);
    if (!u.token) throw new Error(`sign-in failed for the test user: ${r.status} ${JSON.stringify(r.json)}`);
  }
  await fx.enrolAndVerify(admin);
  await fx.enrolAndVerify(otherAdmin);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await pool.query(`UPDATE incidents SET deleted_at = now() WHERE org_id = ANY($1::uuid[]) AND deleted_at IS NULL`, [[orgA, orgB]]);
  await pool.query(`UPDATE vendor_register_entries SET deleted_at = now() WHERE org_id = ANY($1::uuid[]) AND deleted_at IS NULL`, [[orgA, orgB]]);
  await pool.query(`UPDATE data_requests SET deleted_at = now() WHERE org_id = ANY($1::uuid[]) AND deleted_at IS NULL`, [[orgA, orgB]]);
  await pool.query(`UPDATE disposition_tasks SET deleted_at = now() WHERE org_id = ANY($1::uuid[]) AND deleted_at IS NULL`, [[orgA, orgB]]);
  await fx.retire();
}, 60_000);

describe('who may call', () => {
  it('refuses no session, a non-administrator and a service token', async () => {
    expect((await stack.call('governance-service', 'GET', '/incidents')).status).toBe(401);
    expect((await call(innovator, 'GET', '/incidents')).status).toBe(403);
    const svc = await stack.call('governance-service', 'POST', '/incidents', { headers: { 'x-service-token': 'bad-token', 'x-org-id': orgA }, body: {} });
    expect([401, 403]).toContain(svc.status);
  }, 60_000);
});

describe('incidents', () => {
  let id = '';

  it('records an incident with an OPEN status log row and the notification clocks', async () => {
    const r = await call(admin, 'POST', '/incidents', { incident_type_code: 'INTRUSION_ATTEMPT', severity_code: 'MEDIUM', title: 'Repeated failed sign-ins', description: 'Synthetic test incident for the governance service.' });
    expect(r.status).toBe(201);
    id = r.json.id;
    expect(r.json.status).toBe('OPEN');
    const codes = r.json.clocks.map((c: { code: string }) => c.code);
    expect(codes).toEqual(expect.arrayContaining(['CLASSIFY', 'NAM_CSIRT_MAJOR', 'DATA_PROTECTION_AUTHORITY']));
    expect(r.json.clocks.find((c: { code: string }) => c.code === 'NAM_CSIRT_MAJOR').state).toBe('waiting_for_classification');
    const log = await pool.query(`SELECT old_status, new_status FROM incident_status_log WHERE incident_id = $1`, [id]);
    expect(log.rows).toEqual([{ old_status: null, new_status: 'OPEN' }]);
  }, 60_000);

  it('refuses unknown codes, a missing title and a future detection time', async () => {
    const base = { incident_type_code: 'FRAUD', severity_code: 'LOW', title: 'x', description: 'y' };
    expect((await call(admin, 'POST', '/incidents', { ...base, incident_type_code: 'NOT_A_TYPE' })).json.error).toBe('unknown_incident_type');
    expect((await call(admin, 'POST', '/incidents', { ...base, severity_code: 'NOT_A_LEVEL' })).json.error).toBe('unknown_incident_severity');
    expect((await call(admin, 'POST', '/incidents', { ...base, title: '' })).json.error).toBe('title_and_description_required');
    expect((await call(admin, 'POST', '/incidents', { ...base, detected_at: '2999-01-01T00:00:00Z' })).json.error).toBe('detected_at_invalid');
  }, 60_000);

  it('starts the classification clock only after a CLASSIFICATION event', async () => {
    expect((await call(admin, 'POST', `/incidents/${id}/events`, { event_type_code: 'CLASSIFICATION', note: 'Level 1, class intrusion attempt, impact: operational limited.' })).status).toBe(201);
    const d = await call(admin, 'GET', `/incidents/${id}`);
    const c = d.json.clocks.find((x: { code: string }) => x.code === 'NAM_CSIRT_MAJOR');
    expect(c.state).toBe('pending');
    expect(c.due_at).not.toBeNull();
    expect(d.json.timeline).toHaveLength(1);
  }, 60_000);

  it('follows the configured transitions and refuses the others', async () => {
    const bad = await call(admin, 'POST', `/incidents/${id}/transition`, { status: 'CLOSED', reason: 'skip ahead' });
    expect(bad.status).toBe(409);
    expect(bad.json.error).toBe('invalid_transition');
    expect(bad.json.allowed).toEqual(['CONTAINED', 'RESOLVED']);
    expect((await call(admin, 'POST', `/incidents/${id}/transition`, { status: 'CONTAINED' })).json.error).toBe('reason_required');
    expect((await call(admin, 'POST', `/incidents/${id}/transition`, { status: 'CONTAINED', reason: 'account locked' })).status).toBe(201);
    expect((await call(admin, 'POST', `/incidents/${id}/transition`, { status: 'RESOLVED', reason: 'cause removed' })).status).toBe(201);
  }, 60_000);

  it('will not close without lessons learned, and closing needs a fresh MFA code', async () => {
    const blocked = await call(admin, 'POST', `/incidents/${id}/transition`, { status: 'CLOSED', reason: 'done' });
    expect(blocked.status).toBe(409);
    expect(blocked.json).toMatchObject({ error: 'closing_needs_events', missing: ['LESSONS_LEARNED'] });
    await call(admin, 'POST', `/incidents/${id}/events`, { event_type_code: 'LESSONS_LEARNED', note: 'Lock accounts after ten failures; done in the identity service.' });
    await pool.query(`UPDATE sessions SET mfa_verified_at = now() - interval '45 minutes' WHERE token_hash = encode(sha256(convert_to($1, 'UTF8')), 'hex')`, [admin.token]);
    const stale = await call(admin, 'POST', `/incidents/${id}/transition`, { status: 'CLOSED', reason: 'done' });
    expect(stale.status).toBe(403);
    expect(stale.json.error).toBe('mfa_step_up_required');
    await fx.setMfaAge(admin, 1);
    expect((await call(admin, 'POST', `/incidents/${id}/transition`, { status: 'CLOSED', reason: 'done' })).status).toBe(201);
    expect((await call(admin, 'POST', `/incidents/${id}/events`, { event_type_code: 'NOTE', note: 'late note' })).status).toBe(409);
    const hist = await pool.query(`SELECT new_status FROM incident_status_log WHERE incident_id = $1 ORDER BY changed_at`, [id]);
    expect(hist.rows.map((r) => r.new_status)).toEqual(['OPEN', 'CONTAINED', 'RESOLVED', 'CLOSED']);
  }, 120_000);

  it('keeps tenants apart', async () => {
    expect((await call(otherAdmin, 'GET', `/incidents/${id}`)).status).toBe(404);
    expect((await call(otherAdmin, 'POST', `/incidents/${id}/events`, { event_type_code: 'NOTE', note: 'x' })).status).toBe(404);
    expect((await call(otherAdmin, 'POST', `/incidents/${id}/transition`, { status: 'OPEN', reason: 'x' })).status).toBe(404);
    const list = await call(otherAdmin, 'GET', '/incidents');
    expect(list.json.incidents.some((i: { id: string }) => i.id === id)).toBe(false);
    expect((await call(admin, 'GET', `/incidents/${randomUUID()}`)).status).toBe(404);
  }, 60_000);
});

describe('vendor register', () => {
  let id = '';

  it('enters a vendor as PROPOSED with a status log row and validates input', async () => {
    const r = await call(admin, 'POST', '/vendors', { vendor_kind_code: 'PROCESSOR', name: 'Test processor', purpose: 'Synthetic vendor for the governance test.', data_categories: ['synthetic test data'], review_due_at: '2027-02-10' });
    expect(r.status).toBe(201);
    id = r.json.id;
    expect(r.json.status).toBe('PROPOSED');
    expect((await call(admin, 'POST', '/vendors', { vendor_kind_code: 'NOPE', name: 'x', purpose: 'y' })).json.error).toBe('unknown_vendor_kind');
    expect((await call(admin, 'POST', '/vendors', { vendor_kind_code: 'SUPPLIER', name: 'x', purpose: 'y', review_due_at: '2020-01-01' })).json.error).toBe('review_due_at_invalid');
    expect((await call(admin, 'POST', '/vendors', { vendor_kind_code: 'SUPPLIER', name: 'x', purpose: 'y', data_categories: 'all' })).json.error).toBe('data_categories_invalid');
  }, 60_000);

  it('moves PROPOSED to APPROVED only with fresh MFA, and a stale session is refused', async () => {
    await pool.query(`UPDATE sessions SET mfa_verified_at = now() - interval '45 minutes' WHERE token_hash = encode(sha256(convert_to($1, 'UTF8')), 'hex')`, [admin.token]);
    expect((await call(admin, 'POST', `/vendors/${id}/transition`, { status: 'APPROVED', reason: 'agreement signed' })).json.error).toBe('mfa_step_up_required');
    await fx.setMfaAge(admin, 1);
    expect((await call(admin, 'POST', `/vendors/${id}/transition`, { status: 'APPROVED', reason: 'agreement signed' })).status).toBe(201);
    const bad = await call(admin, 'POST', `/vendors/${id}/transition`, { status: 'PROPOSED', reason: 'undo' });
    expect(bad.status).toBe(409);
    expect(bad.json.allowed).toEqual(['UNDER_REVIEW', 'WITHDRAWN']);
  }, 120_000);

  it('records a review with the next date, leaving the status unchanged', async () => {
    const r = await call(admin, 'POST', `/vendors/${id}/review`, { review_due_at: '2027-03-01', note: 'Agreement and assurance report checked.' });
    expect(r.status).toBe(201);
    const d = await call(admin, 'GET', `/vendors/${id}`);
    expect(d.json.vendor.status).toBe('APPROVED');
    expect(String(d.json.vendor.review_due_at)).toContain('2027-03-01');
    expect(d.json.status_history.map((h: { new_status: string }) => h.new_status)).toEqual(['PROPOSED', 'APPROVED', 'APPROVED']);
    expect((await call(admin, 'POST', `/vendors/${id}/review`, { review_due_at: '2027-03-01' })).json.error).toBe('note_required');
  }, 60_000);

  it('lists by status, finds overdue reviews and keeps tenants apart', async () => {
    expect((await call(admin, 'GET', '/vendors?status=APPROVED')).json.vendors.some((v: { id: string }) => v.id === id)).toBe(true);
    expect((await call(admin, 'GET', '/vendors?status=WITHDRAWN')).json.vendors.some((v: { id: string }) => v.id === id)).toBe(false);
    await pool.query(`UPDATE vendor_register_entries SET review_due_at = now() - interval '1 day' WHERE id = $1`, [id]);
    expect((await call(admin, 'GET', '/vendors?review_overdue=true')).json.vendors.some((v: { id: string }) => v.id === id)).toBe(true);
    expect((await call(otherAdmin, 'GET', `/vendors/${id}`)).status).toBe(404);
    expect((await call(otherAdmin, 'GET', '/vendors')).json.vendors.some((v: { id: string }) => v.id === id)).toBe(false);
  }, 60_000);
});

describe('data requests, disposition tasks and tombstones', () => {
  let requestId = '';
  let taskId = '';
  const stale = () => pool.query(`UPDATE sessions SET mfa_verified_at = now() - interval '45 minutes' WHERE token_hash = encode(sha256(convert_to($1, 'UTF8')), 'hex')`, [admin.token]);

  it('records a deletion request with a hash of the subject, a due date from configuration and a RECEIVED log row', async () => {
    const r = await call(admin, 'POST', '/data-requests', { request_type_code: 'DELETION', subject_ref: 'Synthetic Person One <person.one@test.invalid>' });
    expect(r.status).toBe(201);
    requestId = r.json.id;
    expect(r.json.status).toBe('RECEIVED');
    expect(new Date(r.json.due_at).getTime()).toBeGreaterThan(Date.now() + 29 * 86_400_000);
    const row = await pool.query(`SELECT subject_ref_hash FROM data_requests WHERE id = $1`, [requestId]);
    expect(row.rows[0].subject_ref_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(r.json)).not.toContain('person.one');
    expect((await call(admin, 'POST', '/data-requests', { request_type_code: 'NOPE', subject_ref: 'x' })).json.error).toBe('unknown_request_type');
    expect((await call(admin, 'POST', '/data-requests', { request_type_code: 'ACCESS' })).json.error).toBe('subject_ref_required');
  }, 60_000);

  it('follows the configured transitions and refuses a jump', async () => {
    const jump = await call(admin, 'POST', `/data-requests/${requestId}/transition`, { status: 'COMPLETED', reason: 'skip ahead' });
    expect(jump.status).toBe(409);
    expect(jump.json.allowed).toEqual(['IN_PROGRESS', 'REFUSED']);
    expect((await call(admin, 'POST', `/data-requests/${requestId}/transition`, { status: 'IN_PROGRESS', reason: 'identity checked' })).status).toBe(201);
    expect((await call(admin, 'POST', `/data-requests/${requestId}/transition`, { status: 'IN_PROGRESS' })).json.error).toBe('reason_required');
  }, 60_000);

  it('will not complete a deletion request until its disposition tasks are completed, and completing needs fresh MFA', async () => {
    await fx.setMfaAge(admin, 1);
    const none = await call(admin, 'POST', `/data-requests/${requestId}/transition`, { status: 'COMPLETED', reason: 'done' });
    expect(none.status).toBe(409);
    expect(none.json.error).toBe('completion_blocked');
    const t = await call(admin, 'POST', '/disposition-tasks', { subject_type_code: 'DATA_REQUEST', subject_id: requestId, disposition_code: 'DELETE' });
    expect(t.status).toBe(201);
    taskId = t.json.id;
    expect((await call(admin, 'POST', `/data-requests/${requestId}/transition`, { status: 'COMPLETED', reason: 'done' })).json.detail).toMatch(/1 disposition task not completed/);
    await stale();
    expect((await call(admin, 'POST', `/disposition-tasks/${taskId}/transition`, { status: 'COMPLETED', reason: 'Deleted the synthetic profile in identity-service by the platform lead.' })).json.error).toBe('mfa_step_up_required');
  }, 120_000);

  it('completing a delete task leaves one immutable tombstone with a hash, then the request can complete', async () => {
    await fx.setMfaAge(admin, 1);
    const done = await call(admin, 'POST', `/disposition-tasks/${taskId}/transition`, { status: 'COMPLETED', reason: 'Deleted the synthetic profile in identity-service by the platform lead.' });
    expect(done.status).toBe(201);
    expect(done.json.tombstone).toBe(true);
    const task = await call(admin, 'GET', `/disposition-tasks/${taskId}`);
    expect(task.json.tombstones).toHaveLength(1);
    expect(task.json.tombstones[0].subject_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(task.json.tombstones)).not.toContain(requestId); // the tombstone holds a hash, never the subject
    expect(task.json.status_history.map((h: { new_status: string }) => h.new_status)).toEqual(['SCHEDULED', 'COMPLETED']);
    expect((await call(admin, 'POST', `/disposition-tasks/${taskId}/transition`, { status: 'SCHEDULED', reason: 'again' })).status).toBe(409);
    expect((await call(admin, 'POST', `/data-requests/${requestId}/transition`, { status: 'COMPLETED', reason: 'all tasks done' })).status).toBe(201);
    const full = await call(admin, 'GET', `/data-requests/${requestId}`);
    expect(full.json.data_request.state).toBe('closed');
    expect(full.json.status_history.map((h: { new_status: string }) => h.new_status)).toEqual(['RECEIVED', 'IN_PROGRESS', 'COMPLETED']);
    expect((await call(admin, 'GET', `/tombstones?disposition_task_id=${taskId}`)).json.tombstones).toHaveLength(1);
  }, 120_000);

  it('retaining a record completes without a tombstone', async () => {
    const t = await call(admin, 'POST', '/disposition-tasks', { subject_type_code: 'EVIDENCE_PACK', subject_id: randomUUID(), disposition_code: 'RETAIN' });
    expect(t.status).toBe(201);
    const done = await call(admin, 'POST', `/disposition-tasks/${t.json.id}/transition`, { status: 'COMPLETED', reason: 'Kept for the period the supervisor set; recorded by the platform lead.' });
    expect(done.json.tombstone).toBe(false);
  }, 60_000);

  it('finds overdue requests and refuses a bad disposition task', async () => {
    const r = await call(admin, 'POST', '/data-requests', { request_type_code: 'ACCESS', subject_ref: 'Synthetic Person Two' });
    await pool.query(`UPDATE data_requests SET due_at = now() - interval '1 day' WHERE id = $1`, [r.json.id]);
    const overdue = await call(admin, 'GET', '/data-requests?overdue=true');
    expect(overdue.json.data_requests.find((d: { id: string }) => d.id === r.json.id)?.state).toBe('overdue');
    expect((await call(admin, 'POST', '/disposition-tasks', { subject_type_code: 'DATA_REQUEST', subject_id: randomUUID(), disposition_code: 'DELETE' })).json.error).toBe('data_request_not_found');
    expect((await call(admin, 'POST', '/disposition-tasks', { subject_type_code: 'NOPE', subject_id: randomUUID(), disposition_code: 'DELETE' })).json.error).toBe('unknown_subject_type');
    expect((await call(admin, 'POST', '/disposition-tasks', { subject_type_code: 'WORKSPACE', subject_id: 'not-a-uuid', disposition_code: 'DELETE' })).json.error).toBe('subject_id_required');
    expect((await call(admin, 'POST', '/disposition-tasks', { subject_type_code: 'WORKSPACE', subject_id: randomUUID(), disposition_code: 'DELETE', due_at: '2020-01-01' })).json.error).toBe('due_at_invalid');
  }, 60_000);

  it('keeps tenants apart and refuses a non-administrator', async () => {
    expect((await call(otherAdmin, 'GET', `/data-requests/${requestId}`)).status).toBe(404);
    expect((await call(otherAdmin, 'POST', `/disposition-tasks/${taskId}/transition`, { status: 'FAILED', reason: 'x' })).status).toBe(404);
    expect((await call(otherAdmin, 'GET', `/tombstones?disposition_task_id=${taskId}`)).json.tombstones).toEqual([]);
    expect((await call(otherAdmin, 'GET', '/data-requests')).json.data_requests.some((d: { id: string }) => d.id === requestId)).toBe(false);
    expect((await call(innovator, 'POST', '/data-requests', { request_type_code: 'ACCESS', subject_ref: 'x' })).status).toBe(403);
  }, 60_000);
});
