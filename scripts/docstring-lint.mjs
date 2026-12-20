// Docstring guard for the public surface (DOC-10): every exported function, class or constant in packages/*/src has a JSDoc block right above it.
// Usage: node scripts/docstring-lint.mjs   (self-test and mutation proof run first; exits 1 on any missing docstring)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPORT = /^export (async )?(function|class|const [A-Za-z_][A-Za-z0-9_]* *[=:])/;

/** The 1-based lines of exported units whose previous non-blank line does not end a JSDoc block. */
export function missing(source) {
  const lines = source.split("\n");
  const out = [];
  lines.forEach((line, i) => {
    if (!EXPORT.test(line)) return;
    let j = i - 1;
    while (j >= 0 && lines[j].trim() === "") j -= 1;
    if (!(j >= 0 && lines[j].trim().endsWith("*/"))) out.push(i + 1);
  });
  return out;
}

/** Source files of every shared package, without tests and type declarations. */
export function targets() {
  const out = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".ts") && !e.name.endsWith(".test.ts") && !e.name.endsWith(".d.ts")) out.push(p);
    }
  };
  for (const pkg of fs.readdirSync(path.join(ROOT, "packages"))) {
    const src = path.join(ROOT, "packages", pkg, "src");
    if (fs.existsSync(src)) walk(src);
  }
  return out;
}

/** The guard flags an undocumented export and passes a documented one; injecting one undocumented export into every real file adds exactly one finding. */
function selfTest() {
  if (missing("export function a() {}").length !== 1) throw new Error("self-test: missed an undocumented export");
  if (missing("/** Does a. */\nexport function a() {}").length !== 0) throw new Error("self-test: false positive on a documented export");
  for (const file of targets()) {
    const real = fs.readFileSync(file, "utf8");
    if (missing(`${real}\nexport function injectedWithoutDocstring() {}\n`).length !== missing(real).length + 1) throw new Error(`self-test: injection into ${path.relative(ROOT, file)} not caught`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  selfTest();
  let count = 0;
  for (const file of targets()) {
    for (const line of missing(fs.readFileSync(file, "utf8"))) {
      count += 1;
      process.stdout.write(`${path.relative(ROOT, file)}:${line}: exported unit without a docstring\n`);
    }
  }
  process.stdout.write(`docstring-lint: ${count} undocumented exports across ${targets().length} files (spec 0)\n`);
  process.exit(count ? 1 : 0);
}
