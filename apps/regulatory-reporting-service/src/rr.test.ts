import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'regulatory-reporting-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
});
const fx = new Fixtures(pool, stack);
const RR = 'regulatory-reporting-service';
let user: TestUser; let org: string;

beforeAll(async () => {
  await stack.start();
  org = await fx.org('rr');
  user = await fx.user('u', 'INNOVATOR_USER', org);
  await fx.login(user);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const call = (method: string, path: string, body?: unknown) =>
  stack.call(RR, method, path, { token: user.token, headers: { 'x-org-id': org }, body });

describe('regulatory reporting', () => {
  it('health', async () => {
    const r = await call('GET', '/health');
    expect(r.status).toBe(200);
    expect(r.json.service).toBe(RR);
  });

  it('lists report types', async () => {
    const r = await call('GET', '/report-types');
    expect(r.status).toBe(200);
    expect(r.json.report_types).toContain('PAYMENT');
    expect(r.json.report_types).toContain('VIRTUAL_ASSET');
  });

  it('submits a report', async () => {
    const r = await call('POST', '/reports/PAYMENT', { reportRef: 'R1', payload: { amount: 10 } });
    expect([200, 201]).toContain(r.status);
    expect(r.json.status).toBe('SUBMITTED');
    expect(r.json.report_type).toBe('PAYMENT');
  });

  it('rejects an unknown report type', async () => {
    const r = await call('POST', '/reports/FOO', { payload: {} });
    expect(r.status).not.toBe(201);
    expect(r.json.error).toBe('invalid_report_type');
  });

  it('submits a batch', async () => {
    const r = await call('POST', '/reports/REMITTANCE/batch', { reports: [{ payload: { a: 1 } }, { payload: { a: 2 } }] });
    expect([200, 201]).toContain(r.status);
    expect(r.json.count).toBe(2);
  });

  it('lists and gets a report', async () => {
    const submitted = await call('POST', '/reports/MICROLENDING', { payload: { n: 1 } });
    const id = submitted.json.id;
    const list = await call('GET', '/reports?reportType=MICROLENDING');
    expect(list.status).toBe(200);
    expect(Array.isArray(list.json.reports)).toBe(true);
    const get = await call('GET', `/reports/${id}`);
    expect(get.status).toBe(200);
    expect(get.json.id).toBe(id);
  });

  it('rejects an invalid status transition', async () => {
    const submitted = await call('POST', '/reports/CROWDFUNDING', { payload: {} });
    const id = submitted.json.id;
    const r = await call('POST', `/reports/${id}/status`, { status: 'ACCEPTED' });
    // non-authority user cannot move status
    expect(r.json.error).toBeDefined();
  });
});
