import { enforceBootGuard } from '@buffrsandbox/auth';
import http from 'node:http';
import net from 'node:net';
import { createLogger } from '@buffrsandbox/telemetry';
import { createIngress, type Route } from './ingress';
import { routeLookup } from './routes';

/**
 * Authenticated ingress for workspace apps (the editor, the terminal and the notebook). Each app has its own
 * host, `<workspace id>--<app>.<WORKSPACE_APP_DOMAIN>`, so app code never shares an origin with the console.
 * The browser arrives with a one-time ticket from workspace-service, gets a session cookie for that one host,
 * and every later request, WebSocket upgrades included, is proxied to the workspace container on the
 * workspace's own internal Docker network with the app's credential added here. The browser never holds it.
 */
const logger = createLogger('workspace-ingress-service');
const PORT = Number(process.env.PORT) || 3062;

enforceBootGuard('workspace-ingress-service');

const ingress = createIngress({
  key: process.env.WORKSPACE_SECRET_KEY,
  appBaseUrl: process.env.WORKSPACE_APP_BASE_URL || 'http://ws.localhost:3062',
  frameAncestors: (process.env.WORKSPACE_FRAME_ANCESTORS || 'http://localhost:3100').split(',').map((s) => s.trim()).filter(Boolean),
  lookup: routeLookup(process.env.UPSTREAM_WORKSPACES || 'http://127.0.0.1:3010'),
  connect: (route: Route) => net.connect(route.port, route.host),
  request: http.request,
  log: (msg, fields) => logger.warn(msg, fields),
});
if (!process.env.WORKSPACE_SECRET_KEY) logger.error('WORKSPACE_SECRET_KEY is not set: every workspace app request is refused');

const server = http.createServer((req, res) => {
  ingress.handle(req, res).catch((e) => {
    logger.error('ingress request failed', { error: e instanceof Error ? e.message : String(e) });
    if (!res.headersSent) res.writeHead(502, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'workspace_app_unavailable' }));
  });
});
server.on('upgrade', (req, socket, head) => {
  socket.on('error', () => socket.destroy());
  ingress.upgrade(req, socket as net.Socket, head).catch(() => socket.destroy());
});
server.on('clientError', (_e, socket) => socket.destroy());
// WebSockets for the editor and terminal stay open for hours; only idle sockets with no traffic are closed.
server.headersTimeout = 30_000;
server.requestTimeout = 0;
server.listen(PORT, '0.0.0.0', () => logger.info('listening', { port: PORT }));
