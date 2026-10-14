import { readFileSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import { getPool } from "./pool.js";

/**
 * Ratchet over the schema conformance views (migration 0088). Every `conformance_*` view
 * must have a baseline in conformance-baseline.json. A count above its baseline is a new
 * violation. A count below it means the baseline must be lowered, so progress is locked in.
 * Each non-zero baseline maps to gap G-005 in docs/gaps/gap-register.md.
 */
const baseline: Record<string, number> = JSON.parse(
  readFileSync(new URL("../conformance-baseline.json", import.meta.url), "utf8"),
);

afterAll(async () => {
  await getPool().end();
});

describe("schema conformance views", () => {
  it("every view has a declared baseline and its row count matches it", async () => {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT table_name FROM information_schema.views
       WHERE table_schema = 'public' AND table_name LIKE 'conformance\\_%' ORDER BY table_name`,
    );
    const names = rows.map((r) => r.table_name as string);
    const counts: Record<string, number> = {};
    for (const name of names) {
      const r = await pool.query(`SELECT count(*)::int AS c FROM ${name}`);
      counts[name] = r.rows[0].c;
      process.stdout.write(`conformance ${name} ${counts[name]} (baseline ${baseline[name] ?? "none"})\n`);
    }
    expect(names.sort()).toEqual(Object.keys(baseline).sort());
    expect(counts).toEqual(baseline);
  }, 60_000);

  it("no triggers, no cascade deletes and no float money columns", async () => {
    const pool = getPool();
    for (const name of ["conformance_triggers", "conformance_cascade_deletes", "conformance_float_money_columns"]) {
      const r = await pool.query(`SELECT count(*)::int AS c FROM ${name}`);
      expect(r.rows[0].c).toBe(0);
    }
  });

  it("every accepted exception has a reason, an owner and a future review date", async () => {
    const { rows } = await getPool().query(
      `SELECT code, label, metadata FROM type_definition WHERE domain = 'conformance_exception' AND active = true`,
    );
    expect(rows.length).toBeGreaterThan(0);
    const today = new Date().toISOString().slice(0, 10);
    const bad = rows.filter((r) => {
      const m = r.metadata ?? {};
      return !String(r.label ?? "").trim() || !m.owner || !m.review_by || String(m.review_by) < today;
    });
    expect(bad.map((r) => r.code)).toEqual([]);
  });
});
