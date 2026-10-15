// Shared rules for the target schema: how each current table maps to the target, which domain it
// belongs to, its data class and its exemption class. Used by scripts/table-map.mjs and
// db/target/compose-target-schema.mjs. The rules are data; change them here, nowhere else.
import { authoredColumn, tableSentence } from "./descriptions.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

// Explicit decisions. target is the surviving table. Everything else is keep, or a prefix rename below.
const explicit = {
  break_glass_grant: { target: "access_grants", action: "merge", why: "Break-glass is an access grant with grant_type_code BREAK_GLASS. Done in 0112 (M3-5): rows copied, identity-service reads and writes access_grants, frozen, view break_glass_grant_compat; dropped in M5", phase: "M3 done; M5 drop", decision: "D-01" },
  break_glass_grant_status_log: { target: "access_grant_status_log", action: "merge", why: "Companion of access_grants. Done in 0112 (M3-5): rows copied into access_grant_status_log; frozen, dropped in M5", phase: "M3 done; M5 drop" },
  consent_requests: { target: "consent_records", action: "merge", why: "Same kind of thing as open_banking_consents; consent_type_code DATA_SHARE. Done in 0108 (M3-1): rows copied, service writes the target, frozen, view consent_requests_compat; dropped in M5", phase: "M3 done; M5 drop", decision: "D-01" },
  open_banking_consents: { target: "consent_records", action: "merge", why: "Same kind of thing as consent_requests; consent_type_code OPEN_BANKING. Done in 0108 (M3-1): rows copied, service writes the target, frozen, view open_banking_consents_compat; dropped in M5", phase: "M3 done; M5 drop", decision: "D-01" },
  consent_status_log: { target: "consent_status_log", action: "merge", why: "Surviving consent log; request_id became consent_id in 0108 (M3-1)", phase: "M3 done" },
  open_banking_consent_status_log: { target: "consent_status_log", action: "merge", why: "Merged into the one consent log in 0108 (M3-1); frozen, dropped in M5", phase: "M3 done; M5 drop" },
  namclear_participants: { target: "rail_participants", action: "merge", why: "Rail participants are one kind of thing with rail_code NAMCLEAR. Done in 0110 (M3-3): rows copied, services read the target, old table frozen, compat view; dropped in M5", phase: "M3 done; M5 drop", decision: "D-09" },
  niss_participants: { target: "rail_participants", action: "merge", why: "rail_code NISS (role_code kept). Done in 0110 (M3-3): rows copied, services read the target, old table frozen, compat view; dropped in M5", phase: "M3 done; M5 drop", decision: "D-09" },
  ips_participants: { target: "rail_participants", action: "merge", why: "rail_code IPS. Done in 0110 (M3-3): rows copied, services read the target, old table frozen, compat view; dropped in M5", phase: "M3 done; M5 drop", decision: "D-09" },
  sadc_rtgs_participants: { target: "rail_participants", action: "merge", why: "rail_code SADC_RTGS (country_code kept). Done in 0110 (M3-3): rows copied, services read the target, old table frozen, compat view; dropped in M5", phase: "M3 done; M5 drop", decision: "D-09" },
  synthetic_customers: { target: "synthetic_parties", action: "rename", why: "A synthetic party of any type (person, business, household, agent), not a customer of a product. Done in 0111 (M3-4): rows copied as PERSON, synthetic-data-service reads and writes the target, old table frozen, view synthetic_customers_compat; dropped in M5", phase: "M3 done; M5 drop" },
  ob_payment_order_list: { target: "payment_orders", action: "rename", why: "Drop the source prefix and the list suffix", phase: "M3" },
  ob_payment_order_status_log: { target: "payment_order_status_log", action: "rename", why: "Follows payment_orders", phase: "M3" },
  ob_payment_quotes: { target: "payment_quotes", action: "rename", why: "Drop the source prefix", phase: "M3" },
  ob_payment_quote_status_log: { target: "payment_quote_status_log", action: "rename", why: "Follows payment_quotes", phase: "M3" },
  reglens_runs: { target: "reglens_runs", action: "rename", why: "Renamed from buffr_reglens_runs in 0109 (M3-2)", phase: "M3 and M5 done" },
  reglens_run_status_log: { target: "reglens_run_status_log", action: "rename", why: "Renamed from buffr_reglens_run_status_log in 0109 (M3-2)", phase: "M3 and M5 done" },
  reglens_finding_status_log: { target: "reglens_finding_status_log", action: "rename", why: "Renamed from buffr_reglens_finding_status_log in 0109 (M3-2)", phase: "M3 and M5 done" },
  reglens_instruments: { target: "reglens_instruments", action: "rename", why: "Renamed from buffr_reglens_instruments in 0109 (M3-2)", phase: "M3 and M5 done" },
  reglens_provisions: { target: "reglens_provisions", action: "rename", why: "Renamed from buffr_reglens_provisions in 0109 (M3-2)", phase: "M3 and M5 done" },
  reglens_findings: { target: "reglens_findings; reglens_review_events; reglens_publication_events", action: "split", why: "Renamed in 0109 (M3-2); decisions and publications are also written as immutable events; hitl_* and published_* columns drop in M5", phase: "M3 done; M5 drop columns", decision: "D-02" },
  sandbox_applications: { target: "sandbox_applications", action: "split", why: "track moves to track_assignment_events; eligibility_snapshot moves to eligibility_snapshot_events", phase: "M1 add, M3 move, M5 drop columns", decision: "D-02" },
  testing_agreements: { target: "testing_agreements", action: "keep", why: "Gains a status column and testing_agreement_status_log (defined in schema.sql); rows keep their ids", phase: "M1" },
  policy_evaluations: { target: "policy_evaluations", action: "exempt", exempt: "immutable audit/event table", why: "Machine policy evaluation event, not a regulator decision (MACHINE_EVALUATION)", phase: "M2" },
  schema_migrations: { target: "schema_migrations", action: "exempt", exempt: "schema migration table", why: "Migration ledger of the database itself", phase: "none" },
  type_definition: { target: "type_definition", action: "exempt", exempt: "config table", why: "GLOBAL_CONFIGURATION; UUID keyed in M4", phase: "M4" },
  users: { target: "users", action: "exempt", exempt: "global identity table", why: "GLOBAL_IDENTITY (D-03)", phase: "M4", decision: "D-03" },
  sessions: { target: "sessions", action: "exempt", exempt: "global identity table", why: "GLOBAL_IDENTITY (D-03)", phase: "M4", decision: "D-03" },
  transactions: { target: "transactions", action: "keep", why: "MONEY_ROW; reversal rows only", phase: "M4" },
  namqr_transactions: { target: "namqr_transactions", action: "keep", why: "MONEY_ROW; reversal rows only", phase: "M4" },
};

export function mapTable(t) {
  if (explicit[t]) return explicit[t];
  if (/^buffr_reglens_/.test(t)) {
    const target = t.replace(/^buffr_/, "");
    const spine = ["reglens_runs", "reglens_run_status_log", "reglens_finding_status_log"].includes(target);
    return { target, action: "rename", why: "Drop the product prefix; the capability is policy findings" + (spine ? " (defined in schema.sql)" : ""), phase: "M3" };
  }
  if (createdByTargetMigrations().has(t)) return { target: t, action: "keep", why: "Created by migrations 0095 to 0102 from the target design (M1, M2); key type to UUID in M4", phase: "done (M1, M2); M4 keys" };
  return { target: t, action: "keep", why: t.endsWith("_status_log") ? "Immutable status log; key type to UUID" : "Conforms; key type to UUID", phase: "M4" };
}

// Target tables for a mapped row (split rows list several).
export const targetNames = (m) => m.target.split(";").map((x) => x.trim());

// Domains (database-domains.md numbering). First match wins.
const domainRules = [
  // Tables that exist only in the target (db/target/schema.sql); precise names so no current table changes domain.
  [/^track_assignment_events$/, "6 Track assignment records"],
  [/^(regulator_decision_events|decision_override_events)$/, "4 Sandbox applications (regulator decisions and overrides)"],
  [/^evidence_(requirements|items|item_status_log|verification_events)$/, "8 Requirements and evidence items (also 67 Assurance evidence)"],
  [/^incident(s|_status_log|_timeline_events)$/, "11 Incident reports (also 64 Security incidents)"],
  [/^(data_request|data_requests|data_request_status_log|disposition_task|disposition_tasks|disposition_task_status_log|deletion_tombstone_events)$/, "65 Data requests and deletion workflow"],
  [/^vendor_register_entr/, "66 Vendor register (also 65 Processor register)"],
  [/^capability_register_entr/, "68 Capability register"],
  [/^reglens_(corpus_chunks|instruments|provisions)$/, "50 RegLens corpus"],
  [/^reglens_(review_events|publication_events)$/, "52 RegLens HITL reviews and publication"],
  [/^reglens_(finding_citation_events|runs|run_status_log|findings|finding_status_log)$/, "51 RegLens findings"],
  [/^audit_chain_anchor_events$/, "62 Audit events"],
  [/^workspace_reset_events$/, "57 Workspace lifecycle"],
  [/^ais_access_events$/, "24 AIS records"],
  [/^geo_units$/, "46 NSA geography and census"],
  [/^nprs_/, "45 NPRS simulation"],
  [/^proof_of_life_/, "44 Proof-of-life simulation"],
  [/^rail_participants$/, "31-34 NPS rail participants"],
  [/^access_grant(s|_status_log)$/, "2 Users, sessions and access grants"],
  [/^regulator_status_log$/, "3 Regulators and supervisor tenants"],
  [/^testing_agreement_status_log$/, "9 Testing agreements"],
  [/^(organizations?|organization_)/, "1 Tenancy and organisations"],
  [/^(users|sessions|api_key|user_mfa|break_glass)/, "2 Users, sessions and access grants"],
  [/^regulators|^regulator_(mou|directive)|^committee_/, "3 Regulators and supervisor tenants"],
  [/^application_regulator/, "5 Application-regulator assignments"],
  [/^eligibility_/, "7 Eligibility snapshots"],
  [/^sandbox_application|^application_|^sandbox_process|^sandbox_activity|^corporate_|^fmi_/, "4 Sandbox applications"],
  [/^testing_agreements/, "9 Testing agreements"],
  [/^sandbox_progress/, "10 Progress reports"],
  [/^sandbox_exit|^exit_pack/, "12 Exit records"],
  [/^evidence_pack/, "13 Evidence packs"],
  [/^synthetic_|^pii_/, "14 Synthetic persons and parties"],
  [/^institution/, "16 Synthetic institutions"],
  [/^bank_/, "17 Synthetic accounts"],
  [/^transaction|^transactions/, "18 Synthetic transactions"],
  [/^merchants/, "19 Synthetic merchants"],
  [/^rail_products/, "20 Synthetic programmes and rail products"],
  [/^consent_|^open_banking_consent/, "21 Consent records"],
  [/^oauth_clients|^oauth_client_/, "22 Open banking clients"],
  [/^oauth_|^api_request/, "23 OAuth and OIDC requests"],
  [/^cof_/, "26 CoF confirmations"], [/^cop_/, "27 CoP verifications"],
  [/^ob_payment_quote/, "28 Payment quotes"], [/^ob_payment_order|^bank_payment/, "29 Payment orders"],
  [/^atm_|^dispute_/, "Beyond the 69: ATM and disputes"],
  [/^namclear_/, "31 Namclear simulation"], [/^niss_/, "32 NISS simulation"], [/^ips_/, "33 IPS simulation"],
  [/^sadc_rtgs/, "34 SADC-RTGS simulation"], [/^card_/, "35 Card simulation"], [/^emoney_/, "36 E-money simulation"],
  [/^namqr_/, "37 QR simulation"], [/^channel_/, "38 Channel sessions"],
  [/^ledger_accounts/, "39 Ledger accounts"], [/^ledger_/, "40 Ledger journals"],
  [/^reconciliation_run/, "41 Reconciliation runs"], [/^reconciliation_break/, "42 Reconciliation breaks"],
  [/^id_verification/, "43 DPI identity simulation"], [/^digital_cert|^certificate_/, "48 Certificate simulation"],
  [/^csp_/, "47 DigiNam PKI simulation"], [/^electronic_sig/, "49 Electronic signature simulation"],
  [/^buffr_reglens_(instruments|provisions)/, "50 RegLens corpus"], [/^buffr_reglens/, "51 RegLens findings"],
  [/^marketplace_/, "54 Marketplace listings"], [/^listing_|^evaluation_/, "55 Vendor evaluations"], [/^vendor_scorecards/, "56 Vendor scorecards"],
  [/^ml_|^dlt_|^tokenisation_|^gfin_/, "Beyond the 69: innovation sandboxes"],
  [/^workspace_usage/, "58 Workspace usage"], [/^workspace/, "57 Workspace lifecycle"], [/^egress_/, "59 Workspace egress decisions"],
  [/^managed_key/, "60 Key management"], [/^notification/, "61 Notifications"], [/^audit_/, "62 Audit events"],
  [/^org_export/, "1 Tenancy and organisations"],
  [/^fi_/, "Beyond the 69: financial intelligence"], [/^economics_/, "Beyond the 69: economics"],
  [/^risk_|^policy_/, "Beyond the 69: risk and policy"], [/^nps_roadmap|^usf_/, "Beyond the 69: payment-system programme"],
  [/^regulatory_status/, "22 Open banking clients (TPP regulatory status)"],
  [/^type_definition|^schema_migrations/, "69 Configuration domains"],
];
export const domainOf = (t) => (domainRules.find(([re]) => re.test(t)) || [0, "UNASSIGNED"])[1];

const configTables = new Set(["type_definition", "eligibility_rubric_configs", "sandbox_process_parameters", "marketplace_fee_schedule",
  "economics_fee_standards", "rail_products", "fi_sanctions_list_entries", "schema_migrations", "regulatory_status_fixtures"]);
const ledgerTables = new Set(["ledger_journals", "ledger_postings", "ledger_accounts", "transactions", "namqr_transactions", "emoney_movements", "niss_settlement_entries"]);

const isLog = (t) => /_status_log$/.test(t);
const isEvent = (t) => /(_log|_events?|_logs|_checks|_traces|_verifications|_attestations|_gaps|_blocks|_messages|_confirmations|_net_positions|_liquidity_draws|_steps|_artifacts)$/.test(t) || /_event$/.test(t);

// Data class: public, internal, confidential, restricted, audit.
export function classOf(t) {
  if (isLog(t) || /^audit_|_audit_logs$|_use_log$|egress_decision_log/.test(t)) return "audit";
  if (/^(users|sessions|api_keys|api_key_dataset|oauth_|user_mfa|managed_key|id_verification|pii_|synthetic_customers|digital_certificates|electronic_signatures|break_glass)/.test(t)) return "restricted";
  if (/^(marketplace_listings|rail_products|type_definition|marketplace_fee_schedule)$/.test(t)) return "public";
  if (/^(sandbox_|application|testing_agreements|evidence_pack|exit_pack|regulator_|committee_|fmi_|buffr_reglens|reglens_|fi_|risk_|dispute_|consent_|open_banking_consent|org_export|organization|vendor_scorecards|evaluation_|corporate_|csp_|gfin_)/.test(t)) return "confidential";
  return "internal";
}

export function statefulOf(t, cols) {
  if (configTables.has(t)) return "config";
  if (ledgerTables.has(t)) return "ledger";
  if (isLog(t)) return "event";
  if (cols.includes("status")) return "yes";
  return isEvent(t) ? "event" : "no";
}

export function tenancyOf(t, cols) {
  if (t === "schema_migrations") return "none (migration ledger)";
  if (t === "type_definition") return "global (shared configuration)";
  if (t === "users" || t === "sessions") return "global (identity plane, D-03)";
  return cols.includes("org_id") ? "org_id" : "MISSING";
}

export function loadInventory() {
  return JSON.parse(fs.readFileSync(path.join(root, "docs/audits/schema-inventory.json"), "utf8")).inventory;
}

export function overlayDefs() {
  const s = fs.readFileSync(path.join(root, "db/target/schema.sql"), "utf8");
  const defs = {};
  for (const m of s.matchAll(/^CREATE TABLE (\w+) \(\n([\s\S]*?)\n\);/gm)) {
    defs[m[1]] = m[2].split("\n").map((l) => l.match(/^    (\w+)\s+[A-Z]/)).filter(Boolean).map((x) => x[1]).filter((n) => !["PRIMARY", "UNIQUE"].includes(n));
  }
  return defs;
}

// Writers by service: INSERT INTO / UPDATE statements in non-test source, comments removed.
export function writers() {
  const tables = new Set(loadInventory().map((t) => t.table));
  const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.name === "node_modules" || e.name === "dist" ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith(".ts") && !/\.test\./.test(e.name) ? [path.join(d, e.name)] : []);
  const owner = {};
  for (const a of fs.readdirSync(path.join(root, "apps"))) {
    const d = path.join(root, "apps", a, "src");
    if (!fs.existsSync(d)) continue;
    const src = strip(walk(d).map((f) => fs.readFileSync(f, "utf8")).join("\n"));
    for (const m of src.matchAll(/(?:INSERT\s+INTO|UPDATE)\s+([a-z_0-9]+)/gi)) if (tables.has(m[1])) (owner[m[1]] ||= new Set()).add(a);
  }
  return owner;
}

export function ownerOf(t, owner) {
  const base = t.replace(/_status_log$/, "");
  const cand = [t, base, base + "s", base.replace(/y$/, "ies"), base.replace(/s$/, "")];
  for (const c of cand) if (owner[c]) return [...owner[c]].join(", ");
  return "no writer found by scan";
}

export const allowedActions = ["keep", "rename", "split", "merge", "deprecate", "drop later", "exempt"];

// Stateful tables without a status log companion, each registered in docs/schema-conformance-exceptions.md.
export const logExempt = {
  consent_requests: "consent_status_log (frozen by M3-1; log moved to consent_records)",
  fmi_penalty_notices: "none (NO_TRANSITIONS, registered; log added with the first transition)",
  namqr_payloads: "none (NO_TRANSITIONS, registered)",
  vendor_scorecards: "none (NO_TRANSITIONS, registered)",
  niss_settlement_queue: "none (NO_TRANSITIONS, registered)",
  listing_conformance_results: "none (result row, registered)",
  listing_openapi_validations: "none (result row, registered)",
  ml_notebook_runs: "none (result row, registered)",
  regulators: "regulator_status_log (new in schema.sql, M1)",
};

// Column comment derived from the column name; the Database owner reviews these (gap G-027).
const human = (s) => s.replace(/_/g, " ");
export function colComment(t, c) {
  const authored = authoredColumn(t, c);
  if (authored) return authored;
  if (c === "id") return "Primary key, generated by the application";
  if (c === "org_id") return "Owning tenant organisation";
  if (c === "created_at") return "When the row was created";
  if (c === "updated_at") return "When the row last changed";
  if (c === "deleted_at") return "When the row was soft deleted; null while active";
  if (c === "status") return "Current status code; allowed values and transitions are type_definition rows";
  if (c === "old_status" || c === "new_status") return `Status ${c === "old_status" ? "before" : "after"} the change`;
  if (c === "status_log_id") return "Primary key of the log row";
  if (c === "changed_by_user_id") return "User who made the change";
  if (c === "changed_at") return "When the change was made";
  if (c === "reason") return "Reason given for the change";
  if (c === "metadata") return "Free-form attributes";
  if (c === "currency_code") return "ISO 4217 currency of the amounts in this row";
  if (/_user_id$/.test(c)) return `User: ${human(c.replace(/_user_id$/, ""))}`;
  if (/_id$/.test(c)) return `Reference to ${human(c.replace(/_id$/, ""))}`;
  if (/_code$/.test(c)) return `Code from the type_definition domain for ${human(c.replace(/_code$/, ""))}`;
  if (/_at$/.test(c)) return `Time: ${human(c.replace(/_at$/, ""))}`;
  if (/_hash$/.test(c)) return `Hash of ${human(c.replace(/_hash$/, ""))}; the value itself is not stored`;
  return human(c).replace(/^./, (x) => x.toUpperCase());
}

// Tables created by the M1 and M2 migrations (0095 and later), read from the migration files.
let created;
function createdByTargetMigrations() {
  if (created) return created;
  const dir = path.join(root, "db/migrations");
  created = new Set();
  for (const f of fs.readdirSync(dir).filter((x) => /^(009[5-9]|01\d\d)_/.test(x))) {
    for (const m of fs.readFileSync(path.join(dir, f), "utf8").matchAll(/^CREATE TABLE (\w+) \(/gm)) created.add(m[1]);
  }
  return created;
}

// Full table comment: the authored sentence, then the register fields (domain, data class, stateful).
export function tableComment(t, cols, source = t) {
  const sentence = tableSentence(t) ?? (source !== t ? tableSentence(source) : null);
  if (!sentence) throw new Error(`no authored description for table ${t} (db/descriptions/tables.txt)`);
  return `${sentence} [domain: ${domainOf(source)}; class: ${classOf(source)}; stateful: ${statefulOf(t, cols)}]`;
}
