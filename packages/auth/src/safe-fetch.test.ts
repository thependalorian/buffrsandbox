import { afterEach, describe, expect, it, vi } from "vitest";
import { isPublicAddress, safeFetchText, UnsafeUrlError } from "./safe-fetch.js";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("isPublicAddress", () => {
  it("refuses loopback, private, link-local, metadata, CGNAT, multicast and unspecified ranges", () => {
    for (const a of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "::1", "::", "fd00::1", "fe80::1", "::ffff:127.0.0.1"]) {
      expect(isPublicAddress(a), a).toBe(false);
    }
  });
  it("accepts public addresses", () => {
    for (const a of ["8.8.8.8", "172.32.0.1", "100.63.0.1", "2606:4700:4700::1111"]) expect(isPublicAddress(a), a).toBe(true);
  });
});

describe("safeFetchText", () => {
  const reason = async (p: Promise<unknown>) => p.then(() => null, (e: UnsafeUrlError) => e.reason);

  it("refuses http, credentials, private literals and non-URLs without making a request", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    expect(await reason(safeFetchText("http://8.8.8.8/x", { env: {} }))).toBe("https_required");
    expect(await reason(safeFetchText("https://user:pw@8.8.8.8/x", { env: {} }))).toBe("credentials_in_url");
    expect(await reason(safeFetchText("https://169.254.169.254/latest/meta-data", { env: {} }))).toBe("non_public_address");
    expect(await reason(safeFetchText("https://workspace-service:3010/", { env: {} }))).toBe("host_not_resolvable");
    expect(await reason(safeFetchText("not a url", { env: {} }))).toBe("not_a_url");
    expect(spy).not.toHaveBeenCalled();
  });

  it("fetches a public address and returns the text", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('{"openapi":"3.0.0"}', { status: 200 })));
    const r = await safeFetchText("https://8.8.8.8/openapi.json", { env: {} });
    expect(r).toEqual({ status: 200, text: '{"openapi":"3.0.0"}' });
  });

  it("re-checks every redirect and refuses one that points inside the network", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 302, headers: { location: "https://10.0.0.5/admin" } })));
    expect(await reason(safeFetchText("https://8.8.8.8/x", { env: {} }))).toBe("non_public_address");
  });

  it("caps the body size", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("x".repeat(100), { status: 200 })));
    expect(await reason(safeFetchText("https://8.8.8.8/x", { env: {}, maxBytes: 10 }))).toBe("response_too_large");
  });

  it("allows http and private hosts only when the development flag is set", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("ok", { status: 200 })));
    const r = await safeFetchText("http://127.0.0.1:9/x", { env: { SANDBOX_ALLOW_INSECURE_VENDOR_URLS: "true" } });
    expect(r.text).toBe("ok");
  });
});
