/**
 * The console's Content-Security-Policy, built per request so every inline bootstrap script carries a fresh nonce and `script-src`
 * never needs 'unsafe-inline' (gap G-080). `middleware.ts` calls this once per request and sends the same string to Next, which
 * stamps the nonce on its own scripts, and to the browser. Violations are posted to /api/csp-report.
 */
export type CspInput = {
  nonce: string;
  development: boolean;
  /** Origin of the API gateway the browser calls through the console proxy, or null when it cannot be parsed. */
  apiOrigin: string | null;
  /** Workspace origins allowed in `frame-src`: https only in production (see lib/workspace-origins.ts). */
  frameOrigins: readonly string[];
};

export const CSP_REPORT_PATH = "/api/csp-report";

/** A random nonce: 128 bits, base64. Works in the Edge runtime. */
export function newNonce(): string {
  return btoa(crypto.randomUUID());
}

/** Build the policy string. Style attributes keep 'unsafe-inline' for `style-src` because React renders inline style props. */
export function buildCsp({ nonce, development, apiOrigin, frameOrigins }: CspInput): string {
  const frames = [...frameOrigins, ...(development ? ["http://localhost:*", "http://127.0.0.1:*", "http://*.localhost:*"] : [])];
  const connect = ["'self'", ...(apiOrigin ? [apiOrigin] : []), ...(development ? ["ws:", "wss:"] : [])];
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "img-src 'self' data: blob:",
    `connect-src ${connect.join(" ")}`,
    `frame-src ${frames.length ? frames.join(" ") : "'none'"}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    // `report-uri` only: with `report-to` as well, Chromium ignores `report-uri` and batches reports for about a minute (probed 2026-11-10).
    `report-uri ${CSP_REPORT_PATH}`,
  ].join("; ");
}
