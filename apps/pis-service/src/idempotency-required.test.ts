import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/** The routes the console calls to move money refuse a request that carries no Idempotency-Key (G-039). */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'ips-service' }, { name: 'niss-service' }, { name: 'namclear-service' }, { name: 'card-service' }, { name: 'pis-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
});
const fx = new Fixtures(pool, stack);
let user: TestUser; let org: string;

beforeAll(async () => {
  await stack.start();
  org = await fx.org('idem');
  user = await fx.user('payer', 'INNOVATOR_USER', org);
  await fx.login(user);
}, 300_000);
afterAll(async () => { stack.stop(); await fx.retire(); await pool.end(); }, 60_000);

const ROUTES: Array<[string, string]> = [
  ['ips-service', '/payments'], ['niss-service', '/settlements/rtgs'], ['namclear-service', '/instructions'], ['card-service', '/authorizations'], ['pis-service', '/payments'],
];

describe('console money routes require an idempotency key', () => {
  it('has a required-route row for each', async () => {
    const rows = (await pool.query(`SELECT code FROM type_definition WHERE domain = 'idempotency_required_route' AND active = true`)).rows.map((r) => r.code);
    for (const [s, r] of ROUTES) expect(rows).toContain(`${s}:${r}`);
  });

  it.each(ROUTES)('%s POST %s without a key is refused with idempotency_key_required', async (service, route) => {
    const r = await stack.call(service, 'POST', route, { token: user.token, headers: { 'x-org-id': org }, body: {} });
    expect(r.status).toBe(400);
    expect(JSON.stringify(r.json)).toContain('idempotency_key_required');
  });
});
