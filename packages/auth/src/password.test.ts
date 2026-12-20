import { randomBytes, scryptSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password.js";

const oldHash = (pw: string): string => {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pw, salt, 64).toString("hex")}`;
};

describe("password hashing", () => {
  it("writes Argon2id in the PHC format and verifies it without asking for a rehash", async () => {
    const h = await hashPassword("correct horse battery staple");
    expect(h).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(await verifyPassword("correct horse battery staple", h)).toEqual({ ok: true, rehash: false });
  });

  it("refuses a wrong password and gives each hash its own salt", async () => {
    const a = await hashPassword("same password here");
    const b = await hashPassword("same password here");
    expect(a).not.toBe(b);
    expect((await verifyPassword("another password", a)).ok).toBe(false);
  });

  it("still verifies the earlier scrypt scheme and says it needs a rehash", async () => {
    const h = oldHash("legacy password 1");
    expect(await verifyPassword("legacy password 1", h)).toEqual({ ok: true, rehash: true });
    expect((await verifyPassword("legacy password 2", h)).ok).toBe(false);
  });

  it("verifies an Argon2id hash made with weaker parameters and asks for a rehash", async () => {
    // Build a hash with m=8192,t=1 by hand using the same module's primitives through the PHC fields.
    const { argon2Sync } = await import("node:crypto");
    const nonce = randomBytes(16);
    const tag = argon2Sync("argon2id", { message: Buffer.from("a strong password!"), nonce, memory: 8192, passes: 1, parallelism: 1, tagLength: 32 });
    const b64 = (b: Buffer): string => b.toString("base64").replace(/=+$/, "");
    const weak = `$argon2id$v=19$m=8192,t=1,p=1$${b64(nonce)}$${b64(tag)}`;
    expect(await verifyPassword("a strong password!", weak)).toEqual({ ok: true, rehash: true });
    expect((await verifyPassword("not that password", weak)).ok).toBe(false);
  });

  it("never matches a malformed or empty stored value", async () => {
    for (const bad of ["", "nonsense", ":", "abc:", ":abc", "$argon2id$v=19$m=1$x$y", "zz:zz"]) {
      expect((await verifyPassword("whatever password", bad)).ok, bad).toBe(false);
    }
  });
});
