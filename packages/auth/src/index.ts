export const PLATFORM_OPERATOR_ORG_ID =
  "a0000000-0000-4000-8000-000000000001";

export type OrgType =
  | "PLATFORM_OPERATOR"
  | "HOST_BANK"
  | "FINTECH"
  | "REGULATOR"
  | "VENDOR";

export type TenantContext = {
  orgId: string;
  userId: string | null;
  trustMode: "session" | "header" | "operator_fallback";
  memberRole?: string | null;
};

export type TenantError = { error: string; detail?: string };

/**
 * Resolve tenant org for money-path services.
 *
 * - Bearer session (identity /sessions/verify + memberships): preferred.
 * - Client x-org-id allowed only when SANDBOX_ALLOW_HEADER_TRUST is not "false"
 *   (default true for local curl / migration window — docs/open-questions.md A7).
 * - When SANDBOX_ALLOW_HEADER_TRUST=false, Bearer + membership binding is required.
 */
export async function resolveTenantContext(opts: {
  authorization?: string;
  orgIdHeader?: string;
  upstreamIdentity?: string;
}): Promise<TenantContext | TenantError> {
  const allowHeader = process.env.SANDBOX_ALLOW_HEADER_TRUST !== "false";
  const identity =
    opts.upstreamIdentity ||
    process.env.UPSTREAM_IDENTITY ||
    "http://127.0.0.1:3001";
  const auth = opts.authorization;
  const headerOrg = opts.orgIdHeader?.trim() || "";

  if (auth && auth.startsWith("Bearer ")) {
    try {
      const r = await fetch(`${identity}/sessions/verify`, {
        headers: { authorization: auth },
      });
      if (r.ok) {
        const data = (await r.json()) as {
          error?: string;
          user_id?: string;
          memberships?: Array<{ org_id: string; member_role?: string }>;
        };
        if (!data.error && data.user_id) {
          const memberships = data.memberships || [];
          if (headerOrg) {
            const m = memberships.find((x) => x.org_id === headerOrg);
            if (m) {
              return {
                orgId: headerOrg,
                userId: data.user_id,
                trustMode: "session",
                memberRole: m.member_role || null,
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
              memberRole: memberships[0].member_role || null,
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
export function createTenantMiddleware() {
  return async (
    req: {
      headers: Record<string, string | string[] | undefined>;
      method?: string;
      path?: string;
    },
    res: {
      status: (code: number) => { json: (body: unknown) => void };
    },
    next: (err?: unknown) => void,
  ) => {
    const auth = String(req.headers["authorization"] || "");
    const orgHdr = String(req.headers["x-org-id"] || "");
    // Health stays open for compose probes
    if (req.path === "/health" || req.path === "health") {
      next();
      return;
    }
    try {
      const ctx = await resolveTenantContext({
        authorization: auth || undefined,
        orgIdHeader: orgHdr || undefined,
      });
      if (isTenantError(ctx)) {
        res.status(401).json(ctx);
        return;
      }
      req.headers["x-org-id"] = ctx.orgId;
      req.headers["x-auth-trust-mode"] = ctx.trustMode;
      if (ctx.userId) req.headers["x-user-id"] = ctx.userId;
      next();
    } catch (e) {
      next(e);
    }
  };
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

export function mfaRequiredForRole(role: string): boolean {
  return ["PLATFORM_ADMIN", "BANK_OPS", "REGULATOR"].includes(role);
}
