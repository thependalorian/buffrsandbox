// Gate: every in-scope simulator has a readiness row; no row may advertise partner_test or authorised_live as active.
// Source: scripts/data/simulator-readiness.json (mirrored by migration 0225 into type_definition domain simulator_readiness).
// Usage: node scripts/simulator-readiness-guard.mjs [root]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

/** Services that must appear in the readiness register (domain simulators + national rails). */
export const REQUIRED_SERVICES = [
  "bank-simulator-service",
  "oidc-service",
  "ais-service",
  "pis-service",
  "cof-service",
  "cop-service",
  "namclear-service",
  "niss-service",
  "ips-service",
  "sadc-rtgs-service",
  "qr-service",
  "card-service",
  "emoney-service",
  "channel-service",
  "nprs-simulator-service",
  "nsa-simulator-service",
  "proof-of-life-service",
  "bipa-simulator-service",
  "health-data-service",
  "health-provider-service",
  "digital-id-service",
  "pki-service",
  "certificate-service",
  "esignature-service",
  "tax-administration-service",
  "customs-service",
  "e-invoicing-service",
  "atm-service",
  "infrastructure-service",
  "distributed-ledger-sandbox-service",
  "tokenisation-sandbox-service",
  "ml-sandbox-service",
  "synthetic-data-service",
];

const REQUIRED_FIELDS = [
  "service",
  "capability",
  "data_classification",
  "fidelity",
  "faults",
  "tests",
  "differences_unknowns",
  "simulation_ready",
  "partner_test_prerequisites",
  "authorised_live_prerequisites",
  "source",
  "owner",
];

export function loadRegister(root) {
  const file = path.join(root, "scripts/data/simulator-readiness.json");
  if (!fs.existsSync(file)) throw new Error(`missing ${file}`);
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

/** Findings as strings; empty means pass. */
export function scan(root) {
  const out = [];
  const data = loadRegister(root);
  const sims = Array.isArray(data.simulators) ? data.simulators : [];
  if (!sims.length) out.push("simulator-readiness.json: no simulators array");

  const byService = new Map();
  for (const s of sims) {
    if (!s || typeof s !== "object") {
      out.push("entry is not an object");
      continue;
    }
    if (!s.code || typeof s.code !== "string") out.push("entry missing code");
    for (const f of REQUIRED_FIELDS) {
      if (s[f] === undefined || s[f] === null || s[f] === "") out.push(`${s.code || "?"}: missing ${f}`);
    }
    if (s.simulation_ready !== true && s.simulation_ready !== false) {
      out.push(`${s.code}: simulation_ready must be boolean`);
    }
    if (s.partner_test_active === true || s.authorised_live_active === true) {
      out.push(`${s.code}: must not advertise partner_test or authorised_live as active`);
    }
    if (/partner.?test|authorised.?live/i.test(String(s.fidelity)) && /active|available|connected/i.test(String(s.fidelity))) {
      out.push(`${s.code}: fidelity text must not claim partner_test or authorised_live is active`);
    }
    if (s.service) {
      if (byService.has(s.service)) out.push(`duplicate service ${s.service}`);
      byService.set(s.service, s);
      const appDir = path.join(root, "apps", s.service);
      if (!fs.existsSync(appDir)) out.push(`${s.code}: apps/${s.service} does not exist`);
    }
  }

  for (const svc of REQUIRED_SERVICES) {
    if (!byService.has(svc)) out.push(`required service missing from register: ${svc}`);
  }

  // Every *-simulator-service under apps must be covered.
  const appsDir = path.join(root, "apps");
  if (fs.existsSync(appsDir)) {
    for (const name of fs.readdirSync(appsDir)) {
      if (!name.endsWith("-simulator-service")) continue;
      if (!byService.has(name)) out.push(`simulator app without readiness row: ${name}`);
    }
  }

  // Migration 0225 must exist and mention simulator_readiness.
  const mig = path.join(root, "db/migrations/0225_simulator_readiness_and_connection_mode_semantics.sql");
  if (!fs.existsSync(mig)) out.push("missing migration 0225_simulator_readiness_and_connection_mode_semantics.sql");
  else {
    const sql = fs.readFileSync(mig, "utf8");
    if (!sql.includes("'simulator_readiness'")) out.push("0225 does not seed domain simulator_readiness");
    if (!sql.includes("mode_activation")) out.push("0225 does not clarify connection_mode mode_activation");
    if (!sql.includes("partner_test") || !sql.includes('"mode_activation":false')) {
      out.push("0225 must set mode_activation false for partner_test and authorised_live");
    }
  }

  // 0224 metadata must not mark partner/live as active:true for mode activation
  const m224 = path.join(root, "db/migrations/0224_dataset_catalogue_and_connection_mode.sql");
  if (fs.existsSync(m224)) {
    const sql = fs.readFileSync(m224, "utf8");
    const partner = /'partner_test'[\s\S]*?'(\{[^']*\})'::jsonb/.exec(sql);
    const live = /'authorised_live'[\s\S]*?'(\{[^']*\})'::jsonb/.exec(sql);
    for (const [name, m] of [
      ["partner_test", partner],
      ["authorised_live", live],
    ]) {
      if (!m) {
        out.push(`0224 missing ${name} row`);
        continue;
      }
      const meta = JSON.parse(m[1]);
      if (meta.active === true) out.push(`0224 ${name} metadata.active must be false (mode activation); SQL row may stay active for catalogue`);
    }
  }

  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.argv[2] ? path.resolve(process.argv[2]) : path.join(here, "..");
  const hits = scan(root);
  if (hits.length) {
    process.stderr.write(`guard:simulator-readiness failed, ${hits.length} finding(s):\n${hits.join("\n")}\n`);
    process.exit(1);
  }
  const n = loadRegister(root).simulators.length;
  process.stdout.write(`guard:simulator-readiness ok: ${n} entries; partner_test and authorised_live stay inactive\n`);
}
