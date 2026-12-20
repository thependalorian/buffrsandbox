// Self-test and mutation proof for scripts/contrast-report.mjs.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { evaluate, ratio, parseTokens } from "./contrast-report.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const css = fs.readFileSync(path.join(here, "../brand/tokens.css"), "utf8");
const tok = parseTokens(css);

assert.equal(ratio("#000000", "#ffffff").toFixed(1), "21.0");
assert.equal(ratio("#777777", "#ffffff").toFixed(2), "4.48");
assert.ok(Object.keys(tok).length > 30, "tokens parsed");
assert.ok(evaluate(css).every((r) => r.pass), "real tokens pass");

// Mutation: a scratch copy with muted text lightened and a token removed must fail.
const lightMuted = css.replace(/(--buffr-muted:\s*)#[0-9a-fA-F]{6}/, "$1#b0b4c0");
assert.ok(evaluate(lightMuted).some((r) => !r.pass), "lightened muted token is caught");
const noBorder = css.replace(/--buffr-control-border:[^;]*;/, "");
assert.ok(evaluate(noBorder).some((r) => r.missing), "missing token is caught");
process.stdout.write("contrast-report self-test ok\n");
