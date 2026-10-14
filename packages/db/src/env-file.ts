import fs from "node:fs";
import path from "node:path";

let loaded = false;

/**
 * Load the repository env file into `process.env` for any `KEY=VALUE` that is
 * not already set.
 *
 * Walks up from the current working directory looking for `.env.local` first,
 * then `.env`, at each directory level, and stops at the first directory that
 * contains either file. Values from `.env.local` win over `.env` when both
 * exist in the same directory.
 *
 * Side effects: sets missing `process.env` entries once per process; reads
 * files only; never overrides an already-set variable (shell and CI values
 * always take precedence).
 *
 * Errors: swallows unreadable files (treats them as absent) so a missing env
 * file can never break a container that configures its environment directly.
 *
 * Idempotent: subsequent calls are no-ops.
 */
export function loadRepoEnvFile(): void {
  if (loaded) return;
  loaded = true;

  let dir = process.cwd();
  for (let depth = 0; depth < 8; depth += 1) {
    const found = [".env.local", ".env"].map((name) => path.join(dir, name));
    let sawFile = false;
    for (const file of found) {
      let content: string;
      try {
        if (!fs.existsSync(file)) continue;
        content = fs.readFileSync(file, "utf8");
      } catch {
        continue;
      }
      sawFile = true;
      for (const raw of content.split("\n")) {
        const line = raw.trim();
        if (!line || line.startsWith("#")) continue;
        const eq = line.indexOf("=");
        if (eq <= 0) continue;
        const key = line.slice(0, eq).trim();
        const value = line.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
        if (key && value && process.env[key] === undefined) {
          process.env[key] = value;
        }
      }
    }
    if (sawFile) return;
    const parent = path.dirname(dir);
    if (parent === dir) return;
    dir = parent;
  }
}
