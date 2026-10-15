#!/usr/bin/env node
/**
 * Generates the M4 migration (UUID keys) from the catalog of a database built from migrations 0001 to 0112.
 *
 *   DATABASE_URL=... node scripts/generate-uuid-migration.mjs > packages/db/src/migrations/0113_uuid_keys.sql
 *
 * Every VARCHAR(36) column that is an id, ends in _id or sits in a primary or foreign key becomes UUID, except the
 * polymorphic audit reference listed below. Foreign keys and views that depend on the columns are dropped and
 * recreated unchanged around the type change. The script refuses to run when a foreign key would join a converted
 * column to one that stays text, or when any value in a converted column is not a UUID.
 */
import pg from "pg";

const KEEP_TEXT = new Set(["audit_events.resource_id"]); // names a row in one of several tables (conformance exception)
const UUID_RE = "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$";
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_URL?.includes("neon.tech") ? { rejectUnauthorized: false } : undefined });
await client.connect();
const q = async (sql, params) => (await client.query(sql, params)).rows;

const cols = await q(`
  SELECT c.table_name AS t, c.column_name AS col
  FROM information_schema.columns c
  JOIN information_schema.tables tb ON tb.table_schema = c.table_schema AND tb.table_name = c.table_name AND tb.table_type = 'BASE TABLE'
  WHERE c.table_schema = 'public' AND c.data_type = 'character varying' AND c.character_maximum_length = 36
  ORDER BY c.table_name, c.ordinal_position`);
const fks = await q(`
  SELECT con.conname, cl.relname AS t, pg_get_constraintdef(con.oid) AS def,
         (SELECT array_agg(a.attname::text ORDER BY k.ord) FROM unnest(con.conkey) WITH ORDINALITY k(attnum, ord) JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = k.attnum) AS child_cols,
         pc.relname AS pt,
         (SELECT array_agg(a.attname::text ORDER BY k.ord) FROM unnest(con.confkey) WITH ORDINALITY k(attnum, ord) JOIN pg_attribute a ON a.attrelid = con.confrelid AND a.attnum = k.attnum) AS parent_cols
  FROM pg_constraint con JOIN pg_class cl ON cl.oid = con.conrelid JOIN pg_class pc ON pc.oid = con.confrelid
  JOIN pg_namespace n ON n.oid = cl.relnamespace AND n.nspname = 'public'
  WHERE con.contype = 'f' ORDER BY cl.relname, con.conname`);
const pks = await q(`
  SELECT cl.relname AS t, a.attname AS col FROM pg_constraint con JOIN pg_class cl ON cl.oid = con.conrelid
  JOIN pg_namespace n ON n.oid = cl.relnamespace AND n.nspname = 'public'
  JOIN LATERAL unnest(con.conkey) k(attnum) ON true JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = k.attnum
  WHERE con.contype = 'p'`);

const text = new Set(cols.map((c) => `${c.t}.${c.col}`));
const key = new Set(pks.map((p) => `${p.t}.${p.col}`));
for (const f of fks) {
  f.child_cols.forEach((c) => key.add(`${f.t}.${c}`));
  f.parent_cols.forEach((c) => key.add(`${f.pt}.${c}`));
}
const convert = new Set([...text].filter((k) => !KEEP_TEXT.has(k) && (/\.id$|_id$/.test(k) || key.has(k))));

const errors = [];
for (const f of fks) {
  f.child_cols.forEach((c, i) => {
    const a = convert.has(`${f.t}.${c}`), b = convert.has(`${f.pt}.${f.parent_cols[i]}`);
    if (a !== b) errors.push(`foreign key ${f.conname}: ${f.t}.${c} ${a ? "converts" : "stays"} but ${f.pt}.${f.parent_cols[i]} ${b ? "converts" : "stays"}`);
  });
}
for (const k of convert) {
  const [t, col] = k.split(".");
  const [{ n }] = await q(`SELECT count(*)::int AS n FROM "${t}" WHERE "${col}" IS NOT NULL AND "${col}" !~* '${UUID_RE}'`);
  if (n) errors.push(`${k}: ${n} values are not UUIDs`);
}
const defaults = await q(`SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public' AND data_type = 'character varying' AND column_default IS NOT NULL AND character_maximum_length = 36`);
for (const d of defaults) if (convert.has(`${d.table_name}.${d.column_name}`)) errors.push(`${d.table_name}.${d.column_name} has a default`);
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }

// views in dependency order
const views = await q(`SELECT c.oid, c.relname, pg_get_viewdef(c.oid, true) AS def, obj_description(c.oid, 'pg_class') AS comment, c.reloptions FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public' WHERE c.relkind = 'v'`);
const deps = await q(`
  SELECT DISTINCT dv.relname AS view, sv.relname AS needs
  FROM pg_depend d JOIN pg_rewrite r ON r.oid = d.objid JOIN pg_class dv ON dv.oid = r.ev_class AND dv.relkind = 'v'
  JOIN pg_class sv ON sv.oid = d.refobjid AND sv.relkind = 'v' AND sv.oid <> dv.oid
  JOIN pg_namespace n ON n.oid = dv.relnamespace AND n.nspname = 'public'`);
const ordered = [];
const done = new Set();
const byName = new Map(views.map((v) => [v.relname, v]));
const visit = (name) => {
  if (done.has(name) || !byName.has(name)) return;
  done.add(name);
  deps.filter((d) => d.view === name).forEach((d) => visit(d.needs));
  ordered.push(byName.get(name));
};
views.map((v) => v.relname).sort().forEach(visit);

const byTable = new Map();
for (const k of [...convert].sort()) { const [t, col] = k.split("."); (byTable.get(t) ?? byTable.set(t, []).get(t)).push(col); }
const touched = fks.filter((f) => f.child_cols.some((c) => convert.has(`${f.t}.${c}`)));

const out = [];
out.push(`-- M4: UUID keys (generated by scripts/generate-uuid-migration.mjs; do not edit by hand).`);
out.push(`-- ${convert.size} columns in ${byTable.size} tables become UUID. Foreign keys (${touched.length}) and views (${ordered.length}) are dropped and recreated unchanged.`);
out.push(`-- audit_events.resource_id stays text: it names a row in one of several tables (registered conformance exception).`);
out.push("");
for (const v of [...ordered].reverse()) out.push(`DROP VIEW IF EXISTS ${v.relname};`);
out.push("");
for (const f of touched) out.push(`ALTER TABLE ${f.t} DROP CONSTRAINT ${f.conname};`);
out.push("");
for (const [t, list] of byTable) out.push(`ALTER TABLE ${t}\n${list.map((c) => `  ALTER COLUMN ${c} TYPE UUID USING ${c}::uuid`).join(",\n")};`);
out.push("");
for (const f of touched) out.push(`ALTER TABLE ${f.t} ADD CONSTRAINT ${f.conname} ${f.def};`);
out.push("");
for (const v of ordered) {
  const opts = v.reloptions?.length ? ` WITH (${v.reloptions.join(", ")})` : "";
  out.push(`CREATE VIEW ${v.relname}${opts} AS\n${v.def.trim().replace(/;$/, "")};`);
  if (v.comment) out.push(`COMMENT ON VIEW ${v.relname} IS '${v.comment.replace(/'/g, "''")}';`);
}
console.log(out.join("\n"));
await client.end();
