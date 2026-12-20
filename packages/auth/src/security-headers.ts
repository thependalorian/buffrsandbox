/**
 * Hand-written security headers for JSON APIs (DEC-28: no Helmet). Sets each header only when the route
 * has not already set it, so a route that sets one deliberately keeps its value.
 * HSTS is sent only over HTTPS so local http development is unaffected.
 */
export type SecurityHeadersOptions = { csp?: string; hsts?: string };

/** Content-Security-Policy for API answers: nothing loads and nothing frames them. */
export const API_CSP = "default-src 'none'; frame-ancestors 'none'";
/** Strict-Transport-Security value: one year, subdomains included. */
export const HSTS_VALUE = "max-age=31536000; includeSubDomains";

/** The security headers every API answer carries: no content sniffing, no framing, no referrer, no device permissions and a same-site resource policy. */
export const BASE_SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Cross-Origin-Resource-Policy": "same-site",
};

type ShReq = { secure?: boolean; headers: Record<string, string | string[] | undefined> };
type ShRes = { setHeader: (n: string, v: string) => unknown; getHeader?: (n: string) => unknown; removeHeader?: (n: string) => unknown };

/** Express middleware that sets the standard security headers on every response, each only when the route has not set it. HSTS is sent only over https. */
export function securityHeadersMiddleware(options: SecurityHeadersOptions = {}) {
  const headers: Record<string, string> = { ...BASE_SECURITY_HEADERS, "Content-Security-Policy": options.csp ?? API_CSP };
  const hsts = options.hsts ?? HSTS_VALUE;
  return (req: ShReq, res: ShRes, next: (err?: unknown) => void) => {
    const set = (n: string, v: string) => { if (!res.getHeader?.(n)) res.setHeader(n, v); };
    for (const [n, v] of Object.entries(headers)) set(n, v);
    const proto = String(req.headers["x-forwarded-proto"] ?? "").split(",")[0].trim().toLowerCase();
    if (req.secure === true || proto === "https") set("Strict-Transport-Security", hsts);
    res.removeHeader?.("X-Powered-By");
    next();
  };
}
