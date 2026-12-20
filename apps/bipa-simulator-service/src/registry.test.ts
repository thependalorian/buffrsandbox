import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type Res, type TestUser } from '../../../packages/test-support/src/index';

/** The registry simulation against the real database: lookups, members, every KYB result code, tenant isolation, evidence, faults and refusals. */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const env: Record<string, string> = {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
};
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'bipa-simulator-service' }], env);
const fx = new Fixtures(pool, stack);
const BIPA = 'bipa-simulator-service';
const NOTE = 'Sandbox simulation. Not the BIPA register and not evidence of a registration.';
let orgA: string; let orgB: string; let userA: TestUser; let userB: TestUser; let vendor: TestUser;
const reg = (name: string) => pool.query(`SELECT registration_number FROM bipa_entities WHERE name = $1 AND deleted_at IS NULL`, [name]).then((r) => r.rows[0].registration_number as string);

beforeAll(async () => {
  await stack.start();
  orgA = await fx.org('bipa-a');
  orgB = await fx.org('bipa-b');
  userA = await fx.user('kyb-a', 'INNOVATOR_USER', orgA);
  userB = await fx.user('kyb-b', 'INNOVATOR_USER', orgB);
  vendor = await fx.user('vendor', 'VENDOR', orgA);
  for (const u of [userA, userB, vendor]) await fx.login(u);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const call = (u: TestUser, org: string, method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
  stack.call(BIPA, method, path, { token: u.token, headers: { 'x-org-id': org, ...headers }, body });
const labelled = (r: Res) => { expect(r.json.simulation).toBe(true); expect(r.json.simulation_note).toBe(NOTE); };

describe('company registry simulation', () => {
  it('seeds about sixty invented entities with a status log row on each', async () => {
    const n = await pool.query(`SELECT count(*)::int AS n FROM bipa_entities WHERE deleted_at IS NULL AND registration_number LIKE 'SIM-%'`);
    expect(n.rows[0].n).toBeGreaterThanOrEqual(60);
    const unlogged = await pool.query(`SELECT count(*)::int AS n FROM bipa_entities e WHERE e.registration_number LIKE 'SIM-%' AND NOT EXISTS (SELECT 1 FROM bipa_entity_status_log l WHERE l.bipa_entity_id = e.id)`);
    expect(unlogged.rows[0].n).toBe(0);
    const history = await pool.query(`SELECT count(*)::int AS n FROM bipa_entity_status_log l JOIN bipa_entities e ON e.id = l.bipa_entity_id WHERE e.status = 'IN_LIQUIDATION' AND l.new_status = 'IN_LIQUIDATION' AND l.old_status = 'IN_BUSINESS'`);
    expect(history.rows[0].n).toBeGreaterThan(0);
  });

  it('labels health and every answer as a simulation', async () => {
    const h = await stack.call(BIPA, 'GET', '/health');
    expect(h.status).toBe(200);
    labelled(h);
    labelled(await call(userA, orgA, 'GET', '/entities?name=quokka'));
    labelled(await call(userA, orgA, 'GET', '/entities/SIM-0000-00000'));
  });

  it('looks up by name, by number and by status, and returns the entity with its standing', async () => {
    const byName = await call(userA, orgA, 'GET', '/entities?name=quokka harbo');
    expect(byName.json.entities.map((e: { name: string }) => e.name)).toEqual(expect.arrayContaining(['Quokka Harbour Trading (Pty) Ltd', 'Quokka Harbour Trading CC', 'Quokka Harbor Trading (Pty) Ltd']));
    expect(byName.json).toMatchObject({ total: 3, has_more: false });
    const number = await reg('Quokka Harbour Trading (Pty) Ltd');
    const one = await call(userA, orgA, 'GET', `/entities/${number.toLowerCase()}`);
    expect(one.json.entity).toMatchObject({ registration_number: number, status: 'IN_BUSINESS', in_good_standing: true });
    expect(one.json.entity.id).toBeUndefined();
    const dereg = await call(userA, orgA, 'GET', '/entities?status=DEREGISTERED&type=CLOSE_CORPORATION');
    expect(dereg.json.entities.length).toBeGreaterThan(0);
    expect(dereg.json.entities.every((e: { in_good_standing: boolean }) => !e.in_good_standing)).toBe(true);
    expect((await call(userA, orgA, 'GET', '/entities/SIM-0000-00000')).status).toBe(404);
  });

  it('lists members, including a person flagged as politically exposed', async () => {
    const number = await reg('Nimbus Tortoise Holdings Ltd');
    const m = await call(userA, orgA, 'GET', `/entities/${number}/members`);
    expect(m.json.members.length).toBeGreaterThanOrEqual(3);
    expect(m.json.members.some((x: { is_pep_flag: boolean }) => x.is_pep_flag)).toBe(true);
    expect(m.json.members.find((x: { role_code: string }) => x.role_code === 'SHAREHOLDER').share_percent).toMatch(/^\d+\.\d{4}$/);
    labelled(m);
  });

  it('answers MATCH, NAME_MISMATCH, NOT_FOUND and NOT_IN_GOOD_STANDING and logs each under the caller', async () => {
    const good = await reg('Quokka Harbour Trading (Pty) Ltd');
    const overdue = await reg('Gravel Finch Plumbing CC');
    const liquidated = await reg('Marula Dunes Freight (Pty) Ltd');
    const post = (registration_number: string, claimed_name: string) => call(userA, orgA, 'POST', '/checks', { registration_number, claimed_name });
    const match = await post(good, 'Quokka Harbour Trading');
    expect(match.status).toBe(201);
    expect(match.json).toMatchObject({ result: 'MATCH', reasons: [] });
    labelled(match);
    expect((await post(good, 'Quokka Harbor Trading')).json).toMatchObject({ result: 'NAME_MISMATCH', reasons: ['NAME_DIFFERS'] });
    expect((await post('SIM-0000-00000', 'Nothing Ltd')).json).toMatchObject({ result: 'NOT_FOUND', reasons: ['NO_SUCH_REGISTRATION'], entity: null });
    expect((await post(overdue, 'Gravel Finch Plumbing')).json).toMatchObject({ result: 'NOT_IN_GOOD_STANDING', reasons: ['ANNUAL_RETURN_OVERDUE'] });
    expect((await post(liquidated, 'Marula Dunes Freight')).json.reasons).toEqual(expect.arrayContaining(['STATUS_NOT_IN_BUSINESS']));
    expect((await call(userA, orgA, 'POST', '/checks', { registration_number: good })).status).toBe(400);
    const logged = await pool.query(`SELECT count(*)::int AS n, count(DISTINCT result_code)::int AS kinds FROM bipa_lookup_log WHERE org_id = $1`, [orgA]);
    expect(logged.rows[0]).toEqual({ n: 5, kinds: 4 });
    const row = await pool.query(`SELECT requested_by_user_id FROM bipa_lookup_log WHERE id = $1`, [match.json.id]);
    expect(row.rows[0].requested_by_user_id).toBe(userA.id);
  });

  it('writes evidence before a check and replays an idempotent check without logging a second row', async () => {
    const before = await pool.query(`SELECT count(*)::int AS n FROM audit_events WHERE org_id = $1 AND payload->>'service' = $2`, [orgA, BIPA]);
    const key = `idem-${randomUUID()}`;
    const body = { registration_number: await reg('Lantern Fig Foods (Pty) Ltd'), claimed_name: 'Lantern Fig Foods' };
    const first = await call(userA, orgA, 'POST', '/checks', body, { 'idempotency-key': key });
    const again = await call(userA, orgA, 'POST', '/checks', body, { 'idempotency-key': key });
    expect(again.json.id).toBe(first.json.id);
    expect(again.headers.get('idempotent-replay')).toBe('true');
    const after = await pool.query(`SELECT count(*)::int AS n FROM audit_events WHERE org_id = $1 AND payload->>'service' = $2`, [orgA, BIPA]);
    expect(after.rows[0].n).toBeGreaterThan(before.rows[0].n);
    const rows = await pool.query(`SELECT count(*)::int AS n FROM bipa_lookup_log WHERE id = $1`, [first.json.id]);
    expect(rows.rows[0].n).toBe(1);
  });

  it('keeps a check inside the organisation that made it', async () => {
    const made = await call(userA, orgA, 'POST', '/checks', { registration_number: 'SIM-0000-00000', claimed_name: 'Nothing' });
    const own = await call(userA, orgA, 'GET', `/checks/${made.json.id}`);
    expect(own.json.check).toMatchObject({ result: 'NOT_FOUND', requested_registration_number: 'SIM-0000-00000' });
    labelled(own);
    const other = await call(userB, orgB, 'GET', `/checks/${made.json.id}`);
    expect(other.status).toBe(404);
    labelled(other);
    expect((await call(userA, orgB, 'GET', `/checks/${made.json.id}`)).status).toBe(401);
    expect((await call(userA, orgA, 'GET', '/checks/not-a-uuid')).status).toBe(404);
  });

  it('fires a named fault scenario, writes no log row for it, and refuses an unknown one', async () => {
    const before = await pool.query(`SELECT count(*)::int AS n FROM bipa_lookup_log WHERE org_id = $1`, [orgA]);
    const timeout = await call(userA, orgA, 'POST', '/checks', { registration_number: 'SIM-0000-00000', claimed_name: 'Nothing' }, { 'x-fault-scenario': 'timeout' });
    expect(timeout.status).toBe(504);
    expect(timeout.json).toMatchObject({ error: 'TIMEOUT', scope: 'per_request' });
    labelled(timeout);
    expect((await call(userA, orgA, 'GET', '/entities', undefined, { 'x-fault-scenario': 'RATE_LIMIT' })).status).toBe(429);
    expect((await call(userA, orgA, 'GET', '/entities', undefined, { 'x-fault-scenario': 'NO_SUCH_SCENARIO' })).status).toBe(400);
    const after = await pool.query(`SELECT count(*)::int AS n FROM bipa_lookup_log WHERE org_id = $1`, [orgA]);
    expect(after.rows[0].n).toBe(before.rows[0].n);
  });

  it('refuses a call with no session and a session whose role is not permitted', async () => {
    expect((await stack.call(BIPA, 'GET', '/entities')).status).toBe(401);
    expect((await stack.call(BIPA, 'POST', '/checks', { body: { registration_number: 'x', claimed_name: 'y' } })).status).toBe(401);
    const denied = await call(vendor, orgA, 'GET', '/entities');
    expect(denied.status).toBe(403);
    labelled(denied);
    expect((await call(vendor, orgA, 'POST', '/checks', { registration_number: 'x', claimed_name: 'y' })).status).toBe(403);
  });

  it('accepts a platform service call with the service token', async () => {
    const r = await stack.call(BIPA, 'GET', '/entities?name=lantern', { headers: { 'x-service-token': env.SANDBOX_SERVICE_TOKEN, 'x-org-id': orgA } });
    expect(r.status).toBe(200);
    expect(r.json.entities.length).toBeGreaterThan(0);
  });
});
