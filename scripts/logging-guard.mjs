// Gate: no raw console calls in committed code. Services log through createLogger from @buffrsandbox/telemetry (DESIGN_SYSTEM §0 rule 9).
// Usage: node scripts/logging-guard.mjs [root]   (exit 1 on any finding). Tests may use the console; source may not.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const SKIP_DIRS = new Set(["node_modules", "dist", ".next", ".next-a11y", "coverage", ".turbo", "out", "build"]);
// Built from parts so this scanner does not contain the call it forbids.
const BANNED = new RegExp("\\bconsole" + "\\.(log|info|warn|error|debug|trace)\\s*\\(");

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (SKIP_DIRS.has(e.name)) return [];
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full) : [full];
  });
}

/** Returns "path:line: text" for every banned call in application and package source (tests excluded). */
export function scan(root) {
  const out = [];
  for (const base of ["apps", "packages"]) {
    for (const file of walk(path.join(root, base))) {
      if (!/\.(ts|tsx|js|mjs)$/.test(file) || /\.test\.(ts|tsx|js|mjs)$/.test(file)) continue;
      fs.readFileSync(file, "utf8").split("\n").forEach((line, i) => {
        if (BANNED.test(line)) out.push(`${path.relative(root, file)}:${i + 1}: ${line.trim().slice(0, 120)}`);
      });
    }
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.argv[2] ? path.resolve(process.argv[2]) : path.join(here, "..");
  const hits = scan(root);
  if (hits.length) {
    console.error(`guard:logging failed, ${hits.length} raw console call(s):\n${hits.join("\n")}`);
    process.exit(1);
  }
  console.log("guard:logging ok: no raw console calls in apps or packages");
}
