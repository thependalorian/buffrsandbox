import { createLocalJWKSet, decodeProtectedHeader, jwtVerify, type JWK, type JWTPayload } from 'jose';
import { safeFetchText } from '@buffrsandbox/auth';
import { getPool } from '@buffrsandbox/db';
import { ISSUER, TRUST_CLIENT_CERT_HEADER } from './config';
import { certThumbprint, sameThumbprint, verifySecret } from './crypto';
import { invalidClient } from './oauth-error';

export type Client = {
  id: string;
  org_id: string;
  client_id: string;
  client_secret_hash: string;
  tpp_name: string;
  redirect_uris: string[];
  grant_types: string[];
  response_types: string[];
  scope: string;
  token_endpoint_auth_method: string;
  status: string;
  jwks_uri: string | null;
  tls_client_cert_thumbprint: string | null;
  registration_access_token_hash: string | null;
};

type Req = { headers: Record<string, string | string[] | undefined>; body?: Record<string, unknown> };

const COLUMNS = `id, org_id, client_id, client_secret_hash, tpp_name, redirect_uris, grant_types, response_types, scope,
                 token_endpoint_auth_method, status, jwks_uri, tls_client_cert_thumbprint, registration_access_token_hash`;

export async function clientByPublicId(clientId: string): Promise<Client | null> {
  const { rows } = await getPool().query(`SELECT ${COLUMNS} FROM oauth_clients WHERE client_id = $1 AND deleted_at IS NULL`, [clientId]);
  return (rows[0] as Client | undefined) ?? null;
}

export async function clientByRowId(id: string, orgId: string): Promise<Client | null> {
  const { rows } = await getPool().query(`SELECT ${COLUMNS} FROM oauth_clients WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, orgId]);
  return (rows[0] as Client | undefined) ?? null;
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** jti values already seen, for replay protection of client assertions. Per instance; a cluster needs a shared store (shortcut: one instance in the sandbox). */
const seenJti = new Map<string, number>();
function remember(jti: string, expiresMs: number): boolean {
  const now = Date.now();
  for (const [k, exp] of seenJti) if (exp < now) seenJti.delete(k);
  if (seenJti.has(jti)) return false;
  seenJti.set(jti, expiresMs);
  return true;
}

const jwksCache = new Map<string, { keys: JWK[]; fetchedAt: number }>();
async function remoteKeys(uri: string): Promise<JWK[]> {
  const hit = jwksCache.get(uri);
  if (hit && Date.now() - hit.fetchedAt < 5 * 60_000) return hit.keys;
  const r = await safeFetchText(uri, { maxBytes: 64 * 1024 });
  const keys = (JSON.parse(r.text) as { keys?: JWK[] }).keys ?? [];
  jwksCache.set(uri, { keys, fetchedAt: Date.now() });
  return keys;
}

async function clientKeys(client: Client, kid: string | undefined): Promise<JWK[]> {
  const { rows } = await getPool().query(
    `SELECT jwk FROM oauth_client_keys WHERE org_id = $1 AND oauth_client_id = $2 AND status = 'ACTIVE' AND deleted_at IS NULL
       AND (expires_at IS NULL OR expires_at > now()) AND ($3::text IS NULL OR kid = $3)`,
    [client.org_id, client.id, kid ?? null],
  );
  const stored = rows.map((r) => r.jwk as JWK);
  if (stored.length > 0 || !client.jwks_uri) return stored;
  return (await remoteKeys(client.jwks_uri)).filter((k) => !kid || k.kid === kid);
}

async function verifyAssertion(client: Client, assertion: string, audiences: string[]): Promise<void> {
  let kid: string | undefined;
  try { kid = decodeProtectedHeader(assertion).kid; } catch { throw invalidClient('client_assertion is not a JWT'); }
  const keys = await clientKeys(client, kid);
  if (keys.length === 0) throw invalidClient('no registered key matches the assertion');
  let payload: JWTPayload;
  try {
    ({ payload } = await jwtVerify(assertion, createLocalJWKSet({ keys }), {
      issuer: client.client_id, subject: client.client_id, audience: audiences,
      algorithms: ['ES256', 'PS256', 'RS256'], clockTolerance: 30,
    }));
  } catch (e) {
    throw invalidClient(`client_assertion rejected: ${e instanceof Error ? e.message : 'invalid'}`);
  }
  const expMs = (payload.exp ?? Math.floor(Date.now() / 1000) + 60) * 1000;
  if (!payload.jti || expMs - Date.now() > 10 * 60_000 || !remember(`${client.id}:${payload.jti}`, expMs)) {
    throw invalidClient('client_assertion needs a unique jti and a lifetime of at most ten minutes');
  }
}

/**
 * Authenticates the caller of a client endpoint (RFC 6749 section 2.3, RFC 7523, RFC 8705). The method the client registered
 * is the only one accepted for it. A client that is not ACTIVE is refused, whichever method it uses.
 */
export async function authenticateClient(req: Req, endpoint: string): Promise<Client> {
  const body = req.body ?? {};
  const basic = first(req.headers.authorization);
  let clientId = typeof body.client_id === 'string' ? body.client_id : undefined;
  let secret = typeof body.client_secret === 'string' ? body.client_secret : undefined;
  let method: string;
  if (basic?.startsWith('Basic ')) {
    const [id, ...rest] = Buffer.from(basic.slice(6), 'base64').toString('utf8').split(':');
    clientId = decodeURIComponent(id || '');
    secret = decodeURIComponent(rest.join(':'));
    method = 'client_secret_basic';
  } else if (typeof body.client_assertion === 'string') {
    if (body.client_assertion_type !== 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer') throw invalidClient('unsupported client_assertion_type');
    try { clientId = (JSON.parse(Buffer.from(body.client_assertion.split('.')[1] ?? '', 'base64url').toString()) as { iss?: string }).iss ?? clientId; } catch { /* rejected below */ }
    method = 'private_key_jwt';
  } else if (secret !== undefined) {
    method = 'client_secret_post';
  } else if (TRUST_CLIENT_CERT_HEADER && first(req.headers['x-client-cert'])) {
    method = 'tls_client_auth';
  } else {
    throw invalidClient('client authentication is required');
  }
  if (!clientId) throw invalidClient('client_id is missing');
  const client = await clientByPublicId(clientId);
  if (!client) throw invalidClient('unknown client');
  if (client.token_endpoint_auth_method !== method) throw invalidClient(`this client authenticates with ${client.token_endpoint_auth_method}`);
  if (method === 'client_secret_basic' || method === 'client_secret_post') {
    if (!secret || !verifySecret(secret, client.client_secret_hash)) throw invalidClient('wrong client secret');
  } else if (method === 'private_key_jwt') {
    await verifyAssertion(client, body.client_assertion as string, [ISSUER, endpoint]);
  } else {
    const given = certThumbprint(first(req.headers['x-client-cert']) as string);
    if (!given || !client.tls_client_cert_thumbprint || !sameThumbprint(given, client.tls_client_cert_thumbprint)) throw invalidClient('client certificate does not match the registration');
  }
  if (client.status !== 'ACTIVE') throw invalidClient(`client is ${client.status.toLowerCase()}, not active`);
  return client;
}

/** The certificate thumbprint a token should be bound to, when the caller presented one through the trusted terminator. */
export function presentedThumbprint(headers: Req['headers']): string | null {
  const raw = first(headers['x-client-cert']);
  return TRUST_CLIENT_CERT_HEADER && raw ? certThumbprint(raw) : null;
}

export function isAllowedRedirectUri(uri: string, registered: string[]): boolean {
  return registered.includes(uri);
}
