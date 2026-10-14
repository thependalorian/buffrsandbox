// Verifies the full target schema. Steps: (1) db/target/full-schema.sql is current with its sources;
// (2) it applies cleanly to a scratch schema inside a transaction that is rolled back; (3) the 25
// conformance views return zero rows; (4) structural checks (enums, comments, data class, immutability).
// Exit 1 on any failure. Usage: node scripts/verify-target-schema.mjs   (DATABASE_URL from env or .env.local)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
function databaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  for (const f of [".env.local", ".env"]) {
    const p = path.join(root, f);
    if (!fs.existsSync(p)) continue;
    const m = fs.readFileSync(p, "utf8").match(/^DATABASE_URL=(.*)$/m);
    if (m) return m[1].trim().replace(/^["']|["']$/g, "");
  }
  throw new Error("DATABASE_URL not set");
}

try {
  execFileSync("node", ["db/target/compose-target-schema.mjs", "--check"], { cwd: root, stdio: "inherit" });
} catch { process.exit(1); }

const ddl = fs.readFileSync(path.join(root, "db/target/full-schema.sql"), "utf8");
const client = new pg.Client({ connectionString: databaseUrl() });
await client.connect();
const results = [];
const check = (name, n, detail = "") => results.push({ name, n, detail });
try {
  await client.query("BEGIN");
  await client.query("CREATE SCHEMA target_verify");
  await client.query("SET LOCAL search_path = target_verify");
  await client.query(ddl);
  const one = async (sql) => (await client.query(sql)).rows;
  const { rows: tables } = await client.query(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'target_verify' AND table_type = 'BASE TABLE'`);
  const { rows: views } = await client.query(`SELECT table_name FROM information_schema.views WHERE table_schema = 'target_verify' AND table_name LIKE 'conformance\\_%' ORDER BY 1`);
  console.log(`target tables=${tables.length} conformance views=${views.length}`);
  for (const { table_name } of views) {
    const rows = await one(`SELECT * FROM "${table_name}" LIMIT 5`);
    const [{ n }] = await one(`SELECT count(*)::int AS n FROM "${table_name}"`);
    check(table_name, n, JSON.stringify(rows));
  }
  const structural = {
    "enum types": `SELECT count(*)::int AS n FROM pg_type t JOIN pg_namespace s ON s.oid = t.typnamespace WHERE s.nspname = 'target_verify' AND t.typtype = 'e'`,
    "tables without a table comment": `SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace s ON s.oid = c.relnamespace WHERE s.nspname = 'target_verify' AND c.relkind = 'r' AND obj_description(c.oid, 'pg_class') IS NULL`,
    "tables whose comment lacks a data class": `SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace s ON s.oid = c.relnamespace WHERE s.nspname = 'target_verify' AND c.relkind = 'r' AND coalesce(obj_description(c.oid, 'pg_class'), '') !~ 'class: (public|internal|confidential|restricted|audit)'`,
    "columns without a comment": `SELECT count(*)::int AS n FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid JOIN pg_namespace s ON s.oid = c.relnamespace WHERE s.nspname = 'target_verify' AND c.relkind = 'r' AND a.attnum > 0 AND NOT a.attisdropped AND col_description(c.oid, a.attnum) IS NULL`,
    "log, event or posting tables with updated_at or deleted_at": `SELECT count(*)::int AS n FROM information_schema.columns WHERE table_schema = 'target_verify' AND table_name ~ '(_log|_events|_postings)$' AND column_name IN ('updated_at', 'deleted_at')`,
    "foreign keys with an action other than NO ACTION": `SELECT count(*)::int AS n FROM pg_constraint c WHERE c.contype = 'f' AND c.connamespace = 'target_verify'::regnamespace AND (c.confdeltype <> 'a' OR c.confupdtype <> 'a')`,
    "stateful tables (status column) without a registered log": `SELECT count(*)::int AS n FROM conformance_missing_status_log`,
  };
  for (const [name, sql] of Object.entries(structural)) check(name, (await one(sql))[0].n);
  const [{ n: cols }] = await one(`SELECT count(*)::int AS n FROM information_schema.columns WHERE table_schema = 'target_verify'`);
  console.log(`columns=${cols}`);
} finally {
  await client.query("ROLLBACK");
  await client.end();
}
let failed = 0;
for (const r of results) {
  if (r.n) failed++;
  console.log(`${r.n ? "FAIL" : "ok  "} ${r.name}\t${r.n}${r.n && r.detail ? "\t" + r.detail.slice(0, 300) : ""}`);
}
console.log(failed ? `FAIL: ${failed} of ${results.length} checks` : `ok: ${results.length} checks, all zero`);
process.exit(failed ? 1 : 0);
