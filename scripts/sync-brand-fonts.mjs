// Copies brand/fonts (the one source of the self-hosted brand fonts) to apps/web and apps/marketing public/brand/fonts.
// Runs before dev and build. The copies are generated and git-ignored.
import { cpSync, mkdirSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FROM = join(ROOT, "brand", "fonts");
for (const app of ["web", "marketing"]) {
  const to = join(ROOT, "apps", app, "public", "brand", "fonts");
  mkdirSync(to, { recursive: true });
  for (const f of readdirSync(FROM).filter((n) => n.endsWith(".woff2"))) cpSync(join(FROM, f), join(to, f));
}
process.stdout.write("brand fonts synced\n");
