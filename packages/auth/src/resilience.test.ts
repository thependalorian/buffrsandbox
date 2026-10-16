import { afterEach, describe, expect, it, vi } from "vitest";
import { RateLimiter, policiesFromRows, routeClass, rateLimitMiddleware, policiesFromEnv, DEFAULT_RATE_POLICIES } from "./rate-limit.js";
import { currentRequestId, requestIdMiddleware } from "./request-context.js";
import { resetCircuitBreakers, serviceFetch, UpstreamUnavailableError } from "./service-fetch.js";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); resetCircuitBreakers(); });

describe("rate limiter", () => {
  it("allows up to the limit in a window, then refuses with a retry time, then recovers", () => {
    let t = 0;
    const rl = new RateLimiter([{ code: "AUTH", limit: 3, windowSeconds: 60 }], () => t);
    expect([1, 2, 3].map(() => rl.check("AUTH", "ip1").allowed)).toEqual([true, true, true]);
    const refused = rl.check("AUTH", "ip1");
    expect(refused.allowed).toBe(false);
    expect(refused.retryAfterSeconds).toBe(60);
    expect(rl.check("AUTH", "ip2").allowed).toBe(true);
    t = 61_000;
    expect(rl.check("AUTH", "ip1").allowed).toBe(true);
  });

  it("classes sign-in and token routes as AUTH and the rest by method", () => {
    expect(routeClass("POST", "/identity/login")).toBe("AUTH");
    expect(routeClass("POST", "/ob/token")).toBe("AUTH");
    expect(routeClass("POST", "/identity/password/reset")).toBe("AUTH");
    expect(routeClass("GET", "/lifecycle/applications")).toBe("READ");
    expect(routeClass("POST", "/lifecycle/applications")).toBe("WRITE");
  });

  it("a malformed policy row can never switch limiting off", () => {
    const p = policiesFromRows([{ code: "AUTH", metadata: { limit: 0, window_seconds: -1 } }, { code: "READ", metadata: { limit: 5, window_seconds: 10 } }]);
    expect(p.find((x) => x.code === "READ")).toMatchObject({ limit: 5, windowSeconds: 10 });
    expect(p.find((x) => x.code === "AUTH")).toEqual(DEFAULT_RATE_POLICIES[0]);
    expect(policiesFromEnv(undefined)).toEqual(DEFAULT_RATE_POLICIES);
  });

  it("the middleware answers 429 with Retry-After and never limits health or readiness", () => {
    const rl = new RateLimiter([{ code: "READ", limit: 1, windowSeconds: 60 }]);
    const mw = rateLimitMiddleware(rl);
    const headers: Record<string, string> = {};
    let status = 0;
    const res = { setHeader: (n: string, v: string) => { headers[n] = v; }, status: (c: number) => { status = c; return { json: () => undefined }; } };
    const req = { headers: {}, method: "GET", path: "/x", ip: "1.2.3.4" };
    const next = vi.fn();
    mw(req, res, next);
    mw(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(status).toBe(429);
    expect(headers["Retry-After"]).toBeDefined();
    mw({ ...req, path: "/health" }, res, next);
    mw({ ...req, path: "/ready" }, res, next);
    expect(next).toHaveBeenCalledTimes(3);
  });
});

describe("request id", () => {
  it("keeps a well-formed incoming id, replaces a malformed one, and exposes it for the request", () => {
    const run = (incoming?: string) => {
      const req = { headers: incoming ? { "x-request-id": incoming } : {} } as { headers: Record<string, string> };
      const out: Record<string, string> = {};
      let seen: string | undefined;
      requestIdMiddleware()(req, { setHeader: (n: string, v: string) => { out[n] = v; } }, () => { seen = currentRequestId(); });
      return { header: out["x-request-id"], seen };
    };
    expect(run("req-12345678")).toEqual({ header: "req-12345678", seen: "req-12345678" });
    const bad = run("bad\nid: injected");
    expect(bad.header).toMatch(/^[0-9a-f-]{36}$/);
    expect(bad.seen).toBe(bad.header);
    expect(currentRequestId()).toBeUndefined();
  });

  it("serviceFetch forwards the id of the request being handled", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}"));
    await new Promise<void>((done) => requestIdMiddleware()({ headers: { "x-request-id": "req-abcdefgh" } }, {}, () => { void serviceFetch("http://pis-service:3023/health").then(() => done()); }));
    expect(new Headers((spy.mock.calls[0][1] as RequestInit).headers).get("x-request-id")).toBe("req-abcdefgh");
  });
});

describe("serviceFetch resilience", () => {
  it("retries a GET after a transient failure and returns the later success", async () => {
    vi.stubEnv("SERVICE_CLIENT_RETRIES", "2");
    const spy = vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("ECONNRESET")).mockResolvedValueOnce(new Response("{}", { status: 503 })).mockResolvedValueOnce(new Response("{\"ok\":true}"));
    const r = await serviceFetch("http://pis-service:3023/x");
    expect(r.status).toBe(200);
    expect(spy).toHaveBeenCalledTimes(3);
  });

  it("never retries a write", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("ECONNRESET"));
    await expect(serviceFetch("http://pis-service:3023/x", { method: "POST", body: "{}" })).rejects.toBeInstanceOf(UpstreamUnavailableError);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("opens the circuit after repeated failures and fails fast, naming the upstream", async () => {
    vi.stubEnv("SERVICE_CLIENT_RETRIES", "0");
    vi.stubEnv("SERVICE_CLIENT_BREAKER_THRESHOLD", "2");
    const spy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("ECONNREFUSED"));
    for (let i = 0; i < 2; i++) await expect(serviceFetch("http://ais-service:3022/x")).rejects.toBeInstanceOf(UpstreamUnavailableError);
    await expect(serviceFetch("http://ais-service:3022/x")).rejects.toThrow(/circuit open/);
    expect(spy).toHaveBeenCalledTimes(2);
    // another upstream is unaffected
    spy.mockResolvedValue(new Response("{}"));
    expect((await serviceFetch("http://cof-service:3024/x")).status).toBe(200);
  });
});
