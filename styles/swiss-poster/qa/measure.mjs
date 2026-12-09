// True ink box of every text element at many times: renders each one alone on transparency and reads its alpha.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { launchOptions } from "../../../tools/kitconfig.mjs";
const QA = path.dirname(fileURLToPath(import.meta.url));
const times = [0, 5.9, 7.9, 10.8, 11.9, 12.9, 14.6, 15.9, 17.4, 19.9, 21.5, 22.7, 25.0, 26.8, 28.0, 29.0, 31.0, 33.8, 35.9, 39.2, 41.5, 42.6, 43.55, 44.4, 47.9, 49.4, 51.4, 53.3, 54.9, 56.5, 57.5];
const browser = await chromium.launch(launchOptions({ args: ["--allow-file-access-from-files"] }));
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.goto(pathToFileURL(path.join(QA, "..", "hf", "index.html")).href);
await page.waitForFunction(() => document.body.dataset.ready === "1");
const reader = await browser.newPage();
const bbox = (b64) => reader.evaluate(async (b64) => {
  const i = new Image(); i.src = "data:image/png;base64," + b64; await i.decode();
  const c = new OffscreenCanvas(i.width, i.height), g = c.getContext("2d"); g.drawImage(i, 0, 0);
  const d = g.getImageData(0, 0, i.width, i.height).data;
  let l = 1e9, r = -1, t = 1e9, bt = -1;
  for (let y = 0; y < i.height; y++) for (let x = 0; x < i.width; x++) if (d[(y * i.width + x) * 4 + 3] > 90) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > bt) bt = y; }
  return r < 0 ? null : { l, r: r + 1, t, b: bt + 1 };
}, b64);
const fails = [];
for (const time of times) {
  const ids = await page.evaluate((time) => {
    window.__renderAt(time);
    document.querySelectorAll("[data-mk]").forEach((e) => e.removeAttribute("data-mk"));
    let n = 0; const out = [];
    for (const e of document.querySelectorAll("#root *")) {
      if (e.closest("svg") || !e.offsetParent) continue;
      const own = [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
      const money = e.id.endsWith("-money");
      if (!own && !money) continue;
      if (e.parentElement.id.endsWith("-money") || e.id === "s9-not" || (e.parentElement.closest("span,[id$='-money']") && e.tagName === "SPAN" && !e.id.startsWith("s7-y"))) continue;
      let o = 1; for (let p = e; p && p.id !== "root"; p = p.parentElement) o *= +getComputedStyle(p).opacity;
      if (o < 0.5) continue;
      e.setAttribute("data-mk", n); out.push({ k: n++, text: e.textContent.trim().replace(/\s+/g, " ").slice(0, 28), id: e.id || e.closest("[id]").id, fine: !!e.id.match(/^s9-a/) });
    }
    return out;
  }, time);
  const boxes = [];
  for (const it of ids) {
    const st = await page.addStyleTag({ content: `html,body,#root,.sc{background:transparent!important}#root *{visibility:hidden!important}#root [data-mk="${it.k}"],#root [data-mk="${it.k}"] span,#root [data-mk="${it.k}"] b{visibility:visible!important;background:transparent!important;border-color:transparent!important}` });
    const png = await page.screenshot({ omitBackground: true });
    await st.evaluate((n) => n.remove());
    const b = await bbox(png.toString("base64"));
    if (b) boxes.push({ ...it, ...b });
  }
  for (const b of boxes) {
    const p = [];
    if (b.l < 110) p.push(`left ${b.l}`);
    if (b.r > 970) p.push(`right ${b.r}`);
    if (b.r > 962 && b.b > 900 && b.t < 1500) p.push(`near TikTok column ${b.r}`);
    if (b.t < 288 || b.b > 1262) p.push(`y ${b.t}-${b.b}`);
    if (p.length) fails.push(`t=${time} ${b.id} "${b.text}": ${p.join(", ")}`);
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], c = boxes[j];
    const ox = Math.min(a.r, c.r) - Math.max(a.l, c.l), oy = Math.min(a.b, c.b) - Math.max(a.t, c.t);
    if (ox > -6 && oy > -6) fails.push(`t=${time} TOUCH "${a.text}" [${a.l},${a.t},${a.r},${a.b}] x "${c.text}" [${c.l},${c.t},${c.r},${c.b}]`);
  }
}
await browser.close();
fs.writeFileSync(path.join(QA, "text_bounds.txt"), fails.join("\n") + "\n");
console.log(fails.length, "issues"); console.log(fails.join("\n"));
