import { describe, expect, it } from "vitest";
import { buildCsp, CSP_REPORT_PATH, newNonce } from "./csp";

const base = { nonce: "abc123", development: false, apiOrigin: "https://api.sandbox.buffr.ai", frameOrigins: ["https://ws.sandbox.buffr.ai"] };

function directive(csp: string, name: string): string {
  return csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";
}

describe("buildCsp", () => {
  it("allows scripts by nonce only, with no unsafe-inline and no unsafe-eval in production", () => {
    const script = directive(buildCsp(base), "script-src");
    expect(script).toContain("'nonce-abc123'");
    expect(script).toContain("'strict-dynamic'");
    expect(script).not.toContain("unsafe-inline");
    expect(script).not.toContain("unsafe-eval");
  });

  it("allows eval only in development", () => {
    expect(directive(buildCsp({ ...base, development: true }), "script-src")).toContain("'unsafe-eval'");
  });

  it("frames only the configured origins, none when the list is empty, loopback only in development", () => {
    expect(directive(buildCsp(base), "frame-src")).toBe("frame-src https://ws.sandbox.buffr.ai");
    expect(directive(buildCsp({ ...base, frameOrigins: [] }), "frame-src")).toBe("frame-src 'none'");
    expect(directive(buildCsp({ ...base, frameOrigins: [], development: true }), "frame-src")).toContain("http://localhost:*");
    expect(buildCsp(base)).not.toContain("localhost");
  });

  it("names no font host, forbids framing of the console and reports violations", () => {
    const csp = buildCsp(base);
    expect(csp).not.toContain("fonts.googleapis.com");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain(`report-uri ${CSP_REPORT_PATH}`);
  });

  it("makes a different nonce every time", () => {
    expect(newNonce()).not.toBe(newNonce());
    expect(newNonce().length).toBeGreaterThanOrEqual(24);
  });
});
