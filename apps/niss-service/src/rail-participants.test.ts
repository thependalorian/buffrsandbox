import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * M3-3 (DEC-19, D-09): the four rail participant tables are one table, rail_participants, with a rail_code.
 * The rails stay separate services: each reads only its own rail_code.
 */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }, { name: 'namclear-service' }, { name: 'niss-service' }],
  { MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`, UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}' },
);
const fx = new Fixtures(pool, stack);
let user: TestUser; let other: TestUser;
const extra: string[] = [];

beforeAll(async () => {
  await stack.start();
  user = await fx.user('rail', 'PLATFORM_ADMIN', PLATFORM_OPERATOR_ORG_ID);
  other = await fx.user('rail-other', 'INNOVATOR_USER', await fx.org('rail-other'));
  await fx.login(user);
  await fx.enrolAndVerify(user);
  await fx.login(other);
}, 300_000);

afterAll(async () => {
  stack.stop();
  if (extra.length) await pool.query(`DELETE FROM rail_participants WHERE id = ANY($1::varchar[])`, [extra]);
  await fx.retire();
  await pool.end();
}, 60_000);

const asPlatform = () => ({ token: user.token, headers: { 'x-org-id': PLATFORM_OPERATOR_ORG_ID } });
const codes = (json: { participants: Array<{ participant_code: string }> }) => json.participants.map((p) => p.participant_code);

describe('rail participants', () => {
  it('every row of the four old tables is in rail_participants with the same id, rail and attributes', async () => {
    const pairs: Array<[string, string]> = [['namclear_participants', 'NAMCLEAR'], ['niss_participants', 'NISS'], ['ips_participants', 'IPS'], ['sadc_rtgs_participants', 'SADC_RTGS']];
    for (const [table, rail] of pairs) {
      const missing = await pool.query(
        `SELECT count(*)::int AS n FROM ${table} o WHERE NOT EXISTS (SELECT 1 FROM rail_participants r WHERE r.id = o.id AND r.rail_code = $1 AND r.org_id = o.org_id AND r.participant_code = o.participant_code AND r.display_name = o.display_name AND r.active = o.active)`, [rail]);
      expect(missing.rows[0].n, table).toBe(0);
      const a = (await pool.query(`SELECT count(*)::int AS n FROM ${table}`)).rows[0].n;
      const b = (await pool.query(`SELECT count(*)::int AS n FROM ${table}_compat`)).rows[0].n;
      expect(b, `${table}_compat`).toBeGreaterThanOrEqual(a);
    }
  });

  it('Namclear and NISS return the same participants the old tables hold', async () => {
    const oldN = (await pool.query(`SELECT participant_code FROM namclear_participants WHERE org_id = $1 AND deleted_at IS NULL ORDER BY participant_code`, [PLATFORM_OPERATOR_ORG_ID])).rows.map((r) => r.participant_code);
    const oldS = (await pool.query(`SELECT participant_code FROM niss_participants WHERE org_id = $1 AND deleted_at IS NULL ORDER BY participant_code`, [PLATFORM_OPERATOR_ORG_ID])).rows.map((r) => r.participant_code);
    expect(oldN.length).toBeGreaterThan(0);
    expect(oldS.length).toBeGreaterThan(0);
    const nc = await stack.call('namclear-service', 'GET', '/participants', asPlatform());
    expect(nc.json, JSON.stringify(nc)).toHaveProperty('participants');
    expect(codes(nc.json)).toEqual(oldN);
    const niss = (await stack.call('niss-service', 'GET', '/participants', asPlatform())).json;
    expect(codes(niss)).toEqual(oldS);
    expect(niss.participants[0]).toHaveProperty('role_code');
  });

  it('a participant of one rail does not appear on another rail', async () => {
    const id = randomUUID();
    extra.push(id);
    await pool.query(`INSERT INTO rail_participants (id, org_id, rail_code, participant_code, display_name) VALUES ($1, $2, 'IPS', $3, 'leak probe')`, [id, PLATFORM_OPERATOR_ORG_ID, `PROBE${fx.runId}`]);
    expect(codes((await stack.call('namclear-service', 'GET', '/participants', asPlatform())).json)).not.toContain(`PROBE${fx.runId}`);
    expect(codes((await stack.call('niss-service', 'GET', '/participants', asPlatform())).json)).not.toContain(`PROBE${fx.runId}`);
  });

  it('another organisation sees none of them, and no session is refused', async () => {
    const otherOrg = (await pool.query(`SELECT org_id FROM organization_members WHERE user_id = $1`, [other.id])).rows[0].org_id;
    expect((await stack.call('namclear-service', 'GET', '/participants', { token: other.token, headers: { 'x-org-id': otherOrg } })).json.participants).toEqual([]);
    expect((await stack.call('niss-service', 'GET', '/participants', {})).status).toBe(401);
  });
});
