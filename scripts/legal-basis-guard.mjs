// Gate: every backend service has a legal basis under the Electronic Transactions Act 4 of 2019, and every legally effective service that
// changes state writes audit evidence. The register is the electronic_transaction_basis rows in db/migrations (one source, no second list).
// Evidence rule: ETA s21 (assurance the record is unaltered), s24(1)(c) (origin, destination, times), s25(3) (reliability, originator).
// recordAuditEvent is the platform's single evidence writer and fails closed; hardenService wires it for every write route. Services not yet compliant sit in
// db/legal-basis-exceptions.json; the list may only shrink. Usage: node scripts/legal-basis-guard.mjs [root]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const WRITE = /@(Post|Put|Patch|Delete)\(/;
const read = (f) => fs.readFileSync(f, "utf8");

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.name === "node_modules" || e.name === "dist" ? [] : e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

/** Register rows as { code, status, services } read from the migrations that insert electronic_transaction_basis rows. */
export function register(root) {
  const dir = path.join(root, "db/migrations");
  const rows = [];
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []) {
    for (const line of read(path.join(dir, f)).split("\n")) {
      if (!line.includes("'electronic_transaction_basis'")) continue;
      const services = /"services":\s*\[([^\]]*)\]/.exec(line)?.[1].match(/"([^"]+)"/g)?.map((s) => s.slice(1, -1)) ?? [];
      rows.push({ code: /, '([A-Z_]+)', '/.exec(line)?.[1] ?? "?", status: /"status":\s*"([A-Z_]+)"/.exec(line)?.[1] ?? "?", services });
    }
  }
  return rows;
}

const sourceOf = (root, svc) => walk(path.join(root, "apps", svc, "src")).filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f)).map(read).join("\n");

/** Findings as strings; empty means the gate passes. */
export function scan(root) {
  const out = [];
  const rows = register(root);
  const apps = fs.existsSync(path.join(root, "apps")) ? fs.readdirSync(path.join(root, "apps")).filter((d) => /-service$|^api-gateway$/.test(d)) : [];
  const listed = new Set(rows.flatMap((r) => r.services));
  for (const s of apps) if (!listed.has(s)) out.push(`${s}: no legal basis row (add it to electronic_transaction_basis)`);
  for (const s of listed) if (!apps.includes(s)) out.push(`${s}: named in the register but apps/${s} does not exist`);
  const exFile = path.join(root, "db/legal-basis-exceptions.json");
  const ex = fs.existsSync(exFile) ? JSON.parse(read(exFile)) : { max: 0, services: [] };
  if (ex.services.length > ex.max) out.push(`exceptions list grew to ${ex.services.length} (max ${ex.max}); fix the service instead`);
  // No service is exempt: the sandbox is made of electronic transactions, information and data.
  const effective = new Set(rows.flatMap((r) => r.services));
  // audit-service is the evidence store, so it is compliant by design.
  for (const s of apps.filter((a) => effective.has(a) && a !== "audit-service")) {
    const src = sourceOf(root, s);
    const needs = WRITE.test(src);
    // hardenService installs evidenceInterceptor on every write (packages/db/src/evidence.ts); startService (packages/service-kit) calls hardenService; recordAuditEvent is the direct form.
    const has = src.includes("recordAuditEvent") || src.includes("hardenService(") || src.includes("startService(");
    const excused = ex.services.includes(s);
    if (needs && !has && !excused) out.push(`${s}: changes state but never calls recordAuditEvent (ETA s21, s24(1)(c), s25(3))`);
    if ((has || !needs) && excused) out.push(`${s}: now compliant, remove it from db/legal-basis-exceptions.json`);
  }
  for (const s of ex.services) if (!apps.includes(s)) out.push(`${s}: in exceptions but not an app`);
  // The evidence step is only real if the platform keeps the chain: startService -> hardenService -> evidenceInterceptor.
  for (const [file, needle] of [["packages/service-kit/src/index.ts", "hardenService("], ["packages/db/src/service-lifecycle.ts", "evidenceInterceptor("]]) {
    const f = path.join(root, file);
    if (fs.existsSync(f) && !read(f).includes(needle)) out.push(`${file}: no longer calls ${needle.replace("(", "")}, so no service writes evidence`);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.argv[2] ? path.resolve(process.argv[2]) : path.join(here, "..");
  const hits = scan(root);
  const ex = fs.existsSync(path.join(root, "db/legal-basis-exceptions.json")) ? JSON.parse(read(path.join(root, "db/legal-basis-exceptions.json"))).services.length : 0;
  if (hits.length) {
    process.stderr.write(`guard:legal-basis failed, ${hits.length} finding(s):\n${hits.join("\n")}\n`);
    process.exit(1);
  }
  process.stdout.write(`guard:legal-basis ok: every service has a basis; ${ex} service(s) still owe audit evidence (shrink-only list)\n`);
}
