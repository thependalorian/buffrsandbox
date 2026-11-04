// Self-test and mutation proof for the accessibility gate: a clean page has no violations, and each injected defect is found.
import assert from "node:assert/strict";
import { audit, NOT_COVERED } from "./a11y-audit.mjs";

const page = (body, lang = "en") => `<!doctype html><html lang="${lang}"><head><title>t</title></head><body>${body}</body></html>`;
const clean = page(`<main><h1>Title</h1><img src="a.png" alt="A chart"><label for="x">Name</label><input id="x"><button type="button">Go</button></main>`);
const ids = async (html) => (await audit(html)).map((v) => v.id);

assert.deepEqual(await ids(clean), [], "clean page passes");
assert.ok((await ids(page(`<main><h1>T</h1><img src="a.png"></main>`))).includes("image-alt"), "mutation: image without alt is found");
assert.ok((await ids(page(`<main><h1>T</h1><input id="x"></main>`))).includes("label"), "mutation: input without a label is found");
assert.ok((await ids(page(`<div><h1>T</h1><p>text</p></div>`))).includes("region"), "mutation: content outside a landmark is found");
assert.ok((await ids(page(`<main><h1>T</h1><button></button></main>`))).includes("button-name"), "mutation: button without a name is found");
assert.ok((await ids(page(`<main><h1>T</h1></main>`, ""))).includes("html-has-lang"), "mutation: missing language is found");
assert.ok(NOT_COVERED.includes("color-contrast"), "the limit of jsdom is stated, not hidden");
process.stdout.write("a11y-audit self-test and mutation proof passed\n");
