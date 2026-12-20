import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, NIL, Stack } from '../../../packages/test-support/src/index';

/** AIS authenticates with an OAuth access token (openRoutes); a missing bearer is refused in-handler. */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'ais-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_OIDC: 'http://127.0.0.1:1',
  UPSTREAM_BANK: 'http://127.0.0.1:1',
});
const fx = new Fixtures(pool, stack);

beforeAll(async () => {
  await stack.start();
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

describe('ais-service basics', () => {
  it('the health route is open and names the service', async () => {
    const r = await stack.call('ais-service', 'GET', '/health');
    expect(r.status).toBe(200);
    expect(r.json.service).toBe('ais-service');
  });

  it('a request with no access token is refused', async () => {
    const r = await stack.call('ais-service', 'GET', '/accounts');
    expect(r.json.error).toMatch(/unauthorized|insufficient_scope/);
  });

  it('a forged organisation header without an access token is refused', async () => {
    const r = await stack.call('ais-service', 'GET', '/accounts', {
      headers: { 'x-org-id': NIL, 'x-user-role': 'PLATFORM_ADMIN', 'x-user-id': NIL },
    });
    expect(r.json.error).toMatch(/unauthorized|insufficient_scope/);
  });
});
