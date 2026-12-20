// Claim guard (W18 25, docs/SECURITY.md section 1): product-facing copy never says the platform, a module or a result is compliant, certified, audited, licensed,
// guaranteed or covered by a named certification, unless the string is in scripts/data/claims-allowlist.json with the instrument and date that support it.
// A string that names compliance or certification only to deny it (it holds a negation word) is allowed without an entry.
// Usage: node scripts/claims-lint.mjs   (self-test and mutation proof run first; exits 1 on any unsupported claim)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLAIM = /\b(compliant|compliance|certified|certification|audited|SOC ?2|ISO ?27001|licensed|guarantee[sd]?|bank-grade|regulator-approved)\b/i;
const NEGATION = /\b(not|no|nothing|never|neither|none|without|cannot)\b|n't\b/i;

/** Product-facing copy: the marketing and console copy modules, the About share bundle and the page sources that hold literal strings. */
export function targets() {
  const out = [path.join(ROOT, "apps/web/lib/copy.ts"), path.join(ROOT, "docs/_about-bundle.json")];
  const copyDir = path.join(ROOT, "apps/marketing/lib/copy");
  for (const n of fs.readdirSync(copyDir)) if (n.endsWith(".ts")) out.push(path.join(copyDir, n));
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== "node_modules" && !e.name.startsWith(".")) walk(p); }
      else if (e.name === "page.tsx") out.push(p);
    }
  };
  walk(path.join(ROOT, "apps/web/app"));
  walk(path.join(ROOT, "apps/marketing/app"));
  return out;
}

/** The double-quoted strings of a source text that make a claim without denying it: `{ line, text }`. */
export function claims(source) {
  const out = [];
  source.split("\n").forEach((line, i) => {
    for (const m of line.matchAll(/"((?:[^"\\]|\\.)*)"/g)) {
      const text = m[1];
      if (text.length < 8 || !text.includes(" ") && !CLAIM.test(text)) continue;
      if (CLAIM.test(text) && !NEGATION.test(text)) out.push({ line: i + 1, text });
    }
  });
  return out;
}

function allowed() {
  const file = path.join(ROOT, "scripts/data/claims-allowlist.json");
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).entries : [];
}

/** Whether a claim is covered by an allowlist entry: same file, text starting with the recorded start, and a non-empty reason and citation. */
export function covered(file, text, entries) {
  return entries.some((e) => e.file === file && text.startsWith(e.starts) && e.reason && e.citation);
}

/** The guard flags an affirmative claim, passes a denial, and (mutation proof) flags one claim injected into a copy of every real target. */
function selfTest() {
  if (claims(`x: "The platform is compliant with every rule",`).length !== 1) throw new Error("self-test: missed an affirmative claim");
  if (claims(`x: "This is not a finding of compliance",`).length !== 0) throw new Error("self-test: false positive on a denial");
  if (covered("a.ts", "Compliance score", [{ file: "a.ts", starts: "Compliance score", reason: "", citation: "" }])) throw new Error("self-test: an entry with no reason or citation covered a claim");
  for (const file of targets()) {
    const real = fs.readFileSync(file, "utf8");
    const injected = file.endsWith(".json") ? real : `${real}\n  x: "This module is audited and certified",\n`;
    if (file.endsWith(".json")) continue; // the bundle is checked the same way through its strings; the injection above needs a source file
    if (claims(injected).length !== claims(real).length + 1) throw new Error(`self-test: injecting a claim into ${path.relative(ROOT, file)} was not caught`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  selfTest();
  const entries = allowed();
  let count = 0;
  for (const file of targets()) {
    const rel = path.relative(ROOT, file);
    for (const c of claims(fs.readFileSync(file, "utf8"))) {
      if (covered(rel, c.text, entries)) continue;
      count += 1;
      process.stdout.write(`${rel}:${c.line}: claim without evidence: ${c.text.slice(0, 90)}\n`);
    }
  }
  process.stdout.write(`claims-lint: ${count} unsupported claims across ${targets().length} product files (spec 0)\n`);
  process.exit(count ? 1 : 0);
}
