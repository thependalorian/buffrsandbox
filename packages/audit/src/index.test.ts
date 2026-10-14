import { afterEach, describe, expect, it, vi } from "vitest";
import { recordAuditEvent } from "./index.js";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });
const ev = { orgId: "o1", eventType: "X", resourceType: "r", resourceId: "1", payload: { a: 1 } };

describe("recordAuditEvent", () => {
  it("posts the event with the service token and the organisation", async () => {
    vi.stubEnv("SANDBOX_SERVICE_TOKEN", "tok");
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 201 }));
    await recordAuditEvent(ev);
    const [url, init] = spy.mock.calls[0] as [URL, RequestInit];
    expect(String(url)).toBe("http://127.0.0.1:3012/events");
    const h = new Headers(init.headers);
    expect(h.get("x-service-token")).toBe("tok");
    expect(h.get("x-org-id")).toBe("o1");
    expect(JSON.parse(String(init.body))).toEqual({ event_type: "X", resource_type: "r", resource_id: "1", payload: { a: 1 } });
  });

  it("throws audit_unavailable (503) when audit-service refuses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 401 }));
    await expect(recordAuditEvent(ev)).rejects.toMatchObject({ status: 503, response: { error: "audit_unavailable" } });
  });

  it("throws audit_unavailable when audit-service cannot be reached", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("ECONNREFUSED"));
    await expect(recordAuditEvent(ev)).rejects.toMatchObject({ status: 503 });
  });
});
