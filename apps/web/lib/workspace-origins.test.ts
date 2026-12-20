import { describe, expect, it } from "vitest";
import { checkWorkspaceUrl, originAllowed } from "./workspace-origins";

const prod = { allowed: ["https://ws.sandbox.buffr.ai"], development: false };
const dev = { allowed: [], development: true };

describe("checkWorkspaceUrl", () => {
  it("allows only listed https origins in production", () => {
    expect(checkWorkspaceUrl("https://ws.sandbox.buffr.ai/code/1", prod)).toBe("https://ws.sandbox.buffr.ai/code/1");
    expect(checkWorkspaceUrl("https://evil.example/x", prod)).toBeNull();
    expect(checkWorkspaceUrl("http://ws.sandbox.buffr.ai/x", prod)).toBeNull();
    expect(checkWorkspaceUrl("http://localhost:8443/x", prod)).toBeNull();
  });
  it("allows nothing in production when no origin is configured", () => {
    expect(checkWorkspaceUrl("https://ws.sandbox.buffr.ai/x", { allowed: [], development: false })).toBeNull();
  });
  it("allows loopback http on any port in development only", () => {
    expect(checkWorkspaceUrl("http://127.0.0.1:49152/", dev)).toBe("http://127.0.0.1:49152/");
    expect(checkWorkspaceUrl("http://evil.example/", dev)).toBeNull();
  });
  it("refuses credentials in the URL and unparseable input", () => {
    expect(checkWorkspaceUrl("https://user:pw@ws.sandbox.buffr.ai/", prod)).toBeNull();
    expect(checkWorkspaceUrl("not a url", prod)).toBeNull();
    expect(checkWorkspaceUrl(null, prod)).toBeNull();
  });

  it("accepts one app host label under a wildcard app domain, and nothing deeper or elsewhere", () => {
    const rule = { allowed: ["https://*.apps.example.org"], development: false };
    const app = "https://aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa--ide.apps.example.org/__buffr/auth?ticket=t";
    expect(checkWorkspaceUrl(app, rule)).toBe(app);
    expect(checkWorkspaceUrl("https://a.b.apps.example.org/", rule)).toBeNull();
    expect(checkWorkspaceUrl("https://apps.example.org/", rule)).toBeNull();
    expect(checkWorkspaceUrl("https://x.apps.example.org.evil.example/", rule)).toBeNull();
    expect(checkWorkspaceUrl("http://x.apps.example.org/", rule)).toBeNull();
    expect(originAllowed("https://x.ws.example:8443", ["https://*.ws.example:8443"])).toBe(true);
    expect(originAllowed("https://x.ws.example", ["https://*.ws.example:8443"])).toBe(false);
  });

  it("allows *.localhost app hosts in development only", () => {
    const url = "http://aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa--ide.ws.localhost:3062/";
    expect(checkWorkspaceUrl(url, { allowed: [], development: true })).toBe(url);
    expect(checkWorkspaceUrl(url, { allowed: [], development: false })).toBeNull();
  });

  it("allows a listed *.localhost http origin in a local production build, and no other http origin", () => {
    const url = "http://aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa--ide.ws.localhost:3062/";
    expect(checkWorkspaceUrl(url, { allowed: ["http://*.ws.localhost:3062"], development: false })).toBe(url);
    expect(checkWorkspaceUrl("http://x.ws.example:3062/", { allowed: ["http://*.ws.example:3062"], development: false })).toBeNull();
  });
});
