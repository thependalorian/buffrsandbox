import { describe, expect, it } from "vitest";
import { bootViolations, corsOptions, enforceBootGuard, headerTrustAllowed } from "./boot-guard.js";

const SAFE = {
  NODE_ENV: "production",
  CORS_ORIGINS: "https://app.sandbox.buffr.ai",
  DATABASE_URL: "postgres://u:p@db.example/x?sslmode=require",
};

describe("headerTrustAllowed", () => {
  it("denies by default and for any value except the exact string true", () => {
    expect(headerTrustAllowed({})).toBe(false);
    expect(headerTrustAllowed({ SANDBOX_ALLOW_HEADER_TRUST: "false" })).toBe(false);
    expect(headerTrustAllowed({ SANDBOX_ALLOW_HEADER_TRUST: "1" })).toBe(false);
    expect(headerTrustAllowed({ SANDBOX_ALLOW_HEADER_TRUST: "TRUE" })).toBe(false);
  });
  it("allows only when explicitly set to true", () => {
    expect(headerTrustAllowed({ SANDBOX_ALLOW_HEADER_TRUST: "true" })).toBe(true);
  });
});

describe("bootViolations", () => {
  it("is empty outside production, even with header trust on", () => {
    expect(bootViolations({ NODE_ENV: "development", SANDBOX_ALLOW_HEADER_TRUST: "true" })).toEqual([]);
  });
  it("accepts a safe production environment", () => {
    expect(bootViolations(SAFE)).toEqual([]);
  });
  it("refuses header trust in production", () => {
    expect(bootViolations({ ...SAFE, SANDBOX_ALLOW_HEADER_TRUST: "true" })).toHaveLength(1);
  });
  it("refuses wildcard or missing CORS origins", () => {
    expect(bootViolations({ ...SAFE, CORS_ORIGINS: "*" })).toHaveLength(1);
    expect(bootViolations({ ...SAFE, CORS_ORIGINS: "" })).toHaveLength(1);
  });
  it("refuses a missing DATABASE_URL and one without TLS", () => {
    expect(bootViolations({ ...SAFE, DATABASE_URL: "" })).toHaveLength(1);
    expect(bootViolations({ ...SAFE, DATABASE_URL: "postgres://u:p@db/x" })).toHaveLength(1);
    expect(bootViolations({ ...SAFE, DATABASE_URL: "postgres://u:p@db/x?sslmode=disable" })).toHaveLength(1);
  });
  it("refuses a missing required secret", () => {
    expect(bootViolations(SAFE, ["KMS_MASTER_KEY"])).toHaveLength(1);
    expect(bootViolations({ ...SAFE, KMS_MASTER_KEY: "k" }, ["KMS_MASTER_KEY"])).toEqual([]);
  });
});

describe("enforceBootGuard", () => {
  it("throws naming the service and every violation", () => {
    expect(() => enforceBootGuard("gateway", [], { NODE_ENV: "production" })).toThrow(/gateway refused to start.*CORS.*DATABASE_URL/);
  });
  it("returns quietly for a safe environment", () => {
    expect(() => enforceBootGuard("gateway", [], SAFE)).not.toThrow();
  });
});

describe("corsOptions", () => {
  it("uses the allow-list when set", () => {
    expect(corsOptions({ CORS_ORIGINS: "https://a.example, https://b.example" })).toEqual({ origin: ["https://a.example", "https://b.example"] });
  });
  it("allows any origin outside production and none in production without a list", () => {
    expect(corsOptions({})).toEqual({ origin: true });
    expect(corsOptions({ NODE_ENV: "production" })).toEqual({ origin: false });
  });
});
