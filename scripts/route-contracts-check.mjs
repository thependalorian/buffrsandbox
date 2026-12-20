#!/usr/bin/env node
/**
 * Guard for the per-route contracts (plan row 14). Every route in db/api/route-inventory.json has an entry in db/api/contracts/<service>.json
 * (a key `METHOD /path`, optionally followed by ` #label` for an extra call to the same route). An entry is exactly one of: `status` (written),
 * `exempt` (a reason code listed in db/api/contracts/exempt-reasons.json) or `todo` (not written yet). No entry may name a route that no
 * longer exists, and the number of `todo` entries must equal db/api/contracts/baseline.json `todo`: it can only fall, and the baseline is
 * lowered in the same change that writes the entries. `node scripts/route-contracts-check.mjs`; `--summary` prints the counts.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Returns a list of problems (empty when the contracts are in order) and the counts. `root` is the repository root. */
export function checkContracts(root = HERE) {
  const dir = join(root, "db/api/contracts");
  const routes = JSON.parse(readFileSync(join(root, "db/api/route-inventory.json"), "utf8")).routes;
  const reasons = new Set(JSON.parse(readFileSync(join(dir, "exempt-reasons.json"), "utf8")).reasons.map((r) => r.code));
  const baseline = JSON.parse(readFileSync(join(dir, "baseline.json"), "utf8")).todo;
  const problems = [];
  const counts = { routes: routes.length, written: 0, exempt: 0, todo: 0 };
  const byService = new Map();
  for (const r of routes) byService.set(r.service, [...(byService.get(r.service) ?? []), `${r.method} ${r.path}`]);
  for (const [service, keys] of byService) {
    const file = join(dir, `${service}.json`);
    if (!existsSync(file)) { problems.push(`${service}: no contract file`); continue; }
    const doc = JSON.parse(readFileSync(file, "utf8"));
    const entries = Object.entries(doc.routes ?? {});
    const base = (k) => k.split(" ").slice(0, 2).join(" ");
    const have = new Set(entries.map(([k]) => base(k)));
    for (const k of keys) if (!have.has(k)) problems.push(`${service}: no entry for ${k}`);
    const real = new Set(keys);
    for (const [k, e] of entries) {
      if (!real.has(base(k))) { problems.push(`${service}: entry for a route that does not exist: ${k}`); continue; }
      const kinds = ["status", "exempt", "todo"].filter((f) => e[f] !== undefined);
      if (kinds.length !== 1) { problems.push(`${service}: ${k} must have exactly one of status, exempt, todo (has ${kinds.join(", ") || "none"})`); continue; }
      if (e.exempt !== undefined) {
        counts.exempt++;
        if (!reasons.has(e.exempt)) problems.push(`${service}: ${k} exempt reason "${e.exempt}" is not in exempt-reasons.json`);
      } else if (e.todo !== undefined) counts.todo++;
      else counts.written++;
    }
  }
  for (const f of readdirSync(dir)) {
    const s = f.replace(/\.json$/, "");
    if (f.endsWith(".json") && !["baseline", "exempt-reasons"].includes(s) && !byService.has(s)) problems.push(`${f}: contract file for a service with no routes`);
  }
  if (counts.todo > baseline) problems.push(`todo entries rose: ${counts.todo} against a baseline of ${baseline}`);
  if (counts.todo < baseline) problems.push(`todo entries fell to ${counts.todo}: lower baseline.json todo from ${baseline} to ${counts.todo} in the same change`);
  return { problems, counts };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { problems, counts } = checkContracts();
  const line = `route-contracts: ${counts.routes} routes, ${counts.written} entries written, ${counts.exempt} exempt, ${counts.todo} todo`;
  if (problems.length) {
    process.stderr.write(`${line}\n${problems.map((p) => `  ${p}`).join("\n")}\n`);
    process.exit(1);
  }
  process.stdout.write(`${line}\n`);
}
