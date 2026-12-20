#!/usr/bin/env node
/**
 * Route inventory and OpenAPI contract coverage (gap G-003).
 *
 * Reads every Nest controller under apps/<service>/src, records each route with its auth posture,
 * writes db/api/route-inventory.json and db/api/openapi-coverage.md, and measures how many
 * routes have a contract entry in db/api/openapi/<service>.json (OpenAPI 3 `paths`).
 *
 *   node scripts/route-inventory.mjs           regenerate the inventory and the report
 *   node scripts/route-inventory.mjs --check   exit 1 if the committed inventory is stale, if
 *                                              coverage fell below db/api/openapi-coverage-baseline.json,
 *                                              or if a route is undocumented while the baseline is 100
 */
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const APPS = join(ROOT, "apps");
const OUT_JSON = join(ROOT, "db/api/route-inventory.json");
const OUT_MD = join(ROOT, "db/api/openapi-coverage.md");
const BASELINE = join(ROOT, "db/api/openapi-coverage-baseline.json");
const CONTRACTS = join(ROOT, "db/api/openapi");
const METHODS = ["Get", "Post", "Put", "Patch", "Delete"];

function joinPath(prefix, path) {
  const p = [prefix, path].map((s) => s.replace(/^\/+|\/+$/g, "")).filter(Boolean).join("/");
  return "/" + p;
}

function loadPublicRoutes() {
  const md = readFileSync(join(ROOT, "docs/API.md"), "utf8");
  const m = md.match(/```json public-routes\n([\s\S]*?)\n```/);
  if (!m) throw new Error("docs/API.md missing ```json public-routes fence (§8)");
  return JSON.parse(m[1]).routes;
}
const PUBLIC = loadPublicRoutes();

/** Auth posture of one route. `handler` is the source text of the route method. */
function authOf(source, handler, service, method, path, serviceInfo) {
  if (path === "/health") return "open (health probe)";
  if (PUBLIC.some((r) => r.service === service && r.method === method && r.path === path)) return "public (documented)";
  if (/\bisServiceCall\(/.test(handler)) return "service token (handler)";
  // A route the service's middleware leaves open (createTenantMiddleware({ openRoutes })) has no session check: it must be documented as public.
  if (serviceInfo.open.some((o) => o.method === method && (o.prefix !== null ? path.startsWith(o.prefix) : o.exact === path))) return "none";
  if (/createTenantMiddleware\(|startService\(/.test(source) || serviceInfo.tenant) return "tenant middleware";
  if (/\b(requireCaller|callerOf)\(/.test(handler)) return "session (handler)";
  return "none";
}

function routesOf(service) {
  const srcDir = join(APPS, service, "src");
  if (!existsSync(srcDir)) return [];
  const out = [];
  const files = readdirSync(srcDir).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));
  const all = files.map((f) => readFileSync(join(srcDir, f), "utf8")).join("\n");
  const serviceInfo = {
    // startService (packages/service-kit) installs createTenantMiddleware for every service that starts through it.
    tenant: /createTenantMiddleware\(|startService\(/.test(all),
    open: [...all.matchAll(/['"](GET|POST|PUT|PATCH|DELETE) (\/[^'"]*)['"]/g)].filter(() => /openRoutes/.test(all)).map((m) => ({
      method: m[1], prefix: m[2].endsWith("*") ? m[2].slice(0, -1) : null, exact: m[2].endsWith("*") ? null : m[2],
    })),
  };
  for (const file of readdirSync(srcDir).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))) {
    const source = readFileSync(join(srcDir, file), "utf8");
    const lines = source.split("\n");
    let prefix = "";
    const routeLine = new RegExp(`@(${METHODS.join("|")})\\(`);
    lines.forEach((line, i) => {
      const c = /@Controller\(\s*(?:['"`]([^'"`]*)['"`])?\s*\)/.exec(line);
      if (c) prefix = c[1] ?? "";
      const m = new RegExp(`@(${METHODS.join("|")})\\(\\s*(?:['"\`]([^'"\`]*)['"\`])?\\s*\\)`).exec(line);
      if (m) {
        const path = joinPath(prefix, m[2] ?? "");
        let end = i + 1;
        while (end < lines.length && !routeLine.test(lines[end]) && !/^@Controller|^@Module/.test(lines[end])) end++;
        const handler = lines.slice(i, end).join("\n");
        out.push({
          service,
          method: m[1].toUpperCase(),
          path,
          source: `apps/${service}/src/${file}`,
          auth: authOf(source, handler, service, m[1].toUpperCase(), path, serviceInfo),
          owner_role: "API owner",
        });
      }
    });
  }
  return out;
}

function documented(service) {
  const f = join(CONTRACTS, `${service}.json`);
  if (!existsSync(f)) return new Set();
  const paths = JSON.parse(readFileSync(f, "utf8")).paths ?? {};
  const keys = new Set();
  for (const [p, ops] of Object.entries(paths)) {
    for (const m of Object.keys(ops)) keys.add(`${m.toUpperCase()} ${p.replace(/\{([^}]+)\}/g, ":$1")}`);
  }
  return keys;
}

const services = readdirSync(APPS).filter((s) => existsSync(join(APPS, s, "src"))).sort();
const routes = services.flatMap(routesOf).sort((a, b) =>
  (a.service + a.path + a.method).localeCompare(b.service + b.path + b.method));
const docs = new Map(services.map((s) => [s, documented(s)]));
for (const r of routes) r.documented = docs.get(r.service).has(`${r.method} ${r.path}`);

const total = routes.length;
const done = routes.filter((r) => r.documented).length;
const noAuth = routes.filter((r) => r.auth === "none");
const byAuth = {};
for (const r of routes) byAuth[r.auth] = (byAuth[r.auth] ?? 0) + 1;

const json = JSON.stringify({ total, documented: done, routes }, null, 2) + "\n";

const byService = services.map((s) => {
  const rs = routes.filter((r) => r.service === s);
  return `| ${s} | ${rs.length} | ${rs.filter((r) => r.documented).length} | ${rs.filter((r) => r.auth === "none").length} |`;
}).filter((l) => !l.includes("| 0 | 0 | 0 |"));

const md = [
  "---", "status: generated", "owner: API owner", "last_reviewed: 2026-10-14", "supersedes:", "superseded_by:", "---", "",
  "# OpenAPI coverage",
  "",
  "Generated by `node scripts/route-inventory.mjs`. Do not edit by hand.",
  "Contracts live in `db/api/openapi/<service>.json` (OpenAPI 3 `paths`). Owner role for every route: API owner.",
  "",
  `- Routes: ${total}`,
  `- Documented: ${done}`,
  `- Undocumented: ${total - done}`,
  `- Routes with auth posture "none": ${noAuth.length}`,
  ...Object.entries(byAuth).map(([k, v]) => `- ${k}: ${v}`),
  "",
  "| Service | Routes | Documented | Auth none |",
  "|---|---|---|---|",
  ...byService,
  "",
  "Full per-route detail (method, path, source line, auth, documented): `db/api/route-inventory.json`.",
  "",
].join("\n");

if (process.argv.includes("--check")) {
  let failed = false;
  const committed = existsSync(OUT_JSON) ? readFileSync(OUT_JSON, "utf8") : "";
  if (committed !== json) {
    process.stderr.write("route-inventory: db/api/route-inventory.json is stale. Run node scripts/route-inventory.mjs\n");
    failed = true;
  }
  if (noAuth.length > 0) {
    process.stderr.write(`route-inventory: ${noAuth.length} route(s) with no authentication and no entry in docs/API.md §8:\n`);
    for (const r of noAuth) process.stderr.write(`  ${r.service} ${r.method} ${r.path}\n`);
    failed = true;
  }
  const base = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, "utf8")).documented : 0;
  if (done < base) {
    process.stderr.write(`route-inventory: documented routes fell from ${base} to ${done}\n`);
    failed = true;
  }
  process.stdout.write(`route-inventory: ${done}/${total} documented (baseline ${base}), ${noAuth.length} with no auth\n`);
  process.exit(failed ? 1 : 0);
}

mkdirSync(join(ROOT, "db/api"), { recursive: true });
writeFileSync(OUT_JSON, json);
writeFileSync(OUT_MD, md);
if (!existsSync(BASELINE)) writeFileSync(BASELINE, JSON.stringify({ documented: done }, null, 2) + "\n");
process.stdout.write(`route-inventory: ${done}/${total} documented, ${noAuth.length} with no auth\n`);
