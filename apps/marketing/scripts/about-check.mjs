// About page must carry the PRD appendix story (owner notes), without Villager republication.
// Run after `next build`. Self-test: a page missing a required string must fail.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const REQUIRED = [
  "Why Buffr Sandbox exists",
  "It started with a frustration.",
  "NayaOne",
  "Pecan AI",
  "regulatory and policy sludge",
  "independent research",
  "Financial Conduct Authority",
  "FCA — synthetic first",
  "MAS — interfaces and speed",
  "Crypto is not the headline",
  "digital-assets and crypto focus",
  "Not a crypto sandbox",
  "customer retention and campaign response",
  "Digital public infrastructure",
  "Electronic Transactions Act",
  "Namclear",
  "NISS",
  "SADC-RTGS",
  "Revenue chain",
  "Governed workspaces",
  "Evidence packs hold the result",
  "Data and open banking",
  "Build and revenue surfaces",
  "National Payment System Vision and Strategy 2030",
  "Bank of Namibia",
  "NAMFISA",
  "CRAN",
  "Instant Payments Namibia",
  "44.4 percent",
  "Harnessing ICT for Inclusive Growth",
  "Future of Jobs Report 2025",
  "170 million",
  "39 percent",
  "regional or continental sandbox",
  "Start with a real question.",
];

const FORBIDDEN = ["Abraham Eita", "The Villager", "draft 2.3", "No supervisor pilot has started"];

const decode = (s) =>
  s
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");

export function missing(html, required) {
  const text = decode(html);
  return required.filter((t) => !text.includes(t));
}

export function forbiddenHits(html, forbidden) {
  const text = decode(html);
  return forbidden.filter((t) => text.includes(t));
}

const sample = `<p>${REQUIRED.join("</p><p>")}</p>`;
const badRequired = [...REQUIRED, "A heading which is not on the page."];
if (missing("<p>nothing</p>", REQUIRED).length === 0 || missing(decode(sample), badRequired).length === 0) {
  process.stderr.write(`about-check: self-test failed\n`);
  process.exit(2);
}
if (forbiddenHits(`<p>${FORBIDDEN[0]}</p>`, FORBIDDEN).length === 0) {
  process.stderr.write(`about-check: self-test failed on forbidden\n`);
  process.exit(2);
}

const dist = process.env.MARKETING_DIST_DIR || ".next";
const file = join(dist, "server/app/about.html");
if (!existsSync(file)) {
  process.stderr.write(`about-check: ${file} not found; build first\n`);
  process.exit(2);
}
const html = readFileSync(file, "utf8");
const gone = missing(html, REQUIRED);
const bad = forbiddenHits(html, FORBIDDEN);
if (gone.length) {
  process.stderr.write(`about-check: ${gone.length} of ${REQUIRED.length} parts missing, first: ${gone[0].slice(0, 80)}\n`);
  process.exit(1);
}
if (bad.length) {
  process.stderr.write(`about-check: forbidden content present: ${bad[0]}\n`);
  process.exit(1);
}
process.stdout.write(`about-check: PRD About story present (${REQUIRED.length} required strings, defensive/Villager absent) (spec all)\n`);
