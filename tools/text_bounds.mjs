// Text-bounds check: catches clipped, overflowing, off-safe-zone and overlapping text BEFORE a render.
//
//   node tools/text_bounds.mjs <hf folder>                       checks every hf/compositions/s*.html (static layout)
//   node tools/text_bounds.mjs <page.html> --times 0,5,12        page must expose window.__renderAt(t)
//   options: --select ".h1,.hand,.mono"   --safe 110,970,300,1250   (left,right,top,bottom)
//            --overlaps   also report touching text in composition mode (off there by default: every element of
//                         a scene is measured at once, including ones that never share the screen)
// Exit code 1 on any problem. It is a floor, not a replacement for looking at the frames.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { launchOptions } from "./kitconfig.mjs";

const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf("--" + name); return i < 0 ? def : argv[i + 1]; };
const target = path.resolve(argv[0] || ".");
const select = opt("select", ".h1,.hand,.mono,.hl-line,.tag");
const [left, right, top, bottom] = opt("safe", "60,1020,60,1860").split(",").map(Number);
const times = opt("times", "0").split(",").map(Number);
const overlaps = argv.includes("--overlaps") || !fs.statSync(target).isDirectory();

const browser = await chromium.launch(launchOptions({ args: ["--allow-file-access-from-files"] }));
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
const fails = [];
let measured = 0;

const check = async (label) => {
  await page.evaluate(() => document.fonts.ready);
  const res = await page.evaluate(({ select, left, right, top, bottom, overlaps }) => {
    const items = [...document.querySelectorAll(select)].filter((e) => {
      if (!e.textContent.trim() || e.querySelector(select)) return false;
      let o = 1; for (let p = e; p; p = p.parentElement) { const s = getComputedStyle(p); o *= +s.opacity; if (s.visibility === "hidden" || s.display === "none") return false; }
      return o >= 0.5;
    });
    const boxes = items.map((e) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect();
      return { text: e.textContent.trim().replace(/\s+/g, " ").slice(0, 36), l: b.left, r: b.right, t: b.top, b: b.bottom, over: e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 }; });
    const probs = [];
    for (const b of boxes) {
      const p = [];
      if (b.over) p.push("overflows its box");
      if (b.l < left) p.push(`left ${Math.round(b.l)} < ${left}`);
      if (b.r > right) p.push(`right ${Math.round(b.r)} > ${right}`);
      if (b.t < top) p.push(`top ${Math.round(b.t)} < ${top}`);
      if (b.b > bottom) p.push(`bottom ${Math.round(b.b)} > ${bottom}`);
      if (p.length) probs.push(`"${b.text}": ${p.join(", ")}`);
    }
    for (let i = 0; overlaps && i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], c = boxes[j];
      if (Math.min(a.r, c.r) - Math.max(a.l, c.l) > 4 && Math.min(a.b, c.b) - Math.max(a.t, c.t) > 4) probs.push(`"${a.text}" overlaps "${c.text}"`);
    }
    return { n: boxes.length, probs };
  }, { select, left, right, top, bottom, overlaps });
  measured += res.n;
  res.probs.forEach((p) => fails.push(`${label} ${p}`));
};

if (fs.statSync(target).isDirectory()) {
  const dir = path.join(target, "compositions");
  for (const f of fs.readdirSync(dir).filter((f) => /^s\d+\.html$/.test(f))) {
    const body = fs.readFileSync(path.join(dir, f), "utf8").replace(/^[\s\S]*?<template>/, "").replace(/<\/template>[\s\S]*$/, "").replace(/<script[\s\S]*?<\/script>/g, "");
    const tmp = path.join(target, `_measure_${f}`); // a real file in hf/ so relative font and image URLs resolve
    fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><style>body{margin:0;width:1080px;height:1920px;position:relative;overflow:hidden}</style><body>${body}</body>`);
    try { await page.goto(pathToFileURL(tmp).href); await check(f); } finally { fs.unlinkSync(tmp); }
  }
} else {
  await page.goto(pathToFileURL(target).href);
  for (const t of times) {
    await page.evaluate((t) => window.__renderAt && window.__renderAt(t), t);
    await check(`t=${t}`);
  }
}
await browser.close();
console.log(`${measured} text blocks measured, ${fails.length} problems`);
fails.forEach((f) => console.log(" FAIL", f));
process.exit(fails.length ? 1 : 0);
