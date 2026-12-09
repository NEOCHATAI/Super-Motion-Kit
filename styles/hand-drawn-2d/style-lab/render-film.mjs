// node render-film.mjs --stills 0,2.5,7   |  --sheet 1.0  |  --scan  |  --video out.mp4 [--from a --to b] [--w 1080]
import { createServer } from "node:http"; import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join, dirname, extname } from "node:path"; import { fileURLToPath } from "node:url"; import { spawn, execFileSync } from "node:child_process";
import { chromium } from "playwright";
import { launchOptions } from "../../../tools/kitconfig.mjs";
const A = {}; const av = process.argv.slice(2); for (let i = 0; i < av.length; i++) if (av[i].startsWith("--")) A[av[i].slice(2)] = av[i + 1] && !av[i + 1].startsWith("--") ? av[++i] : true;
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), qa = join(root, "qa", "film"); mkdirSync(qa, { recursive: true });
const srv = createServer((q, r) => { try { const f = join(root, decodeURIComponent(q.url.split("?")[0])); r.writeHead(200, { "content-type": { ".js": "text/javascript", ".html": "text/html", ".json": "application/json" }[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); } catch { r.writeHead(404); r.end(); } }).listen(8732);
const b = await chromium.launch(launchOptions());
const pg = await b.newPage(); pg.on("pageerror", e => console.log("ERR", e.message)); pg.on("console", m => console.log("page:", m.text()));
await pg.goto("http://localhost:8732/style-lab/film.html"); await pg.waitForFunction(() => window.ready, null, { timeout: 30000 });
const DUR = await pg.evaluate(() => window.DUR);
const grab = async (t, w, h, fmt) => Buffer.from((await pg.evaluate(([t, w, h, f]) => draw(t, w, h, f), [t, w, h, fmt])).split(",")[1], "base64");
if (A.stills) for (const t of String(A.stills).split(",").map(Number)) writeFileSync(join(qa, `still-${t.toFixed(2)}.png`), await grab(t, 1080, 1920, "image/png"));
if (A.sheet) {
  const step = Number(A.sheet), dir = join(qa, "_sheet"); mkdirSync(dir, { recursive: true }); let n = 0;
  for (let t = 0; t < DUR; t += step) writeFileSync(join(dir, String(n++).padStart(3, "0") + ".jpg"), await grab(t, 270, 480, "image/jpeg"));
  const cols = 10, rows = Math.ceil(n / cols);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", join(dir, "%03d.jpg"), "-vf", `tile=${cols}x${rows}:padding=4`, "-frames:v", "1", join(qa, A.name ? `sheet-${A.name}.jpg` : "sheet.jpg")]);
}
if (A.scan) { const bad = {}; for (let t = 0; t < DUR; t += 1 / 12) { await pg.evaluate(t => draw(t, 108, 192), t); const o = await pg.evaluate(() => window.lastOverlaps); for (const x of o) (bad[x] ||= []).push(t.toFixed(2)); } console.log("overlaps:", JSON.stringify(Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, v.length + " frames, first " + v[0]])))); }
if (A.video) {
  mkdirSync(dirname(String(A.video)), { recursive: true });
  const W = Number(A.w || 1080), H = Math.round(W * 16 / 9), from = Number(A.from || 0), to = Number(A.to || DUR), fps = Number(A.fps || 60);
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(fps), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", "-r", String(fps), A.video], { stdio: ["pipe", "inherit", "inherit"] });
  const n = Math.round((to - from) * fps), t0 = Date.now();
  for (let i = 0; i < n; i++) { const buf = await grab(from + i / fps, W, H, "image/jpeg"); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once("drain", r)); if (i % 300 === 0) console.log(`frame ${i}/${n} ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
  ff.stdin.end(); await new Promise(r => ff.on("close", r)); console.log("video done", ((Date.now() - t0) / 1000).toFixed(0) + "s");
}
await b.close(); srv.close();
