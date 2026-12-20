// @vitest-environment node
import { spawn, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createServer } from "node:net";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPool } from "@buffrsandbox/db";
import { totpCode, totpStep } from "@buffrsandbox/auth";
import { Fixtures, Stack, type TestUser } from "../../../packages/test-support/src/index";

/**
 * The console's sign-in path end to end: the real identity, audit and gateway services, the built console, header trust off.
 * Drives /api/session and /api/gateway over HTTP the way the browser does. Needs `next build` in apps/web first.
 * Test users and organisations are soft deleted afterwards.
 */
const ROOT = join(process.cwd(), "../..");
const stack = new Stack(ROOT, [{ name: "identity-service" }, { name: "audit-service" }, { name: "api-gateway" }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
  UPSTREAM_IDENTITY: "http://127.0.0.1:{identity-service}",
});
const pool = getPool();
const fx = new Fixtures(pool, stack);
const CONSOLE = { "x-console-request": "1", "content-type": "application/json" };
let next: ChildProcess | undefined;
let base = "";
let innovator: TestUser;
let admin: TestUser;
let org: string;

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const s = createServer();
    s.once("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const a = s.address();
      s.close(() => (a && typeof a === "object" ? resolve(a.port) : reject(new Error("no port"))));
    });
  });
}

async function api(path: string, init: RequestInit & { cookie?: string } = {}) {
  const { cookie, headers, ...rest } = init;
  const res = await fetch(`${base}${path}`, { ...rest, redirect: "manual", headers: { ...(headers as Record<string, string>), ...(cookie ? { cookie } : {}) } });
  const text = await res.text();
  let json: any = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  return { status: res.status, json, setCookie: res.headers.get("set-cookie") ?? "" };
}

const signIn = (u: TestUser, password = u.password) =>
  api("/api/session", { method: "POST", headers: CONSOLE, body: JSON.stringify({ email: u.email, password }) });
const cookieOf = (setCookie: string) => setCookie.split(";")[0];

beforeAll(async () => {
  await stack.start();
  org = await fx.org("web");
  innovator = await fx.user("innov", "INNOVATOR_USER", org);
  admin = await fx.user("admin", "PLATFORM_ADMIN", org);
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  const env = { ...process.env, GATEWAY_URL: `http://127.0.0.1:${stack.port("api-gateway")}`, NEXT_PUBLIC_API_URL: `http://127.0.0.1:${stack.port("api-gateway")}` } as NodeJS.ProcessEnv;
  delete env.SANDBOX_ALLOW_HEADER_TRUST;
  next = spawn("npx", ["next", "start", "-p", String(port)], { cwd: process.cwd(), env, stdio: "ignore" });
  for (let i = 0; i < 90; i++) {
    const up = await fetch(`${base}/api/session`).then(() => true, () => false);
    if (up) return;
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("console did not start; run `next build` in apps/web first");
}, 240_000);

afterAll(async () => {
  next?.kill();
  stack.stop();
  await fx.retire();
}, 60_000);

describe("console sign-in", () => {
  it("has no session by default", async () => {
    expect((await api("/api/session")).status).toBe(401);
    expect((await api("/api/gateway/identity/me")).status).toBe(401);
  });

  it("refuses a state-changing call without the console marker", async () => {
    const r = await api("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: innovator.email, password: innovator.password }) });
    expect(r.status).toBe(403);
    expect(r.setCookie).toBe("");
  });

  it("refuses a wrong password and sets no cookie", async () => {
    const r = await signIn(innovator, "not-the-password");
    expect(r.status).toBe(401);
    expect(r.json.error).toBe("invalid_credentials");
    expect(r.setCookie).toBe("");
  });

  it("signs in with an httpOnly strict cookie and never returns the token", async () => {
    const r = await signIn(innovator);
    expect(r.status).toBe(200);
    expect(JSON.stringify(r.json)).not.toContain("token");
    expect(r.json.role).toBe("INNOVATOR_USER");
    expect(r.setCookie).toMatch(/HttpOnly/i);
    expect(r.setCookie).toMatch(/SameSite=strict/i);
    expect(r.setCookie).toMatch(/Path=\//i);
    const me = await api("/api/session", { cookie: cookieOf(r.setCookie) });
    expect(me.status).toBe(200);
    expect(me.json.user_id).toBe(innovator.id);
    expect(me.json.memberships.map((m: { org_id: string }) => m.org_id)).toContain(org);
    expect(me.json.mfa.required).toBe(false);
  });

  it("proxies with the cookie, ignores browser-supplied identity headers, and reaches other services", async () => {
    const cookie = cookieOf((await signIn(innovator)).setCookie);
    const me = await api("/api/gateway/identity/me", { cookie, headers: { authorization: "Bearer junk", "x-user-id": admin.id, "x-member-role": "PLATFORM_ADMIN" } });
    expect(me.status).toBe(200);
    expect(me.json.user_id).toBe(innovator.id);
    expect(me.json.role).toBe("INNOVATOR_USER");
    // No consent service runs here, so a verified session gets past authentication and the gateway reports the missing upstream.
    const other = await api("/api/gateway/consents/ping", { cookie, headers: { "x-org-id": org } });
    expect(other.status).not.toBe(401);
  });

  it("revokes the session on sign-out", async () => {
    const cookie = cookieOf((await signIn(innovator)).setCookie);
    expect((await api("/api/session", { cookie })).status).toBe(200);
    expect((await api("/api/session", { method: "DELETE", headers: CONSOLE, cookie })).status).toBe(200);
    expect((await api("/api/session", { cookie })).status).toBe(401);
    expect((await api("/api/gateway/identity/me", { cookie })).status).toBe(401);
  });
});

describe("console MFA for a privileged role", () => {
  it("holds a pending session until a code is verified", async () => {
    const r = await signIn(admin);
    expect(r.status).toBe(200);
    expect(r.json.mfa_required).toBe(true);
    const cookie = cookieOf(r.setCookie);

    const pending = await api("/api/session", { cookie });
    expect(pending.json.mfa.required).toBe(true);
    expect(pending.json.mfa.verified_at ?? null).toBeNull();
    // Other services refuse a pending session.
    expect((await api("/api/gateway/consents/ping", { cookie, headers: { "x-org-id": org } })).status).toBe(401);

    const enrol = await api("/api/gateway/identity/mfa/enroll", { method: "POST", headers: CONSOLE, cookie, body: "{}" });
    expect(enrol.status).toBeLessThan(300);
    const code = totpCode(enrol.json.secret, totpStep(Date.now()));
    const bad = await api("/api/gateway/identity/mfa/verify", { method: "POST", headers: CONSOLE, cookie, body: JSON.stringify({ code: "000000" }) });
    expect(bad.status).toBe(401);
    const ok = await api("/api/gateway/identity/mfa/verify", { method: "POST", headers: CONSOLE, cookie, body: JSON.stringify({ code }) });
    expect(ok.status).toBeLessThan(300);

    const after = await api("/api/session", { cookie });
    expect(after.json.mfa.verified_at).toBeTruthy();
    expect((await api("/api/gateway/consents/ping", { cookie, headers: { "x-org-id": org } })).status).not.toBe(401);
  });
});
