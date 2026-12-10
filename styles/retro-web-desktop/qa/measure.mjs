// Text bounds QA: for sample times, every visible text node inside the page area or a dialog must sit in x 110-970 and y 300-1250
// (secondary furniture below 1250 is listed, not failed), and nothing inside an LCD may be clipped.
// usage: node qa/measure.mjs 0 5.9 12.0 ...   (times in seconds; build hf/index.html first)
import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { launchOptions } from "../../../tools/kitconfig.mjs";
const QA = path.dirname(fileURLToPath(import.meta.url));
const times = process.argv.slice(2).map(Number);
const browser = await chromium.launch(launchOptions({ args: ["--allow-file-access-from-files"] }));
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.goto(pathToFileURL(path.join(QA, "..", "hf", "index.html")).href);
await page.waitForFunction(() => document.body.dataset.ready === "1");
let bad = 0;
for (const t of times) {
  await page.evaluate((t) => window.__renderAt(t), t);
  const res = await page.evaluate(() => {
    const out = [];
    const vis = (el) => { for (let e = el; e && e.id !== "root"; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === "none" || +cs.opacity < 0.05) return false; } return true; };
    const inZone = (el) => !!el.closest("#pgc, .dlg") && !el.closest("[style*='top:1290px'],[style*='top:1370px']");
    const w = document.createTreeWalker(document.getElementById("root"), NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode()); ) {
      const s = n.textContent.trim(); if (!s) continue;
      const el = n.parentElement; if (!vis(el) || !inZone(el)) continue;
      const clipPath = el.closest(".pg") && getComputedStyle(el.closest(".pg")).clipPath;
      const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (!b.width) continue;
      out.push({ s: s.slice(0, 40), x0: Math.round(b.left), x1: Math.round(b.right), y0: Math.round(b.top), y1: Math.round(b.bottom), clipPath });
    }
    const clip = [...document.querySelectorAll(".lcd")].filter((e) => vis(e) && e.scrollWidth > e.clientWidth + 1).map((e) => e.id || e.className);
    return { out, clip };
  }, t);
  for (const o of res.out) {
    const side = o.x0 < 110 || o.x1 > 970, vert = o.y0 < 300 || o.y1 > 1250;
    if (side || vert) { console.log(`t=${t} ${side ? "X" : ""}${vert ? "Y" : ""}  "${o.s}"  x ${o.x0}-${o.x1}  y ${o.y0}-${o.y1}`); bad++; }
  }
  if (res.clip.length) { console.log(`t=${t} LCD clipped:`, res.clip); bad++; }
}
console.log("done, flagged", bad);
await browser.close();
