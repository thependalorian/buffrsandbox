// Gate before implementation work that depends on the target database.
//   npm run pre:implementation:migration   additive migrations (M1, M2): needs the delegated sign-off (DEC-17)
//   npm run pre:implementation:release     release or cut-over: also needs a named Database owner, reviewed
//                                          canon (G-032), the layout decision (G-025) and no BLOCKED_OWNER gap
//   npm run pre:implementation             same as the migration scope
// Without REQUIRE_DB_SIGNOFF=true the sign-off and gap checks are warnings; with it they fail.
// The technical checks (target verify, table map, docs, RegLens tests) always fail the gate.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const strict = process.env.REQUIRE_DB_SIGNOFF === "true";
const scope = (process.argv.find((a) => a.startsWith("--scope=")) || "--scope=migration").slice(8);
if (!["migration", "release"].includes(scope)) { console.error(`unknown scope '${scope}' (migration or release)`); process.exit(1); }
const results = [];
const record = (name, ok, detail = "", hard = true) => results.push({ name, ok, detail, hard });
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

for (const [name, args] of [
  ["target schema verifies (npm run db:target:verify)", ["run", "db:target:verify"]],
  ["table map is complete (npm run db:table-map:check)", ["run", "db:table-map:check"]],
  ["documentation canon is valid (npm run docs:check)", ["run", "docs:check"]],
  ["RegLens lifecycle tests pass (npm test --workspace apps/reglens-service)", ["test", "--workspace", "apps/reglens-service"]],
]) {
  const r = spawnSync("npm", args, { cwd: root, encoding: "utf8" });
  record(name, r.status === 0, r.status === 0 ? "" : (r.stdout + r.stderr).split("\n").filter(Boolean).slice(-6).join(" | "));
}

const decisions = read("docs/PRD.md");
const dec17 = decisions.split("\n").find((l) => l.startsWith("| DEC-17 |")) || "";
record("DEC-17 (Database owner delegation) is recorded and Decided", /Decided/.test(dec17), dec17 ? "" : "DEC-17 missing", strict);

const pack = read("docs/DATABASE.md");
const rows = [...pack.matchAll(/^\| (\d+) \|[^\n]*\| (APPROVED_WITH_CONDITION|APPROVED|REJECTED|DEFERRED)[^|]*\|$/gm)];
const answered = new Set(rows.map((m) => Number(m[1])));
const missing = Array.from({ length: 15 }, (_, i) => i + 1).filter((n) => !answered.has(n));
record("all 15 sign-off questions are answered", missing.length === 0, missing.length ? `unanswered: ${missing.join(", ")}` : "", strict);
const bad = rows.filter((m) => ["REJECTED", "DEFERRED"].includes(m[2])).map((m) => m[1]);
record("no sign-off question is REJECTED or DEFERRED", bad.length === 0, bad.join(", "), strict);

const gapsDoc = read("docs/GAPS.md");
const regSection = gapsDoc.split("\n## Audit archive")[0] || gapsDoc;
const reg = regSection.split("\n").filter((l) => /^\| G-\d+ /.test(l));
const status = (id) => (reg.find((l) => l.startsWith(`| ${id} `)) || "").match(/\| (OPEN|IN_PROGRESS|BLOCKED_OWNER|BLOCKED_EXTERNAL|CLOSED_VERIFIED) \|/)?.[1];
const blocking = reg.filter((l) => /\| BLOCKED_OWNER \|/.test(l) && /Blocks: migration/.test(l)).map((l) => l.split("|")[1].trim());
record("no BLOCKED_OWNER gap blocks migration", blocking.length === 0, blocking.join(", "), strict);

if (scope === "release") {
  for (const id of ["G-001", "G-024", "G-025", "G-032"]) record(`${id} is closed (a closed gap has no row)`, status(id) === undefined || status(id) === "CLOSED_VERIFIED", `${id} is ${status(id)}`, strict);
  const owner = reg.filter((l) => /\| BLOCKED_OWNER \|/.test(l)).map((l) => l.split("|")[1].trim());
  record("no gap is BLOCKED_OWNER", owner.length === 0, owner.join(", "), strict);
  record("DEC-16 (published finding visibility) is Decided", /DEC-16[^\n]*\| Decided/.test(decisions), "DEC-16 is not Decided", strict);
}

let failed = 0;
for (const r of results) {
  const bad = !r.ok && r.hard;
  if (bad) failed++;
  console.log(`${r.ok ? "ok  " : bad ? "FAIL" : "warn"} ${r.name}${r.detail ? "  -- " + r.detail : ""}`);
}
console.log(failed ? `FAIL (${scope}): ${failed} of ${results.length} checks` : `ok (${scope}): ${results.filter((r) => r.ok).length} passed, ${results.filter((r) => !r.ok).length} warnings (${strict ? "strict" : "REQUIRE_DB_SIGNOFF not set"})`);
process.exit(failed ? 1 : 0);
