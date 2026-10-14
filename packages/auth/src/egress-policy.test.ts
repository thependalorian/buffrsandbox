import { describe, expect, it } from "vitest";
import { hostAllowed, parseTarget, workspaceFromProxyAuth } from "./egress-policy.js";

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

describe("workspaceFromProxyAuth", () => {
  it("takes the workspace id from the user name", () => {
    const id = "77777777-7777-4777-8777-777777777777";
    expect(workspaceFromProxyAuth("Basic " + Buffer.from(`${id}:x`).toString("base64"))).toBe(id);
    expect(workspaceFromProxyAuth("Basic " + Buffer.from("someone:x").toString("base64"))).toBeNull();
    expect(workspaceFromProxyAuth(undefined)).toBeNull();
  });
});
