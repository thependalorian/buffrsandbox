// Request handling for workspace-ingress-service, with its network edges injected so it is testable.
import type http from 'node:http';
import type net from 'node:net';
import {
  APP_SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  appSessionCookie,
  parseAppHost,
  safeNextPath,
  signAppClaims,
  takeCookie,
  verifyAppClaims,
  workspaceAppCredential,
  type AppClaims,
  type WorkspaceApp,
} from '@buffrsandbox/auth';

/** Where one app of one workspace listens, on that workspace's internal network. */
export type Route = { host: string; port: number };
/** What workspace-service reports for one workspace: its owner, its status and its running app containers. */
export type WorkspaceRoutes = { orgId: string; status: string; routes: Partial<Record<WorkspaceApp, Route>> };
export type IngressDeps = {
  key: string | undefined;
  appBaseUrl: string;
  frameAncestors: string[];
  /** Routes of one workspace of one org (the org comes from the signed claim, so every lookup is tenant-scoped). */
  lookup: (workspaceId: string, orgId: string) => Promise<WorkspaceRoutes | null>;
  connect: (route: Route) => net.Socket;
  request: typeof http.request;
  log: (msg: string, fields: Record<string, unknown>) => void;
};

const AUTH_PATH = '/__buffr/auth';
const HOP_BY_HOP = ['connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'te', 'trailer', 'transfer-encoding', 'upgrade'];

/** Replaces any frame-ancestors directive in a CSP with the console origins, keeping every other directive. */
export function withFrameAncestors(csp: string | string[] | undefined, ancestors: string[]): string {
  const directives = (Array.isArray(csp) ? csp.join(';') : (csp ?? ''))
    .split(';')
    .map((d) => d.trim())
    .filter((d) => d && !/^frame-ancestors(\s|$)/i.test(d));
  directives.push(`frame-ancestors ${ancestors.length ? ancestors.join(' ') : "'none'"}`);
  return directives.join('; ');
}

/** Request headers for the app: no session cookie, no client-supplied credential, the app's own credential added. */
function upstreamHeaders(
  incoming: http.IncomingHttpHeaders,
  authorization: string | null,
  forwardedProto: string,
  remote: string | undefined,
  keepUpgrade: boolean,
): http.OutgoingHttpHeaders {
  const out: http.OutgoingHttpHeaders = {};
  for (const [k, v] of Object.entries(incoming)) {
    if (v === undefined || k === 'authorization' || k === 'cookie') continue;
    if (!keepUpgrade && HOP_BY_HOP.includes(k)) continue;
    if (keepUpgrade && HOP_BY_HOP.includes(k) && k !== 'connection' && k !== 'upgrade') continue;
    out[k] = v;
  }
  const { rest } = takeCookie(Array.isArray(incoming.cookie) ? incoming.cookie.join('; ') : incoming.cookie, APP_SESSION_COOKIE);
  if (rest) out.cookie = rest;
  if (authorization) out.authorization = authorization;
  // Host stays the app host: code-server and Jupyter compare Origin with Host for WebSockets.
  out['x-forwarded-proto'] = forwardedProto;
  out['x-forwarded-host'] = incoming.host;
  if (remote) out['x-forwarded-for'] = incoming['x-forwarded-for'] ? `${incoming['x-forwarded-for']}, ${remote}` : remote;
  return out;
}

export function createIngress(deps: IngressDeps) {
  const base = new URL(deps.appBaseUrl);
  const appDomain = base.hostname;
  const secure = base.protocol === 'https:';
  const proto = base.protocol.replace(':', '');
  const usedTickets = new Map<string, number>();

  const deny = (res: http.ServerResponse, status: number, error: string) => {
    res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ error }));
  };

  /** A ticket is good once: its nonce is remembered until it would have expired anyway. */
  const spendTicket = (c: AppClaims): boolean => {
    const now = Date.now() / 1000;
    if (usedTickets.size > 10_000) for (const [n, exp] of usedTickets) if (exp <= now) usedTickets.delete(n);
    if (usedTickets.has(c.n)) return false;
    usedTickets.set(c.n, c.exp);
    return true;
  };

  /** The live route for a verified claim, or the reason there is none. */
  const resolve = async (c: AppClaims): Promise<Route | 'not_ready' | 'gone'> => {
    const ws = await deps.lookup(c.w, c.o);
    if (!ws || ws.orgId !== c.o) return 'gone';
    if (ws.status !== 'READY') return 'not_ready';
    return ws.routes[c.a] ?? 'not_ready';
  };

  /** Session claims for this host from the cookie, or null. */
  const session = (req: http.IncomingMessage, target: { workspaceId: string; app: WorkspaceApp }): AppClaims | null => {
    const { value } = takeCookie(req.headers.cookie, APP_SESSION_COOKIE);
    const c = verifyAppClaims(deps.key, value, 'session');
    return c && c.w === target.workspaceId && c.a === target.app ? c : null;
  };

  async function handle(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    const target = parseAppHost(req.headers.host, appDomain);
    if (!target) {
      if (req.url === '/health') {
        res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ status: 'ok', service: 'workspace-ingress-service' }));
        return;
      }
      return deny(res, 404, 'unknown_workspace_app');
    }
    const url = new URL(req.url || '/', 'http://ingress.invalid');

    if (url.pathname === AUTH_PATH) {
      const t = verifyAppClaims(deps.key, url.searchParams.get('ticket') ?? undefined, 'ticket');
      if (!t || t.w !== target.workspaceId || t.a !== target.app) return deny(res, 401, 'workspace_ticket_invalid');
      if (!spendTicket(t)) return deny(res, 401, 'workspace_ticket_used');
      const r = await resolve(t);
      if (r === 'gone') return deny(res, 404, 'workspace_not_found');
      if (r === 'not_ready') return deny(res, 409, 'workspace_app_not_ready');
      const token = signAppClaims(deps.key!, { kind: 'session', w: t.w, o: t.o, u: t.u, a: t.a, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS });
      res.writeHead(302, { location: safeNextPath(url.searchParams.get('next')), 'set-cookie': appSessionCookie(token, secure), 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }).end();
      return;
    }

    const c = session(req, target);
    if (!c) return deny(res, 401, 'workspace_session_required');
    const r = await resolve(c);
    if (r === 'gone') return deny(res, 404, 'workspace_not_found');
    if (r === 'not_ready') return deny(res, 409, 'workspace_app_not_ready');
    const cred = workspaceAppCredential(deps.key!, c.w, c.o, c.a);

    await new Promise<void>((done) => {
      const up = deps.request(
        { host: r.host, port: r.port, method: req.method, path: req.url, headers: upstreamHeaders(req.headers, cred.authorization, proto, req.socket.remoteAddress, false) },
        (upRes) => {
          const headers = { ...upRes.headers };
          delete headers['x-frame-options'];
          headers['content-security-policy'] = withFrameAncestors(headers['content-security-policy'], deps.frameAncestors);
          res.writeHead(upRes.statusCode || 502, headers);
          upRes.pipe(res);
          upRes.on('end', done);
          upRes.on('error', done);
        },
      );
      up.on('error', (e) => {
        deps.log('workspace app unreachable', { workspace_id: c.w, app: c.a, error: e.message });
        if (!res.headersSent) deny(res, 502, 'workspace_app_unreachable');
        else res.destroy();
        done();
      });
      req.pipe(up);
    });
  }

  /** WebSocket upgrade: same session rule, then a raw two-way pipe to the app container. */
  async function upgrade(req: http.IncomingMessage, socket: net.Socket, head: Buffer): Promise<void> {
    const reject = (status: number, error: string) => {
      socket.end(`HTTP/1.1 ${status} ${error}\r\ncontent-type: application/json\r\nconnection: close\r\n\r\n${JSON.stringify({ error })}`);
    };
    const target = parseAppHost(req.headers.host, appDomain);
    if (!target) return reject(404, 'unknown_workspace_app');
    const c = session(req, target);
    if (!c) return reject(401, 'workspace_session_required');
    const r = await resolve(c);
    if (r === 'gone') return reject(404, 'workspace_not_found');
    if (r === 'not_ready') return reject(409, 'workspace_app_not_ready');
    const cred = workspaceAppCredential(deps.key!, c.w, c.o, c.a);
    const headers = upstreamHeaders(req.headers, cred.authorization, proto, req.socket.remoteAddress, true);
    const up = deps.connect(r);
    up.on('error', () => socket.destroy());
    socket.on('error', () => up.destroy());
    up.once('connect', () => {
      const lines = [`${req.method} ${req.url} HTTP/1.1`];
      for (const [k, v] of Object.entries(headers)) for (const one of Array.isArray(v) ? v : [v]) lines.push(`${k}: ${one}`);
      up.write(`${lines.join('\r\n')}\r\n\r\n`);
      if (head?.length) up.write(head);
      up.pipe(socket);
      socket.pipe(up);
    });
  }

  return { handle, upgrade };
}
