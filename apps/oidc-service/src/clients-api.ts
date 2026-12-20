import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, Headers, HttpCode, NotFoundException, Param, Post, Put } from '@nestjs/common';
import { recordAuditEvent } from '@buffrsandbox/audit';
import { requirePlatformAdmin, serviceFetch } from '@buffrsandbox/auth';
import { getPool, inTransaction } from '@buffrsandbox/db';
import { importJWK, type JWK } from 'jose';
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { ALL_SANDBOX_SCOPES, DIGITAL_ID_REQUIRED, GATEWAY_BASE, ISSUER, KNOWN_INSTITUTIONS, SUPPORTED_SCOPES, UPSTREAM } from './config';
import { clientByPublicId, type Client } from './clients';
import { certThumbprint, hashSecret, newSecret, sha256Hex } from './crypto';
import { oauthError } from './oauth-error';
import { humanCaller } from './protocol';

type H = Record<string, string | string[] | undefined>;
type Meta = {
  tpp_name?: string; client_name?: string; redirect_uris?: string[]; scope?: string; token_endpoint_auth_method?: string;
  jwks?: { keys?: JWK[] }; jwks_uri?: string; tls_client_certificate?: string; id_verification_id?: string; grant_types?: string[];
};

const AUTH_METHODS = ['client_secret_basic', 'client_secret_post', 'private_key_jwt', 'tls_client_auth'];
const ALGS = ['ES256', 'PS256', 'RS256'];

const isLoopback = (u: URL) => u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1');
function validRedirects(uris: unknown): string[] {
  if (!Array.isArray(uris) || uris.length === 0 || uris.length > 10) throw oauthError(400, 'invalid_redirect_uri', 'one to ten redirect_uris are required');
  return uris.map((raw) => {
    let u: URL;
    try { u = new URL(String(raw)); } catch { throw oauthError(400, 'invalid_redirect_uri', `${String(raw)} is not an address`); }
    if (u.hash) throw oauthError(400, 'invalid_redirect_uri', 'a redirect address cannot have a fragment');
    if (u.protocol !== 'https:' && !isLoopback(u)) throw oauthError(400, 'invalid_redirect_uri', 'redirect addresses must be https, or http on a loopback host');
    return String(raw);
  });
}

function validScope(scope: string | undefined): string {
  const list = (scope ?? ALL_SANDBOX_SCOPES).split(/\s+/).filter(Boolean);
  if (list.length === 0 || list.some((s) => !SUPPORTED_SCOPES.includes(s))) throw oauthError(400, 'invalid_client_metadata', `scope must be some of: ${SUPPORTED_SCOPES.join(' ')}`);
  return list.join(' ');
}

async function validKey(jwk: JWK): Promise<JWK> {
  if (!jwk || typeof jwk !== 'object' || 'd' in jwk || 'k' in jwk) throw oauthError(400, 'invalid_client_metadata', 'register public keys only');
  const alg = jwk.alg && ALGS.includes(jwk.alg) ? jwk.alg : jwk.kty === 'EC' ? 'ES256' : 'RS256';
  try { await importJWK(jwk, alg); } catch { throw oauthError(400, 'invalid_client_metadata', 'the key is not a valid public JWK'); }
  if (!jwk.kid) throw oauthError(400, 'invalid_client_metadata', 'each key needs a kid');
  return { ...jwk, alg, use: 'sig' };
}

async function storeKey(db: PoolClient, client: Pick<Client, 'id' | 'org_id'>, jwk: JWK, userId: string | null) {
  const id = randomUUID();
  await db.query(
    `INSERT INTO oauth_client_keys (id, org_id, oauth_client_id, kid, alg, jwk, status) VALUES ($1, $2, $3, $4, $5, $6::jsonb, 'ACTIVE')`,
    [id, client.org_id, client.id, jwk.kid, jwk.alg, JSON.stringify(jwk)],
  );
  await db.query(
    `INSERT INTO oauth_client_key_status_log (status_log_id, org_id, client_key_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'ACTIVE', 'registered', $4)`,
    [randomUUID(), client.org_id, id, userId],
  );
}

const logClient = (db: PoolClient, orgId: string, clientRowId: string, from: string | null, to: string, reason: string, userId: string | null) =>
  db.query(
    `INSERT INTO oauth_client_status_log (status_log_id, org_id, oauth_client_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [randomUUID(), orgId, clientRowId, from, to, reason, userId],
  );

function publicView(c: Client) {
  return {
    client_id: c.client_id, client_name: c.tpp_name, redirect_uris: c.redirect_uris, scope: c.scope, grant_types: c.grant_types,
    response_types: c.response_types, token_endpoint_auth_method: c.token_endpoint_auth_method, jwks_uri: c.jwks_uri, status: c.status,
  };
}

/** RFC 7592: the registration access token returned at registration authorises management of that one client. */
async function managedClient(headers: H, clientId: string): Promise<Client> {
  const raw = String(headers.authorization ?? '');
  const client = await clientByPublicId(clientId);
  if (!raw.startsWith('Bearer ') || !client?.registration_access_token_hash || sha256Hex(raw.slice(7)) !== client.registration_access_token_hash || client.status === 'DELETED') {
    throw oauthError(401, 'invalid_token', 'a valid registration access token is required');
  }
  return client;
}

@Controller()
export class ClientsController {
  /** RFC 7591 dynamic registration, made by a signed-in member of the organisation that will own the client. */
  @Post('register')
  async register(@Body() body: Meta = {}, @Headers() headers: H = {}, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    if (!orgId || !userId || !humanCaller(headers)) throw new ForbiddenException({ error: 'session_required', detail: 'a client is registered by a signed-in member of its organisation' });
    const name = (body.client_name ?? body.tpp_name ?? '').trim();
    if (!name) throw oauthError(400, 'invalid_client_metadata', 'client_name is required');
    const redirects = validRedirects(body.redirect_uris);
    const scope = validScope(body.scope);
    const method = body.token_endpoint_auth_method ?? 'client_secret_basic';
    if (!AUTH_METHODS.includes(method)) throw oauthError(400, 'invalid_client_metadata', `token_endpoint_auth_method must be one of: ${AUTH_METHODS.join(', ')}`);
    const grants = body.grant_types ?? ['authorization_code', 'refresh_token'];
    if (grants.some((g) => !['authorization_code', 'refresh_token'].includes(g))) throw oauthError(400, 'invalid_client_metadata', 'grant_types may be authorization_code and refresh_token');
    let keys: JWK[] = [];
    let thumbprint: string | null = null;
    if (method === 'private_key_jwt') {
      if (!body.jwks?.keys?.length && !body.jwks_uri) throw oauthError(400, 'invalid_client_metadata', 'private_key_jwt needs jwks or jwks_uri');
      keys = await Promise.all((body.jwks?.keys ?? []).map(validKey));
    } else if (method === 'tls_client_auth') {
      thumbprint = body.tls_client_certificate ? certThumbprint(body.tls_client_certificate) : null;
      if (!thumbprint) throw oauthError(400, 'invalid_client_metadata', 'tls_client_auth needs tls_client_certificate (PEM)');
    }
    const digitalId = await this.checkDigitalId(body, orgId);
    const clientId = `tpp_${randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const secret = method.startsWith('client_secret') ? newSecret() : null;
    const regToken = newSecret();
    const rowId = randomUUID();
    await inTransaction(async (db) => {
      await db.query(
        `INSERT INTO oauth_clients (id, org_id, client_id, client_secret_hash, tpp_name, redirect_uris, grant_types, scope, token_endpoint_auth_method, status, jwks_uri, tls_client_cert_thumbprint, registration_access_token_hash, client_metadata)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8, $9, 'PENDING', $10, $11, $12, $13::jsonb)`,
        [rowId, orgId, clientId, hashSecret(secret ?? newSecret()), name, JSON.stringify(redirects), JSON.stringify(grants), scope, method, body.jwks_uri ?? null, thumbprint, sha256Hex(regToken),
          JSON.stringify({ id_verification_id: body.id_verification_id ?? null, digital_id_check: digitalId })],
      );
      for (const k of keys) await storeKey(db, { id: rowId, org_id: orgId }, k, userId);
      await logClient(db, orgId, rowId, null, 'PENDING', 'registered', userId);
    });
    await recordAuditEvent({ orgId, eventType: 'OAUTH_CLIENT_REGISTERED', resourceType: 'oauth_client', resourceId: rowId, payload: { client_id: clientId, method, scope } });
    return {
      client_id: clientId, ...(secret ? { client_secret: secret } : {}), client_id_issued_at: Math.floor(Date.now() / 1000),
      registration_access_token: regToken, registration_client_uri: `${ISSUER}/register/${clientId}`,
      client_name: name, redirect_uris: redirects, scope, grant_types: grants, response_types: ['code'], token_endpoint_auth_method: method,
      status: 'PENDING', pkce_required: true, digital_id_check: digitalId,
    };
  }

  @Get('register/:clientId')
  async read(@Param('clientId') clientId: string, @Headers() headers: H = {}) {
    return publicView(await managedClient(headers, clientId));
  }

  @Put('register/:clientId')
  async update(@Param('clientId') clientId: string, @Body() body: Meta = {}, @Headers() headers: H = {}) {
    const client = await managedClient(headers, clientId);
    const redirects = body.redirect_uris ? validRedirects(body.redirect_uris) : client.redirect_uris;
    const scope = body.scope ? validScope(body.scope) : client.scope;
    const granted = client.scope.split(' ');
    if (scope.split(' ').some((s) => !granted.includes(s))) throw oauthError(400, 'invalid_client_metadata', 'a client cannot widen its own scope; ask the platform');
    const name = (body.client_name ?? body.tpp_name ?? client.tpp_name).trim();
    await getPool().query(`UPDATE oauth_clients SET tpp_name = $3, redirect_uris = $4::jsonb, scope = $5 WHERE id = $1 AND org_id = $2`, [client.id, client.org_id, name, JSON.stringify(redirects), scope]);
    return publicView({ ...client, tpp_name: name, redirect_uris: redirects, scope });
  }

  @Delete('register/:clientId')
  @HttpCode(204)
  async remove(@Param('clientId') clientId: string, @Headers() headers: H = {}) {
    const client = await managedClient(headers, clientId);
    await inTransaction(async (db) => {
      await db.query(`UPDATE oauth_clients SET status = 'DELETED', deleted_at = now() WHERE id = $1 AND org_id = $2`, [client.id, client.org_id]);
      await logClient(db, client.org_id, client.id, client.status, 'DELETED', 'deleted by its owner through the registration endpoint', null);
    });
    await recordAuditEvent({ orgId: client.org_id, eventType: 'OAUTH_CLIENT_DELETED', resourceType: 'oauth_client', resourceId: client.id, payload: { client_id: client.client_id } });
  }

  /** The organisation's clients, never with secrets. */
  @Get('clients')
  async list(@Headers('x-org-id') orgId?: string) {
    if (!orgId) throw new ForbiddenException({ error: 'session_required' });
    const { rows } = await getPool().query(
      `SELECT c.id, c.client_id, c.tpp_name, c.redirect_uris, c.scope, c.token_endpoint_auth_method, c.status, c.registered_at,
              (SELECT count(*)::int FROM oauth_client_keys k WHERE k.org_id = c.org_id AND k.oauth_client_id = c.id AND k.status = 'ACTIVE' AND k.deleted_at IS NULL) AS active_keys
       FROM oauth_clients c WHERE c.org_id = $1 AND c.deleted_at IS NULL ORDER BY c.registered_at DESC LIMIT 200`,
      [orgId],
    );
    return { clients: rows };
  }

  /**
   * What a participant needs to point its own application at this sandbox: the endpoints and scopes of the client it registered.
   * It holds no secret and creates nothing, so rehearsal runs the same flow a live bank would see (PAR, approval, PKCE token exchange,
   * then the account, payment, funds and payee services). A client usable only once the platform has activated it.
   */
  @Get('clients/:clientId/participant-profile')
  async participantProfile(@Param('clientId') clientId: string, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const client = await this.owned(clientId, orgId);
    await recordAuditEvent({ orgId: client.org_id, eventType: 'PARTICIPANT_PROFILE_READ', resourceType: 'oauth_client', resourceId: client.id, payload: { client_id: client.client_id, user_id: userId ?? null } });
    return {
      profile_id: client.client_id, client_id: client.client_id, client_name: client.tpp_name, status: client.status, usable: client.status === 'ACTIVE',
      connection_mode: 'simulation', synthetic_data: true,
      scopes: client.scope.split(/\s+/).filter(Boolean), token_endpoint_auth_method: client.token_endpoint_auth_method, redirect_uris: client.redirect_uris,
      pkce_required: true, institutions: KNOWN_INSTITUTIONS,
      endpoints: {
        authorization_server: ISSUER, par: `${ISSUER}/par`, authorize: `${ISSUER}/authorize`, token: `${ISSUER}/token`, revoke: `${ISSUER}/revoke`,
        jwks: `${ISSUER}/jwks.json`, accounts: `${GATEWAY_BASE}/ais`, payments: `${GATEWAY_BASE}/pis`, funds: `${GATEWAY_BASE}/cof`, payee: `${GATEWAY_BASE}/cop`,
      },
      note: 'A simulation is rehearsal. It is not certification and not entry to a regulatory sandbox.',
    };
  }

  /** The platform decides which registered clients may call the token endpoint. */
  @Post('clients/:clientId/status')
  async setStatus(@Param('clientId') clientId: string, @Body() body: { status?: string; reason?: string }, @Headers('x-member-role') role?: string, @Headers('x-user-id') userId?: string) {
    if (!requirePlatformAdmin(role)) throw new ForbiddenException({ error: 'forbidden', detail: 'PLATFORM_ADMIN role required' });
    if (!body?.status || !['ACTIVE', 'SUSPENDED'].includes(body.status) || !body.reason?.trim()) throw new BadRequestException({ error: 'status_and_reason_required', allowed: ['ACTIVE', 'SUSPENDED'] });
    const client = await clientByPublicId(clientId);
    if (!client) throw new NotFoundException({ error: 'client_not_found' });
    await inTransaction(async (db) => {
      await db.query(`UPDATE oauth_clients SET status = $3 WHERE id = $1 AND org_id = $2`, [client.id, client.org_id, body.status]);
      await logClient(db, client.org_id, client.id, client.status, body.status as string, (body.reason as string).trim(), userId ?? null);
    });
    await recordAuditEvent({ orgId: client.org_id, eventType: 'OAUTH_CLIENT_STATUS_CHANGE', resourceType: 'oauth_client', resourceId: client.id, payload: { old_status: client.status, new_status: body.status, reason: body.reason } });
    return { client_id: client.client_id, status: body.status };
  }

  /** The owning organisation adds a public key for private_key_jwt. */
  @Post('clients/:clientId/keys')
  async addKey(@Param('clientId') clientId: string, @Body() body: { jwk?: JWK }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const client = await this.owned(clientId, orgId);
    const jwk = await validKey(body?.jwk as JWK);
    await inTransaction((db) => storeKey(db, client, jwk, userId ?? null));
    return { client_id: client.client_id, kid: jwk.kid, status: 'ACTIVE' };
  }

  @Delete('clients/:clientId/keys/:kid')
  async revokeKey(@Param('clientId') clientId: string, @Param('kid') kid: string, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const client = await this.owned(clientId, orgId);
    await inTransaction(async (db) => {
      const r = await db.query(`UPDATE oauth_client_keys SET status = 'REVOKED', updated_at = now() WHERE org_id = $1 AND oauth_client_id = $2 AND kid = $3 AND status = 'ACTIVE' AND deleted_at IS NULL RETURNING id`, [client.org_id, client.id, kid]);
      if (r.rowCount === 0) throw new NotFoundException({ error: 'key_not_found' });
      await db.query(
        `INSERT INTO oauth_client_key_status_log (status_log_id, org_id, client_key_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, 'ACTIVE', 'REVOKED', 'revoked by the owner', $4)`,
        [randomUUID(), client.org_id, r.rows[0].id, userId ?? null],
      );
    });
    return { client_id: client.client_id, kid, status: 'REVOKED' };
  }

  private async owned(clientId: string, orgId?: string): Promise<Client> {
    const client = await clientByPublicId(clientId);
    if (!orgId || !client || client.org_id !== orgId) throw new NotFoundException({ error: 'client_not_found' });
    return client;
  }

  private async checkDigitalId(body: Meta, orgId: string): Promise<Record<string, unknown> | null> {
    if (!DIGITAL_ID_REQUIRED && !body.id_verification_id) return null;
    if (!body.id_verification_id) throw oauthError(400, 'id_verification_id_required', 'registration needs a VERIFIED digital-id verification when DIGITAL_ID_REQUIRED=1');
    let data: { status?: string; error?: string };
    try {
      const r = await serviceFetch(`${UPSTREAM.digitalId}/verifications/${body.id_verification_id}/check`, { headers: { 'x-org-id': orgId, 'x-requester-ref': 'tpp-register' } });
      data = (await r.json()) as typeof data;
      if (!r.ok || data.error) throw oauthError(400, 'digital_id_verification_not_found');
    } catch (e) {
      if (e instanceof Error && 'getStatus' in e) throw e;
      throw oauthError(502, 'digital_id_upstream_unavailable', e instanceof Error ? e.message : String(e));
    }
    if (data.status !== 'VERIFIED') throw oauthError(400, 'digital_id_not_verified', undefined, { status: data.status });
    return data as Record<string, unknown>;
  }
}
