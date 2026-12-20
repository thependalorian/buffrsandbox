import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'licensing-service' }],
  { MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`, UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}' });
const fx = new Fixtures(pool, stack);
const LS = 'licensing-service';
let operator: TestUser;
const as = () => ({ token: operator.token, headers: { 'x-org-id': PLATFORM_OPERATOR_ORG_ID } });
const made: string[] = [];

beforeAll(async () => { await stack.start(); operator = await fx.user('licensing-op', 'INNOVATOR_USER', PLATFORM_OPERATOR_ORG_ID); await fx.login(operator); }, 300_000);
afterAll(async () => {
  stack.stop();
  await pool.query(`DELETE FROM licence_status_log WHERE licence_id = ANY($1::uuid[])`, [made]);
  await pool.query(`DELETE FROM licences WHERE id = ANY($1::uuid[])`, [made]);
  await fx.retire(); await pool.end();
}, 60_000);

describe('Licensing simulation (G-120)', () => {
  it('labels health as simulation', async () => {
    const r = await stack.call(LS, 'GET', '/health'); expect(r.status).toBe(200); expect(r.json.simulation).toBe(true);
  });
  it('creates a licence', async () => {
    const r = await stack.call(LS, 'POST', '/licences', { ...as(), body: { licence_ref: `LIC-${Date.now()}`, operator_name: 'Synthetic courier', licence_type: 'POSTAL_COURIER' } });
    expect(r.status).toBe(201); expect(r.json.status).toBe('ACTIVE'); made.push(r.json.id);
  });
  it('transitions a licence to suspended', async () => {
    const id = made[0];
    const t = await stack.call(LS, 'POST', `/licences/${id}/transition`, { ...as(), body: { status: 'SUSPENDED', reason: 'test' } });
    expect(t.status).toBe(201); expect(t.json.new_status).toBe('SUSPENDED');
    const r = await stack.call(LS, 'POST', `/licences/${id}/transition`, { ...as(), body: { status: 'REVOKED', reason: 'revoked' } });
    expect(r.status).toBe(201); expect(r.json.new_status).toBe('REVOKED');
    const bad = await stack.call(LS, 'POST', `/licences/${id}/transition`, { ...as(), body: { status: 'ACTIVE', reason: 'reopen' } });
    expect(bad.status).toBe(409); expect(bad.json.error).toBe('invalid_transition');
  });
  it('refuses without a session', async () => {
    const r = await stack.call(LS, 'GET', '/licences'); expect([401, 403]).toContain(r.status);
  });
});
