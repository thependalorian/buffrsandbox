import { recordAuditEvent } from '@buffrsandbox/audit';
import { serviceJson } from '@buffrsandbox/auth';
import { getPool } from '@buffrsandbox/db';
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import type { Client } from './clients';
import { ACCESS_TOKEN_TTL_S, ORG, REFRESH_TOKEN_TTL_S, UPSTREAM } from './config';
import { newSecret, sha256Hex } from './crypto';
import { invalidGrant } from './oauth-error';
import { signIdToken } from './signing';

export type ConsentView = {
  id: string; status: string; scopes: string[]; institution_code: string; oauth_client_id: string;
  expires_at: string | null; user_id: string | null; authorized_at: string | null;
};

const consentHeaders = { 'content-type': 'application/json', 'x-org-id': ORG };

export async function consentOf(id: string): Promise<ConsentView | null> {
  const r = await serviceJson<ConsentView>(`${UPSTREAM.consent}/internal/ob-consents/${id}`, { headers: consentHeaders });
  return r.ok && r.data ? r.data : null;
}

async function inTransaction<T>(work: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await getPool().connect();
  try {
    await c.query('BEGIN');
    const out = await work(c);
    await c.query('COMMIT');
    return out;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}

const logRefresh = (c: PoolClient, org: string, tokenId: string, from: string | null, to: string, reason: string) =>
  c.query(
    `INSERT INTO oauth_refresh_token_status_log (status_log_id, org_id, refresh_token_id, old_status, new_status, reason) VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), org, tokenId, from, to, reason],
  );

export type Issued = {
  access_token: string; token_type: 'Bearer'; expires_in: number; refresh_token: string; scope: string; consent_id: string; id_token?: string;
};

type IssueInput = {
  client: Client; consentId: string; scope: string; userId: string | null; thumbprint: string | null;
  nonce?: string | null; authTime?: Date | null; familyId?: string; parentTokenId?: string;
};

/** Issues an access token (15 minutes) and a refresh token (a new family, or the next member of one) in one transaction. */
export async function issueTokens(c: PoolClient | null, i: IssueInput, consentExpiresAt: Date | null): Promise<Issued> {
  const run = async (db: PoolClient): Promise<Issued> => {
    const access = newSecret();
    const refresh = newSecret();
    const refreshTtlMs = Math.min(REFRESH_TOKEN_TTL_S * 1000, consentExpiresAt ? Math.max(consentExpiresAt.getTime() - Date.now(), 0) : Infinity);
    const refreshId = randomUUID();
    await db.query(
      `INSERT INTO oauth_access_tokens (id, org_id, oauth_client_id, consent_id, token_hash, scope, client_cert_thumbprint, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, now() + make_interval(secs => $8))`,
      [randomUUID(), i.client.org_id, i.client.id, i.consentId, sha256Hex(access), i.scope, i.thumbprint, ACCESS_TOKEN_TTL_S],
    );
    await db.query(
      `INSERT INTO oauth_refresh_tokens (id, org_id, oauth_client_id, consent_id, family_id, parent_token_id, token_hash, scope, client_cert_thumbprint, status, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'ACTIVE', now() + make_interval(secs => $10))`,
      [refreshId, i.client.org_id, i.client.id, i.consentId, i.familyId ?? randomUUID(), i.parentTokenId ?? null, sha256Hex(refresh), i.scope, i.thumbprint, refreshTtlMs / 1000],
    );
    await logRefresh(db, i.client.org_id, refreshId, null, 'ACTIVE', i.parentTokenId ? 'rotated from the previous token' : 'issued with the authorization code grant');
    const out: Issued = { access_token: access, token_type: 'Bearer', expires_in: ACCESS_TOKEN_TTL_S, refresh_token: refresh, scope: i.scope, consent_id: i.consentId };
    if (i.scope.split(' ').includes('openid') && i.userId) {
      out.id_token = await signIdToken(
        { ...(i.nonce ? { nonce: i.nonce } : {}), auth_time: Math.floor((i.authTime ?? new Date()).getTime() / 1000), at_hash: sha256Hex(access).slice(0, 32), acr: 'urn:buffr:acr:sca' },
        i.client.client_id, i.userId, ACCESS_TOKEN_TTL_S,
      );
    }
    return out;
  };
  return c ? run(c) : inTransaction(run);
}

type RefreshRow = {
  id: string; org_id: string; oauth_client_id: string; consent_id: string; family_id: string; status: string; scope: string;
  client_cert_thumbprint: string | null; expires_at: Date;
};

/** Ends every grant behind a consent: all its access tokens and every live refresh token. */
export async function revokeConsentTokens(consentId: string, reason: string): Promise<{ access: number; refresh: number }> {
  return inTransaction(async (c) => {
    const access = await c.query(`UPDATE oauth_access_tokens SET revoked_at = now() WHERE consent_id = $1 AND revoked_at IS NULL`, [consentId]);
    const live = await c.query(
      `UPDATE oauth_refresh_tokens SET status = 'REVOKED', updated_at = now() WHERE consent_id = $1 AND status = 'ACTIVE' RETURNING id, org_id`,
      [consentId],
    );
    for (const r of live.rows) await logRefresh(c, r.org_id, r.id, 'ACTIVE', 'REVOKED', reason);
    return { access: access.rowCount ?? 0, refresh: live.rowCount ?? 0 };
  });
}

async function revokeFamily(familyId: string, reason: string): Promise<void> {
  await inTransaction(async (c) => {
    const live = await c.query(
      `UPDATE oauth_refresh_tokens SET status = 'REVOKED', updated_at = now() WHERE family_id = $1 AND status = 'ACTIVE' RETURNING id, org_id`,
      [familyId],
    );
    for (const r of live.rows) await logRefresh(c, r.org_id, r.id, 'ACTIVE', 'REVOKED', reason);
  });
}

/** A rotated or revoked refresh token came back: someone holds a stolen copy. End the family, every access token, and the consent. */
async function handleReuse(row: RefreshRow): Promise<never> {
  await revokeFamily(row.family_id, 'refresh token reuse detected');
  await revokeConsentTokens(row.consent_id, 'refresh token reuse detected');
  await serviceJson(`${UPSTREAM.consent}/internal/ob-consents/${row.consent_id}/revoke`, {
    method: 'POST', headers: consentHeaders, body: JSON.stringify({ reason: 'refresh token reuse detected; all grants ended' }),
  });
  await recordAuditEvent({ orgId: row.org_id, eventType: 'OAUTH_TOKEN_REUSE', resourceType: 'oauth_refresh_token', resourceId: row.id, payload: { consent_id: row.consent_id, family_id: row.family_id } });
  throw invalidGrant('refresh token reuse detected; the grant has been revoked');
}

export async function refreshGrant(client: Client, token: string, requestedScope: string | undefined, thumbprint: string | null): Promise<Issued> {
  const found = await getPool().query(
    `SELECT id, org_id, oauth_client_id, consent_id, family_id, status, scope, client_cert_thumbprint, expires_at FROM oauth_refresh_tokens WHERE token_hash = $1 AND deleted_at IS NULL`,
    [sha256Hex(token)],
  );
  const row = found.rows[0] as RefreshRow | undefined;
  if (!row || row.oauth_client_id !== client.id) throw invalidGrant('unknown refresh token');
  if (row.status !== 'ACTIVE') return handleReuse(row);
  if (row.expires_at.getTime() <= Date.now()) {
    await inTransaction(async (c) => {
      await c.query(`UPDATE oauth_refresh_tokens SET status = 'EXPIRED', updated_at = now() WHERE id = $1 AND org_id = $2 AND status = 'ACTIVE'`, [row.id, row.org_id]);
      await logRefresh(c, row.org_id, row.id, 'ACTIVE', 'EXPIRED', 'past its lifetime');
    });
    throw invalidGrant('refresh token expired');
  }
  if (row.client_cert_thumbprint && row.client_cert_thumbprint !== thumbprint) throw invalidGrant('the token is bound to a different client certificate');
  const consent = await consentOf(row.consent_id);
  if (!consent || consent.status !== 'AUTHORIZED') throw invalidGrant('the consent behind this token is no longer authorized');
  if (consent.expires_at && new Date(consent.expires_at).getTime() <= Date.now()) throw invalidGrant('the consent has expired');
  const granted = row.scope.split(' ');
  const scope = requestedScope ? requestedScope.split(/\s+/).filter(Boolean) : granted;
  if (scope.some((s) => !granted.includes(s))) throw invalidGrant('scope exceeds what was granted');
  return inTransaction(async (c) => {
    const claimed = await c.query(
      `UPDATE oauth_refresh_tokens SET status = 'ROTATED', rotated_at = now(), updated_at = now() WHERE id = $1 AND org_id = $2 AND status = 'ACTIVE' RETURNING id`,
      [row.id, row.org_id],
    );
    if (claimed.rowCount === 0) return handleReuse(row); // lost a race with another use of the same token
    await logRefresh(c, row.org_id, row.id, 'ACTIVE', 'ROTATED', 'exchanged for a new token');
    return issueTokens(c, {
      client, consentId: row.consent_id, scope: scope.join(' '), userId: consent.user_id, thumbprint: row.client_cert_thumbprint,
      familyId: row.family_id, parentTokenId: row.id,
    }, consent.expires_at ? new Date(consent.expires_at) : null);
  });
}

/** RFC 7009. A token that is not the client's, or not known, is ignored: the response never says which. */
export async function revokeToken(client: Client, token: string): Promise<void> {
  const hash = sha256Hex(token);
  const refresh = await getPool().query(`SELECT family_id, oauth_client_id FROM oauth_refresh_tokens WHERE token_hash = $1 AND deleted_at IS NULL`, [hash]);
  if (refresh.rows[0]) {
    if (refresh.rows[0].oauth_client_id === client.id) await revokeFamily(refresh.rows[0].family_id, 'revoked by the client');
    return;
  }
  await getPool().query(`UPDATE oauth_access_tokens SET revoked_at = now() WHERE token_hash = $1 AND oauth_client_id = $2 AND org_id = $3 AND revoked_at IS NULL`, [hash, client.id, client.org_id]);
}

export type Introspection =
  | { active: false; error: string; consent_status?: string }
  | { active: true; consent_id: string; scope: string; institution_code: string; org_id: string; oauth_client_id: string; expires_at: string; sub: string | null; client_id: string; cnf?: { 'x5t#S256': string } };

/** Resource servers (ais, pis, cof, cop) call this over the service boundary. */
export async function introspectAccessToken(token: string, thumbprint: string | null): Promise<Introspection> {
  const { rows } = await getPool().query(
    `SELECT t.consent_id, t.scope, t.oauth_client_id, t.expires_at, t.client_cert_thumbprint, c.client_id
     FROM oauth_access_tokens t JOIN oauth_clients c ON c.id = t.oauth_client_id AND c.org_id = t.org_id
     WHERE t.token_hash = $1 AND t.revoked_at IS NULL AND t.expires_at > now()`,
    [sha256Hex(token)],
  );
  const row = rows[0];
  if (!row) return { active: false, error: 'invalid_token' };
  if (row.client_cert_thumbprint && row.client_cert_thumbprint !== thumbprint) return { active: false, error: 'certificate_binding_mismatch' };
  const consent = await consentOf(row.consent_id);
  if (!consent) return { active: false, error: 'consent_unavailable' };
  if (consent.status !== 'AUTHORIZED') return { active: false, error: 'consent_not_authorized', consent_status: consent.status };
  if (consent.expires_at && new Date(consent.expires_at).getTime() <= Date.now()) return { active: false, error: 'consent_expired' };
  return {
    active: true, consent_id: row.consent_id, scope: row.scope, institution_code: consent.institution_code, org_id: ORG,
    oauth_client_id: row.oauth_client_id, client_id: row.client_id, expires_at: row.expires_at, sub: consent.user_id,
    ...(row.client_cert_thumbprint ? { cnf: { 'x5t#S256': row.client_cert_thumbprint } } : {}),
  };
}
