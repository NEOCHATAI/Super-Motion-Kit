// ===== board-core: reusable split-flap engine. Every frame is computed from t alone (seek-safe: no clocks, no randomness) =====
// What you get:   mkGroup(id, windows)      one board layout at a time (a "group"); it is shown only inside its time windows
//                 mkDisplay({...sched})     a row of flap tiles with a schedule of text changes; flip timing, tile cycling and the
//                                           top/bottom flap are drawn here; window.__flipEvents() lists every single flip for the sound track
//                 lbl / div                 small DOM helpers
//                 blocks / sky / rng        flat-colour skyline helpers for the night view
//                 renderAt(t)               draws the groups, calls filmFrame(t, cur) from film.js, then the slow camera push + shake
// Reads CFG (written by build.mjs): DUR, C, BANGS ([[time, amplitude]] for camera shakes), beats (seconds, for beatPulse).
const { DUR, C } = CFG;
const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const P = (t, s, d) => clamp((t - s) / d);
const lerp = (a, b, p) => a + (b - a) * p;
const outCubic = (p) => 1 - Math.pow(1 - p, 3);
const inOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const snap = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-8.5 * p) * (Math.cos(8 * p) + 0.7 * Math.sin(8 * p)));   // overshoot-and-settle, for stamps and slides
const bump = (t, s, d) => Math.sin(Math.PI * P(t, s, d));
const jolt = (t, s, amp) => (t < s || t > s + 0.5 ? 0 : amp * Math.exp(-10 * (t - s)) * Math.sin(50 * (t - s)));
const hash = (a, b, c) => { let x = (Math.imul(a + 7, 374761393) + Math.imul(b + 13, 668265263) + Math.imul(c + 29, 2147483647)) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
function rng(seed) { let s = seed; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

// ---------- DOM helpers ----------
const stage = $("cam");
function div(parent, cls, style = "", html = "") { const e = document.createElement("div"); if (cls) e.className = cls; e.style.cssText = style; if (html) e.innerHTML = html; parent.appendChild(e); return e; }
const lbl = (parent, text, x, y, { color = C.dim, size = 28, w = 860, align = "left", weight = 500 } = {}) =>
  div(parent, "mono", `left:${x}px;top:${y}px;width:${w}px;text-align:${align};font-weight:${weight};font-size:${size}px;color:${color}`, text);

// ---------- split-flap displays ----------
// A display is a row of tiles. sched = [{ t, text, stag, cyc }]: at time t the row changes to `text`; each tile starts `stag` s after the
// previous one and cycles through `cyc` random letters (digits stay digits) before it lands. A tile whose letter does not change does not flip.
const FD = 0.07; // one flip, seconds
const DISPLAYS = [];
const ALPHA = "ABCDEFGHIJKLMNOPRSTUVWY", DIGITS = "0123456789";
function mkTile(row, w, h, fs, color) {
  const tile = div(row, "tile", `width:${w}px;height:${h}px;--w:${w}px`);
  const half = (cls) => { const e = div(tile, "hf " + cls, `font-size:${fs}px;color:${color}`); const s = document.createElement("span"); e.appendChild(s); return { e, s }; };
  const th = half("th"), bh = half("bh"), ft = half("ft"), fb = half("fb");
  ft.e.style.display = fb.e.style.display = "none";
  div(tile, "hl");
  return { tile, th, bh, ft, fb, h, key: "", txt: { th: "", bh: "", ft: "", fb: "" } };
}
function setTxt(x, name, c) { if (x.txt[name] !== c) { x.txt[name] = c; x[name].s.textContent = c === " " ? "" : c; } }
function mkDisplay({ group, x, y, w, h, fs, color, gap = 5, align = "left", width = 860, init = "", sched = [], hide = false }) {
  const entries = sched.map((e) => ({ stag: 0.03, cyc: 2, ...e }));
  const n = Math.max(init.length, ...entries.map((e) => e.text.length));
  const total = n * w + (n - 1) * gap;
  const left = align === "center" ? x + (width - total) / 2 : align === "right" ? x + width - total : x;
  const row = div(group.el, "row", `left:${left}px;top:${y}px;gap:${gap}px;width:${total}px;height:${h}px`);
  const d = { uid: DISPLAYS.length + 1, group, row, hide, n, w, h, left, top: y, init: init.padEnd(n, " ").split(""), tiles: [], sched: entries.map((e) => ({ ...e, chars: e.text.padEnd(n, " ").split("") })) };
  for (let i = 0; i < n; i++) d.tiles.push(mkTile(row, w, h, fs, color));
  group.displays.push(d); DISPLAYS.push(d);
  return d;
}
function tileState(d, i, t) {
  const S = d.sched; let k = -1;
  for (let j = 0; j < S.length; j++) { if (t >= S[j].t + i * S[j].stag) k = j; else break; }
  if (k < 0) return { cur: d.init[i], p: -1 };
  const e = S[k], prev = k > 0 ? S[k - 1].chars[i] : d.init[i], tgt = e.chars[i];
  if (prev === tgt) return { cur: tgt, p: -1 };
  const pool = /[0-9]/.test(tgt) ? DIGITS : /[A-Z]/.test(tgt) ? ALPHA : null;
  const cyc = pool ? e.cyc : 0;
  const el = t - (e.t + i * e.stag);
  if (el >= (cyc + 1) * FD) return { cur: tgt, p: -1 };
  const j = Math.floor(el / FD), p = (el - j * FD) / FD;
  const pick = (jj) => pool[Math.floor(hash(d.uid, i * 97 + k, jj) * pool.length)];
  return { cur: j === 0 ? prev : pick(j - 1), next: j === cyc ? tgt : pick(j), p };
}
function drawDisplay(d, t) {
  if (d.hide) d.row.style.visibility = t >= d.sched[0].t - 0.02 ? "visible" : "hidden";
  for (let i = 0; i < d.n; i++) {
    const tl = d.tiles[i], s = tileState(d, i, t);
    const key = s.p < 0 ? s.cur : `${s.cur}|${s.next}|${Math.round(s.p * 24)}`;
    if (tl.key === key) continue; tl.key = key;
    if (s.p < 0) { setTxt(tl, "th", s.cur); setTxt(tl, "bh", s.cur); tl.ft.e.style.display = tl.fb.e.style.display = "none"; continue; }
    setTxt(tl, "th", s.next); setTxt(tl, "bh", s.cur);
    const pp = 1100;
    if (s.p < 0.5) {
      const a = s.p / 0.5; setTxt(tl, "ft", s.cur);
      tl.ft.e.style.display = "block"; tl.fb.e.style.display = "none";
      tl.ft.e.style.transform = `perspective(${pp}px) rotateX(${-90 * a}deg)`; tl.ft.e.style.filter = `brightness(${1 - 0.35 * a})`;
    } else {
      const a = (s.p - 0.5) / 0.5; setTxt(tl, "fb", s.next);
      tl.ft.e.style.display = "none"; tl.fb.e.style.display = "block";
      tl.fb.e.style.transform = `perspective(${pp}px) rotateX(${90 * (1 - a)}deg)`; tl.fb.e.style.filter = `brightness(${0.65 + 0.35 * a})`;
    }
  }
}
// every individual flip, for the sound track (qa/events.mjs writes audio/flips.json from this; audio/mix.py puts one clack on each)
window.__flipEvents = () => {
  const out = [];
  for (const d of DISPLAYS) d.sched.forEach((e, k) => {
    for (let i = 0; i < d.n; i++) {
      const prev = k > 0 ? d.sched[k - 1].chars[i] : d.init[i], tgt = e.chars[i];
      if (prev === tgt) continue;
      const cyc = /[0-9A-Z]/.test(tgt) ? e.cyc : 0;
      for (let j = 0; j <= cyc; j++) out.push([+(e.t + i * e.stag + j * FD + FD * 0.5).toFixed(3), d.uid, d.group.id]);
    }
  });
  return out.sort((a, b) => a[0] - b[0]);
};
window.__displays = () => DISPLAYS.map((d) => ({ uid: d.uid, group: d.group.id, n: d.n, t0: d.sched.length ? d.sched[0].t : null }));

// ---------- groups: one board layout at a time ----------
const GROUPS = [];
function mkGroup(id, wins) { const el = div(stage.board, "grp", ""); el.id = "g-" + id; const g = { id, el, wins, displays: [], upd: [] }; GROUPS.push(g); return g; }
const gOn = (g, t) => g.wins.some(([a, b]) => t >= a && t < b);
const flipBlank = (tOut) => ({ t: tOut, text: "", stag: 0.012, cyc: 1 });   // clears a row with a quick flip-out

// ---------- skyline helpers (flat shapes, seeded, no randomness at render time) ----------
function blocks(seed, y0, minH, maxH, fill, win, density = 0.18, x0 = 0, x1 = 1080, minW = 40, maxW = 90, roof = null, winFill2 = null) {
  const r = rng(seed); let x = x0, s = "";
  while (x < x1) {
    const w = minW + r() * (maxW - minW), h = minH + r() * (maxH - minH);
    s += `<rect x="${x.toFixed(1)}" y="${(y0 - h).toFixed(1)}" width="${w.toFixed(1)}" height="${(h + 400).toFixed(1)}" fill="${fill}"/>`;
    if (roof) s += `<polygon points="${(x - 3).toFixed(1)},${(y0 - h).toFixed(1)} ${(x + w / 2).toFixed(1)},${(y0 - h - 26 - r() * 18).toFixed(1)} ${(x + w + 3).toFixed(1)},${(y0 - h).toFixed(1)}" fill="${roof}"/>`;
    for (let wy = y0 - h + 14; wy < y0 - 6; wy += 22) for (let wx = x + 9; wx < x + w - 12; wx += 17) if (r() < density) s += `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="7" height="10" fill="${winFill2 && r() < 0.35 ? winFill2 : win}"/>`;
    x += w + 2 + r() * 6;
  }
  return s;
}
function sky(top, bot, id, stars = 46) {
  const r = rng(7); let st = "";
  for (let i = 0; i < stars; i++) st += `<circle cx="${(r() * 1080).toFixed(0)}" cy="${(r() * 220).toFixed(0)}" r="${(0.8 + r() * 1.6).toFixed(1)}" fill="#fff" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`;
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient></defs><rect width="1080" height="640" fill="url(#${id})"/>${st}`;
}

// ---------- beat pulse: 1 on a beat of the music bed, decaying (beats come from audio/beats.json via build.mjs) ----------
function beatPulse(t) {
  const B = CFG.beats; if (!B.length) return 0;
  let lo = 0, hi = B.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (B[m] <= t) lo = m; else hi = m - 1; }
  const d = t - B[lo]; return d >= 0 ? Math.exp(-d * 9) : 0;
}

// ---------- the frame ----------
let ready = false;
function renderAt(time) {
  if (!ready) return;
  const t = clamp(time, 0, DUR);
  let cur = null;   // the group on screen and how far through its window we are (0..1)
  GROUPS.forEach((g) => {
    const on = gOn(g, t);
    if (g.id !== "clock") g.el.style.display = on ? "block" : "none";
    if (on || g.id === "clock") { g.displays.forEach((d) => drawDisplay(d, t)); g.upd.forEach((f) => f(t)); }
    if (on && g.id !== "clock") { const w = g.wins.find(([a, b]) => t >= a && t < b); cur = { g, p: P(t, w[0], w[1] - w[0]) }; }
  });
  filmFrame(t, cur);
  // the camera: a slow push on every board, a shake on the bangs
  const cp = cur ? cur.p : 0;
  const shake = CFG.BANGS.reduce((s, [bt, amp]) => s + jolt(t, bt, amp), 0);
  stage.style.transform = `translate(${shake * 0.4}px,${-8 * cp + shake}px) scale(${1 + 0.018 * cp})`;
}

// ---------- boot: HyperFrames seeks through window.__timelines; __renderAt is for stills, QA and the flip list ----------
window.__renderAt = renderAt;
window.__timelines = window.__timelines || {};
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
const fontsReady = Promise.all([document.fonts.load("600 100px BC"), document.fonts.load("700 100px BC"), document.fonts.load("500 30px JB"), document.fonts.load("700 30px JB")]).then(() => document.fonts.ready);
fontsReady.then(() => {
  filmSetup();
  ready = true;
  const tl = gsap.timeline({ paused: true });
  const clock = { t: 0 };
  tl.to(clock, { t: DUR, duration: DUR, ease: "none", onUpdate: () => renderAt(clock.t) }, 0);
  renderAt(window.__hfThreeTime || 0);
  window.__timelines["main"] = tl;
  window.__hfForceTimelineRebind && window.__hfForceTimelineRebind();
  document.body.dataset.ready = "1";
});
