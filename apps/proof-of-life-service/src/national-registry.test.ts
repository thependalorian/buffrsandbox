import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * The population register, statistics agency and proof-of-life simulations together, with no header trust. A programme registers a
 * subject, matches them, receives a death signal, an operator decides, and the payment clearance gate answers at each step.
 */
const ROOT = join(process.cwd(), '../..');
const SERVICE_TOKEN = `test-${randomBytes(16).toString('hex')}`;
const pool = getPool();
const stack = new Stack(
  ROOT,
  [
    { name: 'identity-service' }, { name: 'audit-service' }, { name: 'key-management-service' },
    { name: 'nprs-simulator-service' }, { name: 'nsa-simulator-service' }, { name: 'proof-of-life-service' },
  ],
  {
    MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    KMS_MASTER_KEY: Buffer.alloc(32, 7).toString('base64'),
    KMS_AUDIT_MASTER_KEY: Buffer.alloc(32, 9).toString('base64'),
    SANDBOX_SERVICE_TOKEN: SERVICE_TOKEN,
    UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
    UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
    UPSTREAM_KEYS: 'http://127.0.0.1:{key-management-service}',
    UPSTREAM_NPRS: 'http://127.0.0.1:{nprs-simulator-service}',
    NPRS_ID_PEPPER: 'test-pepper',
  },
);
const fx = new Fixtures(pool, stack);
const NPRS = 'nprs-simulator-service';
const NSA = 'nsa-simulator-service';
const POL = 'proof-of-life-service';
let org: string; let programme: TestUser; let operator: TestUser;
const as = (u: TestUser) => ({ token: u.token, headers: { 'x-org-id': org } });
const nationalId = () => `${Math.floor(1e10 + Math.random() * 9e10)}`;

beforeAll(async () => {
  await stack.start();
  org = await fx.org('registry');
  programme = await fx.user('programme', 'INNOVATOR_USER', org);
  operator = await fx.user('operator', 'PLATFORM_ADMIN', org);
  await fx.login(programme);
  await fx.login(operator);
  await fx.enrolAndVerify(operator);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

async function newSubject() {
  const id = nationalId();
  const party = (await pool.query(`INSERT INTO synthetic_parties (id, org_id, party_type_code, institution_code, external_ref, display_name) VALUES ($1, $2, 'PERSON', 'FNB', $3, 'Registry test') RETURNING id`, [randomUUID(), org, `reg-${randomUUID()}`])).rows[0].id;
  const r = await stack.call(NPRS, 'POST', '/subjects', { ...as(programme), body: { synthetic_party_id: party, national_id: id } });
  expect(r.status, JSON.stringify(r.json)).toBe(201);
  return { id, subjectId: r.json.id as string };
}
const clearance = async (subjectId: string) => (await stack.call(POL, 'GET', `/subjects/${subjectId}/payment-clearance`, as(programme))).json;
const check = (subjectId: string, method: string, extra: object = {}) => stack.call(POL, 'POST', '/checks', { ...as(programme), body: { nprs_identity_record_id: subjectId, method_code: method, template: `tpl-${randomUUID()}`, ...extra } });

describe('population register', () => {
  it('stores only a hash of the identity number and answers match requests', async () => {
    const s = await newSubject();
    const row = (await pool.query(`SELECT national_id_hash, status FROM nprs_identity_records WHERE id = $1`, [s.subjectId])).rows[0];
    expect(row.national_id_hash).toHaveLength(64);
    expect(row.national_id_hash).not.toContain(s.id);
    expect(row.status).toBe('PENDING');
    const m = await stack.call(NPRS, 'POST', '/match', { ...as(programme), body: { national_id: s.id } });
    expect(m.json).toMatchObject({ result: 'MATCHED', subject_ref: s.subjectId, status: 'MATCHED', death_review_status: 'NONE' });
    expect((await stack.call(NPRS, 'POST', '/match', { ...as(programme), body: { national_id: nationalId() } })).json).toMatchObject({ result: 'NOT_FOUND', subject_ref: null });
    const dup = await stack.call(NPRS, 'POST', '/subjects', { ...as(programme), body: { synthetic_party_id: randomUUID(), national_id: s.id } });
    expect(dup.status).toBe(409);
    const log = (await pool.query(`SELECT new_status FROM nprs_identity_record_status_log WHERE nprs_identity_record_id = $1 ORDER BY changed_at`, [s.subjectId])).rows.map((r) => r.new_status);
    expect(log).toEqual(['PENDING', 'MATCHED']);
  });

  it('applies deterministic fault modes from configuration', async () => {
    const s = await newSubject();
    const fault = (code: string) => stack.call(NPRS, 'POST', '/match', { token: programme.token, headers: { 'x-org-id': org, 'x-nprs-fault': code }, body: { national_id: s.id } });
    expect((await fault('UNAVAILABLE')).json.result).toBe('PENDING');
    expect((await fault('STALE_RECORD')).json).toMatchObject({ result: 'STALE', status: 'STALE' });
    expect((await fault('MISMATCH')).json.result).toBe('NOT_FOUND');
    expect((await fault('DECEASED_FLAG')).json.result).toBe('DECEASED_FLAGGED');
    expect((await fault('NOT_A_MODE')).status).toBe(400);
    expect((await stack.call(NPRS, 'POST', '/match', { ...as(programme), body: { national_id: s.id } })).json.result).toBe('MATCHED');
  });

  it('keeps one organisation from seeing another organisation\'s subjects', async () => {
    const s = await newSubject();
    const otherOrg = await fx.org('registry-other');
    const other = await fx.user('other', 'INNOVATOR_USER', otherOrg);
    await fx.login(other);
    expect((await stack.call(NPRS, 'GET', `/subjects/${s.subjectId}`, { token: other.token, headers: { 'x-org-id': otherOrg } })).status).toBe(404);
    expect((await stack.call(NPRS, 'POST', '/match', { token: other.token, headers: { 'x-org-id': otherOrg }, body: { national_id: s.id } })).json.result).toBe('NOT_FOUND');
    expect((await stack.call(NPRS, 'GET', '/subjects', { token: other.token, headers: { 'x-org-id': otherOrg } })).json.subjects).toHaveLength(0);
  });
});

describe('death review', () => {
  it('holds payments on a signal, needs a named operator with notes to decide, and reverses on a dispute', async () => {
    const s = await newSubject();
    await stack.call(NPRS, 'POST', '/match', { ...as(programme), body: { national_id: s.id } });
    expect((await check(s.subjectId, 'MOBILE')).status).toBe(201);
    expect((await clearance(s.subjectId)).cleared).toBe(true);

    const sig = await stack.call(NPRS, 'POST', `/subjects/${s.subjectId}/death-signal`, { ...as(programme), body: { source_code: 'CITIZEN_REPORT', note: 'reported by a relative' } });
    expect(sig.json.death_review_status).toBe('PENDING_REVIEW');
    expect((await stack.call(NPRS, 'POST', `/subjects/${s.subjectId}/death-signal`, { ...as(programme), body: {} })).status).toBe(409);
    expect(await clearance(s.subjectId)).toMatchObject({ cleared: false, reasons: ['DEATH_SIGNAL_PENDING'] });

    const confirm = (u: TestUser, body: object) => stack.call(NPRS, 'POST', `/subjects/${s.subjectId}/death-signal/confirm`, { ...as(u), body });
    expect((await confirm(programme, { notes: 'x' })).status).toBe(403);
    expect((await stack.call(NPRS, 'POST', `/subjects/${s.subjectId}/death-signal/confirm`, { headers: { 'x-service-token': SERVICE_TOKEN, 'x-org-id': org }, body: { notes: 'x' } })).status).toBe(403);
    expect((await confirm(operator, {})).status).toBe(400);
    const done = await confirm(operator, { notes: 'death certificate seen' });
    expect(done.status, JSON.stringify(done.json)).toBe(201);
    expect(done.json).toMatchObject({ death_review_status: 'CONFIRMED', status: 'DECEASED' });
    expect(await clearance(s.subjectId)).toMatchObject({ cleared: false, life_status: 'DECEASED' });
    expect((await check(s.subjectId, 'MOBILE')).status).toBe(403);
    expect((await stack.call(NPRS, 'POST', '/match', { ...as(programme), body: { national_id: s.id } })).json.result).toBe('DECEASED_FLAGGED');

    const dispute = await stack.call(NPRS, 'POST', `/subjects/${s.subjectId}/death-signal/dispute`, { ...as(operator), body: { notes: 'wrongly recorded; person seen alive' } });
    expect(dispute.json).toMatchObject({ death_review_status: 'DISPUTED', status: 'DISPUTED' });
    expect((await stack.call(NPRS, 'POST', `/subjects/${s.subjectId}/death-signal/dispute`, { ...as(operator), body: { notes: 'again' } })).status).toBe(409);
    expect((await stack.call(NPRS, 'POST', '/match', { ...as(programme), body: { national_id: s.id } })).json.result).toBe('MATCHED');
    expect((await clearance(s.subjectId)).reasons).not.toContain('DECEASED');

    const events = (await stack.call(NPRS, 'GET', `/subjects/${s.subjectId}/events`, as(programme))).json.events.map((e: { kind: string }) => e.kind);
    expect(events).toEqual(expect.arrayContaining(['DEATH_SIGNALLED', 'DEATH_CONFIRMED', 'DEATH_DISPUTED', 'MATCH']));
    const decided = (await pool.query(`SELECT decided_by_user_id, note FROM nprs_death_signal_events WHERE nprs_identity_record_id = $1 AND event_type_code IN ('CONFIRMED', 'DISPUTED')`, [s.subjectId])).rows;
    expect(decided).toHaveLength(2);
    expect(decided.every((d) => d.decided_by_user_id === operator.id && d.note)).toBe(true);
    expect((await pool.query(`SELECT count(*)::int AS n FROM audit_events WHERE event_type = 'NPRS_DEATH_DECISION' AND resource_id = $1`, [s.subjectId])).rows[0].n).toBe(2);
  });

  it('refuses a decision when there is nothing to decide', async () => {
    const s = await newSubject();
    expect((await stack.call(NPRS, 'POST', `/subjects/${s.subjectId}/death-signal/confirm`, { ...as(operator), body: { notes: 'n' } })).status).toBe(409);
    expect((await stack.call(NPRS, 'POST', `/subjects/${s.subjectId}/death-signal/dispute`, { ...as(operator), body: { notes: 'n' } })).status).toBe(409);
  });
});

describe('proof of life', () => {
  it('clears payment only after a match and a passed check, and reports every reason otherwise', async () => {
    const s = await newSubject();
    expect(await clearance(s.subjectId)).toMatchObject({ cleared: false, reasons: ['IDENTITY_NOT_MATCHED', 'LIFE_UNKNOWN'] });
    await stack.call(NPRS, 'POST', '/match', { ...as(programme), body: { national_id: s.id } });
    expect((await clearance(s.subjectId)).reasons).toEqual(['LIFE_UNKNOWN']);
    const failed = await check(s.subjectId, 'MOBILE', { simulate_result: 'FAIL' });
    expect(failed.json.status).toBe('FAILED');
    expect((await clearance(s.subjectId)).reasons).toEqual(['LIFE_UNKNOWN']);
    const ok = await check(s.subjectId, 'PHYSICAL');
    expect(ok.json.status).toBe('PASSED');
    const stored = (await pool.query(`SELECT template_hash FROM proof_of_life_checks WHERE id = $1`, [ok.json.id])).rows[0];
    expect(stored.template_hash).toHaveLength(64);
    expect(await clearance(s.subjectId)).toMatchObject({ cleared: true, life_status: 'ALIVE' });
    const life = (await stack.call(POL, 'GET', `/subjects/${s.subjectId}/life-status`, as(programme))).json;
    expect(life).toMatchObject({ life_status: 'ALIVE', verification_tier: 'PHYSICAL', period_days: { MOBILE: 30, PHYSICAL: 90 } });
    expect(life.next_due.PHYSICAL).toBeTruthy();
    expect(life.next_due.MOBILE).toBeNull();
    expect((await pool.query(`SELECT new_status FROM proof_of_life_check_status_log WHERE proof_of_life_check_id = $1 ORDER BY changed_at`, [ok.json.id])).rows.map((r) => r.new_status)).toEqual(['PENDING', 'PASSED']);
  });

  it('turns overdue when a period passes, and expires the check on the maintenance run', async () => {
    const s = await newSubject();
    await stack.call(NPRS, 'POST', '/match', { ...as(programme), body: { national_id: s.id } });
    const c = await check(s.subjectId, 'MOBILE');
    await pool.query(`UPDATE proof_of_life_checks SET created_at = now() - interval '31 days' WHERE id = $1`, [c.json.id]);
    expect(await clearance(s.subjectId)).toMatchObject({ cleared: false, reasons: ['LIFE_OVERDUE'], life_status: 'OVERDUE' });
    const swept = await stack.call(POL, 'POST', '/maintenance/expire-overdue', { headers: { 'x-service-token': SERVICE_TOKEN, 'x-org-id': org } });
    expect(swept.json.expired).toContain(c.json.id);
    expect((await pool.query(`SELECT status FROM proof_of_life_checks WHERE id = $1`, [c.json.id])).rows[0].status).toBe('EXPIRED');
    expect((await stack.call(POL, 'POST', '/maintenance/expire-overdue', as(programme))).status).toBe(403);
  });

  it('rejects bad checks', async () => {
    const s = await newSubject();
    expect((await check(s.subjectId, 'RETINA')).status).toBe(400);
    expect((await stack.call(POL, 'POST', '/checks', { ...as(programme), body: { nprs_identity_record_id: randomUUID(), method_code: 'MOBILE', template: 't' } })).status).toBe(404);
    expect((await stack.call(POL, 'POST', '/checks', { ...as(programme), body: { nprs_identity_record_id: s.subjectId, method_code: 'MOBILE' } })).status).toBe(400);
  });
});

describe('statistics agency', () => {
  it('serves the census geography and validates region and constituency pairs', async () => {
    const regions = (await stack.call(NSA, 'GET', '/geo/units?type=REGION', as(programme))).json.units;
    expect(regions).toHaveLength(14);
    const cons = (await stack.call(NSA, 'GET', '/geo/units?type=CONSTITUENCY', as(programme))).json.units;
    expect(cons).toHaveLength(121);
    expect(cons.reduce((n: number, u: { population: number }) => n + Number(u.population), 0)).toBe(3022401);
    const erongo = (await stack.call(NSA, 'GET', '/geo/units/ER', as(programme))).json;
    expect(erongo).toMatchObject({ name: 'Erongo', population: 240206, unit_type_code: 'REGION' });
    expect(erongo.constituencies.length).toBeGreaterThan(5);
    expect((await stack.call(NSA, 'GET', '/geo/units?type=CONSTITUENCY&parent=ER', as(programme))).json.units.every((u: { parent_code: string }) => u.parent_code === 'ER')).toBe(true);
    const v = (body: object) => stack.call(NSA, 'POST', '/geo/validate', { ...as(programme), body });
    expect((await v({ region_code: 'ER', constituency_code: 'ER-ARANDIS' })).json).toMatchObject({ valid: true });
    expect((await v({ region_code: 'HA', constituency_code: 'ER-ARANDIS' })).json).toMatchObject({ valid: false, reason: 'constituency_not_in_region', constituency_region: 'ER' });
    expect((await v({ region_code: 'ER', constituency_code: 'NOPE' })).json).toMatchObject({ valid: false, reason: 'unknown_constituency' });
    expect((await v({ region_code: 'ZZ', constituency_code: 'ER-ARANDIS' })).json).toMatchObject({ valid: false, reason: 'unknown_region' });
    expect((await stack.call(NSA, 'GET', '/geo/dataset', as(programme))).json).toMatchObject({ version: '2023-phc-v1', legal_basis: expect.any(String) });
  });

  it('signs a population return that verifies and fails when changed', async () => {
    const ret = (await stack.call(NSA, 'GET', '/statistics/returns/population', as(programme))).json;
    expect(ret.body).toMatchObject({ national_population: 3022401, region_count: 14, constituency_count: 121 });
    expect(ret.signature).toMatch(/^kv\d+\./);
    expect((await stack.call(NSA, 'POST', '/statistics/returns/verify', { ...as(programme), body: { body: ret.body, signature: ret.signature } })).json.valid).toBe(true);
    const altered = { ...ret.body, national_population: 3022402 };
    expect((await stack.call(NSA, 'POST', '/statistics/returns/verify', { ...as(programme), body: { body: altered, signature: ret.signature } })).json.valid).toBe(false);
  });

  it('refuses callers with no session', async () => {
    expect((await stack.call(NSA, 'GET', '/geo/units')).status).toBe(401);
    expect((await stack.call(NPRS, 'POST', '/match', { body: { national_id: '1' } })).status).toBe(401);
    expect((await stack.call(POL, 'GET', `/subjects/${randomUUID()}/payment-clearance`)).status).toBe(401);
  });
});
