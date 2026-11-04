// Self-test and mutation proof for guard:logging: a clean tree passes, and one injected bad call in a scratch copy fails.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { scan } from "./logging-guard.mjs";

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "logging-guard-"));
const write = (rel, text) => {
  const full = path.join(scratch, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text);
};
const bad = "console" + ".log('x');";

write("apps/demo-service/src/main.ts", "logger.info('listening', { port: 1 });\n");
write("apps/demo-service/src/main.test.ts", `${bad}\n`); // tests may use the console
write("apps/demo-service/dist/main.js", `${bad}\n`); // build output is ignored
assert.deepEqual(scan(scratch), [], "a clean tree has no findings");

write("apps/demo-service/src/other.ts", `function f() {\n  ${bad}\n}\n`); // the injected defect
const hits = scan(scratch);
assert.equal(hits.length, 1, "exactly the injected call is found");
assert.match(hits[0], /apps\/demo-service\/src\/other\.ts:2:/);

write("packages/demo/src/index.ts", "console" + ".error('y');\n");
assert.equal(scan(scratch).length, 2, "packages are scanned too");
fs.rmSync(scratch, { recursive: true, force: true });
console.log("logging-guard self-test and mutation proof passed");
