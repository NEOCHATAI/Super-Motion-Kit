// Bounding-box check of every visible board element over the whole film. usage: node qa/measure.mjs
import path from "node:path"; import fs from "node:fs"; import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { launchOptions } from "../../../tools/kitconfig.mjs";
const D = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch(launchOptions({ args: ["--allow-file-access-from-files"] }));
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.goto(pathToFileURL(path.join(D, "../hf/index.html")).href);
await page.waitForFunction(() => document.body.dataset.ready === "1", null, { timeout: 15000 });
const bad = new Map();
for (let t = 0; t <= 57.2; t += 0.1) {
  const r = await page.evaluate((t) => {
    window.__renderAt(t); const out = [];
    const vis = (e) => { for (let n = e; n && n.id !== "root"; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity < 0.05) return false; } return true; };
    for (const g of document.querySelectorAll(".grp")) {
      if (g.style.display === "none") continue;
      for (const e of g.querySelectorAll(".row, .mono, .pass, .bar, .stamp, svg g[id^=le]")) {
        if (!vis(e)) continue;
        let b = e.getBoundingClientRect(); if (b.width < 2) continue;
        if (e.classList.contains("mono")) { const rg = document.createRange(); rg.selectNodeContents(e); b = rg.getBoundingClientRect(); if (+getComputedStyle(e).opacity < 0.99 || e.style.transform.includes("translateX(-") ) continue; }
        if (e.classList.contains("pass") || e.classList.contains("stamp")) { if (+getComputedStyle(e).opacity < 0.99) continue; }
        const txt = (e.textContent || e.id || e.className).trim().replace(/\s+/g, " ").slice(0, 26);
        if (b.left < 99 || b.right > 981 || b.top < 290 || b.bottom > 1262) out.push(`${e.className.toString().split(" ")[0]}:${txt} [${Math.round(b.left)},${Math.round(b.top)}-${Math.round(b.right)},${Math.round(b.bottom)}]`);
      }
    }
    return out;
  }, t);
  for (const x of r) { if (!bad.has(x.split(" [")[0])) bad.set(x.split(" [")[0], { first: t, box: x }); }
}
await browser.close();
console.log(bad.size ? [...bad.values()].map((v) => `t=${v.first.toFixed(1)} ${v.box}`).join("\n") : "all visible board elements inside x 99-981, y 290-1262");
