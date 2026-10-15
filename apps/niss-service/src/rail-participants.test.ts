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
  if (extra.length) await pool.query(`DELETE FROM rail_participants WHERE id = ANY($1::uuid[])`, [extra]);
  await fx.retire();
  await pool.end();
}, 60_000);

const asPlatform = () => ({ token: user.token, headers: { 'x-org-id': PLATFORM_OPERATOR_ORG_ID } });
const codes = (json: { participants: Array<{ participant_code: string }> }) => json.participants.map((p) => p.participant_code);

describe('rail participants', () => {
  it('the four old per-rail tables are gone and every rail has participants in rail_participants', async () => {
    const gone = await pool.query(`SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('namclear_participants', 'niss_participants', 'ips_participants', 'sadc_rtgs_participants')`);
    expect(gone.rows[0].n).toBe(0);
    for (const rail of ['NAMCLEAR', 'NISS', 'IPS', 'SADC_RTGS']) {
      const n = (await pool.query(`SELECT count(*)::int AS n FROM rail_participants WHERE rail_code = $1 AND org_id = $2 AND deleted_at IS NULL`, [rail, PLATFORM_OPERATOR_ORG_ID])).rows[0].n;
      expect(n, rail).toBeGreaterThan(0);
    }
  });

  it('Namclear and NISS return the participants their own rail holds', async () => {
    const own = async (rail: string) => (await pool.query(`SELECT participant_code FROM rail_participants WHERE rail_code = $1 AND org_id = $2 AND deleted_at IS NULL ORDER BY participant_code`, [rail, PLATFORM_OPERATOR_ORG_ID])).rows.map((r) => r.participant_code);
    const oldN = await own('NAMCLEAR');
    const oldS = await own('NISS');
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
