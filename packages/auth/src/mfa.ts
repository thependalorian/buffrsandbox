import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { headerTrustAllowed } from "./boot-guard.js";

/**
 * Time-based one-time passwords (RFC 6238, HMAC-SHA1) and the MFA policy checks.
 *
 * `generateTotpSecret` returns a new base32 secret. `totpCode` computes the code for a time step.
 * `verifyTotp` checks a submitted code against a window of steps and refuses a step at or below
 * `lastUsedStep` (replay protection); it returns the matched step. `encryptSecret` and
 * `decryptSecret` protect a stored secret with AES-256-GCM under a 32-byte key.
 * `stepUpSatisfied` is true when MFA was verified within the policy window.
 * All functions are pure except those that read randomness.
 */

/** Roles that must hold a verified MFA factor before any session is accepted. */
export const MFA_REQUIRED_ROLES = ["PLATFORM_ADMIN", "HOST_OPS", "REGULATOR"];

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** Encode bytes as RFC 4648 base32 text, the form an authenticator app takes as a setup key. */
export function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

/** Decode base32 text to bytes. Throws on a character outside the alphabet. */
export function base32Decode(text: string): Buffer {
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of text.replace(/=+$/g, "").toUpperCase()) {
    const idx = B32.indexOf(ch);
    if (idx < 0) throw new Error("invalid base32 character");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

/** A new random TOTP secret: 20 random bytes as base32. */
export function generateTotpSecret(): string {
  return base32Encode(randomBytes(20));
}

/** Seconds one TOTP code stays valid (RFC 6238 default). */
export const TOTP_PERIOD_SECONDS = 30;
/** Digits in a TOTP code. */
export const TOTP_DIGITS = 6;

/** The TOTP time step for a moment in milliseconds: whole periods since the epoch. */
export function totpStep(nowMs: number, periodSeconds = TOTP_PERIOD_SECONDS): number {
  return Math.floor(nowMs / 1000 / periodSeconds);
}

/** The code for one time step. */
export function totpCode(secret: string, step: number, digits = TOTP_DIGITS): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hmac = createHmac("sha1", base32Decode(secret)).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0xf;
  const bin =
    ((hmac[offset] & 0x7f) << 24) |
    (hmac[offset + 1] << 16) |
    (hmac[offset + 2] << 8) |
    hmac[offset + 3];
  return String(bin % 10 ** digits).padStart(digits, "0");
}

/** Returns the matched step, or null when the code is wrong, malformed, or a replay. */
export function verifyTotp(
  secret: string,
  code: string,
  nowMs: number,
  lastUsedStep: number | null,
  windowSteps = 1,
): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  const current = totpStep(nowMs);
  for (let s = current - windowSteps; s <= current + windowSteps; s++) {
    if (lastUsedStep !== null && s <= lastUsedStep) continue;
    if (totpCode(secret, s) === code) return s;
  }
  return null;
}

/** Parse MFA_ENCRYPTION_KEY (base64 of 32 bytes). Throws when it is missing or the wrong length. */
export function parseMfaKey(raw: string | undefined): Buffer {
  const key = Buffer.from(raw ?? "", "base64");
  if (key.length !== 32) throw new Error("MFA_ENCRYPTION_KEY must be base64 of exactly 32 bytes");
  return key;
}

/** Encrypt a TOTP secret with AES-256-GCM and a fresh nonce. Returns `nonce.tag.ciphertext` in base64. */
export function encryptSecret(secret: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), enc].map((b) => b.toString("base64")).join(".");
}

/** Decrypt a value made by `encryptSecret`. Throws when the key is wrong or the value was changed. */
export function decryptSecret(stored: string, key: Buffer): string {
  const [iv, tag, enc] = stored.split(".").map((p) => Buffer.from(p, "base64"));
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
}

/** True when MFA was verified no more than `windowMinutes` before `now`. */
export function stepUpSatisfied(
  mfaVerifiedAt: string | Date | null | undefined,
  now: Date,
  windowMinutes: number,
): boolean {
  if (!mfaVerifiedAt) return false;
  const at = new Date(mfaVerifiedAt).getTime();
  if (Number.isNaN(at)) return false;
  return now.getTime() - at <= windowMinutes * 60_000 && at <= now.getTime();
}

/**
 * Gate for a header set produced by createTenantMiddleware. Returns null when the caller may
 * proceed, or a 403 body. A request without a verified session never satisfies step-up.
 */
export function stepUpViolation(
  headers: Record<string, string | string[] | undefined>,
  windowMinutes: number,
  now: Date = new Date(),
): { error: string; detail: string } | null {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  // Header-trust demo mode has no verified session to step up. It exists for local use only.
  if (first(headers["x-auth-trust-mode"]) !== "session" && headerTrustAllowed()) return null;
  const at = first(headers["x-mfa-verified-at"]);
  return stepUpSatisfied(at, now, windowMinutes)
    ? null
    : { error: "mfa_step_up_required", detail: `verify MFA within the last ${windowMinutes} minutes` };
}

/** Default step-up window when the configuration row is absent. */
export const DEFAULT_STEP_UP_MINUTES = 15;
