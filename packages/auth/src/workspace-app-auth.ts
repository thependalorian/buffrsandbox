// Signed tickets and session cookies for workspace apps served by workspace-ingress-service.
// Pattern: the console asks workspace-service for a one-time ticket (60 s), the browser opens the app host
// with it, the ingress verifies it and sets a host-only session cookie for that one app host.
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { workspaceSecret } from "./egress-policy.js";

/** The apps a workspace serves through workspace-ingress-service. */
export type WorkspaceApp = "ide" | "terminal" | "notebook";
/** Every workspace app, in display order. */
export const WORKSPACE_APPS: readonly WorkspaceApp[] = ["ide", "terminal", "notebook"];
/** Name of the host-only session cookie the ingress sets on one app host. */
export const APP_SESSION_COOKIE = "buffr_ws_session";
/** A ticket lives one minute: long enough to load the app host, short enough to be useless if leaked. */
export const TICKET_TTL_SECONDS = 60;
/** An app session lasts a working day; a suspended or destroyed workspace stops serving sooner (route lookup). */
export const SESSION_TTL_SECONDS = 8 * 60 * 60;

/** What a ticket or session proves: this user of this org may use this app of this workspace until exp (epoch seconds). */
export type AppClaims = { kind: "ticket" | "session"; w: string; o: string; u: string; a: WorkspaceApp; exp: number; n: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const b64 = (s: string) => Buffer.from(s).toString("base64url");
const mac = (key: string, body: string) => createHmac("sha256", key).update(`workspace-app:${body}`).digest("base64url");

/** Signs claims as base64url(json).base64url(hmac). */
export function signAppClaims(key: string, claims: Omit<AppClaims, "n"> & { n?: string }): string {
  const body = b64(JSON.stringify({ ...claims, n: claims.n ?? randomUUID() }));
  return `${body}.${mac(key, body)}`;
}

/** Verifies signature, kind, expiry and shape. Returns the claims or null; never throws on bad input. */
export function verifyAppClaims(key: string | undefined, token: string | undefined, kind: AppClaims["kind"], nowSeconds = Math.floor(Date.now() / 1000)): AppClaims | null {
  if (!key || !token || token.length > 2048) return null;
  const dot = token.indexOf(".");
  if (dot < 1) return null;
  const body = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1));
  const want = Buffer.from(mac(key, body));
  if (given.length !== want.length || !timingSafeEqual(given, want)) return null;
  let c: AppClaims;
  try {
    c = JSON.parse(Buffer.from(body, "base64url").toString());
  } catch {
    return null;
  }
  if (c?.kind !== kind || !UUID.test(c.w ?? "") || !UUID.test(c.o ?? "") || typeof c.u !== "string" || !c.u) return null;
  if (!WORKSPACE_APPS.includes(c.a) || typeof c.exp !== "number" || c.exp <= nowSeconds || typeof c.n !== "string") return null;
  return c;
}

/** The app host label: `<workspace id>--<app>`. One label, so a single-level wildcard DNS name and certificate cover it. */
export function appHostLabel(workspaceId: string, app: WorkspaceApp): string {
  return `${workspaceId}--${app}`;
}

/** Base URL of one workspace app, from the configured base such as http://ws.localhost:3062 or https://ws.example.org. */
export function appBaseUrl(base: string, workspaceId: string, app: WorkspaceApp): string {
  const u = new URL(base);
  u.hostname = `${appHostLabel(workspaceId, app)}.${u.hostname}`;
  return u.origin;
}

/** Reads workspace id and app from a Host header under the configured app domain, or null. */
export function parseAppHost(hostHeader: string | undefined, appDomain: string): { workspaceId: string; app: WorkspaceApp } | null {
  if (!hostHeader) return null;
  const host = hostHeader.toLowerCase().replace(/:\d+$/, "");
  const suffix = `.${appDomain.toLowerCase()}`;
  if (!host.endsWith(suffix)) return null;
  const label = host.slice(0, -suffix.length);
  const m = /^([0-9a-f-]{36})--(ide|terminal|notebook)$/.exec(label);
  return m && UUID.test(m[1]!) ? { workspaceId: m[1]!, app: m[2] as WorkspaceApp } : null;
}

/**
 * Session cookie for one app host. Host-only (no Domain), HttpOnly. Over https it is SameSite=None; Secure;
 * Partitioned so it works inside the console iframe (CHIPS) as well as in a top-level tab. Over plain http
 * (local *.localhost only) browsers refuse Partitioned without Secure, so it falls back to SameSite=Lax,
 * which works in a top-level tab.
 */
export function appSessionCookie(token: string, secure: boolean, maxAgeSeconds = SESSION_TTL_SECONDS): string {
  const base = `${APP_SESSION_COOKIE}=${token}; Path=/; HttpOnly; Max-Age=${maxAgeSeconds}`;
  return secure ? `${base}; Secure; SameSite=None; Partitioned` : `${base}; SameSite=Lax`;
}

/** The value of one cookie from a Cookie header, and the header with that cookie removed (so the app never sees it). */
export function takeCookie(header: string | undefined, name: string): { value: string | undefined; rest: string } {
  let value: string | undefined;
  const rest = (header ?? "")
    .split(";")
    .map((p) => p.trim())
    .filter((p) => {
      if (!p) return false;
      const eq = p.indexOf("=");
      if (eq > 0 && p.slice(0, eq) === name) {
        value = p.slice(eq + 1);
        return false;
      }
      return true;
    })
    .join("; ");
  return { value, rest };
}

/** A same-host redirect target from the ticket handshake: an absolute path, never another host. */
export function safeNextPath(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
}

/** The terminal user name inside every workspace. */
export const TERMINAL_USER = "coder";

/**
 * The credential each app container expects, derived per workspace from WORKSPACE_SECRET_KEY. The editor runs
 * with no password of its own (only the ingress reaches it, on the workspace's internal network); the terminal
 * takes HTTP Basic; the notebook takes a Jupyter token. One source for the container spec and the ingress.
 */
export function workspaceAppCredential(key: string, workspaceId: string, orgId: string, app: WorkspaceApp): { secret: string | null; authorization: string | null } {
  if (app === "terminal") {
    const secret = workspaceSecret(key, workspaceId, orgId, "terminal");
    return { secret, authorization: `Basic ${Buffer.from(`${TERMINAL_USER}:${secret}`).toString("base64")}` };
  }
  if (app === "notebook") {
    const secret = workspaceSecret(key, workspaceId, orgId, "notebook");
    return { secret, authorization: `token ${secret}` };
  }
  return { secret: null, authorization: null };
}
