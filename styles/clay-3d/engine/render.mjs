// node engine/render.mjs --stills 0,4.95,12.6        full-quality stills -> qa/stills
// node engine/render.mjs --sheet 0.9 [--name v1]     contact sheet      -> qa/sheet-v1.jpg
// node engine/render.mjs --check                     title layout on every pose -> qa/layout.txt
// node engine/render.mjs --video renders/picture.mp4 [--from a --to b --samples 36 --workers 1]
// node engine/render.mjs --styles hook,field         Phase 1 style tests
import { createServer } from "node:http";
import { readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, execFileSync } from "node:child_process";
import { chromium } from "playwright";
import { launchOptions } from "../../../tools/kitconfig.mjs";
const A = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith("--")) A[av[i].slice(2)] = av[i + 1] && !av[i + 1].startsWith("--") ? av[++i] : true;
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), qa = join(root, "qa");
const types = { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html", ".json": "application/json", ".ttf": "font/ttf" };
const srv = createServer((q, r) => {
  try { const f = join(root, decodeURIComponent(q.url.split("?")[0])); const body = readFileSync(f); r.writeHead(200, { "content-type": types[extname(f)] || "application/octet-stream" }); r.end(body); }
  catch { r.writeHead(404); r.end(); }
});
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const browser = await chromium.launch(launchOptions({ args: ["--use-gl=angle", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] }));
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log("page:", m.text().slice(0, 600)); });
const open = async (html) => { await page.goto(`http://127.0.0.1:${srv.address().port}/engine/${html}`); await page.waitForFunction(() => window.ready, null, { timeout: 120000 }); };
const buf = (url) => Buffer.from(url.split(",")[1], "base64");
mkdirSync(qa, { recursive: true });
if (A.video) mkdirSync(dirname(String(A.video)), { recursive: true });

if (A.styles) {
  await open("styles.html");
  const out = join(qa, "style"); mkdirSync(out, { recursive: true });
  for (const name of String(A.styles).split(",")) {
    const r = await page.evaluate(([n, s]) => window.shot(n, s), [name, Number(A.samples || 64)]);
    writeFileSync(join(out, `${name}.png`), buf(r.url));
    console.log(`${name}: build ${Math.round(r.build)} ms, render ${Math.round(r.render)} ms, layout issues: ${r.layout ? JSON.stringify(r.layout.issues) : "-"}`);
  }
} else {
  await open("film.html");
  const DUR = await page.evaluate(() => window.DUR);
  const grab = (t, o, fmt, q) => page.evaluate(([t, o, f, q]) => window.frame(t, o, f, q), [t, o, fmt, q]).then(buf);
  if (A.stills) {
    const out = join(qa, "stills"); mkdirSync(out, { recursive: true });
    for (const t of String(A.stills).split(",").map(Number)) {
      const t0 = Date.now();
      writeFileSync(join(out, `t${t.toFixed(2).padStart(5, "0")}.jpg`), await grab(t, { samples: Number(A.samples || 56), uiSamples: 16 }, "image/jpeg", 0.93));
      console.log("still", t, Date.now() - t0, "ms");
    }
  }
  if (A.sheet) {
    const step = Number(A.sheet), dir = join(qa, "_sheet"); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    const times = A.times ? String(A.times).split(",").map(Number) : [];
    if (!times.length) for (let t = Number(A.from || 0); t < Number(A.to || DUR); t += step) times.push(t);
    let n = 0;
    for (const t of times) {
      writeFileSync(join(dir, String(n++).padStart(3, "0") + ".jpg"), await grab(t, { samples: Number(A.samples || 20), uiSamples: 6 }, "image/jpeg", 0.9));
    }
    const cols = Number(A.cols || 8), rows = Math.ceil(n / cols);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", join(dir, "%03d.jpg"), "-vf", `scale=270:480,tile=${cols}x${rows}:padding=4:color=black`, "-frames:v", "1", "-q:v", "3", join(qa, `sheet-${A.name || "film"}.jpg`)]);
    console.log("sheet", n, "frames");
  }
  if (A.check) {
    const bad = {};
    const total = await page.evaluate(async () => {
      let n = 0; const out = {};
      for (let k = 0; k < Math.floor(window.DUR * 12); k++) {
        const t = k / 12 + 0.001, r = window.film.layout(t);
        for (const x of r.issues) (out[x] ||= []).push(+t.toFixed(2));
        n++;
      }
      return { n, out };
    });
    const lines = Object.entries(total.out).map(([k, v]) => `${k}  | ${v.length} poses, ${v[0]}..${v[v.length - 1]} s`);
    writeFileSync(join(qa, "layout.txt"), `${total.n} poses checked, safe zone x 110-930, y 300-1250\n` + (lines.join("\n") || "no issues") + "\n");
    console.log(`layout: ${total.n} poses, ${lines.length} issue kinds`); console.log(lines.slice(0, 30).join("\n"));
  }
  if (A.video) {
    const fps = 60, from = Number(A.from || 0), to = Number(A.to || DUR), samples = Number(A.samples || 36);
    const out = resolve(root, A.video); mkdirSync(dirname(out), { recursive: true });
    const first = Math.round(from * fps), n = Math.round(to * fps) - first, t0 = Date.now();
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(fps), "-i", "-",
      "-vf", "scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p",
      "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-r", String(fps), "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv", out], { stdio: ["pipe", "inherit", "inherit"] });
    for (let i = 0; i < n; i++) {
      const b = await grab((first + i) / fps, { samples, uiSamples: 10 }, "image/jpeg", 0.95);
      if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once("drain", r));
      if (i % 240 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    }
    ff.stdin.end(); await new Promise((r) => ff.on("close", r));
    console.log("video done", out, ((Date.now() - t0) / 1000).toFixed(0), "s");
  }
}
await browser.close(); srv.close();
