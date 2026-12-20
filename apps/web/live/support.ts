// Shared pieces of the browser tests: the gateway prefix to service table, a console started on a fixed gateway, a recorded journey and
// the steps every journey repeats. A wide stack does not fit in memory on one machine, so tests start only the services a page needs.
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, renameSync, rmSync, readdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { totpCode, totpStep } from "@buffrsandbox/auth";
import type { TestUser } from "../../../packages/test-support/src/index";

export const ROOT = join(process.cwd(), "../..");
export const OUT = join(process.cwd(), "test-results", "journeys");
mkdirSync(OUT, { recursive: true });

export { serviceOfPrefix, upstreamEnvFor } from "../../../packages/test-support/src/upstreams";

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const s = createServer();
    s.once("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const a = s.address();
      s.close(() => (a && typeof a === "object" ? resolve(a.port) : reject(new Error("no port"))));
    });
  });
}

/** Start the built console against a gateway port, header trust off, and wait until it answers. */
export async function startConsole(gatewayPort: number): Promise<{ base: string; stop: () => void; output: () => string }> {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const env = { ...process.env, GATEWAY_URL: `http://127.0.0.1:${gatewayPort}`, NEXT_PUBLIC_API_URL: `http://127.0.0.1:${gatewayPort}` } as NodeJS.ProcessEnv;
  delete env.SANDBOX_ALLOW_HEADER_TRUST;
  delete env.NEXT_PUBLIC_DEMO_PERSONAS;
  const child: ChildProcess = spawn("npx", ["next", "start", "-p", String(port)], { cwd: process.cwd(), env, stdio: ["ignore", "pipe", "pipe"] });
  let captured = "";
  const keep = (chunk: Buffer) => { captured = (captured + chunk.toString()).slice(-200_000); };
  child.stdout?.on("data", keep);
  child.stderr?.on("data", keep);
  let up = false;
  for (let i = 0; i < 90 && !up; i++) {
    up = await fetch(`${base}/api/session`).then(() => true, () => false);
    if (!up) await new Promise((r) => setTimeout(r, 1000));
  }
  if (!up) {
    child.kill();
    throw new Error("console did not start; run `next build` in apps/web first");
  }
  return { base, stop: () => child.kill(), output: () => captured };
}

export type Step = { journey: string; step: string; url: string; at: string; result: "ok" | "note"; detail?: string };
export type Problem = { journey: string; kind: string; where: string; detail: string };
export type Log = (step: string, detail?: string) => void;

/** Collects the steps and problems of every recorded journey in one test file and writes them next to the videos. */
export class Recorder {
  readonly steps: Step[] = [];
  readonly problems: Problem[] = [];
  browser!: Browser;
  base = "";

  async launch(base: string): Promise<void> {
    this.base = base;
    this.browser = await chromium.launch();
  }

  /** One recorded journey: a fresh browser context with video, console and network watchers, and a step logger. */
  async journey<T>(name: string, run: (page: Page, log: Log) => Promise<T>, viewport = { width: 1280, height: 800 }, record = true, storageState?: Awaited<ReturnType<BrowserContext["storageState"]>>): Promise<T> {
    const ctx: BrowserContext = await this.browser.newContext({ viewport, ...(storageState ? { storageState } : {}), ...(record ? { recordVideo: { dir: join(OUT, `.raw-${name}`), size: viewport } } : {}), reducedMotion: "no-preference" });
    const page = await ctx.newPage();
    const where = () => page.url().replace(this.base, "") || "/";
    const log: Log = (step, detail) => this.steps.push({ journey: name, step, url: where(), at: new Date().toISOString(), result: detail ? "note" : "ok", detail });
    const add = (kind: string, detail: string) => this.problems.push({ journey: name, kind, where: where(), detail: detail.slice(0, 300) });
    page.on("console", (m) => {
      if (m.type() === "error") add("console", m.text());
      if (/Content Security Policy|Refused to (execute|load|apply)/i.test(m.text())) add("csp", m.text());
    });
    page.on("request", (r) => {
      if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) add("font_host", r.url());
    });
    page.on("pageerror", (e) => add("pageerror", String(e.message)));
    page.on("response", (r) => {
      if (r.status() >= 500) add(`http_${r.status()}`, r.url().replace(this.base, ""));
    });
    try {
      return await run(page, log);
    } finally {
      const video = page.video();
      await ctx.close();
      // A missing recording must never hide the error that ended the journey.
      if (video) {
        try {
          renameSync(await video.path(), join(OUT, `${name}.webm`));
        } catch {
          this.problems.push({ journey: name, kind: "recording", where: "", detail: "no recording was written for this journey" });
        }
      }
    }
  }

  async close(file: string): Promise<void> {
    await this.browser?.close();
    writeFileSync(join(OUT, file), JSON.stringify({ generatedAt: new Date().toISOString(), steps: this.steps, problems: this.problems }, null, 2));
    for (const d of readdirSync(OUT).filter((x) => x.startsWith(".raw-"))) rmSync(join(OUT, d), { recursive: true, force: true });
  }
}

export async function signInUi(page: Page, u: TestUser, password = u.password): Promise<void> {
  await page.getByLabel("Email").fill(u.email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

/** Sign in as a privileged user. First visit enrols (wrong code then right); later visits reuse `u.secret`. Returns the TOTP secret for step-up. */
export async function signInWithMfa(page: Page, u: TestUser, log: Log): Promise<string> {
  await signInUi(page, u);
  await page.getByRole("heading", { name: "Verify your sign-in" }).waitFor({ state: "visible", timeout: 30_000 });
  const setup = page.getByRole("button", { name: "Set up an authenticator" });
  let secret = u.secret ?? "";
  if (await setup.isVisible()) {
    await setup.click();
    secret = (await page.locator("code.evidence-hash").first().innerText()).trim();
    u.secret = secret;
    await page.getByLabel("Six digit code").fill("000000");
    await page.getByRole("button", { name: "Verify", exact: true }).click();
    await page.getByText("The code is not right").waitFor({ state: "visible", timeout: 15_000 });
    log("wrong code refused");
  } else if (!secret) {
    throw new Error(`MFA already enrolled for ${u.email} but TestUser.secret is empty`);
  }
  await page.getByLabel("Six digit code").fill(totpCode(secret, totpStep(Date.now())));
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  await page.locator("a.skip-link").waitFor({ state: "attached", timeout: 30_000 });
  log("correct code opens the console");
  return secret;
}

/** Fill every visible field of the first form in main with synthetic values, the way a person would. */
export async function fillForm(page: Page): Promise<void> {
  const main = page.locator("main").first();
  const inputs = main.locator("input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([disabled]), textarea:not([disabled]), select:not([disabled])");
  const n = await inputs.count();
  for (let i = 0; i < n; i++) {
    const el = inputs.nth(i);
    if (!(await el.isVisible())) continue;
    const tag = await el.evaluate((e) => e.tagName.toLowerCase());
    const type = (await el.getAttribute("type")) ?? "";
    if (tag === "select") {
      const options = await el.locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value).filter(Boolean));
      if (options.length) await el.selectOption(options[0]!);
    } else if (type === "email") await el.fill("synthetic.contact@test.invalid");
    else if (type === "number") await el.fill("10");
    else if (type === "date") await el.fill("2026-12-01");
    else if (type === "url") await el.fill("https://example.test/synthetic");
    else if (type === "tel") await el.fill("+264811234567");
    else if (!(await el.inputValue())) await el.fill("Synthetic journey value");
  }
}
