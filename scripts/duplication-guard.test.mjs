// Self-test and mutation proof for the duplication gate (.jscpd.json). Import lines are ignored, because services that use the same framework
// import the same names; duplicated logic is not. Two scratch projects show both halves: shared imports alone are not a clone, a copied function is.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(fs.readFileSync(path.join(root, ".jscpd.json"), "utf8"));
const IMPORTS = ["import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';", "import { randomUUID } from 'node:crypto';", "import { appendStatusLog, getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';", "import { serviceFetch } from '@buffrsandbox/auth';", "import { startService } from '@buffrsandbox/service-kit';", "import { createLogger } from '@buffrsandbox/telemetry';", "import { Pool, PoolClient, QueryResult } from 'pg';", "import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';"].join("\n");
const LOGIC = Array.from({ length: 24 }, (_, i) => `  const value${i} = compute(input, ${i}) + offset${i} * factor${i} - lookup[${i}];`).join("\n");

function clones(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dup-"));
  fs.mkdirSync(path.join(dir, "src"));
  for (const [name, body] of Object.entries(files)) fs.writeFileSync(path.join(dir, "src", name), body);
  fs.writeFileSync(path.join(dir, ".jscpd.json"), JSON.stringify({ ...config, path: ["src"], gitignore: false, reporters: ["json"], output: path.join(dir, "out"), silent: true }));
  execFileSync("npx", ["jscpd", "--threshold", "100"], { cwd: dir, stdio: "ignore" });
  return JSON.parse(fs.readFileSync(path.join(dir, "out/jscpd-report.json"), "utf8")).duplicates.length;
}

assert.equal(clones({ "a.ts": `${IMPORTS}\nexport const a = 1;\n`, "b.ts": `${IMPORTS}\nexport const b = 2;\n` }), 0, "identical imports alone are not a clone");
assert.ok(clones({ "a.ts": `export function f(input: number) {\n${LOGIC}\n}\n`, "b.ts": `export function g(input: number) {\n${LOGIC}\n}\n` }) >= 1, "mutation: a copied function is detected");
process.stdout.write("duplication-guard self-test and mutation proof passed\n");
