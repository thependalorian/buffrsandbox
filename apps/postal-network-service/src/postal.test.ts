import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }, { name: 'postal-network-service' }],
  { MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`, UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}' },
);
const fx = new Fixtures(pool, stack);
const PN = 'postal-network-service';
let operator: TestUser;
const as = () => ({ token: operator.token, headers: { 'x-org-id': PLATFORM_OPERATOR_ORG_ID } });
const made: string[] = [];

beforeAll(async () => {
  await stack.start();
  operator = await fx.user('postal-operator', 'INNOVATOR_USER', PLATFORM_OPERATOR_ORG_ID);
  await fx.login(operator);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await pool.query(`UPDATE postal_operators SET deleted_at = now() WHERE id = ANY($1::uuid[])`, [made]);
  await fx.retire();
  await pool.end();
}, 60_000);

describe('Postal network simulation (G-112)', () => {
  it('labels the health endpoint as a simulation', async () => {
    const r = await stack.call(PN, 'GET', '/health');
    expect(r.status).toBe(200);
    expect(r.json.simulation).toBe(true);
  });

  it('creates and lists an operator', async () => {
    const ref = `OP-${Date.now()}`;
    const r = await stack.call(PN, 'POST', '/postal-operators', { ...as(), body: { operator_ref: ref, name: 'Synthetic postal operator', operator_type_code: 'DESIGNATED_POSTAL_OPERATOR', region_code: 'KH' } });
    expect(r.status).toBe(201);
    expect(r.json.status).toBe('ACTIVE');
    made.push(r.json.id);
    const list = await stack.call(PN, 'GET', '/postal-operators', as());
    expect(list.status).toBe(200);
    expect(Array.isArray(list.json.operators)).toBe(true);
  });

  it('creates a service point and a hub', async () => {
    const opRef = `OP2-${Date.now()}`;
    const op = await stack.call(PN, 'POST', '/postal-operators', { ...as(), body: { operator_ref: opRef, name: 'Op2', operator_type_code: 'PRIVATE_COURIER' } });
    made.push(op.json.id);
    const sp = await stack.call(PN, 'POST', '/postal-service-points', { ...as(), body: { point_ref: `SP-${Date.now()}`, name: 'Windhoek GPO', point_type_code: 'POST_OFFICE', operator_id: op.json.id, region_code: 'KH' } });
    expect(sp.status).toBe(201);
    expect(sp.json.status).toBe('ACTIVE');
    const hub = await stack.call(PN, 'POST', '/postal-hubs', { ...as(), body: { hub_ref: `HUB-${Date.now()}`, name: 'Windhoek sorting centre', hub_type_code: 'SORTING_CENTRE', operator_id: op.json.id, region_code: 'KH' } });
    expect(hub.status).toBe(201);
    expect(hub.json.status).toBe('ACTIVE');
  });

  it('refuses without a session', async () => {
    const r = await stack.call(PN, 'GET', '/postal-operators');
    expect([401, 403]).toContain(r.status);
  });
});
