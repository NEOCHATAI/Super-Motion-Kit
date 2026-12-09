#!/usr/bin/env node
// write-index.mjs — write the root index.html straight from STORYBOARD.md, in the same shape product-launch-video's
// assemble-index.mjs produces (scene hosts mounting compositions/frames/*.html + one <audio>).
// Use it when scenes carry their own <video> (footage you want to punch/zoom/shake from the scene's timeline):
// HyperFrames renders sub-composition media fine, but assemble-index refuses it by workflow convention.
// After it: transitions.mjs inject/verify (if any transition_in isn't `cut`), then finalize-audio.mjs, lint, check.
// usage (project root): node write-index.mjs [--storyboard STORYBOARD.md] [--audio assets/bgm/mix.wav] [--ground #07090f]
//                       [--bars <song.json gridBar>]  (snaps starts to exact bar multiples) [--out index.html]
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const SB = opt('storyboard', 'STORYBOARD.md'), AUDIO = opt('audio', 'assets/bgm/mix.wav'), GROUND = opt('ground', '#07090f');
const OUT = opt('out', 'index.html');
let BAR = Number(opt('bars', NaN));
if (!Number.isFinite(BAR) && fs.existsSync('song.json')) BAR = JSON.parse(fs.readFileSync('song.json', 'utf8')).gridBar;

const md = fs.readFileSync(SB, 'utf8');
const frames = [];
for (const block of md.split(/\n## Frame /).slice(1)) {
  const dur = Number((/- duration:\s*([\d.]+)/.exec(block) || [])[1]);
  const src = (/- src:\s*(\S+)/.exec(block) || [])[1];
  if (!src || !Number.isFinite(dur)) throw new Error('frame block without src/duration: ' + block.slice(0, 60));
  frames.push({ id: path.basename(src, '.html'), src, dur });
}
let t = 0;
const r3 = (x) => Number(x.toFixed(3));
for (const f of frames) {
  // snap the start to the nearest bar multiple when it is within 5 ms of one (removes accumulated rounding)
  const s = Number.isFinite(BAR) && Math.abs(Math.round(t / BAR) * BAR - t) < 0.005 ? Math.round(t / BAR) * BAR : t;
  f.start = r3(s);
  t = s + f.dur;
}
const total = r3(Number.isFinite(BAR) && Math.abs(Math.round(t / BAR) * BAR - t) < 0.005 ? Math.round(t / BAR) * BAR : t);
const W = /format:\s*(\d+)x(\d+)/.exec(md) || [0, 1920, 1080];
const [w, h] = [W[1], W[2]];

const hosts = frames.map((f, i) => `      <div
        id="el-${f.id}"
        class="scene"
        data-composition-id="${f.id}"
        data-composition-src="${f.src}"
        data-start="${f.start}"
        data-duration="${f.dur}"
        data-track-index="${i % 2}"
      ></div>
`).join('\n');

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${w}, height=${h}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js" integrity="sha384-sG0Hv1tP1lZCk9KQmrIbY/XNwi+OY84GQqhMscbnsoBFqAz8KNCil1kvfL3Hbbk2" crossorigin="anonymous"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: ${w}px; height: ${h}px; overflow: hidden; background: #000; }
      #root { position: relative; width: ${w}px; height: ${h}px; overflow: hidden; background: ${GROUND}; }
      .scene { position: absolute; inset: 0; width: 100%; height: 100%; }
    </style>
  </head>
  <body>
    <!-- written by write-index.mjs from ${SB} -->
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${w}" data-height="${h}">
${hosts}
      <!-- BGM -->
      <audio id="el-bgm" src="${AUDIO}" data-start="0" data-duration="${total}" data-media-start="0" data-track-index="11" data-volume="1"></audio>
    </div>

    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
      (function () {
        var tl = window.__timelines["main"];
        tl.to({}, { duration: ${total} }, 0); // full-span anchor — main.duration() == composition total
      })();
    </script>
  </body>
</html>
`;
fs.writeFileSync(OUT, html);
console.log(`index → ${OUT}: ${frames.length} scenes, ${total} s` + (Number.isFinite(BAR) ? ` (starts snapped to bar ${BAR})` : ''));
frames.forEach((f) => console.log(`  ${f.id.padEnd(22)} ${String(f.start).padStart(7)} → ${r3(f.start + f.dur)}`));
