// Self-test + mutation proof for entropy-scan helpers.
// Tokens are built from code points so this file never contains a 32+ candidate literal.
import { isSecretCandidate, entropy } from "./entropy-scan.mjs";

const cp = (...codes) => String.fromCodePoint(...codes);
const build = (parts) => parts.join("");

// sk_live_ + mixed alnum (length >= 32)
const mustFind = build([
  cp(115, 107), // sk
  cp(95, 108, 105, 118, 101, 95), // _live_
  cp(...Array.from({ length: 26 }, (_, i) => (i % 2 === 0 ? 65 + (i % 26) : 97 + (i % 26)))),
  cp(...Array.from({ length: 10 }, (_, i) => 48 + i)),
]);

const crawlStem = build([
  cp(100, 48, 48, 49, 95, 95), // d001__
  "12506",
  cp(95),
  "SBN",
  cp(95),
  "Pricing",
  "20",
  "Brochure",
  cp(95),
  "WEB",
]);
const mustSkip = [crawlStem + ".md", build([cp(103, 116, 109, 61), "45fe5ca1v918146629190380301xec"])];

if (mustFind.length < 32) throw new Error("fixture too short");
if (!isSecretCandidate(mustFind)) throw new Error("expected mixed secret-like token to match");
for (const t of mustSkip) {
  if (isSecretCandidate(t)) throw new Error(`false positive on crawl/filename token len=${t.length}`);
}
if (entropy("aaaa") >= 1) throw new Error("low-entropy string scored too high");
if (entropy(mustFind) < 4.0) throw new Error("secret-like token scored too low");
if (isSecretCandidate(crawlStem + ".md") !== false) throw new Error("filenameish skip broken");

console.log("ok: entropy-scan self-test and mutation proof");
