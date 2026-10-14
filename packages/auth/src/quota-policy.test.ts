import { describe, expect, it } from "vitest";
import { metricFromRow, quotaState, windowStart, wouldExceed } from "./quota-policy.js";

const api = metricFromRow({ code: "API_REQUESTS", metadata: { limit: 1000, period: "DAY", unit: "requests", warn_percent: 80 } });

describe("quotaState", () => {
  it("moves from OK to WARN to EXCEEDED", () => {
    expect(quotaState(799, api)).toBe("OK");
    expect(quotaState(800, api)).toBe("WARN");
    expect(quotaState(1000, api)).toBe("WARN");
    expect(quotaState(1001, api)).toBe("EXCEEDED");
  });
});

describe("wouldExceed", () => {
  it("refuses a record which crosses the limit and allows one which reaches it", () => {
    expect(wouldExceed(990, 10, api)).toBe(false);
    expect(wouldExceed(990, 11, api)).toBe(true);
  });
});

describe("windowStart", () => {
  it("counts a day metric from midnight UTC and a lifetime metric from the start", () => {
    const now = new Date("2026-10-13T15:30:00Z");
    expect(windowStart(now, api)).toEqual(new Date("2026-10-13T00:00:00Z"));
    expect(windowStart(now, metricFromRow({ code: "STORAGE_MB", metadata: { limit: 5 } }))).toEqual(new Date(0));
  });
});

describe("metricFromRow", () => {
  it("treats a missing limit as unlimited", () => {
    expect(metricFromRow({ code: "X", metadata: {} }).limit).toBe(Number.POSITIVE_INFINITY);
  });
});
