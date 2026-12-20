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
  it("answers a value too long or out of range with 400", () => {
    expect(run({ code: "22001" })).toEqual({ status: 400, body: { error: "value_too_long" } });
    expect(run({ code: "22003" })).toEqual({ status: 400, body: { error: "value_out_of_range" } });
  });
  it("answers a unique violation with 409", () => expect(run({ code: "23505" }).status).toBe(409));
  it("keeps the status and body of an HTTP exception", () => {
    expect(run({ getStatus: () => 403, getResponse: () => ({ error: "forbidden" }) })).toEqual({ status: 403, body: { error: "forbidden" } });
  });
  it("hides anything else behind internal_error", () => expect(run(new Error("secret detail"))).toEqual({ status: 500, body: { error: "internal_error" } }));
  it("answers an unreachable upstream with 503, without the cause", () => {
    const e = Object.assign(new Error("upstream http://10.0.0.1 unavailable: ECONNREFUSED"), { name: "UpstreamUnavailableError" });
    expect(run(e)).toEqual({ status: 503, body: { error: "upstream_unavailable" } });
  });
  it("logs an unexpected exception without its message", () => {
    const lines: string[] = [];
    const write = process.stderr.write.bind(process.stderr);
    process.stderr.write = ((chunk: string) => { lines.push(String(chunk)); return true; }) as typeof process.stderr.write;
    try { run(new Error("secret detail 4111 1111 1111 1111")); } finally { process.stderr.write = write; }
    const line = JSON.parse(lines.join("").trim().split("\n")[0]!);
    expect(line).toMatchObject({ level: "error", message: "unhandled_exception", error_name: "Error" });
    expect(JSON.stringify(line)).not.toContain("4111");
  });
  it("has no mapping for unknown codes", () => expect(databaseErrorBody("XX000")).toBeNull());
});
