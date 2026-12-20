// Visual-richness guard: every <section> in <main> of each prerendered page holds at least one img, svg or figure.
// Usage: npm run build, then node scripts/section-richness.mjs. Exits 1 when a section is bare.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKIP = new Set();

/** Returns one row per section: the counts of img, svg and figure. */
export function richness(html) {
  const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? "";
  return [...main.matchAll(/<section[^>]*>([\s\S]*?)<\/section>/g)].map((m, i) => ({
    index: i + 1,
    heading: (m[1].match(/<h[12][^>]*>([\s\S]*?)<\/h[12]>/)?.[1] ?? "").replace(/<[^>]+>/g, "").slice(0, 40),
    img: (m[1].match(/<img\b/g) ?? []).length,
    svg: (m[1].match(/<svg\b/g) ?? []).length,
    figure: (m[1].match(/<figure\b/g) ?? []).length,
  }));
}

const bare = (row) => row.img + row.svg + row.figure === 0;

function selfTest() {
  const good = `<main><section><h2>A</h2><img src="x"></section></main>`;
  const bad = `<main><section><h2>A</h2><p>text</p></section></main>`;
  if (richness(good).some(bare)) throw new Error("self-test: false positive");
  if (!richness(bad).some(bare)) throw new Error("self-test: guard missed a bare section");
}

selfTest();
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", process.env.MARKETING_DIST_DIR ?? ".next", "server", "app");
const files = [];
const walk = (dir) => {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full);
    else if (name.endsWith(".html")) files.push(full);
  }
};
walk(root);
let failures = 0;
for (const file of files.sort()) {
  const route = path.relative(root, file).replace(/\.html$/, "") || "index";
  if (SKIP.has(path.basename(route)) || route.startsWith("_")) continue;
  const rows = richness(fs.readFileSync(file, "utf8"));
  if (!rows.length) continue;
  for (const row of rows) {
    const flag = bare(row) ? "BARE" : "ok";
    if (bare(row)) failures += 1;
    process.stdout.write(`${route}\t#${row.index}\timg ${row.img}\tsvg ${row.svg}\tfigure ${row.figure}\t${flag}\t${row.heading}\n`);
  }
}
process.stdout.write(`section-richness: ${failures} bare sections (spec 0)\n`);
process.exit(failures ? 1 : 0);
