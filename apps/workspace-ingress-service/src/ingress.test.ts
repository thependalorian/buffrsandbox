import http from 'node:http';
import net from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { APP_SESSION_COOKIE, signAppClaims, workspaceAppCredential, type WorkspaceApp } from '@buffrsandbox/auth';
import { createIngress, withFrameAncestors, type WorkspaceRoutes } from './ingress';
import { routeLookup } from './routes';

const KEY = 'k'.repeat(64);
const W = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const OTHER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const ORG = '11111111-1111-4111-8111-111111111111';
const now = () => Math.floor(Date.now() / 1000);

/** A stand-in app container: echoes what it received, sets framing headers, and answers WebSocket upgrades. */
let seen: http.IncomingHttpHeaders[] = [];
const app = http.createServer((req, res) => {
  seen.push(req.headers);
  res.writeHead(200, { 'content-type': 'text/plain', 'x-frame-options': 'DENY', 'content-security-policy': "default-src 'self'; frame-ancestors 'none'" });
  res.end(`app ${req.url}`);
});
app.on('upgrade', (req, socket) => {
  seen.push(req.headers);
  socket.write('HTTP/1.1 101 Switching Protocols\r\nupgrade: websocket\r\nconnection: Upgrade\r\n\r\n');
  socket.on('data', (d) => socket.write(`echo:${d}`));
});
let state: WorkspaceRoutes;
let ingressServer: http.Server;
let appPort = 0;
let port = 0;

beforeAll(async () => {
  await new Promise<void>((r) => app.listen(0, '127.0.0.1', r));
  appPort = (app.address() as net.AddressInfo).port;
  state = { orgId: ORG, status: 'READY', routes: { ide: { host: '127.0.0.1', port: appPort }, terminal: { host: '127.0.0.1', port: appPort } } };
  const ingress = createIngress({
    key: KEY,
    appBaseUrl: 'http://ws.localhost:3062',
    frameAncestors: ['http://localhost:3100'],
    lookup: async (id, org) => (id === W && org === ORG ? state : null),
    connect: (r) => net.connect(r.port, r.host),
    request: http.request,
    log: () => undefined,
  });
  ingressServer = http.createServer((req, res) => void ingress.handle(req, res));
  ingressServer.on('upgrade', (req, socket, head) => void ingress.upgrade(req, socket as net.Socket, head));
  await new Promise<void>((r) => ingressServer.listen(0, '127.0.0.1', r));
  port = (ingressServer.address() as net.AddressInfo).port;
});
afterAll(() => {
  ingressServer.close();
  app.close();
});

const host = (w: string, a: WorkspaceApp) => `${w}--${a}.ws.localhost:3062`;
const get = (path: string, headers: Record<string, string>) =>
  new Promise<{ status: number; headers: http.IncomingHttpHeaders; body: string }>((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path, headers }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => resolve({ status: res.statusCode || 0, headers: res.headers, body }));
    });
    req.on('error', reject);
    req.end();
  });
const ticket = (a: WorkspaceApp, w = W, exp = now() + 60) => signAppClaims(KEY, { kind: 'ticket', w, o: ORG, u: 'user-1', a, exp });
async function login(a: WorkspaceApp): Promise<string> {
  const r = await get(`/__buffr/auth?ticket=${ticket(a)}&next=/start`, { host: host(W, a) });
  expect(r.status).toBe(302);
  expect(r.headers.location).toBe('/start');
  return String(r.headers['set-cookie']?.[0]).split(';')[0]!;
}

describe('workspace ingress', () => {
  it('refuses an app request with no session, and an unknown host', async () => {
    expect((await get('/', { host: host(W, 'ide') })).status).toBe(401);
    expect((await get('/', { host: 'evil.example' })).status).toBe(404);
    expect((await get('/health', { host: 'ingress' })).status).toBe(200);
  });

  it('exchanges a ticket once for a host-only session cookie', async () => {
    const t = ticket('ide');
    const first = await get(`/__buffr/auth?ticket=${t}`, { host: host(W, 'ide') });
    expect(first.status).toBe(302);
    expect(String(first.headers['set-cookie'])).toMatch(new RegExp(`^${APP_SESSION_COOKIE}=.*HttpOnly.*SameSite=Lax`));
    expect(String(first.headers['set-cookie'])).not.toMatch(/Domain=/i);
    expect((await get(`/__buffr/auth?ticket=${t}`, { host: host(W, 'ide') })).status).toBe(401);
  });

  it('refuses a ticket for another app, another workspace, or past its expiry', async () => {
    expect((await get(`/__buffr/auth?ticket=${ticket('terminal')}`, { host: host(W, 'ide') })).status).toBe(401);
    expect((await get(`/__buffr/auth?ticket=${ticket('ide', OTHER)}`, { host: host(W, 'ide') })).status).toBe(401);
    expect((await get(`/__buffr/auth?ticket=${ticket('ide', W, now() - 1)}`, { host: host(W, 'ide') })).status).toBe(401);
    expect((await get(`/__buffr/auth?ticket=${ticket('ide')}&next=//evil.example`, { host: host(W, 'ide') })).headers.location).toBe('/');
  });

  it('proxies with the app credential added, the session cookie and client credential removed, and framing set to the console', async () => {
    const cookie = await login('terminal');
    seen = [];
    const r = await get('/x', { host: host(W, 'terminal'), cookie: `${cookie}; other=1`, authorization: 'Basic forged' });
    expect(r.status).toBe(200);
    expect(r.body).toBe('app /x');
    expect(seen[0]!.authorization).toBe(workspaceAppCredential(KEY, W, ORG, 'terminal').authorization);
    expect(seen[0]!.cookie).toBe('other=1');
    expect(seen[0]!.host).toBe(host(W, 'terminal'));
    expect(r.headers['x-frame-options']).toBeUndefined();
    expect(r.headers['content-security-policy']).toBe("default-src 'self'; frame-ancestors http://localhost:3100");
  });

  it('does not accept a session from one app host on another', async () => {
    const cookie = await login('ide');
    expect((await get('/', { host: host(W, 'terminal'), cookie })).status).toBe(401);
  });

  it('stops serving when the workspace is no longer READY', async () => {
    const cookie = await login('ide');
    state.status = 'SUSPENDED';
    expect((await get('/', { host: host(W, 'ide'), cookie })).status).toBe(409);
    state.status = 'READY';
    expect((await get('/', { host: host(W, 'ide'), cookie })).status).toBe(200);
  });

  it('proxies a WebSocket upgrade with the app credential and refuses one without a session', async () => {
    const cookie = await login('terminal');
    seen = [];
    const out = await new Promise<string>((resolve) => {
      const s = net.connect(port, '127.0.0.1', () => {
        s.write(`GET /ws HTTP/1.1\r\nhost: ${host(W, 'terminal')}\r\nupgrade: websocket\r\nconnection: Upgrade\r\ncookie: ${cookie}\r\n\r\n`);
      });
      let buf = '';
      s.on('data', (d) => {
        buf += d;
        if (buf.includes('101') && !buf.includes('echo:')) s.write('ping');
        if (buf.includes('echo:ping')) { s.end(); resolve(buf); }
      });
    });
    expect(out).toContain('101 Switching Protocols');
    expect(seen[0]!.authorization).toBe(workspaceAppCredential(KEY, W, ORG, 'terminal').authorization);
    const refused = await new Promise<string>((resolve) => {
      const s = net.connect(port, '127.0.0.1', () => s.write(`GET /ws HTTP/1.1\r\nhost: ${host(W, 'terminal')}\r\nupgrade: websocket\r\nconnection: Upgrade\r\n\r\n`));
      let buf = '';
      s.on('data', (d) => (buf += d));
      s.on('close', () => resolve(buf));
    });
    expect(refused).toMatch(/^HTTP\/1.1 401/);
  });

  it('keeps every other CSP directive when it sets frame-ancestors', () => {
    expect(withFrameAncestors(undefined, ['https://app.example'])).toBe('frame-ancestors https://app.example');
    expect(withFrameAncestors("script-src 'self'; frame-ancestors *", [])).toBe("script-src 'self'; frame-ancestors 'none'");
  });

  it('caches route lookups briefly and treats 404 as gone', async () => {
    let calls = 0;
    let t = 0;
    const fetcher = (async (url: string) => {
      calls++;
      return url.includes(OTHER) ? new Response('{}', { status: 404 }) : new Response(JSON.stringify({ org_id: ORG, status: 'READY', routes: {} }), { status: 200 });
    }) as never;
    const lookup = routeLookup('http://ws', fetcher, () => t);
    await lookup(W, ORG);
    await lookup(W, ORG);
    expect(calls).toBe(1);
    t = 6_000;
    await lookup(W, ORG);
    expect(calls).toBe(2);
    expect(await lookup(OTHER, ORG)).toBeNull();
  });
});
