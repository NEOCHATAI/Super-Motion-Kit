// ===== runtime-core: reusable engine. Every frame is computed from t alone (seek-safe: no clocks, no randomness) =====
// Reads CFG (written by build.mjs): PAGES, RELOAD, DLG, CLICKS, SHAKE, REPOP, JOLTS, CONFETTI, PINGS, TITLES, URL.
// The story's own animation is in film.js (filmScenes).
const { DUR, Q, C } = CFG;
const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const P = (t, s, d) => clamp((t - s) / d);
const lerp = (a, b, p) => a + (b - a) * p;
const outCubic = (p) => 1 - Math.pow(1 - p, 3);
const inOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const op = (id, v) => { $(id).style.opacity = v; };
const tf = (id, v) => { $(id).style.transform = v; };
const txt = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
const hash = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

// pop-in squash: starts small, overshoots slightly, settles (about 0.16 s)
function pop(p) { return p >= 1 ? 1 : 0.8 + 0.2 * p + 0.09 * Math.sin(Math.PI * p); }
// typed text: n characters of s by time (every typed letter is also a sound cue in audio/mix.py)
function typed(s, t, a, b) { return s.slice(0, Math.floor(s.length * P(t, a, b - a) + (t >= b ? 1 : 0))); }
const blink = (t) => (Math.floor(t * 2.4) % 2 === 0 ? 1 : 0);

const REVEAL = 0.26;   // seconds a new page takes to load top to bottom
const tgt = {};        // click targets, measured once

function setup() {
  const centre = (el) => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  for (const [, dlg, sel] of CFG.CLICKS) {
    const el = $(dlg), key = dlg + sel;
    if (tgt[key]) continue;
    el.style.opacity = 1; el.style.transform = "none"; tgt[key] = centre(el.querySelector(sel)); el.style.opacity = 0;
  }
}

// ---------- dialogs: pop in, shake, re-pop on a click, set the taskbar tab title ----------
function dialogs(t) {
  let title = "";
  for (const [id, a, b, ti] of CFG.DLG) {
    const el = $(id), vis = t >= a && t < b;
    el.style.opacity = vis ? 1 : 0;
    if (!vis) continue;
    title = ti;
    let s = pop(P(t, a, 0.16));
    for (const [rid, times] of CFG.REPOP) if (rid === id) for (const rt of times) if (t >= rt + 0.04 && t < rt + 0.2) s = 0.97 + 0.03 * P(t, rt + 0.04, 0.16);
    let sh = 0;
    for (const [sid, st] of CFG.SHAKE) if (sid === id && t >= st && t < st + 0.4) sh = 14 * Math.exp(-9 * (t - st)) * Math.sin(60 * (t - st));
    el.style.transform = `translateX(${sh}px) scale(${s})`;
  }
  txt("tab2", title); op("tab2", title ? 1 : 0);
}

// ---------- cursor: glides in 0.42 s before each click, presses for 0.1 s, stays put between quick repeat clicks ----------
function cursor(t) {
  const c = $("cursor"); let vis = 0, x = 0, y = 0, press = 1;
  const K = CFG.CLICKS;
  K.forEach(([tc, dlg, sel]) => {
    const a = tc - 0.42, b = tc + 0.12, [tx, ty] = tgt[dlg + sel];
    if (t >= a && t < b) {
      const p = outCubic(P(t, a, 0.38));
      x = lerp(tx + 150, tx, p); y = lerp(ty + 210, ty, p); vis = 1;
      if (t >= tc && t < tc + 0.1) press = 0.82;
    }
  });
  K.forEach(([tc, dlg, sel], i) => {   // second pass: hold still between two quick clicks on the same button
    const nx = K[i + 1];
    if (nx && nx[1] + nx[2] === dlg + sel && nx[0] - tc <= 0.6 && t >= tc + 0.1 && t < nx[0] + 0.12) {
      [x, y] = tgt[dlg + sel]; vis = 1;
      if (t >= nx[0] && t < nx[0] + 0.1) press = 0.82;
    }
  });
  c.style.opacity = vis; c.style.transform = `translate(${x - 4}px,${y - 4}px) scale(${press})`;
}

// ---------- confetti and rings ----------
function fx(t) {
  const [c0, c1] = CFG.CONFETTI, [p0, p1] = CFG.PINGS;
  for (let i = 0; i < 46; i++) {
    const e = $("cf" + i), a = c0 + hash(i, 1) * 0.5, p = t - a;
    if (p < 0 || t >= c1) { e.style.opacity = 0; continue; }
    const x = hash(i, 2) * 1080 + Math.sin(p * 4 + i) * 40, y = 120 + p * (360 + hash(i, 3) * 260);
    e.style.opacity = y < 1700 ? 1 : 0; e.style.transform = `translate(${x}px,${y}px) rotate(${p * (200 + i * 15)}deg)`;
  }
  // rings spread from all over the page ("the whole world watching")
  for (let i = 0; i < 16; i++) {
    const e = $("pn" + i), a = p0 + i * 0.075, p = P(t, a, 0.55);
    if (p <= 0 || p >= 1 || t >= p1) { e.style.opacity = 0; continue; }
    const x = 170 + hash(i, 5) * 740, y = i % 2 ? 330 + hash(i, 6) * 290 : 1190 + hash(i, 7) * 70;
    e.style.opacity = 1 - p; e.style.transform = `translate(${x - 10}px,${y - 10}px) scale(${0.4 + 2.6 * p})`;
  }
}

// ---------- browser chrome: page switching, loading bar, modem lights, window title, window jolt ----------
function chrome(t) {
  const PAGES = CFG.PAGES;
  let cur = 0;
  for (let i = 0; i < PAGES.length; i++) if (t >= PAGES[i][1]) cur = i;
  let loading = 0, lp = 0;
  PAGES.forEach(([id, s], i) => {
    const el = $(id), vis = i === cur || (i === cur - 1 && t < PAGES[cur][1] + REVEAL);
    el.style.display = vis ? "block" : "none"; el.style.zIndex = i;
    if (!vis) return;
    if (i === cur && i > 0 && t < s + REVEAL) { const p = P(t, s, REVEAL); el.style.clipPath = `inset(0 0 ${(1 - p) * 100}% 0)`; loading = 1; lp = p; }
    else el.style.clipPath = "none";
  });
  // the first page can re-load in 8 steps (RELOAD = [from, to])
  const [r0, r1] = CFG.RELOAD;
  if (t >= r0 && t < r1) { loading = 1; lp = Math.floor(P(t, r0, r1 - r0) * 8) / 8; }
  $("loadfill").style.width = loading ? lp * 100 + "%" : "0%";
  op("loadbar", loading ? 1 : 0);
  txt("status", loading ? "Opening page " + CFG.URL + "..." : "Done");
  const flick = loading || (t >= r1 && t < r1 + 0.4) ? Math.floor(t / 0.09) % 2 : 0;
  $("tx1").style.background = flick ? "#2BFF55" : "#2B2B2B"; $("tx2").style.background = !flick && loading ? "#2BFF55" : "#2B2B2B";
  let title = CFG.TITLES[0][1]; for (const [ts, name] of CFG.TITLES) if (t >= ts) title = name;
  txt("w-title", title);
  // window jolt on the bangs
  const jolt = (s) => (t < s || t > s + 0.4 ? 0 : 16 * Math.exp(-11 * (t - s)) * Math.sin(55 * (t - s)));
  const j = CFG.JOLTS.reduce((sum, s) => sum + jolt(s), 0);
  $("win").style.transform = `translate(${j}px,${j * 0.6}px)`;
  return cur;
}

function renderAt(time) {
  if (!ready) return;
  const t = clamp(time, 0, DUR);
  chrome(t);
  filmScenes(t);
  dialogs(t); cursor(t); fx(t);
}

// ---------- boot: HyperFrames seeks through window.__timelines; __renderAt is for stills and QA ----------
let ready = false;
window.__renderAt = renderAt;
window.__timelines = window.__timelines || {};
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
const fontsReady = Promise.all([document.fonts.load("700 40px Lib"), document.fonts.load("400 40px Lib"), document.fonts.load("40px Lcd")]).then(() => document.fonts.ready);
fontsReady.then(() => {
  setup();
  ready = true;
  const tl = gsap.timeline({ paused: true });
  const clock = { t: 0 };
  tl.to(clock, { t: DUR, duration: DUR, ease: "none", onUpdate: () => renderAt(clock.t) }, 0);
  renderAt(window.__hfThreeTime || 0);
  window.__timelines["main"] = tl;
  window.__hfForceTimelineRebind && window.__hfForceTimelineRebind();
  document.body.dataset.ready = "1";
});
