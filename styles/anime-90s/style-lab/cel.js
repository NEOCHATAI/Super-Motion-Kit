// cel.js - 90s cel-anime drawing kit (canvas 2D) for TOFU E "The Unseen House".
// Everything is deterministic: same inputs give the same pixels, so any frame can be re-rendered.

export const W = 1080, H = 1920;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smoothstep = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);

export function rng(seed) {
  let a = (Math.imul(seed | 0, 2654435761) >>> 0) || 1;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvas(w = W, h = H) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  return [c, c.getContext("2d")];
}
const pool = new Map();
export function scratch(key, w = W, h = H) {
  let e = pool.get(key);
  if (!e || e[0].width !== w || e[0].height !== h) { e = canvas(w, h); pool.set(key, e); }
  const c = e[1];
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.filter = "none"; c.clearRect(0, 0, w, h);
  return e;
}
// characters go on their own layer so they can take the scene's light (tint) and a back-light rim.
// The layer inherits the camera transform of the target context.
let depth = 0;
export function cels(ctx, fn, o = {}) {
  const w = ctx.canvas.width, h = ctx.canvas.height, [L, l] = scratch("cels" + depth, w, h);
  depth++;
  l.save(); l.setTransform(ctx.getTransform()); fn(l); l.restore();
  if (o.tint) tint(L, o.tint, o.tintA ?? 1);
  if (o.rim) rim(L, o.rim, o.rdx ?? 9, o.rdy ?? -6, o.rimA ?? 0.9);
  depth--;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = o.alpha ?? 1; ctx.drawImage(L, 0, 0); ctx.restore();
}
// screen-space bookkeeping so text and actors can be checked by script
export const boxes = { actors: [] };
export function actor(ctx, name, x0, y0, x1, y1) {
  const m = ctx.getTransform(), s = ctx.canvas.width / W, P = (x, y) => [(m.a * x + m.c * y + m.e) / s, (m.b * x + m.d * y + m.f) / s];
  const pts = [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  boxes.actors.push({ name, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) });
}

// ---------- shapes ----------
const f = v => Math.round(v * 100) / 100;
// spline through points; a third value 1 on a point makes it a sharp corner (hair tips, chins)
export function sp(pts, closed = true, k = 1) {
  const n = pts.length; let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p1 = pts[i % n], p2 = pts[(i + 1) % n];
    const p0 = (!closed && i === 0) ? p1 : pts[(i - 1 + n) % n];
    const p3 = (!closed && i === n - 2) ? p2 : pts[(i + 2) % n];
    let c1x = p1[0] + (p2[0] - p0[0]) * k / 6, c1y = p1[1] + (p2[1] - p0[1]) * k / 6;
    let c2x = p2[0] - (p3[0] - p1[0]) * k / 6, c2y = p2[1] - (p3[1] - p1[1]) * k / 6;
    if (p1[2]) { c1x = p1[0] + (p2[0] - p1[0]) / 3; c1y = p1[1] + (p2[1] - p1[1]) / 3; }
    if (p2[2]) { c2x = p2[0] - (p2[0] - p1[0]) / 3; c2y = p2[1] - (p2[1] - p1[1]) / 3; }
    d += ` C ${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return closed ? d + " Z" : d;
}
export const poly = (pts, closed = true) => "M " + pts.map(p => `${f(p[0])} ${f(p[1])}`).join(" L ") + (closed ? " Z" : "");
export function oval(cx, cy, rx, ry, rot = 0) {
  const k = 0.5523, c = Math.cos(rot), s = Math.sin(rot);
  const T = (x, y) => `${f(cx + x * c - y * s)} ${f(cy + x * s + y * c)}`;
  return `M ${T(rx, 0)} C ${T(rx, k * ry)} ${T(k * rx, ry)} ${T(0, ry)} C ${T(-k * rx, ry)} ${T(-rx, k * ry)} ${T(-rx, 0)} C ${T(-rx, -k * ry)} ${T(-k * rx, -ry)} ${T(0, -ry)} C ${T(k * rx, -ry)} ${T(rx, -k * ry)} ${T(rx, 0)} Z`;
}
export const path = d => new Path2D(d);

// sample an absolute M/L/C/Q/Z path into polylines
export function sample(d, n = 18) {
  const t = d.match(/[MLCQZ]|-?\d*\.?\d+(?:e-?\d+)?/g); const subs = []; let cur = null, x = 0, y = 0, i = 0, cmd = "";
  const num = () => parseFloat(t[i++]);
  while (i < t.length) {
    if (/[MLCQZ]/.test(t[i])) cmd = t[i++];
    if (cmd === "M") { x = num(); y = num(); cur = [[x, y]]; subs.push(cur); cmd = "L"; }
    else if (cmd === "L") { const nx = num(), ny = num(); for (let k = 1; k <= n; k++) cur.push([lerp(x, nx, k / n), lerp(y, ny, k / n)]); x = nx; y = ny; }
    else if (cmd === "C") { const a = num(), b = num(), c = num(), e = num(), nx = num(), ny = num(); for (let k = 1; k <= n; k++) { const s = k / n, u = 1 - s; cur.push([u * u * u * x + 3 * u * u * s * a + 3 * u * s * s * c + s * s * s * nx, u * u * u * y + 3 * u * u * s * b + 3 * u * s * s * e + s * s * s * ny]); } x = nx; y = ny; }
    else if (cmd === "Q") { const a = num(), b = num(), nx = num(), ny = num(); for (let k = 1; k <= n; k++) { const s = k / n, u = 1 - s; cur.push([u * u * x + 2 * u * s * a + s * s * nx, u * u * y + 2 * u * s * b + s * s * ny]); } x = nx; y = ny; }
    else if (cmd === "Z") { if (cur.length) { const [sx, sy] = cur[0]; for (let k = 1; k <= 4; k++) cur.push([lerp(x, sx, k / 4), lerp(y, sy, k / 4)]); x = sx; y = sy; } cmd = ""; }
  }
  return subs;
}

// tapered ink stroke: thin at the ends, heavy in the middle (o.a / o.b = taper lengths as a fraction)
export function ink(ctx, d, w, o = {}) {
  const a = o.a ?? 0.25, b = o.b ?? 0.25, min = o.min ?? 0.08;
  ctx.fillStyle = o.col || "#2A1620";
  for (const pts of sample(d)) {
    if (pts.length < 2) continue;
    const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = len[len.length - 1] || 1, left = [], right = [];
    for (let i = 0; i < pts.length; i++) {
      const s = len[i] / L, k = Math.min(1, a ? s / a : 1, b ? (1 - s) / b : 1);
      const wi = w * (min + (1 - min) * Math.sin(clamp(k) * Math.PI / 2)) / 2;
      const p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)];
      let nx = -(q[1] - p[1]), ny = q[0] - p[0]; const m = Math.hypot(nx, ny) || 1; nx /= m; ny /= m;
      left.push([pts[i][0] + nx * wi, pts[i][1] + ny * wi]); right.push([pts[i][0] - nx * wi, pts[i][1] - ny * wi]);
    }
    ctx.beginPath(); ctx.moveTo(left[0][0], left[0][1]);
    for (const p of left) ctx.lineTo(p[0], p[1]);
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
    ctx.closePath(); ctx.fill();
  }
}

// cel paint: flat base, hard-edged shadow / light shapes clipped inside, then the outline
export function cel(ctx, d, base, o = {}) {
  const p = path(d);
  ctx.fillStyle = base; ctx.fill(p);
  if (o.tones) { ctx.save(); ctx.clip(p); for (const [sd, col] of o.tones) { ctx.fillStyle = col; ctx.fill(path(sd)); } ctx.restore(); }
  if (o.deco) { ctx.save(); ctx.clip(p); o.deco(ctx); ctx.restore(); }
  if (o.line !== null && o.lw !== 0) {
    ctx.strokeStyle = o.line || "#2A1620"; ctx.lineWidth = o.lw ?? 3.2; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(p);
  }
  return p;
}
export function fill(ctx, d, col) { ctx.fillStyle = col; ctx.fill(path(d)); }
export function stroke(ctx, d, col, lw) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(path(d)); }

export function lin(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); for (const [s, c] of stops) g.addColorStop(s, c); return g; }
export function radial(ctx, x, y, r0, r1, stops) { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); for (const [s, c] of stops) g.addColorStop(s, c); return g; }
export function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }
export function mix(h1, h2, t) { const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16); const c = s => Math.round(lerp((a >> s) & 255, (b >> s) & 255, t)); return "#" + ((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, "0"); }

// ---------- gouache background paint ----------
// soft, short brush dabs of nearby colours, clipped to the shape: this is what separates BG paint from flat cels
export function dabs(ctx, d, cols, o = {}) {
  const r = rng(o.seed ?? 7), [x, y, w, h] = o.box, n = o.n ?? 220;
  ctx.save(); if (d) ctx.clip(path(d));
  for (let i = 0; i < n; i++) {
    const cx = x + r() * w, cy = y + r() * h, len = (o.len ?? 60) * (0.5 + r()), th = (o.th ?? 16) * (0.5 + r());
    const ang = (o.ang ?? 0) + (r() - 0.5) * (o.jit ?? 0.5);
    ctx.globalAlpha = (o.alpha ?? 0.18) * (0.4 + r() * 0.9);
    ctx.fillStyle = cols[(r() * cols.length) | 0];
    ctx.beginPath(); ctx.ellipse(cx, cy, len / 2, th / 2, ang, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
// soft airbrush blob
export function puff(ctx, x, y, r, col, a = 1) { ctx.fillStyle = radial(ctx, x, y, 0, r, [[0, rgba(col, a)], [1, rgba(col, 0)]]); ctx.fillRect(x - r, y - r, r * 2, r * 2); }

// ---------- character layer helpers ----------
// tint: multiply a lighting colour over the drawn pixels only
export function tint(layer, col, alpha = 1, mode = "multiply") {
  const c = layer.getContext("2d"), [keep, k] = scratch("tintkeep", layer.width, layer.height); k.drawImage(layer, 0, 0);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = mode; c.globalAlpha = alpha; c.fillStyle = col; c.fillRect(0, 0, layer.width, layer.height);
  c.globalAlpha = 1; c.globalCompositeOperation = "destination-in"; c.drawImage(keep, 0, 0); c.restore();
}
// rim light: the sliver of the silhouette that faces (dx,dy), filled with the back-light colour
export function rim(layer, col, dx, dy, alpha = 0.9) {
  const [m, mc] = scratch("rimmask", layer.width, layer.height);
  mc.drawImage(layer, 0, 0); mc.globalCompositeOperation = "destination-out"; mc.drawImage(layer, -dx, -dy);
  mc.globalCompositeOperation = "source-in"; mc.fillStyle = col; mc.fillRect(0, 0, m.width, m.height);
  const c = layer.getContext("2d"); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-atop"; c.globalAlpha = alpha; c.drawImage(m, 0, 0); c.restore();
}
