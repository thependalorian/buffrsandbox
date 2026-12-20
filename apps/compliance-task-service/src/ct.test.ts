import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'compliance-task-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
});
const fx = new Fixtures(pool, stack);
const CT = 'compliance-task-service';
let user: TestUser; let org: string;

beforeAll(async () => {
  await stack.start();
  org = await fx.org('ct');
  user = await fx.user('u', 'INNOVATOR_USER', org);
  await fx.login(user);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const call = (method: string, path: string, body?: unknown) =>
  stack.call(CT, method, path, { token: user.token, headers: { 'x-org-id': org }, body });

describe('compliance task service', () => {
  it('health', async () => {
    const r = await call('GET', '/health');
    expect(r.status).toBe(200);
    expect(r.json.service).toBe(CT);
  });

  it('creates and lists a task', async () => {
    const r = await call('POST', '/tasks', { title: 'Review report', taskTypeCode: 'REVIEW' });
    expect([200, 201]).toContain(r.status);
    expect(r.json.status).toBe('OPEN');
    const list = await call('GET', '/tasks');
    expect(list.status).toBe(200);
    expect(Array.isArray(list.json.tasks)).toBe(true);
  });

  it('rejects an unknown task type', async () => {
    const r = await call('POST', '/tasks', { title: 'X', taskTypeCode: 'FOO' });
    expect(r.json.error).toBe('invalid_task_type_code');
  });

  it('creates and lists a template', async () => {
    const r = await call('POST', '/templates', { templateCode: 'RPT1', name: 'Report template' });
    expect([200, 201]).toContain(r.status);
    expect(r.json.status).toBe('DRAFT');
    const list = await call('GET', '/templates');
    expect(list.status).toBe(200);
    expect(Array.isArray(list.json.templates)).toBe(true);
  });
});
