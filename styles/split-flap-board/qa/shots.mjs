// Quick stills straight from the composition plus a time-stamped contact sheet. usage: node qa/shots.mjs <outname> <t1> <t2> ...
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import { launchOptions } from "../../../tools/kitconfig.mjs";
const QA = path.dirname(fileURLToPath(import.meta.url));
const [name, ...ts] = process.argv.slice(2);
const dir = path.join(QA, "stills", name);
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch(launchOptions({ args: ["--allow-file-access-from-files"] }));
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto(pathToFileURL(path.join(QA, "..", "hf", "index.html")).href);
await page.waitForFunction(() => document.body.dataset.ready === "1", null, { timeout: 20000 }).catch(() => {});
if (errors.length) console.log("ERRORS:", errors.slice(0, 5));
let i = 0;
for (const t of ts.map(Number)) {
  await page.evaluate((t) => window.__renderAt(t), t);
  await page.screenshot({ path: path.join(dir, `${String(i++).padStart(3, "0")}.png`) });
}
await browser.close();
// contact sheet, 6 across, time stamped
fs.copyFileSync(path.join(QA, "..", "hf", "assets", "fonts", "BarlowCondensed-Bold.ttf"), path.join(dir, "_l.ttf"));
ts.forEach((t, k) => {
  const n = String(k).padStart(3, "0");
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", `${n}.png`, "-vf", `scale=360:640,format=rgb24,drawtext=text='${t}':fontfile=_l.ttf:fontsize=30:fontcolor=white:box=1:boxcolor=black@0.8:x=6:y=602,format=rgb24`, `t${n}.png`], { cwd: dir });
});
const cols = Math.min(6, ts.length), rows = Math.ceil(ts.length / cols);
execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-framerate", "1", "-i", "t%03d.png", "-vf", `tile=${cols}x${rows}:nb_frames=${ts.length}:padding=6:color=0x777777`, "-frames:v", "1", path.join(QA, `${name}.jpg`)], { cwd: dir });
for (const f of fs.readdirSync(dir)) if (f.startsWith("t") || f === "_l.ttf") fs.rmSync(path.join(dir, f));
console.log("sheet", name, ts.length, "stills");
