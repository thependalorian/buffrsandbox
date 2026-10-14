// Runs the target conformance views against the CURRENT dev schema (public) inside a rolled-back
// transaction. Views that need tables the current schema lacks are reported as n/a.
// Usage: node scripts/measure-target-views-on-current.mjs
import fs from "node:fs";
import path from "node:path";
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

const ddl = fs.readFileSync(path.join(root, "db/target/schema.sql"), "utf8");
const section = ddl.slice(ddl.indexOf("-- C. Conformance views"), ddl.indexOf("-- D. Accepted exceptions"));
const stmts = section.split(/;\s*\n/).map((x) => x.replace(/^(\s*--.*\n)+/gm, "").trim()).filter((x) => x.startsWith("CREATE VIEW"));
const client = new pg.Client({ connectionString: databaseUrl() });
await client.connect();
await client.query("BEGIN");
const out = [];
for (const stmt of stmts) {
  const name = stmt.match(/CREATE VIEW (conformance_\w+)/)[1];
  const probe = `tmeasure_${name.slice(12)}`;
  await client.query("SAVEPOINT s");
  try {
    await client.query(stmt.replace(name, probe));
    const { rows } = await client.query(`SELECT count(*)::int AS n FROM ${probe}`);
    out.push([name, rows[0].n]);
  } catch (e) {
    await client.query("ROLLBACK TO SAVEPOINT s");
    out.push([name, "n/a"]);
  }
}
await client.query("ROLLBACK");
await client.end();
for (const [n, c] of out.sort()) console.log(`${n}\t${c}`);
