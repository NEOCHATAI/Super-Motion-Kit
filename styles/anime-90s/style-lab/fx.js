// fx.js - the 90s tricks: speed lines, lens glints and flares, impact frames, diffusion glow, grain, gate weave, titles.
import { canvas, scratch, oval, poly, sp, fill, stroke, cel, rng, rgba, lin, radial, puff, clamp, W, H } from "./cel.js";

// concentration lines bursting from the edges toward (cx,cy)
export function burst(c, cx, cy, o = {}) {
  const r = rng(o.seed ?? 4), n = o.n ?? 150, R = o.R ?? 1500;
  c.save(); c.fillStyle = o.col ?? "#FFFFFF";
  for (let i = 0; i < n; i++) {
    const a = (i + r() * 0.8) / n * Math.PI * 2, r0 = (o.inner ?? 420) * (0.8 + r() * 0.7), wd = (o.wide ?? 0.016) * (0.25 + r());
    c.globalAlpha = (o.alpha ?? 0.9) * (0.45 + r() * 0.55);
    c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    c.lineTo(cx + Math.cos(a - wd) * R, cy + Math.sin(a - wd) * R); c.lineTo(cx + Math.cos(a + wd) * R, cy + Math.sin(a + wd) * R); c.fill();
  }
  c.restore();
}
// parallel streaks for fast travel (angle in radians)
export function streaks(c, ang, o = {}) {
  const r = rng(o.seed ?? 9), n = o.n ?? 90;
  c.save(); c.translate(W / 2, H / 2); c.rotate(ang); c.fillStyle = o.col ?? "#FFFFFF";
  for (let i = 0; i < n; i++) {
    const y = (r() - 0.5) * 2300, x = (r() - 0.5) * 2400, len = 300 + r() * 900, th = 2 + r() * (o.th ?? 9);
    if (o.clear && Math.abs(y) < o.clear && r() < 0.85) continue;
    c.globalAlpha = (o.alpha ?? 0.8) * (0.35 + r() * 0.65);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y - th / 2); c.lineTo(x + len, y + th / 2); c.fill();
  }
  c.restore();
}

// four-point lens glint
export function glint(c, x, y, r, a = 1, col = "#FFFFFF") {
  c.save(); c.globalCompositeOperation = "screen"; c.globalAlpha = a;
  puff(c, x, y, r * 0.75, "#BFE6FF", 0.85);
  for (const [ang, len, th] of [[0, 1.5, 0.07], [Math.PI / 2, 1.05, 0.07], [Math.PI / 4, 0.5, 0.045], [-Math.PI / 4, 0.5, 0.045]]) {
    c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = col;
    c.beginPath(); c.moveTo(-r * len, 0); c.lineTo(0, -r * th); c.lineTo(r * len, 0); c.lineTo(0, r * th); c.fill(); c.restore();
  }
  fill(c, oval(x, y, r * 0.14, r * 0.14), "#FFFFFF");
  c.restore();
}
// sun flare: hexagon ghosts marching across the lens
export function flare(c, sx, sy, a = 1) {
  const ex = W - sx, ey = H * 0.85 - sy * 0.3;
  c.save(); c.globalCompositeOperation = "screen";
  puff(c, sx, sy, 460, "#FFD08A", 0.8 * a); puff(c, sx, sy, 130, "#FFFFFF", 0.9 * a);
  for (const [t, r, col, al] of [[0.28, 46, "#8FE0FF", 0.2], [0.42, 22, "#FFB070", 0.34], [0.6, 84, "#C79BFF", 0.14], [0.76, 34, "#9CFFC8", 0.2], [0.98, 120, "#FF9AA8", 0.1]]) {
    const x = sx + (ex - sx) * t, y = sy + (ey - sy) * t, pts = [];
    for (let i = 0; i < 6; i++) pts.push([x + Math.cos(i * Math.PI / 3 + 0.4) * r, y + Math.sin(i * Math.PI / 3 + 0.4) * r]);
    c.fillStyle = rgba(col, al * a); c.fill(new Path2D(poly(pts))); c.strokeStyle = rgba(col, al * a * 1.4); c.lineWidth = 2.5; c.stroke(new Path2D(poly(pts)));
  }
  c.restore();
}
export function sparkles(c, pts, a = 1) { for (const [x, y, r] of pts) glint(c, x, y, r, a); }

// power-up aura: jagged tongues of light around a centre line
export function aura(c, cx, by, w, h, cols, seed = 3) {
  const r = rng(seed);
  c.save();
  cols.forEach((col, k) => {
    const s = 1 - k * 0.2, pts = [[cx - w * s * 0.5, by]];
    const n = 9;
    for (let i = 1; i < n; i++) {
      const t = i / n, x = cx + (t - 0.5) * w * s * (1.05 + Math.sin(t * Math.PI) * 0.25), y = by - Math.pow(Math.sin(t * Math.PI), 0.65) * h * s;
      pts.push([x - w * 0.05, y + h * 0.12 * r()], [x + (t - 0.5) * w * 0.12, y - h * (0.09 + r() * 0.14), 1]);
    }
    pts.push([cx + w * s * 0.5, by]);
    fill(c, sp(pts), col);
  });
  c.restore();
}

// impact frame: crush the picture to ink / paper / one spot colour
export function impact(ctx, o = {}) {
  const cv = ctx.canvas, img = ctx.getImageData(0, 0, cv.width, cv.height), d = img.data;
  const A = o.dark ?? [24, 8, 30], B = o.light ?? [255, 248, 232], S = o.spot ?? [232, 52, 60], lo = o.lo ?? 96, hi = o.hi ?? 168;
  for (let i = 0; i < d.length; i += 4) {
    const L = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
    let col = L < lo ? A : L > hi ? B : S;
    if (o.invert) col = col === A ? B : col === B ? A : S;
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2];
  }
  ctx.putImageData(img, 0, 0);
}

// 90s diffusion filter: the highlights bleed a soft glow
export function bloom(ctx, amount = 0.4, radius = 9) {
  const [s, sc] = scratch("bloom", W / 4, H / 4);
  sc.filter = `brightness(0.82) contrast(1.9) blur(${radius}px)`; sc.drawImage(ctx.canvas, 0, 0, W / 4, H / 4);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "screen"; ctx.globalAlpha = amount; ctx.drawImage(s, 0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore();
}

let tiles = null;
function grainTiles() {
  if (tiles) return tiles; tiles = [];
  for (let k = 0; k < 4; k++) {
    const [t, tc] = canvas(540, 540), img = tc.createImageData(540, 540), r = rng(900 + k);
    for (let i = 0; i < img.data.length; i += 4) { const v = 128 + (r() + r() - 1) * 108; img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255; }
    tc.putImageData(img, 0, 0); tiles.push(t);
  }
  return tiles;
}
export function grain(ctx, frame = 0, a = 0.2) {
  const T = grainTiles()[frame % 4], r = rng(frame * 17 + 3), ox = -(r() * 400), oy = -(r() * 400);
  ctx.save(); ctx.globalCompositeOperation = "overlay"; ctx.globalAlpha = a;
  for (let x = ox; x < W; x += 1080) for (let y = oy; y < H; y += 1080) ctx.drawImage(T, x, y, 1080, 1080);
  ctx.restore();
}
export function vignette(ctx, a = 0.34) {
  ctx.save(); ctx.fillStyle = radial(ctx, W / 2, H * 0.46, H * 0.28, H * 0.7, [[0, "rgba(30,6,40,0)"], [1, `rgba(30,6,40,${a})`]]); ctx.fillRect(0, 0, W, H); ctx.restore();
}
// gate weave: the whole picture drifts a hair in the projector
export function weave(frame) { const r = rng((frame >> 1) * 53 + 11); return [(r() - 0.5) * 3.2, (r() - 0.5) * 2.6]; }
export function post(ctx, o = {}) {
  bloom(ctx, o.bloom ?? 0.32); vignette(ctx, o.vig ?? 0.3); grain(ctx, o.frame ?? 0, o.grain ?? 0.22);
}

// ---------- on-screen type (native heavy grotesk, safe zone x 110-970, y 300-1250) ----------
export const FONT = "'Archivo Black'";
export const textBoxes = [];
export function record(c, text, x, y, size, pad, skew = 0, rot = 0) {
  // x, y are in the context's own coordinates; the box is stored in 1080x1920 screen coordinates
  const w = c.measureText(text).width / 2 + pad + skew, top = y - size * 0.76 - pad, bot = y + size * 0.1 + pad, dy = Math.abs(Math.sin(rot)) * w;
  const m = c.getTransform(), s = c.canvas.width / W, P = (px, py) => [(m.a * px + m.c * py + m.e) / s, (m.b * px + m.d * py + m.f) / s];
  const pts = [P(x - w, top - dy), P(x + w, top - dy), P(x + w, bot + dy), P(x - w, bot + dy)], xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  textBoxes.push({ text, x0: Math.round(Math.min(...xs)), x1: Math.round(Math.max(...xs)), y0: Math.round(Math.min(...ys)), y1: Math.round(Math.max(...ys)) });
}
export function title(c, lines, o = {}) {
  const x = o.x ?? 540, size = o.size ?? 78; let y = o.y ?? 400;
  c.save(); c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
  lines.forEach((ln, i) => {
    const [text, col, sz = size] = Array.isArray(ln) ? ln : [ln, o.col ?? "#FFF8EC", size];
    if (i) y += sz * (o.lh ?? 1.16);
    c.font = `${sz}px ${FONT}`;
    record(c, text, x, y, sz, sz * 0.12);
    c.lineWidth = sz * 0.24; c.strokeStyle = o.edge ?? "#2B141C"; c.strokeText(text, x, y + sz * 0.07);
    c.strokeText(text, x, y); c.fillStyle = col ?? "#FFF8EC"; c.fillText(text, x, y);
  });
  c.restore();
}
// tilted shout lettering for impacts
export function shoutText(c, text, x, y, size, o = {}) {
  c.save(); c.translate(x, y); c.rotate(o.rot ?? -0.1); c.transform(1, 0, -0.14, 1, 0, 0);
  c.font = `${size}px ${FONT}`; c.textAlign = "center"; c.lineJoin = "miter"; c.miterLimit = 2;
  record(c, text, 0, 0, size, size * 0.17, size * 0.07);
  c.lineWidth = size * 0.34; c.strokeStyle = "#2B141C"; c.strokeText(text, size * 0.06, size * 0.08); c.strokeText(text, 0, 0);
  c.lineWidth = size * 0.14; c.strokeStyle = o.rim ?? "#FFF8EC"; c.strokeText(text, 0, 0);
  c.fillStyle = lin(c, 0, -size * 0.8, 0, 0, [[0, o.top ?? "#FFD23F"], [0.55, o.top ?? "#FFD23F"], [0.56, o.bot ?? "#F2542D"], [1, o.bot ?? "#F2542D"]]); c.fillText(text, 0, 0);
  c.restore();
}
export const textWidth = (c, text, size) => { c.save(); c.font = `${size}px ${FONT}`; const w = c.measureText(text).width; c.restore(); return w; };

// quoted dialogue as a yellow fan-sub, kept inside the safe zone
export function subtitle(c, lines, y = 1200, size = 50) {
  c.save(); c.textAlign = "center"; c.lineJoin = "round"; c.font = `${size}px ${FONT}`;
  lines.forEach((t, i) => { const yy = y + i * size * 1.22; record(c, t, 540, yy, size, size * 0.12); c.lineWidth = size * 0.24; c.strokeStyle = "#17080F"; c.strokeText(t, 543, yy + 4); c.strokeText(t, 540, yy); c.fillStyle = "#FFE45C"; c.fillText(t, 540, yy); });
  c.restore();
}
