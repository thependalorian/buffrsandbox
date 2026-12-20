import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type Res, type TestUser } from '../../../packages/test-support/src/index';

const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const env: Record<string, string> = {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
};
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'health-provider-service' }], env);
const fx = new Fixtures(pool, stack);
const SVC = 'health-provider-service';
const NOTE = 'Sandbox simulation. Not a real provider directory and not evidence of a registration.';
let orgA: string; let orgB: string; let userA: TestUser; let vendor: TestUser;
beforeAll(async () => {
  await stack.start();
  orgA = await fx.org('hps-a');
  orgB = await fx.org('hps-b');
  userA = await fx.user('hps-a', 'INNOVATOR_USER', orgA);
  vendor = await fx.user('vendor', 'VENDOR', orgA);
  await fx.login(userA);
  await fx.login(vendor);
}, 300_000);
afterAll(async () => { stack.stop(); await fx.retire(); await pool.end(); }, 60_000);
const call = (u: TestUser, org: string, method: string, path: string) =>
  stack.call(SVC, method, path, { token: u.token, headers: { 'x-org-id': org } });
const labelled = (r: Res) => { expect(r.json.simulation).toBe(true); expect(r.json.simulation_note).toBe(NOTE); };

describe('health provider directory simulation', () => {
  it('seeds three invented providers, facilities and practitioners', async () => {
    const p = await pool.query(`SELECT count(*)::int AS n FROM health_providers WHERE deleted_at IS NULL AND provider_ref IN ('HP-1001','HP-1002','HP-1003')`);
    const f = await pool.query(`SELECT count(*)::int AS n FROM health_facilities WHERE deleted_at IS NULL AND facility_ref IN ('HF-1001','HF-1002','HF-1003')`);
    const pr = await pool.query(`SELECT count(*)::int AS n FROM health_practitioners WHERE deleted_at IS NULL AND practitioner_ref IN ('HPRA-1001','HPRA-1002','HPRA-1003')`);
    expect(p.rows[0].n).toBe(3);
    expect(f.rows[0].n).toBe(3);
    expect(pr.rows[0].n).toBe(3);
  });
  it('labels health and every answer as a simulation', async () => {
    const h = await stack.call(SVC, 'GET', '/health');
    expect(h.status).toBe(200);
    labelled(h);
    labelled(await call(userA, orgA, 'GET', '/providers'));
  });
  it('lists and fetches providers', async () => {
    const list = await call(userA, orgA, 'GET', '/providers?name=clinic');
    expect(list.status).toBe(200);
    labelled(list);
    expect(list.json.providers.length).toBeGreaterThanOrEqual(1);
    const one = await call(userA, orgA, 'GET', '/providers/HP-1001');
    expect(one.status).toBe(200);
    expect(one.json.provider.provider_ref).toBe('HP-1001');
    labelled(one);
  });
  it('returns 404 for an unknown provider', async () => {
    expect((await call(userA, orgA, 'GET', '/providers/NOPE')).status).toBe(404);
  });
  it('lists facilities and practitioners', async () => {
    const f = await call(userA, orgA, 'GET', '/facilities');
    expect(f.status).toBe(200);
    labelled(f);
    expect(f.json.facilities.length).toBeGreaterThanOrEqual(3);
    const pr = await call(userA, orgA, 'GET', '/practitioners?profession=NURSE');
    expect(pr.status).toBe(200);
    expect(pr.json.practitioners.every((p: any) => p.profession_code === 'NURSE')).toBe(true);
  });
  it('refuses a call with no session and a session whose role is not permitted', async () => {
    expect((await stack.call(SVC, 'GET', '/providers')).status).toBe(401);
    const denied = await call(vendor, orgA, 'GET', '/providers');
    expect(denied.status).toBe(403);
    labelled(denied);
  });
  it('accepts a platform service call with the service token', async () => {
    const r = await stack.call(SVC, 'GET', '/providers', { headers: { 'x-service-token': env.SANDBOX_SERVICE_TOKEN, 'x-org-id': orgA } });
    expect(r.status).toBe(200);
    expect(r.json.providers.length).toBeGreaterThanOrEqual(1);
  });
});