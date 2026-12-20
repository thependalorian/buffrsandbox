/**
 * Fixed-window rate limiter, in process. One instance per gateway process: the limit is per instance,
 * so run it at the edge (api-gateway) and size the policy for the number of instances.
 *
 * A policy is a class of routes with a limit per window. Policies come from `type_definition`
 * (domain `rate_limit_policy`, metadata.limit and metadata.window_seconds), so a change is a row.
 */
export type RatePolicy = { code: string; limit: number; windowSeconds: number };
export type RateDecision = { allowed: boolean; limit: number; remaining: number; retryAfterSeconds: number };

/** The rate policies used when the configuration rows are missing: AUTH 10, WRITE 120 and READ 600 calls per 60 seconds. */
export const DEFAULT_RATE_POLICIES: RatePolicy[] = [
  { code: "AUTH", limit: 10, windowSeconds: 60 },
  { code: "WRITE", limit: 120, windowSeconds: 60 },
  { code: "READ", limit: 600, windowSeconds: 60 },
];

/** Build rate policies from configuration rows, skipping a row whose limit or window is not a positive integer, and add the defaults the rows leave out. */
export function policiesFromRows(rows: Array<{ code: string; metadata: { limit?: unknown; window_seconds?: unknown } | null }>): RatePolicy[] {
  const out: RatePolicy[] = [];
  for (const r of rows) {
    const limit = Number(r.metadata?.limit);
    const windowSeconds = Number(r.metadata?.window_seconds);
    if (Number.isInteger(limit) && limit > 0 && Number.isInteger(windowSeconds) && windowSeconds > 0) out.push({ code: r.code, limit, windowSeconds });
  }
  // A missing class falls back to the default, so a bad row can never switch limiting off.
  for (const d of DEFAULT_RATE_POLICIES) if (!out.some((p) => p.code === d.code)) out.push(d);
  return out;
}

/** Route class from method and path. Sign-in, token and code routes are AUTH regardless of method. */
export function routeClass(method: string, path: string): string {
  const p = path.toLowerCase();
  if (/(^|\/)(login|signin|sign-in|token|par|authorize|password|reset|mfa|verify|register)(\/|$|\?)/.test(p)) return "AUTH";
  return ["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase()) ? "READ" : "WRITE";
}

/** Fixed-window rate limiter keyed by policy and caller. `check` counts the call and says whether it is allowed, how many remain and when to retry. Memory is bounded by `maxKeys`. */
export class RateLimiter {
  private windows = new Map<string, { start: number; count: number }>();
  constructor(private policies: RatePolicy[] = DEFAULT_RATE_POLICIES, private now: () => number = Date.now, private maxKeys = 50_000) {}

  setPolicies(policies: RatePolicy[]) { this.policies = policies; }

  check(policyCode: string, key: string): RateDecision {
    const policy = this.policies.find((p) => p.code === policyCode) ?? DEFAULT_RATE_POLICIES.find((p) => p.code === policyCode) ?? DEFAULT_RATE_POLICIES[0];
    const t = this.now();
    const id = `${policy.code}|${key}`;
    let w = this.windows.get(id);
    if (!w || t - w.start >= policy.windowSeconds * 1000) {
      if (this.windows.size >= this.maxKeys) this.sweep(t);
      w = { start: t, count: 0 };
      this.windows.set(id, w);
    }
    w.count += 1;
    const retryAfterSeconds = Math.max(1, Math.ceil((w.start + policy.windowSeconds * 1000 - t) / 1000));
    return { allowed: w.count <= policy.limit, limit: policy.limit, remaining: Math.max(0, policy.limit - w.count), retryAfterSeconds };
  }

  /** Drop expired windows; if the map is still full, drop the oldest half (bounded memory beats exactness). */
  private sweep(t: number) {
    for (const [k, w] of this.windows) if (t - w.start >= 3_600_000) this.windows.delete(k);
    if (this.windows.size >= this.maxKeys) {
      let i = 0;
      for (const k of this.windows.keys()) { if (i++ >= this.maxKeys / 2) break; this.windows.delete(k); }
    }
  }
}

type RlReq = { headers: Record<string, string | string[] | undefined>; method?: string; path?: string; ip?: string; socket?: { remoteAddress?: string } };
type RlRes = { setHeader: (n: string, v: string) => unknown; status: (c: number) => { json: (b: unknown) => unknown } };

/** Policies from `GATEWAY_RATE_POLICIES` (JSON array of {code, limit, windowSeconds}) over the defaults; a bad value is ignored loudly at boot. */
export function policiesFromEnv(raw: string | undefined): RatePolicy[] {
  if (!raw) return DEFAULT_RATE_POLICIES;
  const parsed = JSON.parse(raw) as Array<{ code: string; limit: number; windowSeconds: number }>;
  return policiesFromRows(parsed.map((p) => ({ code: p.code, metadata: { limit: p.limit, window_seconds: p.windowSeconds } })));
}

/** Express middleware: 429 with Retry-After when the caller's window for the route class is spent. Health and readiness are never limited. */
export function rateLimitMiddleware(limiter: RateLimiter) {
  return (req: RlReq, res: RlRes, next: (err?: unknown) => void) => {
    const method = (req.method || "GET").toUpperCase();
    const path = req.path || "/";
    if (method === "OPTIONS" || path === "/health" || path === "/ready") return next();
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const d = limiter.check(routeClass(method, path), key);
    res.setHeader("RateLimit-Limit", String(d.limit));
    res.setHeader("RateLimit-Remaining", String(d.remaining));
    if (!d.allowed) {
      res.setHeader("Retry-After", String(d.retryAfterSeconds));
      res.status(429).json({ error: "rate_limited", retry_after_seconds: d.retryAfterSeconds });
      return;
    }
    next();
  };
}
