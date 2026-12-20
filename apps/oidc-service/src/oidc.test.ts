import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { createLocalJWKSet, exportJWK, generateKeyPair, jwtVerify, SignJWT } from 'jose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * The authorization server end to end, against the real consent, key-management, regulatory-status, audit and identity services.
 * No header trust: the OAuth endpoints are open to the tenant middleware by design and authenticate with client credentials.
 * The master keys are fixed so the signing key created by an earlier run still decrypts.
 */
const ROOT = join(process.cwd(), '../..');
const SERVICE_TOKEN = `test-${randomBytes(16).toString('hex')}`;
const pool = getPool();
const stack = new Stack(
  ROOT,
  [
    { name: 'identity-service' }, { name: 'consent-service' }, { name: 'regulatory-status-service' },
    { name: 'audit-service' }, { name: 'key-management-service' }, { name: 'oidc-service' },
  ],
  {
    MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    KMS_MASTER_KEY: Buffer.alloc(32, 7).toString('base64'),
    KMS_AUDIT_MASTER_KEY: Buffer.alloc(32, 9).toString('base64'),
    SANDBOX_SERVICE_TOKEN: SERVICE_TOKEN,
    UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
    UPSTREAM_REGULATORY_STATUS: 'http://127.0.0.1:{regulatory-status-service}',
    UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
    UPSTREAM_CONSENTS: 'http://127.0.0.1:{consent-service}',
    UPSTREAM_KEYS: 'http://127.0.0.1:{key-management-service}',
    UPSTREAM_OIDC: 'http://127.0.0.1:{oidc-service}',
    OIDC_ISSUER: 'http://oidc.test',
  },
);
const fx = new Fixtures(pool, stack);
const OIDC = 'oidc-service';
const CM = 'consent-service';
const REDIRECT = 'http://localhost:3000/callback';
const basic = (id: string, secret: string) => ({ authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}` });
const DEMO = basic('sandbox_client_demo', 'sandbox_secret_demo_123');
const svc = { 'x-service-token': SERVICE_TOKEN, 'x-org-id': 'a0000000-0000-4000-8000-000000000001' };
const challengeOf = (v: string) => createHash('sha256').update(v).digest('base64url');
let customer: TestUser; let custOrg: string; let admin: TestUser;

beforeAll(async () => {
  await stack.start();
  custOrg = await fx.org('cust');
  customer = await fx.user('cust', 'INNOVATOR_USER', custOrg);
  admin = await fx.user('admin', 'PLATFORM_ADMIN', custOrg);
  await fx.login(customer);
  await fx.login(admin);
  await fx.enrolAndVerify(admin);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const custCall = (path: string, body: unknown = {}) => stack.call(OIDC, 'POST', path, { token: customer.token, headers: { 'x-org-id': custOrg }, body });

/** PAR, authorize, approve: returns the code and what is needed to redeem it. */
async function grant(opts: { scope?: string; nonce?: string; headers?: Record<string, string>; sca?: object } = {}) {
  const verifier = randomBytes(32).toString('base64url');
  const par = await stack.call(OIDC, 'POST', '/par', {
    headers: DEMO,
    body: { redirect_uri: REDIRECT, code_challenge: challengeOf(verifier), scope: opts.scope ?? 'openid banking:accounts.basic.read', state: 's1', nonce: opts.nonce ?? 'n-1' },
  });
  expect(par.status, JSON.stringify(par.json)).toBe(201);
  const auth = await stack.call(OIDC, 'GET', `/authorize?request_uri=${encodeURIComponent(par.json.request_uri)}&institution_code=BW`, { headers: opts.headers });
  expect(auth.status, JSON.stringify(auth.json)).toBe(200);
  const consentId = auth.json.consent_id as string;
  const ok = await custCall(`/consents/${consentId}/authorize`, { sca: opts.sca ?? { method: 'SIMULATED_PUSH', approve: true } });
  return { verifier, consentId, auth, ok, par };
}
const redeem = (g: { verifier: string; ok: { json: any } }, extra: Record<string, unknown> = {}, headers = DEMO) =>
  stack.call(OIDC, 'POST', '/token', { headers, body: { grant_type: 'authorization_code', code: g.ok.json.code, code_verifier: g.verifier, redirect_uri: REDIRECT, ...extra } });
const introspect = (token: string) => stack.call(OIDC, 'GET', '/introspect', { headers: { ...svc, authorization: `Bearer ${token}` } });
const statusOf = async (id: string) => (await pool.query(`SELECT status FROM consent_records WHERE id = $1`, [id])).rows[0].status as string;

describe('discovery and keys', () => {
  it('publishes the endpoints it implements and an ES256 key set', async () => {
    const d = await stack.call(OIDC, 'GET', '/.well-known/openid-configuration');
    expect(d.status).toBe(200);
    expect(d.json.issuer).toBe('http://oidc.test');
    expect(d.json.token_endpoint).toBe('http://oidc.test/token');
    expect(d.json.code_challenge_methods_supported).toEqual(['S256']);
    expect(d.json.require_pushed_authorization_requests).toBe(true);
    const k = await stack.call(OIDC, 'GET', '/jwks.json');
    expect(k.json.keys.length).toBeGreaterThan(0);
    expect(k.json.keys[0]).toMatchObject({ kty: 'EC', alg: 'ES256', use: 'sig' });
    expect(k.json.keys[0].d).toBeUndefined();
    const stored = (await pool.query(`SELECT private_key_ciphertext FROM oauth_signing_keys WHERE status = 'ACTIVE' AND deleted_at IS NULL LIMIT 1`)).rows[0];
    expect(stored.private_key_ciphertext).toMatch(/^kv\d+\./);
  });
});

describe('authorization code flow with PKCE, ID token and rotating refresh tokens', () => {
  it('runs PAR, authorize, approval with strong customer authentication, token, introspection and userinfo', async () => {
    const g = await grant({ nonce: 'abc-123' });
    expect(g.auth.json).toMatchObject({ status: 'AWAITING_AUTHORIZATION', institution_code: 'BW', client: { client_id: 'sandbox_client_demo' } });
    expect(g.auth.json.scopes.map((s: { scope: string }) => s.scope)).toContain('banking:accounts.basic.read');
    expect(g.ok.status, JSON.stringify(g.ok.json)).toBe(201);
    expect(g.ok.json).toMatchObject({ status: 'AUTHORIZED', state: 's1', iss: 'http://oidc.test', sca_method_code: 'SIMULATED_PUSH' });
    const consent = (await pool.query(`SELECT status, user_id, sca_method_code, sca_verified_at, expires_at FROM consent_records WHERE id = $1`, [g.consentId])).rows[0];
    expect(consent).toMatchObject({ status: 'AUTHORIZED', user_id: customer.id, sca_method_code: 'SIMULATED_PUSH' });
    expect(consent.sca_verified_at).not.toBeNull();
    expect(consent.expires_at.getTime() - Date.now()).toBeLessThanOrEqual(180 * 86_400_000);
    expect(consent.expires_at.getTime() - Date.now()).toBeGreaterThan(179 * 86_400_000);
    expect(g.auth.json.consent_valid_days).toBe(180);
    const tok = await redeem(g);
    expect(tok.status, JSON.stringify(tok.json)).toBe(200);
    expect(tok.json).toMatchObject({ token_type: 'Bearer', expires_in: 900, consent_id: g.consentId });
    const stored = await pool.query(`SELECT token_hash FROM oauth_access_tokens WHERE consent_id = $1`, [g.consentId]);
    expect(stored.rows[0].token_hash).toBe(createHash('sha256').update(tok.json.access_token).digest('hex'));
    const keys = createLocalJWKSet((await stack.call(OIDC, 'GET', '/jwks.json')).json);
    const { payload } = await jwtVerify(tok.json.id_token, keys, { issuer: 'http://oidc.test', audience: 'sandbox_client_demo' });
    expect(payload).toMatchObject({ sub: customer.id, nonce: 'abc-123', acr: 'urn:buffr:acr:sca' });
    const info = await introspect(tok.json.access_token);
    expect(info.json).toMatchObject({ active: true, consent_id: g.consentId, institution_code: 'BW', client_id: 'sandbox_client_demo' });
    const ui = await stack.call(OIDC, 'GET', '/userinfo', { headers: { authorization: `Bearer ${tok.json.access_token}` } });
    expect(ui.json.sub).toBe(customer.id);
  });

  it('refuses the same code twice and ends what the first use created', async () => {
    const g = await grant();
    const first = await redeem(g);
    expect(first.status).toBe(200);
    const second = await redeem(g);
    expect(second.status).toBe(400);
    expect(second.json.error).toBe('invalid_grant');
    expect((await introspect(first.json.access_token)).json.active).toBe(false);
    expect((await stack.call(OIDC, 'POST', '/token', { headers: DEMO, body: { grant_type: 'refresh_token', refresh_token: first.json.refresh_token } })).status).toBe(400);
  });

  it('checks the verifier, the redirect address and the client', async () => {
    const g = await grant();
    expect((await redeem(g, { code_verifier: randomBytes(32).toString('base64url') })).json.error).toBe('invalid_grant');
    const g2 = await grant();
    expect((await redeem(g2, { redirect_uri: 'http://localhost:3000/other' })).json.error).toBe('invalid_grant');
    const g3 = await grant();
    expect((await redeem(g3, {}, basic('sandbox_client_demo', 'wrong-secret'))).status).toBe(401);
    expect((await stack.call(OIDC, 'POST', '/token', { body: { grant_type: 'authorization_code', code: g3.ok.json.code, code_verifier: g3.verifier, redirect_uri: REDIRECT } })).status).toBe(401);
  });

  it('rotates the refresh token, and a replay of the old one revokes the grant and the consent', async () => {
    const g = await grant();
    const t1 = (await redeem(g)).json;
    const r = await stack.call(OIDC, 'POST', '/token', { headers: DEMO, body: { grant_type: 'refresh_token', refresh_token: t1.refresh_token } });
    expect(r.status, JSON.stringify(r.json)).toBe(200);
    expect(r.json.refresh_token).not.toBe(t1.refresh_token);
    expect((await introspect(r.json.access_token)).json.active).toBe(true);
    const states = (await pool.query(`SELECT status FROM oauth_refresh_tokens WHERE consent_id = $1 ORDER BY created_at`, [g.consentId])).rows.map((x) => x.status);
    expect(states).toEqual(['ROTATED', 'ACTIVE']);
    const replay = await stack.call(OIDC, 'POST', '/token', { headers: DEMO, body: { grant_type: 'refresh_token', refresh_token: t1.refresh_token } });
    expect(replay.status).toBe(400);
    expect(replay.json.error).toBe('invalid_grant');
    expect((await introspect(r.json.access_token)).json.active).toBe(false);
    expect(await statusOf(g.consentId)).toBe('REVOKED');
    expect((await pool.query(`SELECT count(*)::int AS n FROM oauth_refresh_tokens WHERE consent_id = $1 AND status = 'ACTIVE'`, [g.consentId])).rows[0].n).toBe(0);
    expect((await pool.query(`SELECT count(*)::int AS n FROM audit_events WHERE event_type = 'OAUTH_TOKEN_REUSE' AND payload->>'consent_id' = $1`, [g.consentId])).rows[0].n).toBe(1);
  });

  it('cannot narrow-then-widen: a refresh may ask for less scope, never more', async () => {
    const g = await grant({ scope: 'banking:accounts.basic.read banking:payments.read' });
    const t = (await redeem(g)).json;
    const wider = await stack.call(OIDC, 'POST', '/token', { headers: DEMO, body: { grant_type: 'refresh_token', refresh_token: t.refresh_token, scope: 'banking:payments.write' } });
    expect(wider.status).toBe(400);
  });

  it('revokes a token on request', async () => {
    const g = await grant();
    const t = (await redeem(g)).json;
    expect((await stack.call(OIDC, 'POST', '/revoke', { headers: DEMO, body: { token: t.access_token } })).status).toBe(200);
    expect((await introspect(t.access_token)).json.active).toBe(false);
    expect((await stack.call(OIDC, 'POST', '/revoke', { headers: DEMO, body: { token: t.refresh_token } })).status).toBe(200);
    expect((await stack.call(OIDC, 'POST', '/token', { headers: DEMO, body: { grant_type: 'refresh_token', refresh_token: t.refresh_token } })).status).toBe(400);
  });

  it('ends every grant when the customer revokes the consent', async () => {
    const g = await grant();
    const t = (await redeem(g)).json;
    const mine = await stack.call(CM, 'GET', '/ob-consents', { token: customer.token, headers: { 'x-org-id': custOrg } });
    expect(mine.json.consents.some((c: { id: string }) => c.id === g.consentId)).toBe(true);
    const rev = await stack.call(CM, 'POST', `/ob-consents/${g.consentId}/revoke`, { token: customer.token, headers: { 'x-org-id': custOrg }, body: { reason: 'no longer needed' } });
    expect(rev.status, JSON.stringify(rev.json)).toBe(201);
    expect(rev.json).toMatchObject({ status: 'REVOKED', tokens_ended: true });
    expect((await introspect(t.access_token)).json.active).toBe(false);
    expect((await stack.call(OIDC, 'POST', '/token', { headers: DEMO, body: { grant_type: 'refresh_token', refresh_token: t.refresh_token } })).status).toBe(400);
    const other = await fx.user('other', 'INNOVATOR_USER', custOrg);
    await fx.login(other);
    expect((await stack.call(CM, 'POST', `/ob-consents/${g.consentId}/revoke`, { token: other.token, headers: { 'x-org-id': custOrg }, body: {} })).status).toBe(404);
  });
});

describe('who may do what', () => {
  it('requires client authentication at the endpoints a third party calls', async () => {
    expect((await stack.call(OIDC, 'POST', '/par', { body: { redirect_uri: REDIRECT, code_challenge: challengeOf('x'.repeat(43)) } })).status).toBe(401);
    expect((await stack.call(OIDC, 'POST', '/revoke', { body: { token: 'x' } })).status).toBe(401);
    expect((await stack.call(OIDC, 'GET', '/userinfo', {})).status).toBe(401);
  });

  it('accepts only registered redirect addresses and S256 challenges', async () => {
    const bad = await stack.call(OIDC, 'POST', '/par', { headers: DEMO, body: { redirect_uri: 'https://evil.example/cb', code_challenge: challengeOf('y'.repeat(43)) } });
    expect(bad.status).toBe(400);
    expect(bad.json.error).toBe('invalid_redirect_uri');
    const plain = await stack.call(OIDC, 'POST', '/par', { headers: DEMO, body: { redirect_uri: REDIRECT, code_challenge: challengeOf('z'.repeat(43)), code_challenge_method: 'plain' } });
    expect(plain.status).toBe(400);
    const wide = await stack.call(OIDC, 'POST', '/par', { headers: DEMO, body: { redirect_uri: REDIRECT, code_challenge: challengeOf('z'.repeat(43)), scope: 'admin:everything' } });
    expect(wide.json.error).toBe('invalid_scope');
  });

  it('does not let a request_uri be used twice, and approval needs a customer session and strong authentication', async () => {
    const verifier = randomBytes(32).toString('base64url');
    const par = await stack.call(OIDC, 'POST', '/par', { headers: DEMO, body: { redirect_uri: REDIRECT, code_challenge: challengeOf(verifier) } });
    const uri = encodeURIComponent(par.json.request_uri);
    const first = await stack.call(OIDC, 'GET', `/authorize?request_uri=${uri}&institution_code=FNB`);
    expect(first.status).toBe(200);
    expect((await stack.call(OIDC, 'GET', `/authorize?request_uri=${uri}&institution_code=FNB`)).status).toBe(400);
    const id = first.json.consent_id;
    expect((await stack.call(OIDC, 'POST', `/consents/${id}/authorize`, { body: { sca: { method: 'SIMULATED_PUSH', approve: true } } })).status).toBe(401);
    expect((await stack.call(OIDC, 'POST', `/consents/${id}/authorize`, { headers: svc, body: { sca: { method: 'SIMULATED_PUSH', approve: true } } })).status).toBe(403);
    expect((await custCall(`/consents/${id}/authorize`, { sca: { method: 'SIMULATED_PUSH' } })).status).toBe(403);
    expect((await custCall(`/consents/${id}/authorize`, { sca: { method: 'SESSION_MFA' } })).json.error).toBe('sca_required');
    expect((await custCall(`/consents/${id}/authorize`, {})).status).toBe(400);
    const rej = await custCall(`/consents/${id}/reject`, { reason: 'not mine' });
    expect(rej.json).toMatchObject({ status: 'REJECTED', error: 'access_denied' });
  });

  it('keeps the consent-service open banking routes for services only', async () => {
    expect((await stack.call(CM, 'POST', '/internal/ob-consents', { token: customer.token, headers: { 'x-org-id': custOrg }, body: { oauth_client_id: randomUUID(), institution_code: 'BW', scopes: ['x'] } })).status).toBe(403);
    expect((await stack.call(CM, 'GET', `/internal/ob-consents/${randomUUID()}`, { token: customer.token, headers: { 'x-org-id': custOrg } })).status).toBe(403);
  });

  it('refuses a consent change that cannot be audited', async () => {
    const verifier = randomBytes(32).toString('base64url');
    const par = await stack.call(OIDC, 'POST', '/par', { headers: DEMO, body: { redirect_uri: REDIRECT, code_challenge: challengeOf(verifier) } });
    const auth = await stack.call(OIDC, 'GET', `/authorize?request_uri=${encodeURIComponent(par.json.request_uri)}&institution_code=SB`);
    const dead = new Stack(ROOT, [{ name: 'consent-service' }], {
      SANDBOX_SERVICE_TOKEN: SERVICE_TOKEN,
      UPSTREAM_IDENTITY: `http://127.0.0.1:${stack.port('identity-service')}`,
      UPSTREAM_AUDIT: 'http://127.0.0.1:1',
    });
    await dead.start();
    try {
      const refused = await dead.call(CM, 'POST', `/internal/ob-consents/${auth.json.consent_id}/authorize`, {
        headers: svc, body: { user_id: customer.id, sca_method_code: 'SIMULATED_PUSH', sca_verified_at: new Date().toISOString() },
      });
      expect(refused.status).toBe(503);
      expect(refused.json.error).toBe('audit_unavailable');
      expect(await statusOf(auth.json.consent_id)).toBe('AWAITING_AUTHORIZATION');
    } finally {
      dead.stop();
    }
  }, 120_000);
});

describe('dynamic client registration', () => {
  it('registers a client that authenticates with a signed assertion, once the platform activates it', async () => {
    const { publicKey, privateKey } = await generateKeyPair('ES256');
    const jwk = { ...(await exportJWK(publicKey)), kid: `k-${fx.runId}` };
    const reg = await custCall('/register', { client_name: `Test TPP ${fx.runId}`, redirect_uris: ['https://tpp.example/cb'], token_endpoint_auth_method: 'private_key_jwt', jwks: { keys: [jwk] }, scope: 'openid banking:accounts.basic.read' });
    expect(reg.status, JSON.stringify(reg.json)).toBe(201);
    expect(reg.json).toMatchObject({ status: 'PENDING', token_endpoint_auth_method: 'private_key_jwt' });
    expect(reg.json.client_secret).toBeUndefined();
    const id = reg.json.client_id as string;
    const assertion = (jti = randomUUID()) => new SignJWT({}).setProtectedHeader({ alg: 'ES256', kid: jwk.kid }).setIssuer(id).setSubject(id).setAudience('http://oidc.test/token').setJti(jti).setIssuedAt().setExpirationTime('2m').sign(privateKey);
    const attempt = async (jti?: string) => stack.call(OIDC, 'POST', '/token', { body: { grant_type: 'authorization_code', client_assertion_type: 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer', client_assertion: await assertion(jti), code: 'x', code_verifier: 'v'.repeat(43), redirect_uri: 'https://tpp.example/cb' } });
    const pending = await attempt();
    expect(pending.status).toBe(401);
    expect(pending.json.error_description).toMatch(/pending/);
    expect((await stack.call(OIDC, 'POST', `/clients/${id}/status`, { token: customer.token, headers: { 'x-org-id': custOrg }, body: { status: 'ACTIVE', reason: 'test' } })).status).toBe(403);
    const row = (await pool.query(`SELECT id FROM oauth_clients WHERE client_id = $1`, [id])).rows[0];
    await pool.query(`UPDATE oauth_clients SET status = 'ACTIVE' WHERE id = $1`, [row.id]);
    const jti = randomUUID();
    const active = await attempt(jti);
    expect(active.status).toBe(400); // authenticated; the made-up code is what is refused
    expect(active.json.error).toBe('invalid_grant');
    const replayed = await attempt(jti);
    expect(replayed.status).toBe(401);
    expect(replayed.json.error_description).toMatch(/jti/);
    const impostor = await generateKeyPair('ES256');
    const forged = await new SignJWT({}).setProtectedHeader({ alg: 'ES256', kid: jwk.kid }).setIssuer(id).setSubject(id).setAudience('http://oidc.test/token').setJti(randomUUID()).setExpirationTime('2m').sign(impostor.privateKey);
    expect((await stack.call(OIDC, 'POST', '/token', { body: { grant_type: 'refresh_token', refresh_token: 'x', client_assertion_type: 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer', client_assertion: forged } })).status).toBe(401);
    const logs = (await pool.query(`SELECT new_status FROM oauth_client_status_log WHERE oauth_client_id = $1 ORDER BY changed_at`, [row.id])).rows.map((x) => x.new_status);
    expect(logs[0]).toBe('PENDING');
  });

  it('lets the registration access token read, change and delete only its own client', async () => {
    const reg = await custCall('/register', { client_name: `Managed ${fx.runId}`, redirect_uris: ['http://127.0.0.1:4000/cb'] });
    expect(reg.status).toBe(201);
    expect(reg.json.client_secret).toBeTruthy();
    const mgmt = { authorization: `Bearer ${reg.json.registration_access_token}` };
    const uri = `/register/${reg.json.client_id}`;
    expect((await stack.call(OIDC, 'GET', uri, {})).status).toBe(401);
    expect((await stack.call(OIDC, 'GET', uri, { headers: mgmt })).json.client_name).toBe(`Managed ${fx.runId}`);
    const upd = await stack.call(OIDC, 'PUT', uri, { headers: mgmt, body: { redirect_uris: ['https://app.example/cb'] } });
    expect(upd.json.redirect_uris).toEqual(['https://app.example/cb']);
    expect((await stack.call(OIDC, 'PUT', uri, { headers: mgmt, body: { scope: 'openid' } })).status).toBe(400); // a client cannot widen itself
    expect((await stack.call(OIDC, 'PUT', uri, { headers: mgmt, body: { scope: 'banking:payments.read' } })).json.scope).toBe('banking:payments.read');
    const demoUri = '/register/sandbox_client_demo';
    expect((await stack.call(OIDC, 'GET', demoUri, { headers: mgmt })).status).toBe(401);
    expect((await stack.call(OIDC, 'DELETE', uri, { headers: mgmt })).status).toBe(204);
    expect((await stack.call(OIDC, 'GET', uri, { headers: mgmt })).status).toBe(401);
  });

  it('gives the owning organisation a participant profile with endpoints and no secret, and nobody else', async () => {
    const reg = await custCall('/register', { client_name: `Profile ${fx.runId}`, redirect_uris: ['https://tpp.example/cb'] });
    expect(reg.status).toBe(201);
    const id = reg.json.client_id as string;
    const mine = await stack.call(OIDC, 'GET', `/clients/${id}/participant-profile`, { token: customer.token, headers: { 'x-org-id': custOrg } });
    expect(mine.status, JSON.stringify(mine.json)).toBe(200);
    expect(mine.json).toMatchObject({ profile_id: id, client_id: id, status: 'PENDING', usable: false, connection_mode: 'simulation', synthetic_data: true, pkce_required: true });
    expect(mine.json.endpoints).toMatchObject({ token: 'http://oidc.test/token', par: 'http://oidc.test/par', accounts: expect.stringMatching(/\/ais$/), payments: expect.stringMatching(/\/pis$/), funds: expect.stringMatching(/\/cof$/), payee: expect.stringMatching(/\/cop$/) });
    expect(JSON.stringify(mine.json)).not.toMatch(/"client_secret"|registration_access_token|"api_key"/);
    expect(mine.json.client_secret).toBeUndefined();
    const otherOrg = await fx.org('other-profile');
    const other = await fx.user('other-profile', 'INNOVATOR_USER', otherOrg);
    await fx.login(other);
    expect((await stack.call(OIDC, 'GET', `/clients/${id}/participant-profile`, { token: other.token, headers: { 'x-org-id': otherOrg } })).status).toBe(404);
    expect((await stack.call(OIDC, 'GET', `/clients/${id}/participant-profile`, {})).status).toBe(401);
    const audit = await pool.query(`SELECT 1 FROM audit_events WHERE event_type = 'PARTICIPANT_PROFILE_READ' AND resource_id = (SELECT id::text FROM oauth_clients WHERE client_id = $1)`, [id]);
    expect(audit.rowCount).toBeGreaterThan(0);
  });

  it('rejects unsafe registrations', async () => {
    expect((await custCall('/register', { client_name: 'x', redirect_uris: ['http://tpp.example/cb'] })).status).toBe(400);
    expect((await custCall('/register', { client_name: 'x', redirect_uris: ['https://tpp.example/cb'], token_endpoint_auth_method: 'none' })).status).toBe(400);
    expect((await custCall('/register', { client_name: 'x', redirect_uris: ['https://tpp.example/cb'], scope: 'root' })).status).toBe(400);
    expect((await stack.call(OIDC, 'POST', '/register', { body: { client_name: 'x', redirect_uris: ['https://tpp.example/cb'] } })).status).toBe(401);
    const { privateKey } = await generateKeyPair('ES256', { extractable: true });
    const secretJwk = { ...(await exportJWK(privateKey)), kid: 'k' };
    expect((await custCall('/register', { client_name: 'x', redirect_uris: ['https://tpp.example/cb'], token_endpoint_auth_method: 'private_key_jwt', jwks: { keys: [secretJwk] } })).status).toBe(400);
  });
});

describe('receipts, plain-language texts and expiry', () => {
  const mine = (path: string, method = 'GET', body?: unknown) => stack.call(CM, method, path, { token: customer.token, headers: { 'x-org-id': custOrg }, body });

  it('issues a signed receipt at approval that the customer can fetch, verify and print', async () => {
    const g = await grant({ scope: 'openid banking:accounts.basic.read banking:payments.write' });
    expect(g.ok.json.receipt?.receipt_id).toBeTruthy();
    const r = await mine(`/ob-consents/${g.consentId}/receipt`);
    expect(r.status, JSON.stringify(r.json)).toBe(200);
    expect(r.json.body).toMatchObject({ consent_id: g.consentId, institution_code: 'BW', authentication: { method: 'SIMULATED_PUSH' }, third_party: { client_id: 'sandbox_client_demo' } });
    expect(r.json.body.permissions.map((p: { scope: string }) => p.scope)).toEqual(['banking:accounts.basic.read', 'banking:payments.write']);
    expect(r.json.signature).toMatch(/^kv\d+\./);
    expect(r.json.content_hash).toHaveLength(64);
    expect((await mine(`/ob-consents/${g.consentId}/receipt/verify`)).json).toMatchObject({ valid: true, hash_matches: true, signature_valid: true });
    const pdf = await fetch(`http://127.0.0.1:${stack.port(CM)}/ob-consents/${g.consentId}/receipt.pdf`, { headers: { authorization: `Bearer ${customer.token}`, 'x-org-id': custOrg } });
    expect(pdf.headers.get('content-type')).toBe('application/pdf');
    expect(Buffer.from(await pdf.arrayBuffer()).subarray(0, 5).toString()).toBe('%PDF-');
    // a receipt altered after signing no longer verifies
    await pool.query(`UPDATE consent_receipt_events SET body = jsonb_set(body, '{institution_code}', '"FNB"') WHERE id = $1`, [r.json.receipt_id]);
    expect((await mine(`/ob-consents/${g.consentId}/receipt/verify`)).json).toMatchObject({ valid: false, hash_matches: false });
    const other = await fx.user('rcpt', 'INNOVATOR_USER', custOrg);
    await fx.login(other);
    expect((await stack.call(CM, 'GET', `/ob-consents/${g.consentId}/receipt`, { token: other.token, headers: { 'x-org-id': custOrg } })).status).toBe(404);
  });

  it('accepts a fresh multi-factor check as strong customer authentication', async () => {
    const verifier = randomBytes(32).toString('base64url');
    const par = await stack.call(OIDC, 'POST', '/par', { headers: DEMO, body: { redirect_uri: REDIRECT, code_challenge: challengeOf(verifier), scope: 'sandbox:payee.verify' } });
    const auth = await stack.call(OIDC, 'GET', `/authorize?request_uri=${encodeURIComponent(par.json.request_uri)}&institution_code=NED`);
    const ok = await stack.call(OIDC, 'POST', `/consents/${auth.json.consent_id}/authorize`, { token: admin.token, headers: { 'x-org-id': custOrg }, body: { sca: { method: 'SESSION_MFA' } } });
    expect(ok.status, JSON.stringify(ok.json)).toBe(201);
    expect(ok.json.sca_method_code).toBe('SESSION_MFA');
    await fx.setMfaAge(admin, 30);
    const par2 = await stack.call(OIDC, 'POST', '/par', { headers: DEMO, body: { redirect_uri: REDIRECT, code_challenge: challengeOf(verifier), scope: 'sandbox:payee.verify' } });
    const auth2 = await stack.call(OIDC, 'GET', `/authorize?request_uri=${encodeURIComponent(par2.json.request_uri)}&institution_code=NED`);
    const stale = await stack.call(OIDC, 'POST', `/consents/${auth2.json.consent_id}/authorize`, { token: admin.token, headers: { 'x-org-id': custOrg }, body: { sca: { method: 'SESSION_MFA' } } });
    expect(stale.status).toBeGreaterThanOrEqual(401);
    expect(await statusOf(auth2.json.consent_id)).toBe('AWAITING_AUTHORIZATION');
  });

  it('shows a translation only after a named reviewer accepts it, and falls back to English until then', async () => {
    const scope = 'sandbox:payee.verify';
    const text = (locale: string) => stack.call(CM, 'GET', `/scope-texts?scopes=${encodeURIComponent(scope)}&locale=${locale}`, { token: customer.token, headers: { 'x-org-id': custOrg } });
    await pool.query(`UPDATE type_definition SET metadata = metadata || '{"review_status":"UNREVIEWED"}'::jsonb WHERE domain = 'consent_scope_text' AND code = $1`, [`${scope}/af`]);
    const before = (await text('af')).json.texts[0];
    expect(before).toMatchObject({ locale_requested: 'af', locale_served: 'en', fallback: true });
    expect((await text('xx')).json.texts[0].locale_served).toBe('en');
    const asCustomerReview = await stack.call(CM, 'POST', `/scope-texts/${encodeURIComponent(scope)}/af/review`, { token: customer.token, headers: { 'x-org-id': custOrg }, body: { decision: 'REVIEWED', notes: 'checked' } });
    expect(asCustomerReview.status).toBe(403);
    expect((await stack.call(CM, 'GET', '/scope-texts/review-queue', { token: customer.token, headers: { 'x-org-id': custOrg } })).status).toBe(403);
    await fx.setMfaAge(admin, 0);
    const queue = await stack.call(CM, 'GET', '/scope-texts/review-queue', { token: admin.token, headers: { 'x-org-id': custOrg } });
    expect(queue.json.texts.some((t: { scope: string; locale: string }) => t.scope === scope && t.locale === 'af')).toBe(true);
    const noNotes = await stack.call(CM, 'POST', `/scope-texts/${encodeURIComponent(scope)}/af/review`, { token: admin.token, headers: { 'x-org-id': custOrg }, body: { decision: 'REVIEWED' } });
    expect(noNotes.status).toBe(400);
    const done = await stack.call(CM, 'POST', `/scope-texts/${encodeURIComponent(scope)}/af/review`, { token: admin.token, headers: { 'x-org-id': custOrg }, body: { decision: 'REVIEWED', notes: 'read by a native speaker in the test' } });
    expect(done.status, JSON.stringify(done.json)).toBe(201);
    expect((await text('af')).json.texts[0]).toMatchObject({ locale_served: 'af', fallback: false });
    const row = (await pool.query(`SELECT metadata FROM type_definition WHERE domain = 'consent_scope_text' AND code = $1`, [`${scope}/af`])).rows[0].metadata;
    expect(row).toMatchObject({ review_status: 'REVIEWED', reviewed_by_user_id: admin.id });
    await pool.query(`UPDATE type_definition SET metadata = metadata || '{"review_status":"UNREVIEWED"}'::jsonb - 'reviewed_by_user_id' - 'reviewed_at' - 'review_notes' WHERE domain = 'consent_scope_text' AND code = $1`, [`${scope}/af`]);
  });

  it('expires a consent on time and ends the grants behind it', async () => {
    const g = await grant();
    const t = (await redeem(g)).json;
    expect((await introspect(t.access_token)).json.active).toBe(true);
    await pool.query(`UPDATE consent_records SET expires_at = now() - interval '1 minute' WHERE id = $1`, [g.consentId]);
    expect((await introspect(t.access_token)).json).toMatchObject({ active: false, error: 'consent_expired' });
    const swept = await stack.call(CM, 'POST', '/internal/ob-consents/expire-due', { headers: svc });
    expect(swept.json.expired).toContain(g.consentId);
    expect(await statusOf(g.consentId)).toBe('EXPIRED');
    expect((await introspect(t.access_token)).json.active).toBe(false);
    expect((await stack.call(OIDC, 'POST', '/token', { headers: DEMO, body: { grant_type: 'refresh_token', refresh_token: t.refresh_token } })).status).toBe(400);
    expect((await pool.query(`SELECT count(*)::int AS n FROM consent_status_log WHERE consent_id = $1 AND new_status = 'EXPIRED'`, [g.consentId])).rows[0].n).toBe(1);
  });
});
