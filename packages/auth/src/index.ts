import { requestIdMiddleware } from "./request-context.js";
import { headerTrustAllowed } from "./boot-guard.js";
import { MFA_REQUIRED_ROLES, stepUpViolation } from "./mfa.js";
import { applyErrorStatus } from "./error-status.js";
import { applyPagination } from "./pagination.js";
import { isServiceCall } from "./service-token.js";
import { presentedApiKey, verifyApiKey } from "./api-key-auth.js";
export * from "./boot-guard.js";
export * from "./api-key-auth.js";
export * from "./third-party-routes.js";

/** The fixed organisation id of the platform operator, whose own records (incidents, vendors, synthetic data) belong to it. */
export const PLATFORM_OPERATOR_ORG_ID =
  "a0000000-0000-4000-8000-000000000001";

export type OrgType =
  | "PLATFORM_OPERATOR"
  | "HOST"
  | "INNOVATOR"
  | "REGULATOR"
  | "VENDOR";

export type TenantContext = {
  orgId: string;
  userId: string | null;
  trustMode: "session" | "header" | "operator_fallback" | "service" | "api_key";
  /** Set only when trustMode is "api_key": the key that authenticated the request. */
  apiKeyId?: string;
  memberRole?: string | null;
  /** ISO time of the last MFA verification on this session; null when never verified. */
  mfaVerifiedAt?: string | null;
};

export type TenantError = { error: string; detail?: string };

/**
 * Resolve tenant org for money-path services.
 *
 * - Bearer session (identity /sessions/verify + memberships): preferred.
 * - Client x-org-id allowed only when SANDBOX_ALLOW_HEADER_TRUST is "true"
 *   (default false; set to "true" for local curl only).
 * - Unless SANDBOX_ALLOW_HEADER_TRUST=true, Bearer + membership binding is required.
 */
export async function resolveTenantContext(opts: {
  authorization?: string;
  orgIdHeader?: string;
  upstreamIdentity?: string;
  /** True when the request carries a valid service token (see isServiceCall). */
  serviceCall?: boolean;
  /** An `x-api-key` credential. Used only when there is no Bearer session and no service call. */
  apiKey?: string;
  /** `x-workspace-id`: a workspace-scoped key passes only for its own workspace. */
  workspaceId?: string;
}): Promise<TenantContext | TenantError> {
  const allowHeader = headerTrustAllowed();
  const identity =
    opts.upstreamIdentity ||
    process.env.UPSTREAM_IDENTITY ||
    "http://127.0.0.1:3001";
  const auth = opts.authorization;
  const headerOrg = opts.orgIdHeader?.trim() || "";

  // A platform service calling another on its own behalf: no session, no user, no role. The
  // organisation is the one the caller names (platform-level lookups name none).
  if (opts.serviceCall && !(auth && auth.startsWith("Bearer "))) {
    return { orgId: headerOrg || PLATFORM_OPERATOR_ORG_ID, userId: null, trustMode: "service" };
  }

  // A participant's application: an organisation, no user, no role. The key's organisation is the only one it can act in.
  if (opts.apiKey && !(auth && auth.startsWith("Bearer "))) {
    const k = await verifyApiKey({ apiKey: opts.apiKey, workspaceId: opts.workspaceId, upstreamIdentity: identity });
    if ("error" in k) return { error: "unauthorized", detail: k.error };
    if (headerOrg && headerOrg !== k.orgId) return { error: "org_not_in_key_scope", detail: "x-org-id must be the organisation the key belongs to" };
    return { orgId: k.orgId, userId: null, trustMode: "api_key", apiKeyId: k.apiKeyId };
  }

  if (auth && auth.startsWith("Bearer ")) {
    try {
      const r = await fetch(`${identity}/sessions/verify`, {
        headers: { authorization: auth },
      });
      if (r.ok) {
        const data = (await r.json()) as {
          error?: string;
          user_id?: string;
          role?: string;
          mfa_verified_at?: string | null;
          memberships?: Array<{ org_id: string; member_role?: string }>;
        };
        if (!data.error && data.user_id) {
          const memberships = data.memberships || [];
          // Admin/MFA checks (requirePlatformAdmin, mfaRequiredForRole) test
          // against the user_role domain (PLATFORM_ADMIN/HOST_OPS/...), which
          // only /sessions/verify's top-level `role` field carries — never
          // membership.member_role (a different domain: OWNER/MEMBER/ADMIN,
          // an org-membership tier, not a platform-wide role). Passing the
          // wrong one here previously meant a real PLATFORM_ADMIN user would
          // fail requirePlatformAdmin() once session verification is in use.
          const userRole = data.role || null;
          if (headerOrg) {
            const m = memberships.find((x) => x.org_id === headerOrg);
            if (m) {
              return {
                orgId: headerOrg,
                userId: data.user_id,
                trustMode: "session",
                memberRole: userRole,
                mfaVerifiedAt: data.mfa_verified_at ?? null,
              };
            }
            if (!allowHeader) {
              return {
                error: "org_not_in_memberships",
                detail: "x-org-id must match a membership for this session",
              };
            }
          }
          if (memberships.length > 0) {
            return {
              orgId: memberships[0].org_id,
              userId: data.user_id,
              trustMode: "session",
              memberRole: userRole,
                mfaVerifiedAt: data.mfa_verified_at ?? null,
            };
          }
          if (allowHeader && headerOrg) {
            return {
              orgId: headerOrg,
              userId: data.user_id,
              trustMode: "header",
            };
          }
          if (allowHeader) {
            return {
              orgId: PLATFORM_OPERATOR_ORG_ID,
              userId: data.user_id,
              trustMode: "operator_fallback",
            };
          }
          return { error: "no_org_membership" };
        }
      }
    } catch {
      // fall through
    }
    if (!allowHeader) {
      return { error: "unauthorized", detail: "session_verify_failed" };
    }
  }

  if (allowHeader && headerOrg) {
    return { orgId: headerOrg, userId: null, trustMode: "header" };
  }
  if (allowHeader) {
    return {
      orgId: PLATFORM_OPERATOR_ORG_ID,
      userId: null,
      trustMode: "operator_fallback",
    };
  }
  return { error: "unauthorized", detail: "bearer_required" };
}

/** Narrow a tenant resolution result to its error case. */
export function isTenantError(
  v: TenantContext | TenantError,
): v is TenantError {
  return "error" in v;
}

/**
 * Express middleware: rewrites x-org-id / x-user-id / x-auth-trust-mode from
 * resolveTenantContext. Use on money-path Nest services (app.use before listen).
 * open-questions A7/A9/N94 — marks header vs session trust for audit credibility.
 */
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * `openRoutes` lists routes that carry no platform session on purpose, such as the OAuth endpoints a third party calls with
 * its own client credentials. Each entry is "METHOD /path" (a trailing * matches any suffix). The handler must authenticate the
 * caller itself, and the route must be listed with a reason in docs/API.md §8.
 */
export function createTenantMiddleware(options: { openRoutes?: string[] } = {}) {
  const open = (options.openRoutes ?? []).map((r) => {
    const [method, path] = r.split(" ");
    return { method, prefix: path.endsWith("*") ? path.slice(0, -1) : null, exact: path.endsWith("*") ? null : path };
  });
  const isOpen = (method: string | undefined, path: string | undefined) =>
    open.some((o) => o.method === (method || "GET").toUpperCase() && (o.exact !== null ? o.exact === path : (path || "").startsWith(o.prefix as string)));
  const handle = async (
    req: {
      headers: Record<string, string | string[] | undefined>;
      method?: string;
      path?: string;
      query?: Record<string, unknown>;
    },
    res: {
      statusCode?: number;
      status: (code: number) => { json: (body: unknown) => void };
      json?: (body: unknown) => unknown;
    },
    next: (err?: unknown) => void,
  ) => {
    applyErrorStatus(res);
    applyPagination(req, res);
    const auth = String(req.headers["authorization"] || "");
    const orgHdr = String(req.headers["x-org-id"] || "");
    // Health stays open for compose probes
    if (req.path === "/health" || req.path === "health" || isOpen(req.method, req.path)) {
      next();
      return;
    }
    if (orgHdr && !UUID_PATTERN.test(orgHdr)) {
      res.status(400).json({ error: "invalid_org_id" });
      return;
    }
    try {
      const ctx = await resolveTenantContext({
        authorization: auth || undefined,
        orgIdHeader: orgHdr || undefined,
        serviceCall: isServiceCall(req.headers),
        apiKey: presentedApiKey(req.headers),
        workspaceId: String(req.headers["x-workspace-id"] || "") || undefined,
      });
      if (isTenantError(ctx)) {
        res.status(401).json(ctx);
        return;
      }
      req.headers["x-org-id"] = ctx.orgId;
      req.headers["x-auth-trust-mode"] = ctx.trustMode;
      if (ctx.userId) req.headers["x-user-id"] = ctx.userId;
      else if (ctx.trustMode === "service" || ctx.trustMode === "api_key") delete req.headers["x-user-id"];
      // The key id is attribution for audit. A client never supplies it.
      if (ctx.trustMode === "api_key" && ctx.apiKeyId) req.headers["x-api-key-id"] = ctx.apiKeyId;
      else delete req.headers["x-api-key-id"];
      // Role is a privilege claim, not a tenant-scoping value like x-org-id —
      // it must never pass through unverified. Only a real Bearer session
      // (trustMode === "session") ever produces a resolved role; outside that,
      // clear whatever the client sent so requirePlatformAdmin()/
      // mfaRequiredForRole() can never be satisfied by a spoofed header, even
      // though x-org-id itself is deliberately still client-trustable in
      // header-trust mode (A7's own accepted, trigger-gated sandbox model).
      if (ctx.trustMode === "session" && ctx.memberRole) {
        req.headers["x-member-role"] = ctx.memberRole;
      } else {
        delete req.headers["x-member-role"];
      }
      // Same rule for the MFA timestamp: only a verified session carries it.
      if (ctx.trustMode === "session" && ctx.mfaVerifiedAt) {
        req.headers["x-mfa-verified-at"] = ctx.mfaVerifiedAt;
      } else {
        delete req.headers["x-mfa-verified-at"];
      }
      next();
    } catch (e) {
      next(e);
    }
  };
  const withRequestId = requestIdMiddleware();
  // Every request gets a request id before any other work, so a refusal and an upstream call carry it too.
  return (req: Parameters<typeof handle>[0], res: Parameters<typeof handle>[1], next: Parameters<typeof handle>[2]) =>
    new Promise<void>((done) => withRequestId(req, res as { setHeader?: (n: string, v: string) => unknown }, () => { void handle(req, res, next).finally(done); }));
}

/**
 * T137/X160 — role check for the platform's highest-privilege actions
 * (emergency-stop, case-officer reassignment, org export). The audit trail for
 * these already existed before this check; this is the actual access gate.
 * `role` is read from the `x-member-role` header createTenantMiddleware sets.
 */
export function requirePlatformAdmin(role?: string | string[]): boolean {
  const value = Array.isArray(role) ? role[0] : role;
  return value === "PLATFORM_ADMIN";
}

/** @deprecated Prefer resolveTenantContext — header-only trust is sandbox escape hatch. */
export function requireOrgId(
  headers: Record<string, string | undefined>,
): string {
  const orgId = headers["x-org-id"];
  if (!orgId) {
    throw new Error("x-org-id required");
  }
  return orgId;
}

export type RestrictedAccess = {
  allowed: boolean;
  basis: "session_role" | "header_trust_demo" | "denied";
  detail: string;
};

/**
 * Access gate for restricted supervisory records (e.g. suspicious transaction report drafts,
 * where disclosure to the subject would be tipping-off). A verified Bearer session must carry
 * one of `allowedRoles`. In header-trust mode (local demo, SANDBOX_ALLOW_HEADER_TRUST=true) the role cannot be verified — createTenantMiddleware strips x-member-role — so access
 * is allowed but labelled `header_trust_demo` rather than claiming a protection that is absent.
 */
export function restrictedAccess(
  headers: Record<string, string | string[] | undefined>,
  allowedRoles: string[],
): RestrictedAccess {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";
  const trustMode = first(headers["x-auth-trust-mode"]);
  const role = first(headers["x-member-role"]);
  if (trustMode === "session") {
    return allowedRoles.includes(role)
      ? { allowed: true, basis: "session_role", detail: `role ${role}` }
      : { allowed: false, basis: "denied", detail: `role ${role || "none"} is not permitted` };
  }
  if (headerTrustAllowed()) {
    return {
      allowed: true,
      basis: "header_trust_demo",
      detail: "Header-trust demo mode: role not verified. Use a Bearer session to enforce role-based access.",
    };
  }
  return { allowed: false, basis: "denied", detail: "bearer session required" };
}

/** True when the role must sign in with MFA (the roles in `MFA_REQUIRED_ROLES`). */
export function mfaRequiredForRole(role: string): boolean {
  return MFA_REQUIRED_ROLES.includes(role);
}

export * from "./api-key-policy.js";

export * from "./request-context.js";

export * from "./rate-limit.js";
export * from "./login-throttle.js";
export * from "./security-headers.js";

export * from "./quota-policy.js";

export * from "./break-glass-policy.js";

export * from "./egress-policy.js";

export * from "./workspace-app-auth.js";

/**
 * Role gate for service routes. Returns null when the caller may proceed, or a 403 body.
 * Reads the verified role that createTenantMiddleware sets; a header-trust request has no
 * verified role (see restrictedAccess), so this only passes there when header trust is enabled.
 */
export function roleViolation(
  headers: Record<string, string | string[] | undefined>,
  allowedRoles: string[],
): { error: string; detail: string } | null {
  const r = restrictedAccess(headers, allowedRoles);
  return r.allowed ? null : { error: "role_not_permitted", detail: r.detail };
}
export * from "./service-token.js";
export * from "./service-fetch.js";
export * from "./error-status.js";
export * from "./pagination.js";
export * from "./database-errors.js";
export * from "./safe-fetch.js";
export * from "./model-fetch.js";
export * from "./mfa.js";
export * from "./password.js";
export * from "./connection-mode.js";

/** Roles that may take regulator decisions (admit, review, issue, approve, publish). */
export const DECISION_ROLES = ["REGULATOR", "PLATFORM_ADMIN"];

/**
 * Gate for a route that changes regulator-visible state: the verified role must be a decision role
 * and MFA must have been verified within `windowMinutes`. Returns null to proceed, or a 403 body.
 */
export function decisionViolation(
  headers: Record<string, string | string[] | undefined>,
  windowMinutes: number,
  now: Date = new Date(),
): { error: string; detail: string } | null {
  return roleViolation(headers, DECISION_ROLES) ?? stepUpViolation(headers, windowMinutes, now);
}
