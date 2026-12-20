import { timingSafeEqual } from "node:crypto";

/**
 * Service-to-service credential for internal write paths (for example appending audit events).
 *
 * `serviceAuthHeaders` returns the header a calling service attaches, or an empty object when
 * SANDBOX_SERVICE_TOKEN is not configured. `isServiceCall` is true only when the request carries
 * that exact token. The comparison is constant time. An unset or empty token never matches, so a
 * service with no configured token refuses every service call.
 */
type Env = Record<string, string | undefined>;
type Headers = Record<string, string | string[] | undefined>;

/** The `x-service-token` header for a service-to-service call, or none when no token is configured. */
export function serviceAuthHeaders(env: Env = process.env): Record<string, string> {
  const token = env.SANDBOX_SERVICE_TOKEN;
  return token ? { "x-service-token": token } : {};
}

/** True when the request carries the configured service token. The comparison does not leak timing. */
export function isServiceCall(headers: Headers, env: Env = process.env): boolean {
  const expected = env.SANDBOX_SERVICE_TOKEN;
  const raw = headers["x-service-token"];
  const given = Array.isArray(raw) ? raw[0] : raw;
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
