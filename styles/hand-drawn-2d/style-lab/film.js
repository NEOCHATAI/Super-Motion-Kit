// film.js - "What if every house had to tell the truth?". Deterministic: frame(ctx, t, W, H).
// Drawings (poses, boil, effects) change on 2s at 24 fps = 12 drawings/s. Camera, cuts and text move every output frame (60 fps).
import { PAL, Kit, makePaper, makeGrain, keys, rect, rrect, ellipse, arc, mulberry, vnoise } from "./ink.js";
import { junie, creaks, gloss, cozy, placard, raccoon } from "./characters.js";
import { HOUSES, house, shoe, easel, listingCard, balloon, bubble, VIGNETTES, inkText } from "./characters2.js";

export const DUR = 53.6;
let WORDS = [], paper, grain, BOX = [], DK = null;
export function setWords(w) {
  WORDS = w.filter(x => x.s < 51.4);
  WORDS.push({ w: "ninety", s: 51.55, e: 52.1 }, { w: "one", s: 52.1, e: 52.35 }, { w: "actually", s: 52.4, e: 52.95 });
}
const D = t => Math.floor(t * 12);          // drawing number
const Q = t => D(t) / 12;                    // time quantised to the drawing (on 2s at 24)
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const ob = (a, b, t) => { const u = clamp((t - a) / (b - a)); if (u <= 0) return 0; const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); }; // overshoot

// ---- lip sync: openness + width from the letter being spoken, on 2s ----
export function talk(t, a, b, amp = 1) {
  const q = Q(t);
  for (const w of WORDS) {
    if (w.s < a - .01 || w.s >= b) continue;
    if (q >= w.s - .03 && q <= w.e + .04) {
      const u = clamp((q - w.s) / Math.max(.08, w.e - w.s)), L = w.w.toLowerCase().replace(/[^a-z0-9]/g, "") || "a";
      const ch = L[Math.min(L.length - 1, Math.floor(u * L.length))], r = mulberry(D(t) * 3 + 1)();
      if ("mbp".includes(ch)) return { mouth: .04, wide: 0 };
      if ("ou".includes(ch)) return { mouth: (.65 + .3 * r) * amp, wide: -.6 };
      if ("eiy".includes(ch)) return { mouth: (.45 + .3 * r) * amp, wide: .8 };
      if ("a".includes(ch)) return { mouth: (.8 + .2 * r) * amp, wide: .2 };
      return { mouth: (.3 + .35 * r) * amp, wide: .3 };
    }
  }
  return { mouth: 0, wide: 0 };
}
const blinkAt = (t, list) => list.some(b => Q(t) >= b && Q(t) < b + .17) ? 1 : 0;

// ---- camera ----
let CAM = { x: 540, y: 960, z: 1 }, SC = 1;
function setCam(c, x, y, z, shake = 0, t = 0) {
  if (shake) { x += vnoise(t * 30, 3) * shake / z; y += vnoise(t * 30, 9) * shake / z; }
  CAM = { x, y, z }; c.setTransform(z * SC, 0, 0, z * SC, (540 - x * z) * SC, (960 - y * z) * SC);
}
const screen = c => c.setTransform(SC, 0, 0, SC, 0, 0);
const K = (c, t, id, o = {}) => new Kit(c, D(t) * 97 + id, { grain, ...o });
function reg(name, layer, kit, bx) { const a = kit.deform(bx[0], bx[1]), b = kit.deform(bx[2], bx[3]); BOX.push({ name, layer, x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) }); }

// ---- sets ----
function skyWash(c, top = PAL.sky, bot = PAL.skyWarm, warm = 0) {
  screen(c); const g = c.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, top); g.addColorStop(.75, bot); g.addColorStop(1, bot);
  c.globalAlpha = .8; c.fillStyle = g; c.fillRect(0, 0, 1080, 1920); c.globalAlpha = 1;
  if (warm) { c.globalAlpha = .35 * warm; c.fillStyle = "#F7B267"; c.fillRect(0, 0, 1080, 1920); c.globalAlpha = 1; }
}
function clouds(c, t, k) { // drawn in world, parallax handled by caller
  for (const [x, y, s] of [[-200, 300, 1], [600, 120, .8], [1300, 360, 1.1], [2000, 160, .9]]) {
    const P = []; for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; P.push([x + Math.cos(a) * 170 * s * (1 + .12 * Math.sin(a * 5)), y + Math.sin(a) * 60 * s]); }
    k.shape(P, "#FFF8EC", { w: 4, alpha: .9 });
  }
}
function street(c, t, opt = {}) { // the street world: x -700..2500, ground at 1500
  const k = K(c, t, 1);
  k.shape([[-900, 1180], [200, 1120], [1100, 1160], [2000, 1110], [2900, 1170], [2900, 1520], [-900, 1520]], "#B9CFA0", { w: 4, line: true, alpha: 1 }); // far hills
  k.shape([[-900, 1490], [2900, 1484], [2900, 2600], [-900, 2600]], PAL.grass, { shade: PAL.grassDark });
  k.shape([[-900, 1640], [2900, 1636], [2900, 1720], [-900, 1724]], "#E9DCC6", { w: 5 });                // sidewalk
  for (let x = -900; x < 2900; x += 170) k.line([[x, 1642], [x - 12, 1720]], false, { w: 3, alpha: .6 });
  k.shape([[-900, 1724], [2900, 1720], [2900, 2600], [-900, 2600]], "#8C8494", { w: 5 });                   // road
  for (let x = -860; x < 2900; x += 260) k.shape(rect(x, 1860, 120, 18), "#F2E6C8", { w: 3 });
  for (const [x, col] of [[-560, PAL.blush], [10, "#F2B84B"], [500, PAL.blush], [960, "#C9B3D9"], [1440, "#F2B84B"], [1990, PAL.blush]]) for (let i = 0; i < 4; i++) k.blob(ellipse(x + i * 26, 1560 + (i % 2) * 10, 12, 10, 10), col);
}
const ROW = { garage: [-250, 1500, 1], duchess: [250, 1500, 1], blue: [740, 1500, 1], pink: [1180, 1500, 1], junie: [1700, 1500, 1] };
function row(c, t, P = {}) { // draws the five houses; P[name] = pose overrides
  for (const [n, [x, y, s]] of Object.entries(ROW)) {
    const k = K(c, t, 10 + n.length * 7 + x), p = { x, y, s, ...(P._all || {}), ...(P[n] || {}) };
    if (n === "junie") junie(k, p); else house(k, p, HOUSES[n]);
    const hw = { garage: 258, duchess: 206, blue: 204, pink: 213, junie: 250 }[n]; reg(n, "row", k, [-hw, 0, hw, -720]);
    if (n === "duchess") DK = k.deform;
  }
}
function signs(c, t, P = {}) {
  const k1 = K(c, t, 401); placard(k1, { x: 520, y: 1640, s: .8, ...(P.duchessSign || {}) }, "MOTIVATED SELLER!");
  const k2 = K(c, t, 402); placard(k2, { x: 2110, y: 1640, s: .85, rider: P.sold ? 1 : 1, riderCol: P.sold ? PAL.tealDark : PAL.signRed, ...(P.junieSign || {}) }, P.sold ? "SOLD!" : "FOR SALE");
}
function hall(c, t, night = 0) { // interior hallway world: x -200..2400, floor at 1500
  const k = K(c, t, 2);
  k.shape(rect(-400, 300, 3000, 1210), "#E9D3B4", { shade: "#D9BE98", line: false });
  for (let x = -400; x < 2600; x += 90) k.line([[x, 300], [x + 4, 1180]], false, { w: 2, alpha: .18 });                    // wallpaper stripes
  k.shape(rect(-400, 1180, 3000, 30), PAL.woodLight, { w: 5 }); k.shape(rect(-400, 1210, 3000, 290), "#CFAE86", { w: 5 }); // wainscot
  for (let x = -380; x < 2600; x += 150) k.shape(rect(x, 1240, 110, 230), null, { w: 3, alpha: .5 });
  k.shape(rect(-400, 1500, 3000, 900), "#A8714A", { shade: "#8A5A36" });
  for (let y = 1540; y < 2400; y += 70) k.line([[-400, y], [2600, y + 6]], false, { w: 3, alpha: .5 });
  k.shape(rect(1220, 520, 160, 980), "#7A5A3C", { w: 6 }); k.shape(rect(1240, 540, 120, 960), "#2E2633", { w: 4 }); // doorway
  k.shape(rect(170, 520, 220, 160), "#F6E7C6", { w: 6 }); k.blob(ellipse(280, 600, 60, 40, 16), "#C9B3D9");             // picture
}

// ---- screen text ----
function card(c, t, lines, y0, a, b, accent = -1, size = 96) {
  const pin = ob(a, a + .35, t), out = sm(b - .25, b, t); if (pin <= 0 || out >= 1) return;
  screen(c); const k = K(c, t, 900 + y0);
  const h = lines.length * size * 1.12 + 70, y = y0 - (1 - pin) * 60 - out * 80;
  c.save(); c.globalAlpha = 1 - out;
  k.shape([[110, y], [970, y + 8], [962, y + h], [118, y + h - 6]], "#FFF6E4", { w: 6 });
  lines.forEach((L, i) => { const tk = K(c, t, 950 + i); tk.deform = (x, yy) => [x, yy]; inkText(tk, L, 540, y + 35 + size * .62 + i * size * 1.12, size, i === accent ? PAL.signRed : PAL.ink, 800); });
  c.restore();
}

// ---- the shots ----
const SHOTS = [
  [0, 3.25, (c, t) => { // 1 HOOK: the rule. Doors pop on "truth"
    skyWash(c); const z = keys([[0, .85], [3.25, .93, "io"]], t), x = keys([[0, 700], [3.25, 640, "io"]], t), y = keys([[0, 865], [3.25, 905, "io"]], t);
    setCam(c, x * .3 + 820 * .7, y * .3, z * .9); clouds(c, t, K(c, t, 5));
    setCam(c, x, y, z); street(c, t);
    const pop = n => { const at = 2.34 + n * .05; return Q(t) < at ? 0 : clamp(ob(at, at + .25, Q(t)) * .8); };
    const shut = { brow: .5, mouth: 0, look: [Math.sin(D(t) * .7) * .8, 0] };
    const S = n => Q(t) < 2.3 ? { ...shut, sy: 1 - sm(2.0, 2.3, Q(t)) * .08 } : { mouth: pop(n), sy: 1 + .06 * Math.sin(clamp((Q(t) - 2.34) * 12) * Math.PI), brow: -.6, look: [0, 0], pupil: 1.15 };
    row(c, t, { garage: S(0), duchess: S(1), blue: S(2), pink: S(3), junie: { ...S(4), mouth: Q(t) < 2.3 ? 0 : pop(4) * .4 } });
    signs(c, t);
    card(c, t, ["WHAT IF", "EVERY HOUSE", "HAD TO TELL", "THE TRUTH?"], 330, -1, 3.4, 3, 100);
  }],
  [3.25, 6.95, (c, t) => { // 2 SETTING: open house, the stairs, the step, TALK
    const x = keys([[3.25, 330], [4.7, 330], [5.6, 760, "io"], [6.95, 780]], t), y = keys([[3.25, 1180], [4.7, 1200], [5.6, 1230, "io"]], t);
    setCam(c, x, y, 1.0); hall(c, t);
    easel(K(c, t, 20), { x: 330, y: 1520, s: 1.1, sy: 1 + .04 * Math.sin(clamp((Q(t) - 3.3) * 8) * Math.PI) });
    const step = Q(t) >= 5.26 ? 1 : 0, sq = step ? 1 - .05 * Math.sin(clamp((Q(t) - 5.26) * 6) * Math.PI) : 1;
    const ck = K(c, t, 30), awake = Q(t) >= 6.34;
    creaks(ck, { x: 900, y: 1500, s: 1.2, sy: sq * (awake ? 1 + .1 * Math.sin(clamp((Q(t) - 6.34) * 7) * Math.PI) : 1), blink: awake ? 0 : 1, look: [-.6, .3], mouth: awake ? .25 : 0 });
    const sy = keys([[4.6, 700], [5.26, 1414, "in"], [5.4, 1414], [6.2, 1414], [6.6, 600, "io"]], Q(t));
    shoe(K(c, t, 31), { x: 640, y: sy, s: 1.2, sy: Q(t) > 5.26 && Q(t) < 5.42 ? .9 : 1 });
    if (awake) for (let i = 0; i < 4; i++) { const a = -2.4 + i * .5, r = 150 + (Q(t) - 6.34) * 500; if (Q(t) < 6.7) K(c, t, 33 + i).line([[1000 + Math.cos(a) * 140, 1330 + Math.sin(a) * 140], [1000 + Math.cos(a) * r, 1330 + Math.sin(a) * r]], false, { w: 6 }); }
  }],
  [6.95, 10.25, (c, t) => { // 3 CREAKS: "I'm ninety years old. Step... lightly."
    const z = keys([[6.95, 2.0], [10.25, 2.2, "io"]], t); setCam(c, 980, 1290, z); hall(c, t);
    const tk = talk(t, 7.2, 10.3), wob = Q(t) > 9.0 ? Math.sin(Q(t) * 14) * .03 : 0;
    creaks(K(c, t, 30), { x: 900, y: 1500, s: 1.2, ...tk, look: [-.3, .2], blink: .55 + blinkAt(t, [8.4]) * .45, lean: wob });
    if (tk.mouth > .3) for (let i = 0; i < 3; i++) K(c, t, 60 + i).blob(ellipse(960 + i * 24 + (Q(t) % .3) * 120, 1395 - i * 10 - (Q(t) % .3) * 60, 12 - i * 3, 9 - i * 2, 10), "#E6DCCB");
    balloon(K(c, t, 70), 905, 1125, 240, 125, 960, 1300, "I'M 90.", ob(7.56, 7.86, t), 70);
  }],
  [10.25, 14.1, (c, t) => { // 4 GLOSS: the too-fresh paint, nervous
    const x = keys([[10.25, 1350], [11.6, 1750, "io"]], t); setCam(c, x, 1200, keys([[10.25, 1.35], [14.1, 1.55, "io"]], t)); hall(c, t);
    creaks(K(c, t, 30), { x: 900, y: 1500, s: 1.2, look: [1, 0], blink: .55 });
    const tk = talk(t, 12.7, 14.0, .6), nerv = Math.sin(Q(t) * 26) * .012;
    gloss(K(c, t, 40), { x: 1750, y: 1500, s: 1.0, ...tk, look: [Math.sin(D(t) * 1.3) > 0 ? .9 : -.9, .2], sx: 1 + nerv, sy: 1 - nerv, mouth: tk.mouth });
  }],
  [14.1, 15.38, (c, t) => { // 5 "A BIG one": crash zoom on the crack
    const z = keys([[14.1, 1.55], [14.22, 2.3, "out"], [15.38, 2.4]], t), y = keys([[14.1, 1200], [14.22, 1320, "out"]], t);
    setCam(c, 1750, y, z, Q(t) > 14.26 && Q(t) < 14.5 ? 10 : 0, t); hall(c, t);
    const tk = talk(t, 14.05, 15.4);
    gloss(K(c, t, 40), { x: 1750, y: 1500, s: 1.0, ...tk, reveal: sm(14.15, 14.55, Q(t)), look: [0, 1] });
    if (Q(t) > 14.2 && Q(t) < 14.42) K(c, t, 41).dry([[1640, 1290], [1860, 1420]], PAL.crack, 30, .7);
    balloon(K(c, t, 71), 1700, 1545, 260, 110, 1730, 1430, "A BIG ONE.", ob(14.26, 14.5, t), 52);
  }],
  [15.38, 17.42, (c, t) => { // 6 the listing says "cozy"
    screen(c); setCam(c, 540, 960, 1); const k = K(c, t, 80);
    k.shape(rect(-100, -100, 1300, 2200), "#D7C3A4", { line: false });
    const y = 1560 + (1 - ob(15.4, 15.8, Q(t))) * 900;
    listingCard(K(c, t, 81), { x: 540, y, s: 1.25, stamp: ob(16.22, 16.36, t), sy: Q(t) > 16.22 && Q(t) < 16.4 ? .97 : 1 });
  }],
  [17.42, 21.72, (c, t) => { // 7 COZY: "I'm small. I'm just... small." pull back reveal
    screen(c); c.fillStyle = "#2B2330"; c.fillRect(0, 0, 1080, 1920);
    const z = keys([[17.42, 2.3], [19.0, 1.18, "io"], [21.72, 1.12]], t), y = keys([[17.42, 960], [19.0, 1150, "io"]], t);
    setCam(c, 540, y, z);
    const sq = .4 + sm(17.9, 18.6, Q(t)) + .15 * sm(20.2, 21.0, Q(t)), tk = talk(t, 18.9, 21.7, .8);
    const sigh = Q(t) > 17.9 && Q(t) < 18.9 ? { mouth: .5 * Math.sin(clamp((Q(t) - 17.9)) * Math.PI), wide: -.5 } : tk;
    cozy(K(c, t, 90), { x: 540, y: 1560, s: 1.55, ...sigh, squeeze: sq, blink: .45 + .3 * sm(20.2, 20.6, Q(t)) });
    balloon(K(c, t, 72), 540, 735, 330, 130, 540, 940, "I'M SMALL.", ob(19.04, 19.3, t) * (1 - sm(21.4, 21.7, t)), 62);
  }],
  [21.72, 30.1, (c, t) => { // 8-10 the sign out front, the hold, the band
    skyWash(c);
    const cx = keys([[21.72, 470], [24.5, 470, "io"], [28.3, 470], [28.75, 250, "io"], [30.1, 250]], t);
    const cy = keys([[21.72, 1290], [24.5, 1300, "io"], [28.3, 1290], [28.75, 890, "io"], [30.1, 895]], t);
    const z = keys([[21.72, 1.28], [24.5, 1.4, "io"], [28.3, 1.42], [28.75, 2.5, "io"], [30.1, 2.6]], t);
    const shake = Q(t) > 29.1 && Q(t) < 29.45 ? 16 : 0;
    setCam(c, cx * .4 + 300, cy * .4, z * .8); clouds(c, t, K(c, t, 5));
    setCam(c, cx, cy, z, shake, t); street(c, t);
    const band = Q(t) >= 29.12, beat = band ? Math.abs(Math.sin((Q(t) - 29.12) * Math.PI * 104 / 60)) : 0;
    const tkP = talk(t, 22.9, 29.4);
    const laugh = Q(t) > 26.25 && Q(t) < 26.95 ? { mouth: .3 + .3 * (D(t) % 2), wide: .6 } : {};
    row(c, t, { duchess: { sy: 1 - .03 * beat, attic: ob(29.12, 29.3, Q(t)), look: [.4, -.3], brow: band ? -.8 : 0 }, blue: { look: [-.8, 0] }, garage: { look: [.8, 0] } });
    // raccoons on Duchess's roof, attached to her deform so they bounce with the house
    if (band) { const dk = DK; [["guitar", -100, 31], ["drum", 0, 0], ["keys", 100, 62]].forEach(([ins, dx, off], i) => {
      const at = 29.12 + i * .08, pop = ob(at, at + .25, Q(t)); if (pop <= 0) return; const [X, Y] = dk(dx, -560 - 150 + 140 + 8);
      const k = K(c, t, 300 + i); raccoon(k, { x: X, y: Y, s: .3, sy: pop * (1 + .06 * Math.sin((Q(t) + off) * 11)), ins, hit: D(t) % 2, look: [0, 0] }); reg("coon" + i, "band", k, [-80, 0, 75, -240]); }); }
    const swingIn = ob(21.8, 22.35, Q(t)), sw = Math.sin(Q(t) * 7) * Math.exp(-(Q(t) - 22.3) * 1.5) * .6;
    const look = Q(t) < 25.0 ? [0, 0] : Q(t) < 26.2 ? [-.7, -.9] : [-.4, -.6];
    const k1 = K(c, t, 401);
    placard(k1, { x: -300 + 820 * swingIn, y: 1640, s: .8, swing: Q(t) > 22.3 ? sw : 0, rider: ob(23.15, 23.35, Q(t)), ...tkP, ...laugh, look, sweat: Q(t) > 24.6, blink: blinkAt(t, [24.3]) }, "MOTIVATED SELLER!");
    placard(K(c, t, 402), { x: 2110, y: 1640, s: .85 }, "FOR SALE");
    if (band) balloon(K(c, t, 73), 255, 700, 230, 96, 255, 790, "BAND!", ob(29.2, 29.4, t) * (1 - sm(29.9, 30.1, t)), 60);
  }],
  [30.1, 33.6, (c, t) => { // 11 the whole street confesses
    skyWash(c);
    let cx = keys([[30.1, 720], [31.75, 740, "io"]], t), cy = keys([[30.1, 1230], [31.75, 1180, "io"]], t), z = keys([[30.1, .86], [31.75, .78, "io"]], t);
    if (t >= 31.75 && t < 32.5) { cx = 790; cy = 1340; z = keys([[31.75, 1.25], [32.5, 1.32]], t); }
    if (t >= 32.5) { cx = 1180; cy = 1380; z = keys([[32.5, 1.35], [33.6, 1.42]], t); }
    setCam(c, cx * .4 + 400, cy * .4, z * .8); clouds(c, t, K(c, t, 5));
    setCam(c, cx, cy, z); street(c, t);
    const chat = n => { const r = mulberry(D(t) * 13 + n)(); return { mouth: r > .35 ? .3 + .6 * r : 0, wide: r - .5, brow: -.4, look: [Math.sin(D(t) * .9 + n) * .6, 0] }; };
    row(c, t, { garage: chat(1), duchess: chat(2), blue: { ...chat(3), drip: ((Q(t) - 30.1) * 1.4) % 1 }, pink: { ...chat(4), ...(Q(t) > 32.54 ? { mouth: .9, closet: 1, wide: .2 } : {}) }, junie: { mouth: 0, blink: .3, look: [-.6, 0] } });
    signs(c, t);
    if (t < 31.75) { const bs = [["RACCOONS!", 250, 560], ["LEAKS!", 760, 860], ["TINY!", 1180, 790]];
      bs.forEach(([s, x, y], i) => balloon(K(c, t, 74 + i), x, y - 60, 300, 120, x, y + 70, s, ob(30.2 + i * .22, 30.45 + i * .22, t), 60)); }
  }],
  [33.6, 37.05, (c, t) => { // 12 the garage that never held a car
    skyWash(c); const z = keys([[33.6, 1.35], [36.44, 1.45, "io"], [36.6, 1.55, "out"], [37.05, 1.56]], t);
    setCam(c, -250, 1330, z); street(c, t);
    const tk = talk(t, 33.6, 37.0, .5);
    row(c, t, { garage: { garage: sm(34.74, 35.4, Q(t)), boxes: 1, topple: sm(36.4, 36.75, Q(t)), mouth: Q(t) < 34.7 ? tk.mouth : 0, brow: -.7, blink: Q(t) > 36.5 ? .5 : 0, look: [0, .6] }, duchess: { look: [-1, .2] } });
  }],
  [37.05, 39.0, (c, t) => { // 13 except one little house
    skyWash(c, PAL.sky, PAL.skyWarm, sm(37.1, 39, t) * .5);
    const cx = keys([[37.05, 1100], [39.0, 1650, "io"]], t), z = keys([[37.05, .78], [39.0, 1.0, "io"]], t);
    setCam(c, cx * .4 + 300, 500, z * .8); clouds(c, t, K(c, t, 5));
    setCam(c, cx, 1240, z); street(c, t);
    const turn = sm(37.3, 37.9, Q(t));
    row(c, t, { _all: { look: [turn, 0], mouth: 0, brow: .1 }, junie: { look: [0, .1], blink: blinkAt(t, [38.3]), brow: -.2 } });
    signs(c, t);
  }],
  [39.0, 45.3, (c, t) => { // 14 Junie's story: memory bubble
    skyWash(c, PAL.sky, PAL.skyWarm, .6);
    const z = keys([[39.0, 1.2], [45.3, 1.36, "io"]], t); setCam(c, 1690, 1150, z); street(c, t);
    const tk = talk(t, 39.05, 45.25, .7);
    row(c, t, { _all: { look: [1, 0] }, junie: { ...tk, look: [-.2, -.5], brow: -.3, blink: blinkAt(t, [41.6, 44.0]) } });
    signs(c, t);
    const vig = Q(t) < 41.85 ? "kitchen" : Q(t) < 43.4 ? "kids" : "door";
    const fade = sm(39.6, 39.95, t) * (1 - sm(45.05, 45.3, t)), swap = 1 - .25 * Math.max(sm(41.75, 41.85, t) * (1 - sm(41.85, 41.95, t)), sm(43.3, 43.4, t) * (1 - sm(43.4, 43.5, t)));
    const k = K(c, t, 500);
    bubble(k, 1560, 760, 215 * swap, fade, (kk, x, y, R) => { kk.c.save(); kk.c.translate(x, y); kk.c.scale(R / 300, R / 300); kk.c.translate(-x, -y); VIGNETTES[vig](kk, x, y, 300, Q(t)); kk.c.restore(); });
  }],
  [45.3, 47.3, (c, t) => { // 15 It sells. First day. SOLD + happy hop
    skyWash(c, PAL.sky, PAL.skyWarm, .6);
    const land = Q(t) > 46.78 && Q(t) < 46.95 ? 8 : 0;
    setCam(c, 1850, 1250, keys([[45.3, 1.28], [47.3, 1.33]], t), land, t); street(c, t);
    const t0 = Q(t) - 45.75;
    const Y = [[0, 0], [.3, 10, "io"], [.38, -60, "in"], [.75, -360, "out"], [.85, -370, "io"], [1.1, 0, "in"], [2, 0]];
    const SY = [[0, 1], [.3, .78, "io"], [.38, 1.45, "in"], [.6, 1.08, "out"], [.85, .97, "io"], [1.04, 1.25, "in"], [1.1, .7, "in"], [1.2, 1.1, "out"], [1.32, .96, "io"], [1.45, 1, "io"]];
    const y = keys(Y, t0), sy = keys(SY, t0), sx = 1 / Math.sqrt(sy), vy = (keys(Y, t0 + .042) - keys(Y, t0 - .042)) * 12;
    row(c, t, { _all: { look: [1, -.2] }, junie: { y: 1500 + y, sx, sy, mouth: t0 > .38 && t0 < 1.0 ? .8 : 0, wide: .4, brow: -.6, blink: t0 > 0 && t0 < .3 ? .6 : 0, look: [.5, t0 < .8 ? -.6 : 0] } });
    if (Math.abs(vy) > 1000 && vy < 0) { const k = K(c, t, 510); for (let i = 0; i < 7; i++) k.dry([[1560 + i * 46, 1500 + y - 120], [1566 + i * 46, 1500 + y - 120 + Math.min(420, -vy * .25) * (1 + .3 * Math.sin(i * 2.1))]], i % 3 ? PAL.junie : PAL.junieShade, 40, .9); }
    signs(c, t, { sold: Q(t) >= 45.55, junieSign: { rider: Q(t) >= 45.55 ? ob(45.55, 45.7, Q(t)) : 1, sy: Q(t) > 45.55 && Q(t) < 45.75 ? .9 : 1, mouth: Q(t) > 45.6 ? .5 : 0, wide: .8, look: [-.8, 0] } });
    if (Q(t) > 46.95 && Q(t) < 47.25) for (let i = 0; i < 5; i++) { const a = Math.PI + i / 4 * Math.PI, r0 = 270, r1 = 270 + (Q(t) - 46.95) * 900; K(c, t, 520 + i).line([[1700 + Math.cos(a) * r0 * 1.2, 1500 + Math.sin(a) * 50], [1700 + Math.cos(a) * r1 * 1.2, 1500 + Math.sin(a) * 50 - 30]], false, { w: 7 }); }
  }],
  [47.3, 51.45, (c, t) => { // 16 the idea: crane up over the street
    skyWash(c, PAL.sky, PAL.skyWarm, .8);
    const cy = keys([[47.3, 1250], [51.45, 1000, "io"]], t), z = keys([[47.3, .82], [51.45, .68, "io"]], t), cx = keys([[47.3, 1500], [51.45, 1250, "io"]], t);
    setCam(c, cx * .4 + 300, cy * .4, z * .8); clouds(c, t, K(c, t, 5));
    setCam(c, cx, cy, z); street(c, t);
    row(c, t, { _all: { look: [1, 0], brow: -.2 }, junie: { look: [-.3, -.4], mouth: 0, blink: blinkAt(t, [48.6]) } });
    signs(c, t, { sold: true });
    card(c, t, ["GOOD HOMES", "DON'T NEED", "TO LIE."], 360, 47.4, 49.5, 2, 100);
    card(c, t, ["THEY NEED", "SOMEONE TO", "TELL THEIR", "STORY."], 330, 49.55, 51.6, 3, 100);
  }],
  [51.45, 53.6, (c, t) => { // 17 callback: "...Ninety-ONE, actually."
    setCam(c, 980, 1290, keys([[51.45, 2.1], [53.6, 2.25, "io"]], t)); hall(c, t, 1);
    const tk = talk(t, 51.5, 53.0, .5);
    creaks(K(c, t, 30), { x: 900, y: 1500, s: 1.2, ...tk, blink: .6, look: [-.5, .2], lean: -.02 });
    if (Q(t) > 52.95) K(c, t, 62).blob(ellipse(970 + (Q(t) - 52.95) * 60, 1390 - (Q(t) - 52.95) * 50, 14, 10, 10), "#E6DCCB");
    balloon(K(c, t, 75), 905, 1125, 220, 120, 960, 1300, "91.", ob(52.1, 52.35, t), 76);
    screen(c); c.globalCompositeOperation = "multiply"; c.fillStyle = "rgba(70,80,150,0.5)"; c.fillRect(0, 0, 1080, 1920); c.globalCompositeOperation = "source-over";
    const lamp = c.createRadialGradient(560, 700, 50, 560, 700, 700); lamp.addColorStop(0, "rgba(255,220,150,0.25)"); lamp.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = lamp; c.fillRect(0, 0, 1080, 1920);
  }],
];

export function frame(c, t, W = 1080, H = 1920) {
  SC = W / 1080; BOX = [];
  if (!paper) { paper = makePaper(document, 1080, 1920, 7); grain = makeGrain(document, 9); }
  screen(c); c.drawImage(paper, 0, 0);
  const i = SHOTS.findIndex(s => t >= s[0] && t < s[1]), shot = SHOTS[i < 0 ? SHOTS.length - 1 : i];
  shot[2](c, t);
  // whip transition into the exterior and the street: a few frames of directional smear across the cut
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (const [cut, dir] of [[21.72, 1], [30.1, -1]]) { const u = (t - cut) / .12; if (u >= 0 && u < 1) { const cv = c.canvas, a = (1 - u); for (let j = 1; j <= 4; j++) { c.globalAlpha = .22 * a; c.drawImage(cv, dir * j * 40 * a * SC, 0); } c.globalAlpha = 1; } }
  c.globalCompositeOperation = "multiply"; c.globalAlpha = .3; c.drawImage(paper, 0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  // gentle paper vignette
  const g = c.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .75); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(60,35,15,0.22)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  return BOX;
}
export function overlaps(boxes) { const out = []; for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i], b = boxes[j]; if (a.layer !== b.layer) continue; if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) out.push(a.name + "x" + b.name); } return out; }
