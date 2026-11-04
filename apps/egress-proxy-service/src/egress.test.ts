import http from 'node:http';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Stack } from '../../../packages/test-support/src/index';

/** Workspace traffic leaves only through the allow-list: deny by default, and every decision is logged. */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'egress-proxy-service' }], { SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}` });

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
    const auth = `Basic ${Buffer.from(`${ws}:x`).toString('base64')}`;
    const before = (await pool.query(`SELECT count(*)::int AS n FROM egress_decision_log WHERE workspace_id = $1 AND decision = 'DENIED'`, [ws])).rows[0].n;
    expect((await viaProxy('http://not-on-the-list.invalid/', auth)).status).toBe(403);
    await new Promise((r) => setTimeout(r, 500));
    const after = (await pool.query(`SELECT count(*)::int AS n FROM egress_decision_log WHERE workspace_id = $1 AND decision = 'DENIED'`, [ws])).rows[0].n;
    expect(after).toBe(before + 1);
  });
});
