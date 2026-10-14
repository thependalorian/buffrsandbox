import { serviceAuthHeaders } from "./service-token.js";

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

export function isInternalHost(hostname: string, env: Record<string, string | undefined> = process.env): boolean {
  if (LOOPBACK.has(hostname)) return true;
  if (!hostname.includes(".")) return true;
  const suffixes = (env.SERVICE_CLIENT_INTERNAL_SUFFIXES ?? ".svc.cluster.local").split(",").map((s) => s.trim()).filter(Boolean);
  return suffixes.some((s) => hostname.endsWith(s));
}

export class UpstreamUnavailableError extends Error {
  constructor(readonly upstream: string, readonly cause_: unknown) {
    super(`upstream ${upstream} unavailable: ${cause_ instanceof Error ? cause_.message : String(cause_)}`);
    this.name = "UpstreamUnavailableError";
  }
}

export function serviceFetch(input: string | URL, init: RequestInit = {}): Promise<Response> {
  const url = typeof input === "string" ? new URL(input) : input;
  if (!isInternalHost(url.hostname)) return fetch(url, init);
  const headers = new Headers(init.headers);
  for (const [k, v] of Object.entries(serviceAuthHeaders())) if (!headers.has(k)) headers.set(k, v);
  return fetch(url, { ...init, headers, signal: init.signal ?? AbortSignal.timeout(DEFAULT_TIMEOUT_MS) }).catch((e: unknown) => {
    throw new UpstreamUnavailableError(`${url.hostname}:${url.port || "default"}`, e);
  });
}

/** serviceFetch, then parse the JSON body. A non-JSON or empty body gives null. */
export async function serviceJson<T = Record<string, unknown>>(input: string | URL, init: RequestInit = {}): Promise<{ ok: boolean; status: number; data: T | null }> {
  const r = await serviceFetch(input, init);
  const text = await r.text();
  let data: T | null = null;
  try { data = text ? (JSON.parse(text) as T) : null; } catch { data = null; }
  return { ok: r.ok, status: r.status, data };
}
