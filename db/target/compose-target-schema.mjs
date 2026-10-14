// Composes the full target schema (db/target/full-schema.sql) from:
//   1. the current schema, read from docs/audits/schema-inventory.json (made by scripts/schema-inventory.mjs
//      from a database with every migration applied),
//   2. the transformation rules in scripts/lib/target-rules.mjs (rename, UUID keys, org_id-first indexes,
//      actor foreign keys, comments),
//   3. the hand-designed tables in db/target/schema.sql (spine, new tables, conformance views, exceptions).
// Usage: node db/target/compose-target-schema.mjs [--check]   (--check fails if full-schema.sql is stale)
import fs from "node:fs";
import path from "node:path";
import { root, mapTable, targetNames, domainOf, classOf, statefulOf, loadInventory, overlayDefs } from "../../scripts/lib/target-rules.mjs";

const raw = JSON.parse(fs.readFileSync(path.join(root, "docs/audits/schema-inventory.json"), "utf8"));
const inv = raw.inventory;
const overlay = overlayDefs();
const overlaySql = fs.readFileSync(path.join(root, "db/target/schema.sql"), "utf8");

const columnRenames = { "consent_data_shares.consent_request_id": "consent_id" };
const globalKeyIndexes = new Set(["uq_api_keys_hash", "atm_terminals_terminal_code_key", "csp_accreditations_certificate_number_key",
  "digital_certificates_serial_number_key", "oauth_access_tokens_access_token_key", "oauth_authorization_codes_code_key",
  "oauth_clients_client_id_key", "oauth_pushed_authorization_requests_request_uri_key", "usf_towers_tower_code_key"]);
const noActorFk = new Set(["audit_events.actor_user_id"]);
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

const tmap = {}; // current table -> surviving target table
for (const t of inv) tmap[t.table] = targetNames(mapTable(t.table))[0];
const carried = inv.filter((t) => { const m = mapTable(t.table); return ["keep", "rename", "exempt"].includes(m.action) && !overlay[tmap[t.table]]; });
const carriedNames = new Set(carried.map((t) => tmap[t.table]));
const errors = [];

const colName = (t, c) => columnRenames[`${t}.${c}`] || c;
const renameIn = (t, text) => Object.entries(columnRenames).reduce((x, [k, v]) => (k.startsWith(t + ".") ? x.replace(new RegExp(`\\b${k.split(".")[1]}\\b`, "g"), v) : x), text);
const parseCols = (def) => def.match(/\(([^)]*)\)/)[1].split(",").map((x) => x.trim());

const tableSql = [], fkSql = [], idxSql = [], commentCols = {};
for (const t of carried) {
  const tn = tmap[t.table];
  const keyCols = new Set();
  for (const c of t.constraints) if (c.type === "p" || c.type === "f") parseCols(c.def.replace(/^FOREIGN KEY /, "").replace(/ REFERENCES.*$/, "")).forEach((x) => keyCols.add(x));
  const lines = [];
  commentCols[tn] = [];
  for (const c of t.columns) {
    const n = colName(t.table, c.name);
    let ty = c.type;
    if (ty === "character varying(36)" && (c.name === "id" || c.name === "org_id" || /_id$/.test(c.name) || keyCols.has(c.name))) ty = "UUID";
    if (c.default && /nextval|serial/.test(c.default)) errors.push(`${t.table}.${c.name}: sequence default`);
    let def = c.default ? ` DEFAULT ${c.default}` : "";
    lines.push(`    ${n} ${ty}${c.nullable ? "" : " NOT NULL"}${def}`);
    commentCols[tn].push(n);
  }
  for (const c of t.constraints) {
    if (c.type === "p" || c.type === "u") {
      let d = renameIn(t.table, c.def);
      const hasOrgCol = t.columns.some((x) => x.name === "org_id");
      if (c.type === "u" && hasOrgCol && !globalKeyIndexes.has(c.name) && !/^UNIQUE \(org_id\b/.test(d)) d = d.replace("UNIQUE (", "UNIQUE (org_id, ");
      lines.push(`    CONSTRAINT ${c.name.replace(t.table, tn)} ${d}`);
    }
    else if (c.type === "c") lines.push(`    CONSTRAINT ${c.name} ${renameIn(t.table, c.def)}`);
  }
  tableSql.push(`CREATE TABLE ${tn} (\n${lines.join(",\n")}\n);`);
  const hasOrg = t.columns.some((c) => c.name === "org_id");
  for (const c of t.constraints) {
    if (c.type !== "f") continue;
    const m = c.def.match(/^FOREIGN KEY \(([^)]*)\) REFERENCES (\w+)\(([^)]*)\)(.*)$/);
    const refT = tmap[m[2]] || m[2];
    const cols = m[1].split(",").map((x) => colName(t.table, x.trim())).join(", ");
    let refCols = m[3];
    if (m[2] === "organizations" || refT !== m[2] && overlay[refT]) refCols = m[3];
    fkSql.push(`ALTER TABLE ${tn} ADD CONSTRAINT ${c.name.replace(t.table, tn)} FOREIGN KEY (${cols}) REFERENCES ${refT} (${refCols})${m[4] ? " " + m[4].trim() : ""};`);
  }
  // actor foreign keys (decision D-04)
  const hasFk = new Set(t.constraints.filter((c) => c.type === "f").flatMap((c) => parseCols(c.def.replace(/^FOREIGN KEY /, "").replace(/ REFERENCES.*$/, ""))));
  for (const c of t.columns) {
    if (/(_user_id|^user_id|^assigned_officer_id)$/.test(c.name) && !hasFk.has(c.name) && !noActorFk.has(`${t.table}.${c.name}`))
      fkSql.push(`ALTER TABLE ${tn} ADD CONSTRAINT fk_${tn}_${c.name} FOREIGN KEY (${c.name}) REFERENCES users (id);`);
  }
  const backing = new Set(t.constraints.filter((c) => c.type === "p" || c.type === "u").map((c) => c.name));
  for (const i of t.indexes) {
    if (backing.has(i.name)) continue;
    const m = i.def.match(/^CREATE (UNIQUE )?INDEX (\w+) ON public\.(\w+) USING btree \((.*?)\)( WHERE .*)?$/);
    if (!m) { errors.push(`${t.table}: cannot parse index ${i.name}: ${i.def}`); continue; }
    let cols = renameIn(t.table, m[4]);
    if (hasOrg && !globalKeyIndexes.has(i.name) && !/^org_id\b/.test(cols)) cols = `org_id, ${cols}`;
    idxSql.push(`CREATE ${m[1] || ""}INDEX ${i.name.replace(t.table, tn)} ON ${tn} (${cols})${renameIn(t.table, m[5] || "")};`);
  }
}

// exceptions carried from the current schema, remapped to target names
const excRows = [];
const finalTables = new Set([...carriedNames, ...Object.keys(overlay)]);
const colsOf = (tn) => (overlay[tn] || commentCols[tn] || []);
for (const e of raw.exceptions || []) {
  const [view, obj] = [e.code.slice(0, e.code.indexOf(":")), e.code.slice(e.code.indexOf(":") + 1)];
  const [ot, oc] = obj.split(".");
  const cur = inv.find((x) => x.table === ot);
  if (!cur) { excRows.push([e, e.code, "index or constraint name"]); continue; }
  const tn = tmap[ot];
  if (!carriedNames.has(tn)) continue; // table is defined in schema.sql; its design carries its own exceptions
  if (oc && !colsOf(tn).includes(colName(ot, oc))) continue;
  excRows.push([e, `${view}:${tn}${oc ? "." + colName(ot, oc) : ""}`]);
}
const excSql = excRows.length ? `INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES\n${excRows
  .map(([e, code]) => ` (md5(${q("cx:" + code)})::uuid, 'conformance_exception', ${q(code)}, ${q(e.label)}, 1, true, ${q(JSON.stringify(e.metadata))}::jsonb)`).join(",\n")}\nON CONFLICT (domain, code) DO NOTHING;` : "";

// comments: table = domain, class, stateful; column = derived from the name (reviewed under gap G-027)
const human = (s) => s.replace(/_/g, " ");
function colComment(t, c) {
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
const allCols = { ...Object.fromEntries(Object.entries(overlay)), ...commentCols };
const commentSql = [];
for (const tn of Object.keys(allCols).sort()) {
  commentSql.push(`COMMENT ON TABLE ${tn} IS ${q(`domain: ${domainOf(Object.keys(tmap).find((k) => tmap[k] === tn) || tn)}; class: ${classOf(Object.keys(tmap).find((k) => tmap[k] === tn) || tn)}; stateful: ${statefulOf(tn, allCols[tn])}`)};`);
  for (const c of allCols[tn]) commentSql.push(`COMMENT ON COLUMN ${tn}.${c} IS ${q(colComment(tn, c))};`);
}

if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
const header = `-- db/target/full-schema.sql
-- GENERATED by db/target/compose-target-schema.mjs. Do not edit; change db/target/schema.sql or scripts/lib/target-rules.mjs.
-- Full target schema: ${carried.length} carried tables (current schema in target form: renamed, UUID keys, org_id-first
-- indexes, actor foreign keys) + ${Object.keys(overlay).length} designed tables from db/target/schema.sql = ${carried.length + Object.keys(overlay).length} tables.
-- Order: carried tables (no foreign keys), designed tables, views and exceptions from schema.sql, carried foreign keys,
-- carried indexes, carried exceptions, comments. Draft pending Database owner sign-off (gap G-024).
`;
const body = [header, "-- Carried tables", tableSql.join("\n\n"), "\n-- Designed tables, conformance views and exceptions (db/target/schema.sql)", overlaySql,
  "\n-- Carried foreign keys", fkSql.join("\n"), "\n-- Carried indexes", idxSql.join("\n"), "\n-- Carried exceptions", excSql, "\n-- Comments", commentSql.join("\n"), ""].join("\n");
const out = path.join(root, "db/target/full-schema.sql");
if (process.argv.includes("--check")) {
  if (!fs.existsSync(out) || fs.readFileSync(out, "utf8") !== body) { console.error("db/target/full-schema.sql is stale: run npm run db:target:build"); process.exit(1); }
  console.log("ok: full-schema.sql is current");
} else {
  fs.writeFileSync(out, body);
  console.log(`carried=${carried.length} designed=${Object.keys(overlay).length} fks=${fkSql.length} indexes=${idxSql.length} exceptions=${excRows.length} bytes=${body.length}`);
}
