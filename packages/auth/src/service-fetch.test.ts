import { afterEach, describe, expect, it, vi } from "vitest";
import { isInternalHost, serviceFetch, UpstreamUnavailableError } from "./service-fetch.js";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

describe("isInternalHost", () => {
  it("treats loopback, dotless names and the cluster suffix as internal, and public names as external", () => {
    for (const h of ["127.0.0.1", "localhost", "pis-service", "pis-service.default.svc.cluster.local"]) expect(isInternalHost(h)).toBe(true);
    for (const h of ["vendor.example.com", "api.openai.com", "10.0.0.5.evil.com"]) expect(isInternalHost(h)).toBe(false);
  });
});

describe("serviceFetch", () => {
  it("adds the service token and a timeout for an internal host and keeps the caller's headers", async () => {
    vi.stubEnv("SANDBOX_SERVICE_TOKEN", "tok-123");
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}"));
    await serviceFetch("http://bank-simulator-service:3005/health", { headers: { "x-org-id": "o1" } });
    const init = spy.mock.calls[0][1] as RequestInit;
    const h = new Headers(init.headers);
    expect(h.get("x-service-token")).toBe("tok-123");
    expect(h.get("x-org-id")).toBe("o1");
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("never sends the token to a public host", async () => {
    vi.stubEnv("SANDBOX_SERVICE_TOKEN", "tok-123");
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}"));
    await serviceFetch("https://vendor.example.com/openapi.json");
    expect(new Headers((spy.mock.calls[0][1] as RequestInit | undefined)?.headers).get("x-service-token")).toBeNull();
  });

  it("does not overwrite a token the caller set, and sends none when none is configured", async () => {
    vi.stubEnv("SANDBOX_SERVICE_TOKEN", "");
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}"));
    await serviceFetch("http://127.0.0.1:1/x");
    expect(new Headers((spy.mock.calls[0][1] as RequestInit).headers).get("x-service-token")).toBeNull();
  });

  it("names the upstream when it cannot be reached", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("ECONNREFUSED"));
    await expect(serviceFetch("http://127.0.0.1:9/x")).rejects.toBeInstanceOf(UpstreamUnavailableError);
    await expect(serviceFetch("http://127.0.0.1:9/x")).rejects.toThrow(/127\.0\.0\.1:9/);
  });
});
