import { calculateJwkThumbprint, exportJWK, generateKeyPair, importJWK, SignJWT, type JWK, type KeyLike } from 'jose';
import { serviceJson } from '@buffrsandbox/auth';
import { getPool } from '@buffrsandbox/db';
import { randomUUID } from 'node:crypto';
import { ISSUER, ORG, UPSTREAM } from './config';

/**
 * Signing keys for ID tokens. The private key is generated here, sent once to key-management for envelope encryption and stored
 * only as ciphertext (oauth_signing_keys). The active key is decrypted into memory on first use. Retired keys stay in the key set
 * so tokens signed before a rotation still verify.
 */
const PURPOSE = 'OIDC_SIGNING';
const ALG = 'ES256';
const headers = { 'content-type': 'application/json', 'x-org-id': ORG };

type Active = { kid: string; key: KeyLike | Uint8Array };
let active: Promise<Active> | null = null;

async function ensureKeyPurpose(): Promise<void> {
  const r = await serviceJson(`${UPSTREAM.keys}/keys/ensure`, { method: 'POST', headers, body: JSON.stringify({ purpose_code: PURPOSE }) });
  const body = r.data as { error?: string } | null;
  if (!r.ok || body?.error) throw new Error(`key_management_unavailable:${body?.error ?? r.status}`);
}

async function encrypt(jwk: JWK, kid: string): Promise<string> {
  const r = await serviceJson<{ ciphertext?: string; error?: string }>(`${UPSTREAM.keys}/encrypt`, {
    method: 'POST', headers,
    body: JSON.stringify({ purpose_code: PURPOSE, plaintext_b64: Buffer.from(JSON.stringify(jwk)).toString('base64'), context: kid }),
  });
  if (!r.data?.ciphertext) throw new Error(`key_encrypt_failed:${r.data?.error ?? r.status}`);
  return r.data.ciphertext;
}

async function decrypt(ciphertext: string, kid: string): Promise<JWK> {
  const r = await serviceJson<{ plaintext_b64?: string; error?: string }>(`${UPSTREAM.keys}/decrypt`, {
    method: 'POST', headers, body: JSON.stringify({ purpose_code: PURPOSE, ciphertext, context: kid }),
  });
  if (!r.data?.plaintext_b64) throw new Error(`key_decrypt_failed:${r.data?.error ?? r.status}`);
  return JSON.parse(Buffer.from(r.data.plaintext_b64, 'base64').toString('utf8')) as JWK;
}

async function createKey(): Promise<void> {
  await ensureKeyPurpose();
  const { publicKey, privateKey } = await generateKeyPair(ALG, { extractable: true });
  const pub = await exportJWK(publicKey);
  const kid = await calculateJwkThumbprint(pub);
  const publicJwk = { ...pub, kid, alg: ALG, use: 'sig' };
  const ciphertext = await encrypt(await exportJWK(privateKey), kid);
  const id = randomUUID();
  const pool = getPool();
  // A concurrent instance may have created a key first; the unique kid and the ACTIVE check below keep this safe: both keys verify, the newest signs.
  await pool.query(
    `INSERT INTO oauth_signing_keys (id, org_id, kid, alg, public_jwk, private_key_ciphertext, status) VALUES ($1, $2, $3, $4, $5::jsonb, $6, 'ACTIVE')`,
    [id, ORG, kid, ALG, JSON.stringify(publicJwk), ciphertext],
  );
  await pool.query(
    `INSERT INTO oauth_signing_key_status_log (status_log_id, org_id, signing_key_id, old_status, new_status, reason) VALUES ($1, $2, $3, NULL, 'ACTIVE', 'created')`,
    [randomUUID(), ORG, id],
  );
}

async function load(): Promise<Active> {
  const pool = getPool();
  let row = (await pool.query(`SELECT kid, private_key_ciphertext FROM oauth_signing_keys WHERE org_id = $1 AND status = 'ACTIVE' AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 1`, [ORG])).rows[0];
  if (!row) {
    await createKey();
    row = (await pool.query(`SELECT kid, private_key_ciphertext FROM oauth_signing_keys WHERE org_id = $1 AND status = 'ACTIVE' AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 1`, [ORG])).rows[0];
  }
  const jwk = await decrypt(row.private_key_ciphertext, row.kid);
  return { kid: row.kid, key: await importJWK(jwk, ALG) };
}

/** Resolves the active key once; a failure is not cached, so the next request retries. */
function activeKey(): Promise<Active> {
  active ??= load().catch((e) => { active = null; throw e; });
  return active;
}

export async function publicKeySet(): Promise<{ keys: JWK[] }> {
  // Make sure a key exists before publishing, so a client that fetches the set first sees the key tokens will carry.
  await activeKey();
  const { rows } = await getPool().query(
    `SELECT public_jwk FROM oauth_signing_keys WHERE org_id = $1 AND status IN ('ACTIVE', 'RETIRED') AND deleted_at IS NULL ORDER BY created_at DESC`,
    [ORG],
  );
  return { keys: rows.map((r) => r.public_jwk as JWK) };
}

export async function signIdToken(claims: Record<string, unknown>, audience: string, subject: string, ttlSeconds: number): Promise<string> {
  const { kid, key } = await activeKey();
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT(claims)
    .setProtectedHeader({ alg: ALG, kid, typ: 'JWT' })
    .setIssuer(ISSUER).setAudience(audience).setSubject(subject)
    .setIssuedAt(now).setExpirationTime(now + ttlSeconds)
    .sign(key);
}
