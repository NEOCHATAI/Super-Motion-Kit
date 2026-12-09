// bg.js - painted (gouache) backgrounds: skies, cumulus, the hillside town, power lines, the empty lot,
// the brick house (whole, half built, or invisible), the kitchen.
// Backgrounds are painted once into offscreen canvases and reused, so the camera can pan over them.
import { canvas, sp, oval, poly, path, cel, fill, stroke, ink, rng, lin, radial, rgba, mix, dabs, puff, lerp, clamp } from "./cel.js";

export const MOODS = {
  day: { sky: [[0, "#1F63B5"], [0.45, "#4FA3DE"], [0.8, "#A9DCEB"], [1, "#F4EBC9"]], cloud: "#F7F3EC", cloudLit: "#FFFFFF", cloudSh: "#A9BEDD", cloudDeep: "#8AA2CE", hill: ["#8FB3BE", "#6F9C86", "#55855F"], roof: ["#C56552", "#4E718F", "#8A6A78", "#B98A4C"], wall: ["#EFE3CD", "#E4CDB4", "#D9DFD3"], grass: ["#7FA84E", "#98BE58", "#5F8C42"], road: "#8D8A93", roadSh: "#6E6A7A", walk: "#CFC6B6", light: "#FFF3C4" },
  gold: { sky: [[0, "#31407F"], [0.34, "#8A5E9E"], [0.62, "#EA7F6D"], [0.84, "#FFB35A"], [1, "#FFE08A"]], cloud: "#F29A78", cloudLit: "#FFD99A", cloudSh: "#A4608E", cloudDeep: "#6E4788", hill: ["#B97C86", "#8D5F70", "#6A4A60"], roof: ["#A64A4A", "#4C4A74", "#7A4462", "#A0603E"], wall: ["#EFC59A", "#D9A184", "#C9A691"], grass: ["#8B8A3E", "#A9A04A", "#66703A"], road: "#7E6274", roadSh: "#5C475E", walk: "#D4A98C", light: "#FFE29A" },
  dusk: { sky: [[0, "#141A45"], [0.4, "#34306E"], [0.7, "#7C4C86"], [0.9, "#D9707A"], [1, "#F6A66B"]], cloud: "#6C4C84", cloudLit: "#E9879A", cloudSh: "#443368", cloudDeep: "#2C2452", hill: ["#4F4674", "#3A345C", "#2B2848"], roof: ["#6B3350", "#2E2F56", "#4A2D4E", "#6A4044"], wall: ["#8A7096", "#76607E", "#6E6A8E"], grass: ["#3F5A4C", "#4D6A52", "#2E453F"], road: "#463E5C", roadSh: "#322C46", walk: "#85718A", light: "#FFD27A" },
};

// ---------- sky and clouds ----------
export function sky(c, w, h, m, seed = 3) {
  c.fillStyle = lin(c, 0, 0, 0, h, MOODS[m].sky); c.fillRect(0, 0, w, h);
  const cols = MOODS[m].sky.map(s => s[1]);
  for (let i = 0; i < cols.length; i++) { const y = MOODS[m].sky[i][0] * h; dabs(c, null, [cols[i]], { box: [-100, y - 130, w + 200, 260], n: 90, len: 340, th: 34, alpha: 0.16, ang: -0.04, jit: 0.1, seed: seed + i }); }
}

// anime cumulus: a union of lobes, then hard-edged lit tops and cool bellies, softened by airbrush
export function cumulus(c, cx, cy, s, m, seed = 1, flat = 1) {
  const M = MOODS[m], r = rng(seed), lobes = [];
  for (let i = 0; i < 9; i++) { const t = i / 8 - 0.5; lobes.push([cx + t * s * 2.1 + (r() - 0.5) * s * 0.2, cy - Math.cos(t * Math.PI) * s * 0.55 * flat * (0.6 + r() * 0.7), s * (0.24 + Math.cos(t * Math.PI) * 0.2 * (0.7 + r() * 0.6))]); }
  for (let i = 0; i < 5; i++) lobes.push([cx + (r() - 0.5) * s * 1.2, cy - s * (0.45 + r() * 0.55) * flat, s * (0.2 + r() * 0.2)]);
  const [cv, k] = canvas(Math.ceil(s * 3.6), Math.ceil(s * 2.8)), ox = cx - s * 1.8, oy = cy - s * 2.1;
  k.translate(-ox, -oy);
  const union = (dx, dy, f) => { k.beginPath(); for (const [x, y, rr] of lobes) { k.moveTo(x + dx + rr * f, y + dy); k.arc(x + dx, y + dy, rr * f, 0, Math.PI * 2); } k.moveTo(cx - s * 1.15, cy + s * 0.12); k.ellipse(cx, cy + s * 0.1, s * 1.15, s * 0.22, 0, 0, Math.PI * 2); };
  union(0, 0, 1); k.fillStyle = M.cloudSh; k.fill();
  k.globalCompositeOperation = "source-atop";
  for (const [x, y, rr] of lobes) { k.beginPath(); k.arc(x - rr * 0.08, y - rr * 0.16, rr * 0.9, 0, Math.PI * 2); k.fillStyle = M.cloud; k.fill(); }
  for (const [x, y, rr] of lobes) { k.beginPath(); k.arc(x - rr * 0.22, y - rr * 0.34, rr * 0.62, 0, Math.PI * 2); k.fillStyle = M.cloudLit; k.fill(); }
  const g = lin(k, 0, cy - s * 0.35, 0, cy + s * 0.35, [[0, rgba(M.cloudSh, 0)], [0.55, rgba(M.cloudSh, 0.85)], [1, rgba(M.cloudDeep, 0.95)]]);
  k.fillStyle = g; k.fillRect(ox, cy - s * 0.35, s * 3.6, s * 1.2);
  dabs(k, null, [M.cloud, M.cloudLit, M.cloudSh], { box: [cx - s * 1.2, cy - s, s * 2.4, s * 1.3], n: 130, len: s * 0.22, th: s * 0.07, alpha: 0.22, seed: seed * 5 });
  c.save(); c.filter = "blur(1.4px)"; c.drawImage(cv, ox, oy); c.restore();
}

export function streakCloud(c, x, y, w, h, col, a = 0.7, seed = 4) {
  dabs(c, null, [col], { box: [x, y, w, h], n: 46, len: w * 0.45, th: h * 0.28, alpha: a * 0.5, ang: -0.02, jit: 0.05, seed });
}

// ---------- distant town on a slope ----------
export function town(c, baseY, w, m, seed = 11) {
  const M = MOODS[m];
  const ridge = (y, amp, col, sd) => { const r = rng(sd), pts = []; for (let x = -100; x <= w + 100; x += 190) pts.push([x, y + (r() - 0.5) * amp]); const d = sp([[-120, y + 600], ...pts, [w + 120, y + 600]], true, 0.9); fill(c, d, col); dabs(c, d, [mix(col, "#FFFFFF", 0.16), mix(col, "#000000", 0.12)], { box: [-100, y - amp, w + 200, 300], n: 240, len: 50, th: 16, alpha: 0.22, ang: -0.3, seed: sd }); return d; };
  const house = (x, y, s, i, r, haze) => {
    const wc = mix(M.wall[(r() * 3) | 0], M.hill[0], haze), rc = mix(M.roof[(r() * 4) | 0], M.hill[0], haze), wd = (70 + r() * 56) * s, ht = (48 + r() * 30) * s;
    fill(c, poly([[x, y], [x + wd, y], [x + wd, y - ht], [x, y - ht]]), wc);
    fill(c, poly([[x + wd * 0.64, y], [x + wd, y], [x + wd, y - ht], [x + wd * 0.64, y - ht]]), "rgba(40,20,70,0.2)");
    if (r() < 0.6) fill(c, poly([[x - 8 * s, y - ht], [x + wd * 0.5, y - ht - 36 * s], [x + wd + 8 * s, y - ht]]), rc);
    else fill(c, poly([[x - 6 * s, y - ht], [x + wd * 0.18, y - ht - 24 * s], [x + wd * 0.82, y - ht - 24 * s], [x + wd + 6 * s, y - ht]]), rc);
    for (let k = 0; k < 2; k++) if (r() < 0.85) fill(c, poly([[x + wd * (0.14 + k * 0.42), y - ht * 0.72], [x + wd * (0.34 + k * 0.42), y - ht * 0.72], [x + wd * (0.34 + k * 0.42), y - ht * 0.34], [x + wd * (0.14 + k * 0.42), y - ht * 0.34]]), m === "day" ? "rgba(60,80,120,0.55)" : (r() < 0.6 ? M.light : "rgba(30,20,60,0.5)"));
  };
  const tree = (x, y, s, col) => { for (const [dx, dy, rr] of [[0, -34, 34], [-26, -14, 26], [26, -16, 28], [0, -8, 30]]) fill(c, oval(x + dx * s, y + dy * s, rr * s, rr * s * 0.9), col); fill(c, oval(x - 12 * s, y - 40 * s, 18 * s, 13 * s), mix(col, "#FFF6C0", 0.18)); };
  const layers = [[baseY - 190, 90, M.hill[0], 0.7, 0.5], [baseY - 90, 70, M.hill[1], 0.95, 0.28], [baseY, 40, M.hill[2], 1.25, 0.08]];
  layers.forEach(([y, amp, col, s, haze], li) => {
    ridge(y, amp, col, seed + li); const r = rng(seed * 13 + li);
    for (let x = -60; x < w + 40; x += 100 * s * (0.8 + r() * 0.5)) { if (r() < 0.76) house(x, y + 22 + r() * 40, s, li, r, haze); else tree(x + 40, y + 40, s * (0.8 + r() * 0.5), mix(M.grass[2], M.hill[0], haze)); }
    for (let x = -40; x < w; x += 170) tree(x + r() * 80, y + 66 + r() * 20, s * 0.7, mix(M.grass[2], M.hill[0], haze));
  });
}

// the utility pole and its sagging wires
export function powerLines(c, px, py, h, w, m, seed = 2) {
  const col = m === "day" ? "#3F3A4E" : "#241A33";
  c.save();
  fill(c, poly([[px - 13, py], [px + 13, py], [px + 9, py - h], [px - 9, py - h]]), col);
  fill(c, poly([[px + 2, py], [px + 13, py], [px + 9, py - h], [px + 2, py - h]]), "rgba(0,0,0,0.28)");
  for (const [dy, half] of [[26, 90], [90, 70]]) { fill(c, poly([[px - half, py - h + dy], [px + half, py - h + dy], [px + half, py - h + dy + 11], [px - half, py - h + dy + 11]]), col); for (const k of [-0.9, -0.5, 0.5, 0.9]) fill(c, oval(px + k * half, py - h + dy - 7, 6, 10), col); }
  cel(c, sp([[px - 22, py - h + 150], [px + 20, py - h + 150], [px + 22, py - h + 214], [px - 22, py - h + 214]]), mix(col, "#9A94AE", 0.35), { lw: 3, line: col });
  const r = rng(seed);
  for (const [dy, half] of [[19, 90], [83, 70]]) for (const k of [-0.9, -0.5, 0.5, 0.9]) {
    const sx = px + k * half, sy = py - h + dy, toLeft = k < 0, ex = toLeft ? -80 : w + 80, ey = sy + (toLeft ? 120 : -170) + r() * 60;
    stroke(c, `M ${sx} ${sy} Q ${(sx + ex) / 2} ${(sy + ey) / 2 + 70} ${ex} ${ey}`, rgba(col, 0.75), 2.6);
  }
  c.restore();
}

// ---------- ground: the empty lot, its front path to nowhere, mailbox, fence, street ----------
export function lot(c, gy, w, h, m, seed = 21) {
  const M = MOODS[m], r = rng(seed);
  const grass = poly([[-100, gy - 36], [w + 100, gy - 36], [w + 100, gy + 250], [-100, gy + 250]]);
  fill(c, grass, M.grass[0]);
  dabs(c, grass, [M.grass[1], M.grass[2], M.grass[1]], { box: [-80, gy - 40, w + 160, 300], n: 900, len: 46, th: 9, alpha: 0.42, ang: 0, jit: 0.2, seed });
  // a bare dirt footprint where a house "should" be
  const dirt = sp([[w * 0.16, gy - 4], [w * 0.5, gy - 22], [w * 0.86, gy - 2], [w * 0.8, gy + 54], [w * 0.4, gy + 66], [w * 0.14, gy + 40]]);
  c.globalAlpha = 0.55; fill(c, dirt, mix(M.walk, M.grass[2], 0.45)); c.globalAlpha = 1;
  // doorstep and path
  const step = poly([[w * 0.42, gy + 26], [w * 0.58, gy + 26], [w * 0.6, gy + 52], [w * 0.4, gy + 52]]);
  cel(c, step, M.walk, { lw: 3.4 }); cel(c, poly([[w * 0.4, gy + 52], [w * 0.6, gy + 52], [w * 0.6, gy + 70], [w * 0.4, gy + 70]]), mix(M.walk, "#2B1738", 0.35), { lw: 3.4 });
  let y = gy + 78, half = w * 0.075, i = 0;
  while (y < gy + 244) { const th = 28 + i * 8; cel(c, sp([[w / 2 - half, y], [w / 2 + half, y], [w / 2 + half * 1.12, y + th], [w / 2 - half * 1.12, y + th]], true, 0.25), M.walk, { lw: 2.8, tones: [[poly([[w / 2 + half * 0.4, y - 5], [w * 2, y - 5], [w * 2, y + 99], [w / 2 + half * 0.55, y + 99]]), mix(M.walk, "#5A3A6A", 0.2)]] }); y += th + 14; half *= 1.16; i++; }
  // grass tufts and flowers
  for (let k = 0; k < 130; k++) { const x = r() * w, ty = gy - 18 + r() * 260; if (Math.abs(x - w / 2) < w * 0.14 && ty > gy) continue; const s = 0.6 + (ty - gy + 40) / 280; for (let b = -2; b <= 2; b++) ink(c, sp([[x + b * 6 * s, ty], [x + b * 11 * s, ty - 14 * s], [x + b * 17 * s, ty - (26 - Math.abs(b) * 4) * s]], false), 6 * s, { col: b < 0 ? M.grass[1] : M.grass[2], a: 0.02, b: 0.9 });
    if (r() < 0.28) { const col = ["#FFF4E0", "#F2B2C0", "#FFD24F"][(r() * 3) | 0]; for (let p = 0; p < 5; p++) fill(c, oval(x + Math.cos(p * 1.257) * 7 * s, ty - 24 * s + Math.sin(p * 1.257) * 6 * s, 5.4 * s, 4.6 * s), col); fill(c, oval(x, ty - 24 * s, 3.6 * s, 3.2 * s), "#E9892F"); } }
  // curb and street
  fill(c, poly([[-100, gy + 250], [w + 100, gy + 250], [w + 100, gy + 296], [-100, gy + 296]]), M.walk);
  for (let x = -60; x < w + 80; x += 170) ink(c, poly([[x, gy + 252], [x - 18, gy + 294]], false), 3.4, { col: M.roadSh });
  fill(c, poly([[-100, gy + 296], [w + 100, gy + 296], [w + 100, gy + 316], [-100, gy + 316]]), M.roadSh);
  const road = poly([[-100, gy + 316], [w + 100, gy + 316], [w + 100, h + 100], [-100, h + 100]]);
  fill(c, road, M.road); dabs(c, road, [M.roadSh, mix(M.road, "#FFFFFF", 0.14)], { box: [-80, gy + 310, w + 160, h - gy - 280], n: 520, len: 90, th: 10, alpha: 0.28, jit: 0.08, seed: seed + 3 });
  for (let x = 30; x < w; x += 300) { fill(c, poly([[x, gy + 396], [x + 150, gy + 396], [x + 140, gy + 418], [x - 10, gy + 418]]), mix(M.road, "#FFF0C0", 0.62)); }
  // manhole and a long pole shadow keep the street from reading as empty
  cel(c, oval(w * 0.74, gy + 470, 96, 27), M.roadSh, { lw: 3, line: mix(M.roadSh, "#000000", 0.35) }); stroke(c, oval(w * 0.74, gy + 470, 66, 18), mix(M.roadSh, "#FFFFFF", 0.2), 3);
  c.globalAlpha = 0.28; fill(c, poly([[-40, gy + 330], [30, gy + 316], [w * 0.62, h + 40], [w * 0.5, h + 40]]), "#2A1442"); c.globalAlpha = 1;
}

export function fence(c, x0, x1, gy, m, s = 1) {
  const M = MOODS[m], wood = mix("#F2E8DA", M.walk, 0.35), sh = mix(wood, "#4A2B62", 0.34);
  for (const dy of [-34, -84]) cel(c, poly([[x0 - 6, gy + dy * s], [x1 + 6, gy + dy * s], [x1 + 6, gy + (dy + 15) * s], [x0 - 6, gy + (dy + 15) * s]]), sh, { lw: 3 });
  for (let x = x0; x < x1; x += 44 * s) cel(c, poly([[x, gy], [x, gy - 106 * s], [x + 14 * s, gy - 124 * s], [x + 28 * s, gy - 106 * s], [x + 28 * s, gy]]), wood, { lw: 3, tones: [[poly([[x + 17 * s, gy - 150 * s], [x + 40 * s, gy - 150 * s], [x + 40 * s, gy + 9], [x + 17 * s, gy + 9]]), sh]] });
}

export function mailbox(c, x, y, s, m) {
  const M = MOODS[m]; c.save(); c.translate(x, y); c.scale(s, s);
  c.globalAlpha = 0.3; fill(c, oval(30, 4, 92, 20), "#1E0F35"); c.globalAlpha = 1;
  cel(c, poly([[-13, 0], [13, 0], [13, -170], [-13, -170]]), "#9A6B45", { lw: 4, tones: [[poly([[2, 10], [20, 10], [20, -180], [2, -180]]), "#6B442F"]] });
  const red = m === "dusk" ? "#8E3350" : "#D4483F", redSh = m === "dusk" ? "#5C2142" : "#962C38";
  cel(c, sp([[-80, -168, 1], [-80, -230], [-52, -262], [30, -262], [58, -230], [58, -168, 1]]), red, { lw: 4.4, tones: [[poly([[-90, -194], [70, -194], [70, -150], [-90, -150]]), redSh], [sp([[-64, -228], [-44, -248], [20, -250], [-38, -236], [-52, -214]]), "#FF9C80"]] });
  cel(c, sp([[58, -168, 1], [58, -230], [30, -262], [80, -258], [98, -230], [98, -176, 1]]), redSh, { lw: 4.4 });
  stroke(c, poly([[-30, -250], [-30, -306]], false), "#2B141C", 11); cel(c, poly([[-30, -308], [16, -300], [16, -276], [-30, -278]]), "#FFD24F", { lw: 4 });
  c.restore();
}

// ---------- the house: two storeys of brick, steep gable, round window, teal door ----------
export const HOUSE = { w: 640, h: 560, roof: 230 }; // body width/height and roof rise, origin = bottom centre
function brickList() {
  const r = rng(77), out = [], bw = 64, bh = 32, rows = Math.ceil(HOUSE.h / bh);
  for (let j = 0; j < rows; j++) for (let i = -1; i < 11; i++) {
    let x = -HOUSE.w / 2 + i * bw + (j % 2) * bw / 2, wd = bw; const y = -Math.min(HOUSE.h, (j + 1) * bh), ht = Math.min(bh, HOUSE.h - j * bh);
    const x2 = Math.min(HOUSE.w / 2, x + wd); x = Math.max(-HOUSE.w / 2, x); wd = x2 - x; if (wd < 6) continue;
    out.push({ x, y, w: wd, h: ht, order: (j + r() * 2.2) / (rows + 2.2), tone: r() });
  }
  return out;
}
export const BRICKS = brickList();
const WINS = [[-250, -470, 150, 150, 1], [100, -470, 150, 150, 1], [-262, -230, 160, 140, 0], [112, -230, 160, 140, 0]];

// opts: build (0..1 bricks), parts {roof,door,win}, lit, hole (index of a window zone left invisible), t
export function house(c, x, gy, s, m, o = {}) {
  const o2 = { build: 1, lit: m !== "day", trail: true, ...o }, M = MOODS[m];
  const night = m === "dusk", brick = o2.brick ?? (night ? "#8C3F4E" : m === "gold" ? "#C4623F" : "#C0603F"), mortar = night ? "#58304E" : "#E7C9A6";
  const shadeC = night ? "rgba(20,8,50,0.42)" : "rgba(70,20,70,0.26)";
  c.save(); c.translate(x, gy); c.scale(s, s);
  const drawBrick = (b, dx = 0, dy = 0, rot = 0) => {
    c.save(); c.translate(b.x + b.w / 2 + dx, b.y + b.h / 2 + dy); c.rotate(rot);
    const col = b.tone < 0.3 ? mix(brick, "#FFD0A0", 0.14) : b.tone > 0.75 ? mix(brick, "#3A1030", 0.18) : brick;
    c.fillStyle = mortar; c.fillRect(-b.w / 2 - 0.6, -b.h / 2 - 0.6, b.w + 1.2, b.h + 1.2);
    c.fillStyle = col; c.fillRect(-b.w / 2 + 2.4, -b.h / 2 + 2.4, b.w - 4.8, b.h - 4.8);
    c.fillStyle = "rgba(255,236,200,0.28)"; c.fillRect(-b.w / 2 + 3, -b.h / 2 + 3, b.w - 8, 4);
    if (rot || dx || dy) { c.strokeStyle = "#2B141C"; c.lineWidth = 4; c.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h); }
    c.restore();
  };
  const r = rng(31);
  for (const b of BRICKS) {
    const rr = [r(), r(), r()];
    if (b.order <= o2.build) drawBrick(b);
    else if (o2.trail && b.order <= o2.build + 0.16) {
      const k = (b.order - o2.build) / 0.16, dx = (rr[0] - 0.5) * 520 * k, dy = -k * k * 380 - 20 * k;
      const bx = b.x + b.w / 2 + dx, by = b.y + b.h / 2 + dy, ml = Math.hypot(dx, dy) || 1, ux = dx / ml, uy = dy / ml, len = 60 + 150 * k;
      c.fillStyle = "rgba(255,240,200,0.55)"; for (const off of [-11, 4, 15]) { c.beginPath(); c.moveTo(bx - uy * off, by + ux * off); c.lineTo(bx + ux * (len - Math.abs(off) * 3) - uy * off - uy * 3, by + uy * (len - Math.abs(off) * 3) + ux * off + ux * 3); c.lineTo(bx + ux * (len - Math.abs(off) * 3) - uy * off + uy * 3, by + uy * (len - Math.abs(off) * 3) + ux * off - ux * 3); c.fill(); }
      drawBrick(b, dx, dy, (rr[1] - 0.5) * 2.4 * k);
    }
  }
  if (o2.build >= 1) {
    c.fillStyle = shadeC; c.fillRect(HOUSE.w * 0.28, -HOUSE.h, HOUSE.w * 0.22, HOUSE.h);
    c.fillStyle = shadeC; c.fillRect(-HOUSE.w / 2, -HOUSE.h, HOUSE.w, 38);
    const wall = poly([[-HOUSE.w / 2, 0], [-HOUSE.w / 2, -HOUSE.h], [HOUSE.w / 2, -HOUSE.h], [HOUSE.w / 2, 0]]);
    c.save(); c.clip(path(wall));
    dabs(c, null, [mix(brick, "#FFD9A8", 0.45), mix(brick, "#3A1040", 0.45), mix(brick, "#8A3C6A", 0.3)], { box: [-HOUSE.w / 2, -HOUSE.h, HOUSE.w, HOUSE.h], n: 190, len: 92, th: 40, alpha: 0.2, ang: -0.5, jit: 0.9, seed: 71 });
    c.fillStyle = lin(c, -HOUSE.w / 2, -HOUSE.h, HOUSE.w / 2, 0, [[0, night ? "rgba(255,170,150,0.16)" : "rgba(255,232,170,0.34)"], [0.5, "rgba(255,220,170,0)"], [1, "rgba(50,10,80,0.3)"]]); c.fillRect(-HOUSE.w / 2, -HOUSE.h, HOUSE.w, HOUSE.h);
    c.fillStyle = lin(c, 0, -HOUSE.h, 0, -HOUSE.h + 110, [[0, "rgba(35,8,55,0.55)"], [1, "rgba(35,8,55,0)"]]); c.fillRect(-HOUSE.w / 2, -HOUSE.h, HOUSE.w, 110);
    c.fillStyle = "rgba(40,10,60,0.24)"; for (const [wx, wy, ww, wh, up] of WINS) if (o2.hole !== (up ? (wx < 0 ? 0 : 1) : (wx < 0 ? 2 : 3))) c.fillRect(wx + 8, wy + 4, ww + 20, wh + 34);
    c.restore();
    stroke(c, poly([[-HOUSE.w / 2, 0], [-HOUSE.w / 2, -HOUSE.h], [HOUSE.w / 2, -HOUSE.h], [HOUSE.w / 2, 0], [-HOUSE.w / 2, 0]], false), "#2B141C", 5);
    cel(c, poly([[-HOUSE.w / 2 - 8, 0], [HOUSE.w / 2 + 8, 0], [HOUSE.w / 2 + 8, -34], [-HOUSE.w / 2 - 8, -34]]), night ? "#5C4868" : "#B79C8C", { lw: 4.4, deco: k => { for (let xx = -HOUSE.w / 2; xx < HOUSE.w / 2; xx += 92) stroke(k, poly([[xx, -34], [xx - 6, 0]], false), "rgba(43,20,28,0.5)", 3.4); } });
  }
  const parts = { door: o2.build > 0.3, low: o2.build > 0.45, up: o2.build > 0.82, roof: o2.build >= 1, chimney: o2.build >= 1, ...o2.parts };
  const glass = (gx, gy2, gw, gh) => { c.fillStyle = o2.lit ? lin(c, 0, gy2, 0, gy2 + gh, [[0, "#FFF0B0"], [1, "#FFB75A"]]) : lin(c, gx, gy2, gx + gw, gy2 + gh, [[0, "#BFE6F2"], [0.5, "#6FA6C8"], [1, "#3F6E9A"]]); c.fillRect(gx, gy2, gw, gh); fill(c, poly([[gx + gw * 0.12, gy2 + gh], [gx + gw * 0.55, gy2], [gx + gw * 0.68, gy2], [gx + gw * 0.25, gy2 + gh]]), "rgba(255,255,255,0.28)"); };
  WINS.forEach(([wx, wy, ww, wh, up], i) => {
    if (!(up ? parts.up : parts.low) || o2.hole === i) return;
    cel(c, poly([[wx - 12, wy - 12], [wx + ww + 12, wy - 12], [wx + ww + 12, wy + wh + 12], [wx - 12, wy + wh + 12]]), "#F6EBD6", { lw: 4.4 });
    glass(wx, wy, ww, wh);
    if (o2.lit) for (const sd of [0, 1]) fill(c, sp([[wx + sd * ww, wy], [wx + sd * ww + (sd ? -1 : 1) * ww * 0.34, wy], [wx + sd * ww + (sd ? -1 : 1) * ww * 0.12, wy + wh * 0.7], [wx + sd * ww, wy + wh]]), night ? "#D9606E" : "#F08C7A");
    stroke(c, poly([[wx + ww / 2, wy], [wx + ww / 2, wy + wh]], false), "#F6EBD6", 9); stroke(c, poly([[wx, wy + wh * 0.46], [wx + ww, wy + wh * 0.46]], false), "#F6EBD6", 9);
    stroke(c, poly([[wx, wy], [wx + ww, wy], [wx + ww, wy + wh], [wx, wy + wh], [wx, wy]], false), "#2B141C", 4);
    cel(c, poly([[wx - 22, wy + wh + 12], [wx + ww + 22, wy + wh + 12], [wx + ww + 22, wy + wh + 28], [wx - 22, wy + wh + 28]]), "#D9C3A5", { lw: 4 });
    if (!up) { cel(c, poly([[wx - 6, wy + wh + 28], [wx + ww + 6, wy + wh + 28], [wx + ww - 4, wy + wh + 64], [wx + 4, wy + wh + 64]]), "#8A5334", { lw: 4 }); const fr = rng(40 + i); for (let q = 0; q < 17; q++) { const fx = wx + 6 + fr() * (ww - 12), fy = wy + wh + 22 + fr() * 12; fill(c, oval(fx, fy + 8, 14, 9), night ? "#2F5247" : "#5F8C42"); fill(c, oval(fx, fy, 8.5, 8), ["#F2778A", "#FFD24F", "#FFF1E0"][(fr() * 3) | 0]); } }
    if (o2.lit) { c.save(); c.globalCompositeOperation = "screen"; puff(c, wx + ww / 2, wy + wh / 2, ww * 1.25, "#FFB44C", 0.32); c.restore(); }
  });
  if (parts.door) {
    const teal = night ? "#2B6070" : "#2F9C97", tealSh = night ? "#1B3F55" : "#1E6B72";
    cel(c, sp([[-82, 0, 1], [-82, -188], [-50, -228], [0, -242], [50, -228], [82, -188], [82, 0, 1]]), "#F6EBD6", { lw: 4.4 });
    cel(c, sp([[-64, 0, 1], [-64, -180], [-38, -214], [0, -224], [38, -214], [64, -180], [64, 0, 1]]), teal, { lw: 4.4, tones: [[poly([[24, -260], [90, -260], [90, 10], [24, 10]]), tealSh]] });
    for (const py of [-128, -46]) stroke(c, poly([[-40, py - 40], [40, py - 40], [40, py + 20], [-40, py + 20], [-40, py - 40]], false), tealSh, 6);
    cel(c, oval(0, -190, 22, 18), o2.lit ? "#FFE38A" : "#A9DCEB", { lw: 4 }); cel(c, oval(40, -104, 10, 10), "#F2C14E", { lw: 4 });
  }
  if (parts.roof) {
    const rc = night ? "#3A2F5E" : m === "gold" ? "#5A4378" : "#46557F", rs = night ? "#241E46" : "#32325C", H0 = -HOUSE.h, W2 = HOUSE.w / 2;
    c.save(); c.translate(0, o2.roofDy ?? 0);
    if (parts.chimney) { cel(c, poly([[150, H0 - 60], [150, H0 - 224], [228, H0 - 224], [228, H0 - 20]]), brick, { lw: 4.4, tones: [[poly([[196, H0 - 300], [260, H0 - 300], [260, H0], [196, H0]]), shadeC]] }); cel(c, poly([[138, H0 - 224], [240, H0 - 224], [240, H0 - 250], [138, H0 - 250]]), "#D9C3A5", { lw: 4.4 }); }
    const roofP = poly([[-W2 - 46, H0 + 8], [0, H0 - HOUSE.roof], [W2 + 46, H0 + 8]]);
    cel(c, roofP, rc, { lw: 5, tones: [[poly([[0, H0 - HOUSE.roof], [W2 + 60, H0 + 14], [W2 * 0.35, H0 + 14]]), rs]], deco: k => { for (let yy = H0 - HOUSE.roof + 40; yy < H0; yy += 34) { stroke(k, poly([[-W2 - 60, yy], [W2 + 60, yy]], false), rs, 4); for (let xx = -W2 - 40 + ((yy / 34) & 1) * 22; xx < W2 + 40; xx += 44) stroke(k, poly([[xx, yy], [xx, yy + 15]], false), rs, 3.4); } } });
    cel(c, poly([[-W2 - 62, H0 + 12], [0, H0 - HOUSE.roof - 14], [W2 + 62, H0 + 12], [W2 + 46, H0 + 30], [0, H0 - HOUSE.roof + 18], [-W2 - 46, H0 + 30]]), "#F6EBD6", { lw: 4.4 });
    cel(c, oval(0, H0 - 82, 56, 56), "#F6EBD6", { lw: 4.4 }); c.save(); c.clip(path(oval(0, H0 - 82, 40, 40))); glass(-40, H0 - 122, 80, 80); c.restore(); stroke(c, oval(0, H0 - 82, 40, 40), "#2B141C", 4);
    stroke(c, poly([[0, H0 - 122], [0, H0 - 42]], false), "#F6EBD6", 7); stroke(c, poly([[-40, H0 - 82], [40, H0 - 82]], false), "#F6EBD6", 7);
    c.restore();
    // downpipe
    for (const [col, lw] of [["#2B141C", 20], [night ? "#8478A0" : "#E8DCC8", 11]]) stroke(c, sp([[W2 + 14, H0 + 28], [W2 - 5, H0 + 58], [W2 - 7, -60], [W2 + 12, -38]], false), col, lw * 0.8);
    // ivy climbing the left corner
    const iv = rng(55), leaf = night ? ["#2F5247", "#24423F", "#41685A"] : ["#5F8C42", "#44703C", "#86AE50"];
    stroke(c, sp([[-W2 + 6, -34], [-W2 + 26, -150], [-W2 + 4, -270], [-W2 + 30, -390], [-W2 + 16, -470]], false), leaf[1], 7);
    for (let i = 0; i < 120; i++) { const k = Math.pow(iv(), 1.35), yy = -36 - k * 430, xx = -W2 + 16 + Math.sin(k * 11) * 14 + (iv() - 0.5) * 92 * (1 - k * 0.65), rr = 9 + iv() * 9 * (1 - k * 0.5), a = iv() * 6.3; cel(c, sp([[xx + Math.cos(a) * rr * 1.5, yy + Math.sin(a) * rr * 1.5, 1], [xx + Math.cos(a + 1.7) * rr, yy + Math.sin(a + 1.7) * rr], [xx + Math.cos(a + 3.14) * rr * 0.6, yy + Math.sin(a + 3.14) * rr * 0.6], [xx + Math.cos(a - 1.7) * rr, yy + Math.sin(a - 1.7) * rr]]), leaf[(iv() * 3) | 0], { lw: 2, line: "#1E3A30" }); }
    // porch lamp
    stroke(c, poly([[-112, -210], [-112, -184]], false), "#2B141C", 8);
    cel(c, sp([[-128, -184, 1], [-96, -184, 1], [-100, -146], [-124, -146]]), o2.lit ? "#FFE38A" : "#CFE6F0", { lw: 4 }); cel(c, poly([[-132, -184], [-92, -184], [-102, -198], [-122, -198]]), "#3E4468", { lw: 4 });
    if (o2.lit) { c.save(); c.globalCompositeOperation = "screen"; puff(c, -112, -164, 130, "#FFC25C", 0.55); c.restore(); }
  }
  c.restore();
}

// the invisible house, as only the audience can sense it: a few glassy glints sliding along its edges
export function ghost(c, x, gy, s, t = 0, a = 1) {
  const W2 = HOUSE.w / 2, H0 = -HOUSE.h;
  const edges = [[[-W2, 0], [-W2, H0]], [[-W2 - 46, H0 + 8], [0, H0 - HOUSE.roof]], [[0, H0 - HOUSE.roof], [W2 + 46, H0 + 8]], [[W2, H0], [W2, 0]], [[-W2, H0], [W2, H0]], [[-64, 0], [-64, -200]], [[64, -200], [64, 0]], [[-250, -470], [-100, -470]], [[100, -320], [250, -320]]];
  c.save(); c.translate(x, gy); c.scale(s, s); c.globalCompositeOperation = "screen";
  const body = poly([[-W2, 0], [-W2, H0], [-W2 - 46, H0 + 8], [0, H0 - HOUSE.roof], [W2 + 46, H0 + 8], [W2, H0], [W2, 0]]);
  c.fillStyle = `rgba(190,230,255,${0.055 * a})`; c.fill(path(body));
  c.save(); c.clip(path(body)); for (const k of [-1, 0, 1]) { const x0 = k * 300 + ((t * 90) % 300); fill(c, poly([[x0 - 150, 0], [x0 + 40, H0 - HOUSE.roof], [x0 + 100, H0 - HOUSE.roof], [x0 - 90, 0]]), `rgba(220,245,255,${0.05 * a})`); } c.restore();
  edges.forEach(([p, q], i) => {
    const ph = ((t * 0.35 + i * 0.37) % 1);
    for (const [from, len, al] of [[ph, 0.34, 0.75], [(ph + 0.55) % 1, 0.12, 0.45]]) {
      const u0 = clamp(from), u1 = clamp(from + len), g = c.createLinearGradient(lerp(p[0], q[0], u0), lerp(p[1], q[1], u0), lerp(p[0], q[0], u1), lerp(p[1], q[1], u1));
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, `rgba(235,250,255,${al * a})`); g.addColorStop(1, "rgba(255,255,255,0)");
      c.strokeStyle = g; c.lineWidth = 6; c.beginPath(); c.moveTo(lerp(p[0], q[0], u0), lerp(p[1], q[1], u0)); c.lineTo(lerp(p[0], q[0], u1), lerp(p[1], q[1], u1)); c.stroke();
    }
    c.strokeStyle = `rgba(220,240,255,${0.13 * a})`; c.lineWidth = 3; c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke();
  });
  c.restore();
}

// heat-haze refraction inside a rectangle of an already painted canvas
export function refract(ctx, src, x, y, w, h, amp = 5, t = 0) {
  for (let j = 0; j < h; j += 6) { const dx = Math.sin((j * 0.045) + t * 3) * amp * Math.sin(Math.PI * j / h); ctx.drawImage(src, x, y + j, w, 6, x + dx, y + j, w, 6); }
}

// the full street plate: sky, clouds, town, pole, fence, lot. gy = ground line of the lot.
const cache = new Map();
export function streetPlate(m, o = {}) {
  const w = o.w ?? 1080, h = o.h ?? 1920, gy = o.gy ?? 1380, key = [m, w, h, gy, o.noPole ? 1 : 0].join();
  if (cache.has(key)) return cache.get(key);
  const [cv, c] = canvas(w, h);
  sky(c, w, h, m);
  streakCloud(c, 40, 170, 620, 90, MOODS[m].cloudLit, 0.5, 8); streakCloud(c, 480, 300, 700, 70, MOODS[m].cloud, 0.55, 9);
  cumulus(c, w * 0.02, gy - 520, 280, m, 5, 1.15); cumulus(c, w * 0.93, gy - 420, 330, m, 12, 1.3); cumulus(c, w * 0.52, gy - 330, 230, m, 19, 0.8);
  if (m === "gold") { c.save(); c.globalCompositeOperation = "screen"; puff(c, w * 0.18, gy - 330, 620, "#FFB04A", 0.55); c.restore(); }
  town(c, gy - 70, w, m);
  if (!o.noPole) powerLines(c, w * 0.9, gy, Math.min(1000, gy - 200), w, m);
  lot(c, gy, w, h, m);
  fence(c, -20, w * 0.17, gy + 6, m); fence(c, w * 0.83, w + 30, gy + 6, m);
  cache.set(key, cv); return cv;
}

// the night kitchen (callback): everything has been talked about except the granite countertop
let kitchenPlate = null;
export function kitchen(c, o = {}) {
  const ky = o.counterY ?? 1150;
  if (!kitchenPlate || kitchenPlate.ky !== ky) { const [cv, k] = canvas(1080, 1920); paintKitchen(k, ky); kitchenPlate = { cv, ky }; }
  c.drawImage(kitchenPlate.cv, 0, 0);
}
function paintKitchen(c, ky) {
  const W = 1080, H = 1920, cab = ky + 108, ink2 = "#2B141C";
  c.fillStyle = lin(c, 0, 0, 0, H, [[0, "#2A2552"], [0.55, "#5E4472"], [1, "#2C2146"]]); c.fillRect(0, 0, W, H);
  dabs(c, null, ["#3A3066", "#6A4C7A", "#241E48"], { box: [0, 0, W, 1250], n: 700, len: 130, th: 30, alpha: 0.22, ang: 1.5, jit: 0.15, seed: 61 });
  // wallpaper: little painted lemons
  const r = rng(5);
  for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) { const x = 40 + i * 150 + (j % 2) * 75, y = 60 + j * 108; c.globalAlpha = 0.34; fill(c, oval(x, y, 17, 12, -0.5), "#E9B44A"); fill(c, oval(x + 16, y - 13, 10, 5, -0.8), "#6F9C74"); fill(c, oval(x - 5, y - 4, 5, 3, -0.5), "#FFF0B0"); c.globalAlpha = 1; }
  // glazed tiles with grout shadow
  const top = 740;
  c.fillStyle = "#38335E"; c.fillRect(0, top - 8, W, cab - top + 8);
  for (let j = 0, y = top; y < cab; y += 82, j++) for (let x = -60 + (j % 2) * 54; x < W; x += 108) {
    const base = ["#6F7FA8", "#7C8CB4", "#6676A2", "#8695BC"][(r() * 4) | 0];
    cel(c, poly([[x, y], [x + 102, y], [x + 102, y + 76], [x, y + 76]]), base, { lw: 2.4, line: "#3A3560", tones: [[poly([[x, y], [x + 102, y], [x + 94, y + 9], [x + 9, y + 9], [x + 9, y + 68], [x, y + 76]]), "rgba(220,230,255,0.32)"], [poly([[x + 102, y + 76], [x + 102, y + 10], [x + 92, y + 20], [x + 92, y + 66], [x + 14, y + 66], [x + 4, y + 76]]), "rgba(30,14,60,0.3)"], [poly([[x + 18, y + 40], [x + 40, y + 16], [x + 50, y + 16], [x + 24, y + 48]]), "rgba(255,255,255,0.2)"]] });
  }
  // window, moon, stars
  cel(c, poly([[236, 236], [844, 236], [844, 714], [236, 714]]), "#F2E4CF", { lw: 6, tones: [[poly([[800, 220], [860, 220], [860, 730], [800, 730]]), "#C9AFAE"]] });
  c.fillStyle = lin(c, 0, 270, 0, 680, [[0, "#0F1640"], [1, "#3A4484"]]); c.fillRect(274, 274, 532, 402);
  for (let i = 0; i < 70; i++) fill(c, oval(280 + r() * 520, 282 + r() * 300, 1.4 + r() * 2.6, 1.4 + r() * 2.6), "rgba(255,248,220,0.85)");
  puff(c, 680, 390, 150, "#FFF1B8", 0.5); fill(c, oval(680, 390, 66, 66), "#FFF6CF"); fill(c, oval(704, 372, 58, 58), "#17204E");
  c.save(); c.beginPath(); c.rect(274, 274, 532, 402); c.clip(); cumulus(c, 430, 676, 126, "dusk", 33, 0.7);
  // roofs of the town outside, a few lit windows
  const tr = rng(19); for (let x = 270; x < 810; x += 78) { const h = 36 + tr() * 50; fill(c, poly([[x, 680], [x, 680 - h], [x + 39, 680 - h - 28], [x + 78, 680 - h], [x + 78, 680]]), "#1C1840"); if (tr() < 0.75) { c.fillStyle = "#FFD27A"; c.fillRect(x + 24, 680 - h + 12, 13, 15); } }
  c.restore();
  stroke(c, poly([[540, 274], [540, 676]], false), "#F2E4CF", 18); stroke(c, poly([[274, 475], [806, 475]], false), "#F2E4CF", 18);
  stroke(c, poly([[274, 274], [806, 274], [806, 676], [274, 676], [274, 274]], false), ink2, 5);
  cel(c, poly([[214, 714], [866, 714], [866, 746], [214, 746]]), "#E4D2BC", { lw: 5, tones: [[poly([[214, 734], [866, 734], [866, 746], [214, 746]]), "#B89A98"]] });
  // curtains with folds and ties
  for (const sd of [0, 1]) { const X = v => 250 + sd * 580 + (sd ? -v : v);
    cel(c, sp([[X(0), 226, 1], [X(160), 226], [X(70), 520], [X(118), 728], [X(-34), 734, 1]]), "#C9566A", { lw: 5, tones: [[sp([[X(52), 232], [X(34), 520], [X(56), 730], [X(12), 722], [X(14), 232]]), "#8E3458"], [sp([[X(118), 232], [X(66), 420], [X(60), 400], [X(90), 232]]), "#E97C84"]] });
    cel(c, oval(X(46), 514, 44, 17, sd ? 0.3 : -0.3), "#F2C14E", { lw: 5 }); }
  stroke(c, poly([[196, 222], [884, 222]], false), ink2, 16); stroke(c, poly([[196, 222], [884, 222]], false), "#C9964E", 8);
  // herb pot on the sill
  for (let i = 0; i < 26; i++) { const x = 360 + (r() - 0.5) * 90, y = 640 + (r() - 0.5) * 64; cel(c, oval(x, y, 17, 10, r() * 3), ["#5F8C6A", "#477458", "#7DAA78"][(r() * 3) | 0], { lw: 3, line: "#1E3A30" }); }
  cel(c, poly([[320, 662], [400, 662], [390, 714], [330, 714]]), "#C96A4A", { lw: 5, tones: [[poly([[372, 660], [404, 660], [394, 716], [368, 716]]), "#8E4048"]] });
  // wall clock
  cel(c, oval(980, 150, 74, 74), "#C9964E", { lw: 6 }); cel(c, oval(980, 150, 58, 58), "#FFF4DC", { lw: 4 });
  for (let i = 0; i < 12; i++) fill(c, oval(980 + Math.cos(i * 0.5236) * 46, 150 + Math.sin(i * 0.5236) * 46, 3.5, 3.5), ink2);
  stroke(c, poly([[980, 150], [980, 110]], false), ink2, 7); stroke(c, poly([[980, 150], [1006, 168]], false), ink2, 9);
  // wooden shelf with grain, jars with labels
  cel(c, poly([[-20, 560], [200, 560], [200, 592], [-20, 592]]), "#9A6446", { lw: 5, tones: [[poly([[-20, 580], [200, 580], [200, 592], [-20, 592]]), "#6E4040"]] });
  for (const y of [568, 575]) stroke(c, sp([[-20, y], [60, y + 3], [120, y - 2], [200, y + 1]], false), "#6E4040", 2.4);
  for (const [x, hh, col] of [[18, 96, "#E9A52A"], [86, 132, "#7FA77A"], [154, 76, "#E5605A"]]) { cel(c, sp([[x - 24, 560, 1], [x - 26, 560 - hh], [x, 560 - hh - 18], [x + 26, 560 - hh], [x + 24, 560, 1]]), col, { lw: 5, tones: [[poly([[x + 6, 300], [x + 40, 300], [x + 40, 562], [x + 6, 562]]), "rgba(40,10,60,0.3)"], [poly([[x - 18, 570 - hh], [x - 10, 570 - hh], [x - 10, 548], [x - 18, 548]]), "rgba(255,255,255,0.45)"]] }); cel(c, poly([[x - 17, 560 - hh * 0.62], [x + 17, 560 - hh * 0.62], [x + 17, 560 - hh * 0.32], [x - 17, 560 - hh * 0.32]]), "#FFF4DC", { lw: 3 }); }
  // copper pans on a rail
  stroke(c, poly([[868, 300], [1100, 300]], false), ink2, 18); stroke(c, poly([[868, 300], [1100, 300]], false), "#C9A46A", 9);
  for (const [x, rr] of [[920, 62], [1032, 84]]) { stroke(c, poly([[x, 300], [x, 392]], false), ink2, 16); cel(c, oval(x, 392 + rr, rr, rr), "#B96A4A", { lw: 6, tones: [[oval(x + rr * 0.5, 400 + rr, rr, rr), "#7C3E40"], [oval(x - rr * 0.4, 370 + rr, rr * 0.22, rr * 0.4, 0.6), "#FFC9A0"]] }); stroke(c, oval(x, 392 + rr, rr * 0.7, rr * 0.7), "rgba(80,30,40,0.45)", 4); }
  // the cabinets stop short of the sink rim: that gap is the invisible countertop
  c.fillStyle = "rgba(20,8,44,0.45)"; c.fillRect(0, cab - 26, W, 26);
  cel(c, poly([[-20, cab], [W + 20, cab], [W + 20, 1790], [-20, 1790]]), "#3E8C8A", { lw: 6 });
  cel(c, poly([[-20, cab], [W + 20, cab], [W + 20, cab + 26], [-20, cab + 26]]), "#5CB0A6", { lw: 4 });
  for (let x = 10; x < W; x += 268) {
    cel(c, poly([[x, cab + 46], [x + 240, cab + 46], [x + 240, 1750], [x, 1750]]), "#48A09A", { lw: 5, tones: [[poly([[x + 176, cab], [x + 260, cab], [x + 260, 1800], [x + 176, 1800]]), "#2F6E78"], [poly([[x + 8, cab + 54], [x + 22, cab + 54], [x + 22, 1742], [x + 8, 1742]]), "#79C8B8"]] });
    cel(c, poly([[x + 28, cab + 76], [x + 212, cab + 76], [x + 212, 1722], [x + 28, 1722]]), "#3F928E", { lw: 4, tones: [[poly([[x + 28, cab + 76], [x + 212, cab + 76], [x + 198, cab + 90], [x + 42, cab + 90], [x + 42, 1708], [x + 28, 1722]]), "#2A5E6A"], [poly([[x + 212, 1722], [x + 212, cab + 88], [x + 198, cab + 102], [x + 198, 1708], [x + 42, 1708], [x + 30, 1722]]), "#6FBEB0"]] });
    cel(c, oval(x + 188, cab + 150, 16, 16), "#F2C14E", { lw: 5, tones: [[oval(x + 195, cab + 157, 14, 14), "#B9852E"]] }); fill(c, oval(x + 182, cab + 144, 4.5, 4.5), "#FFF4C0");
  }
  dabs(c, poly([[0, cab], [W, cab], [W, 1790], [0, 1790]]), ["#6FC0B0", "#2A5E70", "#4F8E9A"], { box: [0, cab, W, 1790 - cab], n: 240, len: 80, th: 26, alpha: 0.16, ang: 1.5, jit: 0.2, seed: 8 });
  // a striped dish towel over one door
  cel(c, sp([[300, cab + 60, 1], [420, cab + 60, 1], [430, cab + 270], [392, cab + 256], [356, cab + 280], [316, cab + 262]]), "#F6E7CF", { lw: 5, deco: k => { for (const yy of [cab + 190, cab + 220]) { k.fillStyle = "#E5605A"; k.fillRect(290, yy, 160, 14); } k.fillStyle = "rgba(60,20,80,0.22)"; k.fillRect(390, cab + 50, 50, 240); } });
  stroke(c, poly([[288, cab + 60], [432, cab + 60]], false), ink2, 16); stroke(c, poly([[288, cab + 60], [432, cab + 60]], false), "#D8DCEA", 8);
  // floor boards
  const floor = poly([[-20, 1790], [W + 20, 1790], [W + 20, H], [-20, H]]); fill(c, floor, "#6A3F52");
  for (let i = -4; i < 10; i++) { const X = (x, y) => 540 + (x - 540) * (1 + (y - 1790) / 130 * 0.5); fill(c, poly([[X(i * 150, 1790), 1790], [X(i * 150 + 150, 1790), 1790], [X(i * 150 + 150, H), H], [X(i * 150, H), H]]), i % 2 ? "#8A5560" : "#77475A"); stroke(c, poly([[X(i * 150, 1790), 1790], [X(i * 150, H), H]], false), "#43243C", 4); }
  c.fillStyle = "rgba(20,8,40,0.35)"; c.fillRect(0, 1790, W, 22);
  // warm lamp
  stroke(c, poly([[540, -20], [540, 130]], false), ink2, 10);
  cel(c, sp([[440, 220, 1], [470, 150], [540, 126], [610, 150], [640, 220, 1]]), "#E9A52A", { lw: 6, tones: [[poly([[570, 100], [660, 100], [660, 240], [570, 240]]), "#AD641C"], [oval(488, 170, 14, 26, 0.7), "#FFD77A"]] });
  c.save(); c.globalCompositeOperation = "screen"; puff(c, 540, 240, 540, "#FFB44C", 0.42); puff(c, 540, 1000, 620, "#FF9A5C", 0.18); c.restore();
}
