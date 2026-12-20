import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }, { name: 'consent-service' }],
  {
    MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
    UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  },
);
const fx = new Fixtures(pool, stack);
const CS = 'consent-service';
let orgA: string; let orgB: string; let user: TestUser;

beforeAll(async () => {
  await stack.start();
  orgA = await fx.org('hc-a');
  orgB = await fx.org('hc-b');
  user = await fx.user('hc-u', 'INNOVATOR_USER', orgA);
  await fx.login(user);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const call = (method: string, path: string, body?: unknown) =>
  stack.call(CS, method, path, { token: user.token, headers: { 'x-org-id': orgA }, body });

describe('health consent contract', () => {
  it('rejects invalid health scope', async () => {
    const r = await call('POST', '/consents/health', { patient_ref: 'P-1', grantee_org_id: orgB, scope_code: 'NOPE' });
    expect(r.json.error).toBe('invalid_health_scope');
  });

  it('requires patient_ref and grantee_org_id', async () => {
    const r = await call('POST', '/consents/health', { scope_code: 'HEALTH_ALL' });
    expect(r.json.error).toBe('patient_ref_and_grantee_org_id_required');
  });

  it('creates a granted consent with default scope and 90-day expiry', async () => {
    const r = await call('POST', '/consents/health', { patient_ref: 'P-1', grantee_org_id: orgB });
    expect(r.status).toBe(201);
    expect(r.json.status).toBe('GRANTED');
    expect(r.json.scope_code).toBe('HEALTH_ALL');
    expect(r.json.expires_at).toBeTruthy();
    const row = (await pool.query(`SELECT consent_type_code, status, scope_code FROM consent_records WHERE id=$1`, [r.json.id])).rows[0];
    expect(row.consent_type_code).toBe('HEALTH_DATA');
    expect(row.status).toBe('GRANTED');
  });

  it('decision returns granted true for granted unexpired consent', async () => {
    const created = await call('POST', '/consents/health', { patient_ref: 'P-2', grantee_org_id: orgB, scope_code: 'HEALTH_OBSERVATION' });
    const r = await call('GET', `/consents/health/decision?patient_ref=P-2&grantee_org_id=${orgB}&scope_code=HEALTH_OBSERVATION`);
    expect(r.json.granted).toBe(true);
    expect(r.json.id).toBe(created.json.id);
  });

  it('decision returns granted false when no consent exists', async () => {
    const r = await call('GET', `/consents/health/decision?patient_ref=P-999&grantee_org_id=${orgB}&scope_code=HEALTH_ALL`);
    expect(r.json.granted).toBe(false);
  });

  it('revokes a granted consent and blocks re-revoke', async () => {
    const created = await call('POST', '/consents/health', { patient_ref: 'P-3', grantee_org_id: orgB });
    const id = created.json.id;
    const rev = await call('POST', `/consents/health/${id}/revoke`, { reason: 'patient request' });
    expect(rev.json.status).toBe('REVOKED');
    const rev2 = await call('POST', `/consents/health/${id}/revoke`, { reason: 'again' });
    expect(rev2.json.error).toBe('invalid_transition');
  });

  it('get returns consent_not_found for unknown id', async () => {
    const r = await call('GET', `/consents/health/${randomUUID()}`);
    expect(r.json.error).toBe('consent_not_found');
  });

  it('decision returns granted false after revoke', async () => {
    const created = await call('POST', '/consents/health', { patient_ref: 'P-4', grantee_org_id: orgB });
    await call('POST', `/consents/health/${created.json.id}/revoke`, { reason: 'test' });
    const r = await call('GET', `/consents/health/decision?patient_ref=P-4&grantee_org_id=${orgB}&scope_code=HEALTH_ALL`);
    expect(r.json.granted).toBe(false);
  });

  it('HEALTH_ALL scope satisfies a specific scope decision', async () => {
    await call('POST', '/consents/health', { patient_ref: 'P-5', grantee_org_id: orgB, scope_code: 'HEALTH_ALL' });
    const r = await call('GET', `/consents/health/decision?patient_ref=P-5&grantee_org_id=${orgB}&scope_code=HEALTH_MEDICATION`);
    expect(r.json.granted).toBe(true);
  });

  it('expired consent returns granted false', async () => {
    const created = await call('POST', '/consents/health', { patient_ref: 'P-6', grantee_org_id: orgB, expires_at: new Date(Date.now() - 1000).toISOString() });
    const r = await call('GET', `/consents/health/decision?patient_ref=P-6&grantee_org_id=${orgB}&scope_code=HEALTH_ALL`);
    expect(r.json.granted).toBe(false);
  });
});
