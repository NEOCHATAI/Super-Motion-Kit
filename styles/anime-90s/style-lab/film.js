// film.js - "The Unseen House": every shot, cued to the word timings of the levelled 1.1x take.
// Characters move on 2s/3s (limited animation); cameras move on every output frame.
import { canvas, scratch, cels, boxes, fill, stroke, cel, ink, sp, oval, poly, path, lin, radial, rgba, mix, puff, dabs, rng, lerp, clamp, smoothstep, easeOut, W, H } from "./cel.js";
import { bust, hollis, head, mug } from "./hollis.js";
import { girl, bike, cat, pigeon, barber, onlooker, duck } from "./cast.js";
import { walker, climber, rider, boy, grandma, mini, sign, arrowDown, sticker, tumbleweed, camera90, scissors, barberShop, barberPole } from "./art2.js";
import { streetPlate, ghost, refract, house, kitchen, sky, cumulus, town, streakCloud, mailbox, fence, HOUSE, MOODS } from "./bg.js";
import { burst, streaks, glint, flare, aura, impact, post, title, shoutText, subtitle, sparkles, weave, textBoxes } from "./fx.js";

export const DUR = 53.8;
let WD = [];
export const setWords = w => { WD = w; };
const S = i => WD[i].s;

// ---------------- timing helpers ----------------
const q2 = t => Math.floor(t * 12 + 1e-6) / 12;               // drawings on 2s
const q3 = t => Math.floor(t * 8 + 1e-6) / 8;                 // drawings on 3s
const prog = (t, a, b) => clamp((t - a) / (b - a));
const ez = (t, a, b) => smoothstep(prog(t, a, b));
const spring = (t, t0, f = 16, d = 9) => (t < t0 ? 0 : 1 - Math.exp(-d * (t - t0)) * Math.cos(f * (t - t0)));
const during = (t, a, b) => t >= a && t < b;
const flap = t => [["talk", 0.75], ["talk", 0.3], ["smile", 0], ["talk", 0.55]][Math.floor(t * 8) % 4];
const blink = (t, times, base) => (times.some(b => t >= b && t < b + 0.11) ? "closed" : base);
function shake(t, t0, amp, dur = 0.35) {
  if (t < t0 || t > t0 + dur) return [0, 0];
  const k = (1 - (t - t0) / dur) * amp, r = rng(Math.floor(t * 30) + 3);
  return [(r() - 0.5) * 2 * k, (r() - 0.5) * 2 * k];
}
// camera: world point (x,y) at screen centre, zoom z; never shows past the edge of a w x h world
function cam(g, x, y, z, w = W, h = H, dx = 0, dy = 0) {
  z = Math.max(z, 1.004);
  const cx = clamp(x, W / 2 / z, w - W / 2 / z) + dx, cy = clamp(y, H / 2 / z, h - H / 2 / z) + dy;
  g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-cx, -cy);
}
const contact = (g, x, y, rx, ry, a = 0.32) => { g.save(); g.globalAlpha = a; fill(g, oval(x, y, rx, ry), "#241040"); g.restore(); };
const popText = (g, k, x, y, fn) => { const s = 1 + 0.06 * (1 - k); g.save(); g.translate(x, y); g.scale(s, s); g.translate(-x, -y); fn(); g.restore(); };
const GOLD = { tint: "#FFD9C0", rim: "#FFE08A", rdx: -6, rdy: 5, rimA: 0.9 };
const DAY = { rim: "#FFF2B8", rdx: -7, rdy: 6, rimA: 0.8 };

function sinkUnit(g, x, y, t, o = {}) {
  // the sink and its cat, with no counter under them
  g.save(); g.translate(x - 540, y - 1130);
  const ky = 1130;
  stroke(g, sp([[700, ky + 4], [700, ky - 130], [660, ky - 170], [612, ky - 150], [606, ky - 116]], false), "#2B141C", 34); stroke(g, sp([[700, ky + 4], [700, ky - 130], [660, ky - 170], [612, ky - 150], [606, ky - 116]], false), "#C9D4E4", 20);
  cel(g, sp([[300, ky - 4, 1], [780, ky - 4, 1], [748, ky + 92], [690, ky + 118], [390, ky + 118], [332, ky + 92]]), "#DDE6F2", { lw: 7, tones: [[sp([[600, ky - 20], [820, ky - 20], [780, ky + 140], [560, ky + 140], [690, ky + 80]]), "#9DABC8"]] });
  cat(g, 546, ky + 40, 1.16, { t, awake: o.awake });
  if (o.twitch) for (const [x0, y0, x1, y1] of [[360, -150, 338, -168], [372, -176, 358, -204], [356, -122, 330, -128]]) ink(g, poly([[x0, ky + y0], [x1, ky + y1]], false), 9, { col: "#FFF8EC", a: 0.2, b: 0.5 });
  cel(g, sp([[300, ky + 20, 1], [780, ky + 20, 1], [748, ky + 92], [690, ky + 118], [390, ky + 118], [332, ky + 92]]), "#DDE6F2", { lw: 7, tones: [[sp([[620, ky], [820, ky], [780, ky + 140], [560, ky + 140], [690, ky + 80]]), "#9DABC8"], [sp([[330, ky + 30], [352, ky + 30], [380, ky + 96], [360, ky + 92]]), "#FFFFFF"]] });
  cel(g, oval(540, ky + 20, 246, 15), "#EEF4FB", { lw: 6 });
  g.restore();
}

function bubbles(g, cx, cy, w, t, n = 52, seed = 8, tall = 120) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r(), x = cx + (r() - 0.5) * w * 0.94, ph = r() * 6.3, y = cy + 20 + a * tall - Math.abs(x - cx) * 0.1 + Math.sin(q3(t) * 3 + ph) * 3, rr = 20 + r() * 28;
    cel(g, oval(x, y, rr, rr * 0.92), "#F4FBFF", { lw: 3.6, line: "#6C6A9C", tones: [[oval(x + rr * 0.3, y + rr * 0.36, rr, rr), "#C4D3F2"]] });
    fill(g, oval(x - rr * 0.36, y - rr * 0.34, rr * 0.18, rr * 0.14), "#FFFFFF");
  }
}

function petals(g, t, n, seed, cols, fall = 150) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x0 = r() * 1200 - 60, y0 = r() * 2100, sp0 = 0.6 + r(), ph = r() * 6.3, rr = 9 + r() * 13;
    const y = ((y0 + t * fall * sp0) % 2100) - 90, x = x0 + Math.sin(t * 1.7 * sp0 + ph) * 46;
    fill(g, oval(x, y, rr, rr * 0.55, t * 2.2 * sp0 + ph), cols[i % cols.length]);
  }
}

// ---------------- shot 1: the rule ----------------
function s01(g, t, u) {
  const gy = 1580, bg = streetPlate("day", { gy }), tq = q3(t);
  g.save(); cam(g, 540, lerp(960, 978, u), lerp(1.006, 1.062, smoothstep(u)));
  g.drawImage(bg, 0, 0);
  refract(g, bg, 220, gy - 790, 640, 790, 9, t);
  ghost(g, 540, gy, 1, t, 1.35);
  mailbox(g, 178, gy + 150, 0.92, "day");
  contact(g, 470, gy + 14, 130, 20, 0.28); contact(g, 756, gy + 10, 92, 14, 0.24);
  const sip = during(t, 2.35, 3.2), k = ez(t, 2.2, 2.5) * (1 - ez(t, 3.1, 3.4));
  const wv = ez(t, 0.3, 0.6) * (1 - ez(t, 1.8, 2.1)), swing = Math.sin(tq * 13) * 0.35;
  cels(g, c => {
    hollis(c, 466, gy - 232 + Math.sin(tq * 2.2) * 6, 0.62, { mug: "R", armR: [0.42 + k * 0.08, 2.0 + k * 0.75], armL: [lerp(0.2, 1.75, wv), lerp(0.05, 1.05 + swing, wv)], handL: wv > 0.5 ? "open" : "relax", legL: [0.07, -0.04], legR: [0.1, -0.02], tilt: -0.05 + k * 0.05, t: tq, face: { eyes: sip ? "closed" : blink(t, [1.15], "open"), brows: "up", mouth: sip ? "flat" : "grin", cow: lerp(0.3, 0.9, spring(t, S(6), 18, 6)) } });
    cat(c, 752, gy - 296 + Math.sin(tq * 1.6) * 5, 0.8, { t: tq });
    pigeon(c, 262, gy - 466 + Math.sin(tq * 1.9 + 1) * 4, 0.86, { flip: true });
    duck(c, 826, gy - 548 + Math.sin(tq * 2.0 + 2) * 9, 1.05);
  }, DAY);
  sparkles(g, [[222, gy - 560, 30 + 14 * Math.max(0, Math.sin(t * 3))], [540, gy - 790, 38 + 16 * Math.max(0, Math.sin(t * 2.4 + 2))], [862, gy - 300, 32], [650, gy - 250, 22]], 0.95);
  g.restore();
  flare(g, 70 + u * 40, 150, 0.5);
  return { bloom: 0.2, vig: 0.22, text: () => {
    title(g, [["WHAT IF NOBODY COULD", "#FFF8EC", 56], ["SEE YOUR HOUSE", "#FFD23F", 82], ["UNLESS SOMEONE", "#FFF8EC", 66]], { y: 354 });
    const k2 = 1 - 0.07 * Math.max(0, Math.sin(prog(t, S(9), S(9) + 0.34) * Math.PI)) * -1;
    g.save(); g.translate(540, 612); g.scale(k2, k2); g.translate(-540, -612); title(g, [["SHARED IT?", "#FFD23F", 108]], { y: 651 }); g.restore();
  } };
}

// ---------------- shot 2: down the stairs nobody can see ----------------
const STEPS = 7, stepAt = k => 4.46 + k * 0.33;
function s02(g, t, u) {
  const gy = 1580, bg = streetPlate("day", { gy });
  const walk = prog(t, 4.34, 6.92), x = lerp(150, 668, walk), stair = k => 1180 + k * 62;
  const kf = clamp((t - stepAt(0)) / 0.33, 0, STEPS), ki = Math.floor(kf), y = lerp(stair(ki), stair(Math.min(STEPS, ki + 1)), smoothstep((kf - ki - 0.55) / 0.45));
  g.save(); cam(g, lerp(430, 640, smoothstep(walk)), lerp(850, 1120, smoothstep(walk)), 1.22);
  g.drawImage(bg, 0, 0); ghost(g, 540, gy, 1, t, 1.1);
  mailbox(g, 178, gy + 150, 0.92, "day");
  // each step only shows as a glint where a slipper lands
  for (let k = 0; k <= STEPS; k++) {
    const age = t - stepAt(k); const a = age < -0.1 ? 0.1 : Math.max(0.16, 1 - age * 1.3);
    g.save(); g.globalCompositeOperation = "screen"; stroke(g, poly([[150 + k * 74 - 62, stair(k)], [150 + k * 74 + 52, stair(k)], [150 + k * 74 + 52, stair(k) + 30]], false), `rgba(225,248,255,${a})`, 7); g.restore();
    if (age > 0 && age < 0.3) glint(g, 150 + k * 74 + 50, stair(k), 40 * (1 - age / 0.3), 1);
  }
  contact(g, x, gy + 12, 110, 18, 0.2);
  cels(g, c => {
    walker(c, x, y + 4, 0.7, q2(t) * Math.PI / 0.33, { mugHand: true, toast: ez(t, S(13), S(13) + 0.2) * (1 - ez(t, 6.35, 6.6)), t: q2(t), face: { eyes: t < 6.5 ? "happy" : "open", mouth: during(t, S(15), 6.92) ? "smile" : "grin", cow: lerp(0.4, 1, spring(t, S(12), 17, 6)) } });
    cat(c, 962, gy - 520, 0.6, { t: q3(t) });
  }, DAY);
  g.restore();
  return { bloom: 0.2, vig: 0.22 };
}

// ---------------- shot 3: BONK (the first of two impact frames) ----------------
function s03(g, t) {
  const t0 = 6.92, dt = t - t0, isImpact = dt < 0.083;
  const [dx, dy] = shake(t, t0, 26, 0.4);
  g.save(); cam(g, 540, 1000, 1.18, W, H, dx, dy);
  g.drawImage(streetPlate("day", { gy: 1580 }), 0, 0);
  if (dt < 0.45) burst(g, 540, 960, { n: 120, inner: 430 + dt * 500, col: "#2B141C", wide: 0.018, alpha: 1 - dt * 1.6, seed: 17 + Math.floor(t * 12) % 3 });
  const k = spring(t, t0, 22, 7), slide = ez(t, 7.45, 8.06) * 120;
  cels(g, c => {
    c.save(); c.translate(540, 952 + slide); c.scale(lerp(1.2, 1.04, k), lerp(0.86, 0.97, k));
    bust(c, 0, 0, 1.4, { eyes: dt < 0.55 ? "squeeze" : "shock", brows: "up", mouth: "wobble", cow: lerp(0.9, -0.95, spring(t, t0 + 0.12, 13, 5)), slip: lerp(30, 20, k) + slide * 0.12, sweat: dt > 0.6 });
    c.restore();
  });
  g.restore();
  if (isImpact) impact(g, { lo: 92, hi: 152 });
  g.save(); g.globalCompositeOperation = "screen";
  for (let i = 0; i < 3; i++) { const rr = 90 + (dt * 640 + i * 90), a = Math.max(0, 0.9 - dt * 1.1 - i * 0.12); if (a > 0) stroke(g, oval(540 + dx, 1040 + dy, rr, rr * 0.9), `rgba(235,250,255,${a})`, 11 - i * 2); }
  g.restore();
  if (dt < 0.6) for (const [x, y, r] of [[180, 700, 70], [900, 640, 96], [950, 1010, 44], [150, 1150, 52]]) glint(g, x, y, r * (1 - dt), 1);
  return { bloom: isImpact ? 0.05 : 0.2, vig: 0.16, text: () => popText(g, spring(t, t0, 24, 10), 540, 460, () => shoutText(g, "BONK!", 540, 520, 188, { rot: -0.09 })) };
}

// ---------------- shot 4: a sign, then a BIGGER sign ----------------
const GIANT = (g, cx, by, gy) => {
  sign(g, cx, gy, 720, 440, by, [["NO, REALLY.", 84, 150, "#2B3A6A"], ["HOUSE.", 158, 360]], { post: 54 });
  arrowDown(g, cx, by + 500, 0.9);
};
function mallet(g, x, y, ang, s) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  cel(g, poly([[-10, 20], [10, 20], [10, -110], [-10, -110]]), "#B07A4F", { lw: 5 });
  cel(g, sp([[-52, -168, 1], [52, -168, 1], [58, -140], [52, -112, 1], [-52, -112, 1], [-58, -140]]), "#7E5033", { lw: 6, tones: [[poly([[-70, -134], [70, -134], [70, -100], [-70, -100]]), "#59362A"]] });
  g.restore();
}
function s04(g, t) {
  const t1 = S(20), t2 = S(22), gy = 1640;
  const [dx, dy] = shake(t, t2 + 0.12, 30, 0.4);
  const wide = ez(t, t2 - 0.16, t2 + 0.06);
  g.save(); cam(g, lerp(505, 540, wide), lerp(1380, 950, wide), lerp(1.3, 1.02, wide), W, H, dx, dy);
  g.drawImage(streetPlate("day", { gy: 1580 }), 0, 0); ghost(g, 540, 1580, 1, t, 0.7);
  const down = ez(t, t2 - 0.14, t2 + 0.12), settle = spring(t, t2 + 0.12, 26, 10);
  if (t < t2 - 0.05) { sign(g, 364, 1640, 430, 220, 1180 + (t >= t1 ? 22 : 0) + (t >= t1 + 0.24 ? 22 : 0), [["HOUSE HERE", 46, 84]], { post: 24 }); if (t > t1) arrowDown(g, 364, 1352 + Math.sin(t * 9) * 8, 0.7); }
  if (t > t2 - 0.14) { const by = lerp(-640, 470, down) - (1 - settle) * (down >= 1 ? 46 : 0); GIANT(g, 540, by, by + (gy - 470)); }
  if (t > t2 + 0.12) for (const sd of [-1, 1]) { const a = t - t2 - 0.12; g.save(); g.globalAlpha = Math.max(0, 0.9 - a * 1.2); for (let i = 0; i < 5; i++) fill(g, oval(540 + sd * (240 + i * 46 + a * 300), gy - 10 - i * 12 - a * 60, 46 + a * 60 - i * 5, 30 + a * 30), "#EFE6D2"); g.restore(); }
  const hit = (during(t, t1 - 0.04, t1 + 0.1) || during(t, t1 + 0.22, t1 + 0.34));
  const proud = t > t2 + 0.3, hx = proud ? 826 : 752;
  contact(g, hx, 1752, 130, 22);
  cels(g, c => {
    const h = hollis(c, hx, 1750, 0.66, proud
      ? { armL: [0.9, -2.1], armR: [0.9, -2.1], handL: "fist", handR: "fist", face: { eyes: "happy", brows: "up", mouth: "grin", cow: 1, turn: -0.5 } }
      : { armL: hit ? [2.0, 0.5] : [2.35, 0.75], handL: "fist", armR: [0.2, -0.1], lean: hit ? -0.1 : 0, face: { eyes: "open", brows: "determined", mouth: hit ? "talk" : "smile", cow: 0.6, turn: -0.65 } });
    if (!proud) mallet(c, h.hands[0][0], h.hands[0][1], hit ? -1.42 : -0.4, 0.9);
  }, DAY);
  g.restore();
  return { bloom: 0.18, vig: 0.22 };
}

// ---------------- shot 5: people love the sign ----------------
function s05(g, t, u) {
  const cx = lerp(560, 676, smoothstep(u)), bg = streetPlate("day", { w: 1400, gy: 1580 });
  g.save(); cam(g, cx, 960, 1.004, 1400, H);
  g.drawImage(bg, 0, 0); ghost(g, 1080, 1580, 0.7, t, 1);
  GIANT(g, 636, 450, 1650);
  const snap = S(27);
  contact(g, 1056, 1668, 92, 16);
  cels(g, c => hollis(c, 1056, 1668, 0.56, { armL: [0.05, 0.05], armR: [0.05, 0.05], face: { eyes: "half", brows: "flat", mouth: "flat", cow: -0.8, turn: -0.7 } }), DAY);
  cels(g, c => {
    onlooker(c, 410, 1790 + Math.sin(q3(t) * 3) * 6, 0.8, 27, { style: 1 });
    onlooker(c, 760, 1830, 0.86, 52, { style: 3, point: -1 });
    camera90(c, 596, 1560, 1.05);
  }, DAY);
  // little hearts: they adore it
  for (let i = 0; i < 3; i++) { const a = t - (S(25) + i * 0.22); if (a < 0) continue; const x = [330, 470, 850][i], y = [1330, 1400, 1360][i] - a * 60, k = spring(t, S(25) + i * 0.22, 14, 7);
    g.save(); g.translate(x, y); g.scale(k, k); cel(g, oval(0, 0, 54, 46), "#FFF8EC", { lw: 6 }); cel(g, sp([[0, 24, 1], [-28, -2], [-22, -22], [-8, -22], [0, -8, 1], [8, -22], [22, -22], [28, -2]]), "#F2607A", { lw: 5 }); g.restore(); }
  if (t > snap && t < snap + 0.4) glint(g, 574, 1542, 150 * (1 - (t - snap) / 0.4), 1);
  g.restore();
  return { bloom: 0.2, vig: 0.24 };
}

// ---------------- shot 6: price drop, price drop again ----------------
function s06(g, t) {
  const a = S(29), b = S(32), k1 = ez(t, a - 0.08, a + 0.04), k2 = ez(t, b - 0.08, b + 0.04);
  const [dx, dy] = t < b ? shake(t, a, 16, 0.25) : shake(t, b, 24, 0.3);
  g.save(); cam(g, 540, 1000, lerp(1.04, 1.1, prog(t, 12.46, 15.22)), W, H, dx, dy);
  g.drawImage(streetPlate("day", { gy: 1580 }), 0, 0); ghost(g, 540, 1580, 1, t, 0.6);
  sign(g, 640, 1990, 540, 560, 600, [["FOR SALE", 76, 112, "#2B3A6A"]], { post: 44 });
  // a little drawing of the house that should be there
  g.save(); g.setLineDash([18, 14]); stroke(g, poly([[500, 1090], [500, 920], [640, 810], [780, 920], [780, 1090], [500, 1090]], false), "#8FA9CE", 7); g.restore();
  if (t > a - 0.08) sticker(g, 636, 870, 150, "PRICE DROP", 50, k1, -0.12);
  if (t > b - 0.08) sticker(g, 660, 1028, 160, "AGAIN!", 78, k2, 0.1);
  for (const [x, t0] of [[444, a], [838, b]]) if (t > t0) arrowDown(g, x, 1190 + (1 - Math.abs(Math.sin((t - t0) * 7))) * 22, 0.74);
  const slap = during(t, a - 0.1, a + 0.22) || during(t, b - 0.1, b + 0.22), desperate = t > b;
  cels(g, c => hollis(c, 206, 2110, 1.04, { armR: slap ? [1.62, 0.42] : [0.5, 0.9], handR: slap ? "open" : "fist", armL: desperate ? [0.7, -2.0] : [0.3, -0.2], lean: slap ? 0.07 : 0, face: { eyes: desperate ? "shock" : "narrow", brows: desperate ? "sad" : "determined", mouth: desperate ? "wobble" : "grin", cow: desperate ? -0.2 : 0.7, sweat: desperate, turn: 0.55 } }), DAY);
  g.restore();
  return { bloom: 0.18, vig: 0.24 };
}

// ---------------- shot 7: cheap and invisible is still invisible ----------------
function s07(g, t, u) {
  const k = smoothstep(u), bg = streetPlate("day", { gy: 1580 });
  g.save(); cam(g, lerp(470, 540, k), lerp(1480, 1300, k), lerp(1.72, 1.3, k));
  g.drawImage(bg, 0, 0); ghost(g, 540, 1580, 1, t, lerp(0.25, 0.7, ez(t, S(39), S(40))));
  sign(g, 364, 1640, 300, 190, 1236, [["FOR SALE", 46, 74, "#2B3A6A"]], { post: 18 });
  sticker(g, 364, 1378, 74, "AGAIN!", 36, 1, 0.12);
  contact(g, 596, 1660, 76, 13);
  cels(g, c => hollis(c, 596, 1660, 0.46, { armL: [0.05, 0.05], armR: [0.05, 0.05], tilt: 0.1, face: { eyes: t > S(40) ? "closed" : "half", brows: "sad", mouth: "frown", cow: -1 } }), DAY);
  const wx = lerp(-120, 1220, prog(t, 15.3, 18.05)), bounce = Math.abs(Math.sin(q2(t) * 6.4)) * 70;
  contact(g, wx, 1668, 90 - bounce * 0.4, 16, 0.24);
  tumbleweed(g, wx, 1592 - bounce, 74, q2(t) * 6);
  g.restore();
  streaks(g, 0.03, { n: 16, alpha: 0.28, th: 4, col: "#FFFFFF", seed: 40 + (Math.floor(t * 8) % 4), clear: 200 });
  return { bloom: 0.2, vig: 0.22 };
}

// ---------------- shot 8: up the invisible roof, then the eyes ----------------
function s08(g, t, u) {
  const k = smoothstep(u), x = lerp(330, 540, u), y = lerp(1560, 1110, u), gy = 1580;
  g.save(); cam(g, lerp(460, 540, k), lerp(1330, 820, k), 1.28);
  g.drawImage(streetPlate("gold", { gy }), 0, 0); ghost(g, 540, gy, 1, t * 2, 1.5);
  flare(g, 130, 620, 0.4);
  cels(g, c => { climber(c, x, y, 0.62, q2(t) * 14, { cow: 0.9, rot: 0.2 }); cat(c, 792, gy - 330, 0.6, { t: q3(t) }); }, GOLD);
  for (let i = 0; i < 4; i++) { const a = t - (18.2 + i * 0.28); if (a > 0 && a < 0.26) glint(g, x - 130 + (i % 2) * 260, y - 470 - 20, 52 * (1 - a / 0.26), 1); }
  g.restore();
  streaks(g, 1.57, { n: 22, alpha: 0.3, th: 5, col: "#FFF4D2", seed: 3 + (Math.floor(t * 12) % 3), clear: 260 });
  return { bloom: 0.34, vig: 0.3 };
}
function s08b(g, t, u) {
  const t0 = 19.42, open = ez(t, t0, t0 + 0.12);
  g.fillStyle = "#150A24"; g.fillRect(0, 0, W, H);
  g.save(); g.translate(-((q2(t) * 2600) % 500), 0); streaks(g, 0, { n: 130, col: "#6C4C9C", alpha: 0.7, th: 12, seed: 21 }); g.restore();
  g.save(); g.translate(((q2(t) * 1900) % 300), 0); streaks(g, 0, { n: 40, col: "#B8479A", alpha: 0.5, th: 8, seed: 5 }); g.restore();
  const half = lerp(20, 370, open);
  g.save(); g.beginPath(); g.moveTo(0, 960 - half + 40); g.lineTo(W, 960 - half - 40); g.lineTo(W, 960 + half - 40); g.lineTo(0, 960 + half + 40); g.clip();
  fill(g, poly([[0, 0], [W, 0], [W, H], [0, H]]), "#FBD0AC");
  const z = lerp(4.4, 4.75, u);
  cels(g, c => { c.save(); c.translate(540, 983); c.scale(z, z); head(c, { part: "head", eyes: t < S(48) ? "narrow" : "open", detail: true, brows: "determined", mouth: "none", cow: 0, lw: 1.5 }); c.restore(); });
  g.restore();
  stroke(g, poly([[0, 960 - half + 40], [W, 960 - half - 40]], false), "#FFF8EC", 12); stroke(g, poly([[0, 960 + half + 40], [W, 960 + half - 40]], false), "#FFF8EC", 12);
  const gk = spring(t, S(48), 16, 6);
  if (t > S(48)) { glint(g, 940, 800, 190 * gk, 1); glint(g, 190, 1096, 66 * gk, 0.9); }
  return { bloom: 0.24, vig: 0.3 };
}

// ---------------- shot 9: the scream (second impact frame) ----------------
function s09(g, t, u) {
  const t1 = S(49), t2 = S(50), seed = Math.floor(t * 8) % 4, inhale = t < t1;
  const [dx, dy] = t < t2 ? shake(t, t1, 34, 0.6) : shake(t, t2, 40, 0.8);
  g.fillStyle = radial(g, 540, 1060, 50, 1300, [[0, "#FFE27A"], [0.3, "#F4622E"], [0.68, "#9A1F4C"], [1, "#2A0A34"]]); g.fillRect(0, 0, W, H);
  dabs(g, null, ["#FFB03A", "#C22F4A", "#5A1148"], { box: [0, 0, W, H], n: 220, len: 380, th: 40, alpha: 0.18, ang: 1.57, jit: 0.2, seed: 2 });
  burst(g, 540, 1060, { n: 170, inner: inhale ? 760 : 520, col: "#FFF4D2", wide: 0.012, alpha: 0.8, seed: 5 + seed });
  if (!inhale) aura(g, 540, 2000, 1160, 1550 * lerp(0.5, 1, spring(t, t1, 12, 7)), ["rgba(255,92,40,0.75)", "rgba(255,190,60,0.85)", "rgba(255,246,190,0.9)"], 7 + seed);
  g.save(); cam(g, 540, 1030, lerp(1.004, 1.075, u), W, H, dx, dy);
  const jit = rng(Math.floor(t * 24));
  cels(g, c => bust(c, 540 + (inhale ? 0 : (jit() - 0.5) * 9), 1030 + (inhale ? 30 : (jit() - 0.5) * 9), 1.5, inhale
    ? { eyes: "closed", brows: "determined", mouth: "o", open: 1, cow: 0.4, shrug: 44 }
    : { eyes: "squeeze", brows: "angry", mouth: "shout", cow: 1, shrug: 26 }), { rim: "#FFE27A", rdx: 16, rdy: 14, rimA: 1 });
  g.restore();
  if (!inhale) {
    streaks(g, -1.57, { n: 40, alpha: 0.45, th: 6, clear: 330, col: "#FFF4D2", seed: 13 + seed });
    const fly = ((t - t1) * 2.2) % 1;
    for (const [x, y, a] of [[300, 1250, 2.5], [250, 1180, 2.9], [790, 1250, 0.6], [842, 1170, 0.25]]) { g.save(); g.globalAlpha = 1 - fly; cel(g, oval(x + Math.cos(a) * fly * 190, y + Math.sin(a) * fly * 130 + fly * fly * 120, 30, 11, a), "#FFF8EC", { lw: 5 }); g.restore(); }
  }
  if (t >= t1 && t < t1 + 0.083) impact(g, { lo: 110, hi: 178, spot: [232, 52, 60] });
  return { bloom: 0.34, vig: 0.28, text: () => {
    if (t >= t1) popText(g, spring(t, t1, 24, 10), 540, 430, () => shoutText(g, "GRANITE!", 540, 478, 134, { rot: -0.07 }));
    if (t >= t2) popText(g, spring(t, t2, 24, 10), 540, 590, () => shoutText(g, "COUNTERTOPS!!", 540, 622, 80, { rot: -0.06 }));
  } };
}

// ---------------- shot 10: a pigeon leaves (the one held shot) ----------------
function s10(g, t) {
  const gy = 1580, go = S(53), a = t - go;
  g.save(); cam(g, 575, 940, 1.34);
  g.drawImage(streetPlate("gold", { gy }), 0, 0); ghost(g, 540, gy, 1, 0.4 + t * 0.2, 1.2);
  contact(g, 470, gy + 20, 90, 14, 0.2);
  cels(g, c => {
    hollis(c, 440, 905 + Math.sin(q3(t) * 5) * 4, 0.5, { armL: [0.12, 0], armR: [0.12, 0], lean: lerp(0, 0.1, ez(t, go + 0.2, go + 0.5)), face: { eyes: t < go + 0.15 ? "open" : "half", brows: t < go ? "neutral" : "sad", mouth: t < go ? "talk" : "flat", open: 0.2, cow: lerp(0.2, -1, ez(t, go + 0.15, go + 0.6)), turn: 0.6 } });
    cat(c, 800, gy - 300, 0.6, { t: q3(t) });
    if (a < 0) pigeon(c, 704, 918, 0.8, { flip: t > go - 0.25 });
    else { const aq = q2(t) - go; pigeon(c, 704 + Math.max(0, aq) * 700, 918 - Math.max(0, aq) * 420 - Math.sin(Math.max(0, aq) * 9) * 24, 0.8, { flip: true, fly: 0.2 + Math.max(0, aq) * 4.5 }); }
  }, GOLD);
  if (a > 0.1) { const f = q2(t) - go; g.save(); g.translate(700 + Math.sin(f * 7) * 36, 880 + f * 190); g.rotate(Math.sin(f * 7) * 0.7); cel(g, sp([[-34, 0], [-6, -11], [34, -4, 1], [0, 9]]), "#8E9BC0", { lw: 4 }); stroke(g, poly([[-40, 3], [30, -3]], false), "#3E4464", 3); g.restore(); }
  g.restore();
  return { bloom: 0.34, vig: 0.32 };
}

// ---------------- shot 11: the girl rides in, then asks ----------------
function twoShotBack(g, t, z = 1) {
  g.save(); g.translate(540, 1500); g.scale(1.34, 1.34); g.translate(-540, -1500);
  g.drawImage(streetPlate("gold", { gy: 1250, noPole: true }), 0, 0); ghost(g, 540, 1250, 0.94, t * 0.4, 1);
  g.restore();
}
function seat(g) {
  const floor = 1896, hs = 1.42;
  cel(g, poly([[540, floor - 168 * hs], [1120, floor - 168 * hs], [1120, floor - 128 * hs], [540, floor - 128 * hs]]), "#E2BB9C", { lw: 6 });
  cel(g, poly([[556, floor - 128 * hs], [1120, floor - 128 * hs], [1120, floor + 60], [556, floor + 60]]), "#A9767E", { lw: 6, tones: [[poly([[880, 0], [1130, 0], [1130, 2000], [940, 2000]]), "#8A5A70"]] });
}
const sitting = face => ({ knees: true, hipY: 330, thigh: 0.6, lean: 0.03, tilt: 0.09, legL: [2.3, -2.28], legR: [2.3, -2.28], armL: [0.34, -0.98], armR: [0.34, -0.98], face });
function s11(g, t, u) {
  const stop = 24.9, k = easeOut(prog(t, 23.8, stop)), x = lerp(-300, 262, k), bell = 24.1;
  g.save(); cam(g, 540, lerp(1000, 960, u), lerp(1.05, 1.004, u));
  twoShotBack(g, t);
  flare(g, 130, 330, 0.5);
  contact(g, x, 1892, 240, 30); contact(g, 786, 1896, 290, 36);
  seat(g);
  const up = t > bell + 0.25;
  cels(g, c => {
    hollis(c, 794, 1882, 1.42, sitting({ eyes: up ? "open" : "closed", brows: "sad", mouth: up ? "o" : "frown", open: 0.1, cow: up ? -0.5 : -1, gloom: !up, turn: -0.65 }));
    rider(c, x, 1884, 1.1, (t < stop ? q2(t) : stop) * 10, { tilt: t > stop ? 0.14 : 0.03, face: { turn: 0.85, mouth: t > stop ? "talk" : "grin", open: 0.3 } });
  }, GOLD);
  if (during(t, bell, bell + 0.5)) for (let i = 0; i < 3; i++) { const a = (t - bell) * 2; g.save(); g.globalAlpha = 1 - a; stroke(g, oval(x + 90, 1560, 50 + a * 90 + i * 24, 40 + a * 70 + i * 18), "#FFF4C0", 6); g.restore(); }
  if (t < stop) streaks(g, 0, { n: 20, alpha: 0.42 * (1 - k), th: 7, col: "#FFF4D2", seed: 8 + (Math.floor(t * 12) % 3), clear: 120 });
  g.restore();
  return { bloom: 0.36, vig: 0.3 };
}
function s11b(g, t, u) {
  const ask = S(59), talking = during(t, ask, S(63) + 0.28), [m, op] = talking ? flap(t) : ["smile", 0];
  g.save(); cam(g, 540, lerp(960, 1010, u), lerp(1.004, 1.06, smoothstep(u)));
  twoShotBack(g, t);
  flare(g, 130, 330, 0.5);
  contact(g, 296, 1892, 220, 32); contact(g, 786, 1896, 290, 36);
  seat(g);
  const lean = ez(t, ask - 0.2, ask + 0.15);
  cels(g, c => {
    bike(c, 20, 1800, 1.1);
    girl(c, 292, 1884, 1.62, { lean: 0.04 + lean * 0.06, tilt: 0.04 + lean * 0.08, armL: [0.16, -0.1], armR: [0.5, -1.45], legL: [0.06, 0], legR: [0.1, -0.04], face: { eyes: blink(t, [25.2, 26.4], "open"), mouth: m === "smile" ? "smile" : "talk", open: op, look: [8, 1] } });
    hollis(c, 794, 1882, 1.42, sitting({ eyes: blink(t, [25.75], t > ask + 0.4 ? "soft" : "open"), brows: "sad", mouth: "smile", cow: lerp(-0.9, -0.55, ez(t, ask, 26.5)), turn: -0.6 }));
    cat(c, 912, 690 + Math.sin(q3(t) * 1.8) * 6, 0.58, { t: q3(t) });
  }, { tint: "#FFD6BC", rim: "#FFE08A", rdx: -11, rdy: 8, rimA: 1 });
  sparkles(g, [[232, 480, 30], [800, 440, 24], [1004, 770, 20]], 0.8);
  g.restore();
  return { bloom: 0.36, vig: 0.3, text: () => { if (t >= ask) subtitle(g, ["What's it like in there?"], 560, 56); } };
}

// ---------------- shot 12: too tired to brag ----------------
function s12(g, t, u) {
  g.fillStyle = lin(g, 0, 0, 0, H, [[0, "#6A4C96"], [0.45, "#E4879C"], [0.75, "#FFC08A"], [1, "#FFE6B0"]]); g.fillRect(0, 0, W, H);
  const r = rng(31);
  g.save(); g.globalCompositeOperation = "screen";
  for (let i = 0; i < 34; i++) { const x = r() * W, y = (r() * H - (t - 26.7) * (14 + r() * 30) + H) % H, rr = 24 + r() * 90; fill(g, oval(x, y, rr, rr), `rgba(255,${215 + (r() * 40 | 0)},${190 + (r() * 50 | 0)},${0.09 + r() * 0.13})`); stroke(g, oval(x, y, rr, rr), "rgba(255,240,220,0.16)", 3); }
  g.restore();
  const lift = ez(t, S(68) - 0.1, S(68) + 0.35), tru = t > S(71);
  g.save(); cam(g, 540, lerp(1000, 975, u), lerp(1.004, 1.1, u));
  cels(g, c => bust(c, 540, lerp(990, 940, lift), 1.78, { eyes: lift < 0.5 ? "closed" : blink(t, [28.3], "soft"), brows: "sad", mouth: tru ? "smile" : "flat", cow: lerp(-0.9, -0.15, ez(t, S(70), S(71) + 0.3)), tilt: 0, blush: tru, look: [0, lerp(8, 0, lift)] }), { tint: "#FFE0D0", rim: "#FFF0C0", rdx: -14, rdy: 10, rimA: 1 });
  g.restore();
  petals(g, q2(t), 16, 12, ["#FFD7DF", "#FFC0CE", "#FFF0E0"], 120);
  if (tru) sparkles(g, [[196, 640, 56 * spring(t, S(71), 14, 6)], [890, 780, 38 * spring(t, S(71) + 0.12, 14, 6)]], 1);
  return { bloom: 0.38, vig: 0.28 };
}

// ---------------- shot 13: my cat sleeps in the sink ----------------
function s13(g, t, u) {
  const k = easeOut(prog(t, 29.4, 30.9));
  g.save(); cam(g, 540, lerp(980, 880, 1 - k), lerp(2.3, 1.5, k));
  g.drawImage(streetPlate("gold", { gy: 1700, noPole: true }), 0, 0); ghost(g, 540, 1700, 1.1, t * 0.4, 1.2);
  cels(g, c => sinkUnit(c, 540, 900, q3(t), { twitch: during(t, S(74), S(74) + 0.17) || during(t, S(77), S(77) + 0.17) }), GOLD);
  g.save(); g.globalCompositeOperation = "screen"; puff(g, 540, 860, 420, "#FFE6A0", 0.24); g.restore();
  g.restore();
  for (let i = 0; i < 3; i++) { const a = ((t - 29.5) * 0.7 + i * 0.33) % 1; g.save(); g.globalAlpha = Math.sin(a * Math.PI); title(g, [["z", "#FFF8EC", 34 + i * 12]], { x: 300 - a * 60 - i * 14, y: 700 - a * 190 }); g.restore(); }
  sparkles(g, [[150, 560, 30], [930, 760, 40]], 0.9);
  textBoxes.splice(0, textBoxes.length, ...textBoxes.filter(b => b.text !== "z"));
  return { bloom: 0.36, vig: 0.3, text: () => subtitle(g, ["My cat sleeps", "in the sink."], 1152, 56) };
}

// ---------------- shot 14: she tells a friend ... POP ----------------
function s14(g, t, u) {
  g.save(); cam(g, 540, 1180, lerp(1.1, 1.18, u));
  g.drawImage(streetPlate("gold", { gy: 1360 }), 0, 0); ghost(g, 540, 1360, 1, t, 0.8);
  const told = t > S(81), [m, op] = during(t, S(78), S(81) + 0.2) ? flap(t) : ["smile", 0];
  contact(g, 330, 1796, 180, 26); contact(g, 780, 1800, 180, 26);
  cels(g, c => {
    girl(c, 322, 1790, 1.46, { lean: 0.13, tilt: 0.12, armR: [1.5, 1.95], handR: "open", armL: [0.2, -0.1], face: { eyes: "happy", mouth: m === "smile" ? "smile" : "talk", open: op, turn: 0.8 } });
    boy(c, 782, 1794, 1.46, { tilt: told ? 0.06 : -0.12, armL: told ? [1.3, 2.2] : [0.2, -0.1], armR: told ? [1.3, 2.2] : [0.2, -0.1], face: { eyes: told ? "shock" : "open", mouth: told ? "o" : "smile", turn: -0.6 } });
  }, GOLD);
  // the secret itself: little curls of sound
  for (let i = 0; i < 3; i++) { const a = ((t - 31.3) * 1.6 + i * 0.33) % 1; if (t < 31.35) continue; g.save(); g.globalAlpha = Math.sin(a * Math.PI); ink(g, sp([[480 + a * 120, 1060], [504 + a * 120, 1040], [504 + a * 120, 1000], [482 + a * 120, 982]], false), 12, { col: "#FFF8EC" }); g.restore(); }
  g.restore();
  return { bloom: 0.34, vig: 0.3 };
}
function bigBrick(g, x, y, w, h, sx, sy, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, sy);
  const d = w * 0.16, e = d * 0.62, lw = Math.max(4, w * 0.021);
  cel(g, poly([[-w / 2, -h / 2], [-w / 2 + d, -h / 2 - e], [w / 2 + d, -h / 2 - e], [w / 2, -h / 2]]), "#EA9A62", { lw });
  cel(g, poly([[w / 2, -h / 2], [w / 2 + d, -h / 2 - e], [w / 2 + d, h / 2 - e], [w / 2, h / 2]]), "#8A3A38", { lw });
  cel(g, poly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]), "#C96440", { lw, tones: [[poly([[-w / 2, h * 0.16], [w / 2, -h * 0.06], [w / 2, h / 2], [-w / 2, h / 2]]), "#A4483A"], [poly([[-w / 2 + w * 0.04, -h / 2 + h * 0.07], [w * 0.34, -h / 2 + h * 0.07], [w * 0.27, -h / 2 + h * 0.17], [-w / 2 + w * 0.04, -h / 2 + h * 0.17]]), "#F0A066"]] });
  const r = rng(4); for (let i = 0; i < 30; i++) fill(g, oval((r() - 0.5) * (w * 0.9), (r() - 0.5) * (h * 0.85), w * (0.006 + r() * 0.017), w * (0.004 + r() * 0.01)), "rgba(80,24,30,0.38)");
  for (let i = 0; i < 7; i++) fill(g, oval(-w / 2 + d * 0.6 + r() * (w * 0.9), -h / 2 - e * (0.3 + r() * 0.5), w * 0.04, e * 0.14), "rgba(255,236,206,0.75)");
  ink(g, sp([[w * 0.22, h / 2], [w * 0.17, h * 0.24], [w * 0.23, h * 0.1], [w * 0.2, -h * 0.02]], false), lw * 0.9, { a: 0.1, b: 0.7 });
  g.restore();
}
function s14b(g, t, u) {
  const pop = S(82), t0 = 32.34, whip = prog(t, t0, t0 + 0.13);
  const [dx, dy] = shake(t, pop, 22, 0.35);
  g.save(); cam(g, lerp(300, 540, easeOut(whip)), 960, lerp(1.35, 1.03, easeOut(whip)) + u * 0.05, W, H, dx, dy);
  g.drawImage(streetPlate("gold", { gy: 1500 }), 0, 0); ghost(g, 540, 1500, 1.34, t * 0.5, 1.3);
  const k = spring(t, pop, 20, 6.5), wob = Math.sin((t - S(84)) * 22) * Math.exp(-6 * Math.max(0, t - S(84))) * (t > S(84) ? 0.14 : 0);
  if (t >= pop) {
    g.save(); g.globalCompositeOperation = "screen"; puff(g, 540, 900, 520, "#FFE6A0", 0.55 * Math.max(0.35, 1 - (t - pop))); g.restore();
    burst(g, 540, 900, { n: 70, inner: 330 + (t - pop) * 280, col: "#FFF4D2", wide: 0.012, alpha: Math.max(0, 0.9 - (t - pop) * 1.5), seed: 33 });
    bigBrick(g, 540, 900 + Math.sin(q2(t) * 3) * 12, 470, 220, lerp(0.2, 1, k) + (1 - k) * 0.5 * (t - pop < 0.15 ? 1 : 0), lerp(0.2, 1, k), -0.08 + wob);
    sparkles(g, [[296, 780, 70 * k], [806, 1006, 50 * k], [770, 740, 36 * k]], 1);
  }
  contact(g, 236, 1884, 130, 22); contact(g, 850, 1890, 130, 22);
  cels(g, c => {
    girl(c, 236, 1880, 0.92, { armR: t >= pop ? [2.45, 0.2] : [0.4, -0.2], handR: "point", tilt: 0.1, face: { eyes: "open", mouth: "grin", look: [8, -8], turn: 0.5 } });
    boy(c, 850, 1886, 0.92, { armL: t >= pop ? [2.5, 0.35] : [0.3, -0.1], armR: [0.4, -0.2], tilt: -0.1, face: { eyes: t >= pop ? "shock" : "open", mouth: "o", turn: -0.5 } });
  }, GOLD);
  g.restore();
  if (whip < 1) streaks(g, 0, { n: 90, alpha: 0.85 * (1 - whip), th: 16, col: "#FFF4D2", seed: 14 });
  return { bloom: 0.36, vig: 0.3, text: () => { if (t >= pop) popText(g, spring(t, pop, 24, 10), 540, 440, () => shoutText(g, "POP!", 540, 488, 170, { rot: -0.07 })); } };
}

// ---------------- shot 15: the barber ----------------
function s15(g, t, u) {
  const hear = S(89);
  g.save(); cam(g, lerp(500, 560, u), 990, lerp(1.04, 1.12, u));
  g.drawImage(barberShop(), 0, 0);
  barberPole(g, 986, 640, 400, t);
  const jump = spring(t, hear, 20, 7), up = t > hear ? -34 * (1 - Math.min(1, (t - hear) * 1.4) * 0.4) * jump : 0;
  cels(g, c => {
    barber(c, 668, 1180 + up, 1.18, { eyes: t > hear ? "open" : "closed", open: t > hear ? 1 : 0.2 });
    scissors(c, 962, 1130 + up, 1.05, during(t, 34.16, 34.28) || during(t, 34.44, 34.56) ? 0 : 1);
  });
  // the customer under a hot towel, waiting
  cels(g, c => {
    mini(c, 668, 1520, 1.5, 77, 0);
    cel(c, sp([[512, 1466], [540, 1380], [668, 1344], [800, 1384], [824, 1470], [760, 1446], [668, 1436], [574, 1448]]), "#F6F2EC", { lw: 8, tones: [[sp([[700, 1340], [860, 1380], [840, 1480], [770, 1440]]), "#C9C4D8"]] });
    cel(c, sp([[500, 1660], [668, 1700], [836, 1660], [980, 1930, 1], [356, 1930, 1]]), "#E8E4EE", { lw: 8, deco: k => { for (let x = 380; x < 980; x += 90) stroke(k, poly([[668 + (x - 668) * 0.45, 1660], [x, 1940]], false), "#8FA9CE", 14); } });
  });
  // the friend, up on a stool, passing it on
  cel(g, poly([[128, 1560], [352, 1560], [340, 1604], [140, 1604]]), "#9A6446", { lw: 6 });
  for (const x of [160, 308]) cel(g, poly([[x, 1600], [x + 24, 1600], [x + 34, 1920], [x + 6, 1920]]), "#7E5033", { lw: 6 });
  const [m, op] = t < hear + 0.2 ? flap(t) : ["grin", 0];
  cels(g, c => boy(c, 238, 1560, 1.18, { tilt: 0.14, armR: [1.45, 1.9], armL: [0.2, -0.1], face: { eyes: "happy", mouth: m === "smile" ? "smile" : m === "grin" ? "grin" : "talk", open: op, turn: 0.8 } }));
  if (t > hear) { g.save(); g.translate(912, 760); const k = spring(t, hear, 20, 7); g.scale(k, k); cel(g, sp([[-74, -10], [-54, -84], [20, -100], [76, -52], [66, 24], [4, 48], [-40, 38], [-86, 70, 1], [-66, 18]]), "#FFF8EC", { lw: 8 }); cel(g, poly([[-14, -74], [20, -74], [12, -8], [-6, -8]]), "#E5382F", { lw: 5 }); cel(g, oval(3, 20, 12, 12), "#E5382F", { lw: 5 }); g.restore(); }
  g.restore();
  return { bloom: 0.26, vig: 0.28 };
}

// ---------------- shot 16: and barbers tell everyone ----------------
function strip(g, i, k, draw) {
  if (k <= 0) return;
  const y0 = i * 640, sl = 36;
  g.save(); g.translate(-(1 - k) * 1200, 0);
  g.beginPath(); g.moveTo(0, y0 + sl); g.lineTo(W, y0 - sl); g.lineTo(W, y0 + 640 - sl); g.lineTo(0, y0 + 640 + sl); g.closePath(); g.clip();
  draw(y0);
  g.restore();
  g.save(); g.translate(-(1 - k) * 1200, 0); stroke(g, poly([[-10, y0 + sl], [W + 10, y0 - sl]], false), "#FFF8EC", 16); g.restore();
}
function s16(g, t) {
  g.drawImage(barberShop(), 0, 0); g.fillStyle = "rgba(42,10,52,0.35)"; g.fillRect(0, 0, W, H);
  const k = i => { const t0 = [35.0, 35.14, 35.3][i]; return easeOut(prog(t, t0, t0 + 0.16)); };
  const [m, op] = flap(t), o = m === "smile" ? 0.1 : op;
  strip(g, 0, k(0), y0 => {
    g.fillStyle = lin(g, 0, y0, 0, y0 + 680, [[0, "#6E4C96"], [1, "#B87CB0"]]); g.fillRect(0, y0 - 50, W, 740);
    burst(g, 620, y0 + 360, { n: 80, inner: 340, col: "#FFE6F4", wide: 0.014, alpha: 0.6, seed: 61 + Math.floor(t * 8) % 3 });
    cels(g, c => grandma(c, 640, y0 + 370 + Math.sin(q3(t) * 7) * 6, 1.16, { open: o, eyes: t > S(93) ? "wide" : "happy" }));
  });
  strip(g, 1, k(1), y0 => {
    sky(g, W, H, "gold");
    g.save(); g.translate(-((q2(t) * 900) % 360), 0); for (let x = 0; x < 1600; x += 180) cel(g, poly([[x, y0 + 620], [x, y0 + 250], [x + 70, y0 + 190], [x + 140, y0 + 250], [x + 140, y0 + 620]]), x % 360 ? "#8D5F70" : "#6A4A60", { lw: 0 }); g.restore();
    const b = Math.sin(q2(t) * 18) * 5;
    cel(g, sp([[60, y0 + 130 + b], [1000, y0 + 130 + b], [1120, y0 + 220 + b], [1130, y0 + 570 + b, 1], [60, y0 + 570 + b, 1], [40, y0 + 200 + b]]), "#E9A52A", { lw: 9, tones: [[poly([[0, y0 + 470 + b], [1200, y0 + 450 + b], [1200, y0 + 700], [0, y0 + 700]]), "#B96A2A"]] });
    for (let i = 0; i < 3; i++) { const x = 130 + i * 300; cel(g, poly([[x, y0 + 190 + b], [x + 250, y0 + 190 + b], [x + 250, y0 + 440 + b], [x, y0 + 440 + b]]), "#CDEBF2", { lw: 8 }); g.save(); g.beginPath(); g.rect(x, y0 + 190 + b, 250, 250); g.clip(); cels(g, c => mini(c, x + 125, y0 + 340 + b + (i === 1 ? 0 : Math.sin(q3(t) * 8 + i) * 7), 1.08, 14 + i * 9, i === 1 ? 1 : o)); g.restore(); }
    for (const x of [250, 860]) { cel(g, oval(x, y0 + 575, 74, 74), "#2B2338", { lw: 9 }); cel(g, oval(x, y0 + 575, 28, 28), "#C9C4D8", { lw: 6 }); }
  });
  strip(g, 2, k(2), y0 => {
    g.fillStyle = lin(g, 0, y0, 0, y0 + 680, [[0, "#3E7CB1"], [1, "#FFC98A"]]); g.fillRect(0, y0 - 50, W, 740);
    cumulus(g, 860, y0 + 400, 190, "gold", 41, 1);
    cels(g, c => {
      girl(c, 300, y0 + 790, 1.14, { armR: [1.4, 1.9], handR: "open", tilt: 0.12, face: { eyes: "happy", mouth: o > 0.3 ? "talk" : "smile", open: o, turn: 0.7 } });
      boy(c, 760, y0 + 800, 1.14, { armL: [1.4, 1.9], tilt: -0.12, face: { eyes: "shock", mouth: "grin", turn: -0.6 } });
    }, GOLD);
    for (let j = 0; j < 4; j++) for (let x = -60 + (j % 2) * 70; x < W; x += 140) cel(g, poly([[x, y0 + 500 + j * 44], [x + 136, y0 + 500 + j * 44], [x + 136, y0 + 540 + j * 44], [x, y0 + 540 + j * 44]]), (x + j * 3) % 280 ? "#C4623F" : "#A94F3C", { lw: 4, line: "#E7C9A6" });
  });
  // bricks start flying between the panels
  const r = rng(6);
  for (let i = 0; i < 9; i++) { const t0 = 35.3 + i * 0.14, a = (t - t0) * 1.9; if (a < 0 || a > 1) continue; const y = 300 + r() * 1300; bigBrick(g, lerp(-90, 1180, a), y - Math.sin(a * Math.PI) * 220, 120, 60, 1, 1, a * 6); }
  textBoxes.length = 0;
  return { bloom: 0.28, vig: 0.24 };
}

// ---------------- shot 17: a line down the street to see a sink ----------------
const QUEUE = [[150, 1900, 0.8, 20, 3], [318, 1812, 0.72, 27, 1], [496, 1760, 0.65, 41, 0], [652, 1716, 0.59, 48, 4], [770, 1634, 0.52, 55, 2], [716, 1540, 0.46, 62, 1], [786, 1462, 0.41, 33, 3]];
function s17(g, t, u) {
  const gy = 1500, see = S(105), k = smoothstep(prog(t, 36.9, 39.7));
  g.save(); cam(g, lerp(540, 750, k), lerp(960, 1170, k), lerp(1.004, 1.95, k));
  g.drawImage(streetPlate("gold", { gy }), 0, 0);
  ghost(g, 540, gy, 1, t, 1);
  house(g, 540, gy, 1, "gold", { build: lerp(0.28, 0.4, prog(t, 36.72, 40.4)), lit: true, trail: false });
  cels(g, c => sinkUnitSmall(c, 756, 1190, q3(t), t > see ? "half" : null), GOLD);
  sparkles(g, [[636, 1130, 26], [880, 1220, 18]], 0.9);
  for (let i = QUEUE.length - 1; i >= 0; i--) {
    const [x, y, s, seed, style] = QUEUE[i], hop = Math.max(0, Math.sin(q3(t) * 5 + i * 1.7)) * 16 * s;
    contact(g, x, y + 4, 110 * s, 18 * s, 0.24);
    cels(g, c => onlooker(c, x, y - 300 * s - hop, s, seed, { style }), GOLD);
  }
  for (let i = 0; i < 5; i++) { const t0 = 37.2 + i * 0.52, a = t - t0; if (a > 0 && a < 0.25) { const [x, y, s] = QUEUE[(i * 3) % QUEUE.length]; glint(g, x + 70 * s, y - 640 * s, 80 * (1 - a * 4), 1); } }
  g.restore();
  return { bloom: 0.34, vig: 0.3 };
}
function sinkUnitSmall(g, x, y, t, awake) {
  g.save(); g.translate(x, y); g.scale(0.5, 0.5); g.translate(-540, -1100);
  sinkUnit(g, 540, 1130, t, { awake });
  g.restore();
}

// ---------------- shot 18: brick by brick ----------------
function s18(g, t, u) {
  const gy = 1500, done = S(111), build = Math.min(1, lerp(0.36, 0.995, smoothstep(prog(t, 40.4, done - 0.1))) + (t >= done - 0.1 ? 0.01 : 0));
  const [dx, dy] = shake(t, done + 0.02, 24, 0.35), roofK = easeOut(prog(t, done - 0.14, done + 0.04));
  g.save(); cam(g, 540, lerp(1060, 950, smoothstep(u)), lerp(1.12, 1.004, smoothstep(u)), W, H, dx, dy);
  g.drawImage(streetPlate("gold", { gy }), 0, 0);
  if (build < 1) ghost(g, 540, gy, 1.34, t, 0.9);
  const roofOn = t >= done - 0.14;
  house(g, 540, gy, 1.34, "gold", { build: roofOn ? 1 : Math.min(build, 0.995), lit: true, roofDy: (1 - roofK) * -520 + (t > done + 0.04 ? Math.sin((t - done) * 30) * Math.exp(-(t - done) * 9) * 22 : 0) });
  flare(g, 130, 520, 0.5);
  contact(g, 226, 1884, 150, 26); contact(g, 856, 1892, 190, 30);
  const joy = t >= done, hop = joy ? Math.abs(Math.sin((q2(t) - done) * 9)) * 60 : 0;
  cels(g, c => {
    girl(c, 226, 1880 - hop, 1.15, joy ? { armL: [2.4, 0.3], armR: [2.4, 0.3], handL: "open", handR: "open", face: { eyes: "happy", mouth: "grin" } } : { armR: [2.5, 0.2], armL: [0.35, -0.2], handR: "point", tilt: 0.07, face: { eyes: "open", mouth: "grin", look: [6, -6] } });
    hollis(c, 836, 1888, 0.9, joy ? { armL: [2.5, 0.3], armR: [2.5, 0.3], handL: "fist", handR: "fist", face: { eyes: "happy", brows: "up", mouth: "grin", cow: 1, tears: true, turn: -0.4 } } : { armL: [1.0, 1.9], armR: [1.0, 1.9], handL: "open", handR: "open", face: { eyes: "sparkle", brows: "up", mouth: "o", open: 0.8, cow: lerp(0, 1, ez(t, 40.5, 41.4)), turn: -0.5 } });
  }, GOLD);
  for (let i = 0; i < 5; i++) { const t0 = 40.55 + i * 0.28, a = t - t0; if (a > 0 && a < 0.35) glint(g, [210, 850, 968, 130, 540][i], [700, 560, 900, 980, 480][i], 110 * (1 - a / 0.35), 1); }
  g.restore();
  if (t >= done) petals(g, (t - done) + 0.6, 60, 44, ["#FFD23F", "#F2778A", "#FFF4E0", "#8FE3C0"], 620);
  return { bloom: 0.36, vig: 0.3 };
}

// ---------------- shots 19-20: except the bathroom ----------------
const BATH = { gy: 1420, s: 1.34 };
BATH.hx = 540 + 40 * BATH.s; BATH.hy = BATH.gy - 546 * BATH.s; BATH.hw = 262 * BATH.s; BATH.hh = 292 * BATH.s;
BATH.cx = BATH.hx + BATH.hw / 2; BATH.cy = BATH.hy + BATH.hh * 0.72;
function bathHouse(g, t, reveal, person) {
  const { gy, s, hx, hy, hw, hh, cx, cy } = BATH, bg = streetPlate("dusk", { gy });
  g.drawImage(bg, 0, 0);
  house(g, 540, gy, s, "dusk", { lit: true });
  if (reveal <= 0) return;
  g.save(); g.globalAlpha = reveal; g.beginPath(); g.rect(hx, hy, hw, hh); g.clip();
  g.drawImage(bg, 0, 0); puff(g, hx + hw / 2, hy + hh / 2, hw * 0.8, "#FFC98A", 0.34);
  cels(g, c => {
    c.beginPath(); c.rect(hx, hy, hw, hh); c.clip();
    if (person) person(c);
    bubbles(c, cx, cy, hw, t, 52, 8, hy + hh - cy - 20);
    duck(c, cx + 74, cy + 10 + Math.sin(q3(t) * 3.2) * 7, 1);
  }, { rim: "#FFB070", rdx: -7, rdy: 6, rimA: 0.9, alpha: reveal });
  // steam
  g.globalAlpha = reveal * 0.5; for (let i = 0; i < 3; i++) { const a = ((t * 0.5) + i * 0.33) % 1; ink(g, sp([[cx - 100 + i * 100, cy - 20 - a * 150], [cx - 80 + i * 100, cy - 60 - a * 150], [cx - 110 + i * 100, cy - 100 - a * 150], [cx - 90 + i * 100, cy - 140 - a * 150]], false), 14 * (1 - a), { col: "#FFF4F0" }); }
  g.restore();
  g.save(); g.globalCompositeOperation = "screen"; g.globalAlpha = reveal;
  for (const [x0, y0, x1, y1] of [[hx, hy, hx + hw, hy], [hx + hw, hy, hx + hw, hy + hh], [hx + hw, hy + hh, hx, hy + hh], [hx, hy + hh, hx, hy]]) { const ph = (t * 0.45) % 0.4; const gr = lin(g, x0, y0, x1, y1, [[0, "rgba(220,245,255,0.15)"], [0.18 + ph, "rgba(235,250,255,0.95)"], [0.45 + ph, "rgba(220,245,255,0.2)"], [1, "rgba(220,245,255,0.15)"]]); g.strokeStyle = gr; g.lineWidth = 7; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  g.restore();
}
function bathCrowd(g, t, pointing) {
  const crowd = [[96, 1800, 0.7, 20, -1, 3], [286, 1748, 0.64, 27, 1, 1], [452, 1826, 0.76, 41, 1, 0], [668, 1758, 0.66, 48, 0, 4], [840, 1836, 0.78, 55, -1, 2], [1010, 1752, 0.64, 62, -1, 0]];
  cels(g, c => { for (const [x, y, k, sd, point, style] of crowd.sort((a, b) => a[1] - b[1])) onlooker(c, x, y, k, sd, { point: pointing > (sd % 5) * 0.2 ? point : 0, style }); }, { tint: "#C3ACDA", rim: "#FFC27A", rdx: 7, rdy: 6, rimA: 0.95 });
}
function s19(g, t, u) {
  const reveal = ez(t, S(114) - 0.12, S(114) + 0.1), k = smoothstep(prog(t, 42.62, 45.46)), zz = lerp(1.004, 1.42, k);
  g.save(); cam(g, lerp(540, BATH.cx, k * 0.8), lerp(960, BATH.cy + 160, k), zz);
  bathHouse(g, t, reveal, c => bust(c, BATH.cx - 8, BATH.cy + 96, 0.52, { cap: true, bare: true, eyes: "closed", mouth: "smile", cow: -0.2 }));
  bathCrowd(g, t, prog(t, S(115), S(115) + 0.6) * 1.2);
  if (t > S(114) && t < S(114) + 0.5) { const a = (t - S(114)) * 2; glint(g, BATH.hx + 20, BATH.hy + 20, 120 * (1 - a), 1); glint(g, BATH.hx + BATH.hw - 20, BATH.hy + BATH.hh - 20, 90 * (1 - a), 1); }
  sparkles(g, [[BATH.hx + 26, BATH.hy + 24, 36 * reveal], [BATH.hx + BATH.hw - 14, BATH.hy + BATH.hh - 30, 26 * reveal]], 0.95);
  g.restore();
  return { bloom: 0.3, vig: 0.34, grain: 0.14 };
}
function s20(g, t) {
  const t0 = 45.46, k = easeOut(prog(t, t0, t0 + 0.14)), popUp = spring(t, t0 + 0.1, 17, 7), sink = ez(t, S(122) - 0.05, 46.92);
  const [dx, dy] = shake(t, t0 + 0.12, 9, 0.35);
  g.save(); cam(g, lerp(BATH.cx - 60, BATH.cx, k), lerp(BATH.cy + 80, BATH.cy - 40, k), lerp(1.5, 2.86, k), W, H, dx, dy);
  bathHouse(g, t, 1, c => bust(c, BATH.cx - 8, lerp(BATH.cy + 96, BATH.cy - 108, popUp) + sink * 168, 0.52, { cap: true, bare: true, eyes: "shock", brows: "up", mouth: t > S(121) ? "o" : "wobble", cow: lerp(-0.2, 1, spring(t, t0 + 0.16, 18, 6)), blush: true, sweat: true, shrug: 20 }));
  g.restore();
  if (t < t0 + 0.3) burst(g, 540, 900, { n: 110, inner: 560, col: "#FFF4D2", wide: 0.014, alpha: 0.85 * (1 - prog(t, t0 + 0.1, t0 + 0.3)), seed: 29 });
  return { bloom: 0.28, vig: 0.3, grain: 0.14 };
}

// ---------------- shot 21: people only see what gets passed on ----------------
let lessonPlate = null;
function lessonBg() {
  if (lessonPlate) return lessonPlate;
  const [cv, c] = canvas(W, H);
  sky(c, W, H, "dusk"); streakCloud(c, 60, 220, 700, 90, MOODS.dusk.cloudLit, 0.5, 18);
  cumulus(c, 60, 860, 260, "dusk", 5, 1.1); cumulus(c, 1010, 900, 300, "dusk", 12, 1.2);
  const r = rng(8); for (let i = 0; i < 90; i++) fill(c, oval(r() * W, r() * 620, 1 + r() * 2.4, 1 + r() * 2.4), "rgba(255,246,230,0.8)");
  town(c, 1000, W, "dusk", 29);
  const M = MOODS.dusk;
  const lawn = poly([[-20, 1080], [W + 20, 1080], [W + 20, 1560], [-20, 1560]]); fill(c, lawn, M.grass[0]); dabs(c, lawn, [M.grass[1], M.grass[2]], { box: [0, 1080, W, 480], n: 700, len: 52, th: 10, alpha: 0.42, jit: 0.2, seed: 3 });
  fill(c, poly([[-20, 1560], [W + 20, 1560], [W + 20, 1604], [-20, 1604]]), M.walk);
  const road = poly([[-20, 1604], [W + 20, 1604], [W + 20, H + 20], [-20, H + 20]]); fill(c, road, M.road); dabs(c, road, [M.roadSh, "#5A5272"], { box: [0, 1610, W, 310], n: 300, len: 90, th: 10, alpha: 0.3, jit: 0.08, seed: 6 });
  for (let x = 30; x < W; x += 280) fill(c, poly([[x, 1688], [x + 140, 1688], [x + 128, 1712], [x - 12, 1712]]), "#9C8CA0");
  const tr = rng(51);
  const bush = (x, y, s) => { for (const [dx, dy, rr] of [[0, -46, 44], [-36, -20, 34], [36, -22, 36], [0, -12, 40]]) cel(c, oval(x + dx * s, y + dy * s, rr * s, rr * s * 0.9), "#33584E", { lw: 3, line: "#1B2F36", tones: [[oval(x + dx * s - rr * 0.25 * s, y + dy * s - rr * 0.3 * s, rr * 0.6 * s, rr * 0.45 * s), "#4C7762"]] }); };
  for (const x of [40, 300, 470, 625, 790, 1050]) bush(x, 1262 + tr() * 40, 0.9 + tr() * 0.4);
  for (const x of [368, 712]) bush(x, 1500, 1.15);
  fence(c, -20, W + 30, 1556, "dusk", 0.72);
  for (const x of [376, 712]) { stroke(c, poly([[x, 1552], [x, 1316]], false), "#1D1838", 16); cel(c, sp([[x - 30, 1316, 1], [x + 30, 1316, 1], [x + 20, 1272], [x - 20, 1272]]), "#FFE38A", { lw: 5 }); c.save(); c.globalCompositeOperation = "screen"; puff(c, x, 1298, 150, "#FFB44C", 0.5); c.restore(); }
  return (lessonPlate = cv);
}
const STREET = [[214, 1520, 0.5, "#8C3F4E", 46.7, 1], [372, 1196, 0.34, "#6E5A86", 47.35, 0], [540, 1540, 0.56, "#9A5A44", 47.95, 2], [722, 1204, 0.34, "#86506A", 48.4, 0], [868, 1520, 0.5, "#4E6A8E", 48.92, 3]];
const PEOPLE = [150, 345, 540, 735, 930];
function s21(g, t, u) {
  g.save(); cam(g, 540, lerp(1330, 1170, smoothstep(u)), lerp(1.32, 1.12, smoothstep(u)));
  g.drawImage(lessonBg(), 0, 0);
  for (const [x, y, s, brick, t0, i] of [STREET[1], STREET[3], STREET[0], STREET[2], STREET[4]]) {
    const k = ez(t, t0 - 0.08, t0 + 0.22);
    ghost(g, x, y, s, t * 0.6 + i, 2.6 * (1 - k * 0.9));
    if (k > 0) { g.save(); g.globalAlpha = k; house(g, x, y, s, "dusk", { lit: true, brick }); g.restore(); if (t < t0 + 0.4) glint(g, x, y - 700 * s, 160 * s * (1 - prog(t, t0, t0 + 0.4)) * 2, 1); }
  }
  const hopT = i => 46.98 + i * 0.46;
  PEOPLE.forEach((x, i) => {
    const got = t >= hopT(i), y = 1796 + (i % 2) * 36;
    const jump = got ? Math.max(0, Math.sin(prog(t, hopT(i), hopT(i) + 0.3) * Math.PI)) * 40 : 0;
    cels(g, c => onlooker(c, x, y - jump, 0.6, 20 + i * 9, { style: (i + 1) % 5 }), got ? { tint: "#EBD8F0", rim: "#FFE08A", rdx: 7, rdy: 6, rimA: 1 } : { tint: "#A992C4", rim: "#8E78B8", rdx: 6, rdy: 5, rimA: 0.8 });
  });
  // the story itself, a small warm light hopping from person to person
  const idx = Math.floor((t - 46.98) / 0.46), headY = i => 1796 + (i % 2) * 36 - 192;
  g.save(); g.globalCompositeOperation = "screen";
  if (t >= 46.98) {
    const i = Math.min(PEOPLE.length - 1, idx), j = Math.min(PEOPLE.length - 1, i + 1), a = i === j ? 0 : clamp((t - hopT(i)) / 0.46);
    for (let q = 8; q >= 0; q--) { const aa = clamp(a - q * 0.04), x = lerp(PEOPLE[i], PEOPLE[j], aa) + (i === j ? (t - hopT(i)) * 210 : 0), y = lerp(headY(i), headY(j), aa) - Math.sin(aa * Math.PI) * 170 - (i === j ? (t - hopT(i)) * 260 : 0); puff(g, x, y, 64 - q * 5, "#FFD27A", q ? 0.34 - q * 0.03 : 1); if (!q) glint(g, x, y, 44, 1); }
    for (let k = 0; k <= i; k++) puff(g, PEOPLE[k], headY(k), 70, "#FFB44C", 0.4);
  }
  g.restore();
  g.restore();
  const at = S(125);
  return { bloom: 0.34, vig: 0.34, grain: 0.14, text: () => { if (t >= at - 0.05) { g.save(); g.globalAlpha = ez(t, at - 0.05, at + 0.12); title(g, [["PEOPLE ONLY SEE", "#FFF8EC", 66], ["WHAT GETS PASSED ON.", "#FFD23F", 56]], { y: 420 + (1 - ez(t, at - 0.05, at + 0.15)) * 30 }); g.restore(); } } };
}

// ---------------- shot 22: and the granite countertops? ----------------
function s22(g, t, u) {
  const ky = 1130, ask = S(134), still = S(136);
  g.save(); cam(g, 540, lerp(960, 1050, smoothstep(u)), lerp(1.004, 1.13, smoothstep(u)));
  kitchen(g, { counterY: ky });
  const slab = during(t, ask - 0.1, still + 0.2) ? Math.sin(prog(t, ask - 0.1, still + 0.2) * Math.PI) : 0;
  cels(g, c => {
    sinkUnit(c, 540, 1130, q3(t), { awake: t > S(135) ? "full" : "half" });
    mug(c, 176, ky - 70 + Math.sin(q3(t) * 2) * 7, 1.35, q3(t));
    c.save(); c.translate(0, Math.sin(q3(t) * 2 + 2) * 6);
    cel(c, sp([[862, ky - 110], [892, ky - 140], [998, ky - 140], [1030, ky - 108], [1030, ky - 10, 1], [862, ky - 10, 1]]), "#E5605A", { lw: 7, tones: [[poly([[960, ky - 200], [1060, ky - 200], [1060, ky], [960, ky]]), "#A23558"]] });
    stroke(c, poly([[900, ky - 140], [960, ky - 140]], false), "#2B141C", 14);
    c.restore();
  }, { rim: "#FFC27A", rdx: -6, rdy: 8, rimA: 0.85 });
  // the drip that has nowhere to land on
  const drip = (t * 0.9) % 1; if (drip < 0.6) fill(g, oval(606, ky - 112 + drip * drip * 340, 6, 11), "#BDE7FF");
  // the countertop, almost there for a second, then not
  g.save(); g.globalCompositeOperation = "screen";
  if (slab > 0) { const sl = poly([[20, ky - 4], [1060, ky - 4], [1060, ky + 100], [20, ky + 100]]); g.save(); g.setLineDash([34, 22]); g.lineDashOffset = -t * 90; stroke(g, sl, `rgba(220,245,255,${0.85 * slab})`, 6); g.restore(); fill(g, sl, `rgba(190,225,255,${0.1 * slab})`); }
  stroke(g, poly([[40, ky + 8], [292, ky + 8]], false), "rgba(220,245,255,0.45)", 5); stroke(g, poly([[792, ky + 8], [1060, ky + 8]], false), "rgba(220,245,255,0.45)", 5);
  g.restore();
  const sw = prog(t, still, still + 0.7); if (sw > 0 && sw < 1) glint(g, lerp(40, 1040, sw), ky + 8, 90, 1);
  sparkles(g, [[96, ky + 8, 40], [820, ky + 10, 22], [1040, ky + 4, 30]], 0.8);
  g.restore();
  return { bloom: 0.34, vig: 0.36, grain: 0.14, text: () => { if (t >= still - 0.05) subtitle(g, ["...Still invisible."], 1234, 60); } };
}

// ---------------- the cut list ----------------
export const SHOTS = [
  ["s01", 0, s01], ["s02", 4.34, s02], ["s03", 6.92, s03], ["s04", 8.06, s04], ["s05", 10.64, s05], ["s06", 12.46, s06], ["s07", 15.22, s07],
  ["s08", 18.1, s08], ["s08b", 19.42, s08b], ["s09", 20.64, s09], ["s10", 22.42, s10], ["s11", 23.8, s11], ["s11b", 25.22, s11b], ["s12", 26.72, s12],
  ["s13", 29.4, s13], ["s14", 31.26, s14], ["s14b", 32.34, s14b], ["s15", 33.62, s15], ["s16", 35.06, s16], ["s17", 36.72, s17], ["s18", 40.4, s18],
  ["s19", 42.62, s19], ["s20", 45.46, s20], ["s21", 46.96, s21], ["s22", 50.22, s22],
];

export function shotAt(t) { let i = 0; while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][1] - 1e-6) i++; return i; }

export function frame(ctx, t) {
  textBoxes.length = 0; boxes.actors.length = 0;
  const i = shotAt(t), [, a, fn] = SHOTS[i], b = i + 1 < SHOTS.length ? SHOTS[i + 1][1] : DUR;
  const [buf, g] = scratch("film", ctx.canvas.width, ctx.canvas.height);
  g.save(); g.scale(ctx.canvas.width / W, ctx.canvas.height / H);
  const fr = Math.floor(t * 12);
  const r = fn(g, t, prog(t, a, b)) || {};
  post(g, { bloom: r.bloom, vig: r.vig, grain: r.grain, frame: fr });
  if (r.text) r.text();
  g.restore();
  // gate weave: the finished frame drifts a hair, slightly overscanned so no edge shows
  const [wx, wy] = weave(Math.floor(t * 24)), k = ctx.canvas.width / W;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(buf, (-3 + wx) * k, (-5 + wy) * k, ctx.canvas.width + 6 * k, ctx.canvas.height + 10 * k); ctx.restore();
  return i;
}
