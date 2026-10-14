import { describe, expect, it } from "vitest";
import {
  base32Decode, base32Encode, decryptSecret, encryptSecret, generateTotpSecret, parseMfaKey,
  stepUpSatisfied, stepUpViolation, totpCode, totpStep, verifyTotp,
} from "./mfa.js";

// RFC 6238 appendix B, SHA1 secret "12345678901234567890", six digit truncation of the listed codes.
const RFC_SECRET = base32Encode(Buffer.from("12345678901234567890"));

describe("totp", () => {
  it("matches the RFC 6238 test vectors", () => {
    expect(totpCode(RFC_SECRET, totpStep(59_000))).toBe("287082");
    expect(totpCode(RFC_SECRET, totpStep(1_111_111_109_000))).toBe("081804");
    expect(totpCode(RFC_SECRET, totpStep(1_234_567_890_000))).toBe("005924");
  });
  it("round-trips base32", () => {
    const raw = Buffer.from("hello mfa secret");
    expect(base32Decode(base32Encode(raw)).equals(raw)).toBe(true);
    expect(generateTotpSecret()).toMatch(/^[A-Z2-7]{32}$/);
  });
  it("accepts the current and adjacent step and rejects others", () => {
    const now = 1_234_567_890_000;
    const step = totpStep(now);
    expect(verifyTotp(RFC_SECRET, totpCode(RFC_SECRET, step), now, null)).toBe(step);
    expect(verifyTotp(RFC_SECRET, totpCode(RFC_SECRET, step - 1), now, null)).toBe(step - 1);
    expect(verifyTotp(RFC_SECRET, totpCode(RFC_SECRET, step + 5), now, null)).toBeNull();
    expect(verifyTotp(RFC_SECRET, "12345", now, null)).toBeNull();
    expect(verifyTotp(RFC_SECRET, "abcdef", now, null)).toBeNull();
  });
  it("refuses a replayed step", () => {
    const now = 1_234_567_890_000;
    const step = totpStep(now);
    const code = totpCode(RFC_SECRET, step);
    expect(verifyTotp(RFC_SECRET, code, now, step)).toBeNull();
    expect(verifyTotp(RFC_SECRET, code, now, step - 1)).toBe(step);
  });
});

describe("secret encryption", () => {
  const key = parseMfaKey(Buffer.alloc(32, 7).toString("base64"));
  it("round-trips and uses a fresh nonce", () => {
    const a = encryptSecret("JBSWY3DPEHPK3PXP", key);
    const b = encryptSecret("JBSWY3DPEHPK3PXP", key);
    expect(a).not.toBe(b);
    expect(decryptSecret(a, key)).toBe("JBSWY3DPEHPK3PXP");
  });
  it("fails to decrypt with the wrong key or a tampered value", () => {
    const stored = encryptSecret("JBSWY3DPEHPK3PXP", key);
    expect(() => decryptSecret(stored, parseMfaKey(Buffer.alloc(32, 9).toString("base64")))).toThrow();
    const [iv, tag, enc] = stored.split(".");
    const flipped = Buffer.from(enc, "base64");
    flipped[0] ^= 1;
    expect(() => decryptSecret([iv, tag, flipped.toString("base64")].join("."), key)).toThrow();
  });
  it("rejects a missing or short key", () => {
    expect(() => parseMfaKey(undefined)).toThrow();
    expect(() => parseMfaKey(Buffer.alloc(16).toString("base64"))).toThrow();
  });
});

describe("step-up", () => {
  const now = new Date("2026-10-14T12:00:00Z");
  it("accepts a recent verification and refuses stale, missing and future ones", () => {
    expect(stepUpSatisfied("2026-10-14T11:50:00Z", now, 15)).toBe(true);
    expect(stepUpSatisfied("2026-10-14T11:40:00Z", now, 15)).toBe(false);
    expect(stepUpSatisfied(null, now, 15)).toBe(false);
    expect(stepUpSatisfied("not a date", now, 15)).toBe(false);
    expect(stepUpSatisfied("2026-10-14T12:30:00Z", now, 15)).toBe(false);
  });
  it("builds a 403 body from the middleware header", () => {
    expect(stepUpViolation({ "x-mfa-verified-at": "2026-10-14T11:55:00Z" }, 15, now)).toBeNull();
    expect(stepUpViolation({}, 15, now)).toMatchObject({ error: "mfa_step_up_required" });
  });
});
