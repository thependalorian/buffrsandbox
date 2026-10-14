// Envelope encryption for the key management service. A data key is random, wrapped by a
// master key held outside the database, and used with AES-256-GCM. Key material never
// leaves this service in clear.
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGO = "aes-256-gcm";

export function parseMaster(b64: string | undefined): Buffer | null {
  if (!b64) return null;
  const k = Buffer.from(b64, "base64");
  return k.length === 32 ? k : null;
}

export function newDataKey(): Buffer {
  return randomBytes(32);
}

function seal(key: Buffer, plaintext: Buffer, aad: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv(ALGO, key, iv);
  c.setAAD(Buffer.from(aad));
  const ct = Buffer.concat([c.update(plaintext), c.final()]);
  return [iv.toString("base64url"), c.getAuthTag().toString("base64url"), ct.toString("base64url")].join(".");
}

function open(key: Buffer, sealed: string, aad: string): Buffer {
  const [iv, tag, ct] = sealed.split(".");
  if (!iv || !tag || !ct) throw new Error("malformed_ciphertext");
  const d = createDecipheriv(ALGO, key, Buffer.from(iv, "base64url"));
  d.setAAD(Buffer.from(aad));
  d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(ct, "base64url")), d.final()]);
}

export const wrapKey = (master: Buffer, dataKey: Buffer, keyId: string) => seal(master, dataKey, `wrap:${keyId}`);
export const unwrapKey = (master: Buffer, wrapped: string, keyId: string) => open(master, wrapped, `wrap:${keyId}`);

/** The context binds a ciphertext to its tenant, purpose and key version, so it opens nowhere else. */
export function contextOf(orgId: string, purpose: string, version: number, extra = ""): string {
  return `org:${orgId}|purpose:${purpose}|v:${version}|${extra}`;
}

export function encryptWith(dataKey: Buffer, plaintext: Buffer, version: number, aad: string): string {
  return `kv${version}.${seal(dataKey, plaintext, aad)}`;
}

export function versionOf(token: string): number | null {
  const m = /^kv(\d+)\./.exec(token);
  return m ? Number(m[1]) : null;
}

export function decryptWith(dataKey: Buffer, token: string, aad: string): Buffer {
  return open(dataKey, token.replace(/^kv\d+\./, ""), aad);
}

/** Keys older than their rotation period are due. */
export function dueForRotation(createdAt: Date, rotationDays: number, now: Date): boolean {
  return now.getTime() - createdAt.getTime() >= rotationDays * 86_400_000;
}
