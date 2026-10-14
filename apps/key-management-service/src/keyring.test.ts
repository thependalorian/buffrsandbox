import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { contextOf, decryptWith, dueForRotation, encryptWith, newDataKey, parseMaster, unwrapKey, versionOf, wrapKey } from "./keyring.js";

describe("wrap and unwrap", () => {
  it("round-trips a data key and refuses another key id or master", () => {
    const master = randomBytes(32);
    const dk = newDataKey();
    const w = wrapKey(master, dk, "k1");
    expect(unwrapKey(master, w, "k1").equals(dk)).toBe(true);
    expect(() => unwrapKey(master, w, "k2")).toThrow();
    expect(() => unwrapKey(randomBytes(32), w, "k1")).toThrow();
  });
});

describe("encrypt and decrypt", () => {
  const dk = newDataKey();
  const aad = contextOf("org-a", "DATA_ENCRYPTION", 2);
  it("round-trips and carries the key version", () => {
    const t = encryptWith(dk, Buffer.from("secret"), 2, aad);
    expect(versionOf(t)).toBe(2);
    expect(decryptWith(dk, t, aad).toString()).toBe("secret");
  });
  it("does not open under another tenant, a tampered token or another key", () => {
    const t = encryptWith(dk, Buffer.from("secret"), 2, aad);
    expect(() => decryptWith(dk, t, contextOf("org-b", "DATA_ENCRYPTION", 2))).toThrow();
    expect(() => decryptWith(dk, t.slice(0, -2) + "AA", aad)).toThrow();
    expect(() => decryptWith(newDataKey(), t, aad)).toThrow();
  });
  it("gives a fresh ciphertext each time", () => {
    expect(encryptWith(dk, Buffer.from("x"), 1, aad)).not.toBe(encryptWith(dk, Buffer.from("x"), 1, aad));
  });
});

describe("parseMaster and dueForRotation", () => {
  it("accepts only 32 bytes", () => {
    expect(parseMaster(randomBytes(32).toString("base64"))).not.toBeNull();
    expect(parseMaster(randomBytes(16).toString("base64"))).toBeNull();
    expect(parseMaster(undefined)).toBeNull();
  });
  it("is due at the rotation period", () => {
    const created = new Date("2026-07-01T00:00:00Z");
    expect(dueForRotation(created, 90, new Date("2026-09-28T23:59:00Z"))).toBe(false);
    expect(dueForRotation(created, 90, new Date("2026-09-29T00:00:00Z"))).toBe(true);
  });
});
