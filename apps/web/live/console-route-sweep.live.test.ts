// @vitest-environment node
import { randomBytes } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getPool } from "@buffrsandbox/db";
import { Fixtures, Stack } from "../../../packages/test-support/src/index";
import type { Page } from "playwright";
import { directDeps as depsOf } from "../../../packages/test-support/src/upstreams";
import { OUT, ROOT, Recorder, serviceOfPrefix, signInWithMfa, startConsole, upstreamEnvFor, type Log } from "./support";
const directDeps = (service: string) => depsOf(ROOT, service);

/**
 * Every console route in a real browser at 320, 768 and 1440 px, against real services started in batches (a route needs only the services
 * its page calls, so a batch of about a dozen services fits in memory). For each route and width: the page shell renders, exactly one h1,
 * no horizontal overflow, no text under 12 px, no control smaller than 24 px, no server error, no uncaught error, no policy violation.
 * Writes test-results/journeys/route-sweep.json; `node scripts/console-route-matrix.mjs` merges it into the route matrix.
 * `/workspaces/[id]` is seeded after sign-in (POST /workspaces) and visited as `/workspaces/{uuid}`; results still key on the matrix route.
 */
const MATRIX = JSON.parse(readFileSync(join(ROOT, "docs/audits/console-route-matrix.json"), "utf8")) as { routes: { route: string; file: string }[] };
const ALWAYS = ["identity-service", "audit-service", "framework-register-service"]; // sign-in, the audit trail and the legal-basis panel most pages show
// Calls made by a shared component, not by the page file: the capability class note on the stand-in module pages reads the register.
const EXTRA: Record<string, string[]> = Object.fromEntries(["/dlt", "/ml", "/tokenisation", "/atm", "/infrastructure"].map((r) => [r, ["regulator-workflow-service"]]));
for (const r of ["/", "/observation", "/nps"]) EXTRA[r] = [...(EXTRA[r] ?? []), "observation-deck-service"];
const ONLY = process.env.SWEEP_ROUTES?.split(",").filter(Boolean); // run a few routes only, for example SWEEP_ROUTES=/consents,/namqr
const BATCH_CAP = 14;
const DYNAMIC_OK = new Set(["/workspaces/[id]"]);

function servicesFor(file: string, route: string): string[] {
  // Detail load is GET /workspaces/:id; seed POST needs only workspace-service when compute is off.
  if (route === "/workspaces/[id]") return ["workspace-service"];
  const src = readFileSync(join(ROOT, file), "utf8");
  const prefixes = [...src.matchAll(/fetchApi\(\s*[`"']\/([a-z0-9-]+)/g)].map((m) => m[1]!);
  const own = [...new Set([...prefixes.map(serviceOfPrefix).filter((x): x is string => !!x), ...(EXTRA[route] ?? [])])];
  return [...new Set([...own, ...own.flatMap(directDeps)])].filter((x) => !ALWAYS.includes(x));
}

/** Turn matrix templates into concrete paths after sign-in. Results still use the template key. */
async function resolvePaths(page: Page, base: string, routes: string[], log: Log): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const route of routes) {
    if (route !== "/workspaces/[id]") {
      out.set(route, route);
      continue;
    }
    // Provision through the console UI so the session cookie and proxy headers match production.
    await page.goto(base + "/workspaces");
    await page.getByRole("button", { name: "Provision workspace" }).waitFor({ state: "visible", timeout: 30_000 });
    await page.getByRole("button", { name: "Provision workspace" }).click();
    const note = page.getByText(/Provisioned [0-9a-f-]{36}/i);
    await note.waitFor({ state: "visible", timeout: 30_000 });
    const id = ((await note.innerText()).match(/[0-9a-f-]{36}/i) ?? [])[0];
    if (!id) throw new Error("workspace seed failed: no id in provision note");
    out.set(route, `/workspaces/${id}`);
    log(`seeded ${route} → /workspaces/${id}`);
  }
  return out;
}

/** Greedy batches: keep routes that share services together and never exceed the cap. */
function batches(routes: { route: string; services: string[] }[]): { routes: string[]; services: string[] }[] {
  const out: { routes: string[]; services: Set<string> }[] = [];
  for (const r of [...routes].sort((a, b) => a.services.join().localeCompare(b.services.join()))) {
    const slot = out.find((b) => new Set([...b.services, ...r.services, ...ALWAYS]).size <= BATCH_CAP);
    if (slot) {
      slot.routes.push(r.route);
      r.services.forEach((s) => slot.services.add(s));
    } else out.push({ routes: [r.route], services: new Set([...ALWAYS, ...r.services]) });
  }
  return out.map((b) => ({ routes: b.routes, services: [...b.services] }));
}

type Result = { route: string; width: number; issues: string[] };

describe("console route sweep", () => {
  it("every route renders cleanly at 320, 768 and 1440 px against real services", async () => {
    const routes = MATRIX.routes
      .filter((r) => (!r.route.includes("[") || DYNAMIC_OK.has(r.route)) && (!ONLY || ONLY.includes(r.route)))
      .map((r) => ({ route: r.route, services: servicesFor(r.file, r.route) }));
    const results: Result[] = [];
    const pool = getPool();
    for (const [n, batch] of batches(routes).entries()) {
      const stack = new Stack(ROOT, [...batch.services, "api-gateway"].map((name) => ({ name })), {
        MFA_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
        WORKSPACE_COMPUTE_ENABLED: "0",
        ...upstreamEnvFor(batch.services),
      });
      const fx = new Fixtures(pool, stack);
      const rec = new Recorder();
      let stopConsole = () => undefined as void;
      try {
        await stack.start();
        const org = await fx.org(`sweep-${n}`);
        const admin = await fx.user(`sweep-${n}`, "PLATFORM_ADMIN", org);
        const c = await startConsole(stack.port("api-gateway"));
        stopConsole = c.stop;
        await rec.launch(c.base);
        let paths = new Map(batch.routes.map((r) => [r, r] as const));
        /** Visit every route of the batch at one width and record the checks. The page is already signed in. */
        const visit = async (page: Page, log: Log, width: number) => {
          for (const route of batch.routes) {
            const before = rec.problems.length;
            await page.goto(c.base + (paths.get(route) ?? route));
            await page.waitForLoadState("networkidle");
            await page.locator("main#main-content").waitFor({ state: "visible", timeout: 20_000 });
            await page.locator("h1").first().waitFor({ state: "visible", timeout: 10_000 }).catch(() => undefined); // a page with no h1 is a finding, not a timeout
            const m = await page.evaluate(() => {
              const small: string[] = [];
              for (const el of document.querySelectorAll("main *")) {
                const own = [...el.childNodes].some((c) => c.nodeType === 3 && (c.textContent ?? "").trim().length > 0);
                if (own && parseFloat(getComputedStyle(el).fontSize) < 12) small.push(`${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 24)}"`);
              }
              const tiny: string[] = [];
              for (const el of document.querySelectorAll("main button, main input:not([type=hidden]):not([type=checkbox]):not([type=radio]), main select, main textarea")) {
                const r = el.getBoundingClientRect();
                if (r.width > 0 && r.height > 0 && Math.min(r.width, r.height) < 24) tiny.push(el.tagName.toLowerCase());
              }
              const docOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
              const wide: string[] = [];
              return { h1: document.querySelectorAll("h1").length, overflow: docOverflow, small: small.slice(0, 3), tiny: tiny.slice(0, 3) };
            });
            const issues: string[] = [];
            if (m.h1 !== 1) issues.push(`${m.h1} h1 elements`);
            if (m.overflow > 1) issues.push(`horizontal overflow ${m.overflow}px`);
            if (m.small.length) issues.push(`text under 12 px: ${m.small.join(", ")}`);
            if (m.tiny.length) issues.push(`control under 24 px: ${m.tiny.join(", ")}`);
            for (const p of rec.problems.slice(before)) {
              if (p.kind === "console" && !/Content Security|Refused/.test(p.detail)) continue;
              let why = "";
              if (p.kind.startsWith("http_5")) {
                const svc = serviceOfPrefix(p.detail.replace(/^\/api\/gateway\//, "").split("/")[0] ?? "");
                if (svc && batch.services.includes(svc)) why = ` | ${svc}: ${stack.output(svc).split("\n").filter((l) => /error|exception/i.test(l)).slice(-2).join(" / ").slice(0, 300) || "no error line"}`;
                else if (svc) why = ` | ${svc} was not started in this batch`;
              }
              issues.push(`${p.kind}: ${p.detail}${why}`);
            }
            results.push({ route, width, issues });
            log(`${route} at ${width}px`, issues.length ? issues.join(" | ") : undefined);
            if (width === 1440) await page.screenshot({ path: join(OUT, `route${route === "/" ? "-home" : route.replace(/\//g, "-").replace(/[\[\]]/g, "")}.png`) });
          }
        };
        // One sign-in per batch (an authenticator is enrolled once per user), recorded at 1440. The signed-in state is reused for the narrower passes,
        // which are not recorded: resizing a page while it is being recorded loses the video.
        const state = await rec.journey(`sweep-${n}`, async (page, log) => {
          // Sign in on a concrete route: templates need a seed after MFA, and home needs the observation deck.
          // Prefer a route that only needs ALWAYS services so MFA is not blocked by a missing upstream.
          const signInRoute = batch.routes.find((r) => !r.includes("[")) ?? "/workspaces";
          await page.goto(c.base + signInRoute);
          await page.getByRole("heading", { name: "Sign in" }).waitFor({ state: "visible", timeout: 30_000 });
          await signInWithMfa(page, admin, log);
          await page.getByRole("heading", { name: "Sign in" }).waitFor({ state: "hidden", timeout: 20_000 });
          paths = await resolvePaths(page, c.base, batch.routes, log);
          await visit(page, log, 1440);
          return page.context().storageState();
        }, { width: 1440, height: 900 });
        for (const width of [768, 320]) {
          await rec.journey(`sweep-${n}-${width}`, (page, log) => visit(page, log, width), { width, height: width === 320 ? 740 : 900 }, false, state);
        }
      } finally {
        await rec.close(`route-sweep-batch-${n}.json`).catch(() => undefined);
        stopConsole();
        stack.stop();
        await fx.retire().catch(() => undefined);
      }
    }
    writeFileSync(join(OUT, "route-sweep.json"), JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2));
    const bad = results.filter((r) => r.issues.length);
    expect(bad.map((r) => `${r.route}@${r.width}: ${r.issues.join(" | ")}`)).toEqual([]);
  }, 3_600_000);
});
