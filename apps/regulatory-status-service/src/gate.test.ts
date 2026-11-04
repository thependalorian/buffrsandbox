import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * The provider status gate fails closed. An unknown provider is NOT_REGISTERED, the simulate header can only downgrade, and only a
 * supervisor or the platform operator can set a provider AUTHORISED.
 */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'regulatory-status-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
});
const fx = new Fixtures(pool, stack);
const STATUS = 'regulatory-status-service';
let innovator: TestUser; let supervisor: TestUser;
let innovatorOrg: string; let supervisorOrg: string;

beforeAll(async () => {
  await stack.start();
  innovatorOrg = await fx.org('provider');
  supervisorOrg = await fx.org('supervisor');
  await pool.query(`UPDATE organizations SET org_type = 'REGULATOR' WHERE org_id = $1`, [supervisorOrg]);
  innovator = await fx.user('provider', 'INNOVATOR_USER', innovatorOrg);
  supervisor = await fx.user('supervisor', 'REGULATOR', supervisorOrg);
  for (const u of [innovator, supervisor]) await fx.login(u);
  await fx.enrolAndVerify(supervisor);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const as = (u: TestUser, org: string, extra: Record<string, string> = {}) => ({ token: u.token, headers: { 'x-org-id': org, ...extra } });

describe('provider status gate', () => {
  const ref = randomUUID();

  it('an unknown provider is NOT_REGISTERED, not AUTHORISED', async () => {
    const r = await stack.call(STATUS, 'GET', `/checks/${ref}`, as(innovator, innovatorOrg));
    expect(r.status).toBe(200);
    expect(r.json.status).toBe('NOT_REGISTERED');
  });

  it('the simulate header cannot grant AUTHORISED', async () => {
    const r = await stack.call(STATUS, 'GET', `/checks/${ref}`, as(innovator, innovatorOrg, { 'x-simulate-regulatory-status': 'AUTHORISED' }));
    expect(r.json.status).toBe('NOT_REGISTERED');
    expect(r.json.override_ignored).toBeTruthy();
  });

  it('the simulate header can downgrade so a firm tests a refusal', async () => {
    const r = await stack.call(STATUS, 'GET', `/checks/${ref}`, as(innovator, innovatorOrg, { 'x-simulate-regulatory-status': 'REVOKED' }));
    expect(r.json.status).toBe('REVOKED');
  });

  it('an unknown status is refused', async () => {
    const r = await stack.call(STATUS, 'POST', '/fixtures', { ...as(innovator, innovatorOrg), body: { tpp_ref: ref, status: 'WHATEVER' } });
    expect(r.json.error).toBe('invalid_status');
  });

  it('a provider cannot authorise itself', async () => {
    const r = await stack.call(STATUS, 'POST', '/fixtures', { ...as(innovator, innovatorOrg), body: { tpp_ref: ref, status: 'AUTHORISED' } });
    expect(r.status).toBe(403);
    expect((await stack.call(STATUS, 'GET', `/checks/${ref}`, as(innovator, innovatorOrg))).json.status).toBe('NOT_REGISTERED');
  });

  it('a supervisor authorises the provider, and the check then passes', async () => {
    const set = await stack.call(STATUS, 'POST', '/fixtures', { ...as(supervisor, supervisorOrg), body: { tpp_ref: ref, status: 'AUTHORISED' } });
    expect(set.status).toBe(201);
    const check = await stack.call(STATUS, 'GET', `/checks/${ref}`, as(supervisor, supervisorOrg));
    expect(check.json.status).toBe('AUTHORISED');
  });
});
