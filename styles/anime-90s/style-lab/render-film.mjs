// node render-film.mjs --stills 0,2.5   |  --sheet 1.0 [--name x --from a --to b]  |  --scan  |  --video out.mp4 [--from a --to b]
import { createServer } from "node:http"; import { readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname, extname } from "node:path"; import { fileURLToPath } from "node:url"; import { spawn, execFileSync } from "node:child_process";
import { chromium } from "playwright";
import { launchOptions } from "../../../tools/kitconfig.mjs";
const A = {}; const av = process.argv.slice(2); for (let i = 0; i < av.length; i++) if (av[i].startsWith("--")) A[av[i].slice(2)] = av[i + 1] && !av[i + 1].startsWith("--") ? av[++i] : true;
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), qa = join(root, "qa", "film"); mkdirSync(qa, { recursive: true });
const types = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".ttf": "font/ttf" };
const srv = createServer((q, r) => { try { const f = join(root, decodeURIComponent(q.url.split("?")[0])); r.writeHead(200, { "content-type": types[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); } catch { r.writeHead(404); r.end(); } });
await new Promise(res => srv.listen(0, "127.0.0.1", res));
const b = await chromium.launch(launchOptions());
const pg = await b.newPage(); let errors = 0; pg.on("pageerror", e => { errors++; console.log("ERR", e.message, (e.stack || "").split("\n").slice(0, 4).join(" | ")); }); pg.on("console", m => console.log("page:", m.text()));
await pg.goto(`http://127.0.0.1:${srv.address().port}/style-lab/film.html`); await pg.waitForFunction(() => window.ready, null, { timeout: 30000 });
const DUR = await pg.evaluate(() => window.DUR);
const grab = async (t, w, h, fmt) => Buffer.from((await pg.evaluate(([t, w, h, f]) => draw(t, w, h, f), [t, w, h, fmt])).split(",")[1], "base64");
const from = Number(A.from || 0), to = Number(A.to || DUR);
if (A.stills) for (const t of String(A.stills).split(",").map(Number)) writeFileSync(join(qa, `still-${t.toFixed(2)}.png`), await grab(t, 1080, 1920, "image/png"));
if (A.sheet) {
  const step = Number(A.sheet), dir = join(qa, "_sheet"); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); let n = 0;
  for (let t = from + (from ? 0 : 0); t < to - 1e-6; t += step) writeFileSync(join(dir, String(n++).padStart(3, "0") + ".jpg"), await grab(t, 270, 480, "image/jpeg"));
  const cols = Number(A.cols || 9), rows = Math.ceil(n / cols);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", join(dir, "%03d.jpg"), "-vf", `tile=${cols}x${rows}:padding=4:color=white`, "-frames:v", "1", join(qa, `sheet${A.name ? "-" + A.name : ""}.jpg`)]);
  console.log("sheet", n, "frames");
}
if (A.scan) {
  const bad = {}, hit = {}; let frames = 0;
  for (let t = 0; t < DUR; t += 1 / 12) {
    await pg.evaluate(t => draw(t, 270, 480, null), t); const L = await pg.evaluate(() => window.last); frames++;
    for (const x of L.text) if (x.x0 < 110 || x.x1 > 970 || x.y0 < 300 || x.y1 > 1250) { const k = `${L.shot} "${x.text}"`; (bad[k] ||= { n: 0, t: t.toFixed(2), box: [x.x0, x.x1, x.y0, x.y1] }).n++; }
    for (let i = 0; i < L.actors.length; i++) for (let j = i + 1; j < L.actors.length; j++) {
      const p = L.actors[i], q = L.actors[j], w = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), h = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0);
      if (w > 12 && h > 12) { const k = `${L.shot} ${p.name}+${q.name}`; const e = (hit[k] ||= { n: 0, t: t.toFixed(2), w: 0, h: 0 }); e.n++; e.w = Math.max(e.w, Math.round(w)); e.h = Math.max(e.h, Math.round(h)); }
    }
  }
  console.log("scanned", frames, "drawings"); console.log("text outside safe zone:", JSON.stringify(bad, null, 0)); console.log("actor box overlaps:", JSON.stringify(hit, null, 0));
}
if (A.video) {
  mkdirSync(dirname(String(A.video)), { recursive: true });
  const W = Number(A.w || 1080), H = Math.round(W * 16 / 9), fps = Number(A.fps || 60);
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(fps), "-i", "-", "-vf", "scale=in_range=pc:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-color_range", "tv", "-r", String(fps), A.video], { stdio: ["pipe", "inherit", "inherit"] });
  const n = Math.round((to - from) * fps), t0 = Date.now();
  for (let i = 0; i < n; i++) { const buf = await grab(from + i / fps, W, H, "image/jpeg"); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once("drain", r)); if (i % 300 === 0) console.log(`frame ${i}/${n} ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
  ff.stdin.end(); await new Promise(r => ff.on("close", r)); console.log("video done", ((Date.now() - t0) / 1000).toFixed(0) + "s", "page errors", errors);
}
await b.close(); srv.close();
