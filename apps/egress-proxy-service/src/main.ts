import { enforceBootGuard } from '@buffrsandbox/auth';
import http from 'node:http';
import net from 'node:net';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { hostAllowed, parseTarget, proxyIdentity } from '@buffrsandbox/auth';
import { createLogger } from '@buffrsandbox/telemetry';

/**
 * Egress allow-list proxy for workspace traffic. A workspace sends its HTTP and HTTPS through this
 * proxy (user name = workspace id and org id, password = the egress secret derived from WORKSPACE_SECRET_KEY). Hosts outside the configured allow-list are refused, deny by
 * default, and every decision is written to egress_decision_log. This enforces for traffic which
 * honours the proxy. Blocking raw sockets needs a network-level control (see docs/SECURITY.md).
 */
const logger = createLogger('egress-proxy-service');
const PORT = Number(process.env.PORT) || 3051;
const POLICY_TTL_MS = 15_000;
const SECRET_KEY = process.env.WORKSPACE_SECRET_KEY;
if (!SECRET_KEY) logger.error('WORKSPACE_SECRET_KEY is not set: every workspace request is refused');
let cache: { at: number; patterns: string[] } = { at: 0, patterns: [] };

async function patterns(): Promise<string[]> {
  if (Date.now() - cache.at < POLICY_TTL_MS) return cache.patterns;
  const { rows } = await getPool().query(`SELECT code FROM type_definition WHERE domain = 'workspace_egress_allow' AND active = true`);
  cache = { at: Date.now(), patterns: rows.map((r: { code: string }) => r.code) };
  return cache.patterns;
}

async function decide(auth: string | undefined, host: string, port: number): Promise<boolean> {
  const who = proxyIdentity(auth, SECRET_KEY);
  const allowed = !!who && hostAllowed(host, port, await patterns());
  // Fire and forget: a log failure never changes the decision.
  getPool()
    .query(
      `INSERT INTO egress_decision_log (id, org_id, workspace_id, target_host, target_port, decision) VALUES ($1, $2, $3, $4, $5, $6)`,
      // An unverified caller is logged against the platform operator with no workspace: it proved no tenant.
      [randomUUID(), who?.orgId ?? PLATFORM_OPERATOR_ORG_ID, who?.workspaceId ?? null, host.slice(0, 255), port, allowed ? 'ALLOWED' : 'DENIED'],
    )
    .catch((e) => logger.error('egress log write failed', { error: e instanceof Error ? e.message : String(e) }));
  return allowed;
}

enforceBootGuard('egress-proxy-service');

const server = http.createServer((req, res) => {
  handle(req, res).catch(() => {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
});

async function handle(req: http.IncomingMessage, res: http.ServerResponse) {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ status: 'ok', service: 'egress-proxy-service', port: PORT }));
    return;
  }
  const t = parseTarget(req.url || '', 80);
  if (!t || !(await decide(req.headers['proxy-authorization'] as string | undefined, t.host, t.port))) {
    res.writeHead(403, { 'content-type': 'application/json' }).end(JSON.stringify({ error: 'egress_denied' }));
    return;
  }
  const { 'proxy-authorization': _drop, ...forward } = req.headers;
  const target = new URL(req.url as string);
  const upstream = http.request({ host: t.host, port: t.port, method: req.method, path: target.pathname + target.search, headers: forward }, (r) => {
    res.writeHead(r.statusCode || 502, r.headers);
    r.pipe(res);
  });
  upstream.on('error', () => res.writeHead(502).end());
  req.pipe(upstream);
}

server.on('clientError', (_e, socket) => socket.destroy());

server.on('connect', async (req, socket, head) => {
  socket.on('error', () => socket.destroy());
  const t = parseTarget(req.url || '', 443);
  if (!t || !(await decide(req.headers['proxy-authorization'] as string | undefined, t.host, t.port))) {
    socket.end('HTTP/1.1 403 Forbidden\r\ncontent-type: application/json\r\n\r\n{"error":"egress_denied"}');
    return;
  }
  const out = net.connect(t.port, t.host, () => {
    socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    out.write(head);
    out.pipe(socket);
    socket.pipe(out);
  });
  out.on('error', () => socket.end('HTTP/1.1 502 Bad Gateway\r\n\r\n'));
  out.on('close', () => socket.destroy());
  socket.on('close', () => out.destroy());
});

server.listen(PORT, '0.0.0.0', () => logger.info('listening', { port: PORT }));
