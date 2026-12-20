// G-052: counts the sources configuration cites against the instruments the corpus holds.
//   DATABASE_URL=... node scripts/reglens-corpus-audit.mjs        print the table
//   DATABASE_URL=... node scripts/reglens-corpus-audit.mjs --check  exit 1 if a family expected in the corpus is missing
import pg from "pg";

// family: pattern over metadata.source (or the cited key); held: instrument code expected in the corpus, or null when the document is not on file.
const FAMILIES = [
  [/^Government Notice 265 of 2017/, "GN-265-2017"],
  [/^BoN FinTech Innovations Regulatory Framework, revised and signed 3 March 2026/, "BON-FINTECH-FRAMEWORK-2026"],
  [/^BoN FinTech Innovations Regulatory Framework/, "BON-FINTECH-FRAMEWORK-2022"],
  [/^Accreditation Regulations, GN 953/, "GN-953-2025"],
  [/^CRAN, Overview of Namibia's PKI/, "CRAN-PKI-OVERVIEW-2026"],
  [/^Financial Intelligence Act 13 of 2012/, "FIA-2012"],
  [/^Financial Intelligence Regulations/, "FIA-REG-2015"],
  [/^PSD-1 /, "PSD-1"], [/^PSD-8/, "PSD-8"], [/^PSD-12/, "PSD-12"], [/^PSD-13/, "PSD-13"],
  [/^NAMFISA Sandbox Guidance Note, Stage 7/, "NAMFISA-SANDBOX-GN"],
  [/^Payment System Notice No\. 2/, "PSN-2-2025"],
  [/^(ValueAdded|Value-Added) Tax Act/, "VAT-2000"],
  [/^Electronic Transactions Act 4 of 2019/, "ETA-2019"],
  [/^NAMFISA Regulatory Sandbox Guidance Note: Microlending/, "NAMFISA-SANDBOX-GN"],
  [/^CRAN, Regulatory sandboxes: unlocking/, "CRAN-SANDBOX-ANNOUNCEMENT-2026"],
  [/^NamRA Annual Report 2023\/4/, "NAMRA-AR-2023-4"],
  [/^NamRA Strategic Plan 2021 to 2026/, "NAMRA-SP-2021-2026"],
  [/^Owner confirmation 2026-11-04; Government Notice 182/, null],
  [/^EDICOM/, null],
];

const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const held = new Set((await c.query(`SELECT code FROM reglens_instruments WHERE deleted_at IS NULL`)).rows.map((r) => r.code));
const prov = (await c.query(`SELECT count(*)::int AS n FROM reglens_provisions WHERE deleted_at IS NULL`)).rows[0].n;
const rows = (await c.query(`SELECT metadata->>'source' AS source, metadata->>'psd' AS psd, metadata->>'psdir' AS psdir FROM type_definition WHERE active AND (metadata ? 'source' OR metadata ? 'psd' OR metadata ? 'psdir')`)).rows;
const tally = new Map();
const bump = (name, code) => { const t = tally.get(name) ?? { code, rows: 0 }; t.rows++; tally.set(name, t); };
for (const r of rows) {
  const fam = r.source ? FAMILIES.find(([re]) => re.test(r.source)) : null;
  if (fam) bump(fam[1] ?? r.source.replace(/^(NamRA Annual Report 2023\/4|NamRA Strategic Plan 2021 to 2026|EDICOM).*$/, "$1").slice(0, 70), fam[1]);
  else if (r.psd || r.psdir) { const k = r.psd || r.psdir; bump(k, held.has(k) ? k : null); }
}
// Documents the owner must supply: rows each one blocks (a row citing several documents counts once under each).
const OWNER_DOCUMENTS = [
  ["PSD-10 (Government Gazette 8816)", /^PSD-10$/],
  ["PSDIR-10", /^PSDIR-10$/],
  ["EDICOM 'e-Invoicing in Namibia: Status and Timeline'", /EDICOM/],
  ["DDD Invoices page 'e-invoicing in Namibia'", /DDD Invoices/],
  ["VATupdate briefing of 27 April 2026", /VATupdate briefing/],
];
for (const [name, re] of OWNER_DOCUMENTS) console.log(`owner document  ${String(rows.filter((r) => [r.source, r.psd, r.psdir].some((v) => v && re.test(v))).length).padStart(3)} rows  ${name}`);
let missing = 0; let unexpected = 0;
for (const [name, t] of [...tally].sort()) {
  const isHeld = t.code !== null && held.has(t.code);
  if (!isHeld) missing++;
  if (t.code !== null && !isHeld) unexpected++;
  console.log(`${isHeld ? "held   " : "MISSING"}  ${String(t.rows).padStart(3)} rows  ${name}${t.code === null ? "  (no instrument: document not on file or not ingested)" : ""}`);
}
console.log(`instruments held: ${held.size}; provisions held: ${prov}; cited source families: ${tally.size}; cited but not held: ${missing}; expected-held but missing: ${unexpected}`);
await c.end();
if (process.argv.includes("--check") && unexpected > 0) process.exit(1);
