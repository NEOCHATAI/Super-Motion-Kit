#!/usr/bin/env node
// av-sync.mjs — did the render keep sound and picture together? Cross-correlates the rendered audio with the mix
// (energy envelopes, 1 ms resolution, ±100 ms). Expect 0.0 ms.
// usage: node av-sync.mjs renders/draft.mp4 assets/bgm/mix.wav
import { execFileSync } from 'node:child_process';

const [render, mix] = process.argv.slice(2);
if (!render || !mix) { console.error('usage: node av-sync.mjs <render.mp4> <mix.wav>'); process.exit(1); }
const SR = 48000, H = 48;
const dec = (f) => { const r = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-vn', '-f', 'f32le', '-ac', '1', '-ar', String(SR), 'pipe:1'], { maxBuffer: 1 << 30 }); return new Float32Array(r.buffer, r.byteOffset, Math.floor(r.length / 4)); };
const env = (x) => { const n = Math.floor(x.length / H), e = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < H; j++) s += x[i * H + j] ** 2; e[i] = Math.sqrt(s / H); } return e; };
const a = env(dec(mix)), b = env(dec(render));
let best = -Infinity, lag = 0;
for (let l = -100; l <= 100; l++) { let s = 0; for (let i = 200; i < a.length - 200; i++) s += a[i] * (b[i + l] || 0); if (s > best) { best = s; lag = l; } }
const ms = (lag * H) / SR * 1000;
console.log(`render audio vs mix: ${ms.toFixed(1)} ms ${Math.abs(ms) <= 2 ? '✓ in sync' : '✗ (positive = render audio late)'}`);
process.exit(Math.abs(ms) <= 2 ? 0 : 1);
