// Generates the G-052 corpus migration from scripts/reglens-corpus-spec.mjs and proves every excerpt is an
// exact substring of its source (whitespace normalised). Usage:
//   node scripts/reglens-corpus-ingest.mjs --check            verify only, print each excerpt length
//   node scripts/reglens-corpus-ingest.mjs > db/migrations/NNNN_reglens_corpus_g052_sources.sql
//   node scripts/reglens-corpus-ingest.mjs --migration=0190 > db/migrations/0190_reglens_corpus_....sql   emit only the spec entries tagged migration: "0190" (untagged entries belong to 0170)
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { instruments, preamble } from "./reglens-corpus-spec.mjs";

const ORG = "a0000000-0000-4000-8000-000000000001";
const NS = Buffer.from("7f1c2a64e9b04d3f8a51c0de6b92a417", "hex");
const norm = (s) => s.replace(/\s+/g, " ");
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
const q = (s) => (s === null || s === undefined ? "NULL" : `'${String(s).replace(/'/g, "''")}'`);
function uuid5(name) {
  const h = createHash("sha1").update(NS).update(name).digest();
  h[6] = (h[6] & 0x0f) | 0x50; h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString("hex");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}
const SENTENCE_END = /\.(?= (\(\d+\)|[A-Z]|\d+\.\d))/;
export function excerpt(text, p) {
  let from = 0;
  if (p.after) { from = text.indexOf(norm(p.after)); if (from < 0) throw new Error(`${p.code}: after-anchor not found`); }
  const start = text.indexOf(norm(p.start), from);
  if (start < 0) throw new Error(`${p.code}: start not found: ${p.start}`);
  const max = p.max ?? 700;
  let end;
  if (p.endBefore) {
    const e = text.indexOf(norm(p.endBefore), start);
    if (e < 0) throw new Error(`${p.code}: endBefore not found`);
    end = e;
  } else if (p.end) {
    const e = text.indexOf(norm(p.end), start);
    if (e < 0) throw new Error(`${p.code}: end not found: ${p.end}`);
    end = e + norm(p.end).length;
  } else {
    const window = text.slice(start, start + max);
    const m = SENTENCE_END.exec(window.slice(40));
    end = m ? start + 40 + m.index + 1 : start + window.lastIndexOf(" ");
  }
  const out = text.slice(start, end).trim();
  if (out.length > Math.max(max, 1500)) throw new Error(`${p.code}: excerpt ${out.length} chars exceeds cap`);
  if (!text.includes(out)) throw new Error(`${p.code}: excerpt is not a substring`);
  return out;
}

const checkOnly = process.argv.includes("--check");
const target = (process.argv.find((a) => a.startsWith("--migration=")) ?? "--migration=0170").slice(12);
const selected = (inst) => (inst.migration ?? "0170") === target;
const sql = preamble[target] ? [preamble[target]] : [];
const seen = new Set();
for (const inst of instruments) {
  const text = norm(readFileSync(inst.text, "utf8"));
  const iid = inst.existing ? `(SELECT id FROM reglens_instruments WHERE code = ${q(inst.code)} AND deleted_at IS NULL)` : q(uuid5("instrument:" + inst.code));
  if (!inst.existing && selected(inst)) {
    sql.push(`INSERT INTO reglens_instruments (id, org_id, code, title, issuer_code, instrument_type_code, gazette_reference, effective_date, in_force, source_file_sha256, note) VALUES\n    (${iid}, '${ORG}', ${q(inst.code)}, ${q(inst.title)}, ${q(inst.issuer)}, ${q(inst.type)}, ${q(inst.gazette)}, ${q(inst.effective)}, true, '${sha(inst.file)}', ${q(inst.note)})\nON CONFLICT (id) DO NOTHING;`);
  }
  const fixes = [];
  const allRows = inst.provisions.map((p) => {
    if (seen.has(p.code)) throw new Error(`duplicate citation ${p.code}`);
    seen.add(p.code);
    const ex = excerpt(text, p);
    if (checkOnly) console.log(`${p.code}\t${ex.length}\t${ex.slice(0, 90)} ... ${ex.slice(-50)}`);
    if (p.fix) { fixes.push(`UPDATE reglens_provisions SET verbatim_excerpt = ${q(ex)} WHERE citation_code = ${q(p.code)} AND instrument_id = ${iid} AND deleted_at IS NULL AND verbatim_excerpt IS DISTINCT FROM ${q(ex)};`); return null; }
    return `    (${q(uuid5("provision:" + p.code))}, '${ORG}', ${iid}, ${q(p.code)}, ${q(p.ref)}, ${q(p.summary)}, ${q(ex)})`;
  });
  if (inst.setNote && selected(inst)) sql.push(`UPDATE reglens_instruments SET note = ${q(inst.setNote)}, updated_at = now() WHERE code = ${q(inst.code)} AND deleted_at IS NULL;`);
  const rows = allRows.filter(Boolean);
  if (selected(inst)) sql.push(...fixes);
  if (rows.length > 0 && selected(inst)) sql.push(`INSERT INTO reglens_provisions (id, org_id, instrument_id, citation_code, provision_ref, summary, verbatim_excerpt) VALUES\n${rows.join(",\n")}\nON CONFLICT (id) DO NOTHING;`);
}
const known = new Set(seen);
for (const inst of instruments.filter(selected)) for (const [domain, code, ...cites] of inst.links ?? []) {
  for (const c of cites) if (!known.has(c) && !/^(PSD-12-12-2-two-factor|NAMFISA-SANDBOX-stage7-exit)$/.test(c)) throw new Error(`${domain}.${code}: unknown citation ${c}`);
  const meta = cites.length === 1 ? { corpus_citation: cites[0] } : { corpus_citations: cites };
  sql.push(`UPDATE type_definition SET metadata = metadata || ${q(JSON.stringify(meta))}::jsonb, updated_at = now() WHERE active = true AND domain = ${q(domain)} AND code = ${q(code)};`);
}
if (!checkOnly) {
  const head = `-- RegLens corpus (G-052): sources found on disk and read from the files named in docs/reference/sources, seeded verbatim.\n-- Generated by scripts/reglens-corpus-ingest.mjs from scripts/reglens-corpus-spec.mjs; every excerpt is an exact substring of its source (whitespace normalised).\n-- Rollback: soft-delete the new instruments and provisions; remove the corpus_citation and corpus_citations keys from the linked type_definition rows. Config and corpus only.\n`;
  process.stdout.write(head + sql.join("\n") + "\n");
}
