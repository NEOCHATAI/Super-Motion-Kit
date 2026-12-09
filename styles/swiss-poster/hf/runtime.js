// ===== runtime: every frame is computed from t alone (seek-safe, no clocks, no randomness) =====
const { DUR, Q, ORDER, beats, C } = CFG;
const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const P = (t, s, d) => clamp((t - s) / d);
const lerp = (a, b, p) => a + (b - a) * p;
const outCubic = (p) => 1 - Math.pow(1 - p, 3);
const inOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const snap = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-8.5 * p) * (Math.cos(8 * p) + 0.7 * Math.sin(8 * p)));
const bump = (t, s, d) => Math.sin(Math.PI * P(t, s, d));
const jolt = (t, s, amp) => (t < s || t > s + 0.4 ? 0 : amp * Math.exp(-11 * (t - s)) * Math.sin(55 * (t - s)));
const op = (id, v) => { $(id).style.opacity = v; };
const on = (id, cond) => { $(id).style.opacity = cond ? 1 : 0; };
const tf = (id, v) => { $(id).style.transform = v; };
const attr = (id, o) => { const e = $(id); for (const k in o) e.setAttribute(k, o[k]); };

// A display line slides up out of its mask at `a`, and (optionally) leaves upward just before `b`.
function line(id, t, a, b) {
  const el = $(id), span = el.firstElementChild;
  let y = (1 - snap(P(t, a, 0.3))) * 125;
  let vis = t >= a;
  if (b !== undefined && t >= b - 0.13) { y = -130 * inOut(P(t, b - 0.13, 0.13)); if (t >= b) vis = false; }
  span.style.transform = `translateY(${y}%)`;
  el.style.opacity = vis ? 1 : 0;
}
// A small label that slides in from the left grid edge.
function label(id, t, a, dx = 26) {
  const p = snap(P(t, a, 0.28));
  $(id).style.transform = `translateX(${(p - 1) * dx}px)`;
  $(id).style.opacity = t >= a ? 1 : 0;
}
// Catch number slams into its slot.
function slam(id, t, a) {
  const p = snap(P(t, a, 0.32));
  tf(id, `scale(${lerp(1.9, 1, p)})`);
  op(id, t >= a ? 1 : 0);
}
function squareFill(sid, i, t, a, color, ink) {
  const e = $(`${sid}-q${i}`), f = t >= a;
  e.style.background = f ? color : "transparent";
  e.style.borderColor = f ? color : ink;
  e.style.transform = `scale(${1 + 0.55 * bump(t, a, 0.3)})`;
}
const rotBase = {};
function friezeTurn(sid, t, start) {
  for (let i = 0; i < 4; i++) {
    const g = $(`${sid}-m${i}`);
    let turns = 0;
    for (let k = 0; k < beats.length; k++) {
      const b = beats[k];
      if (b > t) break;
      if (b >= start + 0.35 && (k + i * 3) % 4 === 0) turns += snap(P(t, b, 0.24));
    }
    g.setAttribute("transform", `rotate(${+g.dataset.r + 90 * turns} 135 135)`);
  }
}
// Background camera: the landscape drifts and pushes, text stays on the grid.
function drift(sid, t, a, b, rise = 0) {
  const p = P(t, a, b - a + 0.4);
  const dx = lerp(-18, 18, p), s = 1.005 + 0.04 * p, ry = rise * (1 - outCubic(P(t, a, 0.9)));
  $(`${sid}-land`).setAttribute("transform", `translate(540 1920) scale(${s}) translate(${-540 + dx} ${-1920 + ry})`);
}
const winCache = {};
const wins = (sid) => (winCache[sid] ||= [...$(sid + "-land").getElementsByClassName("w")].map((e) => ({ e, k: +e.dataset.k, f: e.dataset.f })));
function windows(sid, amount, color) { for (const w of wins(sid)) w.e.setAttribute("fill", w.k < amount ? color : w.f); }

// ---------- one-off setup after fonts load ----------
let gridFull;
function setup() {
  for (const p of ["s1", "s13"]) {
    const hl = $(`${p}-hl`);
    hl.style.fontSize = "200px";
    const w = Math.max(...[...hl.querySelectorAll(".ln > span")].map((s) => { s.style.width = "max-content"; return s.getBoundingClientRect().width; }));
    hl.style.fontSize = Math.min(194, (200 * 848) / w) + "px";
    const m = $(`${p}-money`);
    m.innerHTML = [..."≈$80,000"].map((c, i) => `<span id="${p}-ch${i}" style="display:inline-block">${c}</span>`).join("");
    m.style.fontSize = "200px"; m.style.width = "max-content";
    m.style.fontSize = (200 * 846) / m.getBoundingClientRect().width + "px";
  }
  gridFull = document.createElement("canvas");
  gridFull.width = 860; gridFull.height = 408;
  const g = gridFull.getContext("2d");
  const cw = 860 / 150, ch = 408 / 80;
  g.fillStyle = C.ink;
  for (let r = 0; r < 80; r++) for (let c = 0; c < 150; c++) g.fillRect(c * cw + 0.7, r * ch + 0.7, cw - 1.6, ch - 1.5);
}

// ---------- scene updaters ----------
const U = {};
const S = Q.s;
const endOf = (sid) => { const i = ORDER.indexOf(sid); return i + 1 < ORDER.length ? S[ORDER[i + 1]] : DUR; };

function posterBase(p, t, a) {
  tf(`${p}-photo`, `scale(${1.01 + 0.09 * P(t, a, 7)}) translateX(${lerp(0, -10, P(t, a, 7))}px)`);
}

U.s1 = (t) => {
  posterBase("s1", t, 0);
  tf("s1-ast", `rotate(${360 * snap(P(t, Q.pay, 0.7)) + 60 * snap(P(t, 5.75, 0.4))}deg) scale(${1 + 0.55 * bump(t, Q.pay, 0.45)})`);
  // split-flap re-clack of the money figure: each character flips shut and open again (never shows a wrong number)
  for (let i = 0; i < 8; i++) tf(`s1-ch${i}`, `scaleY(${1 - 0.96 * bump(t, Q.roll + i * 0.085, 0.16)})`);
  tf("s1-money", `translateY(${jolt(t, Q.money, 22)}px)`);
  tf("s1-band", `scaleY(${1 + 0.055 * bump(t, Q.money, 0.3)})`);
  const xs = [170, 296, 402, 486], ks = [1.22, 1.16, 0.8, 0.72];
  for (let i = 0; i < 4; i++) {
    const a = Q.fam[i], p = snap(P(t, a, 0.34));
    const bob = t > a + 0.4 ? -5 * Math.abs(Math.sin((t - a) * 5.4 + i)) : 0;
    attr(`s1-p${i}`, { transform: `translate(${xs[i] + (t > a ? (t - a) * 9 : 0)},${1795 - (1 - p) * 120 + bob})`, opacity: t >= a ? 1 : 0 });
  }
  windows("s1", 0.3 * P(t, Q.pay, 3.5), C.red);
  drift("s1", t, 0, endOf("s1"));
};

U.s2 = (t) => {
  friezeTurn("s2", t, S.s2);
  line("s2-hl-0", t, S.s2 + 0.2, Q.dock + 0.14);
  line("s2-hl-1", t, Q.catches - 0.05, Q.dock + 0.14);
  for (let i = 0; i < 4; i++) {
    const a = Q.four + i * 0.14, p = snap(P(t, a, 0.3)), q = inOut(P(t, Q.dock + 0.14 + i * 0.02, 0.28));
    const x0 = 110 + i * 220, y0 = 820, s = lerp(p, 0.17, q);
    const cx = (1 - p) * 100 * (1 - q), cy = cx;
    tf(`s2-b${i}`, `translate(${cx + (798 + i * 46 - x0) * q}px,${cy + (306 - y0) * q}px) scale(${s})`);
    op(`s2-b${i}`, t >= a ? 1 - P(q, 0.82, 0.18) : 0);
    op(`s2-n${i}`, 1 - P(q, 0, 0.5));
  }
  drift("s2", t, S.s2, endOf("s2"), 120);
};

U.s3 = (t) => {
  friezeTurn("s3", t, S.s3);
  tf("s3-photo", `scale(${lerp(1.16, 1.03, P(t, S.s3, 2.6))})`);
  const p = inOut(P(t, Q.running, 1.05));
  const yr = Math.round(p * 7);
  $("s3-count").textContent = [278, 266, 268, 257, 251, 243, 241, 243][yr];
  $("s3-year").textContent = `residents, ${2010 + yr}`;
  line("s3-hl-0", t, S.s3 + 0.24);
  line("s3-hl-1", t, Q.running - 0.04);
  line("s3-hl-2", t, Q.people - 0.06);
  windows("s3", 0.9 * P(t, Q.running, 1.2), "#4A4A4A");
  drift("s3", t, S.s3, endOf("s3"));
};

U.s4 = (t) => {
  friezeTurn("s4", t, S.s4);
  squareFill("s4", 0, t, Q.c1, C.ink, C.paper);
  slam("s4-num", t, Q.c1 - 0.04);
  line("s4-catch-0", t, S.s4 + 0.16, Q.age);
  line("s4-catch-1", t, Q.c1 + 0.14, Q.age);
  line("s4-title-0", t, Q.age);
  line("s4-sub-0", t, Q.adults);
  line("s4-sub-1", t, Q.mustbe);
  line("s4-sub-2", t, Q.under);
  line("s4-q-0", t, Q.c1 + 0.3, Q.n45);
  line("s4-n45-0", t, Q.n45);
  attr("s4-cliprect", { width: 890 * outCubic(P(t, S.s4 + 0.25, 1.5)) });
  const mx = lerp(CFG.age18, CFG.ageX45, inOut(P(t, Q.under - 0.55, 0.85)));
  attr("s4-mark", { transform: `translate(${mx},${-26 * bump(t, Q.n45 + 0.12, 0.28)})`, opacity: t >= Q.age ? 1 : 0 });
  attr("s4-over", { fill: t >= Q.n45 + 0.1 ? C.ink : C.redDk });
  label("s4-l18", t, Q.age + 0.1);
  label("s4-l45", t, Q.n45 + 0.12, 0);
  drift("s4", t, S.s4, endOf("s4"));
};

U.s5 = (t) => {
  friezeTurn("s5", t, S.s5);
  squareFill("s5", 1, t, Q.c2, C.red, C.ink);
  slam("s5-num", t, Q.c2 - 0.04);
  line("s5-catch-0", t, S.s5 + 0.16, Q.buy);
  line("s5-catch-1", t, Q.c2 + 0.14, Q.buy);
  line("s5-title-0", t, Q.buy);
  line("s5-title-1", t, Q.build);
  const g = inOut(P(t, Q.least + 0.1, 1.5)), H = CFG.BASE - CFG.EAVE;
  attr("s5-house", { y: CFG.BASE - H * g, height: H * g });
  op("s5-dim", P(t, Q.least, 0.15));
  line("s5-home-0", t, Q.buy + 0.12, Q.least);
  line("s5-home-1", t, Q.buy + 0.36, Q.least);
  line("s5-home-2", t, Q.build, Q.least);
  label("s5-min", t, Q.least);
  $("s5-n230").textContent = `≈$${Math.round(234 * outCubic(P(t, Q.n230, 1.35)))}K`;
  label("s5-n230", t, Q.n230);
  label("s5-chf", t, Q.chf);
  // their money lands, then copies itself up to "nearly three times"
  const at = [Q.nearly, Q.triple, Q.triple + 0.38];
  for (let i = 0; i < 3; i++) {
    const p = snap(P(t, at[i], 0.3));
    const el = $(`s5-r${i}`);
    el.style.transformBox = "fill-box";
    el.style.transformOrigin = "left center";
    el.style.transform = i === 0 ? `scaleX(${p})` : `translateY(${(p - 1) * 90}px)`;
    el.style.opacity = t >= at[i] ? (i === 0 ? 1 : 0.86) : 0;
    label(`s5-x${i}`, t, at[i] + 0.12, 18);
  }
  op("s5-gap1", t >= at[1] + 0.1 ? 1 : 0);
  op("s5-gap2", t >= at[2] + 0.1 ? 1 : 0);
  label("s5-they", t, Q.nearly + 0.08);
  label("s5-n82", t, Q.nearly + 0.14);
  tf("s5-photo", `scale(${1.0 + 0.1 * P(t, S.s5, 7)})`);
};

U.s6 = (t) => {
  friezeTurn("s6", t, S.s6);
  squareFill("s6", 2, t, Q.c3, C.red, C.paper);
  slam("s6-num", t, Q.c3 - 0.04);
  line("s6-catch-0", t, S.s6 + 0.16, Q.ten);
  line("s6-catch-1", t, Q.c3 + 0.12, Q.ten);
  line("s6-title-0", t, Q.ten);
  line("s6-title-1", t, Q.ten + 0.22);
  for (let i = 0; i < 10; i++) {
    const a = Q.ten + i * 0.075;
    const inRed = i < 3 && t >= Q.leave + i * 0.13 && t < Q.all + (2 - i) * 0.14;
    tf(`s6-y${i}`, `scaleY(${snap(P(t, a, 0.26))})`);
    op(`s6-y${i}`, t >= a ? 1 : 0);
    $(`s6-y${i}`).style.background = inRed ? C.red : C.paper;
    $(`s6-yn${i}`).style.color = inRed ? C.paper : C.ink;
  }
  const st = snap(P(t, Q.pay_back, 0.26));
  tf("s6-stamp", `scaleY(${lerp(1.7, 1, st)})`);
  op("s6-stamp", t >= Q.pay_back ? 1 : 0);
  const swap = Q.kids;
  on("s6-t1", t >= Q.pay_back && t < swap);
  tf("s6-t1", `translateY(${jolt(t, Q.pay_back, 10)}px)`);
  const k = snap(P(t, swap, 0.3));
  tf("s6-t2", `translateX(${(k - 1) * 30}px)`);
  on("s6-t2", t >= swap);
  $("s6-stamp").style.background = t >= swap && t < swap + 0.12 ? C.red : C.ink;
  // one house leaves the village
  const m = inOut(P(t, Q.leave, 1.5));
  attr("s6-mover", { transform: `translate(${lerp(560, 1190, m)},${1668 - 34 * Math.abs(Math.sin(m * Math.PI * 5))})`, opacity: t >= Q.leave - 0.15 ? 1 : 0 });
  drift("s6", t, S.s6, endOf("s6"));
};

U.s7 = (t) => {
  friezeTurn("s7", t, S.s7);
  squareFill("s7", 3, t, Q.c4, C.red, C.paper);
  const drop = snap(P(t, Q.c4 - 0.06, 0.36));
  tf("s7-num", `translateY(${(drop - 1) * 760}px)`);
  op("s7-num", t >= Q.c4 - 0.06 ? 1 : 0);
  line("s7-catch-0", t, S.s7 + 0.16, Q.bigone);
  line("s7-catch-1", t, Q.c4 + 0.14, Q.bigone);
  line("s7-big-0", t, Q.bigone, Q.notswiss);
  line("s7-big-1", t, Q.one - 0.04, Q.notswiss);
  line("s7-title-0", t, Q.notswiss);
  line("s7-title-1", t, Q.notswiss + 0.14);
  line("s7-sub-0", t, Q.need);
  line("s7-sub-1", t, Q.permit);
  label("s7-live", t, Q.which);
  on("s7-ph", t >= Q.need && t < Q.five);
  const gy = 1260 * (1 - snap(P(t, Q.bigone - 0.08, 0.5))) + 1260 * inOut(P(t, Q.notswiss - 0.3, 0.3));
  attr("s7-giant", { transform: `translate(0 ${gy})`, opacity: t >= Q.bigone - 0.08 && t < Q.notswiss ? 1 : 0 });
  const a = snap(P(t, Q.five, 0.3)), b = snap(P(t, Q.to10, 0.3));
  tf("s7-y5", `translateY(${(1 - a) * 40}px)`); on("s7-y5", t >= Q.five);
  tf("s7-y10", `translateY(${(1 - b) * 40}px)`); on("s7-y10", t >= Q.to10);
  attr("s7-f5", { width: 430 * inOut(P(t, Q.five - 0.35, 0.65)) });
  attr("s7-f10", { width: 430 * inOut(P(t, Q.to10, 0.75)) });
  tf("s7-shake", `translate(${jolt(t, Q.one, 16)}px,${jolt(t, Q.one, 26)}px)`);
  drift("s7", t, S.s7, endOf("s7"), 220);
};

U.s8 = (t) => {
  friezeTurn("s8", t, S.s8);
  line("s8-luck-0", t, Q.luck);
  line("s8-hl-0", t, Q.world - 0.2);
  line("s8-hl-1", t, Q.world + 0.06);
  for (let i = 0; i < 3; i++) attr(`s8-mer${i}`, { rx: CFG.GR * Math.abs(Math.cos(0.5 + i * 1.05 + (t - S.s8) * 0.9)) + 4 });
  let hits = 0;
  CFG.rays.forEach((r, i) => {
    const a = Q.luck + 0.05 + r.d * 0.085, p = P(t, a, 0.55), q = P(t, a + 0.18, 0.55);
    const x = lerp(r.x, CFG.AX, p), y = lerp(r.y, CFG.AY, p);
    attr(`s8-ray${i}`, { x1: lerp(r.x, CFG.AX, q * 0.55), y1: lerp(r.y, CFG.AY, q * 0.55), x2: x, y2: y, opacity: t >= a ? 1 : 0 });
    attr(`s8-msg${i}`, { x: x - 13, y: y - 13, opacity: t >= a && p < 1 ? 1 : 0 });
    hits += bump(t, a + 0.5, 0.18);
  });
  const s = 1 + 0.25 * Math.min(1.4, hits) + 0.5 * bump(t, Q.heard, 0.35);
  attr("s8-dot", { transform: `translate(${CFG.AX} ${CFG.AY}) scale(${s}) translate(${-CFG.AX} ${-CFG.AY})` });
  drift("s8", t, S.s8, endOf("s8"));
};

const cardAt = [0.1, 0.34, 0.54, 0.54, 0.74, 0.74, 0.74, 0.74, 0.94, 0.94, 0.94, 0.94];
U.s9 = (t) => {
  friezeTurn("s9", t, S.s9);
  line("s9-un-0", t, Q.unluck);
  line("s9-hl-0", t, Q.fine);
  line("s9-hl-1", t, Q.didnot);
  $("s9-not").style.color = t >= Q.not ? C.red : C.ink;
  for (let i = 0; i < 12; i++) {
    const a = S.s9 + cardAt[i], p = snap(P(t, a, 0.24));
    const pulse = 0.06 * bump(t, Q.viral + (i % 4) * 0.05, 0.22);
    tf(`s9-c${i}`, `scale(${lerp(0.4, 1, p) + pulse})`);
    op(`s9-c${i}`, t >= a ? 1 : 0);
  }
  const f = snap(P(t, Q.fine + 0.05, 0.36));
  tf("s9-fp", `translateY(${(1 - f) * 120}px)`);
  op("s9-fp", t >= Q.fine + 0.05 ? 1 : 0);
  for (let i = 0; i < 5; i++) on(`s9-a${i}`, t >= Q.fine + 0.2 + i * 0.11);
  drift("s9", t, S.s9, endOf("s9"));
};

U.s10 = (t) => {
  friezeTurn("s10", t, S.s10);
  const n = Math.round(12000 * outCubic(P(t, Q.about, 1.35)));
  $("s10-n").textContent = `≈${n.toLocaleString("en-US")}`;
  const g = $("s10-grid").getContext("2d");
  g.clearRect(0, 0, 860, 408);
  const full = Math.floor((n / 12000) * 80), part = (n / 12000) * 80 - full, ch = 408 / 80;
  if (full > 0) g.drawImage(gridFull, 0, 0, 860, full * ch, 0, 0, 860, full * ch);
  if (full < 80 && part > 0) g.drawImage(gridFull, 0, full * ch, 860 * part, ch, 0, full * ch, 860 * part, ch);
  $("s10-grid").style.opacity = 1 - 0.45 * P(t, Q.approved, 0.4);
  line("s10-req-0", t, Q.requests);
  const showBox = t >= Q.approved;
  attr("s10-box", { opacity: showBox ? 1 : 0 });
  on("s10-q", showBox && t < Q.n21);
  tf("s10-q", `scale(${1 + 0.06 * Math.sin((t - Q.approved) * 11)})`);
  const cw = 860 / 150;
  for (let k = 0; k < 21; k++) {
    const c = k % 7, r = Math.floor(k / 7);
    const p = outCubic(P(t, Q.n21 - 0.06 + k * 0.008, 0.3));
    attr(`s10-sq${k}`, {
      x: lerp(110 + c * cw, 110 + c * 46, p), y: lerp(668 + (77 + r) * ch, 1112 + r * 46, p),
      width: lerp(cw, 40, p), height: lerp(ch, 40, p), opacity: showBox ? 1 : 0,
    });
  }
  attr("s10-wedge", { opacity: 0.2 * P(t, Q.n21, 0.25) });
  slam("s10-21", t, Q.n21 + 0.08);
  label("s10-l1", t, Q.approved + 0.12);
  label("s10-l2", t, Q.approved + 0.2);
  label("s10-l3", t, Q.approved + 0.3);
  tf("s10-n", `translateY(${jolt(t, Q.n21 + 0.14, 14)}px)`);
  drift("s10", t, S.s10, endOf("s10"));
};

U.s11 = (t) => {
  friezeTurn("s11", t, S.s11);
  line("s11-twist-0", t, Q.twist - 0.1, Q.thats);
  line("s11-twist-1", t, Q.twist + 0.06, Q.thats);
  const p = snap(P(t, Q.n33 - 0.1, 0.34));
  tf("s11-33", `scale(${lerp(1.35, 1, p) + 0.1 * bump(t, Q.huge, 0.34)})`);
  op("s11-33", t >= Q.n33 - 0.1 ? 1 : 0);
  line("s11-nn-0", t, Q.newn, Q.thats2);
  line("s11-nn-1", t, Q.neigh, Q.thats2);
  line("s11-huge-0", t, Q.thats2);
  line("s11-huge-1", t, Q.huge - 0.04);
  for (let i = 0; i < 33; i++) {
    const a = Q.thats + 0.08 + i * 0.034, q = snap(P(t, a, 0.22)), sq = CFG.sq33[i];
    attr(`s11-a${i}`, { opacity: t >= a ? 1 : 0, y: sq.y - (1 - q) * 22 - 10 * bump(t, Q.huge + (i % 25) * 0.008, 0.25) });
  }
  attr("s11-ghost", { opacity: t >= Q.thats ? 1 : 0 });
  label("s11-lab1", t, Q.neigh + 0.1);
  for (let i = 0; i < 245; i++) attr(`s11-v${i}`, { opacity: t >= Q.village + i * 0.0046 ? 1 : 0 });
  label("s11-lab2", t, Q.village + 0.25);
  drift("s11", t, S.s11, endOf("s11"));
};

U.s12 = (t) => {
  friezeTurn("s12", t, S.s12);
  tf("s12-photo", `scale(${lerp(1.04, 1.16, P(t, S.s12, 4.2))})`);
  const m = inOut(P(t, S.s12 + 0.15, Q.noticed - S.s12 - 0.15));
  const k = 1 + 0.07 * bump(t, Q.noticed, 0.35) + 0.12 * P(t, Q.nobody, 1.9);
  attr("s12-lens", { transform: `translate(${lerp(240, 600, m)},${lerp(800, 628, m) - 60 * Math.sin(Math.PI * m)}) scale(${k * 0.96})` });
  line("s12-a-0", t, Q.even, Q.nobody);
  line("s12-a-1", t, Q.hasto, Q.nobody);
  line("s12-a-2", t, Q.noticed - 0.06, Q.nobody);
  line("s12-b-0", t, Q.nobody);
  line("s12-b-1", t, Q.somewhere);
  line("s12-b-2", t, Q.never);
  windows("s12", 0.55 * P(t, Q.noticed, 2.2), C.red);
  drift("s12", t, S.s12, endOf("s12"));
};

U.s13 = (t) => {
  posterBase("s13", t, S.s13);
  const A = Q.packing - 0.1, B = Q.how - 0.08, Z = 56.8; // money -> "still packing?" -> "how old?" -> money again (loop)
  on("s13-bandA", t < A || t >= Z);
  on("s13-bandB", t >= A && t < B);
  line("s13-pack-0", t, A);
  on("s13-bandC", t >= B && t < Z);
  line("s13-how-0", t, B);
  line("s13-how-1", t, Q.old + 0.16);
  attr("s13-ruler", { opacity: t >= B && t < Z ? 1 : 0 });
  attr("s13-mark", { transform: `translate(${lerp(CFG.age18, CFG.ageX45, inOut(P(t, Q.old, 0.75)))},0)` });
  on("s13-45", t >= Q.old + 0.72 && t < Z);
  for (let i = 0; i < 4; i++) {
    const e = $(`s13-q${i}`), f = t < Z + i * 0.07;
    e.style.background = f ? C.red : "transparent";
    e.style.borderColor = f ? C.red : C.ink;
  }
  const c = P(t, Q.packing - 0.1, 2.0);
  attr("s13-case", { transform: `translate(${lerp(-120, 1220, c)},${1842 - 12 * Math.abs(Math.sin(c * 40))}) rotate(${-7 + 2 * Math.sin(c * 40)})`, opacity: c > 0 && c < 1 ? 1 : 0 });
  tf("s13-ast", `rotate(${60 * snap(P(t, Z + 0.1, 0.4))}deg) scale(${1 + 0.45 * bump(t, Z + 0.1, 0.4)})`);
  windows("s13", t < Z ? 0.3 : 0, C.red);
  drift("s13", t, S.s13, DUR);
};

// ---------- scene switching: each new poster wipes in left to right behind a solid edge ----------
const WIPE = 0.3;
const edge = { s2: C.red, s3: C.red, s4: C.ink, s5: C.ink, s6: C.ink, s7: C.red, s8: C.red, s9: C.ink, s10: C.red, s11: C.ink, s12: C.red, s13: C.ink };
let ready = false;
function renderAt(time) {
  if (!ready) return;
  const t = clamp(time, 0, DUR);
  let cur = 0;
  while (cur + 1 < ORDER.length && t >= S[ORDER[cur + 1]]) cur++;
  const wiping = cur > 0 && t < S[ORDER[cur]] + WIPE;
  const w = wiping ? inOut(P(t, S[ORDER[cur]], WIPE)) : 1;
  ORDER.forEach((sid, i) => {
    const el = $(sid), vis = i === cur || (wiping && i === cur - 1);
    el.style.display = vis ? "block" : "none";
    if (!vis) return;
    el.style.zIndex = i === cur ? 2 : 1;
    el.style.clipPath = i === cur && wiping ? `inset(0 ${(1 - w) * 100}% 0 0)` : "none";
    U[sid](t);
  });
  const bar = $("wipe");
  bar.style.display = wiping && w > 0.001 && w < 0.999 ? "block" : "none";
  if (wiping) { bar.style.left = `${w * 1080 - 14}px`; bar.style.background = edge[ORDER[cur]]; }
}

window.__renderAt = renderAt;
window.__timelines = window.__timelines || {};
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
const fontsReady = Promise.all([document.fonts.load("900 200px InterV"), document.fonts.load("500 40px InterV")]).then(() => document.fonts.ready);
const imagesReady = Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
Promise.all([fontsReady, imagesReady]).then(() => {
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
