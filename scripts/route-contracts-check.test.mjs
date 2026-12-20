#!/usr/bin/env node
// Self-test and mutation proof for route-contracts-check.mjs: the real contracts pass; each injected fault in a scratch copy makes the guard fail.
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkContracts } from "./route-contracts-check.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
assert.deepEqual(checkContracts(ROOT).problems, [], "the committed contracts must pass");

function scratch(mutate) {
  const dir = mkdtempSync(join(tmpdir(), "route-contracts-"));
  try {
    cpSync(join(ROOT, "db/api/route-inventory.json"), join(dir, "db/api/route-inventory.json"), { recursive: true });
    cpSync(join(ROOT, "db/api/contracts"), join(dir, "db/api/contracts"), { recursive: true });
    mutate(join(dir, "db/api/contracts"));
    return checkContracts(dir).problems;
  } finally {
    rmSync(dir, { recursive: true });
  }
}
const edit = (file, fn) => (dir) => {
  const p = join(dir, file);
  const d = JSON.parse(readFileSync(p, "utf8"));
  fn(d);
  writeFileSync(p, JSON.stringify(d));
};
const file = readdirSync(join(ROOT, "db/api/contracts")).find((f) => f.endsWith("-service.json"));
const firstKey = (d) => Object.keys(d.routes)[0];

const cases = [
  ["a route with no entry", edit(file, (d) => delete d.routes[firstKey(d)]), /no entry for/],
  ["an entry for a route that does not exist", edit(file, (d) => (d.routes["GET /no/such/route"] = { status: 200 })), /does not exist/],
  ["an entry with two kinds", edit(file, (d) => (d.routes[firstKey(d)] = { status: 200, todo: true })), /exactly one of/],
  ["an exempt reason that is not listed", edit(file, (d) => (d.routes[firstKey(d)] = { exempt: "BECAUSE" })), /not in exempt-reasons/],
  ["a todo entry added above the baseline", edit(file, (d) => (d.routes["GET /health #extra"] = { todo: true })), /todo entries rose/],
  ["a baseline above the real count", edit("baseline.json", (d) => (d.todo += 1)), /todo entries fell/],
];
for (const [name, mutate, expected] of cases) {
  const problems = scratch(mutate);
  assert.ok(problems.some((p) => expected.test(p)), `guard did not catch ${name}: ${problems.join(" | ") || "no problems"}`);
}
process.stdout.write(`route-contracts-check self-test and mutation proof passed (${cases.length} faults caught)\n`);
