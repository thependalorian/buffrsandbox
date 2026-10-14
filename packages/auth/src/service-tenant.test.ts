import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createTenantMiddleware,
  decisionViolation,
  isTenantError,
  PLATFORM_OPERATOR_ORG_ID,
  requirePlatformAdmin,
  resolveTenantContext,
  restrictedAccess,
} from "./index.js";

const ORG = "a0000000-0000-4000-8000-000000000002";
const TOKEN = "service-token-for-tests-0123456789";

beforeEach(() => {
  vi.stubEnv("SANDBOX_SERVICE_TOKEN", TOKEN);
  vi.stubEnv("SANDBOX_ALLOW_HEADER_TRUST", "");
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

async function run(headers: Record<string, string>) {
  const req = { headers: { ...headers }, path: "/x" } as { headers: Record<string, string | string[] | undefined>; path: string };
  let status = 0; let body: unknown = null; let called = false;
  await createTenantMiddleware()(req, { status: (c: number) => ({ json: (b: unknown) => { status = c; body = b; } }) }, () => { called = true; });
  return { req, status, body, called };
}

describe("service calls", () => {
  it("resolve to service trust for the organisation named, with no user and no role", async () => {
    const r = await run({ "x-service-token": TOKEN, "x-org-id": ORG, "x-user-id": "forged-user", "x-member-role": "PLATFORM_ADMIN" });
    expect(r.called).toBe(true);
    expect(r.req.headers["x-org-id"]).toBe(ORG);
    expect(r.req.headers["x-auth-trust-mode"]).toBe("service");
    expect(r.req.headers["x-user-id"]).toBeUndefined();
    expect(r.req.headers["x-member-role"]).toBeUndefined();
    expect(r.req.headers["x-mfa-verified-at"]).toBeUndefined();
  });

  it("use the platform operator organisation for a lookup that names none", async () => {
    const ctx = await resolveTenantContext({ serviceCall: true });
    expect(isTenantError(ctx)).toBe(false);
    if (!isTenantError(ctx)) expect(ctx.orgId).toBe(PLATFORM_OPERATOR_ORG_ID);
  });

  it("need the exact token: a wrong or missing token is refused when header trust is off", async () => {
    expect((await run({ "x-service-token": "wrong", "x-org-id": ORG })).status).toBe(401);
    expect((await run({ "x-org-id": ORG })).status).toBe(401);
  });

  it("never satisfy a human gate: admin check, role gate, decision gate", async () => {
    const r = await run({ "x-service-token": TOKEN, "x-org-id": ORG });
    expect(requirePlatformAdmin(r.req.headers["x-member-role"])).toBe(false);
    expect(restrictedAccess(r.req.headers, ["REGULATOR", "PLATFORM_ADMIN"]).allowed).toBe(false);
    expect(decisionViolation(r.req.headers, 15)).not.toBeNull();
  });

  it("do not override a real session: a bearer token is still verified", async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ error: "invalid" }), { status: 401 }));
    const r = await run({ "x-service-token": TOKEN, "x-org-id": ORG, authorization: "Bearer abc" });
    expect(r.status).toBe(401);
    expect(fetch).toHaveBeenCalled();
  });
});
