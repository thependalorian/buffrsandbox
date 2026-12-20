import { describe, expect, it } from "vitest";
import {
  appBaseUrl,
  appSessionCookie,
  parseAppHost,
  safeNextPath,
  signAppClaims,
  takeCookie,
  verifyAppClaims,
} from "./workspace-app-auth.js";

const KEY = "k".repeat(64);
const W = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const O = "11111111-1111-4111-8111-111111111111";
const now = 1_800_000_000;
const claims = { kind: "ticket" as const, w: W, o: O, u: "user-1", a: "ide" as const, exp: now + 60 };

describe("workspace app tickets and sessions", () => {
  it("round-trips signed claims", () => {
    const t = signAppClaims(KEY, claims);
    expect(verifyAppClaims(KEY, t, "ticket", now)).toMatchObject({ w: W, o: O, a: "ide", u: "user-1" });
  });

  it("refuses a tampered body, a wrong key, the wrong kind, an expired token and junk", () => {
    const t = signAppClaims(KEY, claims);
    const [body, sig] = t.split(".");
    const forged = Buffer.from(JSON.stringify({ ...claims, w: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", n: "x" })).toString("base64url");
    expect(verifyAppClaims(KEY, `${forged}.${sig}`, "ticket", now)).toBeNull();
    expect(verifyAppClaims("other".repeat(13), t, "ticket", now)).toBeNull();
    expect(verifyAppClaims(KEY, t, "session", now)).toBeNull();
    expect(verifyAppClaims(KEY, t, "ticket", now + 61)).toBeNull();
    expect(verifyAppClaims(KEY, `${body}`, "ticket", now)).toBeNull();
    expect(verifyAppClaims(undefined, t, "ticket", now)).toBeNull();
    expect(verifyAppClaims(KEY, "x".repeat(5000), "ticket", now)).toBeNull();
  });

  it("builds and parses one-label app hosts under the app domain", () => {
    expect(appBaseUrl("http://ws.localhost:3062", W, "notebook")).toBe(`http://${W}--notebook.ws.localhost:3062`);
    expect(appBaseUrl("https://ws.example.org", W, "ide")).toBe(`https://${W}--ide.ws.example.org`);
    expect(parseAppHost(`${W}--terminal.ws.localhost:3062`, "ws.localhost")).toEqual({ workspaceId: W, app: "terminal" });
    expect(parseAppHost(`${W}--shell.ws.localhost`, "ws.localhost")).toBeNull();
    expect(parseAppHost(`${W}--ide.evil.example`, "ws.localhost")).toBeNull();
    expect(parseAppHost(`x.${W}--ide.ws.localhost`, "ws.localhost")).toBeNull();
    expect(parseAppHost(undefined, "ws.localhost")).toBeNull();
  });

  it("sets a partitioned cookie over https and a lax one over local http", () => {
    expect(appSessionCookie("t", true)).toMatch(/HttpOnly; Max-Age=28800; Secure; SameSite=None; Partitioned$/);
    expect(appSessionCookie("t", false)).toMatch(/SameSite=Lax$/);
    expect(appSessionCookie("t", true)).not.toMatch(/Domain=/);
  });

  it("removes the session cookie before the request reaches the app", () => {
    expect(takeCookie("a=1; buffr_ws_session=tok; b=2", "buffr_ws_session")).toEqual({ value: "tok", rest: "a=1; b=2" });
    expect(takeCookie(undefined, "buffr_ws_session")).toEqual({ value: undefined, rest: "" });
  });

  it("only redirects to a path on the same host", () => {
    expect(safeNextPath("/lab?x=1")).toBe("/lab?x=1");
    expect(safeNextPath("//evil.example/")).toBe("/");
    expect(safeNextPath("/\\evil.example")).toBe("/");
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath(null)).toBe("/");
  });
});
