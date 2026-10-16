import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/** Money hops called only between services refuse a request without an Idempotency-Key (type_definition domain idempotency_required_route). */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }, { name: 'niss-service' }, { name: 'sadc-rtgs-service' }],
  { MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`, UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}' },
);
const fx = new Fixtures(pool, stack);
let user: TestUser;
const as = (extra: Record<string, string> = {}) => ({ token: user.token, headers: { 'x-org-id': PLATFORM_OPERATOR_ORG_ID, ...extra } });

beforeAll(async () => {
  await stack.start();
  user = await fx.user('idem', 'PLATFORM_ADMIN', PLATFORM_OPERATOR_ORG_ID);
  await fx.login(user);
  await fx.enrolAndVerify(user);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await pool.query(`UPDATE idempotency_records SET deleted_at = now() WHERE org_id = $1 AND idempotency_key LIKE 'req-test-%'`, [PLATFORM_OPERATOR_ORG_ID]);
  await fx.retire();
  await pool.end();
}, 60_000);

describe('required idempotency keys', () => {
  it('refuses a clearing settlement and a regional payment without a key, and accepts the same request with one', async () => {
    const sadc = { debtor_participant_code: 'FNB', creditor_participant_code: 'BW', amount: 1 };
    const noKey = await stack.call('sadc-rtgs-service', 'POST', '/payments', { ...as(), body: sadc });
    expect(noKey.status).toBe(400);
    expect(noKey.json.error).toBe('idempotency_key_required');
    const key = `req-test-${fx.runId}`;
    const withKey = await stack.call('sadc-rtgs-service', 'POST', '/payments', { ...as({ 'idempotency-key': key }), body: sadc });
    expect(withKey.status).not.toBe(400);
    const clearing = await stack.call('niss-service', 'POST', '/settlements/from-clearing', { ...as(), body: { batch_id: 'x' } });
    expect(clearing.status).toBe(400);
    expect(clearing.json.error).toBe('idempotency_key_required');
  });

  it('leaves a route that is not listed open without a key', async () => {
    const r = await stack.call('niss-service', 'POST', '/liquidity/simulate', { ...as(), body: {} });
    expect(r.json?.error).not.toBe('idempotency_key_required');
  });
});
