// Self-test and mutation proof for legal-basis-guard: a clean scratch repo passes, and each injected defect makes it fail.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { scan } from "./legal-basis-guard.mjs";

const row = (code, status, services) => `('x', 'electronic_transaction_basis', '${code}', 'l', 1, true, '{"status":"${status}","services":[${services.map((s) => `"${s}"`).join(",")}]}'::jsonb)`;
function repo({ apps, rows, sources, exceptions = { max: 0, services: [] } }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lbg-"));
  fs.mkdirSync(path.join(root, "db/migrations"), { recursive: true });
  fs.writeFileSync(path.join(root, "db/migrations/0001.sql"), rows.join("\n"));
  fs.writeFileSync(path.join(root, "db/legal-basis-exceptions.json"), JSON.stringify(exceptions));
  for (const a of apps) {
    fs.mkdirSync(path.join(root, "apps", a, "src"), { recursive: true });
    fs.writeFileSync(path.join(root, "apps", a, "src/main.ts"), sources[a] ?? "");
  }
  return root;
}
const good = { apps: ["a-service"], rows: [row("R", "IN_FORCE", ["a-service"])], sources: { "a-service": "@Post('x') f(){ recordAuditEvent({}) }" } };
assert.deepEqual(scan(repo(good)), [], "clean repo passes");
assert.equal(scan(repo({ ...good, apps: ["a-service", "b-service"] })).length, 1, "mutation: service with no basis row fails");
assert.equal(scan(repo({ ...good, rows: [row("R", "IN_FORCE", ["a-service", "ghost-service"])] })).length, 1, "mutation: register names a missing app fails");
assert.equal(scan(repo({ ...good, sources: { "a-service": "@Post('x') f(){}" } })).length, 1, "mutation: state change without audit evidence fails");
assert.equal(scan(repo({ ...good, sources: { "a-service": "@Post('x') f(){} hardenService(app)" } })).length, 0, "hardenService counts as evidence");
assert.equal(scan(repo({ ...good, sources: { "a-service": "@Post('x') f(){} startService(M, {})" } })).length, 0, "startService counts as evidence (it calls hardenService)");
assert.equal(scan(repo({ ...good, rows: [`('x', 'electronic_transaction_basis', 'R', 'l', 1, true, '{"status": "IN_FORCE", "services": ["a-service"]}'::jsonb)`] })).length, 0, "a register row written with spaces in its JSON is still read");
assert.equal(scan(repo({ ...good, sources: { "a-service": "@Post('x') f(){}" }, exceptions: { max: 1, services: ["a-service"] } })).length, 0, "listed exception passes");
assert.equal(scan(repo({ ...good, exceptions: { max: 1, services: ["a-service"] } })).length, 1, "mutation: stale exception fails");
assert.equal(scan(repo({ ...good, sources: { "a-service": "@Post('x') f(){}" }, exceptions: { max: 0, services: ["a-service"] } })).length, 1, "mutation: exceptions grown past max fails");
assert.equal(scan(repo({ ...good, rows: [row("R", "NOT_APPLICABLE", ["a-service"])], sources: { "a-service": "@Post('x') f(){}" } })).length, 1, "mutation: no service is exempt, whatever its status");
{
  const root = repo(good);
  fs.mkdirSync(path.join(root, "packages/service-kit/src"), { recursive: true });
  fs.mkdirSync(path.join(root, "packages/db/src"), { recursive: true });
  fs.writeFileSync(path.join(root, "packages/service-kit/src/index.ts"), "hardenService(app, name);");
  fs.writeFileSync(path.join(root, "packages/db/src/service-lifecycle.ts"), "evidenceInterceptor(service)");
  assert.deepEqual(scan(root), [], "the evidence chain intact passes");
  fs.writeFileSync(path.join(root, "packages/service-kit/src/index.ts"), "// hardenService removed");
  assert.equal(scan(root).length, 1, "mutation: startService that no longer hardens fails");
  fs.writeFileSync(path.join(root, "packages/service-kit/src/index.ts"), "hardenService(app, name);");
  fs.writeFileSync(path.join(root, "packages/db/src/service-lifecycle.ts"), "// evidence removed");
  assert.equal(scan(root).length, 1, "mutation: hardenService that no longer installs evidence fails");
}
process.stdout.write("legal-basis-guard self-test and mutation proof passed\n");
