#!/usr/bin/env node
// make-sfx.mjs — procedural sound design + the final mix for a launch film.
// 1. synthesises every cue in <project>/sfx-cues.mjs (deterministic: seeded noise), auto-balancing each sound kind
//    against the music at that exact moment → <project>/assets/sfx/sfx.wav (the stem)
// 2. cuts the song at song.json's mediaStart (time-stretching it onto the film grid when song.json's gridBar ≠ bar),
//    applies level / fade in-out / pre-hit gaps / ducks, sums the SFX bus, runs a look-ahead peak limiter
//    → <project>/assets/bgm/mix.wav (the index's single <audio> plays this; see finalize-audio.mjs)
// usage: node make-sfx.mjs <projectDir> [--cues sfx-cues.mjs] [--sfx 0.85] [--music <song.json level>] [--makeup 0]
//                          [--fade-out 1.8]        (SFX_REPORT=1 prints the balance table)
// Measure after: ffmpeg -i assets/bgm/mix.wav -af ebur128=peak=true -f null -  → aim ≈ −12 LUFS, true peak ≤ −1 dBTP
// (the HyperFrames render lands ~1.5–2 dB lower, ≈ −14 LUFS — right for Reels / TikTok / YouTube).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const argv = process.argv.slice(2);
const PROJECT = argv[0];
if (!PROJECT || PROJECT.startsWith('--')) throw new Error('usage: node make-sfx.mjs <projectDir> [--cues sfx-cues.mjs] [--sfx 0.85] [--music 0.4] [--makeup 0]');
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const SONG = JSON.parse(fs.readFileSync(path.join(PROJECT, 'song.json'), 'utf8'));
const { FRAMES, TOTAL, CUES, DUCKS = [], GAPS = [], MUSIC_OUTRO = null } = await import(pathToFileURL(path.resolve(PROJECT, opt('cues', 'sfx-cues.mjs'))).href);
const SFX_GAIN = Number(opt('sfx', 0.85));
const MUSIC_LEVEL = Number(opt('music', SONG.level ?? 0.4));
const MAKEUP = Math.pow(10, Number(opt('makeup', 0)) / 20);
const FADE_OUT = Number(opt('fade-out', 1.8));
// NO-MUSIC mode (song.json "file": null): an SFX-only soundtrack for a film the editor scores in post. Each sound kind is
// balanced against a virtual music bed of --ref dBFS RMS (default −18), and the limiter ceiling drops to --ceiling (−3 dBTP)
// so the music added later has headroom.
const NO_MUSIC = !SONG.file;
const REF_RMS = Math.pow(10, Number(opt('ref', -18)) / 20);
const TRACK = NO_MUSIC ? null : path.resolve(PROJECT, SONG.file);
const MEDIA_START = SONG.mediaStart ?? 0;
// When the film grid differs from the song's real bar (e.g. frames already built on a rounded BPM), the music is
// slowed/sped by gridBar/bar via asetrate + soxr (a 0.2% change is ≈3.5 cents — inaudible) so every beat lands on the picture.
const STRETCH_RATE = Math.abs((SONG.gridBar ?? SONG.bar) - SONG.bar) > 1e-6 ? Math.round((48000 * SONG.bar) / SONG.gridBar) : null;

const SR = 48000;
const N = Math.round(TOTAL * SR);
const TAU = Math.PI * 2;
const L = new Float32Array(N), R = new Float32Array(N), SEND = new Float32Array(N);

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const panGains = (p) => [Math.cos(((p + 1) * Math.PI) / 4) * Math.SQRT2, Math.sin(((p + 1) * Math.PI) / 4) * Math.SQRT2];
let CUR = 1; // per-cue balance multiplier (set by the auto-balance pass)
function put(k, l, r, send = 0) {
  if (k < 0 || k >= N) return;
  l *= CUR; r *= CUR;
  L[k] += l; R[k] += r;
  if (send) SEND[k] += (l + r) * 0.5 * send;
}
function putM(k, v, pan = 0, send = 0) { const [gl, gr] = panGains(pan); put(k, v * gl, v * gr, send); }

// RBJ biquad with per-sample coefficients (for sweeps)
function biquad() {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x, type, f, q = 0.707) => {
    const w = (TAU * Math.min(Math.max(f, 10), SR * 0.45)) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q);
    let b0, b1, b2;
    if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
    else if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; }
    else { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }
    const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}
const at = (t) => Math.round(t * SR);

// ---------- the sound palette ----------
const SOUNDS = {
  // whip-in: swells for `pre`, peaks AT the cue, then decays over `dur` while the band falls (a pass-by)
  whoosh(t, o, r) {
    const dur = o.dur ?? 0.45, pre = o.pre ?? 0.12, g = o.gain ?? 0.5, fHi = o.fHi ?? 3400, fLo = o.fLo ?? 420;
    const p0 = o.from === 'right' ? 0.75 : o.from === 'left' ? -0.75 : 0;
    const fl = biquad(), fr = biquad(), lo = biquad();
    const k0 = at(t - pre), n = at(pre + dur);
    for (let i = 0; i < n; i++) {
      const s = i / SR;
      const ph = s < pre ? s / pre : 1 - (s - pre) / dur;
      const env = s < pre ? Math.pow(s / pre, 2.5) : Math.pow(1 - (s - pre) / dur, 2.4);
      const f = fLo * Math.pow(fHi / fLo, ph);
      const nl = r() * 2 - 1, nr = r() * 2 - 1;
      const body = lo((nl + nr) * 0.5, 'lp', 240, 0.7) * 1.4;
      const yl = fl(nl, 'bp', f, 0.85) + body, yr = fr(nr, 'bp', f * 1.07, 0.85) + body;
      const pan = s < pre ? p0 : p0 * (1 - (s - pre) / dur);
      const [gl, gr] = panGains(pan);
      put(k0 + i, yl * env * g * gl * 1.6, yr * env * g * gr * 1.6, 0.18);
    }
  },
  swish(t, o, r) { SOUNDS.whoosh(t, { dur: 0.16, pre: 0.05, fLo: 1500, fHi: 6500, gain: o.gain ?? 0.24, from: o.pan > 0 ? 'right' : o.pan < 0 ? 'left' : undefined }, r); },
  // whip-out: builds from the cue and slams shut exactly at `to` (the cut)
  swell(t, o, r) {
    const dur = o.to - t, g = o.gain ?? 0.5;
    const fl = biquad(), fr = biquad(), lo = biquad();
    const k0 = at(t), n = at(dur);
    for (let i = 0; i < n; i++) {
      const p = i / n;
      const env = Math.pow(p, 2.3) * Math.min(1, (n - i) / (SR * 0.006));
      const f = 320 * Math.pow(12, p);
      const nl = r() * 2 - 1, nr = r() * 2 - 1;
      const body = lo((nl + nr) * 0.5, 'lp', 200 + 300 * p, 0.7) * 1.2;
      const [gl, gr] = panGains(-0.6 * p);
      put(k0 + i, (fl(nl, 'bp', f, 0.9) + body) * env * g * gl * 1.6, (fr(nr, 'bp', f * 1.05, 0.9) + body) * env * g * gr * 1.6, 0.12);
    }
  },
  impactS(t, o, r) {
    const g = o.gain ?? 0.7, pitch = o.pitch ?? 1, n = at(0.55);
    const hp = biquad(), lp = biquad();
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const s = i / SR;
      ph += (TAU * (46 + 120 * Math.exp(-s / 0.03)) * pitch) / SR;
      const body = Math.sin(ph) * Math.exp(-s / 0.14);
      const nz = r() * 2 - 1;
      const crack = hp(nz, 'hp', 1700, 0.7) * Math.exp(-s / 0.011) * 0.75;
      const thump = lp(nz, 'lp', 170, 0.7) * Math.exp(-s / 0.05) * 1.4;
      const atk = Math.min(1, s / 0.0008);
      const v = (Math.tanh((body + crack + thump) * 1.7) / 1.15) * g * atk;
      putM(at(t) + i, v, 0, 0.24);
    }
  },
  impactB(t, o, r) {
    const g = o.gain ?? 1, n = at(2.8);
    const lpc = biquad(), tl = biquad(), tr = biquad();
    let p1 = 0, p2 = 0;
    for (let i = 0; i < n; i++) {
      const s = i / SR;
      p1 += (TAU * (33 + 75 * Math.exp(-s / 0.085))) / SR;
      p2 += (TAU * (64 + 190 * Math.exp(-s / 0.028))) / SR;
      const sub = Math.sin(p1) * Math.exp(-s / 0.8);
      const body = Math.sin(p2) * Math.exp(-s / 0.2) * 0.75;
      const nz = r() * 2 - 1;
      const crack = lpc(nz, 'lp', 600 + 9000 * Math.exp(-s / 0.07), 0.7) * Math.exp(-s / 0.1) * 1.0;
      const tailL = tl(r() * 2 - 1, 'lp', 230, 0.7) * Math.exp(-s / 0.65) * 0.9;
      const tailR = tr(r() * 2 - 1, 'lp', 230, 0.7) * Math.exp(-s / 0.65) * 0.9;
      const atk = Math.min(1, s / 0.0006);
      const m = sub + body + crack;
      put(at(t) + i, (Math.tanh((m + tailL) * 1.9) / 1.25) * g * atk, (Math.tanh((m + tailR) * 1.9) / 1.25) * g * atk, 0.42);
    }
  },
  subdrop(t, o) {
    const g = o.gain ?? 0.7, n = at(2.3);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const s = i / SR;
      ph += (TAU * (27 + 48 * Math.exp(-s / 0.42))) / SR;
      const env = Math.min(1, s / 0.008) * Math.exp(-s / 0.95);
      putM(at(t) + i, Math.tanh(Math.sin(ph) * 1.4) * env * g, 0, 0);
    }
  },
  riser(t, o, r) {
    const dur = o.to - t, g = o.gain ?? 0.4, k0 = at(t), n = at(dur);
    const fl = biquad(), fr = biquad();
    let a = 0, b2 = 0;
    for (let i = 0; i < n; i++) {
      const p = i / n, s = i / SR;
      const env = Math.pow(p, 2) * (0.25 + 0.75 * p) * Math.min(1, (n - i) / (SR * 0.006));
      const f = 300 * Math.pow(22, p), q = 1.1 + 4 * p;
      const fTone = 170 * Math.pow(6.5, Math.pow(p, 1.25));
      a += (TAU * fTone) / SR; b2 += (TAU * fTone * 1.008) / SR;
      const tone = (Math.sin(a) + Math.sin(b2) * 0.8 + Math.sin(2 * a) * 0.25) * 0.32 * p;
      const yl = fl(r() * 2 - 1, 'bp', f, q) * 1.5 + tone, yr = fr(r() * 2 - 1, 'bp', f * 1.04, q) * 1.5 + tone * (1 - 0.1 * Math.sin(s * 9));
      put(k0 + i, yl * env * g, yr * env * g, 0.28);
    }
  },
  reverse(t, o, r) {
    const dur = o.to - t, g = o.gain ?? 0.5, k0 = at(t), n = at(dur);
    const hl = biquad(), hr = biquad();
    for (let i = 0; i < n; i++) {
      const p = i / n;
      const env = ((Math.exp(5 * p) - 1) / (Math.exp(5) - 1)) * Math.min(1, (n - i) / (SR * 0.004));
      put(k0 + i, hl(r() * 2 - 1, 'hp', 2800 + 2600 * p, 0.7) * env * g, hr(r() * 2 - 1, 'hp', 2800 + 2600 * p, 0.7) * env * g, 0.35);
    }
  },
  click(t, o, r) {
    const g = o.gain ?? 0.5, n = at(0.035), bp = biquad();
    for (let i = 0; i < n; i++) {
      const s = i / SR;
      const v = bp(r() * 2 - 1, 'bp', 3600, 1.6) * Math.exp(-s / 0.0016) * 2.2 + Math.sin(TAU * 1450 * s) * Math.exp(-s / 0.006) * 0.45;
      putM(at(t) + i, v * g, o.pan ?? 0, 0.08);
    }
  },
  pop(t, o, r) {
    const g = o.gain ?? 0.42, pitch = o.pitch ?? 1, n = at(0.14);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const s = i / SR;
      ph += (TAU * 360 * pitch * (1 + 1.5 * (1 - Math.exp(-s / 0.018)))) / SR;
      const env = Math.min(1, s / 0.0015) * Math.exp(-s / 0.042);
      const v = Math.sin(ph) * env + (r() * 2 - 1) * Math.exp(-s / 0.0012) * 0.25;
      putM(at(t) + i, v * g, (pitch - 1.15) * 0.8, 0.16);
    }
  },
  tick(t, o, r) {
    const g = o.gain ?? 0.32, pitch = o.pitch ?? 1, n = at(0.05), hp = biquad();
    for (let i = 0; i < n; i++) {
      const s = i / SR;
      const v = Math.sin(TAU * 3000 * pitch * s) * Math.exp(-s / 0.009) * 0.7 + hp(r() * 2 - 1, 'hp', 6000, 0.7) * Math.exp(-s / 0.0018) * 0.6;
      putM(at(t) + i, v * g, o.pan ?? 0, 0.1);
    }
  },
  chime(t, o) {
    const g = o.gain ?? 0.3, pitch = o.pitch ?? 1, dec = o.decay ?? 1;
    const note = (t0, f0, gn) => {
      const parts = [[1, 1, 0.55], [2.0, 0.22, 0.3], [2.76, 0.32, 0.2], [5.4, 0.1, 0.08]];
      const n = at(1.3 * dec);
      for (let i = 0; i < n; i++) {
        const s = i / SR;
        let v = 0;
        for (const [m, a, tau] of parts) v += Math.sin(TAU * f0 * m * s) * a * Math.exp(-s / (tau * dec));
        putM(at(t0) + i, v * Math.min(1, s / 0.002) * gn, 0, 0.45);
      }
    };
    note(t, 1046.5 * pitch, g);
    if (o.two) note(t + 0.075, 1046.5 * pitch * 1.4983, g * 0.85);
  },
  rowtick(t, o, r) {
    SOUNDS.tick(t, { pitch: o.pitch, gain: 0.26 }, r);
    SOUNDS.chime(t, { pitch: 0.75 * (o.pitch ?? 1), gain: 0.13, decay: 0.45 }, r);
  },
  typing(t, o, r) {
    const g = o.gain ?? 0.3, rate = o.rate ?? 0.05;
    let tk = t;
    while (tk < o.to) {
      const f = 2100 + r() * 2200, body = 250 + r() * 120, kg = g * (0.55 + r() * 0.45), pan = (r() - 0.5) * 0.3;
      const bp = biquad(), n = at(0.028), k0 = at(tk);
      for (let i = 0; i < n; i++) {
        const s = i / SR;
        const v = bp(r() * 2 - 1, 'bp', f, 1.4) * Math.exp(-s / 0.0035) * 2 + Math.sin(TAU * body * s) * Math.exp(-s / 0.007) * 0.35;
        putM(k0 + i, v * kg, pan, 0.06);
      }
      tk += o.exact ? rate : rate * (0.65 + r() * 0.7);
    }
  },
  glitch(t, o, r) {
    const g = o.gain ?? 0.22, dur = o.dur ?? 0.12, n = at(dur), lp = biquad();
    let i = 0, seg = 0;
    while (i < n) {
      const len = Math.floor(SR * (0.008 + r() * 0.022));
      const on = seg === 0 || r() > 0.3;
      const hold = 20 + Math.floor(r() * 260), bleep = [880, 1320, 1760, 2640, 3520][Math.floor(r() * 5)], pan = seg % 2 ? 0.5 : -0.5;
      let hv = 0;
      for (let j = 0; j < len && i < n; j++, i++) {
        if (j % hold === 0) hv = Math.round((r() * 2 - 1) * 3) / 3;
        const sq = Math.sign(Math.sin((TAU * bleep * j) / SR)) * 0.4;
        const env = Math.min(1, i / (SR * 0.002)) * Math.min(1, (n - i) / (SR * 0.01));
        const v = on ? lp(hv * 0.8 + sq, 'lp', 7000, 0.7) * env : 0;
        putM(at(t) + i, v * g, pan, 0.05);
      }
      seg++;
    }
  },
  shutter(t, o, r) {
    const g = o.gain ?? 0.45;
    const clk = (t0, gn) => {
      const a = biquad(), b = biquad(), n = at(0.04);
      for (let i = 0; i < n; i++) {
        const s = i / SR, nz = r() * 2 - 1;
        const v = a(nz, 'bp', 2300, 1.4) * Math.exp(-s / 0.004) * 2.2 + b(nz, 'bp', 6500, 1.2) * Math.exp(-s / 0.0014) * 1.4 + Math.sin(TAU * 820 * s) * Math.exp(-s / 0.01) * 0.3;
        putM(at(t0) + i, v * gn, o.pan ?? 0, 0.1);
      }
    };
    clk(t, g);
    clk(t + 0.048, g * 0.55);
  },
  shimmer(t, o) {
    const g = o.gain ?? 0.12, n = at(1.8), fs = [2093, 2637, 3136, 4186, 5274];
    for (let i = 0; i < n; i++) {
      const s = i / SR, env = Math.min(1, s / 0.03) * Math.exp(-s / 0.6);
      let l = 0, rr = 0;
      fs.forEach((f, j) => {
        const v = (Math.sin(TAU * f * s) * (0.75 + 0.25 * Math.sin(TAU * (4.5 + j * 1.3) * s))) / (j + 1.6);
        if (j % 2) l += v; else rr += v;
      });
      put(at(t) + i, l * env * g * 0.5, rr * env * g * 0.5, 0.6);
    }
  },
  tickrain(t, o, r) {
    let tk = t;
    while (tk < o.to) {
      SOUNDS.tick(tk, { pitch: 0.8 + r() * 0.7, gain: (o.gain ?? 0.14) * (0.7 + r() * 0.3), pan: (r() - 0.5) * 1.4 }, r);
      tk += 0.026 + r() * 0.014;
    }
  },
};

// ---------- render the cue sheet ----------
const film = (frame, t) => {
  if (!(frame in FRAMES)) throw new Error('unknown frame ' + frame);
  return FRAMES[frame] + t;
};
const renderCue = ([frame, t, kind, o], idx) => {
  if (!SOUNDS[kind]) throw new Error('unknown sound ' + kind);
  const opts = { ...o };
  if (opts.to != null) opts.to = film(frame, opts.to);
  SOUNDS[kind](film(frame, t), opts, rng(1000 + idx * 7919));
};

// ---------- the music: bar 14 onward, level, fades, gaps, ducks ----------
const stretch = STRETCH_RATE ? SR / STRETCH_RATE : 1;
const af = STRETCH_RATE ? `aresample=${SR},asetrate=${STRETCH_RATE},aresample=${SR}:resampler=soxr` : `aresample=${SR}`;
const music = NO_MUSIC ? new Float32Array(N * 2) : (() => {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(MEDIA_START), '-i', TRACK, '-t', String(TOTAL / stretch + 0.05),
    '-af', af, '-f', 'f32le', '-ac', '2', 'pipe:1'], { maxBuffer: 1 << 30 });
  return new Float32Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 4));
})();
// optional outro "release" for a song with no breakdown where the end card wants calm: from MUSIC_OUTRO's time the music
// sweeps through a 4-pole low-pass (fromHz → toHz over `sweep` s, exponential) while its level eases to `dip`.
//   export const MUSIC_OUTRO = { frame: '06-endcard', t: b(4), sweep: 1.6, fromHz: 16000, toHz: 380, dip: 0.6 };
if (MUSIC_OUTRO) {
  const T0 = at(film(MUSIC_OUTRO.frame, MUSIC_OUTRO.t)), sw = MUSIC_OUTRO.sweep ?? 1.4;
  const f0 = MUSIC_OUTRO.fromHz ?? 16000, f1 = MUSIC_OUTRO.toHz ?? 380, dip = MUSIC_OUTRO.dip ?? 0.6;
  const st = [biquad(), biquad(), biquad(), biquad()];
  for (let k = Math.max(0, T0 - at(0.05)); k < N; k++) { // starts 50 ms early, fully open, so the filter has no onset click
    const p = Math.min(1, Math.max(0, (k - T0) / (sw * SR))), f = f0 * Math.pow(f1 / f0, p), g = 1 - (1 - dip) * p;
    music[k * 2] = st[1](st[0](music[k * 2] || 0, 'lp', f, 0.707), 'lp', f, 0.707) * g;
    music[k * 2 + 1] = st[3](st[2](music[k * 2 + 1] || 0, 'lp', f, 0.707), 'lp', f, 0.707) * g;
  }
}
const env = new Float32Array(N).fill(1);
const shape = (k0, k1, fn) => { for (let k = Math.max(0, k0); k < Math.min(N, k1); k++) env[k] *= fn(k); };
shape(0, at(0.12), (k) => Math.sin(((k / at(0.12)) * Math.PI) / 2));                       // fade in
const FO0 = at(TOTAL - FADE_OUT);
shape(FO0, N, (k) => Math.cos((((k - FO0) / (N - FO0)) * Math.PI) / 2));                    // fade out
for (const gp of GAPS) {                                                                       // pre-hit gaps
  const T = at(film(gp.frame, gp.t)), k0 = T - at(gp.len), rmp = at(0.03);
  shape(k0, T, (k) => 1 - (1 - gp.depth) * Math.min(1, (k - k0) / rmp));
}
for (const dk of DUCKS) {                                                                      // ducks under the big hits
  const T = at(film(dk.frame, dk.t)), hold = at(0.06), rel = dk.release;
  const atk = at(0.004);
  shape(T - atk, T + hold + at(rel * 4), (k) => {
    if (k < T) return 1 - (1 - dk.depth) * ((k - (T - atk)) / atk);
    if (k < T + hold) return dk.depth;
    return 1 - (1 - dk.depth) * Math.exp(-(k - T - hold) / (rel * SR));
  });
}

// auto-balance: each cue rendered ALONE; its loudest 80 ms RMS vs the music RMS ±200 ms around it.
// Each sound kind is pulled to its target (authored accents keep their ratios), outliers are clamped.
const TARGET = { impactB: 8, subdrop: 3, impactS: 1, glitch: -6, whoosh: -3, swell: -3, swish: -11, riser: -2, reverse: 0,
  shutter: -7, click: -10, tick: -12, typing: -14, pop: -6, chime: -4, rowtick: -8, tickrain: -16, shimmer: -8 };
const MUL = new Float32Array(CUES.length).fill(1);
{
  const db = (v) => 20 * Math.log10(Math.max(v, 1e-9));
  const W = at(0.08), groups = {}, levels = [];
  CUES.forEach((cue, idx) => {
    L.fill(0); R.fill(0); SEND.fill(0);
    CUR = 1;
    renderCue(cue, idx);
    const T0 = Math.max(0, at(film(cue[0], cue[1])) - at(0.25));
    const T1 = Math.min(N, at(film(cue[0], cue[3].to ?? cue[1])) + at(1.5));
    let best = -1, bestK = T0, acc = 0, pk = 0;
    for (let k = T0; k < T1; k++) {
      acc += (L[k] * L[k] + R[k] * R[k]) * SFX_GAIN * SFX_GAIN;
      if (k - W >= T0) acc -= (L[k - W] * L[k - W] + R[k - W] * R[k - W]) * SFX_GAIN * SFX_GAIN;
      if (acc > best) { best = acc; bestK = k; }
      pk = Math.max(pk, Math.abs(L[k]) * SFX_GAIN, Math.abs(R[k]) * SFX_GAIN);
    }
    const sfxR = Math.sqrt(best / (2 * W));
    let ma = 0, mc = 0;
    for (let k = Math.max(0, bestK - at(0.2)); k < Math.min(N, bestK + at(0.2)); k++) {
      const m = MUSIC_LEVEL * env[k], l = (music[k * 2] || 0) * m, r = (music[k * 2 + 1] || 0) * m;
      ma += l * l + r * r; mc += 2;
    }
    levels[idx] = db(sfxR) - db(NO_MUSIC ? REF_RMS : Math.sqrt(ma / mc));
    (groups[cue[2]] ||= []).push(idx);
  });
  for (const [kind, ids] of Object.entries(groups)) {
    if (!(kind in TARGET)) throw new Error('no balance target for ' + kind);
    const avg = ids.reduce((a, i) => a + levels[i], 0) / ids.length, shift = TARGET[kind] - avg;
    let lo = Infinity, hi = -Infinity;
    for (const i of ids) {
      const lv = Math.min(TARGET[kind] + 4, Math.max(TARGET[kind] - 6, levels[i] + shift)); // clamp outliers
      MUL[i] = Math.pow(10, (lv - levels[i]) / 20);
      lo = Math.min(lo, lv); hi = Math.max(hi, lv);
    }
    if (process.env.SFX_REPORT) console.log(`${kind.padEnd(9)} n=${String(ids.length).padStart(2)}  was ${avg.toFixed(1).padStart(6)} dB → target ${String(TARGET[kind]).padStart(4)} dB (range ${lo.toFixed(1)}…${hi.toFixed(1)})  gain ${(shift >= 0 ? '+' : '') + shift.toFixed(1)} dB`);
  }
  L.fill(0); R.fill(0); SEND.fill(0);
}
CUES.forEach((cue, idx) => { CUR = MUL[idx]; renderCue(cue, idx); });
CUR = 1;

// a small plate reverb on the send bus (Schroeder: 4 combs + 2 allpasses per side)
function reverb(src, offs) {
  const combs = [1557, 1617, 1491, 1422].map((d) => Math.round(((d + offs) * SR) / 44100));
  const aps = [225, 556].map((d) => Math.round(((d + offs) * SR) / 44100));
  const out = new Float32Array(N);
  for (const d of combs) {
    const buf = new Float32Array(d); let idx = 0, damp = 0;
    for (let i = 0; i < N; i++) {
      const y = buf[idx];
      damp = y * 0.75 + damp * 0.25;
      buf[idx] = src[i] + damp * 0.8;
      out[i] += y * 0.25;
      idx = (idx + 1) % d;
    }
  }
  for (const d of aps) {
    const buf = new Float32Array(d); let idx = 0;
    for (let i = 0; i < N; i++) {
      const bv = buf[idx], x = out[i];
      out[i] = -x + bv;
      buf[idx] = x + bv * 0.5;
      idx = (idx + 1) % d;
    }
  }
  return out;
}
const wl = reverb(SEND, 0), wr = reverb(SEND, 23);
for (let i = 0; i < N; i++) { L[i] += wl[i] * 0.32; R[i] += wr[i] * 0.32; }

// ---------- WAV writer (16-bit, TPDF dither) ----------
function writeWav(file, l, r) {
  const buf = Buffer.alloc(44 + N * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
  const d = rng(42);
  for (let i = 0; i < N; i++) {
    const q = (v) => Math.max(-32768, Math.min(32767, Math.round(v * 32767 + (d() - d()))));
    buf.writeInt16LE(q(l[i]), 44 + i * 4); buf.writeInt16LE(q(r[i]), 46 + i * 4);
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, buf);
}
let sfxPeak = 0;
for (let i = 0; i < N; i++) sfxPeak = Math.max(sfxPeak, Math.abs(L[i]), Math.abs(R[i]));
const stemScale = sfxPeak > 0.89 ? 0.89 / sfxPeak : 1; // the stem file alone never clips
const sl = L.map((v) => v * stemScale), sr = R.map((v) => v * stemScale);
writeWav(path.join(PROJECT, 'assets/sfx/sfx.wav'), sl, sr);
console.log(`sfx stem: ${CUES.length} cues, raw peak ${(20 * Math.log10(sfxPeak)).toFixed(1)} dBFS → assets/sfx/sfx.wav`);

const mixL = new Float32Array(N), mixR = new Float32Array(N);
for (let i = 0; i < N; i++) {
  const m = MUSIC_LEVEL * env[i];
  mixL[i] = ((music[i * 2] || 0) * m + L[i] * SFX_GAIN) * MAKEUP;
  mixR[i] = ((music[i * 2 + 1] || 0) * m + R[i] * SFX_GAIN) * MAKEUP;
}

// look-ahead TRUE-PEAK limiter. Peaks are estimated with 4× windowed-sinc oversampling (a hot, limited master can carry
// inter-sample peaks ~2 dB above its sample peaks), then a symmetric min-filter + box smoothing (never exceeds the
// ceiling) and a slow release. Ceiling −1.5 dBTP.
const CEIL = Math.pow(10, Number(opt('ceiling', NO_MUSIC ? -3 : -1.5)) / 20), LA = at(0.003), TAPS = 8;
const PHASES = [0.25, 0.5, 0.75].map((f) => {
  const h = [];
  for (let k = -TAPS + 1; k <= TAPS; k++) {
    const x = f - k, sinc = Math.sin(Math.PI * x) / (Math.PI * x), w = 0.5 + 0.5 * Math.cos((Math.PI * x) / TAPS);
    h.push(sinc * w);
  }
  return h;
});
const truePeak = (a, i) => {
  let m = Math.abs(a[i]);
  for (const h of PHASES) {
    let v = 0;
    for (let k = -TAPS + 1, j = 0; k <= TAPS; k++, j++) { const q = i + k; if (q >= 0 && q < N) v += a[q] * h[j]; }
    if (Math.abs(v) > m) m = Math.abs(v);
  }
  return m;
};
const need = new Float32Array(N);
for (let i = 0; i < N; i++) { const p = Math.max(truePeak(mixL, i), truePeak(mixR, i)); need[i] = p > CEIL ? CEIL / p : 1; }
function minFilter(a, h) { // O(N·h) is fine at h=144
  const o = new Float32Array(N);
  for (let i = 0; i < N; i++) { let m = 1; for (let j = Math.max(0, i - h); j <= Math.min(N - 1, i + h); j++) if (a[j] < m) m = a[j]; o[i] = m; }
  return o;
}
const mn = minFilter(need, LA);
const sm = new Float32Array(N);
{ let acc = 0; const w = 2 * LA + 1; const pad = (i) => (i < 0 || i >= N ? 1 : mn[i]);
  for (let j = -LA; j <= LA; j++) acc += pad(j);
  for (let i = 0; i < N; i++) { sm[i] = acc / w; acc += pad(i + LA + 1) - pad(i - LA); } }
const relC = 1 - Math.exp(-1 / (0.08 * SR));
let g = 1, gr = 0;
for (let i = 0; i < N; i++) {
  g = Math.min(sm[i], g + (1 - g) * relC);
  gr = Math.max(gr, 1 - g);
  mixL[i] *= g; mixR[i] *= g;
}
const out = path.join(PROJECT, 'assets/bgm/mix.wav');
writeWav(out, mixL, mixR);
console.log(`mix: music ${MUSIC_LEVEL} · sfx ×${SFX_GAIN} · makeup ${(20 * Math.log10(MAKEUP)).toFixed(1)} dB · max limiter GR ${(-20 * Math.log10(1 - gr)).toFixed(1)} dB → ${out}`);
