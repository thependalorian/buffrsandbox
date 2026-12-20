// Contrast report for the real foreground/background token pairs in brand/tokens.css (WCAG 2.2 AA: 4.5 text, 3 non-text).
// Usage: node scripts/contrast-report.mjs [--tokens <file>]   exit 1 when any pair is below its floor.
// Computed from the token file, so a changed token changes the result. Covers colour pairs only; layout rules (target size) need a browser.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export const PAIRS = [
  // [foreground token, background token, floor, use]
  ["buffr-black", "buffr-surface", 4.5, "body text on page surface"],
  ["buffr-black", "buffr-white", 4.5, "body text on panel"],
  ["buffr-muted", "buffr-surface", 4.5, "muted text on page surface"],
  ["buffr-muted", "buffr-white", 4.5, "muted text on panel"],
  ["buffr-muted", "buffr-surface-muted", 4.5, "muted text on muted wash"],
  ["buffr-muted", "buffr-sidebar", 4.5, "muted text on sidebar"],
  ["buffr-sandbox-blue", "buffr-white", 4.5, "link and action text on panel"],
  ["buffr-sandbox-blue", "buffr-surface", 4.5, "link text on page surface"],
  ["buffr-sandbox-blue", "buffr-blue-soft", 4.5, "active nav text"],
  ["buffr-white", "buffr-sandbox-blue", 4.5, "primary button label"],
  ["buffr-danger", "buffr-white", 4.5, "error text"],
  ["buffr-danger", "buffr-danger-soft", 4.5, "bad badge"],
  ["buffr-success", "buffr-success-soft", 4.5, "ok badge"],
  ["buffr-warning", "buffr-warning-soft", 4.5, "warn badge"],
  ["buffr-info", "buffr-info-soft", 4.5, "info callout"],
  ["buffr-code-fg", "buffr-code-bg", 4.5, "code block"],
  ["workspace-text", "workspace-void", 4.5, "workspace pane text"],
  ["workspace-text-muted", "workspace-void", 4.5, "workspace pane muted text"],
  ["workspace-text-muted", "workspace-void-raised", 4.5, "workspace raised pane muted text"],
  ["buffr-logo-descriptor", "buffr-surface", 4.5, "logo product text on page surface"],
  ["buffr-logo-descriptor", "buffr-white", 4.5, "logo product text on panel"],
  ["buffr-logo-descriptor-on-dark", "buffr-black", 4.5, "logo product text on Deep Ink"],
  ["buffr-control-border", "buffr-white", 3, "text field boundary on panel (non-text)"],
  ["buffr-control-border", "buffr-surface", 3, "text field boundary on page surface (non-text)"],
  ["buffr-sandbox-blue", "buffr-white", 3, "focus ring colour on panel (non-text)"],
  ["buffr-sandbox-blue", "buffr-surface", 3, "focus ring colour on page surface (non-text)"],
];

export function parseTokens(css) {
  const out = {};
  for (const m of css.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*[;]/g)) out[m[1]] = m[2];
  return out;
}

function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function ratio(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export function evaluate(css) {
  const t = parseTokens(css);
  return PAIRS.map(([fg, bg, floor, use]) => {
    if (!t[fg] || !t[bg]) return { fg, bg, floor, use, ratio: 0, pass: false, missing: true };
    const r = ratio(t[fg], t[bg]);
    return { fg, bg, floor, use, ratio: r, pass: r >= floor };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf("--tokens");
  const file = i > 0 ? process.argv[i + 1] : path.join(here, "../brand/tokens.css");
  const rows = evaluate(fs.readFileSync(file, "utf8"));
  for (const r of rows) process.stdout.write(`${r.pass ? "PASS" : "FAIL"}  ${r.ratio.toFixed(2).padStart(5)}  floor ${r.floor}  ${r.fg} on ${r.bg}  (${r.use})${r.missing ? " MISSING TOKEN" : ""}\n`);
  const bad = rows.filter((r) => !r.pass).length;
  process.stdout.write(`contrast: ${rows.length - bad}/${rows.length} pairs pass\n`);
  process.exit(bad ? 1 : 0);
}
