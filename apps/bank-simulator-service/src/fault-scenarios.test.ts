import "reflect-metadata";
import { afterAll, describe, expect, it } from "vitest";
import { getPool } from "@buffrsandbox/db";
import { listFaultScenarios, resolveRequestFaultScenario } from "./main.js";

describe("fault scenario catalogue", () => {
  afterAll(() => getPool().end());

  it("holds twenty scenarios as configuration", async () => {
    const { rows } = await getPool().query(`SELECT count(*)::int AS n FROM type_definition WHERE domain = 'fault_scenario_code' AND active = true`);
    expect(rows[0].n).toBe(20);
  });

  it("lists the catalogue in order with each scenario's effect", async () => {
    const list = await listFaultScenarios();
    expect(list).toHaveLength(20);
    expect(list.find((s) => s.code === "TIMEOUT")).toMatchObject({ label: "Timeout", http_status: "504", delay_ms: null });
    expect(list.find((s) => s.code === "SLOW_RESPONSE")).toMatchObject({ http_status: null, delay_ms: "3000" });
  });

  it("tags the institution scenarios with their institution and BIAN source", async () => {
    const { rows } = await getPool().query(`SELECT code, metadata FROM type_definition WHERE domain = 'fault_scenario_code' AND metadata ? 'institution_code'`);
    expect(rows).toHaveLength(8);
    expect(rows.every((r) => r.metadata.bian_source && r.metadata.http_status)).toBe(true);
    expect(await resolveRequestFaultScenario("fnb_ewallet_daily_limit")).toEqual({ code: "FNB_EWALLET_DAILY_LIMIT", http_status: 422, message: "ewallet_daily_send_limit_exceeded" });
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
