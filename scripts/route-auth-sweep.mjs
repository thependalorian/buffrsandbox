#!/usr/bin/env node
/**
 * Route auth sweep (gap G-015). For every service whose inventory rows say "tenant middleware",
 * starts the service with default settings (header trust off) and sends every non-health route
 * two requests: no credentials, and a forged x-org-id plus x-member-role. Both must return 401.
 * Rejection happens in the middleware before any database query.
 *
 *   node scripts/route-auth-sweep.mjs [service ...]   all services, or the named ones
 *
 * Services whose port is already in use are reported as skipped, not as passed.
 * Routes marked "public (documented)" in docs/api/public-routes.json are skipped: they are open by
 * design. A service whose port cannot be read from source (the gateway) is covered by
 * scripts/service-auth-smoke.sh and listed as not swept. Exit code 1 if any request is not refused.
 */
import { spawn, execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const inventory = JSON.parse(readFileSync(join(ROOT, "docs/api/route-inventory.json"), "utf8")).routes;
const FORGED = { "x-org-id": "ffffffff-ffff-4fff-8fff-ffffffffffff", "x-member-role": "PLATFORM_ADMIN" };
const BATCH = 6;

function portOf(service) {
  const src = readFileSync(join(ROOT, "apps", service, "src/main.ts"), "utf8");
  const listen = /\.listen\(\s*(\d+)/.exec(src)?.[1];
  const fallback = /process\.env\.PORT\)?\s*(?:\|\||\?\?)\s*(\d+)/.exec(src)?.[1];
  const constant = /^const PORT\s*=\s*(\d+)/m.exec(src)?.[1];
  return Number(listen ?? fallback ?? constant);
}

function inUse(port) {
  try { execFileSync("lsof", ["-ti", `tcp:${port}`, "-sTCP:LISTEN"], { stdio: "pipe" }); return true; } catch { return false; }
}

const wanted = process.argv.slice(2);
const byService = new Map();
for (const r of inventory) {
  if (!byService.has(r.service)) byService.set(r.service, []);
  byService.get(r.service).push(r);
}
const swept = [], notSwept = [], skipped = [];
for (const [service, rs] of byService) {
  if (wanted.length && !wanted.includes(service)) continue;
  if (rs.some((r) => r.auth === "none")) { notSwept.push(service); continue; }
  const port = portOf(service);
  if (!port) { notSwept.push(`${service} (port not found)`); continue; }
  if (inUse(port)) { skipped.push(`${service}:${port}`); continue; }
  swept.push({ service, port, routes: rs.filter((r) => r.path !== "/health" && r.auth !== "public (documented)") });
}

const dummy = (p) => p.replace(/:[A-Za-z_]+/g, "00000000-0000-4000-8000-000000000000");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let total = 0, failed = 0;

async function sweep({ service, port, routes }) {
  const child = spawn("npx", ["tsx", "src/main.ts"], {
    cwd: join(ROOT, "apps", service),
    env: { ...process.env, SANDBOX_ALLOW_HEADER_TRUST: "", PORT: String(port) },
    stdio: "ignore",
  });
  try {
    let up = false;
    for (let i = 0; i < 60 && !up; i++) {
      up = await fetch(`http://127.0.0.1:${port}/health`).then(() => true, () => false);
      if (!up) await sleep(1000);
    }
    if (!up) { failed++; process.stdout.write(`FAIL ${service} did not start on ${port}\n`); return; }
    for (const r of routes) {
      for (const [label, headers] of [["no credentials", {}], ["forged org+role", FORGED]]) {
        total++;
        const res = await fetch(`http://127.0.0.1:${port}${dummy(r.path)}`, {
          method: r.method,
          headers: { "content-type": "application/json", ...headers },
          body: r.method === "GET" ? undefined : "{}",
        }).catch(() => null);
        if (!res || res.status !== 401) {
          failed++;
          process.stdout.write(`FAIL ${service} ${r.method} ${r.path} (${label}) -> ${res ? res.status : "no response"}\n`);
        }
      }
    }
  } finally {
    child.kill();
    try { execFileSync("lsof", ["-ti", `tcp:${port}`, "-sTCP:LISTEN"], { stdio: "pipe" }).toString().split("\n").filter(Boolean).forEach((pid) => process.kill(Number(pid))); } catch { /* port already free */ }
  }
}

for (let i = 0; i < swept.length; i += BATCH) await Promise.all(swept.slice(i, i + BATCH).map(sweep));

process.stdout.write(`route-auth-sweep: ${swept.length} services swept, ${total - failed}/${total} requests refused as required\n`);
if (skipped.length) process.stdout.write(`skipped (port in use): ${skipped.join(", ")}\n`);
if (notSwept.length) process.stdout.write(`not swept: ${notSwept.join(", ")}\n`);
process.exit(failed ? 1 : 0);
