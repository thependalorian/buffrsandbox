import { serviceAuthHeaders } from "./service-token.js";
import { currentRequestId } from "./request-context.js";

/**
 * HTTP client for calls between this platform's own services.
 *
 * `serviceFetch` has the signature of `fetch`. For an internal host it adds the service token,
 * so the callee can tell a platform service from an anonymous caller, and a timeout, so a slow
 * upstream cannot hold a request open. For any other host (a vendor's published OpenAPI document,
 * for example) it adds neither: the token must never leave the platform.
 *
 * An internal host is loopback, a name with no dot (a compose or cluster service name), or a name
 * ending in a suffix listed in SERVICE_CLIENT_INTERNAL_SUFFIXES (default ".svc.cluster.local").
 */
const DEFAULT_TIMEOUT_MS = 10_000;
const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

/** True for a host the services may call directly: loopback, a name with no dot, or a configured internal suffix. */
export function isInternalHost(hostname: string, env: Record<string, string | undefined> = process.env): boolean {
  if (LOOPBACK.has(hostname)) return true;
  if (!hostname.includes(".")) return true;
  const suffixes = (env.SERVICE_CLIENT_INTERNAL_SUFFIXES ?? ".svc.cluster.local").split(",").map((s) => s.trim()).filter(Boolean);
  return suffixes.some((s) => hostname.endsWith(s));
}

/** Thrown when a service call to an upstream fails after its retries or while its circuit breaker is open. */
export class UpstreamUnavailableError extends Error {
  constructor(readonly upstream: string, readonly cause_: unknown) {
    super(`upstream ${upstream} unavailable: ${cause_ instanceof Error ? cause_.message : String(cause_)}`);
    this.name = "UpstreamUnavailableError";
  }
}

const RETRYABLE_STATUS = new Set([502, 503, 504]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Per-upstream circuit breaker: after BREAKER_THRESHOLD failed calls in a row, fail fast for BREAKER_OPEN_MS. */
const breakers = new Map<string, { failures: number; openUntil: number }>();
const intEnv = (name: string, fallback: number) => {
  const v = Number(process.env[name]);
  return Number.isInteger(v) && v >= 0 ? v : fallback;
};
/** Forget every circuit breaker state. For tests. */
export function resetCircuitBreakers() { breakers.clear(); }

/**
 * Only calls that are safe to repeat are retried: GET and HEAD without a body, on a network error, a timeout
 * or 502, 503 or 504. Waits grow exponentially with random jitter. A write is never retried here: a caller
 * that wants a safe retry sends an Idempotency-Key and retries itself.
 */
export async function serviceFetch(input: string | URL, init: RequestInit = {}): Promise<Response> {
  const url = typeof input === "string" ? new URL(input) : input;
  if (!isInternalHost(url.hostname)) return fetch(url, init);
  const headers = new Headers(init.headers);
  for (const [k, v] of Object.entries(serviceAuthHeaders())) if (!headers.has(k)) headers.set(k, v);
  const requestId = currentRequestId();
  if (requestId && !headers.has("x-request-id")) headers.set("x-request-id", requestId);
  const upstream = `${url.hostname}:${url.port || "default"}`;
  const method = (init.method || "GET").toUpperCase();
  const retryable = (method === "GET" || method === "HEAD") && init.body == null;
  const attempts = retryable ? 1 + intEnv("SERVICE_CLIENT_RETRIES", 2) : 1;
  const threshold = intEnv("SERVICE_CLIENT_BREAKER_THRESHOLD", 5);
  const openMs = intEnv("SERVICE_CLIENT_BREAKER_OPEN_MS", 10_000);

  const breaker = breakers.get(upstream);
  if (threshold > 0 && breaker && breaker.openUntil > Date.now()) {
    throw new UpstreamUnavailableError(upstream, new Error("circuit open after repeated failures"));
  }
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const r = await fetch(url, { ...init, headers, signal: init.signal ?? AbortSignal.timeout(DEFAULT_TIMEOUT_MS) });
      if (RETRYABLE_STATUS.has(r.status) && i < attempts - 1) {
        last = new Error(`status ${r.status}`);
      } else {
        if (RETRYABLE_STATUS.has(r.status)) recordFailure(upstream, threshold, openMs); else breakers.delete(upstream);
        return r;
      }
    } catch (e) {
      last = e;
      if (init.signal?.aborted) break;
    }
    if (i < attempts - 1) await sleep(100 * 2 ** i + Math.random() * 100);
  }
  recordFailure(upstream, threshold, openMs);
  throw new UpstreamUnavailableError(upstream, last);
}

function recordFailure(upstream: string, threshold: number, openMs: number) {
  if (threshold === 0) return;
  const b = breakers.get(upstream) ?? { failures: 0, openUntil: 0 };
  b.failures += 1;
  if (b.failures >= threshold) { b.openUntil = Date.now() + openMs; b.failures = 0; }
  breakers.set(upstream, b);
}

/** serviceFetch, then parse the JSON body. A non-JSON or empty body gives null. */
export async function serviceJson<T = Record<string, unknown>>(input: string | URL, init: RequestInit = {}): Promise<{ ok: boolean; status: number; data: T | null }> {
  const r = await serviceFetch(input, init);
  const text = await r.text();
  let data: T | null = null;
  try { data = text ? (JSON.parse(text) as T) : null; } catch { data = null; }
  return { ok: r.ok, status: r.status, data };
}
