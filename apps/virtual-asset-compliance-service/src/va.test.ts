import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'virtual-asset-compliance-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
});
const fx = new Fixtures(pool, stack);
const VA = 'virtual-asset-compliance-service';
let user: TestUser; let org: string;

beforeAll(async () => {
  await stack.start();
  org = await fx.org('va');
  user = await fx.user('u', 'INNOVATOR_USER', org);
  await fx.login(user);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const call = (method: string, path: string, body?: unknown) =>
  stack.call(VA, method, path, { token: user.token, headers: { 'x-org-id': org }, body });

describe('virtual asset compliance', () => {
  it('health', async () => {
    const r = await call('GET', '/health');
    expect(r.status).toBe(200);
    expect(r.json.service).toBe(VA);
  });

  it('submits an event', async () => {
    const r = await call('POST', '/virtual-assets/EXCHANGE/events', { eventType: 'TRADE_EXECUTED', data: { amount: 1 } });
    expect([200, 201]).toContain(r.status);
    expect(r.json.status).toBe('ACCEPTED');
  });

  it('rejects an unknown entity type', async () => {
    const r = await call('POST', '/virtual-assets/FOO/events', { eventType: 'X' });
    expect(r.status).not.toBe(201);
    expect(r.json.error).toBe('invalid_entity_type');
  });
});
