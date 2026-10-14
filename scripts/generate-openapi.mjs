#!/usr/bin/env node
/**
 * Generates docs/api/openapi/<service>.json (OpenAPI 3.1) from the Nest controllers (gap G-003).
 * Path, query and header parameters come from the handler decorators; request bodies come from the inline
 * TypeScript type of @Body(); responses come from the auth posture and the error codes the handler returns.
 *
 *   node scripts/generate-openapi.mjs          write the contracts
 *   node scripts/generate-openapi.mjs --check  exit 1 if a committed contract differs from the source
 */
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const APPS = join(ROOT, "apps");
const OUT = join(ROOT, "docs/api/openapi");
const METHODS = ["Get", "Post", "Put", "Patch", "Delete"];
const inventory = JSON.parse(readFileSync(join(ROOT, "docs/api/route-inventory.json"), "utf8")).routes;
const authOf = new Map(inventory.map((r) => [`${r.service} ${r.method} ${r.path}`, r.auth]));

const joinPath = (prefix, path) => "/" + [prefix, path].map((s) => s.replace(/^\/+|\/+$/g, "")).filter(Boolean).join("/");

/** Balanced-brace slice starting at the first `{` at or after `from`. */
function braceBlock(text, from) {
  const start = text.indexOf("{", from);
  if (start < 0) return null;
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}" && --depth === 0) return text.slice(start, i + 1);
  }
  return null;
}

function tsType(t) {
  const x = t.trim();
  if (/^string(\s*\|\s*null)?$/.test(x)) return { type: "string" };
  if (/^number(\s*\|\s*null)?$/.test(x)) return { type: "number" };
  if (/^boolean$/.test(x)) return { type: "boolean" };
  if (/\[\]$/.test(x) || /^Array</.test(x)) return { type: "array", items: {} };
  if (/^Record<|^\{/.test(x) || /^object$/.test(x)) return { type: "object" };
  const lit = x.match(/^(?:'[^']*'\s*\|\s*)+'[^']*'$/);
  if (lit) return { type: "string", enum: [...x.matchAll(/'([^']*)'/g)].map((m) => m[1]) };
  return {};
}

/** Top-level `name?: type;` members of an inline object type. */
function bodySchema(block) {
  const inner = block.slice(1, -1);
  const members = [];
  let depth = 0, cur = "";
  for (const ch of inner) {
    if ("{[(<".includes(ch)) depth++;
    if ("}])>".includes(ch)) depth--;
    if ((ch === ";" || ch === ",") && depth === 0) { members.push(cur); cur = ""; } else cur += ch;
  }
  members.push(cur);
  const properties = {};
  const required = [];
  for (const m of members) {
    const mm = m.trim().match(/^([A-Za-z0-9_]+)(\?)?\s*:\s*([\s\S]+)$/);
    if (!mm) continue;
    properties[mm[1]] = tsType(mm[3]);
    if (!mm[2]) required.push(mm[1]);
  }
  return { type: "object", properties, ...(required.length ? { required } : {}) };
}

function operation(service, method, path, handler, auth) {
  const params = [];
  for (const m of handler.matchAll(/@Param\(\s*'([^']+)'\s*\)/g)) params.push({ name: m[1], in: "path", required: true, schema: { type: "string" } });
  for (const m of handler.matchAll(/@Query\(\s*'([^']+)'\s*\)/g)) params.push({ name: m[1], in: "query", required: false, schema: { type: "string" } });
  for (const m of handler.matchAll(/@Headers\(\s*'([^']+)'\s*\)/g)) params.push({ name: m[1], in: "header", required: false, schema: { type: "string" } });
  const op = { operationId: `${service}_${method.toLowerCase()}_${path.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "") || "root"}`, tags: [service], summary: `${method} ${path}`, "x-auth": auth };
  if (method === "GET" && /return \{\s*\w+:\s*(rows|[a-z]+\.rows)\b/.test(handler)) {
    params.push({ name: "limit", in: "query", required: false, schema: { type: "integer", minimum: 1, maximum: 200, default: 200 } });
    params.push({ name: "offset", in: "query", required: false, schema: { type: "integer", minimum: 0, default: 0 } });
  }
  if (params.length) op.parameters = params;
  const b = handler.match(/@Body\(\s*\)\s*[A-Za-z_]+\??\s*:\s*/);
  if (b) {
    const at = handler.indexOf(b[0]) + b[0].length;
    const block = handler[at] === "{" ? braceBlock(handler, at) : null;
    op.requestBody = { required: !/@Body\(\s*\)\s*[A-Za-z_]+\?/.test(handler), content: { "application/json": { schema: block ? bodySchema(block) : { type: "object" } } } };
  }
  const responses = { [method === "POST" ? "201" : "200"]: { description: "Success", content: { "application/json": { schema: { type: "object" } } } } };
  if (auth !== "open (health probe)" && !auth.startsWith("public")) { responses["401"] = { description: "No valid credential" }; responses["403"] = { description: "Credential valid, action not permitted" }; }
  if (/_not_found|not_found/.test(handler)) responses["404"] = { description: "Resource not found in the caller's organisation" };
  if (/_required|invalid_|missing_/.test(handler)) responses["400"] = { description: "Request rejected: missing or invalid field" };
  if (/invalid_transition|invalid_state|conflict/.test(handler)) responses["409"] = { description: "State does not allow this action" };
  op.responses = responses;
  return op;
}

const services = readdirSync(APPS).filter((s) => existsSync(join(APPS, s, "src"))).sort();
mkdirSync(OUT, { recursive: true });
let stale = 0, total = 0;
for (const service of services) {
  const paths = {};
  const srcDir = join(APPS, service, "src");
  for (const file of readdirSync(srcDir).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))) {
    const lines = readFileSync(join(srcDir, file), "utf8").split("\n");
    let prefix = "";
    const routeLine = new RegExp(`@(${METHODS.join("|")})\\(`);
    lines.forEach((line, i) => {
      const c = /@Controller\(\s*(?:['"`]([^'"`]*)['"`])?\s*\)/.exec(line);
      if (c) prefix = c[1] ?? "";
      const m = new RegExp(`@(${METHODS.join("|")})\\(\\s*(?:['"\`]([^'"\`]*)['"\`])?\\s*\\)`).exec(line);
      if (!m) return;
      const path = joinPath(prefix, m[2] ?? "");
      let end = i + 1;
      while (end < lines.length && !routeLine.test(lines[end]) && !/^@Controller|^@Module/.test(lines[end])) end++;
      const handler = lines.slice(i, end).join("\n");
      const method = m[1].toUpperCase();
      const auth = authOf.get(`${service} ${method} ${path}`) ?? "none";
      const oa = path.replace(/:([A-Za-z0-9_]+)/g, "{$1}").replace(/\*splat/g, "{splat}");
      (paths[oa] ??= {})[method.toLowerCase()] = operation(service, method, path, handler, auth);
      total++;
    });
  }
  if (!Object.keys(paths).length) continue;
  const doc = { openapi: "3.1.0", info: { title: service, version: "0.1.0", description: `Generated from apps/${service}/src by scripts/generate-openapi.mjs.` }, paths };
  const text = JSON.stringify(doc, null, 2) + "\n";
  const file = join(OUT, `${service}.json`);
  if (process.argv.includes("--check")) {
    if (!existsSync(file) || readFileSync(file, "utf8") !== text) { stale++; console.error(`stale: docs/api/openapi/${service}.json`); }
  } else writeFileSync(file, text);
}
if (process.argv.includes("--check")) { console.log(stale ? `FAIL: ${stale} stale contracts` : `ok: ${total} operations match the source`); process.exit(stale ? 1 : 0); }
console.log(`wrote contracts for ${total} operations`);
