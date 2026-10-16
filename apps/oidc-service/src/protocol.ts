import { BadRequestException, Body, Controller, ForbiddenException, Get, Headers, HttpCode, Param, Post, Query, Req, Res } from '@nestjs/common';
import { recordAuditEvent } from '@buffrsandbox/audit';
import { headerTrustAllowed, isServiceCall, serviceFetch, serviceJson } from '@buffrsandbox/auth';
import { getPool } from '@buffrsandbox/db';
import { randomUUID } from 'node:crypto';
import {
  AUTH_CODE_TTL_S, DIGINAM_EVIDENCE_REQUIRED, ISSUER, KNOWN_INSTITUTIONS, ORG, PAR_TTL_S, SERVICE_NAME,
  SUPPORTED_SCOPES, UPSTREAM,
} from './config';
import { authenticateClient, clientByRowId, isAllowedRedirectUri, presentedThumbprint } from './clients';
import { isValidChallenge, newSecret, pkceMatches, sha256Hex } from './crypto';
import { invalidClient, invalidGrant, invalidRequest, invalidScope, invalidToken, oauthError, unsupportedGrant } from './oauth-error';
import { bankingOnly } from './scopes';
import { publicKeySet } from './signing';
import { consentOf, introspectAccessToken, issueTokens, refreshGrant, revokeConsentTokens, revokeToken } from './tokens';

type H = Record<string, string | string[] | undefined>;
/** A signed-in person: a verified session, or the demo header identity when header trust is switched on (never in production). */
export const humanCaller = (headers: H) => headers['x-auth-trust-mode'] === 'session' || (headers['x-auth-trust-mode'] === 'header' && headerTrustAllowed());
type Body_ = Record<string, unknown>;
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.length > 0 ? v : undefined);
const noStore = (res: { setHeader: (k: string, v: string) => void }) => { res.setHeader('Cache-Control', 'no-store'); res.setHeader('Pragma', 'no-cache'); };
const SERVICE_HEADERS = { 'content-type': 'application/json', 'x-org-id': ORG };
const MFA_FRESH_MS = 5 * 60_000;

async function regulatoryStatus(tppRef: string, simulate?: string): Promise<{ status: string; [k: string]: unknown }> {
  const headers: Record<string, string> = { 'x-org-id': ORG };
  if (simulate) headers['x-simulate-regulatory-status'] = simulate;
  try {
    const r = await serviceFetch(`${UPSTREAM.regulatoryStatus}/checks/${tppRef}?requested_by_service=${SERVICE_NAME}`, { headers });
    return (await r.json()) as { status: string };
  } catch {
    return { status: 'NOT_REGISTERED', simulation_hint: 'regulatory-status-service unavailable' };
  }
}

@Controller()
export class ProtocolController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3004, role: 'authorization_server', siblings: ['ais-service', 'pis-service', 'cof-service', 'cop-service', 'consent-service'], institutions: KNOWN_INSTITUTIONS };
  }

  @Get('.well-known/openid-configuration')
  discovery() {
    return {
      issuer: ISSUER,
      authorization_endpoint: `${ISSUER}/authorize`,
      token_endpoint: `${ISSUER}/token`,
      pushed_authorization_request_endpoint: `${ISSUER}/par`,
      require_pushed_authorization_requests: true,
      revocation_endpoint: `${ISSUER}/revoke`,
      userinfo_endpoint: `${ISSUER}/userinfo`,
      jwks_uri: `${ISSUER}/jwks.json`,
      registration_endpoint: `${ISSUER}/register`,
      scopes_supported: SUPPORTED_SCOPES,
      response_types_supported: ['code'],
      response_modes_supported: ['query'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      subject_types_supported: ['public'],
      id_token_signing_alg_values_supported: ['ES256'],
      token_endpoint_auth_methods_supported: ['client_secret_basic', 'client_secret_post', 'private_key_jwt', 'tls_client_auth'],
      token_endpoint_auth_signing_alg_values_supported: ['ES256', 'PS256', 'RS256'],
      code_challenge_methods_supported: ['S256'],
      tls_client_certificate_bound_access_tokens: true,
      authorization_response_iss_parameter_supported: true,
      acr_values_supported: ['urn:buffr:acr:sca'],
      claims_supported: ['sub', 'iss', 'aud', 'exp', 'iat', 'auth_time', 'nonce', 'acr', 'at_hash'],
    };
  }

  @Get('jwks.json')
  async jwks() {
    return publicKeySet();
  }

  /** RFC 9126. The client authenticates here; what it pushes cannot be altered on the way to the authorization endpoint. */
  @Post('par')
  async par(@Body() body: Body_ = {}, @Headers() headers: H = {}) {
    const client = await authenticateClient({ headers, body }, `${ISSUER}/par`);
    const redirect = str(body.redirect_uri);
    if (!redirect || !isAllowedRedirectUri(redirect, client.redirect_uris)) throw oauthError(400, 'invalid_redirect_uri', 'redirect_uri must match a registered address exactly');
    if (body.response_type !== undefined && body.response_type !== 'code') throw oauthError(400, 'unsupported_response_type', 'only code is supported');
    const challenge = str(body.code_challenge);
    if (!challenge || !isValidChallenge(challenge)) throw invalidRequest('code_challenge is required (43 characters, base64url of a SHA-256)');
    if ((str(body.code_challenge_method) ?? 'S256') !== 'S256') throw invalidRequest('code_challenge_method must be S256');
    const allowed = client.scope.split(/\s+/).filter(Boolean);
    const requested = (str(body.scope) ?? allowed.join(' ')).split(/\s+/).filter(Boolean);
    if (requested.some((s) => !SUPPORTED_SCOPES.includes(s))) throw invalidScope('an unknown scope was requested');
    if (requested.some((s) => !allowed.includes(s))) throw invalidScope('a scope was requested that the client is not registered for');
    const requestUri = `urn:ietf:params:oauth:request_uri:${newSecret(24)}`;
    await getPool().query(
      `INSERT INTO oauth_pushed_authorization_requests (id, org_id, oauth_client_id, request_uri, code_challenge, code_challenge_method, redirect_uri, scope, state, nonce, expires_at)
       VALUES ($1, $2, $3, $4, $5, 'S256', $6, $7, $8, $9, now() + make_interval(secs => $10))`,
      [randomUUID(), client.org_id, client.id, requestUri, challenge, redirect, requested.join(' '), str(body.state) ?? null, str(body.nonce) ?? null, PAR_TTL_S],
    );
    return { request_uri: requestUri, expires_in: PAR_TTL_S };
  }

  /**
   * The authorization endpoint for this API-first sandbox: it validates the pushed request, checks the third party's regulatory
   * status, creates the consent through consent-service and returns the consent screen. The customer approves with
   * POST /consents/:id/authorize. The request_uri is single use and unguessable; it is the credential here.
   */
  @Get('authorize')
  async authorize(
    @Query('request_uri') requestUri?: string, @Query('client_id') clientPublicId?: string, @Query('institution_code') institutionCode?: string,
    @Query('ui_locales') uiLocales?: string, @Headers('x-simulate-regulatory-status') simulate?: string,
  ) {
    if (!requestUri) throw invalidRequest('request_uri is required');
    if (!institutionCode || !KNOWN_INSTITUTIONS.includes(institutionCode)) throw oauthError(400, 'invalid_institution_code', undefined, { known_institutions: KNOWN_INSTITUTIONS });
    const pool = getPool();
    const claimed = await pool.query(
      `UPDATE oauth_pushed_authorization_requests SET consumed_at = now()
       WHERE request_uri = $1 AND consumed_at IS NULL AND expires_at > now()
       RETURNING id, org_id, oauth_client_id, scope, state`,
      [requestUri],
    );
    const par = claimed.rows[0];
    if (!par) throw oauthError(400, 'invalid_request_uri', 'the request_uri is unknown, expired or already used');
    const client = await clientByRowId(par.oauth_client_id, par.org_id);
    if (!client || client.status !== 'ACTIVE') throw invalidClient('client is not active');
    if (clientPublicId && clientPublicId !== client.client_id) throw invalidRequest('client_id does not match the pushed request');
    const status = await regulatoryStatus(client.id, simulate);
    const denied = status.status !== 'AUTHORISED';
    await recordAuditEvent({ orgId: ORG, eventType: 'REGULATORY_STATUS_CHECK', resourceType: 'oauth_client', resourceId: client.id, payload: { ...status, denied, simulated_via_header: Boolean(simulate) } });
    if (denied) throw oauthError(403, 'TPP_NOT_AUTHORISED', undefined, { status: status.status, tpp_ref: client.id });
    const scopes: string[] = String(par.scope).split(' ');
    const created = await serviceJson<{ id: string }>(`${UPSTREAM.consent}/internal/ob-consents`, {
      method: 'POST', headers: SERVICE_HEADERS,
      body: JSON.stringify({ oauth_client_id: client.id, institution_code: institutionCode, scopes: bankingOnly(scopes) }),
    });
    if (!created.ok || !created.data?.id) throw oauthError(502, 'consent_service_unavailable');
    await pool.query(`UPDATE oauth_pushed_authorization_requests SET consent_id = $2 WHERE id = $1 AND org_id = $3`, [par.id, created.data.id, par.org_id]);
    return {
      consent_id: created.data.id, status: 'AWAITING_AUTHORIZATION', institution_code: institutionCode,
      client: { client_id: client.client_id, name: client.tpp_name },
      scopes: await this.screenTexts(scopes, uiLocales), consent_valid_days: await this.maxConsentDays(), state: par.state,
    };
  }

  /** The customer approves, signed in to the platform and strongly authenticated. */
  @Post('consents/:id/authorize')
  async approve(@Param('id') consentId: string, @Body() body: Body_ = {}, @Headers() headers: H = {}) {
    const user = this.sessionUser(headers);
    const sca = (body.sca ?? {}) as { method?: string; approve?: boolean };
    const verifiedAt = this.scaVerifiedAt(sca, headers);
    const par = await this.parFor(consentId);
    const consent = await consentOf(consentId);
    if (!consent) throw oauthError(404, 'consent_not_found');
    if (consent.status !== 'AWAITING_AUTHORIZATION') throw oauthError(409, 'consent_not_awaiting_authorization', undefined, { status: consent.status });
    const requested = String(par.scope).split(' ');
    const approvedBanking = Array.isArray(body.scopes) ? (body.scopes as string[]) : bankingOnly(requested);
    const evidence = await this.diginamEvidence(body);
    const done = await serviceJson<{ scopes?: string[]; expires_at?: string; error?: string }>(`${UPSTREAM.consent}/internal/ob-consents/${consentId}/authorize`, {
      method: 'POST', headers: SERVICE_HEADERS,
      body: JSON.stringify({ user_id: user, sca_method_code: sca.method, sca_verified_at: verifiedAt, scopes: approvedBanking, evidence }),
    });
    if (!done.ok) throw oauthError(done.status === 404 ? 404 : done.status >= 500 ? 502 : 400, (done.data as { error?: string } | null)?.error ?? 'consent_authorize_failed', undefined, done.data ?? {});
    const scope = [...(requested.includes('openid') ? ['openid'] : []), ...(done.data?.scopes ?? approvedBanking)].join(' ');
    const code = newSecret();
    await getPool().query(
      `INSERT INTO oauth_authorization_codes (id, org_id, oauth_client_id, consent_id, code, code_challenge, code_challenge_method, redirect_uri, scope, nonce, subject_user_id, auth_time, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'S256', $7, $8, $9, $10, $11, now() + make_interval(secs => $12))`,
      [randomUUID(), par.org_id, par.oauth_client_id, consentId, sha256Hex(code), par.code_challenge, par.redirect_uri, scope, par.nonce, user, verifiedAt, AUTH_CODE_TTL_S],
    );
    // The receipt is the customer's record of what they allowed. If it cannot be issued now the approval stands and it can be requested again.
    const issued = await serviceJson<{ receipt_id?: string; signature?: string; error?: string }>(`${UPSTREAM.consent}/internal/ob-consents/${consentId}/receipt`, {
      method: 'POST', headers: SERVICE_HEADERS, body: JSON.stringify({ user_id: user, locale: str(body.locale) ?? 'en' }),
    }).catch(() => null);
    return {
      consent_id: consentId, status: 'AUTHORIZED', code, state: par.state, redirect_uri: par.redirect_uri, iss: ISSUER, scope, sca_method_code: sca.method,
      expires_at: done.data?.expires_at, diginam_evidence: evidence,
      receipt: issued?.ok && issued.data?.receipt_id ? { receipt_id: issued.data.receipt_id, signature: issued.data.signature } : null,
    };
  }

  @Post('consents/:id/reject')
  async reject(@Param('id') consentId: string, @Body() body: Body_ = {}, @Headers() headers: H = {}) {
    const user = this.sessionUser(headers);
    const par = await this.parFor(consentId);
    const r = await serviceJson(`${UPSTREAM.consent}/internal/ob-consents/${consentId}/reject`, {
      method: 'POST', headers: SERVICE_HEADERS, body: JSON.stringify({ reason: str(body.reason) ?? 'declined by the customer', user_id: user }),
    });
    if (!r.ok) throw oauthError(r.status === 404 ? 404 : r.status === 409 ? 409 : 400, 'consent_reject_failed', undefined, r.data ?? {});
    return { consent_id: consentId, status: 'REJECTED', error: 'access_denied', state: par.state, redirect_uri: par.redirect_uri, iss: ISSUER };
  }

  @Post('token')
  @HttpCode(200)
  async token(@Body() body: Body_ = {}, @Headers() headers: H = {}, @Res({ passthrough: true }) res: { setHeader: (k: string, v: string) => void }) {
    noStore(res);
    const client = await authenticateClient({ headers, body }, `${ISSUER}/token`);
    const grant = str(body.grant_type);
    if (!grant) throw invalidRequest('grant_type is required');
    if (!client.grant_types.includes(grant)) throw unsupportedGrant(`this client may not use ${grant}`);
    const thumbprint = presentedThumbprint(headers);
    if (grant === 'refresh_token') {
      const token = str(body.refresh_token);
      if (!token) throw invalidRequest('refresh_token is required');
      return refreshGrant(client, token, str(body.scope), thumbprint);
    }
    if (grant !== 'authorization_code') throw unsupportedGrant('supported: authorization_code, refresh_token');
    const code = str(body.code), verifier = str(body.code_verifier), redirect = str(body.redirect_uri);
    if (!code || !verifier || !redirect) throw invalidRequest('code, code_verifier and redirect_uri are required');
    const pool = getPool();
    const found = await pool.query(
      `SELECT id, org_id, oauth_client_id, consent_id, code_challenge, redirect_uri, scope, nonce, subject_user_id, auth_time, consumed_at, expires_at
       FROM oauth_authorization_codes WHERE code = $1`,
      [sha256Hex(code)],
    );
    const row = found.rows[0];
    if (!row || row.oauth_client_id !== client.id) throw invalidGrant('unknown authorization code');
    if (row.consumed_at) {
      // A second use of a code means it leaked. End what the first use created (RFC 6749 section 4.1.2).
      await revokeConsentTokens(row.consent_id, 'authorization code replay');
      await recordAuditEvent({ orgId: row.org_id, eventType: 'OAUTH_CODE_REPLAY', resourceType: 'oauth_authorization_code', resourceId: row.id, payload: { consent_id: row.consent_id } });
      throw invalidGrant('authorization code already used');
    }
    const claimed = await pool.query(`UPDATE oauth_authorization_codes SET consumed_at = now() WHERE id = $1 AND org_id = $2 AND consumed_at IS NULL AND expires_at > now() RETURNING id`, [row.id, row.org_id]);
    if (claimed.rowCount === 0) throw invalidGrant('authorization code expired or already used');
    if (row.redirect_uri !== redirect) throw invalidGrant('redirect_uri does not match the authorization request');
    if (!pkceMatches(verifier, row.code_challenge)) throw invalidGrant('PKCE verification failed');
    const consent = await consentOf(row.consent_id);
    if (!consent || consent.status !== 'AUTHORIZED') throw invalidGrant('the consent is no longer authorized');
    return issueTokens(null, {
      client, consentId: row.consent_id, scope: row.scope, userId: row.subject_user_id, thumbprint, nonce: row.nonce, authTime: row.auth_time,
    }, consent.expires_at ? new Date(consent.expires_at) : null);
  }

  /** RFC 7009. */
  @Post('revoke')
  @HttpCode(200)
  async revoke(@Body() body: Body_ = {}, @Headers() headers: H = {}) {
    const client = await authenticateClient({ headers, body }, `${ISSUER}/revoke`);
    const token = str(body.token);
    if (!token) throw invalidRequest('token is required');
    await revokeToken(client, token);
    return {};
  }

  @Get('userinfo')
  async userinfo(@Headers() headers: H = {}) {
    const raw = String(headers.authorization ?? '');
    if (!raw.startsWith('Bearer ')) throw invalidToken();
    const info = await introspectAccessToken(raw.slice(7), presentedThumbprint(headers));
    if (!info.active) throw invalidToken();
    if (!info.scope.split(' ').includes('openid')) throw oauthError(403, 'insufficient_scope', 'the token has no openid scope');
    return { sub: info.sub, client_id: info.client_id };
  }

  /** Resource servers (ais, pis, cof, cop) call this over the service boundary with the customer's bearer token. */
  @Get('introspect')
  async introspect(@Headers() headers: H = {}) {
    // The Authorization header carries the customer's token, not a session, so the tenant middleware cannot authenticate the caller: the service token does.
    if (!isServiceCall(headers)) throw oauthError(401, 'service_call_required', 'only platform services may introspect tokens');
    const raw = String(headers.authorization ?? '');
    if (!raw.startsWith('Bearer ') || raw.length < 12) return { active: false, error: 'unauthorized' };
    return introspectAccessToken(raw.slice(7), presentedThumbprint(headers));
  }

  /** consent-service tells this service a consent was revoked; the grants behind it end. */
  @Post('internal/consents/:id/tokens-revoked')
  @HttpCode(200)
  async tokensRevoked(@Param('id') consentId: string, @Body() body: Body_ = {}, @Headers() headers: H = {}) {
    if (!isServiceCall(headers)) throw new ForbiddenException({ error: 'service_call_required' });
    return revokeConsentTokens(consentId, str(body.reason) ?? 'consent revoked');
  }

  @Get('telemetry')
  async telemetry(@Headers('x-org-id') orgId?: string, @Query('limit') limitParam?: string) {
    const limit = Math.min(Number(limitParam) || 50, 200);
    const { rows } = await getPool().query(
      `SELECT method, path, status_code, duration_ms, created_at FROM api_request_traces WHERE org_id = $1 AND service = $2 ORDER BY created_at DESC LIMIT $3`,
      [orgId || ORG, SERVICE_NAME, limit],
    );
    return { service: SERVICE_NAME, traces: rows };
  }

  private async maxConsentDays(): Promise<number> {
    const { rows } = await getPool().query(`SELECT metadata->>'value' AS v FROM type_definition WHERE domain = 'open_banking_policy' AND code = 'MAX_CONSENT_DAYS' AND active = true`);
    const n = Number(rows[0]?.v);
    return Number.isFinite(n) && n > 0 ? n : 180;
  }

  /** Consent screen text in the customer's language; consent-service falls back to English until a translation is reviewed. */
  private async screenTexts(scopes: string[], uiLocales?: string) {
    const locale = (uiLocales ?? 'en').split(/[\s,]+/)[0] || 'en';
    const r = await serviceJson<{ texts?: unknown[] }>(`${UPSTREAM.consent}/scope-texts?scopes=${encodeURIComponent(scopes.join(' '))}&locale=${encodeURIComponent(locale)}`, { headers: SERVICE_HEADERS });
    if (!r.ok || !r.data?.texts) throw oauthError(502, 'consent_service_unavailable');
    return r.data.texts;
  }

  /** consent-service names the third party on a receipt. The caller is a platform service that already holds the consent, so the client is looked up by its id alone. */
  @Get('internal/clients/:id')
  async clientName(@Param('id') id: string, @Headers() headers: H = {}) {
    if (!isServiceCall(headers)) throw new ForbiddenException({ error: 'service_call_required' });
    const { rows } = await getPool().query(`SELECT client_id, tpp_name FROM oauth_clients WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (!rows[0]) throw oauthError(404, 'client_not_found');
    return { client_id: rows[0].client_id, name: rows[0].tpp_name };
  }

  private sessionUser(headers: H): string {
    const user = String(headers['x-user-id'] ?? '');
    if (!user || !humanCaller(headers)) throw new ForbiddenException({ error: 'customer_session_required', detail: 'approval needs a signed-in customer, not a service' });
    return user;
  }

  /** Strong customer authentication: a fresh platform MFA check, or an explicit approval on the simulated bank app. */
  private scaVerifiedAt(sca: { method?: string; approve?: boolean }, headers: H): string {
    if (sca.method === 'SESSION_MFA') {
      const at = String(headers['x-mfa-verified-at'] ?? '');
      if (!at || Date.now() - new Date(at).getTime() > MFA_FRESH_MS) throw oauthError(403, 'sca_required', 'multi-factor authentication must have been verified in the last five minutes');
      return at;
    }
    if (sca.method === 'SIMULATED_PUSH') {
      if (sca.approve !== true) throw oauthError(403, 'sca_required', 'the push approval was not given');
      return new Date().toISOString();
    }
    throw new BadRequestException({ error: 'sca_method_required', supported: ['SESSION_MFA', 'SIMULATED_PUSH'] });
  }

  private async parFor(consentId: string) {
    const { rows } = await getPool().query(
      `SELECT id, org_id, oauth_client_id, scope, state, nonce, code_challenge, redirect_uri FROM oauth_pushed_authorization_requests WHERE consent_id = $1`,
      [consentId],
    );
    if (!rows[0]) throw oauthError(404, 'consent_not_found');
    return rows[0];
  }

  /** DigiNam evidence for high-assurance approval, checked by the services that own the rules. */
  private async diginamEvidence(body: Body_): Promise<Record<string, unknown> | null> {
    const sig = str(body.electronic_signature_id), serial = str(body.certificate_serial);
    if (!sig && !serial) {
      if (DIGINAM_EVIDENCE_REQUIRED) throw oauthError(403, 'diginam_evidence_required', 'approval needs electronic_signature_id or certificate_serial');
      return null;
    }
    const url = sig ? `${UPSTREAM.esignatures}/signatures/${sig}/evidence-check` : `${UPSTREAM.certificates}/certificates/${serial}/evidence-check`;
    let data: { ok?: boolean; evidence?: Record<string, unknown>; error?: string };
    try {
      const r = await serviceFetch(url, { headers: { 'x-org-id': ORG, 'x-requester-ref': 'oidc-authorize' } });
      data = (await r.json()) as typeof data;
      if (!r.ok || data.ok === false || data.error) throw oauthError(403, data.error ?? 'diginam_evidence_rejected', undefined, data as Record<string, unknown>);
    } catch (e) {
      if (e instanceof Error && 'getStatus' in e) throw e;
      throw oauthError(502, 'diginam_upstream_unavailable', e instanceof Error ? e.message : String(e));
    }
    return data.evidence ?? (sig ? { electronic_signature_id: sig } : { certificate_serial: serial });
  }
}

