// Run after build.mjs. Dumps every tile flip (time, display, group) and the display list for the sound track. usage: node events.mjs
import path from "node:path"; import fs from "node:fs"; import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { launchOptions } from "../../../tools/kitconfig.mjs";
const D = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch(launchOptions({ args: ["--allow-file-access-from-files"] }));
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.goto(pathToFileURL(path.join(D, "../hf/index.html")).href);
await page.waitForFunction(() => document.body.dataset.ready === "1", null, { timeout: 15000 });
const ev = await page.evaluate(() => ({ flips: window.__flipEvents(), displays: window.__displays() }));
fs.writeFileSync(path.join(D, "../audio/flips.json"), JSON.stringify(ev));
console.log("flips", ev.flips.length, "displays", ev.displays.length);
await browser.close();
