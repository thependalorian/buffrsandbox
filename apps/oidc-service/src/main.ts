import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Module } from '@nestjs/common';
import { corsOptions, createTenantMiddleware, DatabaseErrorFilter, enforceBootGuard, serviceFetch } from '@buffrsandbox/auth';
import { getPool, hardenService } from '@buffrsandbox/db';
import { createLogger, createTraceMiddleware } from '@buffrsandbox/telemetry';
import { randomUUID } from 'node:crypto';
import { ALL_SANDBOX_SCOPES, ORG, SERVICE_NAME, UPSTREAM } from './config';
import { hashSecret } from './crypto';
import { ClientsController } from './clients-api';
import { ProtocolController } from './protocol';

/**
 * Authorization server for the open banking simulation: OAuth 2.0 and OpenID Connect with PAR, PKCE, rotating refresh tokens,
 * revocation, discovery, a key set, dynamic client registration and private_key_jwt or certificate-bound client authentication.
 * Owns: oauth_clients, oauth_client_keys, oauth_signing_keys, oauth_pushed_authorization_requests, oauth_authorization_codes,
 * oauth_access_tokens, oauth_refresh_tokens and their status logs. Consents are not written here: consent-service owns them.
 * The resource servers (ais, pis, cof, cop) call GET /introspect. The third-party endpoints below are open to the tenant
 * middleware on purpose: each authenticates its caller with client credentials, a request_uri or a token (docs/api/public-routes.json).
 */
const OPEN_ROUTES = [
  'GET /.well-known/*', 'GET /jwks.json', 'POST /par', 'GET /authorize', 'POST /token', 'POST /revoke', 'GET /userinfo', 'GET /introspect',
  'GET /register/*', 'PUT /register/*', 'DELETE /register/*',
];

/** The published demo client: ACTIVE, secret published in the docs, loopback redirects only. */
async function seedDemoClient(): Promise<string> {
  const pool = getPool();
  const id = randomUUID();
  const inserted = await pool.query(
    `INSERT INTO oauth_clients (id, org_id, client_id, client_secret_hash, tpp_name, redirect_uris, scope, status)
     VALUES ($1, $2, 'sandbox_client_demo', $3, 'Sandbox Demo Client', $4::jsonb, $5, 'ACTIVE')
     ON CONFLICT (client_id) DO UPDATE SET scope = EXCLUDED.scope, redirect_uris = EXCLUDED.redirect_uris
     RETURNING (xmax = 0) AS created, id`,
    [id, ORG, hashSecret('sandbox_secret_demo_123'),
      JSON.stringify(['http://localhost:3000/callback', 'http://127.0.0.1:3000/callback', 'http://localhost:3100/tpp']), `openid ${ALL_SANDBOX_SCOPES}`],
  );
  if (inserted.rows[0].created) {
    await pool.query(
      `INSERT INTO oauth_client_status_log (status_log_id, org_id, oauth_client_id, old_status, new_status, reason) VALUES ($1, $2, $3, NULL, 'ACTIVE', 'published demo client')`,
      [randomUUID(), ORG, inserted.rows[0].id],
    );
  }
  return inserted.rows[0].id as string;
}

/**
 * An unknown provider is NOT_REGISTERED, so the published demo client needs a fixture that a platform service call may mark AUTHORISED.
 * Retries for up to 20 seconds because the status service may still be starting; a failure is logged and does not stop the service.
 */
async function ensureDemoFixture(clientUuid: string): Promise<void> {
  for (let attempt = 1; attempt <= 20; attempt += 1) {
    try {
      const r = await serviceFetch(`${UPSTREAM.regulatoryStatus}/fixtures`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-org-id': ORG },
        body: JSON.stringify({ tpp_ref: clientUuid, status: 'AUTHORISED', simulation_hint: 'Published demo client, authorised by the platform operator', metadata: { demo: true } }),
      });
      if (r.ok) return;
    } catch {
      // the status service is not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  logger.error('demo client fixture was not created: regulatory-status-service was unreachable for 20 seconds');
}

@Module({ controllers: [ProtocolController, ClientsController] })
class AppModule {}

const logger = createLogger('oidc-service');

async function bootstrap() {
  enforceBootGuard(SERVICE_NAME, ['SANDBOX_SERVICE_TOKEN']);
  const demoClientUuid = await seedDemoClient();
  await ensureDemoFixture(demoClientUuid);
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'oidc-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware({ openRoutes: OPEN_ROUTES }));
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3004, '0.0.0.0');
  logger.info('listening', { port: Number(process.env.PORT) || 3004 });
}
bootstrap();
