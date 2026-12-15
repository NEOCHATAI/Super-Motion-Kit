/* Retro story rig: a deterministic 2.5D scene engine for 1080x1920 canvas.
   Shots own a camera (keyframes: zoom, pan, roll). Layers sit at a depth (parallax), pictures can be focus-pulled.
   Transitions are driven by an object or a pattern (slit, slats, whip, zoom), not by a generic fade.
   Captions are systems (serif words, ribbon, neon, stairs, floating words, 3D title, eroded date). */
'use strict';
const W = 1080, H = 1920, FPS = 60;
const IMG = {};
let ctx, T = 0, WORDS = [], CAM = { z: 1, x: 0, y: 0, r: 0 };

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const E = {
  lin: u => u,
  inCubic: u => u * u * u,
  outCubic: u => 1 - Math.pow(1 - u, 3),
  outQuart: u => 1 - Math.pow(1 - u, 4),
  outQuint: u => 1 - Math.pow(1 - u, 5),
  inOut: u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  inExpo: u => (u <= 0 ? 0 : Math.pow(2, 9 * (u - 1))),
  outExpo: u => (u >= 1 ? 1 : 1 - Math.pow(2, -9 * u)),
  outBack: u => 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2),
};
const P = (t0, d) => clamp((T - t0) / d);
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- camera ---------- */
// keys: [{t (seconds from shot start), z, x, y, r, e}] - e = easing used to arrive at that key
function camAt(sh) {
  const k = sh.cam || [{ t: 0, z: 1.1 }, { t: 99, z: 1.2 }];
  const lt = T - sh.t0;
  let a = k[0], b = k[k.length - 1];
  for (let i = 1; i < k.length; i++) if (lt < k[i].t) { a = k[i - 1]; b = k[i]; break; }
  if (lt >= k[k.length - 1].t) a = b;
  const span = Math.max(1e-6, b.t - a.t), u = a === b ? 1 : clamp((lt - a.t) / span);
  const e = (E[b.e || 'inOut'] || E.inOut)(u);
  const f = (n, d) => lerp(a[n] === undefined ? d : a[n], b[n] === undefined ? d : b[n], e);
  return { z: f('z', 1), x: f('x', 0), y: f('y', 0), r: f('r', 0) };
}
// a layer at depth d: 1 = on the glass, 0.5 = far; parallax comes from d times the camera move
function L(d, fn, o = {}) {
  ctx.save();
  const c = CAM, z = 1 + (c.z - 1) * d;
  ctx.translate(W / 2 + c.x * d, H / 2 + c.y * d);
  ctx.rotate(c.r * (o.roll === undefined ? 1 : o.roll) * Math.PI / 180);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -H / 2);
  fn();
  ctx.restore();
}
function fx(o) {
  const f = [];
  if (o.blur > 0.4) f.push(`blur(${o.blur.toFixed(1)}px)`);
  if (o.gray) f.push(`grayscale(${o.gray})`);
  if (o.bright !== undefined) f.push(`brightness(${o.bright})`);
  if (o.sat !== undefined) f.push(`saturate(${o.sat})`);
  if (o.sepia) f.push(`sepia(${o.sepia})`);
  return f.length ? f.join(' ') : 'none';
}
// focus pull: starts soft, sharpens
const pull = (t0, d, px) => px * (1 - E.outCubic(P(t0, d)));
const defocus = (t0, d, px) => px * E.inCubic(P(t0, d));

/* ---------- pictures ---------- */
function plate(name, o = {}) {
  const im = IMG[name];
  if (!im) throw new Error('missing plate ' + name);
  const k = o.k || 1.25;
  const cover = Math.max(W / im.width, H / im.height) * k;
  const w = im.width * cover, h = im.height * cover;
  // keep the picture covering the frame whatever the focus point (camera moves add a little margin)
  const mx = Math.min(0.5, (W / 2) * 1.08 / w), my = Math.min(0.5, (H / 2) * 1.08 / h);
  const fx0 = clamp(o.fx === undefined ? 0.5 : o.fx, mx, 1 - mx), fy0 = clamp(o.fy === undefined ? 0.5 : o.fy, my, 1 - my);
  ctx.save();
  ctx.filter = fx(o);
  ctx.globalAlpha *= o.a === undefined ? 1 : o.a;
  ctx.drawImage(im, W / 2 - w * fx0 + (o.dx || 0), H / 2 - h * fy0 + (o.dy || 0), w, h);
  if (o.dim) { ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.fillStyle = o.dim; ctx.fillRect(-300, -300, W + 600, H + 600); }
  ctx.restore();
}
function el(name, o) {
  const im = IMG[name];
  if (!im) throw new Error('missing image ' + name);
  const a = o.a === undefined ? 1 : o.a;
  if (a <= 0.002) return;
  const w = o.w !== undefined ? o.w : im.width * (o.h / im.height);
  const h = w * im.height / im.width;
  const s = o.s === undefined ? 1 : o.s;
  if (s <= 0.002) return;
  ctx.save();
  ctx.filter = fx(o);
  ctx.globalAlpha *= a;
  ctx.translate(o.x, o.y);
  ctx.rotate((o.r || 0) * Math.PI / 180);
  ctx.scale(s * (o.flip ? -1 : 1) * (o.sx === undefined ? 1 : o.sx), s * (o.sy === undefined ? 1 : o.sy));
  if (o.sh) {
    ctx.shadowColor = `rgba(8,5,2,${o.sha === undefined ? 0.5 : o.sha})`;
    ctx.shadowBlur = o.sh; ctx.shadowOffsetX = o.sh * 0.3; ctx.shadowOffsetY = o.sh * 0.55;
  }
  const ax = o.ax === undefined ? 0.5 : o.ax, ay = o.ay === undefined ? 0.5 : o.ay;
  ctx.drawImage(im, -w * ax, -h * ay, w, h);
  ctx.restore();
}
// an object that slides in from off-frame along a line, with a settle; returns the pose
function slideIn(t0, from, to, d = 0.5, e = 'outQuart') {
  const u = (E[e] || E.outQuart)(P(t0, d));
  return { x: lerp(from[0], to[0], u), y: lerp(from[1], to[1], u), u };
}

/* ---------- paper and light ---------- */
function grid(color, step, a, ox = 0, oy = 0) {
  ctx.save(); ctx.strokeStyle = color; ctx.globalAlpha *= a; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = ((ox % step) + step) % step - step; x < W + step; x += step) { ctx.moveTo(x, -50); ctx.lineTo(x, H + 50); }
  for (let y = ((oy % step) + step) % step - step; y < H + step; y += step) { ctx.moveTo(-50, y); ctx.lineTo(W + 50, y); }
  ctx.stroke(); ctx.restore();
}
function paperBg(c0, c1, o = {}) {
  const g = ctx.createLinearGradient(0, 0, W * 0.9, H);
  g.addColorStop(0, c0); g.addColorStop(1, c1);
  ctx.fillStyle = g; ctx.fillRect(-300, -300, W + 600, H + 600);
  if (o.grid) grid(o.gridColor || 'rgba(60,40,20,.22)', o.step || 64, 1, o.ox || 0, o.oy || 0);
  if (o.streaks) streaks(o.streaks);
}
// soft diagonal bands of light, drifting
function streaks(a = 0.28) {
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.rotate(-0.42);
  for (let i = 0; i < 4; i++) {
    const y = -400 + i * 520 + Math.sin(T * 0.35 + i * 2) * 60, h = 170 + hash(i + 3) * 180;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(255,214,150,0)'); g.addColorStop(0.5, `rgba(255,214,150,${a})`); g.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = g; ctx.fillRect(-1600, y, 3600, h);
  }
  ctx.restore();
}
function lightRays(cx, cy, a = 0.3, n = 9, spread = 1.1, len = 1500) {
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) {
    const ang = Math.PI / 2 + (i / (n - 1) - 0.5) * spread + Math.sin(T * 0.5 + i) * 0.02;
    const g = ctx.createLinearGradient(cx, cy, cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
    g.addColorStop(0, `rgba(255,236,200,${a})`); g.addColorStop(1, 'rgba(255,236,200,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 8, cy);
    ctx.lineTo(cx + Math.cos(ang - 0.045) * len, cy + Math.sin(ang - 0.045) * len);
    ctx.lineTo(cx + Math.cos(ang + 0.045) * len, cy + Math.sin(ang + 0.045) * len);
    ctx.lineTo(cx + 8, cy); ctx.fill();
  }
  ctx.restore();
}
function fog(t0, t1, color = '90,120,92', amt = 0.5) {
  if (T < t0 || T > t1) return;
  const u = (T - t0) / (t1 - t0), a = Math.sin(u * Math.PI);
  for (let i = 0; i < 9; i++) {
    const x = ((hash(i + 1) * 1.6 - 0.3) * W + u * (i % 2 ? 380 : -300) + W) % (W * 1.4) - 150;
    const y = 300 + hash(i + 30) * 1300 + Math.sin(T * 0.8 + i) * 40, r = 300 + hash(i + 50) * 260;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${color},${amt * a})`); g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
}

/* ---------- type ---------- */
const FAM = { pf: 'PF', pfi: 'PFI', anton: 'Anton', elite: 'Elite' };
const fnt = (f, size, wt) => `${wt || 400} ${size}px ${FAM[f] || f}`;

// the base: one string, blurs in (soft to sharp), rises a hair, optional glow
function type(str, o) {
  const t0 = o.t === undefined ? -10 : o.t, u = P(t0, o.d || 0.28);
  if (u <= 0) return;
  const out = o.out === undefined ? 1 : 1 - E.inCubic(P(o.out, 0.16));
  if (out <= 0.003) return;
  ctx.save();
  ctx.font = fnt(o.f || 'pfi', o.size, o.wt);
  let size = o.size;
  if (o.max) { const m = ctx.measureText(str).width; if (m > o.max) { size = o.size * o.max / m; ctx.font = fnt(o.f || 'pfi', size, o.wt); } }
  ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
  ctx.translate(o.x, o.y + (1 - E.outCubic(u)) * (o.rise === undefined ? 18 : o.rise));
  ctx.rotate((o.r || 0) * Math.PI / 180);
  if (o.skew) ctx.transform(1, 0, o.skew, 1, 0, 0);
  const s = o.pop ? lerp(o.pop, 1, E.outBack(u)) : 1;
  ctx.scale(s, s);
  ctx.globalAlpha *= clamp(u * 2.4) * out;
  ctx.filter = fx({ blur: (1 - E.outCubic(u)) * (o.softness === undefined ? 14 : o.softness) + (o.blur || 0) });
  if (o.glow) {
    ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowBlur || 42; ctx.fillStyle = o.color || '#fff';
    ctx.fillText(str, 0, 0); ctx.fillText(str, 0, 0);
    ctx.shadowBlur = 0;
  } else {
    ctx.shadowColor = o.shadowColor || 'rgba(0,0,0,.55)'; ctx.shadowBlur = o.shadow === undefined ? 14 : o.shadow; ctx.shadowOffsetY = 4;
  }
  if (o.stroke) { ctx.lineWidth = o.stroke; ctx.strokeStyle = o.strokeColor || '#000'; ctx.lineJoin = 'round'; ctx.strokeText(str, 0, 0); ctx.shadowColor = 'transparent'; }
  ctx.fillStyle = o.color || '#f6efe0';
  ctx.fillText(str, 0, 0);
  ctx.restore();
}

// the narration, one spoken word at a time
function wordsIn(a, b) { return WORDS.filter(w => w.s >= a - 0.02 && w.s < b); }
function serifWords(a, b, o = {}) {
  // very short words ("a", "the", "Not") ride with the word after them so each phrase can be read
  const raw = wordsIn(a, b), ws = [];
  for (let i = 0; i < raw.length; i++) {
    const w = raw[i], nx = raw[i + 1];
    if (nx && w.e - w.s < 0.2 && nx.s - w.e < 0.2) { ws.push({ w: w.w + ' ' + nx.w, s: w.s, e: nx.e }); i++; } else ws.push(w);
  }
  for (let i = 0; i < ws.length; i++) {
    const w = ws[i], next = ws[i + 1], end = next ? next.s - 0.21 : Math.max(w.e + 0.35, b - 0.08);
    if (T < w.s - 0.1 || T > end + 0.25) continue;
    type(w.w, { x: o.x === undefined ? 540 : o.x, y: o.y === undefined ? 1480 : o.y, size: o.size || 66,
      color: o.color || '#f7f0e2', t: w.s - 0.05, d: 0.2, out: end, shadow: 18, softness: 12, rise: 10, max: 960, wt: o.wt });
  }
}
// words step down a diagonal and stay, like a staircase
function stair(a, b, o) {
  wordsIn(a, b).forEach((w, i) => type(w.w, { x: o.x0 + i * o.dx, y: o.y0 + i * o.dy, size: (o.size || 62) * (1 + 0.04 * Math.sin(i * 1.7)), t: w.s - 0.1, d: 0.26, r: o.r || 0,
    color: o.color || '#f7f0e2', out: o.out, shadow: 18, softness: 12, rise: 8 }));
}
// red tape band across the picture; the sentence scrolls as it is spoken, newest word at the right
function ribbon(a, b, o = {}) {
  const ws = wordsIn(a, b), start = ws.length ? ws[0].s : a;
  if (T < start - 0.1) return;
  const u = E.outCubic(P(start - 0.1, 0.35)), y = (o.y || 330) + (1 - u) * -240, hgt = o.h || 124;
  ctx.save(); ctx.translate(W / 2, y); ctx.rotate((o.r === undefined ? -2.2 : o.r) * Math.PI / 180);
  ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12;
  const g = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2); g.addColorStop(0, '#e8374a'); g.addColorStop(1, '#c21f38');
  ctx.fillStyle = g; ctx.fillRect(-W, -hgt / 2, 2 * W, hgt);
  ctx.shadowColor = 'transparent'; ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(-W, -hgt / 2, 2 * W, 6);
  ctx.beginPath(); ctx.rect(-W / 2, -hgt, W, hgt * 2); ctx.clip();
  ctx.font = fnt('pfi', o.size || 66, 500); ctx.textBaseline = 'middle'; ctx.fillStyle = '#17110d';
  let text = '';
  const shown = ws.filter(w => T >= w.s - 0.05);
  text = shown.map(w => w.w).join('   ');
  const tw = ctx.measureText(text).width, right = W / 2 - 70;
  ctx.textAlign = 'left';
  let x = Math.min(-W / 2 + 70, right - tw);
  for (const w of shown) {
    const k = clamp((T - w.s + 0.05) / 0.18);
    ctx.globalAlpha = k; ctx.fillText(w.w, x, 4 + (1 - k) * 10);
    x += ctx.measureText(w.w + '   ').width;
  }
  ctx.restore();
}
// typed neon lines, each its own colour
function neon(lines, o = {}) {
  for (const ln of lines) {
    const u = P(ln.t, ln.d || 0.45);
    if (u <= 0) continue;
    const str = ln.txt.slice(0, Math.ceil(ln.txt.length * u));
    ctx.save();
    ctx.font = fnt('anton', ln.size || 92); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let size = ln.size || 92; const m = ctx.measureText(ln.txt).width;
    if (m > (o.max || 860)) { size *= (o.max || 860) / m; ctx.font = fnt('anton', size); }
    const full = ctx.measureText(ln.txt).width, part = ctx.measureText(str).width;
    ctx.textAlign = 'left';
    ctx.translate(ln.x - full / 2, ln.y);
    ctx.shadowColor = ln.color; ctx.shadowBlur = 36; ctx.fillStyle = ln.color; ctx.fillText(str, 0, 0);
    ctx.shadowBlur = 8; ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.35; ctx.fillText(str, 0, 0);
    ctx.restore();
  }
}
// bold date that arrives chewed up and cleans up
function dateText(str, o) {
  const u = P(o.t, 0.5);
  if (u <= 0) return;
  if (!dateText.c) { dateText.c = document.createElement('canvas'); dateText.c.width = W; dateText.c.height = 520; }
  const c = dateText.c, g = c.getContext('2d');
  g.clearRect(0, 0, W, 520);
  g.font = fnt('anton', o.size || 300); g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = o.size || 300; const m = g.measureText(str).width; if (m > (o.max || 960)) { size *= (o.max || 960) / m; g.font = fnt('anton', size); }
  g.save(); g.translate(W / 2, 260); g.transform(1, 0, o.skew === undefined ? -0.16 : o.skew, 1, 0, 0); g.fillStyle = o.color || '#f7f1e4'; g.fillText(str, 0, 0); g.restore();
  g.globalCompositeOperation = 'destination-out';
  const n = Math.floor(520 * Math.pow(1 - E.outCubic(u), 1.4));
  for (let i = 0; i < n; i++) { const r = 4 + hash(i * 3 + 1) * 12; g.beginPath(); g.ellipse(hash(i) * W, 130 + hash(i + 700) * 260, r * 2.2, r, hash(i + 5) * 3, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.globalAlpha *= clamp(u * 4) * (o.out === undefined ? 1 : 1 - E.inCubic(P(o.out, 0.2)));
  ctx.translate(o.x === undefined ? 0 : o.x - W / 2, (o.y === undefined ? 600 : o.y) - 260); ctx.rotate((o.r || 0) * Math.PI / 180);
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
  ctx.drawImage(c, 0, 0); ctx.restore();
}
// red extruded letters that pop in one by one and throw a shadow on the wall
function extrude(str, o) {
  ctx.save();
  const size = o.size || 200;
  ctx.font = fnt('anton', size); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const tw = ctx.measureText(str).width, depth = o.depth || 22;
  let x = o.x - tw / 2;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i], cw = ctx.measureText(ch).width, u = P(o.t + i * 0.075, 0.2);
    if (u > 0 && ch !== ' ') {
      const s = lerp(1.7, 1, E.outCubic(u));
      ctx.save(); ctx.translate(x + cw / 2, o.y); ctx.scale(s, s); ctx.globalAlpha *= clamp(u * 3);
      ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetX = 50; ctx.shadowOffsetY = 60;
      ctx.fillStyle = '#4a0d12';
      for (let k = depth; k >= 1; k--) { ctx.fillText(ch, -cw / 2 + k * 0.5, k * 0.85); ctx.shadowColor = 'transparent'; }
      const g = ctx.createLinearGradient(0, -size * 0.5, 0, size * 0.5); g.addColorStop(0, '#ff4a3c'); g.addColorStop(1, '#c4161f');
      ctx.fillStyle = g; ctx.fillText(ch, -cw / 2, 0);
      ctx.restore();
    }
    x += cw;
  }
  ctx.restore();
}
// a printed photo card on paper
function polaroid(name, label, o) {
  const im = IMG[name];
  const u = P(o.t, 0.6);
  if (u <= 0) return;
  const w = o.w || 520, h = w * 1.14;
  const spin = o.spin ? o.spin(T) : 0;                 // degrees about the vertical axis (flip)
  const sx = Math.abs(Math.cos(spin * Math.PI / 180));
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate((o.r || 0) * Math.PI / 180); ctx.scale(Math.max(0.02, sx) * (o.s || 1), o.s || 1);
  ctx.filter = fx({ blur: o.blur || 0 });
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 22; ctx.shadowOffsetX = 10;
  ctx.fillStyle = '#f2efe8'; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.shadowColor = 'transparent';
  const iw = w - 44, ih = h - 130, ix = -w / 2 + 22, iy = -h / 2 + 22;
  ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip();
  const k = Math.max(iw / im.width, ih / im.height); ctx.filter = fx({ blur: o.blur || 0, gray: o.gray === undefined ? 1 : o.gray, sepia: o.sepia });
  ctx.drawImage(im, ix + iw / 2 - im.width * k / 2, iy + ih / 2 - im.height * k / 2, im.width * k, im.height * k);
  ctx.restore();
  ctx.filter = 'none'; ctx.fillStyle = '#17110d'; ctx.font = fnt('anton', 54); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, h / 2 - 50);
  ctx.restore();
}
function stamp(name, o) {
  const u = P(o.t, 0.2); if (u <= 0) return;
  el(name, { x: o.x, y: o.y, w: o.w, r: o.r || 0, s: lerp(2.6, 1, E.outExpo(u)), a: clamp(u * 4) * (o.a === undefined ? 1 : o.a), sh: 10, sha: 0.35 });
}
function strokeLine(pts, o) {
  const u = E.outCubic(P(o.t, o.d || 0.45)); if (u <= 0) return;
  let len = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); len += l; }
  let left = len * u;
  ctx.save(); ctx.lineWidth = o.w || 14; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = o.color || '#c4161f';
  if (o.dash) ctx.setLineDash(o.dash);
  ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  let end = pts[0], prev = pts[0];
  for (let i = 1; i < pts.length && left > 0; i++) {
    const k = clamp(left / seg[i - 1]); prev = pts[i - 1];
    end = [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]; ctx.lineTo(end[0], end[1]); left -= seg[i - 1];
  }
  ctx.stroke();
  if (o.head && u > 0.7) { const ang = Math.atan2(end[1] - prev[1], end[0] - prev[0]); ctx.setLineDash([]); ctx.beginPath();
    for (const d of [2.6, -2.6]) { ctx.moveTo(end[0], end[1]); ctx.lineTo(end[0] + Math.cos(ang + d) * 46, end[1] + Math.sin(ang + d) * 46); } ctx.stroke(); }
  ctx.restore();
}
function credit(str) {
  ctx.save(); ctx.font = fnt('elite', 21); ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  const w = Math.min(ctx.measureText(str).width, 940);
  ctx.fillStyle = 'rgba(8,6,4,.58)'; ctx.fillRect(1062 - w - 12, 1862, w + 24, 32);
  ctx.fillStyle = '#efe8d6'; ctx.fillText(str, 1062, 1886, 940); ctx.restore();
}

/* ---------- transitions ---------- */
// kinds: slit (next shot opens through a widening vertical slit), slats (planks shut and open), whip (camera whip),
//        zoom (fly through), flash, cut
const TRANS = [];            // {t, d, kind, dir, color}
let SHOTS = [], BUFA, BUFB;
function drawShot(sh, c) {
  const prev = ctx; ctx = c;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.filter = 'none'; c.globalCompositeOperation = 'source-over';
  c.fillStyle = sh.bg || '#120e0a'; c.fillRect(0, 0, W, H);
  CAM = camAt(sh);
  sh.draw(sh);
  ctx = prev;
}
function slatsDraw(c, p, color, dir) {
  const n = 7, w = W / n;
  for (let i = 0; i < n; i++) {
    const order = dir > 0 ? i : n - 1 - i;
    const q = p < 0.5 ? E.inCubic(clamp(p * 2 - order * 0.07)) : 1 - E.outCubic(clamp((p - 0.5) * 2 - order * 0.07));
    const y = lerp(-H - 40, 0, q);
    const g = c.createLinearGradient(i * w, 0, (i + 1) * w, 0); g.addColorStop(0, color[0]); g.addColorStop(0.5, color[1]); g.addColorStop(1, color[0]);
    c.fillStyle = g; c.fillRect(i * w - 1, y, w + 2, H + 40);
    c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect((i + 1) * w - 3, y, 3, H + 40);
  }
}
function drawFrame(t, out) {
  T = t;
  let i = SHOTS.findIndex(s => t < s.t1); if (i < 0) i = SHOTS.length - 1;
  const tr = TRANS.find(x => Math.abs(t - x.t) < x.d / 2);
  if (!tr) { drawShot(SHOTS[i], out); return; }
  const a = SHOTS.findIndex(s => Math.abs(s.t1 - tr.t) < 1e-6), b = a + 1;
  const p = clamp((t - (tr.t - tr.d / 2)) / tr.d);
  const A = SHOTS[a], B = SHOTS[b];
  out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.filter = 'none'; out.fillStyle = '#000'; out.fillRect(0, 0, W, H);
  const dir = tr.dir || 1;
  if (tr.kind === 'slit') {                    // next shot grows out of a vertical slit
    drawShot(A, out);
    drawShot(B, BUFB);
    const cx = tr.cx === undefined ? W * 0.62 : tr.cx, wd = E.inOut(p) * W * 1.1;
    out.save(); out.beginPath(); out.rect(cx - wd / 2, 0, wd, H); out.clip(); out.drawImage(BUFB.canvas, 0, 0); out.restore();
    if (p < 0.9) { out.fillStyle = tr.color || '#b86a2a'; const e = 14 * (1 - p); out.fillRect(cx - wd / 2 - e, 0, e, H); out.fillRect(cx + wd / 2, 0, e, H); }
  } else if (tr.kind === 'slats') {
    if (p < 0.5) drawShot(A, out); else drawShot(B, out);
    slatsDraw(out, p, tr.color || ['#2a1d14', '#4a3524'], dir);
  } else if (tr.kind === 'whip') {
    const e = E.inOut(p);
    drawShot(A, BUFA); drawShot(B, BUFB);
    out.drawImage(BUFA.canvas, -dir * W * 1.15 * e, 0);
    out.drawImage(BUFB.canvas, dir * W * 1.15 * (1 - e), 0);
  } else if (tr.kind === 'zoom') {
    if (p < 0.5) { drawShot(A, BUFA); const s = 1 + E.inCubic(p * 2) * 1.2; out.save(); out.translate(W / 2, H / 2); out.scale(s, s); out.globalAlpha = 1 - E.inCubic(p * 2) * 0.2; out.drawImage(BUFA.canvas, -W / 2, -H / 2); out.restore(); }
    else { drawShot(B, BUFB); const s = lerp(0.62, 1, E.outCubic((p - 0.5) * 2)); out.save(); out.translate(W / 2, H / 2); out.scale(s, s); out.drawImage(BUFB.canvas, -W / 2, -H / 2); out.restore(); }
    out.fillStyle = `rgba(255,244,224,${Math.sin(p * Math.PI) * 0.85})`; out.fillRect(0, 0, W, H);
  } else {                                      // flash
    if (p < 0.5) drawShot(A, out); else drawShot(B, out);
    out.fillStyle = `rgba(255,250,240,${Math.sin(p * Math.PI)})`; out.fillRect(0, 0, W, H);
  }
}

/* ---------- finish: shared vignette, warm grade, grain ---------- */
let GRAIN, VIG;
function makeFinish() {
  GRAIN = document.createElement('canvas'); GRAIN.width = GRAIN.height = 512;
  const g = GRAIN.getContext('2d'), d = g.createImageData(512, 512);
  for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (hash(i * 0.37) - 0.5) * 150; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0);
  VIG = document.createElement('canvas'); VIG.width = W; VIG.height = H;
  const v = VIG.getContext('2d'), gr = v.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 1300);
  gr.addColorStop(0, 'rgba(16,8,0,0)'); gr.addColorStop(1, 'rgba(16,8,0,.55)');
  v.fillStyle = gr; v.fillRect(0, 0, W, H);
}
function finish(c) {
  c.drawImage(VIG, 0, 0);
  const step = Math.floor(T * 24);
  c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.2;
  const ox = -Math.floor(hash(step) * 512), oy = -Math.floor(hash(step + 9) * 512);
  for (let x = ox; x < W; x += 512) for (let y = oy; y < H; y += 512) c.drawImage(GRAIN, x, y);
  c.restore();
  const sh = SHOTS.find(s => T < s.t1) || SHOTS[SHOTS.length - 1];
  ctx = c; if (sh.credit) credit(sh.credit);
}

/* ---------- host ---------- */
async function boot(assets, fonts) {
  for (const [fam, file, weight] of fonts) { const f = new FontFace(fam, `url(../assets/fonts/${file})`, { weight }); document.fonts.add(await f.load()); }
  await Promise.all(assets.map(([name, path]) => new Promise((res, rej) => {
    const im = new Image(); im.onload = () => { IMG[name] = im; res(); }; im.onerror = () => rej(new Error('cannot load ' + path)); im.src = path;
  })));
  WORDS = await (await fetch('../voice/words.json')).json();
  makeFinish();
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { alpha: false }); };
  BUFA = mk(); BUFB = mk();
}
