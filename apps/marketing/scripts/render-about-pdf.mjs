// Chromium helper for build-about-share.py. No argument: print docs/about-share.html to docs/About-Buffr-Sandbox.pdf (A4, CSS page size).
// Argument "measure": print a JSON map of atom id to height in mm for docs/_about-measure.html (screen layout at the 182 mm content width).
import { chromium } from "playwright";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const docs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../docs");
const measure = process.argv[2] === "measure";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 900, height: 1200 } });
await page.goto(pathToFileURL(path.join(docs, measure ? "_about-measure.html" : "about-share.html")).href, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.waitForFunction(() => [...document.images].every((i) => i.complete));
if (measure) {
  const h = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".a")].map((e) => [e.dataset.id, (e.getBoundingClientRect().height * 25.4) / 96])));
  process.stdout.write(JSON.stringify(h));
} else {
  await page.pdf({ path: path.join(docs, "About-Buffr-Sandbox.pdf"), format: "A4", printBackground: true, preferCSSPageSize: true });
}
await browser.close();
