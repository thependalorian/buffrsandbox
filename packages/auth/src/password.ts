import { argon2, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/**
 * Password hashing for user accounts (standard PW-1). New hashes are Argon2id in the PHC string format
 * `$argon2id$v=19$m=<KiB>,t=<passes>,p=<lanes>$<salt>$<tag>` with the OWASP minimum parameters. A hash written by the earlier
 * scheme (`<hex salt>:<hex scrypt>`) still verifies and reports that it needs a rehash, so the caller rewrites it after a correct sign-in.
 * Node 24.7 or later provides `crypto.argon2`.
 */
export const ARGON2_PARAMS = { memory: 19456, passes: 2, parallelism: 1, tagLength: 32 } as const;

export type PasswordCheck = {
  /** The password matches the stored hash. */
  ok: boolean;
  /** The stored hash is the old scheme or weaker than the current parameters; rewrite it only when `ok` is true. */
  rehash: boolean;
};

const b64 = (b: Buffer): string => b.toString("base64").replace(/=+$/, "");

type Argon2Params = { memory: number; passes: number; parallelism: number; tagLength: number };

function argon2Async(message: string, nonce: Buffer, p: Argon2Params): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    argon2("argon2id", { message: Buffer.from(message, "utf8"), nonce, ...p }, (err, key) => (err ? reject(err) : resolve(key)));
  });
}

function scryptAsync(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => scrypt(password, salt, 64, (err, key) => (err ? reject(err) : resolve(key))));
}

/** Hash a password with Argon2id and a fresh 16-byte salt. */
export async function hashPassword(password: string): Promise<string> {
  const nonce = randomBytes(16);
  const tag = await argon2Async(password, nonce, ARGON2_PARAMS);
  const { memory: m, passes: t, parallelism: p } = ARGON2_PARAMS;
  return `$argon2id$v=19$m=${m},t=${t},p=${p}$${b64(nonce)}$${b64(tag)}`;
}

const PHC = /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/;

const sameBytes = (a: Buffer, b: Buffer): boolean => a.length === b.length && timingSafeEqual(a, b);

/** Check a password against a stored hash of either scheme. A malformed or empty stored value never matches. */
export async function verifyPassword(password: string, stored: string): Promise<PasswordCheck> {
  const m = PHC.exec(stored);
  if (m) {
    const memory = Number(m[1]);
    const passes = Number(m[2]);
    const parallelism = Number(m[3]);
    const expected = Buffer.from(m[5]!, "base64");
    const tag = await argon2Async(password, Buffer.from(m[4]!, "base64"), { memory, passes, parallelism, tagLength: expected.length });
    const weaker = memory < ARGON2_PARAMS.memory || passes < ARGON2_PARAMS.passes;
    return { ok: sameBytes(tag, expected), rehash: weaker };
  }
  const [salt, hash] = stored.split(":");
  if (!salt || !hash || !/^[0-9a-f]+$/i.test(hash)) return { ok: false, rehash: false };
  const expected = Buffer.from(hash, "hex");
  const candidate = await scryptAsync(password, salt);
  return { ok: sameBytes(candidate, expected), rehash: true };
}
