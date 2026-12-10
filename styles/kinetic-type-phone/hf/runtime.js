// ===== runtime: every frame is computed from t alone (seek-safe, no clocks, no randomness) =====
const { DUR, T, C, beats: BEATS } = CFG;
function beatPulse(t) { if (!BEATS.length) return 0; let lo = 0, hi = BEATS.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (BEATS[m] <= t) lo = m; else hi = m - 1; } const d = t - BEATS[lo]; return d >= 0 ? Math.exp(-d * 9) : 0; }
const B = T.B;
const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const P = (t, s, d) => clamp((t - s) / d);
const lerp = (a, b, p) => a + (b - a) * p;
const outCubic = (p) => 1 - Math.pow(1 - p, 3);
const inCubic = (p) => p * p * p;
const outExpo = (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));
const inOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const outBack = (p) => { const c1 = 1.2, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
// springs: S.card ~12% overshoot, S.pop ~19%
const spring = (p, k = 8.5, w = 8, m = 0.7) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-k * p) * (Math.cos(w * p) + m * Math.sin(w * p)));
const springPop = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-6.2 * p) * (Math.cos(11 * p) + 0.5 * Math.sin(11 * p)));
const bump = (t, s, d) => Math.sin(Math.PI * P(t, s, d));
const hit = (t, t0, amp, k = 9) => (t < t0 ? 0 : amp * Math.exp(-(t - t0) * k)); // instant jump, exponential decay
const TXT = "0 10px 40px rgba(0,0,0,.5)";

function slam(el, t, t0, o = {}) {
  if (t < t0) { el.style.opacity = 0; return; }
  const p = P(t, t0, o.dur || 0.2), s = lerp(o.from || 1.6, 1, outBack(p));
  const g = Math.max(0, 1 - (t - t0) / 0.2) * (o.g === undefined ? 12 : o.g);
  el.style.opacity = Math.min(1, (t - t0) * 14);
  el.style.transform = `translate(${o.dx || 0}px,${o.dy || 0}px) scale(${s})`;
  el.style.textShadow = g > 0.5 ? `${-g}px 0 rgba(255,40,80,.85),${g}px 0 rgba(40,230,255,.85),${TXT}` : TXT;
}
function popIn(el, t, t0, o = {}) {
  if (t < t0) { el.style.opacity = 0; return; }
  const p = P(t, t0, o.dur || 0.45), s = lerp(o.from || 0.5, 1, springPop(p));
  el.style.opacity = Math.min(1, (t - t0) * (o.fade || 12));
  el.style.transform = `translate(${(o.dx || 0) * (1 - spring(p))}px,${(o.dy || 0) * (1 - spring(p))}px) scale(${s}) rotate(${(o.rot || 0) * (1 - spring(p))}deg)`;
}
function type(el, t, t0, d, full) { const n = Math.floor(full.length * P(t, t0, d)); const s = full.slice(0, n); if (el.dataset.s !== s) { el.dataset.s = s; el.textContent = s; } }

// ---------- DOM helpers ----------
function mk(parent, cls, style = "", html = "") { const e = document.createElement("div"); e.className = cls; e.style.cssText = style; if (html) e.innerHTML = html; parent.appendChild(e); return e; }
const PHOTOS = { ext_charles: "38% 50%", fire2: "62% 50%", kit_blue: "50% 50%", ext_white: "30% 50%", door_qc: "50% 40%", ext_blue: "50% 50%", ext_brick: "50% 50%", ext_beauport: "50% 50%", fire1: "50% 50%" };
const GR = Object.keys(PHOTOS);
function mkGrid(parent, y0, n = 9) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const k = GR[i % GR.length];
    const e = mk(parent, "t2", `left:${(i % 3) * 362}px;top:${y0}px;height:472px`);
    mk(e, "timg", `background-image:url(assets/photos/${k}.jpg);background-position:${PHOTOS[k]}`);
    out.push(e);
  }
  return out;
}
const G2 = mkGrid($("gw2"), 1000), G3 = mkGrid($("gw3"), 760);
const s = (id) => $(id).style;

// ---------- scenes ----------
const SC = [
  { id: "s1", vin: -9, whipIn: false, out: B[0] },
  { id: "s2", vin: B[0], whipIn: true, out: B[1] },
  { id: "s3", vin: B[1], whipIn: true, out: B[2] },
  { id: "sr", vin: B[2] - 0.17, whipIn: false, out: B[4] },
  { id: "h4", vin: B[2], whipIn: true, out: B[3] },
  { id: "h5", vin: B[3], whipIn: true, out: B[4] },
  { id: "s6", vin: B[4], whipIn: true, out: B[5] },
  { id: "s7", vin: B[5], whipIn: true, out: B[6] },
  { id: "s8", vin: B[6], whipIn: true, out: B[7] },
  { id: "s9", vin: B[7], whipIn: true, out: 1e9 },
];
const HALF = 0.17;
function applyScenes(t) {
  for (const sc of SC) {
    const el = $(sc.id);
    const vis = t >= (sc.whipIn ? sc.vin - HALF : sc.vin) && t < (sc.out > 1e8 ? 1e9 : sc.out + HALF);
    el.style.display = vis ? "block" : "none";
    if (!vis) continue;
    let y = 0, blur = 0;
    if (sc.whipIn) { const p = P(t, sc.vin - HALF, HALF * 2); y += (1 - outCubic(p)) * 1500; blur = Math.max(blur, 28 * Math.sin(Math.PI * p)); }
    if (sc.out < 1e8) { const p = P(t, sc.out - HALF, HALF * 2); y -= inCubic(p) * 1500; blur = Math.max(blur, 28 * Math.sin(Math.PI * p)); }
    el.style.transform = y ? `translateY(${y}px)` : "none";
    el.style.filter = blur > 1 ? `blur(${blur.toFixed(1)}px)` : "none";
  }
}
const CHROME = [[0, "FIRST-FRAME CHECK"], [B[0], "SOURCE CHECK"], [B[1], "GRID TILE VS REEL"], [B[2], "WHAT GETS CUT"], [B[3], "STEP 01"], [B[4], "STEP 02"], [B[5], "STEP 03"], [B[6], "YOUR BRAND"], [B[7], "FIRST-FRAME CHECK"]];

// ---------- setup ----------
let setupDone = false;
function setup() { setupDone = true; }

// ---------- the render ----------
function renderAt(t) {
  if (!setupDone) return;
  applyScenes(t);
  let ci = 0; CHROME.forEach((c, i) => { if (t >= c[0]) ci = i; }); const cl = $("chromeL"); if (cl.textContent !== CHROME[ci][1]) cl.textContent = CHROME[ci][1];

  // ----- global: shake, flash, camera dolly, glows, grain -----
  let shake = 0, flash = 0;
  for (const [h, amp, fl] of T.hits) { if (t >= h && t < h + 0.7) { shake += amp * Math.exp(-(t - h) * 9) * Math.sin(46 * (t - h)); flash += fl * Math.exp(-(t - h) * 22); } }
  s("shaker").transform = `translate(${(shake * 0.5).toFixed(2)}px,${shake.toFixed(2)}px)`;
  s("flash").opacity = Math.min(0.85, flash);
  const segs = [0, ...B, DUR]; let si = 0; segs.forEach((b, i) => { if (t >= b) si = i; });
  const sp = P(t, segs[si], segs[si + 1] - segs[si]);
  s("cam").transform = `translate(${(Math.sin(t * 0.9) * 5).toFixed(2)}px,${(-8 * sp).toFixed(2)}px) scale(${(1 + 0.035 * sp).toFixed(4)})`;
  let gp = 0; for (const [h] of T.hits) gp += hit(t, h, 0.25, 7);
  const bp = beatPulse(t); s("glowL").opacity = (0.8 + Math.min(0.3, gp) + 0.1 * bp).toFixed(3); s("gridl").opacity = (0.85 + 0.15 * bp).toFixed(3); document.querySelector(".chrome .dot").style.transform = `scale(${(1 + 0.5 * bp).toFixed(3)})`;
  s("glowC").opacity = (0.85 - 0.45 * P(t, B[6] - 0.2, 0.5) + 0.45 * P(t, B[7] - 0.2, 0.5)).toFixed(3);
  s("glowB").opacity = (0.9 * (P(t, B[6] - 0.2, 0.5) - P(t, B[7] - 0.2, 0.5))).toFixed(3);
  const gx = Math.floor(t * 12) % 12; s("grain").transform = `translate(${(gx * 37) % 61 - 30}px,${(gx * 53) % 59 - 29}px)`;

  // ----- scene 1: hook (frame 0 is fully landed) -----
  {
    const h = (id, t0, amp) => { const e = $(id), pu = 1 + hit(t, t0, amp, 10); e.style.opacity = 1; e.style.transform = `scale(${pu.toFixed(4)})`; const g = hit(t, t0, 14, 20); e.style.textShadow = g > 0.5 ? `${-g}px 0 rgba(255,40,80,.85),${g}px 0 rgba(40,230,255,.85),${TXT}` : TXT; };
    h("h1a", T.crops - 0.26, 0.05); h("h1b", T.crops, 0.1); h("h1c", T.reels1, 0.06);
    const sl = P(t, T.crops, 0.3); s("h1u").transform = `rotate(-3.6deg) translateY(-70px) translateX(${(-60 + 120 * outExpo(sl)).toFixed(1)}px) scaleX(${(1 + 0.4 * Math.sin(Math.PI * sl)).toFixed(3)})`;
    const gap = 18 + 22 * hit(t, T.crops, 1, 8);
    document.querySelector("#h1b .a").style.transform = `translate(${-gap + 4}px,-4px)`; document.querySelector("#h1b .b").style.transform = `translate(${gap - 2}px,6px)`;
    const st = (id, t0, d, op) => { const p = P(t, t0, d); const e = $(id); e.style.opacity = p > 0 && p < 1 ? op : 0; e.style.transform = `skewX(-30deg) translateX(${(-300 + 1500 * outCubic(p)).toFixed(0)}px)`; };
    st("st1", T.crops - 0.05, 0.45, 0.8); st("st2", T.crops + 0.06, 0.4, 0.5);
    const tl = $("tilt1"); const bn = hit(t, T.reels1, 36, 7) * Math.cos((t - T.reels1) * 14);
    tl.style.transform = `perspective(1600px) rotateX(${14 - 3 * P(t, 0, 5)}deg) rotate(-4deg) scale(${1.06 + 0.03 * P(t, 0, 5)}) translateY(${(bn + 6 * Math.sin(t * 1.8)).toFixed(2)}px)`;
    // the hero tile: sweep + band flash at "cut", text ghosted at "off"
    const swp = P(t, T.cut - 0.04, 0.3); const sw = $("ht1s"); sw.style.opacity = swp > 0 && swp < 1 ? 1 : 0; sw.style.top = `${(-5 + 110 * outExpo(swp)).toFixed(1)}%`;
    const jx = hit(t, T.cut, 9, 14) * Math.sin((t - T.cut) * 90); $("ht1").style.transform = `translateX(${jx.toFixed(2)}px)`;
    s("ht1a").filter = s("ht1b").filter = `brightness(${(1 + hit(t, T.cut, 0.9, 9)).toFixed(3)})`;
    s("ht1t").opacity = (1 - 0.65 * P(t, T.off - 0.1, 0.3)).toFixed(3);
    // pill + pips
    const pl = 1 + hit(t, T.three, 0.07, 10) + hit(t, T.today, 0.05, 10); s("pill1").transform = `scale(${pl.toFixed(4)})`; s("pill1").transformOrigin = "0 50%";
    [["pp1", T.three], ["pp2", T.steps], ["pp3", T.steps + 0.24]].forEach(([id, t0]) => { const e = $(id); const on = t >= t0; e.style.background = on ? "#0A0C10" : "rgba(10,12,16,.25)"; e.style.transform = `scale(${(1 + 0.6 * hit(t, t0, 1, 12)).toFixed(3)})`; });
  }

  // ----- scene 2: the source card + the tall grid -----
  if (t >= B[0] - HALF && t < B[1] + HALF) {
    popIn($("card2"), t, T.inst, { from: 0.8, dur: 0.5, dy: 60, rot: -3 });
    $("card2").style.opacity = t >= T.inst ? 1 : 0;
    const who = document.querySelector("#card2 .who"); const wb = bump(t, T.adam, 0.5); who.style.transform = `scale(${(1 + 0.1 * wb).toFixed(3)})`; who.style.transformOrigin = "0 50%"; who.style.color = wb > 0.05 ? C.lime : "#fff";
    for (let i = 0; i < 6; i++) { const t0 = T.announced + i * ((T.grid3 - T.announced) / 5.5); const e = $("qw" + i), p = P(t, t0, 0.14); e.style.opacity = p; e.style.transform = `translateY(${(1 - outCubic(p)) * 22}px)`; }
    s("qdots").opacity = P(t, T.grid3 + 0.1, 0.1);
    const sk = $("skel2"); sk.style.opacity = t >= T.inst ? (1 - P(t, T.announced - 0.05, 0.2)) * (0.55 + 0.25 * Math.sin(t * 7)) : 0;
    const cr = $("caret2"); cr.style.opacity = t >= T.inst + 0.2 && t < T.announced ? (Math.floor(t * 3.2) % 2 ? 0.15 : 1) : 0;
    const dt = $("dt2"), db = bump(t, T.jan, 0.55); dt.style.transform = `scale(${(1 + 0.18 * db).toFixed(3)})`; dt.style.color = t >= T.jan ? C.lime : C.text; dt.style.borderColor = t >= T.jan ? C.lime : "rgba(255,255,255,.25)";
    s("src2").opacity = P(t, T.y25, 0.3);
    popIn($("tag2"), t, T.grid3, { from: 1.6, dur: 0.3 }); $("tag2").style.transformOrigin = "0 50%";
    const hh = lerp(354, 472, spring(P(t, T.taller, 0.75)));
    G2.forEach((e, i) => { const r = Math.floor(i / 3), c = i % 3; const p = P(t, B[0] + 0.1 + i * 0.05, 0.4); e.style.top = `${1010 + r * (hh + 8)}px`; e.style.height = `${hh}px`; e.style.opacity = p; e.style.transform = `translateY(${(1 - spring(p)) * 140}px) scale(${lerp(0.85, 1, spring(p))})`; });
  }

  // ----- scene 3: tile 3:4 vs reel 9:16 -----
  if (t >= B[1] - HALF && t < B[2] + HALF) {
    const a = $("h3a"), b = $("h3b");
    slam(a, t, T.each, { from: 1.4 }); slam(b, t, T.your4, { from: 1.4 });
    slam($("n34"), t, T.x34, { from: 2.2, g: 14 }); slam($("n916"), t, T.x916, { from: 2.2, g: 14 });
    $("n34").style.display = $("n916").style.display = "inline-block"; $("n34").style.transformOrigin = $("n916").style.transformOrigin = "0 60%";
    G3.forEach((e, i) => { const r = Math.floor(i / 3), c = i % 3; const p = P(t, T.each + 0.02 * i + 0.03 * r, 0.5); e.style.top = `${760 + r * 480}px`; e.style.opacity = p; e.style.transform = `translateY(${(1 - spring(p)) * 200}px) scale(${lerp(0.8, 1, spring(p))})`; });
    const hero = G3[1], hb = hit(t, T.x34, 1, 8);
    hero.style.outline = t >= T.x34 ? `6px solid ${C.lime}` : "none"; hero.style.boxShadow = t >= T.x34 ? `0 0 ${60 + 60 * hb}px rgba(200,255,46,${0.4 + 0.3 * hb}),0 30px 60px rgba(0,0,0,.55)` : "0 30px 60px rgba(0,0,0,.55)"; hero.style.zIndex = 3;
    // the 9:16 ghost frame lands over the hero tile
    let gh = $("ghost3"); if (!gh) { gh = mk($("gw3"), "", `position:absolute;left:358px;width:362px;height:637px;border:4px dashed ${C.coral};z-index:5;box-sizing:border-box;border-radius:10px;background:repeating-linear-gradient(135deg,rgba(255,61,90,.0) 0 14px,rgba(255,61,90,.12) 14px 28px)`); gh.id = "ghost3"; }
    const gp3 = P(t, T.x916, 0.45); gh.style.top = `${760 - 82}px`; gh.style.opacity = gp3 > 0 ? Math.min(1, gp3 * 8) : 0; gh.style.transform = `scale(${lerp(1.5, 1, spring(gp3))})`;
  }

  // ----- scenes 4 and 5: the reel, the cut, the fix -----
  if (t >= B[2] - HALF && t < B[4] + HALF) {
    const rp = P(t, T.so, 0.7), sr = springPop(rp), reel = $("reel");
    reel.style.opacity = t >= T.so ? Math.min(1, rp * 6) : 0;
    const settle = Math.sin(t * 1.4) * 0.6;
    reel.style.transform = `translate(${(1 - sr) * 900}px,${(1 - sr) * 520}px) rotate(${((1 - sr) * 14 + settle * 0.3).toFixed(2)}deg) scale(${lerp(0.55, 1, sr).toFixed(4)})`;
    s("floorr").opacity = P(t, T.so + 0.3, 0.5);
    // bands slam on "top" and "bottom"
    const bt = P(t, T.top5, 0.16), bb = P(t, T.bottom5, 0.16);
    s("bandT").transform = `translateY(${(-1 + outBack(bt)) * REELB}px)`; s("bandB").transform = `translateY(${(1 - outBack(bb)) * REELB}px)`;
    // "vanish": the bands fill in and swallow the hook line; reset for step one
    const vf = P(t, T.vanish, 0.45) * (1 - P(t, B[3], 0.4)); s("bfT").opacity = s("bfB").opacity = vf.toFixed(3);
    const jit = t >= T.vanish && t < T.vanish + 0.45 ? Math.sin((t - T.vanish) * 120) * 9 * (1 - P(t, T.vanish, 0.45)) : 0;
    s("hk4").transform = `translateX(${jit.toFixed(2)}px)`; s("hk4").opacity = t < B[3] ? 1 : 0;
    // window brackets, dimension lines
    const wp = P(t, T.so + 0.55, 0.35); s("win").opacity = wp; s("win").transform = `scale(${lerp(1.07, 1, outCubic(wp))})`;
    const wg = P(t, T.hook7, 0.5); s("win").boxShadow = `0 0 ${40 + 70 * wg}px rgba(200,255,46,${0.18 + 0.28 * wg}) inset,0 0 ${50 * wg}px rgba(200,255,46,${0.35 * wg})`;
    $("dimR").style.transform = `scaleY(${outCubic(P(t, T.so + 0.45, 0.5))})`; $("dimL").style.transform = `scaleY(${outCubic(P(t, T.so + 0.75, 0.5))})`;
    s("dimR").opacity = P(t, T.so + 0.45, 0.1); s("dimL").opacity = P(t, T.so + 0.75, 0.1);
    [["dimT", T.top8], ["dimB", T.bottom8]].forEach(([id, t0]) => { const p = P(t, t0, 0.35); s(id).opacity = p; s(id).transform = `scaleY(${outCubic(p)})`; });
    // step one: the hook slides into the middle, the check lands
    const hp = P(t, T.hook7, T.middle - T.hook7 + 0.1), h5 = $("hk5");
    h5.style.opacity = t >= T.hook7 ? 1 : 0; h5.style.transform = `translateY(${(-1 + outCubic(hp)) * 420}px) scale(${lerp(1.05, 1, spring(P(t, T.middle - 0.1, 0.3)))})`;
    popIn($("ok5"), t, T.frame7 + 0.05, { from: 0.4, dur: 0.35 });
    // reel gentle tilt
    s("pwr").transform = `perspective(2200px) rotateY(${-9 + 2 * Math.sin(t * 0.7)}deg) rotateX(3deg)`;
  }
  if (t >= B[2] - HALF && t < B[3] + HALF) {
    slam($("h4a"), t, T.so + 0.04, { from: 1.4 }); slam($("h4b"), t, T.quarter - 0.05, { from: 1.4 });
    s("stat4").opacity = P(t, T.quarter - 0.1, 0.25); s("stat4").transform = `translateY(${(1 - outCubic(P(t, T.quarter - 0.1, 0.35))) * 60}px)`;
    const n = Math.round(25 * outCubic(P(t, T.quarter, 0.85))); $("n25").textContent = `${n}%`;
    const lk = hit(t, T.trimmed, 0.28, 9); $("n25").style.transform = `scale(${(1 + lk).toFixed(3)})`; $("n25").style.textShadow = `0 0 ${50 + 120 * lk}px rgba(255,61,90,${0.5 + lk})`;
  }
  if (t >= B[3] - HALF && t < B[4] + HALF) {
    slam($("num1"), t, T.step1, { from: 1.5, g: 0 }); slam($("h5a"), t, T.hook7, { from: 1.4 }); slam($("h5b"), t, T.middle, { from: 1.4 });
    s("stat5").opacity = P(t, T.keep, 0.25); s("stat5").transform = `translateY(${(1 - outCubic(P(t, T.keep, 0.35))) * 60}px)`;
    $("n240").textContent = String(Math.round(240 * outCubic(P(t, T.keep + 0.05, 0.9))));
    type($("e240"), t, T.bottom8 - 0.1, 0.7, "KEEP TEXT BETWEEN Y 240 AND Y 1680");
    const lk = hit(t, T.bottom8, 0.12, 9); $("n240").style.transform = `scale(${(1 + lk).toFixed(3)})`;
  }

  // ----- scene 6: one detail cover -----
  if (t >= B[4] - HALF && t < B[5] + HALF) {
    slam($("num2"), t, T.step2, { from: 1.5, g: 0 });
    const cp = $("cap6"); cp.style.opacity = P(t, T.step2 + 0.4, 0.15) * (1 - P(t, T.one9 - 0.02, 0.1));
    slam($("h6a"), t, T.one9, { from: 1.4 }); slam($("h6b"), t, T.single, { from: 1.4 });
    const L = $("cmpL"), R = $("cmpR");
    const lp = P(t, T.cover9 - 0.05, 0.5), rp2 = P(t, T.one9 - 0.02, 0.5);
    L.style.opacity = Math.min(1, lp * 6); L.style.transform = `translateX(${(1 - spring(lp)) * -700}px) rotate(${(1 - spring(lp)) * -6}deg)`;
    R.style.opacity = Math.min(1, rp2 * 6); R.style.transform = `translateX(${(1 - spring(rp2)) * 700}px) rotate(${(1 - spring(rp2)) * 6}deg)`;
    const pp = P(t, T.step2 + 0.05, 0.6), py = (1 - spring(pp)) * 700; s("panel6").transform = `translateY(${py}px)`;
    // the scrub handle slides across the filmstrip
    const hs = T.edit + 0.55, he = T.stone + 0.03, f = inOut(P(t, hs, he - hs));
    const FW = 1012 / 7, hx = lerp(0.5 * FW, 3.5 * FW, f);
    s("handle").left = `${hx.toFixed(1)}px`;
    const idx = clamp(Math.floor(hx / FW), 0, 6);
    for (let i = 0; i < 7; i++) { const e = $("fr" + i), sel = i === idx && t >= T.tap; e.style.opacity = sel ? 1 : 0.55; e.style.outline = sel ? `6px solid ${C.lime}` : "none"; e.style.transform = sel ? "translateY(-14px) scale(1.12)" : "none"; e.style.zIndex = sel ? 2 : 0; e.style.boxShadow = sel ? "0 0 40px rgba(200,255,46,.45)" : "none"; }
    const ri = $("cmpRimg"), key = idx === 3 ? "d" : String(idx);
    if (ri.dataset.k !== key) { ri.dataset.k = key; const names = ["door_qc", "ext_white", "fire1", "fire2", "kit_blue", "ext_brick", "ext_blue"]; ri.style.backgroundImage = `url(assets/photos/${names[idx]}.jpg)`; ri.style.backgroundSize = idx === 3 ? "auto 240%" : "cover"; ri.style.backgroundPosition = idx === 3 ? "62% 33%" : (PHOTOS[names[idx]] || "50% 50%"); }
    const tr = P(t, T.stone, 0.15); s("cmpR").transformOrigin = "50% 50%";
    if (t >= T.stone) s("cmpR").transform += ` scale(${(1 + 0.05 * Math.exp(-(t - T.stone) * 10)).toFixed(3)})`;
    // tags
    const tg = (id, t0, o) => { const e = $(id), p = P(t, t0, 0.3); e.style.opacity = p > 0 ? Math.min(1, p * 6) : 0; e.style.transform = `scale(${p > 0 ? lerp(1.7, 1, outBack(p)) : 0})`; };
    tg("tagR", T.fireplace); tg("tagL", T.room);
    // buttons
    const eb = hit(t, T.coverW, 1, 7); const be = $("btnE"); be.style.borderColor = eb > 0.1 ? C.lime : "rgba(255,255,255,.28)"; be.style.boxShadow = eb > 0.1 ? `0 0 ${30 * eb}px rgba(200,255,46,${eb})` : "none"; be.style.transform = `scale(${(1 - 0.05 * hit(t, T.coverW, 1, 14) + 0.0).toFixed(3)})`;
    const dn = t >= T.room + 0.22; const bd = $("btnD"); bd.style.background = dn ? C.lime : "rgba(200,255,46,.12)"; bd.style.color = dn ? "#0A0C10" : "rgba(255,255,255,.55)"; bd.style.borderColor = dn ? C.lime : "rgba(255,255,255,.2)"; bd.style.boxShadow = dn ? "0 0 40px rgba(200,255,46,.5)" : "none";
    // the finger
    const fg = $("fg6"); const eC = [270, 1812], dC = [812, 1812];
    let fx, fy, fo = 0, fs = 1;
    const a0 = T.tap + 0.05, a1 = T.coverW - 0.06;
    if (t >= a0 && t < a1) { const p = outCubic(P(t, a0, a1 - a0)); fx = lerp(620, eC[0], p); fy = lerp(1960, eC[1], p); fo = 1; }
    else if (t >= a1 && t < hs) { fx = eC[0]; fy = eC[1]; fo = 1; fs = 1 - 0.18 * Math.exp(-Math.abs(t - T.coverW) * 12) * (t >= T.coverW - 0.05 ? 1 : 0); }
    else if (t >= hs && t < T.room - 0.1) { const hxAbs = 34 + hx; if (t < he + 0.05) { fx = hxAbs; fy = 1709; fo = 1; } else { const p = inOut(P(t, he + 0.05, T.room + 0.17 - (he + 0.05))); fx = lerp(hxAbs, dC[0], p); fy = lerp(1709, dC[1], p); fo = 1; } }
    else if (t >= T.room - 0.1 && t < T.room + 0.5) { fx = dC[0]; fy = dC[1]; fo = 1 - P(t, T.room + 0.3, 0.2); fs = 1 - 0.18 * hit(t, T.room + 0.22, 1, 14); }
    if (fo > 0) { fg.style.opacity = fo; fg.style.transform = `translate(${fx}px,${fy}px) scale(${fs})`; } else fg.style.opacity = 0;
  }

  // ----- scene 7: check the tile -----
  if (t >= B[5] - HALF && t < B[6] + HALF) {
    slam($("num3"), t, T.step3, { from: 1.5, g: 0 }); slam($("h7a"), t, T.check, { from: 1.4 }); slam($("h7b"), t, T.tile11, { from: 1.4 });
    const pp = P(t, T.step3 - 0.05, 0.6); s("phone7").transform = `translateY(${(1 - spring(pp)) * 1100}px)`;
    const sc = inOut(P(t, T.profile12 + 0.15, 1.1)) * 70; s("gw7").transform = `translateY(${-sc}px)`;
    for (let i = 0; i < 9; i++) { const e = $("t7_" + i); const p = P(t, T.step3 + 0.25 + i * 0.045, 0.4); e.style.opacity = p; e.style.transform = `scale(${lerp(0.85, 1, spring(p))})`; }
    const hero = $("t7_1"), tp = hit(t, T.post, 1, 9); hero.style.boxShadow = `0 0 ${70 + 80 * tp}px rgba(200,255,46,${0.4 + 0.4 * tp})`;
    const av = $("av7"), ab = bump(t, T.profile12, 0.5); av.style.transform = `scale(${(1 + 0.18 * ab).toFixed(3)})`; av.style.boxShadow = `0 0 ${60 * ab}px rgba(200,255,46,${ab})`;
    // finger taps the hero tile on "post"
    const heroC = [539, 1076 - sc], fg = $("fg7"); const f0 = T.post - 0.4, f1 = T.post;
    let fo = 0, fx = 0, fy = 0, fs = 1;
    if (t >= f0 && t < T.post + 0.55) { const p = outCubic(P(t, f0, f1 - f0)); fx = lerp(760, heroC[0] + 10, p); fy = lerp(1560, heroC[1] + 30, p); fo = 1 - P(t, T.post + 0.3, 0.25); fs = 1 - 0.2 * hit(t, T.post, 1, 14) * (t >= T.post ? 1 : 0); }
    fg.style.opacity = fo; fg.style.transform = `translate(${fx}px,${fy}px) scale(${fs})`;
    // the lens grows out of the tile to thumb size
    const lp = P(t, T.stranger, 0.7), lz = spring(lp), ln = $("lens7");
    const cx = lerp(heroC[0], 730, outCubic(lp)), cy = lerp(heroC[1], 1440, outCubic(lp));
    ln.style.opacity = t >= T.stranger ? Math.min(1, lp * 8) : 0; ln.style.transform = `translate(${cx - 730}px,${cy - 1440}px) scale(${lerp(0.27, 1, lz)})`;
    const q = $("lensq"); popIn(q, t, T.read, { from: 1.5, dur: 0.3 }); q.style.transformOrigin = "0 50%";
    const lb = $("lbl7"); lb.style.opacity = P(t, T.stranger + 0.45, 0.2);
    popIn($("chk7"), t, T.hook12, { from: 0.3, dur: 0.4 });
  }

  // ----- scene 8: the brand, softly (badge + one claim + the url) -----
  if (t >= B[6] - HALF && t < B[7] + HALF) {
    [0, 1, 2].forEach((i) => { popIn($("cp" + i), t, T.at + 0.18 + i * 0.16, { from: 0.7, dur: 0.3, dx: -60 }); if (t >= T.reels13 - 0.06) s("cp" + i).opacity = 1 - P(t, T.reels13 - 0.06, 0.12); });
    slam($("logo8"), t, T.at, { from: 1.5, dur: 0.3, g: 0 });
    $("logo8").style.filter = `drop-shadow(0 0 ${40 + 40 * hit(t, T.at, 1, 6)}px rgba(200,255,46,.55))`;
    const gone = P(t, T.film - 0.02, 0.16); // the three words blast away as the line lands
    [["w1", T.reels13], ["w2", T.carousels], ["w3", T.photos - 0.2]].forEach(([id, t0]) => { slam($(id), t, t0, { from: 1.35 }); if (gone > 0) { s(id).opacity = 1 - gone; s(id).transform += ` translateY(${-90 * gone}px)`; s(id).filter = `blur(${14 * gone}px)`; } else s(id).filter = "none"; });
    slam($("y1"), t, T.film, { from: 1.5 });
    const y2 = $("y2"); slam(y2, t, T.nothing, { from: 1.4 }); document.getElementById("hl8").style.clipPath = `inset(0 ${(1 - outExpo(P(t, T.nothing, 0.22))) * 100}% 0 0)`;
    type($("sub8"), t, T.build, T.photos + 0.35 - T.build, "REELS AND CAROUSELS FROM YOUR LISTING PHOTOS");
    const T8 = [T.reels13, T.carousels, T.photos]; for (let i = 0; i < 3; i++) { const e = $("t8_" + i); const p = P(t, B[6] - 0.05 + i * 0.12, 0.6); e.style.transform = `translateY(${(1 - spring(p)) * 700 - 26 * hit(t, T8[i], 1, 9)}px) scale(${(1 + 0.05 * hit(t, T8[i], 1, 9)).toFixed(3)})`; e.style.opacity = Math.min(1, p * 6); }
    s("url8").opacity = P(t, T.nothing + 0.3, 0.4);
  }

  // ----- scene 9: the line worth remembering -----
  if (t >= B[7] - HALF) {
    slam($("e1"), t, T.treat, { from: 1.4 }); slam($("e2"), t, T.first, { from: 1.4 }); slam($("e3"), t, T.like, { from: 1.4 });
    const t9 = $("t9"); const pu = 1 + hit(t, T.treat, 0.04, 9) + hit(t, T.thumbnail, 0.05, 9); const tp = hit(t, T.tap14, 1, 8);
    const press = t >= T.tap14 - 0.12 && t < T.tap14 ? -0.04 * P(t, T.tap14 - 0.12, 0.12) : 0.0;
    t9.style.transform = `scale(${(pu + press + 0.04 * tp + 0.012 * Math.sin(t * 1.6)).toFixed(4)})`;
    t9.style.boxShadow = `0 0 0 2px #000,0 0 ${60 + 80 * tp + 40 * hit(t, T.thumbnail, 1, 5)}px rgba(200,255,46,${0.4 + 0.4 * tp}),0 30px 60px rgba(0,0,0,.6)`;
    const tg9 = $("tag9"), tp9 = P(t, T.tap14 + 0.05, 0.3); tg9.style.opacity = tp9 > 0 ? 1 : 0; tg9.style.transform = `scaleY(${outBack(tp9)})`;
    const r9 = $("row9"); r9.style.transform = `translateY(${(1 - spring(P(t, B[7] - 0.05, 0.6))) * 500 - 6 * Math.sin(t * 1.3)}px)`;
    // finger taps the tile on "tap"
    const fg = $("fg9"), f0 = T.make, tc = [560, 1180]; let fo = 0, fx = 0, fy = 0, fs = 1;
    if (t >= f0) { const p = outCubic(P(t, f0, T.tap14 - 0.1 - f0)); fx = lerp(860, tc[0], p); fy = lerp(1820, tc[1], p); fo = 1 - P(t, T.tap14 + 0.45, 0.3); fs = 1 - 0.2 * hit(t, T.tap14, 1, 14) * (t >= T.tap14 ? 1 : 0); }
    fg.style.opacity = fo; fg.style.transform = `translate(${fx}px,${fy}px) scale(${fs})`;
    const rg = $("ring9"), rp = P(t, T.tap14, 0.6); rg.style.opacity = rp > 0 && rp < 1 ? 1 - rp : 0; rg.style.transform = `translate(${tc[0]}px,${tc[1]}px) scale(${0.3 + 2.2 * outCubic(rp)})`;
  }
}
const REELB = 133;

window.__renderAt = renderAt;
window.__timelines = window.__timelines || {};
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
const fontsReady = Promise.all([document.fonts.load("400 100px AN"), document.fonts.load("700 30px IN"), document.fonts.load("800 30px IN"), document.fonts.load("500 30px JB"), document.fonts.load("800 30px JB")]).then(() => document.fonts.ready);
fontsReady.then(() => {
  setup();
  const tl = gsap.timeline({ paused: true });
  const clock = { t: 0 };
  tl.to(clock, { t: DUR, duration: DUR, ease: "none", onUpdate: () => renderAt(clock.t) }, 0);
  renderAt(window.__hfThreeTime || 0);
  window.__timelines["main"] = tl;
  window.__hfForceTimelineRebind && window.__hfForceTimelineRebind();
  document.body.dataset.ready = "1";
});
