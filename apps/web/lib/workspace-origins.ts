/**
 * The one workspace-origin rule. `next.config.js` reads WORKSPACE_FRAME_ORIGINS once, keeps only https origins in production,
 * puts them in the Content Security Policy frame-src and hands the same list to the browser as NEXT_PUBLIC_WORKSPACE_FRAME_ORIGINS.
 * This module checks every workspace launch URL against that list, so the policy and the validation cannot disagree.
 * With no list in production nothing is allowed. It is a display safeguard, not a replacement for authentication, tenancy or network isolation.
 */
export type OriginRule = { allowed: readonly string[]; development: boolean };

function isLoopbackHttp(url: URL): boolean {
  // *.localhost resolves to loopback in browsers; workspace apps use one such host each in development.
  return url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname.endsWith(".localhost"));
}

/**
 * True when the origin is listed, or matches a single-label wildcard entry such as https://*.ws.example.org
 * (the CSP host-source form). One label only: each workspace app has exactly one host label under the domain.
 */
export function originAllowed(origin: string, allowed: readonly string[]): boolean {
  if (allowed.includes(origin)) return true;
  const u = new URL(origin);
  return allowed.some((pattern) => {
    const m = /^(https?):\/\/\*\.([^/:]+)(?::(\d+))?$/.exec(pattern);
    if (!m || `${m[1]}:` !== u.protocol || (m[3] ?? "") !== u.port) return false;
    const suffix = `.${m[2]}`;
    return u.hostname.endsWith(suffix) && !u.hostname.slice(0, -suffix.length).includes(".") && u.hostname.length > suffix.length;
  });
}

export function checkWorkspaceUrl(rawUrl: string | null | undefined, rule: OriginRule): string | null {
  if (!rawUrl) return null;
  try {
    const url = new URL(rawUrl);
    if (url.username || url.password) return null;
    const loopback = rule.development && isLoopbackHttp(url);
    // Loopback http passes in development, or in a local production build when its origin is listed.
    const listedLoopback = isLoopbackHttp(url) && originAllowed(url.origin, rule.allowed);
    if (url.protocol !== "https:" && !loopback && !listedLoopback) return null;
    if (!loopback && !originAllowed(url.origin, rule.allowed)) return null;
    return url.href;
  } catch {
    return null;
  }
}

const CONFIGURED = (process.env.NEXT_PUBLIC_WORKSPACE_FRAME_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean);
const DEVELOPMENT = process.env.NODE_ENV !== "production";

/** Validate a launch URL against the configured origins. A caller may pass its own list; a missing list is the configured one, never "any https origin". */
export function getAllowedWorkspaceUrl(rawUrl: string | null | undefined, allowedOrigins?: readonly string[]): string | null {
  return checkWorkspaceUrl(rawUrl, { allowed: allowedOrigins ?? CONFIGURED, development: DEVELOPMENT });
}
