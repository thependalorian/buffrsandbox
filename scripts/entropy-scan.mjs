// High-entropy token scan over tracked and untracked source (G-028). Prints file:line and entropy, never the value.
//   node scripts/entropy-scan.mjs        exit 1 if a candidate is found
import { execSync } from "node:child_process";
import fs from "node:fs";

const MIN_LEN = 32;
const MIN_BITS = 4.4;
const SKIP = /\.(pdf|png|jpe?g|ico|docx|woff2?|svg|map)$|(^|\/)(package-lock\.json|docs\/audits\/schema-inventory\.json)$|^docs\/reference\/|^db\/target\/|\.sql$/;
const ALLOW = /sha256|sha-256|hash|digest|integrity|uuid|[0-9a-f]{64}|base64url|example|placeholder/i;

function entropy(s) {
  const n = new Map();
  for (const c of s) n.set(c, (n.get(c) || 0) + 1);
  let h = 0;
  for (const v of n.values()) h -= (v / s.length) * Math.log2(v / s.length);
  return h;
}

const files = execSync("git ls-files --cached --others --exclude-standard", { encoding: "utf8" }).split("\n").filter(Boolean);
const found = [];
for (const f of files) {
  if (SKIP.test(f) || !fs.existsSync(f)) continue;
  let text;
  try { text = fs.readFileSync(f, "utf8"); } catch { continue; }
  text.split("\n").forEach((line, i) => {
    if (ALLOW.test(line)) return;
    for (const m of line.matchAll(/[A-Za-z0-9+/_=-]{32,}/g)) {
      const t = m[0];
      if (t.length < MIN_LEN || /^[a-z]+([-_][a-z]+)+$/i.test(t) || /(.)\1{6}/.test(t)) continue;
      if (/\//.test(t) && /^[./A-Za-z0-9_-]+$/.test(t) && t.split("/").length > 2) continue;
      if (!/[a-z]/.test(t) || !/[A-Z]/.test(t) || !/[0-9]/.test(t)) continue; // a secret mixes cases and digits; filenames, identifiers and alphabets do not
      if ((t.match(/-/g) || []).length >= 3) continue; // hyphenated file names and slugs
      const h = entropy(t);
      if (h >= MIN_BITS) found.push(`${f}:${i + 1} entropy=${h.toFixed(2)} length=${t.length}`);
    }
  });
}
found.forEach((x) => console.log(x));
console.log(found.length ? `FAIL: ${found.length} high-entropy candidates` : "ok: no high-entropy token candidates");
process.exit(found.length ? 1 : 0);
