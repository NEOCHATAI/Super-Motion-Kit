// Frame-by-frame capture of film/index.html with Playwright + ffmpeg. Needs a real GPU (WebGL, shadows) and ffmpeg on PATH.
// usage (from this folder):
//   node render.mjs stills 0 6.3 10.6 ...      -> ../qa/f-<t>.png        look at frames first
//   node render.mjs video out.mp4 [t0 t1]      -> silent 60 fps picture; with t0 t1 only that part (a 2 s smoke test takes under a minute)
//   node render.mjs cues                       -> ../audio/cues.json     the film's own sound cues, for audio/mix.py
// Run long renders one at a time (see the kit's CLAUDE.md on the render lock).
import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { launchOptions } from "../../../tools/kitconfig.mjs";
const D = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(D, "..");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".ttf": "font/ttf", ".png": "image/png", ".json": "application/json", ".jpg": "image/jpeg" };
const srv = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0])); fs.readFile(p, (e, b) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { "content-type": MIME[path.extname(p)] || "application/octet-stream" }); res.end(b); } }); }).listen(0);
const port = srv.address().port;
const [mode, ...rest] = process.argv.slice(2);
// Windows: ask Chromium for Direct3D 11 (fast, real GPU). Other systems: Chromium's default GL backend.
const b = await chromium.launch(launchOptions({ args: [...(process.platform === "win32" ? ["--use-angle=d3d11"] : []), "--ignore-gpu-blocklist", "--enable-webgl"] }));
const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
p.on("console", (m) => { if (m.type() === "error") console.log("[page]", m.text()); }); p.on("pageerror", (e) => console.log("[pageerror]", String(e).slice(0, 400)));
await p.goto(`http://localhost:${port}/film/index.html`); await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 }); await p.evaluate(() => document.fonts.ready);
if (mode === "stills") { fs.mkdirSync(path.join(ROOT, "qa"), { recursive: true }); for (const t of rest.map(Number)) { await p.evaluate((x) => window.setT(x), t); await p.waitForTimeout(120); await p.screenshot({ path: path.join(ROOT, "qa", `f-${t.toFixed(2)}.png`) }); console.log("wrote", t); } }
else if (mode === "cues") { const c = await p.evaluate(() => window.CUES); fs.mkdirSync(path.join(ROOT, "audio"), { recursive: true }); fs.writeFileSync(path.join(ROOT, "audio", "cues.json"), JSON.stringify(c, null, 1)); console.log("cues", c.length); }
else if (mode === "video") {
  const out = rest[0]; const dur = await p.evaluate(() => window.DUR); const t0 = Number(rest[1] ?? 0), t1 = Number(rest[2] ?? dur + 0.05);
  const ff = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-framerate", "60", "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-pix_fmt", "yuv420p", "-r", "60", out], { stdio: ["pipe", "inherit", "inherit"] });
  const n = Math.round((t1 - t0) * 60); const T0 = Date.now();
  for (let i = 0; i < n; i++) { const t = t0 + i / 60; await p.evaluate((x) => window.setT(x), t); const buf = await p.screenshot({ type: "jpeg", quality: 95 }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r)); if (i % 120 === 0) console.log(`frame ${i}/${n} t=${t.toFixed(2)} ${((Date.now() - T0) / 1000).toFixed(0)}s`); }
  ff.stdin.end(); await new Promise((r) => ff.on("close", r));
}
await b.close(); srv.close();
