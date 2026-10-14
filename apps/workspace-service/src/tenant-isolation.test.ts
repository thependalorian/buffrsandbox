import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/** G-035: a workspace is readable and changeable only inside its own organisation. */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }, { name: 'workspace-service' }],
  { MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`, UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}' },
);
const fx = new Fixtures(pool, stack);
const WS = 'workspace-service';
let alice: TestUser; let bob: TestUser; let aliceOrg: string; let bobOrg: string;
const workspaceId = randomUUID();

beforeAll(async () => {
  await stack.start();
  aliceOrg = await fx.org('alice');
  bobOrg = await fx.org('bob');
  alice = await fx.user('alice', 'INNOVATOR_USER', aliceOrg);
  bob = await fx.user('bob', 'INNOVATOR_USER', bobOrg);
  await fx.login(alice);
  await fx.login(bob);
  await pool.query(`INSERT INTO workspaces (id, org_id, status, endpoint_url) VALUES ($1, $2, 'READY', 'http://workspace.invalid')`, [workspaceId, aliceOrg]);
}, 300_000);

afterAll(async () => {
  await pool.query(`UPDATE workspaces SET deleted_at = now() WHERE id = $1`, [workspaceId]);
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const as = (u: TestUser, org: string) => ({ token: u.token, headers: { 'x-org-id': org } });

describe('workspace tenant isolation', () => {
  it('the owner reads the workspace', async () => {
    const r = await stack.call(WS, 'GET', `/${workspaceId}`, as(alice, aliceOrg));
    expect(r.json.id).toBe(workspaceId);
  });

  it('another organisation gets not-found, not the record', async () => {
    const r = await stack.call(WS, 'GET', `/${workspaceId}`, as(bob, bobOrg));
    expect(r.json).toEqual({ error: 'workspace_not_found' });
  });

  it('another organisation cannot change the workspace status', async () => {
    const r = await stack.call(WS, 'POST', `/${workspaceId}/transition`, { ...as(bob, bobOrg), body: { status: 'SUSPENDED', reason: 'attack' } });
    expect(JSON.stringify(r.json)).toContain('not_found');
    expect((await pool.query(`SELECT status FROM workspaces WHERE id = $1`, [workspaceId])).rows[0].status).toBe('READY');
  });
});
