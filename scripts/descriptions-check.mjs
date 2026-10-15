// Gate for gap G-027: every table in the schema inventory has an authored description (or is a status log, which has one rule),
// every column key in db/descriptions/columns.txt names a real column, and no description is empty or a stub.
// Usage: node scripts/descriptions-check.mjs   (exit 1 on any problem)
import { loadInventory, mapTable, targetNames } from "./lib/target-rules.mjs";
import { tableSentence, tableTexts, columnTexts } from "./lib/descriptions.mjs";

const inv = loadInventory();
const problems = [];
// Live names plus the names renames will give them; the target schema is described under both.
const names = new Set(inv.flatMap((t) => [t.table, ...targetNames(mapTable(t.table))]));
for (const t of inv) if (!tableSentence(t.table)) problems.push(`table ${t.table}: no description in db/descriptions/tables.txt`);
for (const k of tableTexts.keys()) if (!names.has(k)) problems.push(`tables.txt: ${k} is not a table`);
const cols = new Set(inv.flatMap((t) => targetNames(mapTable(t.table)).concat(t.table).flatMap((n) => t.columns.map((c) => `${n}.${c.name}`))));
for (const k of columnTexts.keys()) if (!cols.has(k)) problems.push(`columns.txt: ${k} is not a column`);
for (const [k, v] of [...tableTexts, ...columnTexts]) {
  if (v.trim().length < 12) problems.push(`${k}: description too short`);
  if (/\b(TODO|TBD|lorem)\b/i.test(v)) problems.push(`${k}: placeholder text`);
}
for (const [k, v] of tableTexts) if (!/[.]$/.test(v)) problems.push(`${k}: a table description is a full sentence ending in a full stop`);
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`ok: ${inv.length} tables described, ${columnTexts.size} authored column descriptions`);
