// High-entropy token scan over tracked and untracked source (G-028). Prints file:line and entropy, never the value.
//   node scripts/entropy-scan.mjs              exit 1 if a candidate is found
// Pattern secret scan still covers every path; entropy skips crawl mirrors (tracking URLs / URL-encoded stems).
import { execSync } from "node:child_process";
import fs from "node:fs";

const MIN_LEN = 32;
const MIN_BITS = 4.4;
const SKIP =
  /\.(pdf|png|jpe?g|ico|docx|woff2?|svg|map|pyc)$|(^|\/)(__pycache__|package-lock\.json|docs\/audits\/schema-inventory\.json)(\/|$)|^docs\/reference\/|^db\/target\/|\.sql$|docs\/institutions\/[^/]+\/source_consumed\//;
const ALLOW = /sha256|sha-256|hash|digest|integrity|uuid|[0-9a-f]{64}|base64url|example|placeholder/i;
/** Crawl stems and asset names look random; they are not secrets. */
const FILENAMEISH = /\.(md|pdf|aspx?|html?|json|csv|txt|xml|ya?ml)$/i;

export function entropy(s) {
  const n = new Map();
  for (const c of s) n.set(c, (n.get(c) || 0) + 1);
  let h = 0;
  for (const v of n.values()) h -= (v / s.length) * Math.log2(v / s.length);
  return h;
}

/** Return true when the token is a secret candidate (caller still prints path, never the value). */
export function isSecretCandidate(token) {
  const t = token;
  if (t.length < MIN_LEN || ALLOW.test(t) || FILENAMEISH.test(t)) return false;
  if (/^[a-z]+([-_][a-z]+)+$/i.test(t) || /(.)\1{6}/.test(t)) return false;
  if (/\//.test(t) && /^[./A-Za-z0-9_-]+$/.test(t) && t.split("/").length > 2) return false;
  // a secret mixes cases and digits; filenames, identifiers and alphabets do not
  if (!/[a-z]/.test(t) || !/[A-Z]/.test(t) || !/[0-9]/.test(t)) return false;
  if ((t.match(/-/g) || []).length >= 3) return false; // hyphenated file names and slugs
  // crawl stems: d001__…_WEB / static_file__Namibia__…
  if (/^d\d{3}__/.test(t) || /__[A-Za-z0-9]+__/.test(t)) return false;
  // ad/analytics query fragments commonly land in HTML crawls
  if (/^(gtm=|dc_random=|dc_pre=)/.test(t)) return false;
  return entropy(t) >= MIN_BITS;
}

function main() {
  const files = execSync("git ls-files --cached --others --exclude-standard", { encoding: "utf8" }).split("\n").filter(Boolean);
  const found = [];
  for (const f of files) {
    if (SKIP.test(f) || !fs.existsSync(f)) continue;
    let text;
    try { text = fs.readFileSync(f, "utf8"); } catch { continue; }
    text.split("\n").forEach((line, i) => {
      if (ALLOW.test(line)) return;
      for (const m of line.matchAll(/[A-Za-z0-9+/_=-]{32,}/g)) {
        if (isSecretCandidate(m[0])) found.push(`${f}:${i + 1} entropy=${entropy(m[0]).toFixed(2)} length=${m[0].length}`);
      }
    });
  }
  found.forEach((x) => console.log(x));
  console.log(found.length ? `FAIL: ${found.length} high-entropy candidates` : "ok: no high-entropy token candidates");
  process.exit(found.length ? 1 : 0);
}

const isEntry = process.argv[1] && /entropy-scan\.mjs$/.test(process.argv[1].replaceAll("\\", "/"));
if (isEntry) main();
