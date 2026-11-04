import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { loadRepoEnvFile } from "./env-file.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(__dirname, "../../../db/migrations");

// A command line tool: its output is its purpose, so it writes to the standard streams directly.
const out = (line: string) => process.stdout.write(`${line}\n`);
const checkOnly = process.argv.includes("--check");

async function main() {
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  if (checkOnly) {
    out(`Found ${files.length} migrations:`);
    for (const f of files) out(`  ${f}`);
    process.exit(0);
  }

  loadRepoEnvFile();
  const databaseUrl =
    process.env.DATABASE_URL ??
    "postgres://buffr:buffr@localhost:5432/buffrsandbox";

  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();

  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  for (const file of files) {
    const applied = await client.query(
      `SELECT 1 FROM schema_migrations WHERE id = $1`,
      [file],
    );
    if (applied.rowCount && applied.rowCount > 0) {
      out(`skip ${file}`);
      continue;
    }
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    out(`apply ${file}`);
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query(`INSERT INTO schema_migrations (id) VALUES ($1)`, [
        file,
      ]);
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    }
  }

  await client.end();
  out("migrations complete");
}

main().catch((err) => {
  process.stderr.write(`${err instanceof Error ? err.stack ?? err.message : String(err)}\n`);
  process.exit(1);
});
