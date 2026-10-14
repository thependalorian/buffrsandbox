import { describe, expect, it } from "vitest";
import { applyErrorStatus, statusForErrorCode } from "./error-status";

describe("error code to HTTP status", () => {
  it.each([
    ["workspace_not_found", 404],
    ["unauthorized", 401],
    ["forbidden", 403],
    ["invalid_transition", 409],
    ["reason_required", 400],
    ["invalid_accreditation_class", 400],
    ["upstream_unavailable", 503],
  ])("%s is %i", (code, status) => expect(statusForErrorCode(code)).toBe(status));

  it("leaves unmapped codes alone", () => expect(statusForErrorCode("quota_exceeded")).toBeNull());

  it("rewrites a 200 carrying an error code and keeps a success body at 200", () => {
    const sent: { status?: number; body?: unknown } = {};
    const res = { statusCode: 200, status(c: number) { this.statusCode = c; sent.status = c; return this; }, json(b: unknown) { sent.body = b; return this; } };
    applyErrorStatus(res);
    res.json({ error: "listing_not_found" });
    expect(sent.status).toBe(404);
    const ok = { statusCode: 200, status(c: number) { this.statusCode = c; sent.status = c; return this; }, json(b: unknown) { sent.body = b; return this; } };
    sent.status = undefined;
    applyErrorStatus(ok);
    ok.json({ id: "x" });
    expect(sent.status).toBeUndefined();
  });
});
