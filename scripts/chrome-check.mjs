// Opens every PDF in a directory in Chrome's built-in viewer and checks
// that it loads and shows the expected number of pages. This is the
// "reopens in Chrome" half of the output validity bar (docs/SPEC.md §11).
//
//   node scripts/chrome-check.mjs out/chrome results/chrome.json
//
// A file passes when the viewer loads it without an error and, if a
// <name>.json sidecar exists, shows the page count recorded there.
// Chrome is used when installed (channel "chrome"); otherwise
// Playwright's Chromium.

import { chromium } from "playwright";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [dir = "out/chrome", out = "results/chrome.json"] = process.argv.slice(2);
const TIMEOUT_MS = 20000;

async function launch() {
  try {
    return await chromium.launch({ channel: "chrome", headless: true });
  } catch {
    return await chromium.launch({ headless: true });
  }
}

async function expectedPages(file) {
  try {
    return JSON.parse(await readFile(file.replace(/\.pdf$/, ".json"), "utf8")).pages ?? null;
  } catch {
    return null;
  }
}

// The viewer lives in nested shadow roots; its toolbar shows "/ N".
const READ_PAGE_COUNT = `(() => {
  const walk = (root) => {
    for (const el of root.querySelectorAll("*")) {
      if (el.id && el.id.toLowerCase() === "pagelength") {
        const n = parseInt(el.textContent.replace(/[^0-9]/g, ""), 10);
        if (n > 0) return n;
      }
      if (el.shadowRoot) {
        const n = walk(el.shadowRoot);
        if (n) return n;
      }
    }
    return 0;
  };
  return walk(document);
})()`;

async function check(browser, file) {
  const page = await browser.newPage();
  const result = { file, loaded: false, pages: null, error: null };
  try {
    await page.goto(pathToFileURL(resolve(file)).href, { timeout: TIMEOUT_MS });
    const deadline = Date.now() + TIMEOUT_MS;
    while (Date.now() < deadline) {
      for (const frame of page.frames()) {
        const text = await frame.evaluate(() => document.body?.innerText ?? "").catch(() => "");
        if (/couldn.t load pdf|failed to load pdf/i.test(text)) {
          result.error = "viewer reported a load failure";
          return result;
        }
        const n = await frame.evaluate(READ_PAGE_COUNT).catch(() => 0);
        if (n > 0) {
          result.loaded = true;
          result.pages = n;
          return result;
        }
      }
      await page.waitForTimeout(200);
    }
    result.error = "viewer did not show a page count in time";
  } catch (err) {
    result.error = String(err?.message ?? err);
  } finally {
    await page.close();
  }
  return result;
}

const files = (await readdir(dir)).filter((f) => f.endsWith(".pdf")).sort().map((f) => join(dir, f));
if (files.length === 0) {
  console.error(`no PDFs in ${dir}`);
  process.exit(2);
}
const browser = await launch();
const results = [];
for (const f of files) {
  const r = await check(browser, f);
  const want = await expectedPages(f);
  if (want !== null && r.loaded && r.pages !== want) {
    r.loaded = false;
    r.error = `viewer shows ${r.pages} pages, expected ${want}`;
  }
  results.push(r);
  console.log(`${r.loaded ? "ok  " : "FAIL"} ${f}${r.pages ? ` (${r.pages} pages)` : ""}${r.error ? ` - ${r.error}` : ""}`);
}
await browser.close();
await mkdir(dirname(out), { recursive: true });
await writeFile(out, JSON.stringify(results, null, 1) + "\n");
const ok = results.filter((r) => r.loaded).length;
console.log(`\nchrome check: ${ok} / ${results.length} loaded`);
process.exit(ok === results.length ? 0 : 1);
