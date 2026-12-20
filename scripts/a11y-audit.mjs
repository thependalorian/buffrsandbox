// Accessibility gate (G-004). Runs axe-core on the real prerendered HTML of every static page in apps/web (Next writes it to
// .next/server/app during `next build`), inside jsdom. jsdom has no layout, so the colour-contrast and other layout-dependent rules cannot run here;
// they need a real browser and are listed under "not covered". Everything else (names, labels, landmarks, headings, ARIA, alt text, language, tables)
// runs. The ratchet: violations per page may fall below db/audits/a11y-baseline.json and may never rise above it.
// Usage: node scripts/a11y-audit.mjs [--update] [--root <dir>]   (builds the apps first when no output exists)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.argv.includes("--root") ? process.argv[process.argv.indexOf("--root") + 1] : path.join(here, ".."));
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
export const NOT_COVERED = ["color-contrast", "color-contrast-enhanced", "link-in-text-block", "scrollable-region-focusable", "target-size"];
const APPS = ["web", "marketing"];

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

export function pages(appRoot, dist = ".next") {
  const base = path.join(appRoot, dist, "server/app");
  return walk(base).filter((f) => f.endsWith(".html") && !f.endsWith("_not-found.html")).map((f) => ({ file: f, id: path.relative(base, f).replace(/\.html$/, "") }));
}

/** Violations for one HTML document: [{ id, impact, nodes }] with the colour and layout rules switched off. */
export async function audit(html) {
  const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true });
  dom.window.eval(AXE);
  const rules = Object.fromEntries(NOT_COVERED.map((r) => [r, { enabled: false }]));
  const res = await dom.window.axe.run(dom.window.document, { rules, resultTypes: ["violations"] });
  dom.window.close();
  // Array.from copies out of the jsdom realm so callers get ordinary arrays.
  return Array.from(res.violations, (v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const update = process.argv.includes("--update");
  const baselineFile = path.join(root, "db/audits/a11y-baseline.json");
  const baseline = fs.existsSync(baselineFile) ? JSON.parse(fs.readFileSync(baselineFile, "utf8")) : { pages: {} };
  const found = {};
  for (const app of APPS) {
    const appRoot = path.join(root, "apps", app);
    if (!pages(appRoot).length) execFileSync("npx", ["next", "build"], { cwd: appRoot, stdio: "inherit" });
    if (app === "web") {
      // The console is behind a sign-in gate, so its default build holds only the gate. Audit that gate state once, and audit every
      // page's own content from a build with the demo flag, which renders the pages without the gate.
      const gate = pages(appRoot).find((p) => p.id === "index");
      if (gate) found["web-gate/index"] = Object.fromEntries((await audit(fs.readFileSync(gate.file, "utf8"))).map((x) => [x.id, x.nodes]));
      if (!pages(appRoot, ".next-a11y").length) {
        execFileSync("npx", ["next", "build"], { cwd: appRoot, stdio: "inherit", env: { ...process.env, NEXT_PUBLIC_DEMO_PERSONAS: "true", WEB_DIST_DIR: ".next-a11y" } });
      }
      for (const p of pages(appRoot, ".next-a11y")) {
        const v = await audit(fs.readFileSync(p.file, "utf8"));
        found[`web/${p.id}`] = Object.fromEntries(v.map((x) => [x.id, x.nodes]));
      }
      continue;
    }
    for (const p of pages(appRoot)) {
      const v = await audit(fs.readFileSync(p.file, "utf8"));
      found[`${app}/${p.id}`] = Object.fromEntries(v.map((x) => [x.id, x.nodes]));
    }
  }
  const total = Object.values(found).reduce((n, o) => n + Object.values(o).reduce((a, b) => a + b, 0), 0);
  if (update) {
    fs.writeFileSync(baselineFile, JSON.stringify({ notCovered: NOT_COVERED, pages: found }, null, 2) + "\n");
    process.stdout.write(`a11y baseline written: ${Object.keys(found).length} pages, ${total} violating nodes\n`);
    process.exit(0);
  }
  const worse = [];
  for (const [page, rules] of Object.entries(found)) for (const [rule, n] of Object.entries(rules)) {
    const was = baseline.pages?.[page]?.[rule] ?? 0;
    if (n > was) worse.push(`${page}: ${rule} ${was} -> ${n}`);
  }
  if (worse.length) { process.stderr.write(`guard:a11y failed, ${worse.length} regression(s):\n${worse.join("\n")}\n`); process.exit(1); }
  process.stdout.write(`guard:a11y ok: ${Object.keys(found).length} pages, ${total} violating nodes (baseline may only fall); not covered without a browser: ${NOT_COVERED.join(", ")}\n`);
}
