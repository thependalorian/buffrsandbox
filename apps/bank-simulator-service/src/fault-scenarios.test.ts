import "reflect-metadata";
import { afterAll, describe, expect, it } from "vitest";
import { getPool } from "@buffrsandbox/db";
import { resolveRequestFaultScenario } from "./main.js";

describe("fault scenario catalogue", () => {
  afterAll(() => getPool().end());

  it("holds twelve scenarios as configuration", async () => {
    const { rows } = await getPool().query(`SELECT count(*)::int AS n FROM type_definition WHERE domain = 'fault_scenario_code' AND active = true`);
    expect(rows[0].n).toBe(12);
  });

  it("resolves a failure scenario from its header, in any letter case", async () => {
    expect(await resolveRequestFaultScenario("insufficient_funds")).toEqual({ code: "INSUFFICIENT_FUNDS", http_status: 422, message: "insufficient_funds" });
    expect((await resolveRequestFaultScenario("SCA_REQUIRED"))?.http_status).toBe(403);
    expect(await resolveRequestFaultScenario("no_such_scenario")).toBeNull();
    expect(await resolveRequestFaultScenario(undefined)).toBeNull();
  });

  it("delays a slow scenario and then lets the request proceed", async () => {
    const started = Date.now();
    expect(await resolveRequestFaultScenario("SLOW_RESPONSE")).toBeNull();
    expect(Date.now() - started).toBeGreaterThanOrEqual(2900);
  });
});
