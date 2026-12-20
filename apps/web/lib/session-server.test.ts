// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { FORWARDED_HEADERS, SECURE_SESSION_COOKIE, SESSION_COOKIE, forwardedClientHeader, gatewayBase, isConsoleRequest, safeGatewaySegments, sessionCookieName, sessionCookieOptions } from "./session-server";
import { personaForRole } from "./api";

describe("gateway path safety", () => {
  it("accepts plain service paths", () => {
    expect(safeGatewaySegments(["identity", "me"])).toBe(true);
    expect(safeGatewaySegments(["consents", "ob-consents", "6f1c-2", "receipt.pdf"])).toBe(true);
  });

  it("refuses traversal, empty paths and encoded separators", () => {
    expect(safeGatewaySegments([])).toBe(false);
    expect(safeGatewaySegments(["identity", ".."])).toBe(false);
    expect(safeGatewaySegments(["."])).toBe(false);
    expect(safeGatewaySegments(["a%2Fb"])).toBe(false);
    expect(safeGatewaySegments(["a%5cb"])).toBe(false);
    expect(safeGatewaySegments(["a/b"])).toBe(false);
    expect(safeGatewaySegments(["a b"])).toBe(false);
  });
});

describe("console request marker", () => {
  const req = (headers: Record<string, string>) => new Request("http://localhost/api/session", { method: "POST", headers });
  it("needs the console header or a same-origin browser marker", () => {
    expect(isConsoleRequest(req({ "x-console-request": "1" }))).toBe(true);
    expect(isConsoleRequest(req({ "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(isConsoleRequest(req({ "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isConsoleRequest(req({}))).toBe(false);
  });
});

describe("session cookie and forwarded headers", () => {
  it("is httpOnly, strict and expires with the session", () => {
    const o = sessionCookieOptions("2030-01-01T00:00:00.000Z");
    expect(o.httpOnly).toBe(true);
    expect(o.sameSite).toBe("strict");
    expect(o.path).toBe("/");
    expect(o.expires?.toISOString()).toBe("2030-01-01T00:00:00.000Z");
    expect("expires" in sessionCookieOptions(null)).toBe(false);
  });

  it("is secure in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(sessionCookieOptions(null).secure).toBe(true);
    vi.unstubAllEnvs();
  });

  it("never lets the browser choose authorization, user or role", () => {
    const names = FORWARDED_HEADERS as readonly string[];
    for (const banned of ["authorization", "x-user-id", "x-member-role", "cookie"]) expect(names).not.toContain(banned);
    expect(names).toContain("x-org-id");
    expect(names).toContain("idempotency-key");
  });

  it("falls back to the public gateway address", () => {
    vi.stubEnv("GATEWAY_URL", "");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://gw.example/");
    expect(gatewayBase()).toBe("http://gw.example");
    vi.unstubAllEnvs();
  });
});

describe("client address for the gateway rate limit", () => {
  const req = new Request("http://localhost/api/session", { headers: { "x-forwarded-for": "198.51.100.7" } });
  it("passes the forwarded chain on only when the owner trusts the edge", () => {
    vi.stubEnv("CONSOLE_TRUST_FORWARDED_FOR", "");
    expect(forwardedClientHeader(req)).toEqual({});
    vi.stubEnv("CONSOLE_TRUST_FORWARDED_FOR", "1");
    expect(forwardedClientHeader(req)).toEqual({ "x-forwarded-for": "198.51.100.7" });
    expect(forwardedClientHeader(new Request("http://localhost/"))).toEqual({});
    vi.unstubAllEnvs();
  });
});

describe("role to navigation persona", () => {
  it("maps known roles and gives an unknown role the narrowest persona", () => {
    expect(personaForRole("PLATFORM_ADMIN")).toBe("OPERATOR");
    expect(personaForRole("REGULATOR")).toBe("REGULATOR");
    expect(personaForRole("HOST_OPS")).toBe("HOST");
    expect(personaForRole("SOMETHING_NEW")).toBe("INNOVATOR");
  });
});

describe("session cookie name", () => {
  it("uses the __Host- name over https, directly or behind a TLS edge, and the plain name over local http", () => {
    expect(sessionCookieName(new Request("https://app.sandbox.buffr.ai/api/session"))).toBe(SECURE_SESSION_COOKIE);
    expect(sessionCookieName(new Request("http://web:3100/api/session", { headers: { "x-forwarded-proto": "https" } }))).toBe(SECURE_SESSION_COOKIE);
    expect(sessionCookieName(new Request("http://localhost:3100/api/session"))).toBe(SESSION_COOKIE);
    expect(SECURE_SESSION_COOKIE.startsWith("__Host-")).toBe(true);
  });

  it("meets the __Host- rules over https: Secure, Path=/, no Domain", () => {
    const o = sessionCookieOptions(null, new Request("https://app.sandbox.buffr.ai/api/session"));
    expect(o.secure).toBe(true);
    expect(o.path).toBe("/");
    expect("domain" in o).toBe(false);
  });
});

