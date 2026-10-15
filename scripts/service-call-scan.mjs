// Fails when a service calls another service with a bare fetch(): internal calls must use serviceFetch, which
// attaches the service token and refuses non-internal hosts. The gateway proxies by design and is exempt.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const found = [];
for (const app of fs.readdirSync(path.join(root, "apps"))) {
  if (app === "api-gateway" || !app.endsWith("-service")) continue;
  const dir = path.join(root, "apps", app, "src");
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".ts") && !x.endsWith(".test.ts"))) {
    fs.readFileSync(path.join(dir, f), "utf8").split("\n").forEach((line, i) => {
      if (/(^|[^\w.])fetch\(/.test(line)) found.push(`apps/${app}/src/${f}:${i + 1}`);
    });
  }
}
found.forEach((x) => console.log(x));
console.log(found.length ? `FAIL: ${found.length} bare fetch calls in services` : "ok: no bare fetch in services (serviceFetch or safeFetchText only)");
process.exit(found.length ? 1 : 0);
