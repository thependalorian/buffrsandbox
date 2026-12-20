#!/usr/bin/env node
/**
 * Adds a contract entry for every route in db/api/route-inventory.json that has none, and never changes an entry that exists.
 * A plain GET (no path parameter) starts as `{ "status": 200 }`; every other route starts as `{ "todo": true }` until a person writes
 * its request and expected status. Files: db/api/contracts/<service>.json. Run `node scripts/route-contracts-init.mjs`.
 * Entries for routes that no longer exist are reported, not deleted.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "db/api/contracts");
mkdirSync(DIR, { recursive: true });
const routes = JSON.parse(readFileSync(join(ROOT, "db/api/route-inventory.json"), "utf8")).routes;

const byService = new Map();
for (const r of routes) byService.set(r.service, [...(byService.get(r.service) ?? []), r]);

let added = 0;
const stale = [];
for (const [service, rs] of byService) {
  const file = join(DIR, `${service}.json`);
  const doc = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { service, routes: {} };
  for (const r of rs) {
    const key = `${r.method} ${r.path}`;
    if (doc.routes[key]) continue;
    const kind = r.auth.split(" ")[0];
    const plainGet = r.method === "GET" && !r.path.includes(":");
    const as = kind === "service" ? "service" : kind === "open" || kind === "public" ? "none" : undefined;
    doc.routes[key] = plainGet ? { ...(as ? { as } : {}), status: 200 } : { ...(as ? { as } : {}), todo: true };
    added++;
  }
  const keys = new Set(rs.map((r) => `${r.method} ${r.path}`));
  for (const k of Object.keys(doc.routes)) if (!keys.has(k)) stale.push(`${service} ${k}`);
  writeFileSync(file, JSON.stringify(doc, null, 2) + "\n");
}
process.stdout.write(`route-contracts-init: ${added} entries added across ${byService.size} services${stale.length ? `; stale: ${stale.join(", ")}` : ""}\n`);
