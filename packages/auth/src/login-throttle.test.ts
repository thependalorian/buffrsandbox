import { describe, expect, it } from "vitest";
import { FailureThrottle } from "./login-throttle";

function clock(start = 1_000_000) {
  let t = start;
  return { now: () => t, advance: (ms: number) => { t += ms; } };
}

describe("FailureThrottle", () => {
  it("blocks only after the limit of failures and reports when to retry", () => {
    const c = clock();
    const th = new FailureThrottle(3, 60, c.now);
    for (let i = 0; i < 3; i++) {
      expect(th.check("a@x.test").blocked).toBe(false);
      th.recordFailure("a@x.test");
    }
    const s = th.check("a@x.test");
    expect(s.blocked).toBe(true);
    expect(s.retryAfterSeconds).toBe(60);
    c.advance(20_000);
    expect(th.check("a@x.test").retryAfterSeconds).toBe(40);
  });

  it("lets the account try again once the window passes", () => {
    const c = clock();
    const th = new FailureThrottle(2, 60, c.now);
    th.recordFailure("a@x.test");
    th.recordFailure("a@x.test");
    expect(th.check("a@x.test").blocked).toBe(true);
    c.advance(60_000);
    expect(th.check("a@x.test").blocked).toBe(false);
  });

  it("clears the count on a success and keeps accounts apart", () => {
    const th = new FailureThrottle(2, 60, clock().now);
    th.recordFailure("a@x.test");
    th.recordSuccess("a@x.test");
    th.recordFailure("a@x.test");
    expect(th.check("a@x.test").blocked).toBe(false);
    th.recordFailure("b@x.test");
    th.recordFailure("b@x.test");
    expect(th.check("b@x.test").blocked).toBe(true);
    expect(th.check("a@x.test").blocked).toBe(false);
  });

  it("keeps memory bounded", () => {
    const th = new FailureThrottle(1, 3600, clock().now, 10);
    for (let i = 0; i < 100; i++) th.recordFailure(`u${i}@x.test`);
    expect((th as unknown as { windows: Map<string, unknown> }).windows.size).toBeLessThanOrEqual(10);
  });
});
