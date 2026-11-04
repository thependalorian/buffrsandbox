import { afterAll, describe, expect, it } from "vitest";
import { getPool } from "./pool.js";

afterAll(async () => {
  await getPool().end();
});

/** Regulatory configuration rows that services read. Every row cites its source in metadata. */
describe("regulatory configuration", () => {
  const rows = async (domain: string) =>
    (await getPool().query(`SELECT code, metadata FROM type_definition WHERE domain = $1 AND active = true ORDER BY sort_order`, [domain])).rows;

  it("carries the BoN FinTech framework programmes, outcomes and periods with sources", async () => {
    expect((await rows("fintech_programme")).map((r) => r.code)).toEqual(["ALLOW_AND_SEE", "REGULATORY_SANDBOX"]);
    expect((await rows("fintech_programme_outcome")).map((r) => r.code)).toEqual(["DESIGNATION", "EXEMPTION", "LETTER_OF_NO_OBJECTION", "DENY_ACCESS", "NEW_OR_AMENDED_REGULATION"]);
    const policy = Object.fromEntries((await rows("fintech_framework_policy")).map((r) => [r.code, r.metadata.value]));
    expect(policy).toMatchObject({ REAPPLY_AFTER_MONTHS: 6, SANDBOX_MIN_MONTHS: 6, SANDBOX_MAX_MONTHS: 18, ADMISSION_FEE_NAD: 0, AML_CFT_RELAXABLE: 0 });
    for (const d of ["fintech_programme", "fintech_framework_stage", "fintech_risk_consideration", "fintech_programme_outcome", "fintech_framework_policy"]) {
      for (const r of await rows(d)) expect(String(r.metadata.source)).toContain("FinTech Innovations Regulatory Framework");
    }
  });

  it("carries incident reporting clocks and statutory periods with provisions", async () => {
    const inc = Object.fromEntries((await rows("incident_type")).map((r) => [r.code, r.metadata]));
    expect(inc.CYBER_ATTACK).toMatchObject({ report_within_hours: 24, impact_report_within_days: 30 });
    expect(inc.DATA_BREACH).toMatchObject({ report_within_hours: 72 });
    const per = Object.fromEntries((await rows("regulatory_period")).map((r) => [r.code, r.metadata]));
    expect(per.PSMA_COMPLAINT_REPLY_BUSINESS_DAYS.value).toBe(15);
    expect(per.ADMIN_PENALTY_MAX_PER_CASE_NAD.value).toBe(1000000);
    for (const m of Object.values(per) as Array<{ source: unknown }>) expect(String(m.source).length).toBeGreaterThan(5);
  });
});
