import { describe, expect, it } from "vitest";
import { checkScope, FALLBACK_API_KEY_POLICY as P, policyFromRows, renewalDue, resolveExpiry, rotationExpiry } from "./api-key-policy.js";

const NOW = new Date("2026-10-13T08:00:00Z");

describe("resolveExpiry", () => {
  it("defaults to 30 days", () => {
    expect(resolveExpiry(NOW, undefined, P)).toEqual({ expiresAt: new Date("2026-11-12T08:00:00Z") });
  });
  it("refuses a past date and a date beyond the maximum", () => {
    expect(resolveExpiry(NOW, "2026-10-01T00:00:00Z", P)).toEqual({ error: "expires_at_invalid" });
    expect(resolveExpiry(NOW, "2027-06-01T00:00:00Z", P)).toEqual({ error: "expires_at_beyond_policy_maximum" });
  });
  it("accepts a date inside the policy", () => {
    expect(resolveExpiry(NOW, "2026-10-20T00:00:00Z", P)).toEqual({ expiresAt: new Date("2026-10-20T00:00:00Z") });
  });
});

describe("rotationExpiry", () => {
  it("gives the old key the grace period", () => {
    expect(rotationExpiry(NOW, new Date("2026-11-01T00:00:00Z"), P)).toEqual(new Date("2026-10-14T08:00:00Z"));
  });
  it("never extends a key which expires sooner", () => {
    const soon = new Date("2026-10-13T10:00:00Z");
    expect(rotationExpiry(NOW, soon, P)).toEqual(soon);
  });
});

describe("checkScope", () => {
  it("passes an unscoped key", () => {
    expect(checkScope({ workspaceId: null, datasets: [] }, { workspaceId: "w1" })).toEqual({ ok: true });
  });
  it("refuses another workspace and another dataset", () => {
    const scope = { workspaceId: "w1", datasets: ["retail_v1"] };
    expect(checkScope(scope, { workspaceId: "w2" })).toEqual({ ok: false, error: "key_scope_workspace_mismatch" });
    expect(checkScope(scope, { workspaceId: "w1", dataset: "sme_v1" })).toEqual({ ok: false, error: "key_scope_dataset_mismatch" });
    expect(checkScope(scope, { workspaceId: "w1", dataset: "retail_v1" })).toEqual({ ok: true });
  });
});

describe("policyFromRows", () => {
  it("reads configuration and falls back on bad rows", () => {
    expect(policyFromRows([{ code: "DEFAULT_EXPIRY_DAYS", metadata: { value: 14 } }, { code: "MAX_EXPIRY_DAYS", metadata: {} }]))
      .toEqual({ defaultExpiryDays: 14, maxExpiryDays: 90, rotationGraceHours: 24, renewalWindowDays: 7 });
  });
});

describe("renewalDue", () => {
  const now = new Date("2026-12-16T00:00:00Z");
  const inDays = (d: number) => new Date(now.getTime() + d * 86_400_000);
  it("waits while the key has more than the window left", () => {
    expect(renewalDue(now, inDays(20), P)).toEqual({ due: false });
  });
  it("renews inside the window, and a lapsed key, to the default expiry from now", () => {
    expect(renewalDue(now, inDays(3), P)).toEqual({ due: true, expiresAt: inDays(30) });
    expect(renewalDue(now, inDays(-2), P)).toEqual({ due: true, expiresAt: inDays(30) });
  });
  it("renews a key with no expiry to a dated one", () => {
    expect(renewalDue(now, null, P)).toEqual({ due: true, expiresAt: inDays(30) });
  });
});
