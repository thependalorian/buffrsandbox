// Finds SQL statements in service source that read or change a tenant table by primary key alone
// (WHERE id = $n ...) with no org_id condition in the same statement. Such a statement lets any
// signed-in caller reach another organisation's row by guessing its id.
//   node scripts/tenant-lookup-scan.mjs            list findings, exit 1 if any are not in the allow-list
//   node scripts/tenant-lookup-scan.mjs --count    print the count only
// Allow-list: docs/SECURITY.md §10 (```json tenant-lookup-allowlist ... ```)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const inv = JSON.parse(fs.readFileSync(path.join(root, "db/audits/schema-inventory.json"), "utf8")).inventory;
const tenant = new Set(inv.filter((t) => t.columns.some((c) => c.name === "org_id")).map((t) => t.table));
const secMd = fs.readFileSync(path.join(root, "docs/SECURITY.md"), "utf8");
const allowMatch = secMd.match(/```json tenant-lookup-allowlist\n([\s\S]*?)\n```/);
if (!allowMatch) throw new Error("docs/SECURITY.md missing ```json tenant-lookup-allowlist fence (§10)");
const allow = JSON.parse(allowMatch[1]);
const files = fs.readdirSync(path.join(root, "apps")).flatMap((a) => {
  const d = path.join(root, "apps", a, "src");
  return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts")).map((f) => path.join("apps", a, "src", f)) : [];
});
const found = [];
for (const f of files) {
  const src = fs.readFileSync(path.join(root, f), "utf8");
  for (const m of src.matchAll(/`((?:SELECT|UPDATE|DELETE)[^`]*?)`/gs)) {
    const sql = m[1].replace(/\s+/g, " ").trim();
    const t = (sql.match(/(?:FROM|UPDATE)\s+([a-z_0-9]+)/i) || [])[1];
    if (!t || !tenant.has(t)) continue;
    if (!/WHERE[^;]*\bid\s*=\s*\$\d/i.test(sql)) continue;
    const where = sql.slice(sql.search(/WHERE/i));
    if (/\borg_id\b/i.test(where)) continue;
    const key = `${f}|${t}|${sql.slice(0, 60)}`;
    if (allow[key]) continue;
    found.push({ key, f, t, sql: sql.slice(0, 110) });
  }
}
const emit = process.argv.find((a) => a.startsWith("--emit-allow="));
if (emit) { const [file, ...why] = emit.slice(13).split("::"); console.log(JSON.stringify(Object.fromEntries(found.filter((x) => x.f === file).map((x) => [x.key, why.join("::")])), null, 2)); process.exit(0); }
if (process.argv.includes("--count")) { console.log(found.length); process.exit(0); }
for (const x of found) console.log(`${x.f} [${x.t}] ${x.sql}`);
console.log(found.length ? `FAIL: ${found.length} statements reach a tenant table by id alone` : "ok: every tenant-table lookup by id also names org_id (or is allow-listed with a reason)");
process.exit(found.length ? 1 : 0);
