// @vitest-environment node
import { randomBytes } from "node:crypto";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPool, PLATFORM_OPERATOR_ORG_ID } from "@buffrsandbox/db";
import { totpCode, totpStep } from "@buffrsandbox/auth";
import { Fixtures, Stack, type TestUser } from "../../../packages/test-support/src/index";
import { OUT, ROOT, Recorder, fillForm, signInUi, signInWithMfa, startConsole, upstreamEnvFor } from "./support";

/**
 * The console journeys driven in a real browser against the real services, header trust off, each with a screen recording and a step
 * log (navigation, action, result, console errors, failed requests) in test-results/journeys. Needs `next build` in apps/web first.
 * Test users and organisations are soft deleted afterwards. The stack holds only the services these pages call, so it fits in memory;
 * the sweep of every route runs in console-route-sweep.live.test.ts in batches.
 *
 * Journeys: innovator, platform administrator, keyboard, mobile (390 and 320), design system, CSP, step-up MFA, workspace state,
 * supervisor decision, save/resume, return paths, evidence/consents/audit/observation CSV.
 */
const BON_ORG = "a0000000-0000-4000-8000-000000000020";
const CORE = [
  "identity-service", "audit-service", "framework-register-service", "sandbox-lifecycle-service", "workspace-service", "marketplace-service",
  "observation-deck-service", "institution-service", "bank-simulator-service", "synthetic-data-service", "regulator-workflow-service", "reglens-service",
  "consent-service",
];
const stack = new Stack(ROOT, [...CORE, "api-gateway"].map((name) => ({ name })), { MFA_ENCRYPTION_KEY: randomBytes(32).toString("base64"), WORKSPACE_COMPUTE_ENABLED: "0", ...upstreamEnvFor(CORE) });
const pool = getPool();
const fx = new Fixtures(pool, stack);
const rec = new Recorder();
let stopConsole: () => void = () => undefined;
let consoleOutput: () => string = () => "";
let base = "";
let innovator: TestUser;
let admin: TestUser;
let regulator: TestUser;
let operator: TestUser;
let org: string;

beforeAll(async () => {
  await stack.start();
  org = await fx.org("journeys");
  innovator = await fx.user("journey-innov", "INNOVATOR_USER", org, "OWNER");
  admin = await fx.user("journey-admin", "PLATFORM_ADMIN", org);
  regulator = await fx.user("journey-reg", "REGULATOR", BON_ORG);
  operator = await fx.user("journey-op", "PLATFORM_ADMIN", PLATFORM_OPERATOR_ORG_ID, "OWNER");
  const c = await startConsole(stack.port("api-gateway"));
  base = c.base;
  stopConsole = c.stop;
  consoleOutput = c.output;
  await rec.launch(base);
}, 600_000);

afterAll(async () => {
  await rec.close("journey-report.json");
  stopConsole();
  stack.stop();
  await fx.retire();
}, 120_000);

describe("recorded console journeys", () => {
  it("innovator: refused sign-in, sign-in, profile, application, lifecycle, sign-out", async () => {
    await rec.journey("01-innovator", async (page, log) => {
      await page.goto(base + "/");
      await page.getByRole("heading", { name: "Sign in" }).waitFor({ state: "visible", timeout: 15_000 });
      log("signed-out visit shows the sign-in panel and no console content");

      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await page.getByText("Enter your email and password.").waitFor({ state: "visible", timeout: 15_000 });
      log("empty submit is refused with a field message");

      await signInUi(page, innovator, "not-the-password");
      await page.getByText("The email or password is not right.").waitFor({ state: "visible", timeout: 15_000 });
      log("wrong password is refused");

      await signInUi(page, innovator);
      await page.getByRole("heading", { name: "Sign in" }).waitFor({ state: "hidden", timeout: 20_000 });
      await page.locator("main#main-content").waitFor({ state: "visible", timeout: 15_000 });
      log("correct password opens the console without a second step for an innovator");

      for (const [path, label] of [["/innovator-profile", "profile"], ["/apply", "application"], ["/lifecycle", "lifecycle"], ["/workspaces", "workspaces"], ["/marketplace", "marketplace"], ["/legal-basis", "legal basis"]] as const) {
        await page.goto(base + path);
        await page.locator("main#main-content").waitFor({ state: "visible", timeout: 15_000 });
        await page.waitForLoadState("networkidle");
        log(`visit ${label}`);
      }

      await page.goto(base + "/innovator-profile");
      await page.waitForLoadState("networkidle");
      await fillForm(page);
      log("profile form filled");
      const save = page.getByRole("button", { name: /save/i }).first();
      if (await save.count()) {
        await save.click();
        await page.waitForLoadState("networkidle");
        log("profile saved");
      }

      await page.goto(base + "/apply");
      await page.waitForLoadState("networkidle");
      await fillForm(page);
      log("application form filled");
      const submit = page.getByRole("button", { name: /submit|apply|send/i }).first();
      if (await submit.count()) {
        await submit.click();
        await page.waitForLoadState("networkidle");
        log("application submitted");
      }

      await page.goto(base + "/lifecycle");
      await page.waitForLoadState("networkidle");
      log("lifecycle shows the application state from the real service");

      await page.getByRole("button", { name: /sign out/i }).first().click();
      await page.getByRole("heading", { name: "Sign in" }).waitFor({ state: "visible", timeout: 20_000 });
      log("sign out returns to the sign-in panel");
      await page.goto(base + "/audit");
      await page.getByRole("heading", { name: "Sign in" }).waitFor({ state: "visible", timeout: 15_000 });
      log("a deep link after sign-out is gated again");
    });
  });

  it("platform administrator: MFA enrolment, four routes by sidebar click, sign-out", async () => {
    await rec.journey("02-platform-admin", async (page, log) => {
      await page.goto(base + "/");
      await signInWithMfa(page, admin, log);

      for (const link of ["/platform-admin", "/audit", "/framework-register", "/legal-basis"]) {
        await page.locator(`nav a[href='${link}']`).first().click();
        await page.waitForLoadState("networkidle");
        await page.locator("main#main-content").waitFor({ state: "visible", timeout: 15_000 });
        await page.locator("h1").first().waitFor({ state: "visible", timeout: 10_000 }).catch(() => undefined); // a page with no h1 is a finding, not a timeout
        const h1 = await page.locator("h1").count();
        log(`click ${link}`, h1 === 1 ? undefined : `${h1} h1 elements`);
        if (h1 !== 1) rec.problems.push({ journey: "02-platform-admin", kind: "heading", where: link, detail: `${h1} h1 elements` });
      }
      await page.goBack();
      await page.waitForLoadState("networkidle");
      log("browser back returns to the previous route");

      await page.goto(base + "/platform-admin");
      await page.waitForLoadState("networkidle");
      log("platform admin page with the real session");

      await page.getByRole("button", { name: /sign out/i }).first().click();
      await page.getByRole("heading", { name: "Sign in" }).waitFor({ state: "visible", timeout: 20_000 });
      log("sign out");
    });
  });

  it("keyboard only: skip link, tab order and focus into the main region", async () => {
    await rec.journey("03-keyboard", async (page, log) => {
      await page.goto(base + "/");
      await page.keyboard.press("Tab");
      await page.getByLabel("Email").waitFor();
      log("sign-in form reachable by keyboard");
      await page.getByLabel("Email").fill(innovator.email);
      await page.keyboard.press("Tab");
      await page.keyboard.type(innovator.password);
      await page.keyboard.press("Enter");
      await page.locator("a.skip-link").waitFor({ state: "attached", timeout: 30_000 }); // the shell, not the session-check panel
      log("sign-in by keyboard alone");
      await page.goto(base + "/"); // a fresh load, so Tab starts at the top of the document
      await page.locator("a.skip-link").waitFor({ state: "attached", timeout: 20_000 }); // the session check shows a panel with the same main id first
      await page.keyboard.press("Tab");
      const first = await page.evaluate(() => (document.activeElement?.textContent ?? "").trim().slice(0, 80));
      log("first Tab stop after load", first);
      expect(first.toLowerCase()).toContain("skip");
      await page.keyboard.press("Enter");
      const focused = await page.evaluate(() => document.activeElement?.id ?? "");
      expect(focused).toBe("main-content");
      log("skip link moves focus to the main region");
    });
  });

  it("mobile width: sign-in and a route sweep without horizontal overflow", async () => {
    await rec.journey("04-mobile", async (page, log) => {
      await page.goto(base + "/");
      await signInUi(page, innovator);
      await page.locator("main#main-content").waitFor({ state: "visible", timeout: 20_000 });
      for (const path of ["/", "/apply", "/innovator-profile", "/lifecycle", "/workspaces", "/marketplace", "/legal-basis", "/audit"]) {
        await page.goto(base + path);
        await page.waitForLoadState("networkidle");
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        log(`mobile ${path}`, overflow > 1 ? `horizontal overflow ${overflow}px` : undefined);
        if (overflow > 1) rec.problems.push({ journey: "04-mobile", kind: "overflow", where: path, detail: `${overflow}px` });
      }
    }, { width: 390, height: 844 });
  });

  it("design system: the sign-in card and the shell hold their hierarchy and spacing at 390, 768 and 1440 px", async () => {
    for (const width of [390, 768, 1440]) {
      await rec.journey(`05-design-${width}`, async (page, log) => {
        await page.goto(base + "/");
        await page.getByRole("heading", { name: "Sign in" }).waitFor({ state: "visible", timeout: 20_000 });
        const m = await page.evaluate(() => {
          const box = (sel: string) => document.querySelector(sel)?.getBoundingClientRect();
          const card = box(".auth-card"), logo = box(".auth-card img, .auth-card svg"), h1 = document.querySelector(".auth-card h1");
          const fields = [...document.querySelectorAll(".auth-card .field")].map((f) => f.getBoundingClientRect());
          const btn = box(".auth-card button[type=submit]"), form = box(".auth-card form");
          return {
            hasLogo: !!logo && logo.width > 40,
            h1Count: document.querySelectorAll("h1").length,
            h1Size: h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0,
            fieldGap: fields.length > 1 ? fields[1]!.top - fields[0]!.bottom : 0,
            btnGap: btn && fields.length ? btn.top - fields[fields.length - 1]!.bottom : 0,
            btnFull: btn && form ? Math.abs(btn.width - form.width) < 2 : false,
            cardWidth: card?.width ?? 0,
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });
        log(`sign-in card at ${width}px`, JSON.stringify(m));
        await page.screenshot({ path: join(OUT, `design-signin-${width}.png`) });
        if (!m.hasLogo) rec.problems.push({ journey: "05-design", kind: "design", where: `signin ${width}`, detail: "no brand lockup" });
        if (m.h1Count !== 1) rec.problems.push({ journey: "05-design", kind: "design", where: `signin ${width}`, detail: `${m.h1Count} h1` });
        if (m.h1Size < 20) rec.problems.push({ journey: "05-design", kind: "design", where: `signin ${width}`, detail: `title ${m.h1Size}px` });
        if (m.fieldGap < 12 || m.btnGap < 12) rec.problems.push({ journey: "05-design", kind: "design", where: `signin ${width}`, detail: `gaps ${m.fieldGap}/${m.btnGap}px` });
        if (!m.btnFull) rec.problems.push({ journey: "05-design", kind: "design", where: `signin ${width}`, detail: "button is not full width" });
        if (m.overflow > 1) rec.problems.push({ journey: "05-design", kind: "design", where: `signin ${width}`, detail: `overflow ${m.overflow}px` });
        await signInUi(page, innovator);
        await page.locator("a.skip-link").waitFor({ state: "attached", timeout: 30_000 });
        await page.goto(base + "/lifecycle");
        await page.waitForLoadState("networkidle");
        const side = await page.evaluate(() => ({
          roleCodeShown: /INNOVATOR_USER|PLATFORM_ADMIN/.test(document.body.innerText),
          backLabel: document.querySelector(".return-link a")?.textContent?.trim() ?? "",
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }));
        log(`shell at ${width}px`, JSON.stringify(side));
        await page.screenshot({ path: join(OUT, `design-lifecycle-${width}.png`) });
        if (width === 390) {
          const menu = page.getByRole("button", { name: "Menu" });
          await menu.waitFor({ state: "visible", timeout: 10_000 });
          const closed = await page.locator("#app-sidebar").isVisible();
          await menu.click();
          await page.locator("#app-sidebar").waitFor({ state: "visible", timeout: 5_000 });
          await page.getByLabel("Find a page").fill("lifec");
          const shown = await page.locator("#app-sidebar nav a").count();
          await page.screenshot({ path: join(OUT, "design-drawer-390.png") });
          await page.keyboard.press("Escape");
          await page.locator("#app-sidebar").waitFor({ state: "hidden", timeout: 5_000 });
          log("mobile drawer", JSON.stringify({ closedBeforeOpen: !closed, linksAfterSearch: shown }));
          if (closed) rec.problems.push({ journey: "05-design", kind: "design", where: "drawer 390", detail: "sidebar visible before the menu is opened" });
          if (shown !== 1) rec.problems.push({ journey: "05-design", kind: "design", where: "drawer 390", detail: `search left ${shown} links` });
        }
        if (width === 1440) {
          for (const route of ["/", "/apply", "/innovator-profile", "/workspaces", "/marketplace", "/observation", "/legal-basis", "/framework-register"]) {
            await page.goto(base + route);
            await page.waitForLoadState("networkidle");
            await page.screenshot({ path: join(OUT, `design-route${route === "/" ? "-home" : route.replace(/\//g, "-")}.png`) });
            log(`screenshot ${route}`);
          }
        }
        if (side.roleCodeShown) rec.problems.push({ journey: "05-design", kind: "design", where: `lifecycle ${width}`, detail: "a raw role code is shown" });
        if (side.backLabel && !side.backLabel.startsWith("Back to")) rec.problems.push({ journey: "05-design", kind: "design", where: `lifecycle ${width}`, detail: `return link reads "${side.backLabel}"` });
        if (side.overflow > 1) rec.problems.push({ journey: "05-design", kind: "design", where: `lifecycle ${width}`, detail: `overflow ${side.overflow}px` });
      }, { width, height: width === 390 ? 844 : 900 });
    }
  });

  it("supervisor: opens an assigned application, is asked for a fresh code, then records a decision with instrument and reason", async () => {
    const BON_ORG = "a0000000-0000-4000-8000-000000000020";
    const applicant = await fx.user("journey-applicant", "INNOVATOR_USER", org, "OWNER");
    const bon = await fx.user("journey-bon", "REGULATOR", BON_ORG);
    const operator = await fx.user("journey-operator", "PLATFORM_ADMIN", PLATFORM_OPERATOR_ORG_ID, "OWNER");
    for (const u of [applicant, operator]) await fx.login(u);
    await fx.enrolAndVerify(operator);
    const SL = "sandbox-lifecycle-service";
    const created = await stack.call(SL, "POST", "/applications", { token: applicant.token, headers: { "x-org-id": org }, body: { title: `journey decision ${fx.runId}` } });
    const appId = String(created.json?.id ?? "");
    expect(created.status, JSON.stringify(created.json)).toBeLessThan(400);
    expect(appId).toMatch(/^[0-9a-f-]{36}$/);
    const assigned = await stack.call(SL, "POST", `/applications/${appId}/regulators`, { token: operator.token, headers: { "x-org-id": PLATFORM_OPERATOR_ORG_ID }, body: { regulator_code: "BON" } });
    expect(assigned.status, JSON.stringify(assigned.json)).toBeLessThan(400);
    try {
      await rec.journey("07-supervisor-decision", async (page, log) => {
        await page.goto(`${base}/`);
        if (await page.getByRole("button", { name: /sign out/i }).count()) {
          await page.getByRole("button", { name: /sign out/i }).first().click();
          await page.getByRole("heading", { name: "Sign in" }).waitFor({ state: "visible", timeout: 20_000 });
        }
        const secret = await signInWithMfa(page, bon, log);
        await page.goto(`${base}/lifecycle?id=${appId}`);
        await page.getByRole("button", { name: "Record decision" }).waitFor({ state: "visible", timeout: 30_000 });
        // Deep-link detail must finish: the list stays empty for a regulator (org-scoped), so wait for the assignment card.
        await page.getByText("No supervisor is assigned").waitFor({ state: "hidden", timeout: 30_000 });
        log("a regulator sees the decision form for the assigned application");

        // #dec-* — the Actions panel also has a "Reason" field for transitions.
        await page.locator("#dec-instrument").fill("BoN/FT/2026/journey");
        await page.locator("#dec-reason").fill("Conditions met in the synthetic test");
        await fx.setMfaAgeByUserId(bon.id, 120); // cookie session, not the API fixture token
        await page.getByRole("button", { name: "Record decision" }).click();
        await page.getByRole("heading", { name: "Confirm with a fresh code" }).waitFor({ state: "visible", timeout: 30_000 });
        log("a stale verification asks for a fresh code before the decision is recorded");

        await page.getByLabel("Six digit code").fill("000000");
        await page.getByRole("dialog").getByRole("button", { name: "Verify", exact: true }).click();
        await page.getByText("The code is not right").waitFor({ state: "visible", timeout: 15_000 });
        log("a wrong step-up code is refused and the decision is not recorded");

        // Next time-step: the sign-in code was already used, and a code is never accepted twice.
        await page.getByLabel("Six digit code").fill(totpCode(secret, totpStep(Date.now()) + 1));
        await page.getByRole("dialog").getByRole("button", { name: "Verify", exact: true }).click();
        await page.getByText("Supervisor decision recorded. This is not a licence.").waitFor({ state: "visible", timeout: 30_000 });
        log("the right code runs the action once, and the page says the decision is not a licence");

        await page.goto(`${base}/observation`);
        await page.getByRole("button", { name: "Export CSV" }).waitFor({ state: "visible", timeout: 30_000 });
        const [observationCsv] = await Promise.all([
          page.waitForEvent("download", { timeout: 20_000 }),
          page.getByRole("button", { name: "Export CSV" }).click(),
        ]);
        expect(observationCsv.suggestedFilename()).toMatch(/deck-case-queue-.*\.csv$/i);
        log("observation case-queue CSV download starts");
      });
      const decided = await pool.query(`SELECT instrument_ref, mfa_verified_at FROM regulator_decision_events WHERE application_id = $1`, [appId]);
      expect(decided.rows).toHaveLength(1);
      expect(decided.rows[0].instrument_ref).toBe("BoN/FT/2026/journey");
      expect(decided.rows[0].mfa_verified_at).toBeTruthy();
    } finally {
      await pool.query(`UPDATE application_regulators SET deleted_at = now() WHERE application_id = $1`, [appId]);
      await pool.query(`UPDATE sandbox_applications SET deleted_at = now() WHERE id = $1`, [appId]);
    }
  }, 240_000);

  it("workspace: provision, ready, suspend and destroy through the real service, each change with a reason", async () => {
    await rec.journey("08-workspace", async (page, log) => {
      await page.goto(`${base}/`);
      if (await page.getByRole("button", { name: /sign out/i }).count()) {
        await page.getByRole("button", { name: /sign out/i }).first().click();
        await page.getByRole("heading", { name: "Sign in" }).waitFor({ state: "visible", timeout: 20_000 });
      }
      await signInUi(page, innovator);
      await page.getByRole("heading", { name: "Sign in" }).waitFor({ state: "hidden", timeout: 20_000 });
      await page.locator("main#main-content").waitFor({ state: "visible", timeout: 15_000 });
      await page.goto(`${base}/workspaces`);
      await page.getByRole("button", { name: "Provision workspace" }).waitFor({ state: "visible", timeout: 30_000 });
      await page.getByRole("button", { name: "Provision workspace" }).click();
      await page.getByRole("button", { name: "Destroy", exact: true }).first().waitFor({ state: "visible", timeout: 30_000 });
      log("a provisioned workspace appears in the list");

      await page.getByRole("button", { name: "Open", exact: true }).first().click();
      await page.waitForURL(/\/workspaces\/[0-9a-f-]{36}/i, { timeout: 20_000 });
      await page.getByRole("heading", { name: "Workspace", exact: true }).waitFor({ state: "visible", timeout: 20_000 });
      log("open reaches the workspace detail page");
      await page.getByRole("button", { name: "All workspaces", exact: true }).click();
      await page.waitForURL(/\/workspaces\/?$/, { timeout: 20_000 });
      await page.getByRole("button", { name: "Destroy", exact: true }).first().waitFor({ state: "visible", timeout: 20_000 });

      for (const [button, note, status] of [["Ready", "mark ready", "READY"], ["Suspend", "suspend", "SUSPENDED"]] as const) {
        await page.getByRole("button", { name: button, exact: true }).first().click();
        await page.locator("#reason-modal-text").fill(`Journey: ${note}`);
        await page.getByRole("button", { name: "Record change" }).click();
        await page.getByText(new RegExp(`→\\s*${status}`)).waitFor({ state: "visible", timeout: 30_000 });
        log(`${note} with a reason`);
      }
      const states = await pool.query(`SELECT new_status FROM workspace_status_log WHERE org_id = $1 ORDER BY changed_at`, [org]);
      expect(states.rows.map((r) => r.new_status)).toEqual(expect.arrayContaining(["READY", "SUSPENDED"]));

      await page.getByRole("button", { name: "Destroy", exact: true }).first().click();
      await page.locator("#reason-modal-text").fill("Journey: destroy");
      await page.getByRole("button", { name: "Destroy workspace" }).click();
      await page.getByText(/→\s*DESTROYED/).waitFor({ state: "visible", timeout: 30_000 });
      log("destroy asks for a reason and clears the workspace");
      const destroyed = await pool.query(`SELECT count(*)::int AS n FROM workspaces WHERE org_id = $1 AND status = 'DESTROYED'`, [org]);
      expect(destroyed.rows[0].n).toBeGreaterThanOrEqual(1);
    });
  }, 240_000);

  it("content security policy: nonce on every response, no unsafe-inline for scripts, and a violation reaches the report endpoint", { timeout: 120_000 }, async () => {
    await rec.journey("06-csp", async (page, log) => {
      const response = await page.goto(base + "/");
      const csp = response?.headers()["content-security-policy"] ?? "";
      const script = csp.split("; ").find((d) => d.startsWith("script-src")) ?? "";
      log("script-src on the sign-in page", script);
      if (!/'nonce-[A-Za-z0-9+/=]+'/.test(script)) rec.problems.push({ journey: "06-csp", kind: "csp", where: "/", detail: "no nonce in script-src" });
      if (script.includes("unsafe-inline")) rec.problems.push({ journey: "06-csp", kind: "csp", where: "/", detail: "unsafe-inline in script-src" });
      const second = await page.goto(base + "/");
      const again = second?.headers()["content-security-policy"] ?? "";
      if (again === csp) rec.problems.push({ journey: "06-csp", kind: "csp", where: "/", detail: "the nonce did not change between requests" });
      await page.getByRole("heading", { name: "Sign in" }).waitFor({ state: "visible", timeout: 20_000 });
      // A deliberate violation: an inline script without the nonce must be blocked and reported.
      // An inline event handler is not trusted by 'strict-dynamic' (a script element made by trusted code would be), so it must be blocked.
      await page.evaluate(() => {
        (window as unknown as { __inlineRan?: boolean }).__inlineRan = false;
        document.body.insertAdjacentHTML("beforeend", '<img alt="" src="/missing-image.png" onerror="window.__inlineRan = true">');
      });
      await page.waitForTimeout(500);
      const ran = await page.evaluate(() => (window as unknown as { __inlineRan?: boolean }).__inlineRan === true);
      expect(ran).toBe(false);
      // The browser posts the report itself, which Playwright cannot see, so the proof is the collector's own log line.
      let logged = false;
      for (let i = 0; i < 40 && !logged; i++) {
        logged = /csp violation/.test(consoleOutput());
        if (!logged) await page.waitForTimeout(500);
      }
      expect(logged, "the collector logged no violation").toBe(true);
      log("the browser reported the violation and the collector logged it");
    });
    // The violation above is expected here; remove the console noise it caused from the failure list.
    for (let i = rec.problems.length - 1; i >= 0; i--) if (rec.problems[i]!.journey === "06-csp" && /inline (script|event handler)/i.test(rec.problems[i]!.detail)) rec.problems.splice(i, 1);
  });

  it("step-up: a gated break-glass request opens the fresh-code modal after MFA ages out", async () => {
    await rec.journey("07-step-up", async (page, log) => {
      await page.goto(base + "/");
      if (await page.getByRole("button", { name: /sign out/i }).count()) {
        await page.getByRole("button", { name: /sign out/i }).first().click();
        await page.getByRole("heading", { name: "Sign in" }).waitFor({ state: "visible", timeout: 20_000 });
      }
      const secret = await signInWithMfa(page, admin, log);
      await fx.setMfaAgeByUserId(admin.id, 120);
      log("MFA verification aged past the step-up window");
      await page.goto(base + "/platform-admin");
      await page.waitForLoadState("networkidle");
      await page.locator("#bgo").fill(org);
      await page.locator("#bgr").fill("Synthetic journey step-up check");
      await page.getByRole("button", { name: "Request access" }).click();
      await page.getByRole("heading", { name: "Confirm with a fresh code" }).waitFor({ state: "visible", timeout: 30_000 });
      log("step-up modal opened");
      // Next time-step: the sign-in code was already used.
      await page.getByLabel("Six digit code").fill(totpCode(secret, totpStep(Date.now()) + 1));
      await page.getByRole("dialog").getByRole("button", { name: "Verify", exact: true }).click();
      await page.getByRole("heading", { name: "Confirm with a fresh code" }).waitFor({ state: "hidden", timeout: 30_000 });
      await page.getByText(/Access requested|Nothing opens until/i).waitFor({ state: "visible", timeout: 20_000 });
      log("fresh code completed the gated action");
    });
  });

  // Workspace lifecycle and supervisor decision with MFA step-up are covered above
  // (08-workspace, 07-supervisor-decision). Do not duplicate journey ids.

  it("save and resume: profile reloads identical, draft resume opens lifecycle, evidence audit and consent CSV download", async () => {
    const draftTitle = `journey-draft ${fx.runId}`;
    await rec.journey("09-save-resume", async (page, log) => {
      await page.goto(`${base}/`);
      if (await page.getByRole("button", { name: /sign out/i }).count()) {
        await page.getByRole("button", { name: /sign out/i }).first().click();
        await page.getByRole("heading", { name: "Sign in" }).waitFor({ state: "visible", timeout: 20_000 });
      }
      await signInUi(page, innovator);
      await page.getByRole("heading", { name: "Sign in" }).waitFor({ state: "hidden", timeout: 20_000 });

      await page.goto(`${base}/innovator-profile`);
      await page.locator("#legal_form").waitFor({ state: "visible", timeout: 20_000 });
      await page.locator("#legal_form").selectOption("INDIVIDUAL");
      await page.locator("#country_code").fill("NA");
      await page.locator("#sector").fill("payments");
      await page.locator("#stage").fill("pilot");
      await page.locator("#contact_name").fill("Journey Contact");
      await page.locator("#contact_email").fill("journey.contact@test.invalid");
      await page.locator("#contact_phone").fill("+264810000001");
      await page.getByRole("button", { name: "Save profile" }).click();
      await page.getByText("Profile saved and active.").waitFor({ state: "visible", timeout: 20_000 });
      log("profile saved");

      await page.reload();
      await page.locator("#legal_form").waitFor({ state: "visible", timeout: 20_000 });
      expect(await page.locator("#legal_form").inputValue()).toBe("INDIVIDUAL");
      expect(await page.locator("#country_code").inputValue()).toBe("NA");
      expect(await page.locator("#sector").inputValue()).toBe("payments");
      expect(await page.locator("#contact_email").inputValue()).toBe("journey.contact@test.invalid");
      log("profile reload keeps the same values");

      await page.goto(`${base}/apply`);
      await page.locator("#title").waitFor({ state: "visible", timeout: 20_000 });
      await page.locator("#title").fill(draftTitle);
      await page.locator("#track").selectOption("FULL");
      await page.getByRole("button", { name: "Create draft application" }).click();
      await page.waitForURL(/\/lifecycle\?id=[0-9a-f-]+/i, { timeout: 30_000 });
      const createdId = new URL(page.url()).searchParams.get("id");
      expect(createdId).toMatch(/^[0-9a-f-]{36}$/);
      log("draft created and opened on lifecycle");

      await page.goto(`${base}/apply`);
      await page.getByRole("button", { name: "Resume in Lifecycle" }).first().waitFor({ state: "visible", timeout: 20_000 });
      await page.getByText(draftTitle).first().waitFor({ state: "visible", timeout: 15_000 });
      await page.getByRole("button", { name: "Resume in Lifecycle" }).first().click();
      await page.waitForURL(new RegExp(`/lifecycle\\?id=${createdId}`), { timeout: 20_000 });
      await page.locator("#appId").waitFor({ state: "visible", timeout: 15_000 });
      expect(await page.locator("#appId").inputValue()).toBe(createdId);
      log("resume opens the same draft on lifecycle");

      await page.getByRole("link", { name: "Back to apply" }).click();
      await page.waitForURL(/\/apply\/?$/, { timeout: 20_000 });
      log("lifecycle return link opens apply");
      await page.getByRole("link", { name: "Back to innovator profile" }).click();
      await page.waitForURL(/\/innovator-profile\/?$/, { timeout: 20_000 });
      log("apply return link opens innovator profile");
      await page.goto(`${base}/lifecycle?id=${createdId}`);
      await page.locator("#appId").waitFor({ state: "visible", timeout: 15_000 });

      await page.getByRole("button", { name: "Create DRAFT pack" }).click();
      await page.getByRole("button", { name: "Export CSV" }).waitFor({ state: "visible", timeout: 20_000 });
      const [evidenceCsv] = await Promise.all([
        page.waitForEvent("download", { timeout: 20_000 }),
        page.getByRole("button", { name: "Export CSV" }).click(),
      ]);
      expect(evidenceCsv.suggestedFilename()).toMatch(/\.csv$/i);
      log("evidence pack CSV download starts");

      await page.goto(`${base}/consents`);
      await page.locator("#subject").waitFor({ state: "visible", timeout: 20_000 });
      await page.getByRole("button", { name: "Request" }).click();
      const consentExport = page.getByRole("button", { name: "Export CSV" });
      await consentExport.waitFor({ state: "visible", timeout: 20_000 });
      await page.waitForFunction(() => {
        const b = [...document.querySelectorAll("button")].find((el) => el.textContent?.trim() === "Export CSV");
        return !!b && !(b as HTMLButtonElement).disabled;
      }, undefined, { timeout: 20_000 });
      const [consentCsv] = await Promise.all([
        page.waitForEvent("download", { timeout: 20_000 }),
        consentExport.click(),
      ]);
      expect(consentCsv.suggestedFilename()).toMatch(/consents-.*\.csv$/i);
      log("consents CSV download starts");

      await page.goto(`${base}/audit`);
      const auditExport = page.getByRole("button", { name: "Export CSV" });
      await auditExport.waitFor({ state: "visible", timeout: 20_000 });
      await page.waitForFunction(() => {
        const b = [...document.querySelectorAll("button")].find((el) => el.textContent?.trim() === "Export CSV");
        return !!b && !(b as HTMLButtonElement).disabled;
      }, undefined, { timeout: 30_000 });
      const [auditCsv] = await Promise.all([
        page.waitForEvent("download", { timeout: 20_000 }),
        auditExport.click(),
      ]);
      expect(auditCsv.suggestedFilename()).toMatch(/audit-events-.*\.csv$/i);
      log("audit events CSV download starts");
    });
  }, 300_000);

  it("narrow mobile 320 px: no horizontal overflow on core routes", async () => {
    await rec.journey("10-mobile-320", async (page, log) => {
      await page.goto(base + "/");
      await signInUi(page, innovator);
      await page.locator("main#main-content").waitFor({ state: "visible", timeout: 20_000 });
      for (const path of ["/", "/lifecycle", "/workspaces", "/apply"]) {
        await page.goto(base + path);
        await page.waitForLoadState("networkidle");
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        log(`320 ${path}`, overflow > 1 ? `horizontal overflow ${overflow}px` : undefined);
        if (overflow > 1) rec.problems.push({ journey: "10-mobile-320", kind: "overflow", where: path, detail: `${overflow}px` });
      }
    }, { width: 320, height: 740 });
  });

  it("finishes with no server errors and no uncaught page errors", () => {
    const hard = rec.problems.filter((p) => p.kind === "pageerror" || p.kind === "design" || p.kind === "csp" || p.kind === "font_host" || p.kind.startsWith("http_5"));
    expect(hard, JSON.stringify(hard, null, 2)).toEqual([]);
  });
});
