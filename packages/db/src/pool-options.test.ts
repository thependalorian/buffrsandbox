import { afterEach, describe, expect, it, vi } from "vitest";
import { poolOptions } from "./pool.js";

afterEach(() => vi.unstubAllEnvs());

describe("pool options", () => {
  it("bounds size and waits by default and reads overrides from the environment", () => {
    expect(poolOptions("postgres://x")).toMatchObject({ max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 10_000 });
    vi.stubEnv("DB_POOL_MAX", "4");
    vi.stubEnv("DB_CONNECT_TIMEOUT_MS", "2000");
    expect(poolOptions("postgres://x")).toMatchObject({ max: 4, connectionTimeoutMillis: 2000 });
    vi.stubEnv("DB_POOL_MAX", "not-a-number");
    expect(poolOptions("postgres://x").max).toBe(10);
  });
});
