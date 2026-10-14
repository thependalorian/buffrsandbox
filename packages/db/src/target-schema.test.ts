import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import type { PoolClient } from "pg";
import { getPool } from "./pool.js";

/**
 * Integrity of the target-schema migrations 0095 to 0107 (phases M1 and M2). Every test runs in a
 * transaction that is rolled back, so nothing is left in the database. The conformance views are
 * proven to catch the violation they exist for and to stay silent on a clean row.
 */
const pool = getPool();
afterAll(async () => { await pool.end(); });

async function inTx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    return await fn(c);
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
}
const count = async (c: PoolClient, view: string) => (await c.query(`SELECT count(*)::int AS n FROM ${view}`)).rows[0].n as number;

async function fixtures(c: PoolClient) {
  const f = { regOrg: randomUUID(), innOrg: randomUUID(), user: randomUUID(), regulator: randomUUID(), app: randomUUID() };
  const org = (id: string, type: string) => c.query(`INSERT INTO organizations (org_id, name, slug, org_type) VALUES ($1, $2, $3, $4)`, [id, `t ${id}`, `t-${id}`, type]);
  await org(f.regOrg, "REGULATOR");
  await org(f.innOrg, "INNOVATOR");
  await c.query(`INSERT INTO users (id, email, display_name) VALUES ($1, $2, 'test')`, [f.user, `${f.user}@test.invalid`]);
  await c.query(`INSERT INTO regulators (id, org_id, code, name, jurisdiction) VALUES ($1, $2, $3, 'test', 'NA')`, [f.regulator, f.regOrg, `T${f.regulator.slice(0, 8)}`]);
  await c.query(`INSERT INTO sandbox_applications (id, org_id, applicant_org_id, title) VALUES ($1, $2, $2, 'test')`, [f.app, f.innOrg]);
  return f;
}

describe("M1 and M2 target schema integrity", () => {
  it("a track assigned by a non-regulator organisation is flagged, a regulator's is not", async () => {
    await inTx(async (c) => {
      const f = await fixtures(c);
      const ins = (org: string) => c.query(
        `INSERT INTO track_assignment_events (id, org_id, application_id, regulator_id, track_code, assigned_by_org_id, assigned_by_user_id, instrument_ref, reason)
         VALUES ($1, $2, $3, $4, 'T', $5, $6, 'letter 1', 'test')`, [randomUUID(), f.innOrg, f.app, f.regulator, org, f.user]);
      await ins(f.regOrg);
      expect(await count(c, "conformance_track_assigned_by_non_regulator")).toBe(0);
      await ins(f.innOrg);
      expect(await count(c, "conformance_track_assigned_by_non_regulator")).toBe(1);
    });
  });

  it("evidence without a source or a 64-hex hash is flagged; a decision without a decider and a grant without a mandate are flagged", async () => {
    await inTx(async (c) => {
      const f = await fixtures(c);
      const ev = (uri: string, hash: string) => c.query(
        `INSERT INTO evidence_items (id, org_id, subject_type_code, subject_id, source_uri, content_hash, status) VALUES ($1, $2, 'APPLICATION', $3, $4, $5, 'SUBMITTED')`,
        [randomUUID(), f.innOrg, f.app, uri, hash]);
      await ev("https://example.invalid/a", "a".repeat(64));
      expect(await count(c, "conformance_ungrounded_evidence")).toBe(0);
      await ev(" ", "a".repeat(64));
      await ev("https://example.invalid/b", "xyz".padEnd(64, "0"));
      expect(await count(c, "conformance_ungrounded_evidence")).toBe(2);

      const snap = (decision: string | null, by: string | null) => c.query(
        `INSERT INTO eligibility_snapshot_events (id, org_id, application_id, rubric_version, criteria_results, decision_code, decided_by_user_id) VALUES ($1, $2, $3, 'v1', '{}'::jsonb, $4, $5)`,
        [randomUUID(), f.innOrg, f.app, decision, by]);
      await snap(null, null);
      await snap("X", f.user);
      expect(await count(c, "conformance_machine_judgement")).toBe(0);
      await snap("X", null);
      expect(await count(c, "conformance_machine_judgement")).toBe(1);

      const grant = (mandate: string) => c.query(
        `INSERT INTO access_grants (id, org_id, grant_type_code, grantee_user_id, mandate_ref, status, requested_by_user_id, expires_at) VALUES ($1, $2, 'BREAK_GLASS', $3, $4, 'REQUESTED', $3, now() + interval '1 hour')`,
        [randomUUID(), f.innOrg, f.user, mandate]);
      await grant("incident 42");
      expect(await count(c, "conformance_unmandated_grants")).toBe(0);
      await grant("  ");
      expect(await count(c, "conformance_unmandated_grants")).toBe(1);
    });
  });

  it("a RegLens publication needs an APPROVED review by the same named approver", async () => {
    await inTx(async (c) => {
      const f = await fixtures(c);
      const run = randomUUID(), finding = randomUUID();
      await c.query(`INSERT INTO buffr_reglens_runs (id, org_id, query_text) VALUES ($1, $2, 'test')`, [run, f.regOrg]);
      await c.query(`INSERT INTO buffr_reglens_findings (id, org_id, run_id, title) VALUES ($1, $2, $3, 'test')`, [finding, f.regOrg, run]);
      const pub = () => c.query(`INSERT INTO reglens_publication_events (id, org_id, finding_id, approved_by_user_id, publication_ref) VALUES ($1, $2, $3, $4, 'ref')`, [randomUUID(), f.regOrg, finding, f.user]);
      await pub();
      expect(await count(c, "conformance_unapproved_reglens_publications")).toBe(1);
      await c.query(`INSERT INTO reglens_review_events (id, org_id, finding_id, decision_code, reason, decided_by_user_id, mfa_verified_at) VALUES ($1, $2, $3, 'APPROVED', 'ok', $4, now())`, [randomUUID(), f.regOrg, finding, f.user]);
      expect(await count(c, "conformance_unapproved_reglens_publications")).toBe(0);
    });
  });

  it("every actor column has a foreign key to users: an unknown actor is refused", async () => {
    await inTx(async (c) => {
      const f = await fixtures(c);
      await expect(c.query(
        `INSERT INTO sandbox_application_status_log (status_log_id, org_id, application_id, old_status, new_status, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'DRAFT', $4)`,
        [randomUUID(), f.innOrg, f.app, randomUUID()])).rejects.toThrow(/foreign key/);
    });
  });

  it("testing agreements have a status and a log row for every existing agreement", async () => {
    const r = await pool.query(`SELECT count(*)::int AS n FROM testing_agreements t WHERE t.status IS NULL OR NOT EXISTS (SELECT 1 FROM testing_agreement_status_log l WHERE l.testing_agreement_id = t.id)`);
    expect(r.rows[0].n).toBe(0);
  });

  it("the application role cannot UPDATE or DELETE an append-only table once migration 0106 has run", async () => {
    const sql = readFileSync(new URL("./migrations/0106_log_table_grants.sql", import.meta.url), "utf8");
    await inTx(async (c) => {
      const exists = (await c.query(`SELECT 1 FROM pg_roles WHERE rolname = 'sandbox_app'`)).rowCount;
      if (!exists) await c.query(`CREATE ROLE sandbox_app NOLOGIN`);
      await c.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON audit_events, sandbox_application_status_log TO sandbox_app`);
      await c.query(sql);
      const can = async (table: string, priv: string) => (await c.query(`SELECT has_table_privilege('sandbox_app', $1, $2) AS ok`, [table, priv])).rows[0].ok as boolean;
      for (const table of ["audit_events", "sandbox_application_status_log"]) {
        expect(await can(table, "UPDATE")).toBe(false);
        expect(await can(table, "DELETE")).toBe(false);
        expect(await can(table, "INSERT")).toBe(true);
      }
    });
  }, 30_000);
});
