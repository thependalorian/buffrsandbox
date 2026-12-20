// Merges the browser sweep (apps/web/test-results/journeys/route-sweep.json) into docs/audits/console-route-matrix.json and regenerates the
// route table in docs/APP_FLOW.md. A route is browser verified only when every width in the sweep passed with no issue.
// Usage: node scripts/console-route-matrix.mjs           merge the latest sweep and write both files
//        node scripts/console-route-matrix.mjs --check   fail when a route is marked verified without its test file, or the table is stale
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MATRIX = join(ROOT, "docs/audits/console-route-matrix.json");
const SWEEP = join(ROOT, "apps/web/test-results/journeys/route-sweep.json");
const FLOW = join(ROOT, "docs/APP_FLOW.md");
const TEST_FILE = "apps/web/live/console-route-sweep.live.test.ts";
const START = "<!-- route-matrix:start -->";
const END = "<!-- route-matrix:end -->";

/** Mark each route verified only when it has results at every width and none of them has an issue. */
export function merge(matrix, sweep, now = new Date().toISOString()) {
  const byRoute = new Map();
  for (const r of sweep.results) {
    const e = byRoute.get(r.route) ?? { widths: new Set(), issues: [] };
    e.widths.add(r.width);
    e.issues.push(...r.issues.map((i) => `${r.width}px ${i}`));
    byRoute.set(r.route, e);
  }
  const widthCount = new Set(sweep.results.map((r) => r.width)).size;
  const routes = matrix.routes.map((row) => {
    const e = byRoute.get(row.route);
    if (!e) return row;
    const verified = e.widths.size === widthCount && e.issues.length === 0;
    return { ...row, browser_verified: verified, browser_test: verified ? TEST_FILE : undefined, browser_issues: verified ? undefined : e.issues.slice(0, 5), verified_at: verified ? now : undefined };
  });
  return { ...matrix, routes };
}

/** Browser-test cell: width sweep wins when clean; otherwise a named journey for A routes. */
function browserCell(r) {
  if (r.browser_verified) return `verified (${r.browser_test})`;
  if (r.browser_issues?.length) return `failing: ${r.browser_issues[0]}`;
  if (String(r.disposition || "").startsWith("A_") && r.journey_test) return `journey ${r.journey_ids} (${r.journey_test})`;
  return "not verified";
}

/** The markdown table for APP_FLOW.md, one row per route. */
export function table(matrix) {
  const rows = matrix.routes.map((r) => `| \`${r.route}\` | ${r.disposition} | ${browserCell(r)} |`);
  const sweepDone = matrix.routes.filter((r) => r.browser_verified).length;
  const journeyDone = matrix.routes.filter((r) => String(r.disposition || "").startsWith("A_")).length;
  return [
    `${sweepDone} of ${matrix.routes.length} routes width-sweep verified; ${journeyDone} of ${matrix.routes.length} disposition A (named journey completes the job). Sweep: every width with no issue. A: a named journey in \`apps/web/live/\`.`,
    "",
    "| Route | Disposition | Browser test |",
    "|---|---|---|",
    ...rows,
  ].join("\n");
}

function selfTest() {
  const m = { routes: [{ route: "/a", disposition: "B" }, { route: "/b", disposition: "B" }] };
  const sweep = { results: [{ route: "/a", width: 320, issues: [] }, { route: "/a", width: 1440, issues: [] }, { route: "/b", width: 320, issues: [] }, { route: "/b", width: 1440, issues: ["2 h1 elements"] }] };
  const out = merge(m, sweep, "t");
  if (!out.routes[0].browser_verified) throw new Error("self-test: a clean route was not verified");
  if (out.routes[1].browser_verified) throw new Error("self-test: a route with an issue was verified");
  const partial = merge(m, { results: [{ route: "/a", width: 320, issues: [] }, { route: "/b", width: 320, issues: [] }, { route: "/b", width: 1440, issues: [] }] }, "t");
  if (partial.routes[0].browser_verified) throw new Error("self-test: a route missing a width was verified");
  const aRow = { route: "/c", disposition: "A_journey_complete", journey_test: "apps/web/live/console-journeys.live.test.ts", journey_ids: "09-save-resume" };
  if (!browserCell(aRow).includes("09-save-resume")) throw new Error("self-test: A route must show its journey id");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  selfTest();
  let matrix = JSON.parse(readFileSync(MATRIX, "utf8"));
  const flow = readFileSync(FLOW, "utf8");
  if (process.argv.includes("--check")) {
    const bad = matrix.routes.filter((r) => r.browser_verified && !(r.browser_test && existsSync(join(ROOT, r.browser_test))));
    if (bad.length) throw new Error(`routes marked verified without a test file: ${bad.map((r) => r.route).join(", ")}`);
    const expected = `${START}\n${table(matrix)}\n${END}`;
    if (!flow.includes(expected)) throw new Error("docs/APP_FLOW.md route table is stale: run node scripts/console-route-matrix.mjs");
    process.stdout.write(`route-matrix: ${matrix.routes.filter((r) => r.browser_verified).length} of ${matrix.routes.length} verified, table current\n`);
  } else {
    if (existsSync(SWEEP)) matrix = merge(matrix, JSON.parse(readFileSync(SWEEP, "utf8")));
    writeFileSync(MATRIX, JSON.stringify(matrix, null, 2) + "\n");
    const block = `${START}\n${table(matrix)}\n${END}`;
    const next = flow.includes(START) ? flow.replace(new RegExp(`${START}[\\s\\S]*?${END}`), block) : flow.replace("## 3a. Wireframes and screen specifications", `### Browser verification of every route\n\n${block}\n\n## 3a. Wireframes and screen specifications`);
    writeFileSync(FLOW, next);
    process.stdout.write(`route-matrix: ${matrix.routes.filter((r) => r.browser_verified).length} of ${matrix.routes.length} verified\n`);
  }
}
