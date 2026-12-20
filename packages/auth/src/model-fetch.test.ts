import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ModelEndpointError, modelFetch } from "./model-fetch.js";

let server: Server;
let base = "";
let seen: Record<string, string | string[] | undefined> = {};

beforeAll(async () => {
  server = createServer((req, res) => {
    seen = req.headers;
    if (req.url === "/redirect") { res.writeHead(302, { location: "/ok" }); res.end(); return; }
    if (req.url === "/slow") return; // never answers
    res.writeHead(200, { "content-type": "application/json" });
    res.end('{"ok":true}');
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => { server.closeAllConnections(); server.close(); });

describe("modelFetch", () => {
  it("reaches a loopback model endpoint and returns the response", async () => {
    const r = await modelFetch(`${base}/api/generate`, { method: "POST", body: "{}", timeoutMs: 2000, headers: { "content-type": "application/json" } });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true });
  });

  it("never forwards service credentials, cookies or authorisation", async () => {
    await modelFetch(`${base}/x`, { timeoutMs: 2000, headers: { "X-Service-Token": "secret", Authorization: "Bearer t", Cookie: "s=1", "x-keep": "yes" } });
    expect(seen["x-service-token"]).toBeUndefined();
    expect(seen.authorization).toBeUndefined();
    expect(seen.cookie).toBeUndefined();
    expect(seen["x-keep"]).toBe("yes");
  });

  it("refuses a URL that is not http or https, has credentials, or is malformed", async () => {
    await expect(modelFetch("file:///etc/passwd", { timeoutMs: 1000 })).rejects.toMatchObject({ reason: "unsupported_protocol" });
    await expect(modelFetch("http://user:pw@127.0.0.1:1/", { timeoutMs: 1000 })).rejects.toBeInstanceOf(ModelEndpointError);
    await expect(modelFetch("not a url", { timeoutMs: 1000 })).rejects.toMatchObject({ reason: "not_a_url" });
  });

  it("refuses redirects and times out a model that never answers", async () => {
    await expect(modelFetch(`${base}/redirect`, { timeoutMs: 2000 })).rejects.toBeTruthy();
    await expect(modelFetch(`${base}/slow`, { timeoutMs: 150 })).rejects.toMatchObject({ name: expect.stringMatching(/Timeout|Abort/) });
  });
});
