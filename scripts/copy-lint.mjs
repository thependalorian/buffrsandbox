// Writing-standard guard over every copy module (WR-24): banned words, semicolons and em dashes in prose.
// Prose strings are the double-quoted literals longer than 12 characters that hold a space.
// Usage: node scripts/copy-lint.mjs   (self-test and mutation proof run first; exits 1 on any violation)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
// Characters built from code points so this file never contains them.
const EM = String.fromCodePoint(0x2014);
const BANNED = ["can", "may", "just", "that", "could", "actually", "should", "would", "might", "simply", "really", "very", "perhaps", "possibly", "probably", "likely", "basically", "quite"];
const WORDS = new RegExp(`\\b(${BANNED.join("|")})\\b`, "i");

/** Every copy module: the marketing copy folder and the console copy file. */
export function targets() {
  const dir = path.join(ROOT, "apps/marketing/lib/copy");
  return [...fs.readdirSync(dir).filter((n) => n.endsWith(".ts")).map((n) => path.join(dir, n)), path.join(ROOT, "apps/web/lib/copy.ts")];
}

/** The violations in one source text, as `line: reason: start of the string`. */
export function violations(source) {
  const out = [];
  source.split("\n").forEach((line, i) => {
    for (const m of line.matchAll(/"((?:[^"\\]|\\.)*)"/g)) {
      const text = m[1];
      if (text.length < 13 || !text.includes(" ")) continue;
      const word = text.match(WORDS);
      if (word) out.push(`${i + 1}: banned word "${word[1]}": ${text.slice(0, 60)}`);
      if (text.includes(";")) out.push(`${i + 1}: semicolon: ${text.slice(0, 60)}`);
      if (text.includes(EM)) out.push(`${i + 1}: em dash: ${text.slice(0, 60)}`);
    }
  });
  return out;
}

/** The guard flags each kind of fault, passes clean text, and (mutation proof) flags one bad line injected into a copy of every real target. */
function selfTest() {
  const bad = [`x: "This is a sentence that breaks it",`, `x: "Clean text; with semicolon here",`, `x: "Em ${EM} dash sentence here",`];
  for (const b of bad) if (!violations(b).length) throw new Error(`self-test: guard missed ${b}`);
  if (violations(`x: "Clean sentence with plain words.",`).length) throw new Error("self-test: false positive");
  for (const file of targets()) {
    const real = fs.readFileSync(file, "utf8");
    const before = violations(real).length;
    const after = violations(`${real}\n  x: "This sentence could break the rule",\n`).length;
    if (after !== before + 1) throw new Error(`self-test: injecting one bad line into ${path.basename(file)} did not add exactly one violation`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  selfTest();
  let count = 0;
  for (const file of targets()) {
    for (const v of violations(fs.readFileSync(file, "utf8"))) {
      count += 1;
      process.stdout.write(`${path.relative(ROOT, file)}:${v}\n`);
    }
  }
  process.stdout.write(`copy-lint: ${count} violations across ${targets().length} copy modules (spec 0)\n`);
  process.exit(count ? 1 : 0);
}
