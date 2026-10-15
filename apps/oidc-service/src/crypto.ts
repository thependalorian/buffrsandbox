import { createHash, randomBytes, scryptSync, timingSafeEqual, X509Certificate } from 'node:crypto';

export const sha256Hex = (s: string): string => createHash('sha256').update(s).digest('hex');

/** A random credential of 256 bits, URL safe. Shown once; only its hash is stored. */
export const newSecret = (bytes = 32): string => randomBytes(bytes).toString('base64url');

export function hashSecret(secret: string): string {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(secret, salt, 64).toString('hex')}`;
}

export function verifySecret(secret: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const given = scryptSync(secret, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return given.length === expected.length && timingSafeEqual(given, expected);
}

const VERIFIER = /^[A-Za-z0-9._~-]{43,128}$/;
const isValidVerifier = (v: string): boolean => VERIFIER.test(v);
const CHALLENGE = /^[A-Za-z0-9_-]{43}$/;
export const isValidChallenge = (c: string): boolean => CHALLENGE.test(c);

/** RFC 7636 S256. The plain method is refused: a challenge that equals the verifier protects nothing. */
export function pkceMatches(verifier: string, challenge: string): boolean {
  if (!isValidVerifier(verifier)) return false;
  const computed = Buffer.from(createHash('sha256').update(verifier).digest('base64url'));
  const given = Buffer.from(challenge);
  return computed.length === given.length && timingSafeEqual(computed, given);
}

/** RFC 8705 thumbprint: SHA-256 of the DER certificate, base64url. Accepts a PEM (possibly URL-encoded by a proxy) or bare base64 DER. */
export function certThumbprint(raw: string): string | null {
  try {
    const decoded = raw.includes('%') ? decodeURIComponent(raw) : raw;
    const cert = decoded.includes('BEGIN CERTIFICATE')
      ? new X509Certificate(decoded)
      : new X509Certificate(Buffer.from(decoded, 'base64'));
    return createHash('sha256').update(cert.raw).digest('base64url');
  } catch {
    return null;
  }
}

export const sameThumbprint = (a: string, b: string): boolean => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
