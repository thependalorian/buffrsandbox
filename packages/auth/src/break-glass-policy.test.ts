import { describe, expect, it } from "vitest";
import { breakGlassPolicyFromRows, FALLBACK_BREAK_GLASS_POLICY as P, grantActive, grantExpiry, mayDecide } from "./break-glass-policy.js";

const NOW = new Date("2026-10-13T08:00:00Z");

describe("grantExpiry and grantActive", () => {
  it("expires after eight hours", () => {
    const exp = grantExpiry(NOW, P);
    expect(exp).toEqual(new Date("2026-10-13T16:00:00Z"));
    expect(grantActive({ status: "APPROVED", expiresAt: exp }, new Date("2026-10-13T15:59:00Z"))).toBe(true);
    expect(grantActive({ status: "APPROVED", expiresAt: exp }, new Date("2026-10-13T16:00:00Z"))).toBe(false);
  });
  it("is never active unless approved", () => {
    const exp = grantExpiry(NOW, P);
    for (const status of ["REQUESTED", "DENIED", "REVOKED"]) expect(grantActive({ status, expiresAt: exp }, NOW)).toBe(false);
  });
});

describe("mayDecide", () => {
  it("lets a tenant owner decide", () => expect(mayDecide("op", "u1", "OWNER", P)).toEqual({ ok: true }));
  it("refuses the requester, a non-member and a plain member", () => {
    expect(mayDecide("op", "op", "OWNER", P)).toEqual({ ok: false, error: "requester_cannot_decide_own_request" });
    expect(mayDecide("op", "u1", null, P)).toEqual({ ok: false, error: "decider_not_a_member_of_the_tenant" });
    expect(mayDecide("op", "u1", "MEMBER", P)).toEqual({ ok: false, error: "decider_role_not_permitted" });
  });
});

describe("breakGlassPolicyFromRows", () => {
  it("reads configuration and falls back", () => {
    expect(breakGlassPolicyFromRows([{ code: "EXPIRY_HOURS", metadata: { value: 4 } }])).toEqual({ expiryHours: 4, approverRoles: ["OWNER", "ADMIN"] });
  });
});
