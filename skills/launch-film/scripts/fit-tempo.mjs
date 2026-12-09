#!/usr/bin/env node
// fit-tempo.mjs — find a song's REAL tempo, beat phase, drops and breakdowns, and pick where the film's cut starts.
//
// Why: a BPM tag or a quick estimate is usually a little off (one track tagged 87.78 really ran at 87.965, which
// drifted 85 ms off the picture by the end of a 49 s film). Fit the grid to the audio first, then build every frame
// on that grid.
//
// usage: node fit-tempo.mjs <song.mp3|wav> [--project <dir>] [--drop <n|seconds>] [--cold-bars 2]
//                           [--min 70] [--max 180] [--grid-bar <s>]
//   --project   writes <dir>/song.json and <dir>/assets/grid.js (window.MX_BAR, read by mx.js)
//   --drop      which detected drop to cut to (1 = strongest, default), or an exact source time in seconds
//   --cold-bars bars of song BEFORE the drop that the film opens on (default 2 → the drop lands at film 2 bars)
//   --grid-bar  force a film bar length (s); the mixer then time-stretches the music to fit (default = the song's bar)
// Needs ffmpeg on PATH. Deterministic; no dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--') && !isFlagValue(a));
function isFlagValue(a) { const i = args.indexOf(a); return i > 0 && args[i - 1].startsWith('--'); }
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
if (!file) { console.error('usage: node fit-tempo.mjs <song> [--project dir] [--drop n|sec] [--cold-bars 2]'); process.exit(1); }

const SR = 22050, H = 55, FPS = SR / H; // 2.5 ms onset frames
const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(SR), 'pipe:1'], { maxBuffer: 1 << 30 });
const x = new Float32Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 4));
const DUR = x.length / SR;

// ---- onset envelope: low band (kick) flux + full band flux, each mean-normalised ----
const n = Math.floor(x.length / H);
const lo = new Float32Array(n), fu = new Float32Array(n), eLo = new Float32Array(n), eFu = new Float32Array(n);
{
  const a = 1 - Math.exp((-2 * Math.PI * 150) / SR);
  let lp = 0, pl = 0, pf = 0;
  for (let i = 0; i < n; i++) {
    let el = 0, ef = 0;
    for (let j = 0; j < H; j++) { const v = x[i * H + j]; lp += a * (v - lp); el += lp * lp; ef += v * v; }
    eLo[i] = el; eFu[i] = ef;
    lo[i] = Math.max(0, el - pl); fu[i] = Math.max(0, ef - pf); pl = el; pf = ef;
  }
}
const norm = (v) => { let m = 0; for (const q of v) m += q; m = m / v.length || 1; return v.map((q) => q / m); };
const nl = norm(lo), nf = norm(fu);
const env = new Float32Array(n);
for (let i = 0; i < n; i++) env[i] = nl[i] + 0.5 * nf[i];
const interp = (v, p) => { const i = Math.floor(p), f = p - i; return i + 1 < v.length ? v[i] * (1 - f) + v[i + 1] * f : 0; };

// ---- 1. coarse tempo: autocorrelation (beat + half-bar lag) with a weak prior around 110 BPM ----
const MIN = Number(opt('min', 70)), MAX = Number(opt('max', 180));
const i0 = Math.floor(2 * FPS), i1 = n - Math.floor(2 * FPS);
let coarse = 0, coarseScore = -1;
for (let bpm = MIN; bpm <= MAX; bpm += 0.1) {
  const L = (60 / bpm) * FPS;
  let s = 0;
  for (let i = i0; i < i1 - 2 * L; i += 4) s += env[i] * (interp(env, i + L) + 0.5 * interp(env, i + 2 * L));
  s *= Math.exp(-0.5 * Math.pow(Math.log2(bpm / 110), 2));
  if (s > coarseScore) { coarseScore = s; coarse = bpm; }
}

// ---- 2. fine fit: BPM ±0.6 (0.002 steps) × phase (2 ms steps), score = onset energy on the beat grid ----
// phase is fitted on the kick band only: it is what you feel as the beat, and what a drop hits on
const win = (t) => { const k = Math.round(t * FPS); let s = 0; for (let d = -3; d <= 3; d++) s += nl[k + d] || 0; return s; };
let bpm = coarse, phase = 0, best = -1;
for (let b = coarse - 0.6; b <= coarse + 0.6; b += 0.002) {
  const B = 60 / b;
  for (let ph = 0; ph < B; ph += 0.002) {
    let s = 0;
    for (let t = 2 + ph; t < DUR - 2; t += B) s += win(t);
    if (s > best) { best = s; bpm = b; phase = ph; }
  }
}
const BEAT = 60 / bpm, BAR = 4 * BEAT;
const firstBeat = 2 + phase - Math.floor((2 + phase) / BEAT) * BEAT;

// drift check: best local offset per 15 s window against the fitted grid
// (windows with almost no kick — intros, breakdowns — carry no beat evidence and are marked "·", not judged)
const drift = [];
for (let w = 0; w + 15 <= DUR; w += 15) {
  let bo = 0, bs = -1, cnt = 0;
  for (let o = -0.05; o <= 0.05; o += 0.002) {
    let s = 0; cnt = 0;
    for (let t = firstBeat + Math.ceil((w - firstBeat) / BEAT) * BEAT + o; t < w + 15; t += BEAT) { s += win(t); cnt++; }
    if (s > bs) { bs = s; bo = o; }
  }
  drift.push([w, Math.round(bo * 1000), bs / Math.max(1, cnt)]);
}
const evid = drift.map((d) => d[2]).sort((p, q) => p - q), medEv = evid[Math.floor(evid.length / 2)] || 1;
for (const d of drift) d[3] = d[2] < 0.35 * medEv; // beatless window

// ---- 3. drops & breakdowns: energy of the next 4 bars vs the previous 4 bars, per beat ----
const beats = [];
for (let t = firstBeat; t < DUR; t += BEAT) beats.push(t);
const beatE = beats.map((t) => {
  const k0 = Math.round(t * FPS), k1 = Math.min(n, Math.round((t + BEAT) * FPS));
  let s = 0; for (let k = k0; k < k1; k++) s += eLo[k] + 0.5 * eFu[k];
  return s / Math.max(1, k1 - k0);
});
const span = 16; // beats = 4 bars
const ratio = beats.map((_, j) => {
  if (j < span || j + span > beats.length) return 0;
  let a = 0, b = 0;
  for (let k = j - span; k < j; k++) a += beatE[k];
  for (let k = j; k < j + span; k++) b += beatE[k];
  return 10 * Math.log10((b + 1e-12) / (a + 1e-12));
});
// a drop lands on its hit: snap each candidate (±3 beats) to where one bar of energy jumps most over the bar before
const barJump = (j) => {
  if (j < 4 || j + 4 > beats.length) return -1;
  let a = 0, b = 0;
  for (let k = j - 4; k < j; k++) a += beatE[k];
  for (let k = j; k < j + 4; k++) b += beatE[k];
  return b / (a + 1e-12);
};
const snap = (j) => { let bj = j, bs = -1; for (let d = -3; d <= 3; d++) { const v = barJump(j + d); if (v > bs) { bs = v; bj = j + d; } } return bj; };
const peaks = (sign, snapToHit) => {
  const out = [];
  const order = ratio.map((r, j) => [r * sign, j]).filter(([r]) => r > 1.5).sort((p, q) => q[0] - p[0]);
  for (const [r, j0] of order) {
    const j = snapToHit ? snap(j0) : j0;
    if (!out.some((o) => Math.abs(o.j - j) < 32)) out.push({ j, t: +beats[j].toFixed(4), dB: +(r * sign).toFixed(1) });
  }
  return out.slice(0, 4);
};
const drops = peaks(1, true), breakdowns = peaks(-1, false);
// how long each drop stays loud (until the next breakdown or the song's end) — a film needs ~35 s+ after its drop
for (const d of drops) {
  const nb = breakdowns.filter((b) => b.t > d.t).sort((p, q) => p.t - q.t)[0];
  d.loudFor = +((nb ? nb.t : DUR) - d.t).toFixed(1);
}
drops.sort((p, q) => p.t - q.t);

// ---- 4. choose the drop and the cut ----
const dropOpt = opt('drop', '1');
let dropT;
const byStrength = [...drops].sort((p, q) => q.dB - p.dB);
let snappedFrom = null;
if (/^\d+$/.test(dropOpt) && Number(dropOpt) <= drops.length) dropT = byStrength[Number(dropOpt) - 1]?.t;
else {
  // a time typed by ear ("the drop is at 2:26") is rarely on a beat: snap it to the nearest fitted beat,
  // or the whole film grid would sit off the music by up to half a beat
  const asked = Number(dropOpt);
  if (Number.isFinite(asked)) {
    const k = Math.round((asked - firstBeat) / BEAT);
    dropT = firstBeat + k * BEAT;
    if (Math.abs(dropT - asked) > 0.005) snappedFrom = asked;
  }
}
if (!Number.isFinite(dropT)) dropT = byStrength[0]?.t ?? firstBeat + 8 * BAR;
const COLD = Number(opt('cold-bars', 2));
const gridBar = Number(opt('grid-bar', BAR));
const mediaStart = +(dropT - COLD * BAR).toFixed(4);
const filmDrop = +(COLD * gridBar).toFixed(4);
const nextBreak = breakdowns.filter((b) => b.t > dropT).sort((p, q) => p.t - q.t)[0];

const song = {
  file: path.basename(file),
  bpm: +bpm.toFixed(3), beat: +BEAT.toFixed(5), bar: +BAR.toFixed(5), firstBeat: +firstBeat.toFixed(4),
  drops, breakdowns, chosenDrop: +dropT.toFixed(4), coldOpenBars: COLD,
  mediaStart, filmDrop, gridBar: +gridBar.toFixed(5),
  breakdownAfterDropFilm: nextBreak ? +(((nextBreak.t - mediaStart) * gridBar) / BAR).toFixed(3) : null,
  level: 0.4,
};

console.log(`song      ${song.file}  (${DUR.toFixed(1)} s)`);
console.log(`tempo     ${song.bpm} BPM   beat ${song.beat} s   bar ${song.bar} s   (coarse ${coarse.toFixed(1)})`);
console.log(`drift     ${drift.map(([w, o, , quiet]) => (quiet ? `${w}s:·` : `${w}s:${o}ms`)).join('  ')}${drift.some(([, o, , quiet]) => !quiet && Math.abs(o) > 20) ? '   ⚠ tempo wanders — check the song isn\'t live/rubato' : ''}`);
console.log(`drops     ${drops.map((d) => `${d.t}s (+${d.dB} dB, loud for ${d.loudFor}s)`).join('   ') || 'none found'}`);
console.log(`breaks    ${breakdowns.map((d) => `${d.t}s (${d.dB} dB)`).join('   ') || 'none found'}`);
console.log(`pick      --drop N = Nth strongest (default 1), or --drop <seconds>; choose one that stays loud for your film length`);
if (snappedFrom != null) console.log(`snap      --drop ${snappedFrom} s is between beats → using the nearest beat ${dropT.toFixed(4)} s (check the energy there; a drop starts where the loud section does)`);
console.log(`cut       start the song at ${mediaStart} s → the drop (${song.chosenDrop} s) lands at film ${filmDrop} s` + (song.breakdownAfterDropFilm != null ? `; the next breakdown arrives at film ${song.breakdownAfterDropFilm} s` : ''));
console.log(`grid      film BAR = ${song.gridBar} s${Math.abs(gridBar - BAR) > 1e-6 ? `  (music will be stretched ×${(gridBar / BAR).toFixed(5)})` : ''}`);
if (bpm < 85 || bpm > 160) console.log('note      if this BPM sounds half/double of what you feel, rerun with --min/--max around the felt tempo');

const proj = opt('project');
if (proj) {
  fs.writeFileSync(path.join(proj, 'song.json'), JSON.stringify({ ...song, file: path.relative(proj, path.resolve(file)).split(path.sep).join('/') }, null, 2));
  fs.mkdirSync(path.join(proj, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(proj, 'assets/grid.js'), `/* written by fit-tempo.mjs — the film's bar length; mx.js reads it */\nwindow.MX_BAR = ${song.gridBar};\n`);
  console.log(`wrote     ${path.join(proj, 'song.json')} and assets/grid.js`);
}
