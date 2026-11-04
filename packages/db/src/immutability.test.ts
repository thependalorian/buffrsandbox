import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { getPool, closePool } from "./pool.js";

/**
 * Append-only tables (logs, events, postings) are immutable for the application role (G-015). The grants file is run exactly as written inside a
 * transaction that is rolled back, so no role or privilege outlives the test. The role has full rights first, to prove the revokes do the work.
 */
const GRANTS = readFileSync(join(process.cwd(), "../../db/target/grants.sql"), "utf8");
afterAll(async () => { await closePool(); }, 60_000);

async function inTransaction<T>(fn: (q: (sql: string, p?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>) => Promise<T>): Promise<T> {
  const c = await getPool().connect();
  try {
    await c.query("BEGIN");
    await c.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sandbox_app') THEN CREATE ROLE sandbox_app NOLOGIN; END IF; END $$");
    await c.query("GRANT sandbox_app TO CURRENT_USER WITH SET TRUE");
    await c.query("GRANT USAGE ON SCHEMA public TO sandbox_app");
    await c.query("GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO sandbox_app");
    await c.query(GRANTS);
    return await fn((sql, p) => c.query(sql, p));
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
}

describe("append-only tables are immutable for the application role", () => {
  it("refuses UPDATE, DELETE and TRUNCATE on every log, event and posting table, and keeps INSERT", async () => {
    await inTransaction(async (q) => {
      const r = await q(`SELECT count(*)::int AS tables,
          coalesce(string_agg(t.table_name || ':' || p.priv, ', ') FILTER (WHERE has_table_privilege('sandbox_app', 'public.' || t.table_name, p.priv)), '') AS leaks,
          count(*) FILTER (WHERE NOT has_table_privilege('sandbox_app', 'public.' || t.table_name, 'INSERT'))::int AS no_insert
        FROM information_schema.tables t CROSS JOIN (VALUES ('UPDATE'), ('DELETE'), ('TRUNCATE')) AS p(priv)
        WHERE t.table_schema = 'public' AND t.table_type = 'BASE TABLE' AND t.table_name ~ '(_log|_events|_postings)$'`);
      expect(Number(r.rows[0].tables) / 3).toBeGreaterThan(40);
      expect(r.rows[0].leaks).toBe("");
      expect(r.rows[0].no_insert).toBe(0);
    });
  }, 120_000);

  it("really refuses an UPDATE and a DELETE on audit_events when running as the role", async () => {
    await inTransaction(async (q) => {
      await q("SET LOCAL ROLE sandbox_app");
      await expect(q("UPDATE audit_events SET payload = '{}'::jsonb WHERE false")).rejects.toThrow(/permission denied/);
    });
    await inTransaction(async (q) => {
      await q("SET LOCAL ROLE sandbox_app");
      await expect(q("DELETE FROM audit_events WHERE false")).rejects.toThrow(/permission denied/);
    });
  }, 120_000);

  it("leaves mutable tables writable", async () => {
    await inTransaction(async (q) => {
      expect((await q(`SELECT has_table_privilege('sandbox_app', 'public.organizations', 'UPDATE') AS ok`)).rows[0].ok).toBe(true);
    });
  }, 120_000);
});
