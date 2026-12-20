/** Server-only helpers for the console session. The token lives in an httpOnly cookie and never reaches browser code. */
export const SESSION_COOKIE = "bsb_session";
/**
 * The name over https. A __Host- cookie must be Secure, Path=/ and host-only, so no subdomain (a workspace app host
 * included) can set or replace it: code in a workspace cannot plant a session on the console (cookie tossing).
 * Over https only this name is read. Plain http (local *.localhost development) keeps the old name.
 */
export const SECURE_SESSION_COOKIE = "__Host-bsb_session";

/** True when the browser reached the console over https, directly or through a TLS-terminating edge. */
function isHttpsRequest(req: Request): boolean {
  return new URL(req.url).protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
}

/** The session cookie name for this request: __Host- over https, the plain name over http. */
export function sessionCookieName(req: Request): string {
  return isHttpsRequest(req) ? SECURE_SESSION_COOKIE : SESSION_COOKIE;
}
/** Every state-changing call from the console carries this header. With SameSite=Strict it blocks cross-site requests. */
const CONSOLE_HEADER = "x-console-request";

export function gatewayBase(): string {
  return (process.env.GATEWAY_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function sessionCookieOptions(expiresAt: string | null, req?: Request) {
  const expires = expiresAt ? new Date(expiresAt) : null;
  return {
    httpOnly: true,
    sameSite: "strict" as const,
    // __Host- requires Secure, so any https request sets it whatever the build mode.
    secure: process.env.NODE_ENV === "production" || (req ? isHttpsRequest(req) : false),
    path: "/",
    ...(expires && !Number.isNaN(expires.getTime()) ? { expires } : {}),
  };
}

/** The console header, or the browser's own same-origin marker (Sec-Fetch-Site cannot be set by page script). */
export function isConsoleRequest(req: Request): boolean {
  return req.headers.get(CONSOLE_HEADER) === "1" || req.headers.get("sec-fetch-site") === "same-origin";
}

/** A gateway path is a list of plain segments. Dots-only segments and encoded separators are refused. */
export function safeGatewaySegments(segments: string[]): boolean {
  return segments.length > 0 && segments.every((s) => /^[A-Za-z0-9._~:@%-]+$/.test(s) && !/^\.+$/.test(s) && !/%2f|%5c/i.test(s));
}

/**
 * The gateway rate-limits by client address. Behind an edge that sets X-Forwarded-For, pass that chain on so each person has their own
 * bucket. Off by default: a browser can set the header itself, so trust it only when an edge overwrites it
 * (CONSOLE_TRUST_FORWARDED_FOR=1 here and GATEWAY_TRUST_PROXY_HOPS=1 on the gateway).
 */
export function forwardedClientHeader(req: Request): Record<string, string> {
  if (process.env.CONSOLE_TRUST_FORWARDED_FOR !== "1") return {};
  const chain = req.headers.get("x-forwarded-for");
  return chain ? { "x-forwarded-for": chain } : {};
}

/** Request headers the proxy passes on. The browser never supplies authorization, user or role headers. */
export const FORWARDED_HEADERS = [
  "content-type",
  "accept",
  "x-org-id",
  "idempotency-key",
  "x-request-id",
  "x-fault-scenario",
  "x-simulate-regulatory-status",
] as const;
