import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { verifyAppClaims } from '@buffrsandbox/auth';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * Workspace apps end to end without Docker (compute off): the workspace key issued and revoked by identity-service,
 * the routes the ingress reads, and the rules for opening an app session.
 */
const ROOT = join(process.cwd(), '../..');
const TOKEN = `t-${randomBytes(8).toString('hex')}`;
const KEY = randomBytes(32).toString('hex');
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'workspace-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: TOKEN,
  WORKSPACE_SECRET_KEY: KEY,
  WORKSPACE_COMPUTE_ENABLED: '0',
  WORKSPACE_IDLE_SWEEP_SECONDS: '0',
  WORKSPACE_APP_BASE_URL: 'http://ws.localhost:3062',
  UPSTREAM_WORKSPACES: 'http://127.0.0.1:{workspace-service}',
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
});
const fx = new Fixtures(pool, stack);
const WS = 'workspace-service';
const ID = 'identity-service';
const svc = (org: string) => ({ headers: { 'x-service-token': TOKEN, 'x-org-id': org } });
let org: string;
let other: string;
let user: TestUser;
let workspaceId: string;

beforeAll(async () => {
  await stack.start();
  org = await fx.org('wsapps');
  other = await fx.org('wsapps-other');
  user = await fx.user('wsapps', 'INNOVATOR_USER', org, 'OWNER');
  await fx.login(user);
  const r = await stack.call(WS, 'POST', '/', { token: user.token, headers: { 'x-org-id': org }, body: { dataset_bundle: 'customers-10k' } });
  workspaceId = r.json.id;
}, 300_000);

afterAll(async () => {
  stack.stop();
  await pool.query(`UPDATE workspaces SET deleted_at = now() WHERE org_id = ANY($1::uuid[]) AND deleted_at IS NULL`, [fx.orgs]);
  await pool.query(`UPDATE api_keys SET deleted_at = now() WHERE org_id = ANY($1::uuid[]) AND deleted_at IS NULL`, [fx.orgs]);
  await fx.retire();
  await pool.end();
}, 60_000);

describe('workspace API key', () => {
  it('is issued only to a service, only for a workspace of that org, and scoped to the workspace', async () => {
    expect((await stack.call(ID, 'POST', '/internal/workspace-keys', { headers: { 'x-org-id': org }, body: { org_id: org, workspace_id: workspaceId } })).status).toBe(401);
    expect((await stack.call(ID, 'POST', '/internal/workspace-keys', { ...svc(other), body: { org_id: other, workspace_id: workspaceId } })).status).toBe(404);
    const r = await stack.call(ID, 'POST', '/internal/workspace-keys', { ...svc(org), body: { org_id: org, workspace_id: workspaceId, user_id: user.id } });
    expect(r.status).toBe(201);
    expect(r.json.token).toBeTruthy();
    const row = (await pool.query(`SELECT status, workspace_id, expires_at FROM api_keys WHERE id = $1 AND org_id = $2`, [r.json.id, org])).rows[0];
    expect(row).toMatchObject({ status: 'ACTIVE', workspace_id: workspaceId });
    expect(row.expires_at).not.toBeNull();
  });

  it('is revoked with every other live key of the workspace when asked, with a status log row each', async () => {
    const r = await stack.call(ID, 'POST', '/internal/workspace-keys/revoke', { ...svc(org), body: { org_id: org, workspace_id: workspaceId } });
    expect(r.status).toBe(201);
    expect(r.json.revoked).toBeGreaterThanOrEqual(1);
    const live = await pool.query(`SELECT count(*)::int n FROM api_keys WHERE org_id = $1 AND workspace_id = $2 AND status = 'ACTIVE'`, [org, workspaceId]);
    expect(live.rows[0].n).toBe(0);
    const logs = await pool.query(`SELECT count(*)::int n FROM api_key_status_log l JOIN api_keys k ON k.id = l.api_key_id WHERE k.workspace_id = $1 AND l.new_status = 'REVOKED'`, [workspaceId]);
    expect(logs.rows[0].n).toBe(r.json.revoked);
  });
});

describe('ingress routes and app sessions', () => {
  it('reports owner and status to a service only, and no routes without compute', async () => {
    expect((await stack.call(WS, 'GET', `/internal/orgs/${org}/workspaces/${workspaceId}/routes`)).status).toBe(401);
    const r = await stack.call(WS, 'GET', `/internal/orgs/${org}/workspaces/${workspaceId}/routes`, { headers: { 'x-service-token': TOKEN } });
    expect(r.status).toBe(200);
    expect(r.json).toEqual({ org_id: org, status: 'PROVISIONING', routes: {} });
    expect((await stack.call(WS, 'GET', `/internal/orgs/${org}/workspaces/00000000-0000-4000-8000-000000000000/routes`, { headers: { 'x-service-token': TOKEN } })).status).toBe(404);
    // Another org never learns this workspace exists.
    expect((await stack.call(WS, 'GET', `/internal/orgs/${other}/workspaces/${workspaceId}/routes`, { headers: { 'x-service-token': TOKEN } })).status).toBe(404);
  });

  it('refuses an unknown app, a workspace that is not READY, and one without compute', async () => {
    const call = (app: string) => stack.call(WS, 'POST', `/${workspaceId}/app-session`, { token: user.token, headers: { 'x-org-id': org }, body: { app } });
    expect((await call('shell')).status).toBe(400);
    expect((await call('ide')).json.error).toBe('workspace_not_ready');
    await pool.query(`UPDATE workspaces SET status = 'READY' WHERE id = $1 AND org_id = $2`, [workspaceId, org]);
    expect((await call('ide')).json.error).toBe('workspace_not_ready');
  });

  it('issues a 60 second ticket bound to user, org, workspace and app once compute is attached', async () => {
    await pool.query(`UPDATE workspaces SET container_id = 'c-test', notebook_container_id = NULL WHERE id = $1 AND org_id = $2`, [workspaceId, org]);
    const r = await stack.call(WS, 'POST', `/${workspaceId}/app-session`, { token: user.token, headers: { 'x-org-id': org }, body: { app: 'terminal' } });
    expect(r.status).toBe(201);
    const url = new URL(r.json.url);
    expect(url.host).toBe(`${workspaceId}--terminal.ws.localhost:3062`);
    expect(url.pathname).toBe('/__buffr/auth');
    const claims = verifyAppClaims(KEY, url.searchParams.get('ticket') ?? undefined, 'ticket');
    expect(claims).toMatchObject({ w: workspaceId, o: org, a: 'terminal', u: user.id });
    expect(claims!.exp - Math.floor(Date.now() / 1000)).toBeLessThanOrEqual(60);
    const nb = await stack.call(WS, 'POST', `/${workspaceId}/app-session`, { token: user.token, headers: { 'x-org-id': org }, body: { app: 'notebook' } });
    expect(nb.json.error).toBe('workspace_has_no_notebook');
  });

  it('never opens another org workspace', async () => {
    const stranger = await fx.user('wsapps-stranger', 'INNOVATOR_USER', other, 'OWNER');
    await fx.login(stranger);
    const r = await stack.call(WS, 'POST', `/${workspaceId}/app-session`, { token: stranger.token, headers: { 'x-org-id': other }, body: { app: 'ide' } });
    expect(r.json.error).toBe('workspace_not_found');
  });
});
