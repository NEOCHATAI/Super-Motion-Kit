// ink.js - hand-drawn 2D kit for "Honest Houses".
// Everything is deterministic: the same (seed, params) gives the same drawing, so any frame can be re-rendered.
// Line boil: every drawing gets a new `seed` on 2s (seed = floor(frame/2)); outlines are displaced by smooth
// value noise along their arc length, so lines wobble like re-traced ink, never jitter like static.

export const PAL = {
  paper: "#F3E9D2", paperShade: "#E6D6B6", ink: "#2B2320", inkSoft: "#5A4A40",
  junie: "#F2B84B", junieShade: "#D9963A", roof: "#C8553D", roofShade: "#A43F2E",
  sage: "#8DA47E", teal: "#4F8A8B", tealDark: "#356566", blush: "#E8A0A0",
  wood: "#B07A4F", woodShade: "#8A5A36", woodLight: "#D2A274",
  mint: "#A8E6CF", mintGloss: "#E4FFF3", crack: "#6B5B53",
  plaster: "#E9C9A6", bed: "#7FA7C9", bedShade: "#5C86AA", pillow: "#FFF6E4",
  sign: "#FDFBF4", signRed: "#D94A3A", post: "#7A5A3C",
  sky: "#9CC9D9", skyWarm: "#F6C89F", night: "#3D2E4F", grass: "#9DBF6E", grassDark: "#76994D",
  coon: "#8D8C93", coonDark: "#4A4850", window: "#FFF2C2", windowDark: "#3A3346",
};

// ---------- randomness ----------
export function mulberry(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(i, s) { let h = Math.imul(i ^ Math.imul(s, 0x27d4eb2d), 0x165667b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; }
// smooth 1D value noise in [-1,1]
export function vnoise(x, s) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash(i, s) * (1 - u) + hash(i + 1, s) * u) * 2 - 1; }

// ---------- geometry ----------
export function resample(pts, closed, step = 6) {
  const src = closed ? [...pts, pts[0]] : pts, out = [];
  for (let k = 0; k < src.length - 1; k++) {
    const [ax, ay] = src[k], [bx, by] = src[k + 1], L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L / step));
    for (let j = 0; j < n; j++) out.push([ax + (bx - ax) * j / n, ay + (by - ay) * j / n]);
  }
  if (!closed) out.push(src[src.length - 1]);
  return out;
}
export const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export function rrect(x, y, w, h, r) {
  const p = [], seg = 5;
  const c = [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]];
  for (const [cx, cy, a0] of c) for (let i = 0; i <= seg; i++) { const a = (a0 + 90 * i / seg) * Math.PI / 180; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return p;
}
export function ellipse(cx, cy, rx, ry, n = 36, a0 = 0) { const p = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2; p.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return p; }
export function arc(cx, cy, rx, ry, a0, a1, n = 16) { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return p; }
export function bez(p0, p1, p2, n = 16) { const p = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; p.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]); } return p; }

// ---------- the drawing kit ----------
// One Kit = one drawing (one seed). deform(x,y) bends the whole character (squash/stretch/lean/smear) before the boil.
export class Kit {
  constructor(ctx, seed, o = {}) {
    this.c = ctx; this.seed = seed; this.boil = o.boil ?? 2.2; this.weight = o.weight ?? 1;
    this.deform = o.deform || ((x, y) => [x, y]); this.k = 0; this.grain = o.grain || null;
  }
  _boil(pts, closed, amp = this.boil, sid = 0) {
    const id = ++this.k + sid * 1000, s = this.seed * 7919 + id * 131;
    const r = resample(pts.map(p => this.deform(p[0], p[1])), closed, 5);
    let d = 0; const out = [];
    for (let i = 0; i < r.length; i++) {
      if (i) d += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]);
      out.push([r[i][0] + amp * vnoise(d / 38, s), r[i][1] + amp * vnoise(d / 38, s + 77)]);
    }
    return out;
  }
  _path(pts, closed) { const c = this.c; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); if (closed) c.closePath(); }
  // gouache fill: flat pigment + soft pooling at the edge + mottled value + paper grain; slightly off-register from the line
  fill(pts, col, o = {}) {
    const c = this.c, P = this._boil(pts, true, this.boil * 1.3, 3);
    const rnd = mulberry(this.seed * 31 + this.k), mx = (rnd() - .5) * 4, my = (rnd() - .5) * 4;
    const Q = P.map(([x, y]) => [x + mx, y + my]);
    c.save(); this._path(Q, true); c.fillStyle = col; c.fill(); c.clip();
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of Q) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const w = x1 - x0, h = y1 - y0;
    if (o.shade) { // a painted shadow on one side
      const g = c.createLinearGradient(x0, y0, x0 + w * (o.shadeDir ?? 1), y0 + h * .6);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(.55, "rgba(0,0,0,0)"); g.addColorStop(.56, o.shade); g.addColorStop(1, o.shade);
      c.globalAlpha = .55; c.fillStyle = g; c.fillRect(x0, y0, w, h); c.globalAlpha = 1;
    }
    for (let i = 0; i < 10; i++) { // mottling
      const bx = x0 + rnd() * w, by = y0 + rnd() * h, br = (0.15 + rnd() * .35) * Math.max(w, h);
      const g = c.createRadialGradient(bx, by, 0, bx, by, br), lt = rnd() < .5;
      g.addColorStop(0, lt ? "rgba(255,250,235,0.16)" : "rgba(60,30,10,0.08)"); g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g; c.fillRect(bx - br, by - br, br * 2, br * 2);
    }
    // pigment pooling: darker rim just inside the edge
    this._path(Q, true); c.lineWidth = 9; c.strokeStyle = "rgba(70,35,15,0.13)"; c.stroke();
    this._path(Q, true); c.lineWidth = 3; c.strokeStyle = "rgba(70,35,15,0.12)"; c.stroke();
    // brush direction: a few broad translucent strokes of slightly shifted pigment (gouache drag marks)
    const ang = (o.brushAng ?? -0.5) + (rnd() - .5) * .3, ca = Math.cos(ang), sa = Math.sin(ang), diag = Math.hypot(w, h);
    for (let i = 0; i < 7; i++) {
      const u = (i / 6 - .5) * diag * .9 + (rnd() - .5) * 20, cx = x0 + w / 2 - sa * u, cy = y0 + h / 2 + ca * u;
      c.globalAlpha = .05 + rnd() * .06; c.strokeStyle = rnd() < .5 ? "#FFF8E8" : "#3A2414"; c.lineWidth = 10 + rnd() * 26; c.lineCap = "round";
      c.beginPath(); c.moveTo(cx - ca * diag * .6, cy - sa * diag * .6); c.quadraticCurveTo(cx + (rnd() - .5) * 40, cy + (rnd() - .5) * 40, cx + ca * diag * .6, cy + sa * diag * .6); c.stroke();
    }
    c.globalAlpha = 1;
    if (this.grain) { c.globalCompositeOperation = "multiply"; c.globalAlpha = .85; const ox = (this.seed % 7) * 37, oy = (this.seed % 5) * 53; c.translate(-ox, -oy); c.fillStyle = this.grain; c.fillRect(x0 - 20 + ox, y0 - 20 + oy, w + 40, h + 40); }
    c.restore();
  }
  // variable-width ink line: pressure from noise, tapered ends, closed shapes overshoot their start a little
  line(pts, closed = false, o = {}) {
    const c = this.c, base = (o.w ?? 6.5) * this.weight;
    let P = this._boil(pts, closed, o.boil ?? this.boil);
    if (closed) { const ov = Math.max(2, Math.floor(P.length * .06)); P = [...P, ...P.slice(0, ov)]; }
    const n = P.length, s = this.seed * 13 + this.k * 7, L = [], R = [];
    let d = 0;
    for (let i = 0; i < n; i++) {
      if (i) d += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const t = i / (n - 1), taper = Math.min(1, Math.min(t, 1 - t) * (closed ? 9 : 5) + (o.blunt ? .6 : 0.08));
      const wv = base * (0.72 + 0.42 * (vnoise(d / 60, s) * .5 + .5)) * taper / 2;
      L.push([P[i][0] - ty * wv, P[i][1] + tx * wv]); R.push([P[i][0] + ty * wv, P[i][1] - tx * wv]);
    }
    c.save(); c.beginPath(); c.moveTo(L[0][0], L[0][1]);
    for (const p of L) c.lineTo(p[0], p[1]); for (let i = R.length - 1; i >= 0; i--) c.lineTo(R[i][0], R[i][1]);
    c.closePath(); c.fillStyle = o.col || PAL.ink; c.globalAlpha = o.alpha ?? 1; c.fill(); c.restore();
  }
  shape(pts, col, o = {}) { if (col) this.fill(pts, col, o); if (o.line !== false) this.line(pts, true, o); }
  blob(pts, col) { const c = this.c, P = this._boil(pts, true, this.boil * .8); c.save(); this._path(P, true); c.fillStyle = col; c.fill(); c.restore(); }
  dry(pts, col, w = 14, alpha = .6) { // dry-brush streak (smears, speed lines, shading hatches)
    const c = this.c, P = this._boil(pts, false, this.boil * 1.5), r = mulberry(this.seed * 17 + this.k);
    c.save(); c.strokeStyle = col; c.lineCap = "round";
    for (let j = 0; j < 7; j++) { const off = (j / 6 - .5) * w; c.globalAlpha = alpha * (0.35 + r() * .65); c.lineWidth = 1 + r() * 3; c.beginPath();
      let started = false; for (let i = 0; i < P.length; i++) { if (r() < .06) { started = false; continue; } const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], tl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const x = P[i][0] - (b[1] - a[1]) / tl * off, y = P[i][1] + (b[0] - a[0]) / tl * off; if (!started) { c.moveTo(x, y); started = true; } else c.lineTo(x, y); } c.stroke(); }
    c.restore();
  }
}

// ---------- paper ----------
export function makePaper(doc, W, H, seed = 1) {
  const cv = doc.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
  c.fillStyle = PAL.paper; c.fillRect(0, 0, W, H);
  const r = mulberry(seed);
  for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * H, rad = 80 + r() * 380, g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, r() < .5 ? "rgba(210,185,140,0.10)" : "rgba(255,252,240,0.12)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  const id = c.getImageData(0, 0, W, H), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - .5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n * .9; }
  c.putImageData(id, 0, 0);
  c.strokeStyle = "rgba(120,95,60,0.07)"; c.lineWidth = 1; for (let i = 0; i < 900; i++) { const x = r() * W, y = r() * H, a = r() * Math.PI, l = 6 + r() * 22; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * .5 + (r() - .5) * 6, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  return cv;
}
export function makeGrain(doc, seed = 2) { // tile used as a multiply pattern inside fills (gouache tooth)
  const S = 256, cv = doc.createElement("canvas"); cv.width = cv.height = S; const c = cv.getContext("2d"), id = c.createImageData(S, S), d = id.data, r = mulberry(seed);
  for (let i = 0; i < d.length; i += 4) { const v = 232 + r() * 23 - (r() < .04 ? 30 : 0); d[i] = v; d[i + 1] = v - 3; d[i + 2] = v - 8; d[i + 3] = 255; }
  c.putImageData(id, 0, 0); return c.createPattern(cv, "repeat");
}

// ---------- easing for hand-authored keys ----------
export const ease = {
  io: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t,
  back: t => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};
// keys: [[t, value], ...] with per-key easing name; returns value at time t
export function keys(K, t) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [t0, v0] = K[i - 1], [t1, v1, e] = K[i]; const u = (ease[e || "io"])((t - t0) / (t1 - t0)); return v0 + (v1 - v0) * u; }
  return K[K.length - 1][1];
}
