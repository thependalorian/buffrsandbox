import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createTenantMiddleware,
  isTenantError,
  PLATFORM_OPERATOR_ORG_ID,
  resolveTenantContext,
  restrictedAccess,
} from "./index.js";

const ORG_A = "a0000000-0000-4000-8000-000000000002";
const ORG_SPOOF = "ffffffff-ffff-4fff-8fff-ffffffffffff";

describe("resolveTenantContext", () => {
  const originalFetch = global.fetch;
  const originalTrust = process.env.SANDBOX_ALLOW_HEADER_TRUST;

  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalTrust === undefined) delete process.env.SANDBOX_ALLOW_HEADER_TRUST;
    else process.env.SANDBOX_ALLOW_HEADER_TRUST = originalTrust;
    vi.restoreAllMocks();
  });

  it("trusts x-org-id header when no bearer and header-trust is explicitly on", async () => {
    process.env.SANDBOX_ALLOW_HEADER_TRUST = "true";
    const ctx = await resolveTenantContext({ orgIdHeader: ORG_A });
    expect(isTenantError(ctx)).toBe(false);
    if (!isTenantError(ctx)) {
      expect(ctx.orgId).toBe(ORG_A);
      expect(ctx.trustMode).toBe("header");
    }
  });

  it("falls back to the platform operator org when header-trust is on and no org header is sent", async () => {
    process.env.SANDBOX_ALLOW_HEADER_TRUST = "true";
    const ctx = await resolveTenantContext({});
    expect(isTenantError(ctx)).toBe(false);
    if (!isTenantError(ctx)) {
      expect(ctx.orgId).toBe(PLATFORM_OPERATOR_ORG_ID);
      expect(ctx.trustMode).toBe("operator_fallback");
    }
  });

  it("fails closed by default: a forged x-org-id with no bearer and no opt-in is refused", async () => {
    delete process.env.SANDBOX_ALLOW_HEADER_TRUST;
    const ctx = await resolveTenantContext({ orgIdHeader: ORG_SPOOF });
    expect(isTenantError(ctx)).toBe(true);
    if (isTenantError(ctx)) expect(ctx.error).toBe("unauthorized");
  });

  it("fails closed with no bearer when SANDBOX_ALLOW_HEADER_TRUST=false", async () => {
    process.env.SANDBOX_ALLOW_HEADER_TRUST = "false";
    const ctx = await resolveTenantContext({ orgIdHeader: ORG_SPOOF });
    expect(isTenantError(ctx)).toBe(true);
    if (isTenantError(ctx)) {
      expect(ctx.error).toBe("unauthorized");
    }
  });

  it("regression: a verified session resolves memberRole from the top-level user_role field (data.role), not membership.member_role", async () => {
    delete process.env.SANDBOX_ALLOW_HEADER_TRUST;
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        user_id: "u1",
        role: "PLATFORM_ADMIN", // user_role domain
        memberships: [{ org_id: ORG_A, member_role: "MEMBER" }], // organization_member_role domain — must NOT be used
      }),
    });
    const ctx = await resolveTenantContext({ authorization: "Bearer tok" });
    expect(isTenantError(ctx)).toBe(false);
    if (!isTenantError(ctx)) {
      expect(ctx.trustMode).toBe("session");
      expect(ctx.memberRole).toBe("PLATFORM_ADMIN");
    }
  });

  it("rejects a client x-org-id not in the verified session's memberships when header-trust is off", async () => {
    process.env.SANDBOX_ALLOW_HEADER_TRUST = "false";
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        user_id: "u1",
        role: "HOST_OPS",
        memberships: [{ org_id: ORG_A, member_role: "MEMBER" }],
      }),
    });
    const ctx = await resolveTenantContext({
      authorization: "Bearer tok",
      orgIdHeader: ORG_SPOOF,
    });
    expect(isTenantError(ctx)).toBe(true);
    if (isTenantError(ctx)) {
      expect(ctx.error).toBe("org_not_in_memberships");
    }
  });
});

describe("createTenantMiddleware", () => {
  const originalFetch = global.fetch;
  const originalTrust = process.env.SANDBOX_ALLOW_HEADER_TRUST;

  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalTrust === undefined) delete process.env.SANDBOX_ALLOW_HEADER_TRUST;
    else process.env.SANDBOX_ALLOW_HEADER_TRUST = originalTrust;
    vi.restoreAllMocks();
  });

  function makeReq(headers: Record<string, string>) {
    return { headers: { ...headers }, path: "/standards" };
  }

  function makeRes() {
    const res = {
      statusCode: 0,
      body: undefined as unknown,
      status(code: number) {
        res.statusCode = code;
        return { json: (b: unknown) => (res.body = b) };
      },
    };
    return res;
  }

  it("regression: strips a client-supplied x-member-role in header-trust mode instead of passing it through unverified", async () => {
    process.env.SANDBOX_ALLOW_HEADER_TRUST = "true";
    const middleware = createTenantMiddleware();
    const req = makeReq({
      "x-org-id": ORG_A,
      "x-member-role": "PLATFORM_ADMIN", // spoofed by the client
    });
    const res = makeRes();
    const next = vi.fn();

    await middleware(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.headers["x-auth-trust-mode"]).toBe("header");
    expect(req.headers["x-member-role"]).toBeUndefined();
  });

  it("passes through the verified session's resolved role, not the client's", async () => {
    delete process.env.SANDBOX_ALLOW_HEADER_TRUST;
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        user_id: "u1",
        role: "PLATFORM_ADMIN",
        memberships: [{ org_id: ORG_A, member_role: "MEMBER" }],
      }),
    });
    const middleware = createTenantMiddleware();
    const req = makeReq({
      authorization: "Bearer tok",
      "x-org-id": ORG_A,
    });
    const res = makeRes();
    const next = vi.fn();

    await middleware(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.headers["x-auth-trust-mode"]).toBe("session");
    expect(req.headers["x-member-role"]).toBe("PLATFORM_ADMIN");
  });

  it("rejects with 401 when header-trust is off and no bearer is present", async () => {
    process.env.SANDBOX_ALLOW_HEADER_TRUST = "false";
    const middleware = createTenantMiddleware();
    const req = makeReq({ "x-org-id": ORG_SPOOF, "x-member-role": "PLATFORM_ADMIN" });
    const res = makeRes();
    const next = vi.fn();

    await middleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(401);
  });
});

describe("restrictedAccess (tipping-off guard)", () => {
  const originalTrust = process.env.SANDBOX_ALLOW_HEADER_TRUST;
  afterEach(() => {
    if (originalTrust === undefined) delete process.env.SANDBOX_ALLOW_HEADER_TRUST;
    else process.env.SANDBOX_ALLOW_HEADER_TRUST = originalTrust;
  });

  it("allows a verified session with a permitted role", () => {
    const r = restrictedAccess({ "x-auth-trust-mode": "session", "x-member-role": "REGULATOR" }, ["REGULATOR", "PLATFORM_ADMIN"]);
    expect(r).toMatchObject({ allowed: true, basis: "session_role" });
  });

  it("denies a verified session with an innovator role", () => {
    const r = restrictedAccess({ "x-auth-trust-mode": "session", "x-member-role": "INNOVATOR_USER" }, ["REGULATOR", "PLATFORM_ADMIN"]);
    expect(r).toMatchObject({ allowed: false, basis: "denied" });
  });

  it("labels header-trust access as demo rather than enforced", () => {
    process.env.SANDBOX_ALLOW_HEADER_TRUST = "true";
    const r = restrictedAccess({ "x-auth-trust-mode": "header" }, ["REGULATOR"]);
    expect(r).toMatchObject({ allowed: true, basis: "header_trust_demo" });
  });

  it("denies when header trust is disabled and there is no session", () => {
    process.env.SANDBOX_ALLOW_HEADER_TRUST = "false";
    const r = restrictedAccess({ "x-auth-trust-mode": "header" }, ["REGULATOR"]);
    expect(r).toMatchObject({ allowed: false, basis: "denied" });
  });
});
