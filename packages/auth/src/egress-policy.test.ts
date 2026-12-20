import { describe, expect, it } from "vitest";
import { hostAllowed, parseTarget, proxyIdentity, proxyUser, workspaceSecret } from "./egress-policy.js";

describe("hostAllowed", () => {
  const rules = ["gateway", "*.sandbox.example", "api.example:8443"];
  it("denies by default", () => expect(hostAllowed("evil.example", 443, [])).toBe(false));
  it("allows an exact host and a subdomain wildcard, ignoring case and a trailing dot", () => {
    expect(hostAllowed("Gateway.", 80, rules)).toBe(true);
    expect(hostAllowed("a.sandbox.example", 443, rules)).toBe(true);
    expect(hostAllowed("sandbox.example", 443, rules)).toBe(false);
    expect(hostAllowed("notsandbox.example", 443, rules)).toBe(false);
  });
  it("honours a port in the rule", () => {
    expect(hostAllowed("api.example", 8443, rules)).toBe(true);
    expect(hostAllowed("api.example", 443, rules)).toBe(false);
  });
});

describe("parseTarget", () => {
  it("reads CONNECT targets and absolute URIs", () => {
    expect(parseTarget("gateway:3000", 443)).toEqual({ host: "gateway", port: 3000 });
    expect(parseTarget("example.com", 443)).toEqual({ host: "example.com", port: 443 });
    expect(parseTarget("http://example.com/x", 80)).toEqual({ host: "example.com", port: 80 });
    expect(parseTarget("https://example.com/x", 80)).toEqual({ host: "example.com", port: 443 });
  });
});

describe("proxyIdentity", () => {
  const ws = "77777777-7777-4777-8777-777777777777";
  const org = "11111111-1111-4111-8111-111111111111";
  const key = "k".repeat(32);
  const basic = (user: string, pass: string) => "Basic " + Buffer.from(`${user}:${pass}`).toString("base64");

  it("accepts the derived egress secret and returns workspace and org", () => {
    expect(proxyIdentity(basic(proxyUser(ws, org), workspaceSecret(key, ws, org, "egress")), key)).toEqual({ workspaceId: ws, orgId: org });
  });

  it("refuses a spoofed workspace, a wrong password, a missing key and a malformed user", () => {
    const other = "88888888-8888-4888-8888-888888888888";
    expect(proxyIdentity(basic(proxyUser(other, org), workspaceSecret(key, ws, org, "egress")), key)).toBeNull();
    expect(proxyIdentity(basic(proxyUser(ws, org), "sandbox"), key)).toBeNull();
    expect(proxyIdentity(basic(proxyUser(ws, org), workspaceSecret(key, ws, org, "egress")), undefined)).toBeNull();
    expect(proxyIdentity(basic(ws, workspaceSecret(key, ws, org, "egress")), key)).toBeNull();
    expect(proxyIdentity(undefined, key)).toBeNull();
  });

  it("derives a different secret per purpose and per workspace", () => {
    expect(workspaceSecret(key, ws, org, "ide")).not.toBe(workspaceSecret(key, ws, org, "notebook"));
    expect(workspaceSecret(key, ws, org, "ide")).not.toBe(workspaceSecret(key, "88888888-8888-4888-8888-888888888888", org, "ide"));
  });
});
