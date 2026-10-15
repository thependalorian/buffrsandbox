import { describe, expect, it } from "vitest";
import { DatabaseErrorFilter, databaseErrorBody } from "./database-errors";

function run(exception: unknown) {
  const sent: { status?: number; body?: unknown } = {};
  const res = { status(c: number) { sent.status = c; return this; }, json(b: unknown) { sent.body = b; return this; } };
  new DatabaseErrorFilter().catch(exception, { switchToHttp: () => ({ getResponse: () => res }) });
  return sent;
}

describe("database error filter", () => {
  it("answers a malformed identifier with 400", () => expect(run({ code: "22P02" })).toEqual({ status: 400, body: { error: "invalid_identifier" } }));
  it("answers a unique violation with 409", () => expect(run({ code: "23505" }).status).toBe(409));
  it("keeps the status and body of an HTTP exception", () => {
    expect(run({ getStatus: () => 403, getResponse: () => ({ error: "forbidden" }) })).toEqual({ status: 403, body: { error: "forbidden" } });
  });
  it("hides anything else behind internal_error", () => expect(run(new Error("secret detail"))).toEqual({ status: 500, body: { error: "internal_error" } }));
  it("has no mapping for unknown codes", () => expect(databaseErrorBody("XX000")).toBeNull());
});
