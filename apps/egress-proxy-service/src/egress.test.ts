import http from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import { proxyUser, workspaceSecret } from '@buffrsandbox/auth';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Stack } from '../../../packages/test-support/src/index';

/** Workspace traffic leaves only through the allow-list: deny by default, and every decision is logged. */
const ROOT = join(process.cwd(), '../..');
const KEY = randomBytes(32).toString('hex');
const ORG = '22222222-2222-4222-8222-222222222222';
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'egress-proxy-service' }], { SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`, WORKSPACE_SECRET_KEY: KEY });

beforeAll(async () => { await stack.start(); }, 120_000);
afterAll(async () => { stack.stop(); await pool.end(); }, 30_000);

const viaProxy = (target: string, auth?: string) => new Promise<{ status: number; body: string }>((resolve, reject) => {
  const u = new URL(target);
  const req = http.request({ host: '127.0.0.1', port: stack.port('egress-proxy-service'), method: 'GET', path: target, headers: { host: u.host, ...(auth ? { 'proxy-authorization': auth } : {}) } }, (res) => {
    let body = ''; res.on('data', (c) => (body += c)); res.on('end', () => resolve({ status: res.statusCode || 0, body }));
  });
  req.on('error', reject); req.end();
});

describe('egress proxy', () => {
  it('answers health', async () => {
    const r = await stack.call('egress-proxy-service', 'GET', '/health');
    expect(r.json.status).toBe('ok');
  });

  it('refuses a request that names no workspace', async () => {
    const r = await viaProxy('http://allowed-looking.invalid/');
    expect(r.status).toBe(403);
    expect(JSON.parse(r.body).error).toBe('egress_denied');
  });

  it('refuses a host outside the allow-list even for a named workspace, and logs the decision', async () => {
    const ws = '11111111-1111-4111-8111-111111111111';
    const auth = `Basic ${Buffer.from(`${proxyUser(ws, ORG)}:${workspaceSecret(KEY, ws, ORG, 'egress')}`).toString('base64')}`;
    const before = (await pool.query(`SELECT count(*)::int AS n FROM egress_decision_log WHERE workspace_id = $1 AND org_id = $2 AND decision = 'DENIED'`, [ws, ORG])).rows[0].n;
    expect((await viaProxy('http://not-on-the-list.invalid/', auth)).status).toBe(403);
    await new Promise((r) => setTimeout(r, 500));
    const after = (await pool.query(`SELECT count(*)::int AS n FROM egress_decision_log WHERE workspace_id = $1 AND org_id = $2 AND decision = 'DENIED'`, [ws, ORG])).rows[0].n;
    expect(after).toBe(before + 1);
  });

  it('refuses a workspace that claims an id without its egress secret, and never logs it under that workspace', async () => {
    const ws = '33333333-3333-4333-8333-333333333333';
    const spoof = `Basic ${Buffer.from(`${proxyUser(ws, ORG)}:sandbox`).toString('base64')}`;
    expect((await viaProxy('http://not-on-the-list.invalid/', spoof)).status).toBe(403);
    await new Promise((r) => setTimeout(r, 500));
    const n = (await pool.query(`SELECT count(*)::int AS n FROM egress_decision_log WHERE workspace_id = $1`, [ws])).rows[0].n;
    expect(n).toBe(0);
  });

  it('allows a verified workspace to the sandbox gateway host it is told about (api-gateway:3000), and logs ALLOWED', async () => {
    // A fresh id per run: decision-log rows are immutable, so a fixed id would count earlier runs.
    const ws = randomUUID();
    const auth = `Basic ${Buffer.from(`${proxyUser(ws, ORG)}:${workspaceSecret(KEY, ws, ORG, 'egress')}`).toString('base64')}`;
    // The host does not resolve outside compose, so the proxy answers 502 after deciding: what matters is it was not refused.
    expect((await viaProxy('http://api-gateway:3000/health', auth)).status).not.toBe(403);
    await new Promise((r) => setTimeout(r, 500));
    const n = (await pool.query(`SELECT count(*)::int AS n FROM egress_decision_log WHERE workspace_id = $1 AND org_id = $2 AND target_host = 'api-gateway' AND target_port = 3000 AND decision = 'ALLOWED'`, [ws, ORG])).rows[0].n;
    expect(n).toBe(1);
  });
});
