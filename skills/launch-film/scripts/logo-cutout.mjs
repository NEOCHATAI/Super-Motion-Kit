#!/usr/bin/env node
// logo-cutout.mjs — turn a brand logo into clean, cropped PNG variants with real alpha. Never redraw a logo in CSS.
//   • logo on a WHITE/light background → keys the white out (true alpha via un-premultiply against white)
//   • logo already on TRANSPARENCY     → keeps its alpha as-is
// Writes (cropped to the artwork + 8 px):
//   logo-color.png  — the original colours                 (any ground that suits it)
//   logo-dark.png   — coloured parts kept, neutral parts → cream (for dark grounds: "blue mark + white wordmark")
//   logo-white.png  — everything cream                    (over flashes / photos / brand-colour grounds)
//   logo-ink.png    — everything ink                      (on light or brand-colour grounds)
//   logo-mark.png   — only the coloured parts             (when the mark alone should hit)
// usage: node logo-cutout.mjs <logo.png> <outDir> [--cream #f3f6fb] [--ink #0c111b] [--sat 60]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const [inFile, outDir] = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--')));
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
if (!inFile || !outDir) { console.error('usage: node logo-cutout.mjs <logo.png> <outDir>'); process.exit(1); }
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.replace('#', '').padEnd(6, '0').slice(i - 1, i + 1), 16));
const CREAM = hex(opt('cream', '#f3f6fb')), INK = hex(opt('ink', '#0c111b')), SAT = Number(opt('sat', 60));
fs.mkdirSync(outDir, { recursive: true });

const probe = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', inFile], { encoding: 'utf8' });
const [W, H] = probe.stdout.trim().split(',').map(Number);
const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', inFile, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 30 }).stdout;
const N = W * H;
let transparentPx = 0;
for (let i = 0; i < N; i++) if (raw[i * 4 + 3] < 250) transparentPx++;
const HAS_ALPHA = transparentPx > N * 0.05;

const A = new Float32Array(N), R = new Float32Array(N), G = new Float32Array(N), B = new Float32Array(N), colored = new Uint8Array(N);
let x0 = W, y0 = H, x1 = 0, y1 = 0;
for (let i = 0; i < N; i++) {
  const r = raw[i * 4], g = raw[i * 4 + 1], b = raw[i * 4 + 2], srcA = raw[i * 4 + 3] / 255;
  let a = HAS_ALPHA ? srcA : 1 - Math.min(r, g, b) / 255;
  if (a < 0.02) a = 0;
  A[i] = a;
  if (!a) continue;
  if (HAS_ALPHA) { R[i] = r; G[i] = g; B[i] = b; }
  else { const un = (c) => Math.max(0, Math.min(255, (c - 255 * (1 - a)) / a)); R[i] = un(r); G[i] = un(g); B[i] = un(b); }
  colored[i] = Math.max(R[i], G[i], B[i]) - Math.min(R[i], G[i], B[i]) > SAT ? 1 : 0;
  if (a > 0.1) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
}
const pad = 8;
x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
const CW = x1 - x0 + 1, CH = y1 - y0 + 1;

function write(name, colorFn, onlyColored = false) {
  const out = Buffer.alloc(CW * CH * 4);
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const i = (y + y0) * W + (x + x0), o = (y * CW + x) * 4;
    if (!A[i] || (onlyColored && !colored[i])) continue;
    const [r, g, b] = colorFn(i);
    out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = Math.round(A[i] * 255);
  }
  const file = path.join(outDir, name);
  const enc = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${CW}x${CH}`, '-i', '-', '-frames:v', '1', '-pix_fmt', 'rgba', file], { input: out });
  if (enc.status !== 0) throw new Error(enc.stderr.toString());
  console.log('wrote', file, `${CW}x${CH}`);
}
const own = (i) => [R[i], G[i], B[i]];
write('logo-color.png', own);
write('logo-dark.png', (i) => (colored[i] ? own(i) : CREAM));
write('logo-white.png', () => CREAM);
write('logo-ink.png', () => INK);
if (colored.some(Boolean)) write('logo-mark.png', own, true);
console.log(`source ${W}x${H} (${HAS_ALPHA ? 'had transparency — alpha kept' : 'white background keyed out'}) → crop ${CW}x${CH}; keep this aspect ratio everywhere`);
