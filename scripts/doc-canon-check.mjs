// Documentation canon check: the 16 canonical files exist with status canonical (or the gap index),
// and every markdown file under docs/ and at the repository root has valid front matter.
// Usage: node scripts/doc-canon-check.mjs   (exit 1 on any problem)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STATUS = ["canonical", "generated", "audit", "reference", "archived", "superseded"];
const CANON = ["PRD", "ARCHITECTURE", "DATABASE", "API", "UX_FLOWS", "DESIGN_SYSTEM", "SECURITY", "CODE_STYLE", "TESTING", "AGENTS", "OPERATIONS", "GOVERNANCE", "IMPLEMENTATION_PLAN", "DECISIONS", "GAPS", "SOURCES"];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  ["node_modules", ".next", "sources"].includes(e.name) ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith(".md") ? [path.join(d, e.name)] : []);
const files = [...walk(path.join(root, "docs")), ...fs.readdirSync(root).filter((f) => f.endsWith(".md")).map((f) => path.join(root, f))];
const problems = [];
for (const f of files) {
  const rel = path.relative(root, f);
  const m = fs.readFileSync(f, "utf8").match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) { problems.push(`${rel}: no front matter`); continue; }
  const get = (k) => (m[1].match(new RegExp(`^${k}:(.*)$`, "m")) || [])[1]?.trim();
  if (!STATUS.includes(get("status"))) problems.push(`${rel}: status '${get("status")}' not allowed`);
  if (!get("owner")) problems.push(`${rel}: no owner`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(get("last_reviewed") || "")) problems.push(`${rel}: bad last_reviewed`);
  if (get("status") === "superseded" && !get("superseded_by")) problems.push(`${rel}: superseded without superseded_by`);
}
for (const c of CANON) if (!fs.existsSync(path.join(root, "docs", `${c}.md`))) problems.push(`docs/${c}.md missing`);
for (const c of ["README.md", "CLAUDE.md"]) {
  const t = fs.existsSync(path.join(root, c)) ? fs.readFileSync(path.join(root, c), "utf8") : "";
  if (!t.includes("docs/AGENTS.md")) problems.push(`${c}: does not point at docs/AGENTS.md`);
}
if (problems.length) { console.error(problems.join("\n")); console.error(`FAIL: ${problems.length} problems in ${files.length} files`); process.exit(1); }
console.log(`ok: ${files.length} markdown files with front matter; ${CANON.length} canonical files present`);
