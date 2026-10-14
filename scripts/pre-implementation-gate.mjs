// Gate before implementation work that depends on the target database (migrations M1 and M2).
//   npm run pre:implementation                       checks that run always; owner sign-off is reported as a warning
//   REQUIRE_DB_SIGNOFF=true npm run pre:implementation   also fails while the sign-off pack is unsigned
//                                                    or a schema-related gap is BLOCKED_OWNER
// Exit 1 on any failure. Each check prints its result and the command it ran.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const strict = process.env.REQUIRE_DB_SIGNOFF === "true";
const results = [];
const record = (name, ok, detail = "", hard = true) => results.push({ name, ok, detail, hard });

for (const [name, args] of [
  ["target schema verifies", ["run", "db:target:verify"]],
  ["table map is complete", ["run", "db:table-map:check"]],
  ["documentation canon is valid", ["run", "docs:check"]],
  ["RegLens lifecycle tests pass", ["test", "--workspace", "apps/buffr-reglens-service"]],
]) {
  const r = spawnSync("npm", args, { cwd: root, encoding: "utf8" });
  record(`${name} (npm ${args.join(" ")})`, r.status === 0, r.status === 0 ? "" : (r.stdout + r.stderr).split("\n").filter(Boolean).slice(-6).join(" | "));
}

const pack = path.join(root, "docs/signoff/database-owner-pack.md");
if (!fs.existsSync(pack)) record("sign-off pack exists", false, "docs/signoff/database-owner-pack.md missing");
else {
  const t = fs.readFileSync(pack, "utf8");
  const unsigned = /Signed:\s*_{3,}/.test(t) || /\|\s*\d+\s*\|[^|]*\|\s*\|\s*$/m.test(t);
  record("Database owner has signed the pack", !unsigned, unsigned ? "signature line or question answers are blank" : "", strict);
}

const reg = fs.readFileSync(path.join(root, "docs/gaps/gap-register.md"), "utf8").split("\n").filter((l) => /^\| G-\d+ /.test(l));
const status = (id) => (reg.find((l) => l.startsWith(`| ${id} `)) || "").match(/\| (OPEN|IN_PROGRESS|BLOCKED_OWNER|BLOCKED_EXTERNAL|CLOSED_VERIFIED) \|/)?.[1];
record("G-024 (target database sign-off) is CLOSED_VERIFIED", status("G-024") === "CLOSED_VERIFIED", `G-024 is ${status("G-024")}`, strict);
const blocked = reg.filter((l) => /\| BLOCKED_OWNER \|/.test(l) && /schema|database/i.test(l)).map((l) => l.split("|")[1].trim());
record("no schema-related gap is BLOCKED_OWNER", blocked.length === 0, blocked.join(", "), strict);

let failed = 0;
for (const r of results) {
  const bad = !r.ok && r.hard;
  if (bad) failed++;
  console.log(`${r.ok ? "ok  " : bad ? "FAIL" : "warn"} ${r.name}${r.detail ? "  -- " + r.detail : ""}`);
}
console.log(failed ? `FAIL: ${failed} of ${results.length} checks` : `ok: ${results.filter((r) => r.ok).length} passed, ${results.filter((r) => !r.ok).length} warnings (${strict ? "strict" : "REQUIRE_DB_SIGNOFF not set"})`);
process.exit(failed ? 1 : 0);
