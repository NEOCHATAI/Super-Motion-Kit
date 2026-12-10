// ===== runtime: every frame is computed from t alone (seek-safe, no clocks, no randomness) =====
const { DUR, T, W, C, I, TYPE1, TYPE2, TYPE3, OLD } = CFG;
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const WW = (line, tok, nth = 0) => { const c = W.filter((w) => w.line === line && norm(w.w) === tok); if (c.length <= nth) throw new Error(`word ${line}/${tok}/${nth} not found`); return c[nth]; }; // see build.mjs
const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const P = (t, s, d) => clamp((t - s) / d);
const lerp = (a, b, p) => a + (b - a) * p;
const outCubic = (p) => 1 - Math.pow(1 - p, 3);
const outQuint = (p) => 1 - Math.pow(1 - p, 5);
const inOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const snap = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-8.5 * p) * (Math.cos(8 * p) + 0.7 * Math.sin(8 * p)));
const soft = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-9 * p) * (Math.cos(5 * p) + 1.8 * Math.sin(5 * p)));   // lighter overshoot
const sp = (t, t0, d = 0.6) => snap(P(t, t0, d));
const sf = (t, t0, d = 0.6) => soft(P(t, t0, d));
const jolt = (t, s, amp, dec = 10) => (t < s || t > s + 0.6 ? 0 : amp * Math.exp(-dec * (t - s)) * Math.sin(50 * (t - s)));
const win = (t, a, b, f = 0.2) => Math.min(P(t, a, f), 1 - P(t, b - f, f)); // fade-in/out window 0..1
const cam = $("cam");
function mk(parent, cls, css = "", html = "") { const e = document.createElement("div"); if (cls) e.className = cls; e.style.cssText = css; if (html) e.innerHTML = html; parent.appendChild(e); return e; }
const box = (parent, x, y, w, h, css = "", html = "", cls = "abs") => mk(parent, cls, `left:${x}px;top:${y}px;${w != null ? `width:${w}px;` : ""}${h != null ? `height:${h}px;` : ""}${css}`, html);
const IMG = (n) => `url('assets/photos/${n}.jpg')`;
const GL = (n) => `url('assets/photos/glow_${n}.jpg')`;
const tx = (e, x = 0, y = 0, s = 1, r = 0) => { e.style.transform = `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`; };
const vis = (e, on) => { const v = on ? "" : "none"; if (e.style.display !== v) e.style.display = v; };
const op = (e, o) => { e.style.opacity = o < 0.003 ? "0" : String(+o.toFixed(3)); };
const mix = (a, b, p) => a.map((v, i) => lerp(v, b[i], p));

// ===================== GROUND =====================
const ground = box(cam, 0, 0, 1080, 1920, "z-index:0;background:#07070A");
const glows = {};
for (const n of ["fire1", "dining", "fire2"]) glows[n] = box(ground, -200, -200, 1480, 2320, `background:${GL(n)} center/cover;filter:saturate(1.5) brightness(1.1);opacity:0`);
const warmTop = box(ground, 0, 0, 1080, 760, "background:linear-gradient(180deg,rgba(255,138,61,.20),transparent);opacity:0");
const periTop = box(ground, 0, 0, 1080, 600, "background:radial-gradient(80% 100% at 50% 0%,rgba(154,164,255,.20),transparent);opacity:0");
const cdBloom = box(ground, 0, 0, 1080, 1920, "background:radial-gradient(90% 55% at 50% 38%,#2A1608,#0A0A14 60%,#05050A);opacity:0");
const cdWarm = box(ground, 0, 0, 1080, 1920, "background:radial-gradient(70% 40% at 50% 38%,rgba(255,138,61,.28),transparent 72%),radial-gradient(60% 30% at 50% 100%,rgba(154,164,255,.18),transparent);opacity:0");
const revBloom = box(ground, 0, 300, 1080, 1100, "background:radial-gradient(60% 50% at 50% 55%,rgba(255,138,61,.27),transparent 75%);opacity:0");
const capBloom = box(ground, -100, 200, 1280, 1000, "background:radial-gradient(50% 50% at 50% 50%,rgba(255,138,61,.33),transparent 70%);filter:blur(30px);opacity:0");
const vig = box(ground, 0, 0, 1080, 1920, "background:radial-gradient(120% 80% at 50% 38%,transparent 40%,rgba(0,0,0,.6) 100%)");
const GWIN = {
  fire1: [[0, 3.0, 0.5], [3.0, 4.6, 0], [5.4, 8.65, 0.42], [8.65, 17.3, 0.6], [17.3, 22.9, 0.32], [22.9, 31.9, 0.3], [40.9, 50.1, 0.45]],
  dining: [[2.7, 5.6, 0.42]],
  fire2: [[31.7, 40.9, 0.4]],
};
function glowOp(key, t) { // soft cross-fades between windows
  let o = 0; for (const [a, b, v] of GWIN[key]) { const f = 0.45; o = Math.max(o, v * Math.min(P(t, a - f * 0.3, f), 1 - P(t, b - f * 0.7, f))); } return o;
}

// ===================== QUIZ + POST LAYER =====================
const qp = box(cam, 0, 0, 1080, 1920, "z-index:20");
// quiz chrome
const navLayer = box(cam, 0, 0, 1080, 300, "z-index:59;pointer-events:none");
const qNav = box(navLayer, 0, 0, 1080, 300, "");
box(qNav, 54, 112, null, null, "", I.back);
box(qNav, 762, 108, null, null, "", "SAMPLE POSTS", "abs chip sample");
box(qNav, 54, 206, 972, 84, "border-radius:42px;display:flex;align-items:center;padding:0 12px;gap:18px", `<div style="width:60px;height:60px;border-radius:30px;background:${IMG("fire2")} center/cover"></div><div style="font-size:27px;font-weight:600;color:#C4C5CE">Country house  ·  one listing, two posts</div>`, "abs glass");
const titleG = box(qp, 0, 0, 1080, 800, "");
box(titleG, 110, 314, 860, null, "font-size:122px;line-height:.98;font-weight:900;letter-spacing:-.035em", "Same house.<br>Two posts.");
const qBang = box(titleG, 110, 582, null, null, `font-size:72px;line-height:1;font-weight:850;letter-spacing:-.02em;color:${C.B};text-shadow:0 0 50px ${C.B}66;white-space:nowrap`, "Which one gets sent?");
const tray = box(qp, 0, 0, 1080, 1920, "");
box(tray, 120, 1560, 840, 220, `background:radial-gradient(60% 80% at 75% 60%,${C.B}66,transparent 70%),radial-gradient(60% 80% at 25% 60%,${C.A}55,transparent 70%);filter:blur(40px)`);
const trayG = box(tray, 54, 1546, 972, 236, "border-radius:56px;box-shadow:0 40px 90px -20px rgba(0,0,0,.8)", "", "abs glass");
box(trayG, 56, 28, null, null, "font-size:28px;font-weight:700;letter-spacing:.1em;color:#C4C5CE;white-space:nowrap", "TAP THE ONE YOU'D SEND");
const bA = box(trayG, 56, 92, 400, 112, `border-radius:56px;background:linear-gradient(180deg,#B4BBFF,${C.A});display:flex;align-items:center;justify-content:center;gap:16px;color:#0A0A0D;font-weight:900;font-size:50px;box-shadow:0 14px 34px ${C.A}66,inset 0 2px 0 rgba(255,255,255,.55)`, `${I.sendDark} A`);
box(trayG, 516, 92, 400, 112, `border-radius:56px;background:linear-gradient(180deg,#FFAA6B,${C.B});display:flex;align-items:center;justify-content:center;gap:16px;color:#0A0A0D;font-weight:900;font-size:50px;box-shadow:0 14px 34px ${C.B}66,inset 0 2px 0 rgba(255,255,255,.55)`, `${I.sendDark} B`);
// post chrome
const pNav = box(navLayer, 0, 0, 1080, 300, "opacity:0");
box(pNav, 54, 112, null, null, "", I.back);
box(pNav, 0, 116, 1080, null, "text-align:center;font-size:42px;font-weight:800", "Feed");
box(pNav, 762, 108, null, null, "", "SAMPLE", "abs chip sample");
const lblA = box(pNav, 54, 208, null, null, `background:${C.A};color:#0A0A0D;height:64px;font-size:32px;font-weight:900;border-radius:32px;box-shadow:0 10px 30px ${C.A}66`, "POST A", "abs chip");
const lblB = box(pNav, 54, 208, null, null, `background:${C.B};color:#0A0A0D;height:64px;font-size:32px;font-weight:900;border-radius:32px;box-shadow:0 10px 30px ${C.B}66;opacity:0`, "POST B", "abs chip");
const tabbar = box(qp, 0, 1782, 1080, 138, "border-left:none;border-right:none;border-bottom:none;opacity:0;z-index:36", `<div style="display:flex;justify-content:space-around;margin:26px 36px 0"><div>${I.home}</div><div style="opacity:.62">${I.search}</div><div style="opacity:.62">${I.plus}</div><div style="opacity:.62">${I.reel}</div><div style="opacity:.62">${I.user}</div></div><div class="home-bar" style="bottom:20px"></div>`, "abs glass");
const typingPill = box(qp, 240, 1658, 600, 92, "border-radius:46px;display:flex;align-items:center;gap:18px;padding:0 20px;box-shadow:0 24px 50px rgba(0,0,0,.7);opacity:0;z-index:37", `<div class="avatar" style="width:60px;height:60px;background:linear-gradient(140deg,#35D07F,#2A9D8F);font-size:28px">D</div><div style="font-size:28px;font-weight:700;white-space:nowrap">Dana is typing</div><div style="display:flex;gap:8px"><i id="td1" style="width:12px;height:12px;border-radius:6px;background:#fff"></i><i id="td2" style="width:12px;height:12px;border-radius:6px;background:#fff"></i><i id="td3" style="width:12px;height:12px;border-radius:6px;background:#fff"></i></div>`, "abs glass");
const fadeBotP = box(qp, 0, 1500, 1080, 420, "z-index:33;opacity:0;background:linear-gradient(0deg,rgba(7,7,10,.98) 0,rgba(7,7,10,.8) 45%,rgba(7,7,10,0) 100%)");

// ---- the two cards (shared-element morphs between quiz, post, pick and reveal layouts)
const CARD = {};
function buildCard(L) {
  const isA = L === "A", col = isA ? C.A : C.B, pre = isA ? "dining" : "fire1";
  const el = box(qp, 0, 0, 100, 100, "z-index:" + (isA ? 30 : 31), "", "card");
  const ring = box(el, 0, 0, null, null, `inset:0;border-radius:52px;border:3px solid ${col};opacity:0;z-index:9;pointer-events:none;left:0;top:0;right:0;bottom:0;width:auto;height:auto`);
  const photo = box(el, 0, 0, 440, 392, "z-index:1", "", "ph");
  const pi = mk(photo, "pi", `background-image:${IMG(pre)};background-position:${isA ? "50% 58%" : "50% 14%"}`);
  const shade = box(el, 0, 0, null, null, "left:0;top:0;right:0;bottom:0;width:auto;height:auto;z-index:2;opacity:0;pointer-events:none");
  // quiz layout content (card 940 x 392)
  const cQ = box(el, 0, 0, 940, 392, "z-index:3");
  box(cQ, 0, 0, 440, 392, "background:linear-gradient(90deg,transparent 72%,rgba(20,21,26,.95))");
  box(cQ, 398, 0, 542, 392, `background:radial-gradient(90% 70% at 100% 0%,${col}22,transparent 70%)`);
  box(cQ, 468, 28, 440, null, "display:flex;align-items:center;gap:20px", `<div class="avatar" style="width:92px;height:92px;background:${col};color:#0A0A0D;font-size:60px;font-weight:900;box-shadow:0 10px 30px ${col}77">${L}</div><div style="font-size:26px;font-weight:700;letter-spacing:.08em;color:#9A9BA6;white-space:nowrap">POST ${L}</div>`);
  box(cQ, 468, 148, 430, null, `font-size:${isA ? 31 : 38}px;line-height:1.26;font-weight:${isA ? 500 : 700};color:${isA ? "#C9CAD3" : "#fff"};letter-spacing:${isA ? ".01em" : "-.01em"}`, isA ? "JUST LISTED<br>4 BED | 3 BATH<br>Open floor plan. Call today!" : "okay, you have to see this fireplace.");
  box(cQ, 468, 322, null, null, "display:flex;align-items:center;gap:14px", `${isA ? I.sendA : I.sendBs}<span style="width:34px;height:6px;border-radius:3px;background:${col}55"></span>`);
  // post layout content (card 1024 x 1000)
  const cP = box(el, 0, 0, 1024, 1000, "z-index:3");
  box(cP, 82, 10, 860, 100, "display:flex;align-items:center;gap:24px", `<div class="avatar" style="width:76px;height:76px;background:conic-gradient(from 200deg,#6B7BFF,#C77DFF,#FF8A3D,#6B7BFF);font-size:30px"><div class="avatar" style="width:66px;height:66px;background:#15161B;font-size:26px">HH</div></div><div style="flex:1;line-height:1.15"><div style="font-weight:700;font-size:34px">harbour.homes</div><div style="font-size:26px;color:#9A9BA6">Sample listing · country house</div></div><div style="margin-right:-8px">${I.moreD}</div>`);
  box(cP, 826, 146, 150, 60, "border-radius:30px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:28px;z-index:4", isA ? "1 / 12" : "1 / 9", "abs glass");
  box(cP, 0, 652, 1024, null, "display:flex;justify-content:center;gap:12px;z-index:4", [1, 0, 0, 0, 0].map((a) => `<i style="width:${a ? 22 : 12}px;height:12px;border-radius:6px;background:#fff;opacity:${a ? 1 : .5}"></i>`).join(""));
  box(cP, 76, 710, 880, 84, "display:flex;align-items:center;gap:36px", `${I.heart}${I.comment}${isA ? I.send : I.sendB}<div style="flex:1"></div>${I.bookmark}`);
  const capP = box(cP, 82, 796, 860, null, `font-size:${isA ? 35 : 40}px;line-height:1.34;font-weight:${isA ? 500 : 650};color:${isA ? "#D8D9E0" : "#fff"};letter-spacing:.005em`,
    isA ? `<b style="font-weight:800;color:#fff">harbour.homes</b> <span id="hlA" class="">JUST LISTED | 4 BED | 3 BATH</span><br>Open floor plan. Call today to book a showing!<br><span style="color:${C.blue}">#justlisted #realestate #forsale #dreamhome</span>` :
      `<b style="font-weight:800">harbour.homes</b> ` + "okay, you have to see this fireplace.".split(" ").map((w, i) => `<span class="cw" style="display:inline-block;margin-right:.28em">${w}</span>`).join(""));
  // pick layout content (450 x 330)
  const cK = box(el, 0, 0, 450, 330, "z-index:3");
  box(cK, 0, 0, 450, 330, "background:linear-gradient(180deg,transparent 30%,rgba(0,0,0,.8))");
  box(cK, 34, 158, null, null, `font-size:150px;line-height:1;font-weight:900;color:${col};text-shadow:0 6px 30px rgba(0,0,0,.6)`, L);
  // reveal layout content
  const cR = box(el, 0, 0, 972, 760, "z-index:3");
  if (isA) box(cR, 240, 30, 600, null, "font-size:34px;font-weight:700;color:#C9CAD3;line-height:1.2;white-space:nowrap", `POST A<div style="font-size:28px;font-weight:500">spec sheet, wide shot</div>`);
  else {
    box(cR, 0, 0, 972, 520, "background:linear-gradient(180deg,transparent 60%,rgba(18,19,24,.95))");
    box(cR, 40, 34, null, null, `background:${C.B};color:#0A0A0D;font-weight:900;font-size:30px;height:66px;border-radius:33px;box-shadow:0 10px 26px ${C.B}88;gap:12px`, `${I.check} POST B`, "abs chip");
    box(cR, 56, 540, 860, null, "font-size:54px;line-height:1.18;font-weight:800;letter-spacing:-.015em", "okay, you have to see this fireplace.");
  }
  return { el, ring, photo, pi, shade, cQ, cP, cK, cR, capP, isA, col };
}
CARD.A = buildCard("A"); CARD.B = buildCard("B");
const hlA = $("hlA");
const cws = [...document.querySelectorAll(".cw")];

const cardC = box(qp, 28, 2372, 1024, 700, "z-index:29;opacity:1", "", "card");
box(cardC, 82, 10, 860, 100, "display:flex;align-items:center;gap:24px", `<div class="avatar" style="width:76px;height:76px;background:conic-gradient(from 200deg,#6B7BFF,#C77DFF,#FF8A3D,#6B7BFF);font-size:30px"><div class="avatar" style="width:66px;height:66px;background:#15161B;font-size:26px">HH</div></div><div style="flex:1;line-height:1.15"><div style="font-weight:700;font-size:34px">harbour.homes</div><div style="font-size:26px;color:#9A9BA6">Sample listing · country house</div></div><div style="margin-right:-8px">${I.moreD}</div>`);
box(cardC, 0, 118, 1024, 560, `background:${IMG("velvet")} 50% 40%/cover`);
// rects (x,y,w,h) per layout; photo rects (relative to card); layouts: q, p, k, r
const RECT = {
  A: { q: [70, 704, 940, 392], p: (s) => [28, 300 - s, 1024, 1000], k: [70, 1330, 450, 330], r: [70, 512, 940, 150] },
  B: { q: [70, 1118, 940, 392], p: (s) => [28, 1336 - s, 1024, 1000], k: [560, 1330, 450, 330], r: [54, 700, 972, 760] },
};
const PH = { A: { q: [0, 0, 440, 392], p: [0, 118, 1024, 580], k: [0, 0, 450, 330], r: [0, 0, 210, 150] }, B: { q: [0, 0, 440, 392], p: [0, 118, 1024, 580], k: [0, 0, 450, 330], r: [0, 0, 972, 520] } };
const TRANS = {
  A: [{ t0: T.tapA, d: 0.6, from: "q", to: "p" }, { t0: T.morphBack, d: 0.65, from: "p", to: "k", enter: true }, { t0: T.bang1, d: 0.55, from: "k", to: "r" }],
  B: [{ t0: T.tapA + 0.05, d: 0.6, from: "q", to: "p" }, { t0: T.morphBack + 0.05, d: 0.65, from: "p", to: "k" }, { t0: T.bang1, d: 0.5, from: "k", to: "r" }],
};
// scroll (momentum + rubber band) of the post feed
const SCR_D = 1036;
const FLICK = { t0: 5.2, tp: 5.38, tr: T.flickRel }; // finger arrives, presses at tp, releases at tr
function scrollPos(t) {
  const contact = (tt) => 800 * inOut(P(tt, FLICK.tp, FLICK.tr - FLICK.tp) ** 0.9);
  if (t < FLICK.tp) return 0;
  if (t < FLICK.tr) return contact(t);
  const x0 = contact(FLICK.tr), h = 0.004, v0 = (contact(FLICK.tr) - contact(FLICK.tr - h)) / h;
  const w = 15, z = 0.74, wd = w * Math.sqrt(1 - z * z), tau = t - FLICK.tr;
  const a = x0 - SCR_D, b = (v0 + z * w * a) / wd;
  return SCR_D + Math.exp(-z * w * tau) * (a * Math.cos(wd * tau) + b * Math.sin(wd * tau));
}
function cardState(L, t) {
  let from = "q", to = "q", p = 1, enter = false, t0 = 0;
  for (const tr of TRANS[L]) if (t >= tr.t0) { from = tr.from; to = tr.to; p = sp(t, tr.t0, tr.d); enter = !!tr.enter; t0 = tr.t0; }
  if (t < TRANS[L][0].t0) { from = to = "q"; p = 1; }
  return { from, to, p, enter, t0 };
}
function updateCard(L, t, s) {
  const c = CARD[L], st = cardState(L, t), R = RECT[L];
  const rect = (k) => (k === "p" ? R.p(s) : R[k]);
  let rc = mix(rect(st.from), rect(st.to), st.p), pr = mix(PH[L][st.from], PH[L][st.to], st.p);
  if (st.enter) { rc = rect(st.to).slice(); rc[1] += -1700 * (1 - st.p) * (st.p < 1 ? 1 : 0); pr = PH[L][st.to]; st.from = st.to; st.p = 1; }
  // breathing in the quiz idle
  const br = t < T.tapA ? 1 + 0.008 * Math.sin((t * Math.PI * 2) / 1.5) : 1;
  c.el.style.left = rc[0] + "px"; c.el.style.top = rc[1] + "px"; c.el.style.width = rc[2] + "px"; c.el.style.height = rc[3] + "px";
  c.el.style.transform = `scale(${br})`;
  c.photo.style.left = pr[0] + "px"; c.photo.style.top = pr[1] + "px"; c.photo.style.width = pr[2] + "px"; c.photo.style.height = pr[3] + "px";
  const w = { q: 0, p: 0, k: 0, r: 0 }; w[st.from] += 1 - clamp(st.p); w[st.to] += clamp(st.p);
  op(c.cQ, w.q); op(c.cP, w.p); op(c.cK, w.k); op(c.cR, w.r);
  vis(c.cQ, w.q > 0.003); vis(c.cP, w.p > 0.003); vis(c.cK, w.k > 0.003); vis(c.cR, w.r > 0.003);
  c.ring.style.opacity = String((w.k * 0.9 + (L === "B" ? w.r : 0)).toFixed(3));
  const slideFade = L === "A" && t < T.morphBack ? 1 - clamp((s - 560) / 260) : 1;
  if (L === "A") { const g = w.r; c.el.style.opacity = String(((1 - 0.62 * g) * slideFade).toFixed(3)); c.el.style.filter = g > 0.02 ? `grayscale(${(0.85 * g).toFixed(2)}) blur(${(1.2 * g).toFixed(1)}px)` : "none"; }
  else c.el.style.boxShadow = w.r > 0.02 ? `0 0 0 3px ${C.B},0 0 ${110 * w.r}px 0 ${C.B}77,0 60px 120px -20px rgba(0,0,0,.9)` : "";
  vis(c.el, slideFade > 0.004);
  // post-state ring colours for the pick layout
  c.ring.style.borderColor = L === "A" ? C.A : C.B;
  return { w, rc };
}

// ---- countdown group
const cdG = box(qp, 0, 0, 1080, 1920, "z-index:25;opacity:0");
const cdBar = box(cdG, 110, 226, 860, 16, "border-radius:8px;background:rgba(255,255,255,.14)");
const cdBarFill = box(cdBar, 0, 0, 860, 16, `border-radius:8px;background:linear-gradient(90deg,${C.A},${C.B});box-shadow:0 0 24px ${C.B}99`);
box(cdG, 110, 330, 860, null, "text-align:center;font-size:62px;font-weight:850;letter-spacing:-.015em", "Pick the one you'd send");
const ringBox = box(cdG, 230, 460, 620, 620, "");
let ticks = ""; for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, big = i % 5 === 0, r0 = 300, r1 = big ? 336 : 322; ticks += `<line x1="${310 + Math.sin(a) * r0}" y1="${310 - Math.cos(a) * r0}" x2="${310 + Math.sin(a) * r1}" y2="${310 - Math.cos(a) * r1}" stroke="rgba(255,255,255,${big ? 0.55 : 0.22})" stroke-width="${big ? 5 : 3}" stroke-linecap="round"/>`; }
const R_RING = 262, CIRC = 2 * Math.PI * R_RING;
ringBox.innerHTML = `<svg width="620" height="620" viewBox="0 0 620 620" style="position:absolute;left:0;top:0;filter:drop-shadow(0 0 36px rgba(255,138,61,.5))"><g id="tickG" style="transform-origin:310px 310px">${ticks}</g><polygon points="310,36 296,8 324,8" fill="#FF3B30"/><circle cx="310" cy="310" r="${R_RING}" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.13)" stroke-width="26"/><circle id="arc" cx="310" cy="310" r="${R_RING}" fill="none" stroke="url(#gArc)" stroke-width="26" stroke-linecap="round" stroke-dasharray="0 ${CIRC}" transform="rotate(-90 310 310)"/><defs><linearGradient id="gArc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.A}"/><stop offset="1" stop-color="${C.B}"/></linearGradient><filter id="mblur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur id="mblurF" stdDeviation="0 0"/></filter></defs></svg>`;
const tickG = $("tickG"), arc = $("arc"), mblurF = $("mblurF");
const digWin = box(ringBox, 85, 85, 450, 450, "border-radius:50%;overflow:hidden");
const strip = box(digWin, 0, 0, 450, 1400, "filter:url(#mblur)");
["3", "2", "1"].forEach((d, i) => box(strip, 0, i * 450, 450, 450, "display:flex;align-items:center;justify-content:center;font-size:400px;font-weight:900;letter-spacing:-.05em;line-height:1;text-shadow:0 0 60px rgba(255,200,150,.45);padding-bottom:20px", d));
const tapLbl = box(cdG, 110, 1120, 860, null, "text-align:center;font-size:30px;font-weight:700;letter-spacing:.16em;color:#C4C5CE", "TAP A OR B");
const cdDots = box(cdG, 0, 1716, 1080, null, "display:flex;justify-content:center;gap:22px", [0, 1, 2].map(() => `<i style="display:block;height:16px;border-radius:8px;width:74px;background:${C.B}"></i>`).join(""));
const dotEls = [...cdDots.children];

// ---- reveal group
const rvG = box(qp, 0, 0, 1080, 1920, "z-index:26;opacity:0");
const rvEyebrow = box(rvG, 110, 240, null, null, `font-size:34px;font-weight:800;letter-spacing:.16em;color:${C.B};white-space:nowrap`, "MY PICK");
const rvTitle = box(rvG, 110, 296, null, null, "font-size:150px;line-height:1;font-weight:900;letter-spacing:-.04em;white-space:nowrap;transform-origin:0 70%", "I'd send B.");
box(rvG, 54, 1500, null, null, "font-size:28px;font-weight:800;letter-spacing:.14em;color:#C4C5CE;margin-left:10px;white-space:nowrap", "THREE STEPS YOU CAN COPY");
const pills = ["One detail first", "Text it like a friend", "Write for one person"].map((txt, i) => box(rvG, 54 + i * 330, 1566, 312, 112, "border-radius:56px;background:rgba(255,255,255,.09);border:1.5px solid rgba(255,255,255,.18);display:flex;align-items:center;gap:14px;padding:0 20px",
  `<div style="flex:none;width:58px;height:58px;border-radius:29px;background:${C.B};color:#0A0A0D;font-weight:900;font-size:34px;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 20px ${C.B}66">${i + 1}</div><div style="font-size:29px;font-weight:700;line-height:1.1">${txt}</div>`));
const shock = box(qp, 0, 0, 1080, 1920, "z-index:29;opacity:0;pointer-events:none");
const shockRing = box(shock, 0, 0, 972, 760, `border:6px solid ${C.B};border-radius:60px;box-shadow:0 0 80px ${C.B}aa`);

// ===================== EDITOR (step 1) =====================
const sE = box(cam, 0, 0, 1080, 1920, "z-index:22;display:none");
box(sE, 0, 0, 1080, 1920, "background:#07070A");
box(sE, 0, 0, 1080, 1920, `background:${GL("fire1")} center/cover;filter:saturate(1.5);opacity:.35`);
box(sE, 110, 116, null, null, `font-size:38px;font-weight:600;color:${C.blue}`, "Cancel");
box(sE, 0, 112, 1080, null, "text-align:center;font-size:42px;font-weight:800", "Edit photos");
box(sE, 0, 116, 970, null, `text-align:right;font-size:38px;font-weight:800;color:${C.blue}`, "Done");
box(sE, 54, 208, null, null, "background:#fff;color:#0A0A0D;font-weight:900;font-size:28px", "STEP 1", "abs chip");
box(sE, 762, 208, null, null, "", "SAMPLE", "abs chip sample");
const coverBox = box(sE, 54, 314, 972, 560, `border-radius:52px;overflow:hidden;box-shadow:0 50px 100px -20px rgba(0,0,0,.9),0 0 90px -20px ${C.B}66`);
const covOld = box(coverBox, 0, 0, 972, 560, `background:${IMG("dining")} 50% 58%/cover`);
const covNew = box(coverBox, 0, 0, 972, 560, `background:${IMG("fire1")} 50% 14%/cover;opacity:0;transform-origin:50% 50%`);
const coverChip = box(sE, 90, 350, null, null, `background:${C.B};color:#0A0A0D;font-weight:900;font-size:30px;height:62px;border-radius:31px;box-shadow:0 8px 24px ${C.B}88;z-index:5`, "COVER", "abs chip");
box(sE, 110, 916, 860, null, "text-align:center;font-size:36px;font-weight:700;color:#9A9BA6", "Drag the detail to the front");
const XS = [79, 267, 455, 643, 831];
const slotBox = box(sE, 0, 996, 186, 242, `border-radius:32px;border:3px dashed ${C.B};background:${C.B}1F;opacity:0`);
const THUMBS = [{ n: "dining", s: 0 }, { n: "velvet", s: 1 }, { n: "fire1", s: 2 }, { n: "bed", s: 3 }, { n: "sitting", s: 4 }];
const thEls = THUMBS.map((th) => box(sE, XS[th.s], 1004, 170, 226, `border-radius:26px;background:${IMG(th.n)} center/cover;${th.n === "fire1" ? "background-size:230%;background-position:50% 22%;" : ""}`));
const numEls = XS.map((x, i) => box(sE, x + 8, 1246, 150, null, `font-size:26px;font-weight:800;color:${i === 0 ? C.B : "#63646E"};text-align:center`, String(i + 1)));
const edPanel = box(sE, 0, 1318, 1080, 602, "border-radius:56px 56px 0 0;z-index:3", "", "abs glass");
box(edPanel, 110, 34, null, null, "font-size:26px;font-weight:700;letter-spacing:.12em;color:#C4C5CE;white-space:nowrap", "HOW IT SHOWS IN THE FEED");
const edPrev = box(edPanel, 0, 100, 1080, 360, "overflow:hidden");
const pvOld = box(edPrev, 0, 0, 1080, 360, `background:${IMG("dining")} 50% 58%/cover`);
const pvNew = box(edPrev, 0, 0, 1080, 360, `background:${IMG("fire1")} 50% 10%/cover;opacity:0`);
box(edPanel, 104, 480, null, null, "display:flex;gap:34px", `${icon_(58, "heart")}${icon_(58, "comment")}${I.sendB.replace(/width="66" height="66"/, 'width="58" height="58"')}`);
function icon_(s, n) { return I[n].replace(/width="66" height="66"/, `width="${s}" height="${s}"`); }
const liftBox = box(sE, 0, 0, 196, 262, `border-radius:30px;background:${IMG("fire1")} 50% 22%/230%;border:4px solid #fff;box-shadow:0 40px 70px rgba(0,0,0,.75);z-index:60;opacity:0`);

// ===================== CAPTION EDITOR (steps 2 and 3) =====================
const sC = box(cam, 0, 0, 1080, 1920, "z-index:23;display:none");
box(sC, 0, 0, 1080, 1920, "background:#07070A");
box(sC, 0, 0, 1080, 1920, `background:${GL("fire1")} center/cover;filter:saturate(1.4);opacity:.3`);
box(sC, -100, 200, 1280, 1000, "background:radial-gradient(50% 50% at 50% 50%,rgba(255,138,61,.33),transparent 70%);filter:blur(30px)");
box(sC, 110, 116, null, null, "font-size:38px;font-weight:600;color:#C4C5CE", "Cancel");
box(sC, 0, 112, 1080, null, "text-align:center;font-size:42px;font-weight:800", "New post");
const shareBtn = box(sC, 0, 116, 970, null, `text-align:right;font-size:38px;font-weight:800;color:${C.blue}`, "Share");
const stepChip = box(sC, 54, 208, null, null, "background:#fff;color:#0A0A0D;font-weight:900;font-size:28px", "STEP 2", "abs chip");
box(sC, 762, 208, null, null, "", "SAMPLE", "abs chip sample");
box(sC, 54, 300, 972, 830, `border-radius:60px;box-shadow:0 50px 120px -20px rgba(0,0,0,.85),0 0 120px -30px ${C.B}88`, "", "abs glass");
box(sC, 110, 340, 190, 190, `border-radius:30px;background:${IMG("fire1")} 50% 22%/240%;box-shadow:0 20px 50px rgba(0,0,0,.7)`);
box(sC, 330, 344, null, null, "font-size:28px;font-weight:700;letter-spacing:.12em;color:#C4C5CE;white-space:nowrap", "CAPTION");
box(sC, 330, 392, 640, null, "font-size:30px;font-weight:600;color:#9A9BA6", "Post B · SAMPLE");
const tagPill = box(sC, 330, 456, null, null, `height:62px;gap:12px;background:rgba(76,141,255,.2);border:2px solid rgba(110,168,255,.6);color:#CFE0FF;font-size:30px;font-weight:800;letter-spacing:.02em;opacity:0;transform-origin:0 50%`, `<span class="avatar" style="width:44px;height:44px;background:linear-gradient(140deg,#35D07F,#2A9D8F);font-size:24px">D</span>Tagged: Dana ${icon_(34, "check").replace('fill="none"', 'fill="none"')}`, "abs chip");
box(sC, 110, 560, 860, 2, "background:rgba(255,255,255,.14)");
box(sC, 110, 960, 860, 2, "background:rgba(255,255,255,.12)");
box(sC, 110, 984, 860, null, "display:flex;justify-content:space-between;font-size:32px;font-weight:600;color:#C4C5CE", "<span>Tag people</span><span style=\"color:#6A6B76\">›</span>");
box(sC, 110, 1050, 860, null, "display:flex;justify-content:space-between;font-size:32px;font-weight:600;color:#C4C5CE", "<span>Add location</span><span style=\"color:#6A6B76\">›</span>");
const capText = box(sC, 110, 596, 860, 500, "font-size:56px;line-height:1.26;font-weight:700;letter-spacing:-.015em;color:#fff");
const avBubble = box(sC, 0, 0, 120, 120, "opacity:0;z-index:30;transform-origin:50% 100%", `<div class="avatar" style="width:104px;height:104px;background:linear-gradient(140deg,#35D07F,#2A9D8F);font-size:52px;border:5px solid #fff;box-shadow:0 20px 40px rgba(0,0,0,.6),0 0 60px rgba(53,208,127,.55)">D</div>`);
// keyboard
const KB = { y0: 1332, kw: 94, gap: 11 };
const kbG = box(sC, 0, 1160, 1080, 760, "background:linear-gradient(180deg,#2A2B32,#1D1E24);z-index:40;box-shadow:0 -30px 80px rgba(0,0,0,.8),0 -1.5px 0 rgba(255,255,255,.12)");
const sugBar = box(kbG, 0, 0, 1080, 96, "border-bottom:1.5px solid #3A3B44;display:flex;align-items:center;justify-content:space-around;font-size:40px;font-weight:500;color:#E8E8EE");
const SUG_N = `<span>“see”</span><span style="opacity:.4">|</span><span>sees</span><span style="opacity:.4">|</span><span>seen</span>`;
const SUG_D = `<span style="opacity:.55">“@da”</span><span style="opacity:.4">|</span><span style="display:flex;align-items:center;gap:16px;background:rgba(76,141,255,.28);border-radius:40px;padding:8px 28px 8px 10px"><span class="avatar" style="width:60px;height:60px;background:linear-gradient(140deg,#35D07F,#2A9D8F);font-size:30px">D</span>Dana <small style="color:#9A9BA6;font-size:28px">@dana</small></span><span style="opacity:.4">|</span><span style="opacity:.55">@dave</span>`;
sugBar.innerHTML = SUG_N; let sugState = "n";
const keyEls = {}, KP = {};
function addKey(id, label, x, y, w, cls = "") { const e = box(kbG, x, y - 1160, w, 112, "", label, "key " + cls); keyEls[id] = e; KP[id] = { x: x + w / 2, y: y + 56 }; return e; }
["qwertyuiop", "asdfghjkl", "zxcvbnm"].forEach((r, ri) => { const n = r.length, total = n * KB.kw + (n - 1) * KB.gap, x0 = (1080 - total) / 2; [...r].forEach((ch, i) => addKey(ch, ch, x0 + i * (KB.kw + KB.gap), KB.y0 + ri * 124, KB.kw)); });
addKey("shift", "⇧", 22, KB.y0 + 248, 130, "fn"); addKey("del", "⌫", 928, KB.y0 + 248, 130, "fn");
addKey("123", "123", 22, KB.y0 + 372, 190, "fn"); addKey(" ", "space", 224, KB.y0 + 372, 632, ""); addKey("ret", "return", 868, KB.y0 + 372, 190, "fn");
keyEls[" "].style.fontSize = "36px"; keyEls[" "].style.color = "#C9CAD3";
const keyBubble = box(sC, 0, 0, 142, 164, "opacity:0;z-index:70;border-radius:30px 30px 18px 18px;background:#fff;color:#000;display:flex;align-items:flex-start;justify-content:center;padding-top:16px;font-size:88px;font-weight:500;box-shadow:0 24px 50px rgba(0,0,0,.6)");
const KEYMAP = (ch) => (ch === "@" ? "p" : ch === "," ? "m" : ch === "." ? "m" : ch === "\n" ? "ret" : ch);
const kpos = (ch) => { const k = KEYMAP(ch); const p = KP[k] || KP["e"]; return ch === "." ? { x: p.x + 96, y: p.y } : ch === "," ? { x: p.x + 4, y: p.y } : p; };
// all key events (for the hands, the key pops and the sound)
const KEVS = [...TYPE1, { ch: "\n", t: TYPE2[0].t - 0.45 }, ...TYPE2, ...TYPE3].map((e) => ({ ...e, hand: kpos(e.ch).x < 560 && e.ch !== " " ? 0 : 1 }));
KEVS.push({ ch: "del", t: T.del, hand: 1, kb: "del" });
KEVS.sort((a, b) => a.t - b.t);
const FING = [0, 1].map(() => box(cam, 0, 0, 118, 118, "z-index:91;width:118px;height:118px", "", "finger"));

// ===================== DM THREAD + SOURCE SHEET =====================
const sD = box(cam, 0, 0, 1080, 1920, "z-index:24;display:none");
box(sD, 0, 0, 1080, 1920, "background:#07070A");
box(sD, 0, 0, 1080, 1920, `background:${GL("fire2")} center/cover;filter:saturate(1.5);opacity:.4`);
box(sD, 54, 112, null, null, "", I.back);
box(sD, 150, 108, 72, 72, "background:linear-gradient(140deg,#35D07F,#2A9D8F);font-size:32px", "D", "abs avatar");
box(sD, 240, 114, null, null, "font-size:36px;font-weight:800;line-height:1.1;white-space:nowrap", `Dana<div style="font-size:24px;font-weight:500;color:#9A9BA6">Sample friend · active now</div>`);
box(sD, 762, 108, null, null, "", "SAMPLE", "abs chip sample");
const threadWrap = box(sD, 0, 0, 1080, 1920, "z-index:3;-webkit-mask-image:linear-gradient(180deg,transparent 185px,#000 265px);mask-image:linear-gradient(180deg,transparent 185px,#000 265px)");
const thread = box(threadWrap, 0, 0, 1080, 1920, "");
const mDana = box(thread, 110, 260, 420, 84, "border-radius:42px;background:#26272E;display:flex;align-items:center;justify-content:center;font-size:36px;font-weight:600;transform-origin:0 50%", "send it over!");
const mCard = box(thread, 500, 380, 470, 420, `border-radius:44px;background:#15161B;overflow:hidden;box-shadow:0 40px 80px -20px rgba(0,0,0,.9),0 0 60px -10px ${C.B}55;border:1.5px solid ${C.B}66;transform-origin:100% 50%`, `<div style="position:absolute;left:0;top:0;width:470px;height:290px;background:${IMG("fire1")} 50% 14%/cover"></div><div style="position:absolute;left:28px;top:306px;width:420px;font-size:28px;line-height:1.3;font-weight:650">okay, you have to see this fireplace.</div>`);
const mMine = box(thread, 620, 826, 350, 92, `border-radius:46px;background:linear-gradient(135deg,${C.B},#FF5A3D);display:flex;align-items:center;justify-content:center;font-size:40px;font-weight:700;color:#0A0A0D;box-shadow:0 18px 40px ${C.B}55;transform-origin:100% 50%`, "this is so you");
const mSent = box(thread, 820, 936, 150, null, "text-align:right;font-size:24px;font-weight:600;color:#9A9BA6", "Sent ✓");
const sheet = box(sD, 0, 452, 1080, 1468, "border-radius:64px 64px 0 0;background:linear-gradient(180deg,#F8F8FB,#E8E8EE);box-shadow:0 -40px 100px rgba(0,0,0,.7),0 -2px 0 rgba(255,255,255,.7) inset;z-index:50;color:#0A0A0D");
box(sheet, 450, 20, 180, 10, "border-radius:5px;background:#C3C4CC");
box(sheet, 110, 62, null, null, "font-size:28px;font-weight:800;letter-spacing:.14em;color:#6A6B76;white-space:nowrap", "WHY IT MATTERS");
const nameBig = box(sheet, 110, 100, null, null, "font-size:128px;line-height:1;font-weight:900;letter-spacing:-.045em;white-space:nowrap;transform-origin:0 0;color:#0A0A0D", "Adam Mosseri");
const nameSub = box(sheet, 110, 238, null, null, "font-size:40px;font-weight:700;color:#4A4B56;white-space:nowrap", "Head of Instagram");
const sendsBig = box(sheet, 110, 100, null, null, "font-size:176px;line-height:1;font-weight:900;letter-spacing:-.05em;color:#0A0A0D;white-space:nowrap;transform-origin:0 70%;opacity:0", "SENDS");
const subWords = "one of the biggest signals in Instagram's ranking".split(" ");
const subEl = box(sheet, 110, 296, 860, null, "font-size:46px;line-height:1.2;font-weight:700;color:#23242B", subWords.map((w) => `<span class="sw" style="display:inline-block;margin-right:.26em;opacity:0">${w}</span>`).join(""));
const sws = [...subEl.querySelectorAll(".sw")];
const qBar = box(sheet, 110, 452, 8, 208, `border-radius:4px;background:${C.B};transform-origin:0 0`);
const quoteWords = "“…something that people would want to send to a friend.”".split(" ");
const quoteEl = box(sheet, 150, 444, 820, null, "font-size:42px;line-height:1.28;font-weight:600;color:#0A0A0D", quoteWords.map((w) => `<span class="qw" style="display:inline-block;margin-right:.26em;opacity:0">${w}</span>`).join(""));
const qws = [...quoteEl.querySelectorAll(".qw")];
const qBy = box(sheet, 150, 612, 820, null, "font-size:29px;font-weight:700;color:#4A4B56;white-space:nowrap", "Adam Mosseri, head of Instagram · 2 Jul 2024");
const srcRow = box(sheet, 110, 722, 860, 96, "border-radius:28px;background:#fff;border:2px solid #D7D8E0;display:flex;align-items:center;gap:18px;padding:0 26px;box-shadow:0 10px 30px rgba(0,0,0,.08)", `<div style="flex:none;width:48px;height:48px;border-radius:24px;background:#EDEEF4;display:flex;align-items:center;justify-content:center">${icon_(28, "send").replace('stroke="#fff"', 'stroke="#4A4B56"')}</div><div style="font-size:26px;font-weight:700;color:#4A4B56;white-space:nowrap">SOURCE: his own post · instagram.com/reel/C86WDnEuBjB</div>`);
const rowA = box(sheet, 110, 858, 860, 130, "border-radius:36px;background:#fff;border:2px solid #E1E2EA;display:flex;align-items:center;gap:22px;padding:0 24px;box-shadow:0 10px 30px rgba(0,0,0,.06)", `<div style="flex:none;width:84px;height:84px;border-radius:22px;background:${IMG("dining")} 50% 58%/cover"></div><div style="font-size:30px;font-weight:700;color:#23242B;line-height:1.25;white-space:nowrap">JUST LISTED | 4 BED | 3 BATH<div style="font-size:24px;font-weight:600;color:#6A6B76">Post A · SAMPLE</div></div>`);
const rowB = box(sheet, 110, 1010, 860, 130, `border-radius:36px;background:#fff;border:2px solid ${C.B};display:flex;align-items:center;gap:22px;padding:0 24px;box-shadow:0 10px 30px rgba(255,138,61,.18)`, `<div style="flex:none;width:84px;height:84px;border-radius:22px;background:${IMG("fire1")} 50% 22%/260%"></div><div style="font-size:30px;font-weight:700;color:#23242B;line-height:1.25;white-space:nowrap">okay, you have to see this fireplace.<div style="font-size:24px;font-weight:600;color:#6A6B76">Post B · SAMPLE</div></div>`);
const readBtn = box(sheet, 110, 1190, 860, 120, "border-radius:60px;background:#0A0A0D;color:#fff;display:flex;align-items:center;justify-content:center;font-size:40px;font-weight:800", "Read the original post");

// ===================== BRAND NOTIFICATION + END =====================
const sN = box(cam, 0, 0, 1080, 1920, "z-index:25;display:none");
box(sN, 0, 0, 1080, 1920, "background:#07070A");
box(sN, 0, 0, 1080, 1920, `background:${GL("fire1")} center/cover;filter:saturate(1.5);opacity:.45`);
const endCard = box(sN, 28, 300, 1024, 1000, "", "", "card"); endCard.setAttribute("data-layout-ignore", "");
box(endCard, 82, 10, 860, 100, "display:flex;align-items:center;gap:24px", `<div class="avatar" style="width:76px;height:76px;background:conic-gradient(from 200deg,#6B7BFF,#C77DFF,#FF8A3D,#6B7BFF);font-size:30px"><div class="avatar" style="width:66px;height:66px;background:#15161B;font-size:26px">HH</div></div><div style="flex:1;line-height:1.15"><div style="font-weight:700;font-size:34px">harbour.homes</div><div style="font-size:26px;color:#9A9BA6">Sample listing · country house</div></div><div style="margin-right:-8px">${I.moreD}</div>`);
const endPhotoW = box(endCard, 0, 118, 1024, 580, "overflow:hidden");
const endPhoto = box(endPhotoW, 0, 0, 1024, 580, `background:${IMG("fire1")} 50% 14%/cover;transform-origin:50% 40%`);
box(endCard, 76, 710, 880, 84, "display:flex;align-items:center;gap:36px", `${I.heart}${I.comment}${I.sendB}<div style="flex:1"></div>${I.bookmark}`);
box(endCard, 82, 796, 860, null, "font-size:40px;line-height:1.34;font-weight:650", `<b style="font-weight:800">harbour.homes</b> okay, you have to see this fireplace.<br><span style="font-weight:500;color:#E3E4EA;font-size:36px"><span class="tok" style="font-size:34px">@dana</span> always wanted a real one.</span>`);
const endC = box(sN, 28, 1336, 1024, 700, "", "", "card");
box(endC, 82, 10, 860, 100, "display:flex;align-items:center;gap:24px", `<div class="avatar" style="width:76px;height:76px;background:conic-gradient(from 200deg,#6B7BFF,#C77DFF,#FF8A3D,#6B7BFF);font-size:30px"><div class="avatar" style="width:66px;height:66px;background:#15161B;font-size:26px">HH</div></div><div style="flex:1;line-height:1.15"><div style="font-weight:700;font-size:34px">harbour.homes</div><div style="font-size:26px;color:#9A9BA6">Sample listing · country house</div></div>`);
box(endC, 0, 118, 1024, 560, `background:${IMG("velvet")} 50% 40%/cover`);
const endShade = box(sN, 0, 0, 1080, 1920, "background:#07070A;opacity:0;z-index:5");
box(sN, 0, 1500, 1080, 420, "background:linear-gradient(0deg,rgba(7,7,10,.98) 0,rgba(7,7,10,.8) 45%,rgba(7,7,10,0) 100%);z-index:6");
const endTab = box(sN, 0, 1782, 1080, 138, "z-index:7", `<div style="display:flex;justify-content:space-around;margin:26px 36px 0"><div>${I.home}</div><div style="opacity:.62">${I.search}</div><div style="opacity:.62">${I.plus}</div><div style="opacity:.62">${I.reel}</div><div style="opacity:.62">${I.user}</div></div><div class="home-bar" style="bottom:20px"></div>`, "abs glass");
const endNav = box(sN, 0, 0, 1080, 300, "z-index:7", `<div style="position:absolute;left:54px;top:112px">${I.back}</div><div style="position:absolute;left:0;top:116px;width:1080px;text-align:center;font-size:42px;font-weight:800">Feed</div>`);
box(endNav, 762, 108, null, null, "", "SAMPLE", "abs chip sample");
const endLbl = box(endNav, 54, 208, null, null, `background:${C.B};color:#0A0A0D;height:64px;font-size:32px;font-weight:900;border-radius:32px;box-shadow:0 10px 30px ${C.B}66`, "POST B", "abs chip");
const endRing = box(sN, 28 + 24, 418 + 40, 976, 500, `border-radius:36px;border:5px solid ${C.B};box-shadow:0 0 60px ${C.B}99;opacity:0;z-index:8`);
// notification stack
const nG = box(sN, 0, 0, 1080, 1920, "z-index:30");
const nS2 = box(nG, 96, 238, 888, 440, "border-radius:64px;opacity:.55", "", "abs glass");
const nS1 = box(nG, 68, 268, 944, 440, "border-radius:64px;opacity:.8", "", "abs glass");
const nMain = box(nG, 40, 300, 1000, 440, `border-radius:64px;box-shadow:0 50px 120px -10px rgba(0,0,0,.85),0 0 110px -20px ${C.brand}88`, "", "abs glass");
box(nMain, 40, 34, 150, 92, "border-radius:26px;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 10px 30px rgba(0,0,0,.4)", `<img src="assets/img/brand-badge.png" style="height:68px">`);
box(nMain, 216, 44, null, null, "font-size:30px;font-weight:800;letter-spacing:.08em;color:#C4C5CE;white-space:nowrap", "YOUR BRAND");
box(nMain, 216, 86, null, null, "font-size:26px;font-weight:600;color:#9A9BA6", "now");
const nWords = "Reels, AI video and carousels from your listing photos.".split(" ");
const nHead = box(nMain, 110, 170, 820, null, "font-size:52px;line-height:1.16;font-weight:800;letter-spacing:-.015em", nWords.map((w) => `<span class="nw2" style="display:inline-block;margin-right:.26em;opacity:0">${w}</span>`).join(""));
const nws = [...nHead.querySelectorAll(".nw2")];
const nFilm = box(nMain, 110, 346, 820, null, `font-size:46px;font-weight:800;color:${C.green};white-space:nowrap;transform-origin:0 70%;opacity:0`, "You film nothing.");
const nUrl = box(nG, 110, 790, 860, 110, `border-radius:55px;background:linear-gradient(180deg,#1A8CFF,${C.brand});box-shadow:0 20px 50px ${C.brand}77;display:flex;align-items:center;justify-content:center;font-size:38px;font-weight:800;opacity:0`, "yourbrand.example");
// plane + lockup
const planeG = box(sN, 0, 0, 120, 120, "z-index:40;opacity:0;transform-origin:50% 50%", `<svg width="120" height="120" viewBox="0 0 24 24" fill="${C.B}" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"><path d="M21.5 3 2.5 10.6l7.2 3 3 7.2z"/><path d="M9.7 13.6 21.5 3" fill="none"/></svg>`);
const trail = []; for (let i = 0; i < 9; i++) trail.push(box(sN, 0, 0, 30, 30, `z-index:39;border-radius:50%;background:${C.B};opacity:0`));
const lockG = box(sN, 0, 0, 1080, 1920, "z-index:45;opacity:0");
box(lockG, 110, 470, null, null, `font-size:32px;font-weight:800;letter-spacing:.18em;color:${C.B};white-space:nowrap`, "SAME HOUSE · ONE DETAIL");
const lockText = ["A post", "worth", "sending."].map((l, i) => box(lockG, 110, 530 + i * 150, null, null, "font-size:140px;line-height:1;font-weight:900;letter-spacing:-.045em;white-space:nowrap;transform-origin:0 80%;opacity:0", l));

// ===================== STATUS BAR + TOP OVERLAYS =====================
const statusBar = box(cam, 0, 0, 1080, 96, "z-index:60;pointer-events:none", `<div class="abs" style="left:78px;top:30px;font-weight:700;font-size:40px;letter-spacing:-.01em">12:04</div><div class="abs" style="right:70px;top:32px;display:flex;gap:18px;align-items:center"><svg width="46" height="30" viewBox="0 0 46 30" fill="#fff"><rect x="0" y="20" width="7" height="10" rx="2"/><rect x="12" y="14" width="7" height="16" rx="2"/><rect x="24" y="7" width="7" height="23" rx="2"/><rect x="36" y="0" width="7" height="30" rx="2"/></svg><svg width="44" height="32" viewBox="0 0 44 32" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"><path d="M3 11a27 27 0 0 1 38 0"/><path d="M9 18a18 18 0 0 1 26 0"/><circle cx="22" cy="26" r="2.4" fill="#fff"/></svg><svg width="72" height="34" viewBox="0 0 72 34"><rect x="1.5" y="2" width="62" height="30" rx="9" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3"/><rect x="5" y="5.5" width="46" height="23" rx="6" fill="#fff"/><rect x="66" y="12" width="5" height="10" rx="2.5" fill="#fff" fill-opacity=".55"/></svg></div>`);
const fadeTop = box(cam, 0, 0, 1080, 300, "z-index:21;pointer-events:none", "", "fadeTop");
const homeBar = box(cam, 390, 1878, 300, 10, "z-index:59;border-radius:5px;background:rgba(255,255,255,.85)");

// ===================== FINGER (gestures) =====================
// keys: [t, x, y, down(0|1), ease('i' in-out | 'l' linear)]
const G = [
  { vis: [2.25, 3.6], k: [[2.25, 760, 1900, 0], [2.92, 700, 940, 0], [3.0, 700, 940, 1], [3.14, 700, 940, 0], [3.6, 790, 1120, 0]], taps: [3.0] },
  { vis: [5.1, 5.95], k: [[5.1, 560, 1620, 0], [FLICK.tp, 540, 1500, 1], [FLICK.tr, 540, 700, 1, "l"], [5.78, 560, 560, 0, "l"], [5.95, 570, 520, 0]], taps: [FLICK.tp] },
  { vis: [10.85, 14.62], k: [[10.85, 560, 1880, 0], [11.5, 520, 1560, 0], [11.9, 330, 1500, 0], [12.55, 300, 1490, 0], [13.1, 560, 1520, 0], [13.45, 780, 1490, 0], [14.0, 790, 1500, 0], [14.22, 785, 1498, 0], [T.cdEnd, 785, 1498, 1], [T.cdEnd + 0.16, 785, 1498, 0], [14.62, 800, 1580, 0]], taps: [T.cdEnd] },
  { vis: [16.9, 17.75], k: [[16.9, 700, 1860, 0], [17.2, 210, 1640, 0], [T.pill1Tap, 210, 1640, 1], [T.pill1Tap + 0.12, 210, 1640, 0], [17.75, 260, 1760, 0]], taps: [T.pill1Tap] },
  { vis: [18.85, 21.55], k: [[18.85, 700, 1620, 0], [19.15, 540, 1130, 0], [T.press, 540, 1130, 1], [T.lift, 540, 1126, 1], [T.dragA, 528, 1100, 1], [T.dragB, 164, 1100, 1], [T.drop, 164, 1104, 1], [T.drop + 0.1, 164, 1104, 0], [21.55, 240, 1310, 0]], taps: [T.press] },
  { vis: [22.5, 23.2], k: [[22.5, 890, 1900, 0], [22.84, 700, 1500, 0], [23.2, 640, 1450, 0]], taps: [] },
  { vis: [23.7, 26.1], k: [[23.7, 640, 1400, 0], [23.98, 330, 700, 0], [T.selA, 330, 700, 1], [24.45, 330, 700, 1], [T.selB, 880, 830, 1, "i"], [T.selB + 0.08, 880, 830, 0], [25.62, 994, 1620, 0], [T.del, 994, 1620, 1], [T.del + 0.1, 994, 1620, 0], [26.15, 900, 1700, 0]], taps: [T.selA, T.del] },
  { vis: [29.62, 30.12], k: [[29.62, 560, 1560, 0], [29.74, 560, 1208, 0], [T.tagTap, 560, 1208, 1], [T.tagTap + 0.1, 560, 1208, 0], [30.12, 600, 1300, 0]], taps: [T.tagTap] },
  { vis: [31.45, 32.0], k: [[31.45, 700, 1000, 0], [31.66, 915, 150, 0], [T.shareTap, 915, 150, 1], [T.shareTap + 0.1, 915, 150, 0], [32.0, 900, 300, 0]], taps: [T.shareTap] },
  { vis: [47.55, 48.2], k: [[47.55, 640, 1500, 0], [47.84, 341, 1052, 0], [T.tapPlane, 341, 1052, 1], [T.tapPlane + 0.1, 341, 1052, 0], [48.2, 420, 1200, 0]], taps: [T.tapPlane] },
];
function fingerAt(t) {
  for (const g of G) {
    if (t < g.vis[0] || t > g.vis[1]) continue;
    const k = g.k; let i = 0; while (i < k.length - 2 && t >= k[i + 1][0]) i++;
    const a = k[i], b = k[i + 1], p = clamp((t - a[0]) / (b[0] - a[0] || 1)), e = b[4] === "l" ? p : inOut(p);
    const arc = a[3] === 0 && b[3] === 0 ? Math.sin(Math.PI * p) * -34 : 0;
    return { x: lerp(a[1], b[1], e) + arc, y: lerp(a[2], b[2], e), d: lerp(a[3], b[3], clamp(p * 3)), op: Math.min(P(t, g.vis[0], 0.16), 1 - P(t, g.vis[1] - 0.16, 0.16)) };
  }
  return null;
}
const fingerEl = box(cam, 0, 0, 118, 118, "z-index:90", "", "finger");
const streak = box(cam, 0, 0, 44, 320, "z-index:89;border-radius:22px;background:linear-gradient(180deg,rgba(255,255,255,0),rgba(255,255,255,.34));filter:blur(9px);opacity:0;transform-origin:50% 0");
const ripples = []; G.forEach((g) => g.taps.forEach((tt) => { const f = fingerAt(tt + 0.0) || { x: 0, y: 0 }; ripples.push({ t: tt, x: f.x, y: f.y, el: box(cam, 0, 0, 150, 150, "z-index:88;margin:-75px 0 0 -75px", "", "ripple") }); }));

// ===================== typing hands =====================
function handAt(h, t) {
  const ev = KEVS.filter((e) => e.hand === h);
  let i = -1; for (let j = 0; j < ev.length; j++) if (ev[j].t <= t + 0.015) i = j; else break;
  const prev = ev[i], next = ev[i + 1];
  const pos = (e) => (e.kb ? KP[e.kb] : kpos(e.ch));
  const pp = prev ? pos(prev) : null, np = next ? pos(next) : null;
  const tp = prev ? prev.t : -9, tn = next ? next.t : 99;
  const near = t - tp < 0.5 || tn - t < 0.5;
  if (!near || (!pp && !np)) return null;
  let x, y;
  if (pp && np && tn - tp < 1.2) { const p = inOut(clamp((t - tp - 0.03) / (tn - tp - 0.06))); x = lerp(pp.x, np.x, p); y = lerp(pp.y, np.y, p) - Math.sin(Math.PI * p) * 26; }
  else if (pp && t - tp < 0.5) { x = pp.x; y = pp.y + 8 * P(t, tp + 0.05, 0.4); } else { x = np.x; y = np.y + 90 * (1 - P(t, tn - 0.5, 0.4)); }
  const d = prev && t - prev.t < 0.07 && t >= prev.t - 0.015 ? 1 : 0;
  const op = Math.min(1, (0.5 - Math.min(t - tp, tn - t)) * 8);
  return { x, y, d, op: Math.min(1, near ? 1 : 0, op) };
}

// ===================== DRAG SOLVER (slots re-flow while the thumbnail is carried) =====================
const SLOT_C = (i) => XS[i] + 85;
function dragIdx(t) { const f = fingerAt(t); if (!f) return 2; return clamp(Math.round((f.x - 164) / 188), 0, 4); }
const changes = []; { let last = 2; for (let t = T.lift; t < T.drop + 0.05; t += 1 / 240) { const i = t >= T.drop ? 0 : dragIdx(t); if (i !== last) { changes.push({ t, from: last, to: i }); last = i; } } }
function slotOfOther(k, idx) { return k < idx ? k : k + 1; } // k = rank among the other four
const OTHERS = [0, 1, 3, 4];

// ===================== MAIN =====================
let tPrevFinger = null;
function renderAt(t) {
  // ---- camera: continuous slow push + punch on the bangs
  const breathe = 1 + 0.011 * (1 - Math.cos((2 * Math.PI * t) / 9));
  const punch = 0.03 * Math.exp(-6 * Math.max(0, t - T.bang1)) * (t >= T.bang1 && t < T.bang1 + 1 ? 1 : 0) + 0.025 * Math.exp(-6 * Math.max(0, t - T.slam)) * (t >= T.slam && t < T.slam + 1 ? 1 : 0);
  const shake = jolt(t, T.bang1, 16) + jolt(t, T.slam, 11);
  cam.style.transform = `translate(${(shake * 0.35).toFixed(2)}px,${shake.toFixed(2)}px) scale(${(breathe + punch).toFixed(4)})`;

  // ---- ground
  for (const k of Object.keys(glows)) op(glows[k], glowOp(k, t));
  op(warmTop, t < 3.4 ? 1 - P(t, 2.8, 0.6) : win(t, 14.2, 17.6, 0.3) * 0.0);
  op(periTop, win(t, 2.8, 5.9, 0.4));
  const cdA = win(t, T.morphBack, T.bang1 + 0.25, 0.5);
  op(cdBloom, cdA); op(cdWarm, cdA); op(revBloom, win(t, T.bang1, 17.6, 0.4)); op(capBloom, 0);

  // ---- quiz chrome
  const qIn = 1 - P(t, T.tapA - 0.02, 0.16);
  op(qNav, qIn); vis(qNav, qIn > 0.003); op(titleG, qIn); vis(titleG, qIn > 0.003);
  tx(titleG, 0, -140 * (1 - qIn)); tx(tray, 0, 260 * (1 - qIn)); op(tray, qIn); vis(tray, qIn > 0.003);
  const glowQ = 0.5 + 0.5 * Math.sin((t * 2 * Math.PI) / 1.6 - 1.2); qBang.style.textShadow = `0 0 ${30 + 30 * glowQ * (t < 3 ? 1 : 0)}px ${C.B}${t < 3 ? "aa" : "00"}`;
  // post chrome
  const pOn = win(t, T.tapA + 0.2, T.morphBack + 0.05, 0.3);
  op(pNav, pOn); vis(pNav, pOn > 0.003); op(tabbar, pOn); vis(tabbar, pOn > 0.003); op(fadeBotP, pOn); vis(fadeBotP, pOn > 0.003);
  op(lblA, 1 - P(t, 5.45, 0.18)); op(lblB, P(t, 5.55, 0.18));
  const s = scrollPos(t);
  const tp = win(t, 3.9, 5.5, 0.3); op(typingPill, tp); vis(typingPill, tp > 0.003);
  for (let i = 0; i < 3; i++) $("td" + (i + 1)).style.opacity = String(0.35 + 0.65 * Math.max(0, Math.sin(t * 7 - i * 0.9)));
  // cards
  { cardC.style.top = (2372 - s) + "px"; const cOn = t > T.tapA + 0.3 && t < T.morphBack + 0.1; op(cardC, cOn ? clamp(P(t, T.tapA + 0.3, 0.3)) * (1 - P(t, T.morphBack - 0.05, 0.2)) : 0); vis(cardC, cOn); }
  const stA = updateCard("A", t, s), stB = updateCard("B", t, s);
  // highlighter sweep under the spec text, and the caption of B
  const hp = P(t, WW("p02", "spec").s - 0.12, 0.55); hlA.className = hp > 0 ? "hl" : ""; hlA.style.backgroundSize = `${(hp * 100).toFixed(1)}% 100%`; hlA.style.backgroundRepeat = "no-repeat";
  cws.forEach((w, i) => { const a = P(t, 6.35 + i * 0.1, 0.35); w.style.opacity = a.toFixed(3); w.style.transform = `translateY(${(1 - outCubic(a)) * 18}px)`; });
  vis(CARD.B.el, t < T.bang1 + 0.9 + 3.0 && t < T.edIn + 0.6);

  // ---- countdown
  op(cdG, win(t, T.morphBack + 0.1, T.bang1 + 0.03, 0.1)); vis(cdG, t > T.morphBack && t < T.bang1 + 0.1);
  const drawP = P(t, 8.95, 1.5), frac = t < T.cdStart ? sp(t, 8.95, 1.5) * 1.0 : 1 - P(t, T.cdStart, T.cdEnd - T.cdStart);
  arc.setAttribute("stroke-dasharray", `${Math.max(0, Math.min(1, frac)) * CIRC} ${CIRC}`);
  cdBarFill.style.width = (860 * (t < T.cdStart ? drawP : Math.max(0, frac))).toFixed(1) + "px";
  const secs = t < T.cdStart ? 0 : Math.min(3, Math.floor(t - T.cdStart)); const rollP = (t0) => P(t, t0, 0.32);
  const rotP = (rollP(T.cdStart) > 0 ? 0 : 0) + (t >= T.roll1 ? 2 + back(rollP(T.roll1)) : t >= T.roll2 ? 1 + back(rollP(T.roll2)) : 0);
  function back(p) { return p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.1 * Math.pow(p - 1, 3) + 1.1 * Math.pow(p - 1, 2); }
  tickG.style.transform = `rotate(${(-6 * rotP).toFixed(2)}deg)`;
  const idx = t >= T.roll1 ? 2 + back(rollP(T.roll1)) - 1 + 0 : t >= T.roll2 ? back(rollP(T.roll2)) : 0;
  const idxF = (t >= T.roll1 ? 1 + back(rollP(T.roll1)) : t >= T.roll2 ? back(rollP(T.roll2)) : 0);
  const vel = t >= T.roll1 ? Math.sin(Math.PI * rollP(T.roll1)) : t >= T.roll2 ? Math.sin(Math.PI * rollP(T.roll2)) : 0;
  strip.style.transform = `translateY(${(-idxF * 450).toFixed(1)}px)`;
  mblurF.setAttribute("stdDeviation", `0 ${(vel * 34).toFixed(1)}`);
  const digPop = t < WW("p04", "three").s ? 0 : sp(t, WW("p04", "three").s, 0.5); digWin.style.transform = `scale(${(0.35 + 0.65 * digPop).toFixed(3)})`; op(digWin, clamp(digPop * 1.6));
  tapLbl.style.opacity = String(clamp(P(t, 10.4, 0.3)));
  dotEls.forEach((d, i) => { const on = t < T.cdStart || t < T.cdStart + (3 - i) * 1.0 - 0.0 - 0; d.style.background = on ? C.B : "rgba(255,255,255,.3)"; d.style.width = (on ? 74 : 26) + "px"; });
  // ---- reveal
  const rvOn = win(t, T.bang1 - 0.02, T.pill1Tap + 0.25, 0.01); op(rvG, t >= T.bang1 && t < T.pill1Tap + 0.4 ? 1 : 0); vis(rvG, t >= T.bang1 && t < T.edIn + 0.6);
  const ti = sp(t, T.bang1 + 0.1, 0.5); rvTitle.style.transform = `scale(${(1.5 - 0.5 * ti).toFixed(3)})`; op(rvTitle, clamp(P(t, T.bang1 + 0.1, 0.12)));
  op(rvEyebrow, P(t, T.bang1 + 0.05, 0.15));
  pills.forEach((p, i) => { const a = sp(t, T.pill[i], 0.5); op(p, clamp(a * 2)); tx(p, 0, 80 * (1 - a), 0.7 + 0.3 * a); });
  op(shock, t >= T.bang1 && t < T.bang1 + 0.7 ? 1 - P(t, T.bang1, 0.7) : 0); { const q = outCubic(P(t, T.bang1, 0.7)); const r = RECT.B.r; shockRing.style.cssText += `;left:${r[0] - 60 * q}px;top:${r[1] - 60 * q}px;width:${r[2] + 120 * q}px;height:${r[3] + 120 * q}px`; }
  // reveal fades out into the editor
  const edP = sp(t, T.edIn, 0.62);
  const outQ = P(t, T.edIn, 0.45);
  qp.style.opacity = String((1 - outQ).toFixed(3)); qp.style.transform = `translateY(${-90 * outQ}px) scale(${1 - 0.06 * outQ})`; vis(qp, t < T.edIn + 0.5);

  // ---- editor
  const edOn = t >= T.edIn - 0.02 && t < T.capIn + 0.7; vis(sE, edOn);
  if (edOn) {
    const out = P(t, T.capIn, 0.55);
    sE.style.transform = `translate(${-300 * outCubic(out)}px,${1920 * (1 - edP)}px)`; sE.style.opacity = String((1 - out).toFixed(3));
    const f = fingerAt(t), lifted = t >= T.lift && t < T.drop + 0.28;
    const li = lifted ? clamp(P(t, T.lift, 0.18)) * (1 - P(t, T.drop + 0.1, 0.18)) : 0;
    // thumbs
    const idxNow = t < T.lift ? 2 : t >= T.drop ? 0 : dragIdx(t);
    const lastCh = changes.filter((c) => c.t <= t).pop();
    THUMBS.forEach((th, i) => {
      const el = thEls[i];
      if (th.n === "fire1") {
        const rest = XS[t >= T.drop ? 0 : 2];
        if (li > 0.01 && f) {
          el.style.opacity = "0"; liftBox.style.opacity = String(li > 0.02 ? 1 : 0);
          const cx = f.x, cy = f.y - 6; const lag = fingerAt(t - 0.05) || f;
          liftBox.style.left = (lag.x - 98 + 0).toFixed(1) + "px"; liftBox.style.top = (lag.y - 131 - 6 * li).toFixed(1) + "px";
          liftBox.style.transform = `rotate(${-4 * li}deg) scale(${(1 + 0.15 * li).toFixed(3)})`;
        } else {
          liftBox.style.opacity = "0"; el.style.opacity = "1";
          const land = t >= T.drop + 0.1 ? sp(t, T.drop + 0.1, 0.4) : 0;
          el.style.left = XS[0] + "px"; el.style.transform = `scale(${t >= T.drop + 0.1 ? 1 + 0.07 * Math.sin(Math.PI * P(t, T.drop + 0.1, 0.3)) : 1})`;
          if (t < T.lift) el.style.left = XS[2] + "px";
        }
        el.style.top = "1004px";
        el.style.boxShadow = "none";
      } else {
        const k = OTHERS.indexOf(th.s); const slot = slotOfOther(k, idxNow);
        let x = XS[slot];
        if (lastCh) { const prevSlot = slotOfOther(k, lastCh.from), newSlot = slotOfOther(k, lastCh.to); if (prevSlot !== newSlot) x = lerp(XS[prevSlot], XS[newSlot], clamp(sf(t, lastCh.t, 0.5))); }
        el.style.left = x.toFixed(1) + "px"; el.style.opacity = "1";
      }
    });
    op(slotBox, li > 0 ? 1 : 0); slotBox.style.left = (XS[idxNow] - 8) + "px";
    numEls.forEach((n, i) => { n.style.color = i === (li > 0 ? idxNow : t >= T.drop ? 0 : 0) ? C.B : "#63646E"; });
    // cover swap
    const sw = sf(t, T.coverSwap, 0.55);
    op(covOld, 1 - clamp(sw)); op(covNew, clamp(sw)); covNew.style.transform = `scale(${(1.1 - 0.1 * sw).toFixed(3)})`; covOld.style.transform = `scale(${(1 + 0.04 * clamp(sw)).toFixed(3)})`;
    op(pvOld, 1 - clamp(P(t, T.coverSwap + 0.15, 0.4))); op(pvNew, P(t, T.coverSwap + 0.15, 0.4));
    coverChip.style.transform = `scale(${(1 + 0.22 * Math.sin(Math.PI * P(t, T.coverSwap + 0.2, 0.35))).toFixed(3)})`;
  }

  // ---- caption editor (steps 2 and 3)
  const capOn = t >= T.capIn - 0.02 && t < T.dmIn + 0.7; vis(sC, capOn);
  if (capOn) {
    const inP = sp(t, T.capIn, 0.6), outP = P(t, T.dmIn, 0.55);
    sC.style.transform = `translate(${(1080 * (1 - inP) - 320 * outCubic(outP)).toFixed(1)}px,0)`; sC.style.opacity = String((1 - outP).toFixed(3));
    stepChip.textContent = t >= T.step3 - 0.05 ? "STEP 3" : "STEP 2";
    // text
    let html;
    const typed = (arr, tt) => arr.filter((e) => e.t <= tt).map((e) => e.ch).join("");
    const last = [...TYPE1, ...TYPE2, ...TYPE3].filter((e) => e.t <= t).pop();
    const caret = `<span style="display:inline-block;width:5px;height:58px;margin-left:3px;vertical-align:-9px;border-radius:3px;background:${C.B};opacity:${last && t - last.t < 0.5 ? 1 : (Math.floor(t * 2) % 2 ? 0 : 1)}"></span>`;
    if (t < T.del) {
      const selP = P(t, T.selA, T.selB - T.selA), nsel = Math.round(OLD.length * inOut(selP));
      const caretOld = t < T.selA ? `<span style="display:inline-block;width:5px;height:50px;vertical-align:-8px;background:${C.blue};opacity:${Math.floor(t * 2) % 2 ? 0 : 1}"></span>` : "";
      html = `<div style="font-size:50px;font-weight:500;color:#E3E4EA;line-height:1.28"><span class="sel">${OLD.slice(0, nsel)}</span>${OLD.slice(nsel)}${caretOld}</div>`;
    } else {
      const t1 = typed(TYPE1, t);
      const t2raw = typed(TYPE2, t), tagged = t >= T.tagTap;
      const t3 = typed(TYPE3, t);
      const second = tagged ? `<span class="tok">@dana</span>${t3}` : t2raw;
      const hasSecond = t >= TYPE2[0].t - 0.05;
      html = `${t1}${hasSecond ? "" : caret}${hasSecond ? `<br><span style="font-size:50px;font-weight:600;color:#EEEFF4">${second}${caret}</span>` : ""}`;
    }
    if (capText.dataset.h !== html) { capText.innerHTML = html; capText.dataset.h = html; }
    const delFlash = t >= T.del && t < T.del + 0.14 ? 1 : 0; capText.style.opacity = String(1 - 0.6 * delFlash);
    // tag pill, avatar bubble
    const tg = sp(t, T.tagTap + 0.05, 0.5); op(tagPill, tg); tagPill.style.transform = `scale(${0.6 + 0.4 * tg})`;
    const bub = P(t, T.tagTap + 0.02, 1.1); op(avBubble, bub > 0 && bub < 1 ? Math.min(1, bub * 6) * (1 - P(bub, 0.7, 0.3)) : 0);
    { const bx = lerp(560, 345, outCubic(clamp(bub * 1.5))), by = lerp(1130, 700, outCubic(clamp(bub * 1.5))) - 40 * Math.sin(Math.PI * clamp(bub * 1.5)); avBubble.style.left = (bx - 60) + "px"; avBubble.style.top = (by - 60) + "px"; avBubble.style.transform = `scale(${0.7 + 0.5 * sp(t, T.tagTap + 0.02, 0.5)})`; }
    // suggestion bar
    const want = t >= TYPE2[2].t && t < T.tagTap + 0.08 ? "d" : "n";
    if (want !== sugState) { sugBar.innerHTML = want === "d" ? SUG_D : SUG_N; sugState = want; }
    // pressed key + bubble
    let hit = null; for (const e of KEVS) if (e.t <= t && t < e.t + 0.1) hit = e;
    Object.values(keyEls).forEach((e) => { if (e.dataset.on === "1") { e.dataset.on = "0"; e.style.background = ""; e.style.transform = ""; e.style.boxShadow = ""; } });
    keyBubble.style.opacity = "0";
    if (hit) { const kid = hit.kb || KEYMAP(hit.ch), ke = keyEls[kid]; if (ke) { ke.dataset.on = "1"; ke.style.background = "#E8E8F2"; ke.style.color = "#000"; ke.style.transform = "translateY(4px)"; ke.style.boxShadow = "none"; const p = KP[kid]; if (kid.length === 1 && hit.ch !== " ") { keyBubble.style.opacity = "1"; keyBubble.style.left = (p.x - 71) + "px"; keyBubble.style.top = (p.y - 56 - 140) + "px"; keyBubble.textContent = hit.ch === "@" ? "@" : hit.ch; } } }
    Object.entries(keyEls).forEach(([k, e]) => { if (e.dataset.on !== "1") e.style.color = k === " " ? "#C9CAD3" : ""; });
  }
  // typing hands
  for (let h = 0; h < 2; h++) {
    const f = capOn ? handAt(h, t) : null; const e = FING[h];
    if (!f || f.op <= 0.01) { e.style.opacity = "0"; continue; }
    e.style.opacity = f.op.toFixed(2); e.style.transform = `translate(${(f.x + (sC.style.transform.match(/translate\(([-\d.]+)px/) || [0, 0])[1] * 1).toFixed(1)}px,${f.y.toFixed(1)}px) scale(${(0.8 - 0.14 * f.d).toFixed(3)})`;
  }

  // ---- DM thread + source sheet
  const dmOn = t >= T.dmIn - 0.02 && t < T.sheetOut + 0.8; vis(sD, dmOn);
  if (dmOn) {
    const inP = sp(t, T.dmIn, 0.6);
    const outS = P(t, T.sheetOut, 0.6);
    sD.style.transform = `translate(${(1080 * (1 - inP)).toFixed(1)}px,0)`; sD.style.opacity = "1";
    const sheetP = sp(t, T.sheet, 0.75), sheetOut = outCubic(outS);
    sheet.style.transform = `translateY(${(1468 * (1 - sheetP) + 1500 * sheetOut).toFixed(1)}px)`;
    thread.style.transform = `translateY(${(-520 * sheetP).toFixed(1)}px)`;
    tx(mDana, 0, 0, 0.6 + 0.4 * sp(t, 32.0, 0.45)); op(mDana, clamp(sp(t, 32.0, 0.3) * 1.5));
    tx(mCard, 0, 40 * (1 - sp(t, 32.12, 0.5)), 0.7 + 0.3 * sp(t, 32.12, 0.5)); op(mCard, clamp(P(t, 32.12, 0.15) * 1.2));
    tx(mMine, 0, 0, 0.6 + 0.4 * sp(t, 32.42, 0.45)); op(mMine, clamp(sp(t, 32.42, 0.3) * 1.5)); op(mSent, P(t, 32.7, 0.2));
    // sheet contents
    const nb = sp(t, T.nameBig, 0.55); tx(nameBig, 0, 30 * (1 - nb), 1); op(nameBig, clamp(nb * 1.5));
    op(nameSub, clamp(P(t, 33.6, 0.3)));
    // name shrinks to the byline when SENDS slams
    const mv = P(t, T.slam - 0.2, 0.28), mvE = inOut(mv);
    const sc = lerp(1, 29 / 128, mvE), ox = lerp(0, 40, mvE), oy = lerp(0, 512, mvE); // (110,100)->(150,612)
    nameBig.style.transform = `translate(${ox}px,${oy}px) scale(${sc.toFixed(4)})`; if (mv < 1) nameBig.style.opacity = String(clamp(nb * 1.5)); else nameBig.style.opacity = "0";
    nameSub.style.opacity = String(clamp(P(t, 33.6, 0.3)) * (1 - clamp(mv * 2)));
    const sl = sp(t, T.slam, 0.5); op(sendsBig, t >= T.slam ? 1 : 0); sendsBig.style.transform = `scale(${(2.1 - 1.1 * sl).toFixed(3)})`; sendsBig.style.letterSpacing = `${-0.05 - 0.04 * (1 - sl)}em`;
    sws.forEach((w, i) => { const wt = i < 3 ? T.subT + i * 0.08 : [WW("p12", "are"), WW("p12", "one"), WW("p12", "of"), WW("p12", "the"), WW("p12", "biggest"), WW("p12", "signals"), WW("p12", "they"), WW("p12", "use"), WW("p12", "in"), WW("p12", "ranking")][i + 0] ? 0 : 0; });
    const subT = [WW("p12", "one").s, WW("p12", "of").s, WW("p12", "the").s, WW("p12", "biggest").s, WW("p12", "signals").s, WW("p12", "they").s, WW("p12", "use").s, WW("p12", "in").s]; // one of the biggest signals in Instagram's ranking
    sws.forEach((w, i) => { const wt = (subT[Math.min(i, subT.length - 1)] || T.subT) - 0.05; const a = P(t, wt, 0.25); w.style.opacity = a.toFixed(3); w.style.transform = `translateY(${(1 - outCubic(a)) * 16}px)`; });
    const sr = sp(t, T.srcT, 0.5); tx(srcRow, 0, 40 * (1 - sr)); op(srcRow, clamp(sr * 2));
    const qT = [WW("p13", "make").s, WW("p13", "something").s, WW("p13", "people").s, WW("p13", "would").s, WW("p13", "want").s, WW("p13", "to").s, WW("p13", "send").s, WW("p13", "to", 1).s, WW("p13", "a").s, WW("p13", "friend").s];
    const qb = sp(t, T.quoteT, 0.45); qBar.style.transform = `scaleY(${clamp(qb).toFixed(3)})`; op(qBar, clamp(qb * 2));
    qws.forEach((w, i) => { const k = i - 1; const wt = k < 0 ? T.quoteT + 0.1 : (qT[Math.min(k, qT.length - 1)] - 0.04); const a = P(t, wt, 0.22); w.style.opacity = a.toFixed(3); w.style.transform = `translateY(${(1 - outCubic(a)) * 14}px)`; });
    op(qBy, P(t, WW("p13", "friend").s - 0.1, 0.3));
    const rA = sp(t, T.rowsT, 0.5), rB = sp(t, T.rowsT + 0.14, 0.5), rC = sp(t, T.rowsT + 0.28, 0.5);
    tx(rowA, 0, 60 * (1 - rA)); op(rowA, clamp(rA * 2)); tx(rowB, 0, 60 * (1 - rB)); op(rowB, clamp(rB * 2)); tx(readBtn, 0, 60 * (1 - rC), 0.9 + 0.1 * rC); op(readBtn, clamp(rC * 2));
  }

  // ---- brand notification and end
  const nOn = t >= T.sheetOut - 0.1; vis(sN, nOn);
  if (nOn) {
    const blur = 1 - sf(t, T.notifOut + 0.05, 0.5), bl = clamp(blur);
    const toEnd = P(t, T.notifOut + 0.05, 0.5);
    endCard.style.filter = bl > 0.01 ? `blur(${(14 * bl).toFixed(1)}px) brightness(${(1 - 0.5 * bl).toFixed(2)})` : "none";
    endNav.style.opacity = String((1 - 0.5 * bl).toFixed(2)); endTab.style.opacity = String((1 - 0.5 * bl).toFixed(2));
    // the one-detail punch on the photo + highlight ring
    const pun = sp(t, WW("p15", "detail").s - 0.1, 0.6); endPhoto.style.transform = `scale(${(1 + 0.16 * pun).toFixed(3)})`;
    op(endRing, win(t, WW("p15", "one").s - 0.05, WW("p15", "detail").e + 0.5, 0.2) * 0.9); endRing.style.transform = `scale(${(1.05 - 0.05 * sp(t, WW("p15", "one").s - 0.05, 0.4)).toFixed(3)})`;
    // notification
    const nIn = sp(t, T.notif, 0.6), nOut = inOut(P(t, T.notifOut, 0.42));
    const ny = -520 * (1 - nIn) - 700 * nOut; nG.style.transform = `translateY(${ny.toFixed(1)}px)`; op(nG, t < T.notifOut + 0.45 ? 1 : 0); vis(nG, t >= T.notif - 0.01 && t < T.notifOut + 0.5);
    tx(nS2, 0, 22 * (1 - sp(t, T.notif + 0.12, 0.5))); tx(nS1, 0, 12 * (1 - sp(t, T.notif + 0.06, 0.5)));
    const nhw = [WW("p14", "reels").s, WW("p14", "ai").s, WW("p14", "video").s, WW("p14", "and").s, WW("p14", "carousels").s, WW("p14", "from").s, WW("p14", "your").s - 0.0, WW("p14", "listing").s, WW("p14", "photos").s];
    nws.forEach((w, i) => { const a = P(t, (nhw[Math.min(i, nhw.length - 1)] || T.notif + 0.6) - 0.1, 0.25); w.style.opacity = a.toFixed(3); w.style.transform = `translateY(${(1 - outCubic(a)) * 14}px)`; });
    const nf = sp(t, T.film, 0.5); op(nFilm, clamp(nf * 2)); nFilm.style.transform = `scale(${(0.8 + 0.2 * nf).toFixed(3)})`;
    const nu = sp(t, T.url, 0.5); op(nUrl, clamp(nu * 2)); tx(nUrl, 0, 30 * (1 - nu), 0.9 + 0.1 * nu);
    // plane + lockup
    const tf = t - T.planeFly, fp = P(t, T.planeFly, 0.85);
    if (t >= T.tapPlane + 0.02 && t < T.planeFly + 1.0) {
      const e = fp < 0 ? 0 : outCubic(fp) * 0.6 + fp * 0.4;
      const px = lerp(341, 980, e), py = 1052 - 1450 * e * e - 140 * Math.sin(Math.PI * clamp(fp * 1.2)) * 0 + 140 * Math.sin(Math.PI * fp) * -1 * 0;
      const pp = fp < 0 ? { x: 341, y: 1052 } : { x: lerp(341, 1010, e), y: lerp(1052, -260, e) - 120 * Math.sin(Math.PI * Math.min(1, e * 1.6)) };
      planeG.style.opacity = "1"; planeG.style.transform = `translate(${pp.x - 60}px,${pp.y - 60}px) scale(${(0.7 + 2.0 * e).toFixed(3)}) rotate(${(-18 + 8 * e).toFixed(1)}deg)`;
      trail.forEach((d, i) => { const e2 = Math.max(0, e - 0.035 * (i + 1)); const a = fp < 0.02 ? 0 : (1 - i / 9) * 0.7 * (1 - P(t, T.planeFly + 0.7, 0.3)); const q = { x: lerp(341, 1010, e2), y: lerp(1052, -260, e2) - 120 * Math.sin(Math.PI * Math.min(1, e2 * 1.6)) }; d.style.opacity = a.toFixed(2); d.style.transform = `translate(${q.x - 15}px,${q.y - 15}px) scale(${(0.5 + 0.6 * (1 - i / 9)).toFixed(2)})`; });
    } else { planeG.style.opacity = "0"; trail.forEach((d) => (d.style.opacity = "0")); }
    const lk = P(t, T.lockup - 0.35, 0.3); op(lockG, lk); op(endShade, 0.62 * P(t, T.planeFly + 0.05, 0.5));
    lockText.forEach((l, i) => { const a = sp(t, T.lockup - 0.3 + i * 0.16, 0.55); op(l, clamp(a * 2)); tx(l, 0, 50 * (1 - a), 0.86 + 0.14 * a); });
  }

  // ---- the finger (global gestures)
  const f = fingerAt(t);
  if (f && f.op > 0.01) {
    fingerEl.style.opacity = f.op.toFixed(2); fingerEl.style.transform = `translate(${f.x.toFixed(1)}px,${f.y.toFixed(1)}px) scale(${(1 - 0.18 * f.d).toFixed(3)})`;
    const g = fingerAt(t - 0.016) || f, h2 = fingerAt(t + 0.016) || f, vx = (h2.x - g.x) / 0.032, vy = (h2.y - g.y) / 0.032, sp2 = Math.hypot(vx, vy);
    const len = Math.min(380, sp2 * 0.075), ang = (Math.atan2(vy, vx) * 180) / Math.PI;
    streak.style.opacity = sp2 > 900 ? String(clamp((sp2 - 900) / 1500) * 0.9) : "0"; streak.style.height = len.toFixed(0) + "px";
    streak.style.transform = `translate(${f.x - 22}px,${f.y}px) rotate(${(ang - 90 + 180).toFixed(1)}deg)`;
  } else { fingerEl.style.opacity = "0"; streak.style.opacity = "0"; }
  ripples.forEach((r) => { const a = P(t, r.t, 0.42); r.el.style.opacity = a > 0 && a < 1 ? String((0.8 * (1 - a)).toFixed(2)) : "0"; r.el.style.transform = `translate(${r.x}px,${r.y}px) scale(${(0.4 + 1.5 * outCubic(a)).toFixed(3)})`; });
  { const lightS = t >= T.sheet + 0.2 && t < T.sheetOut + 0.15; homeBar.style.background = lightS ? "#0A0A0D" : "rgba(255,255,255,.85)"; }
  statusBar.style.opacity = "1";
}

window.__renderAt = renderAt;
window.__timelines = window.__timelines || {};
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
const fontsReady = Promise.all([document.fonts.load("900 100px Inter"), document.fonts.load("500 30px Inter"), document.fonts.load("700 30px Inter")]).then(() => document.fonts.ready);
const imgs = ["dining", "fire1", "fire2", "velvet", "sitting", "bed"].map((n) => new Promise((res) => { const im = new Image(); im.onload = im.onerror = res; im.src = `assets/photos/${n}.jpg`; }));
Promise.all([fontsReady, ...imgs]).then(() => {
  const tl = gsap.timeline({ paused: true });
  const clock = { t: 0 };
  tl.to(clock, { t: DUR, duration: DUR, ease: "none", onUpdate: () => renderAt(clock.t) }, 0);
  renderAt(window.__hfThreeTime || 0);
  window.__timelines["main"] = tl;
  window.__hfForceTimelineRebind && window.__hfForceTimelineRebind();
  document.body.dataset.ready = "1";
});
