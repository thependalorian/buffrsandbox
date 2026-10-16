import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Module } from '@nestjs/common';
import { corsOptions, createTenantMiddleware, DatabaseErrorFilter, enforceBootGuard } from '@buffrsandbox/auth';
import { getPool, hardenService } from '@buffrsandbox/db';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';
import { randomUUID } from 'node:crypto';
import { ALL_SANDBOX_SCOPES, ORG, SERVICE_NAME } from './config';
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
async function seedDemoClient() {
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
}

@Module({ controllers: [ProtocolController, ClientsController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard(SERVICE_NAME, ['SANDBOX_SERVICE_TOKEN']);
  await seedDemoClient();
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'oidc-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware({ openRoutes: OPEN_ROUTES }));
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3004, '0.0.0.0');
  console.log('oidc-service listening on 3004 (authorization server)');
}
bootstrap();
