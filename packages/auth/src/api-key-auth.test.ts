import { afterEach, describe, expect, it, vi } from "vitest";
import { apiKeyPrefixes, createTenantMiddleware, DEFAULT_API_KEY_PREFIXES, verifyApiKey } from "./index.js";

const KEY = `bs_${"a".repeat(32)}`;
const ORG = "b0000000-0000-4000-8000-000000000002";
const live = { api_key_id: "k1", org_id: ORG, label: "ci", workspace_id: null, dataset_codes: [] };

const stub = (body: unknown, ok = true) => vi.stubGlobal("fetch", vi.fn(async () => ({ ok, json: async () => body })));
afterEach(() => vi.unstubAllGlobals());

const run = async (headers: Record<string, string>) => {
  const req = { headers: { ...headers }, method: "GET", path: "/things" };
  let status = 0; let body: unknown; let nexted = false;
  const res = { status: (c: number) => { status = c; return { json: (b: unknown) => { body = b; } }; }, json: () => undefined };
  await createTenantMiddleware()(req, res, () => { nexted = true; });
  return { req, status, body, nexted };
};

describe("API key prefixes", () => {
  it("defaults, and never lists identity", () => {
    expect(apiKeyPrefixes(undefined)).toEqual(DEFAULT_API_KEY_PREFIXES);
    expect(apiKeyPrefixes("bank, identity ,synthetic")).toEqual(["bank", "synthetic"]);
  });
});

describe("verifyApiKey", () => {
  it("refuses a key of the wrong shape without calling identity", async () => {
    const f = vi.fn(); vi.stubGlobal("fetch", f);
    expect(await verifyApiKey({ apiKey: "nope" })).toEqual({ error: "invalid_or_revoked_api_key" });
    expect(f).not.toHaveBeenCalled();
  });
  it("returns the principal for a live key", async () => {
    stub(live);
    expect(await verifyApiKey({ apiKey: KEY })).toMatchObject({ apiKeyId: "k1", orgId: ORG });
  });
  it("passes identity's refusal through, and reports an unreachable identity", async () => {
    stub({ error: "key_scope_workspace_mismatch" });
    expect(await verifyApiKey({ apiKey: KEY })).toEqual({ error: "key_scope_workspace_mismatch" });
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
    expect(await verifyApiKey({ apiKey: KEY })).toEqual({ error: "api_key_verification_unavailable" });
  });
});

describe("tenant middleware with an API key", () => {
  it("binds the key's organisation, no user and no role, and ignores spoofed headers", async () => {
    stub(live);
    const r = await run({ "x-api-key": KEY, "x-user-id": "spoof", "x-member-role": "PLATFORM_ADMIN", "x-mfa-verified-at": "now", "x-api-key-id": "spoof" });
    expect(r.nexted).toBe(true);
    expect(r.req.headers).toMatchObject({ "x-org-id": ORG, "x-auth-trust-mode": "api_key", "x-api-key-id": "k1" });
    for (const h of ["x-user-id", "x-member-role", "x-mfa-verified-at"]) expect(r.req.headers).not.toHaveProperty(h);
  });
  it("refuses a revoked key, an org the key does not own, and a client-supplied key id with no key", async () => {
    stub({ error: "invalid_or_revoked_api_key" });
    expect((await run({ "x-api-key": KEY })).status).toBe(401);
    stub(live);
    const other = await run({ "x-api-key": KEY, "x-org-id": "c0000000-0000-4000-8000-000000000003" });
    expect(other.status).toBe(401);
    expect(other.body).toMatchObject({ error: "org_not_in_key_scope" });
    expect((await run({ "x-api-key-id": "spoof" })).status).toBe(401);
  });
});
