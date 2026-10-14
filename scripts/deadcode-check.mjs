#!/usr/bin/env node
/**
 * Dead-code gate (gap G-010). Runs knip and compares every finding with the committed baseline
 * docs/quality/deadcode-baseline.json.
 *
 *   node scripts/deadcode-check.mjs            exit 1 on any finding that is not in the baseline
 *   node scripts/deadcode-check.mjs --update   rewrite the baseline to today's findings (use only
 *                                              after removing code, so the baseline only shrinks)
 *
 * Findings are keyed "<file>|<category>|<name>". A baseline entry that no longer appears is
 * reported as stale: remove it with --update so progress is locked in.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASELINE = join(ROOT, "docs/quality/deadcode-baseline.json");
const CATEGORIES = ["files", "dependencies", "devDependencies", "unlisted", "unresolved", "exports", "types", "duplicates"];

function run() {
  let out = "";
  try {
    out = execFileSync("npx", ["knip", "--reporter", "json"], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  } catch (e) {
    out = e.stdout ?? ""; // knip exits 1 when it finds anything; the report is still on stdout
  }
  return JSON.parse(out).issues ?? [];
}

const keys = new Set();
for (const issue of run()) {
  for (const cat of CATEGORIES) {
    const items = issue[cat] ?? [];
    if (cat === "files") { if (items.length || cat === "files" && issue.files?.length) keys.add(`${issue.file}|files|${issue.file}`); continue; }
    for (const it of items) keys.add(`${issue.file}|${cat}|${it.name ?? it}`);
  }
}
const found = [...keys].sort();

if (process.argv.includes("--update")) {
  writeFileSync(BASELINE, JSON.stringify({ findings: found }, null, 2) + "\n");
  process.stdout.write(`deadcode: baseline written with ${found.length} findings\n`);
  process.exit(0);
}

const base = new Set(existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, "utf8")).findings : []);
const fresh = found.filter((k) => !base.has(k));
const stale = [...base].filter((k) => !keys.has(k));
process.stdout.write(`deadcode: ${found.length} findings (baseline ${base.size}), ${fresh.length} new, ${stale.length} stale\n`);
for (const k of fresh) process.stderr.write(`NEW  ${k}\n`);
for (const k of stale) process.stderr.write(`STALE ${k} (removed: run with --update)\n`);
process.exit(fresh.length || stale.length ? 1 : 0);
