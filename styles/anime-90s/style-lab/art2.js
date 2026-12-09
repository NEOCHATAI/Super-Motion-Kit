// art2.js - Phase 2 drawings: profile head and walk cycle, back-view climb, the girl pedalling,
// the boy, grandma, bus faces, signs, stickers, tumbleweed, barber shop.
import { sp, oval, poly, path, cel, fill, stroke, ink, rng, lerp, clamp, lin, rgba, mix, dabs, puff, actor, scratch, canvas } from "./cel.js";
import { C, limb, hand, mug } from "./hollis.js";
import { girlHead, bike, barber, onlooker } from "./cast.js";
import { FONT, record } from "./fx.js";

const LN = C.line;

// two-bone reach: returns [root, joint, end]
export function ik(R, T, l1, l2, bend = 1) {
  const dx = T[0] - R[0], dy = T[1] - R[1], d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.1, l1 + l2 - 0.1), a = Math.atan2(dy, dx);
  const al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), j = [R[0] + Math.cos(a - bend * al) * l1, R[1] + Math.sin(a - bend * al) * l1];
  const b = Math.atan2(R[1] + Math.sin(a) * d - j[1], R[0] + Math.cos(a) * d - j[0]);
  return [R, j, [j[0] + Math.cos(b) * l2, j[1] + Math.sin(b) * l2]];
}

// ---------------- Hollis in profile, facing right ----------------
export function headSide(ctx, o = {}) {
  o = { eyes: "open", mouth: "smile", cow: 0.5, lw: 6.4, open: 0.5, ...o };
  const lw = o.lw;
  const hairBack = sp([[-24, -222], [-86, -214], [-72, -240, 1], [-128, -198], [-140, -140], [-182, -118, 1], [-156, -72], [-188, -30, 1], [-154, -10], [-170, 52, 1], [-126, 38], [-128, 96, 1], [-80, 44], [-56, 74, 1], [-40, -10], [-20, 24, 1], [-6, -60], [40, -120], [60, -190]]);
  cel(ctx, hairBack, C.hairSh, { lw: lw * 1.3 });
  cel(ctx, sp([[-62, 70], [-66, 150], [-72, 232], [20, 244], [28, 160], [40, 130]]), C.skin, { lw, tones: [[sp([[-80, 60], [60, 120], [30, 190], [-70, 120]]), C.skinSh]] });
  const face = sp([[-10, -190], [68, -170], [112, -110], [119, -50], [109, -14], [117, 4], [136, 32], [160, 56, 1], [134, 67, 1], [126, 82], [136, 96], [123, 105, 1], [133, 115], [120, 127], [117, 148], [103, 170], [76, 177], [28, 157], [-16, 128, 1], [-32, 88], [-74, 78], [-120, 28], [-144, -52], [-128, -132], [-80, -176]]);
  cel(ctx, face, C.skin, { lw: lw * 1.2, tones: [[sp([[-50, 60], [-10, 118], [34, 150], [100, 168], [60, 190], [-60, 130]]), C.skinSh], [sp([[-150, -200], [150, -200], [128, -78], [94, -50], [70, -86], [40, -44], [16, -80], [-4, -20], [-40, -10], [-150, -20]]), C.skinSh]] });
  cel(ctx, sp([[6, -194], [-80, -180], [-132, -136], [-148, -54], [-124, 30], [-78, 82], [-44, 66], [-50, 18], [-46, -14, 1], [-14, -30], [-6, -90], [30, -150]]), C.hair, { lw: lw * 1.1, tones: [[sp([[-160, -80], [-120, -60], [-96, 20], [-60, 60], [-80, 100], [-140, 40]]), C.hairSh], [sp([[-112, -132, 1], [-84, -150], [-70, -172, 1], [-56, -150], [-26, -176, 1], [-44, -140], [-70, -126, 1], [-84, -138], [-104, -118, 1]]), C.hairHi]] });
  for (const d of [[[-40, -168], [-96, -90], [-86, 40]], [[-10, -150], [-50, -90], [-54, -16]]]) ink(ctx, sp(d, false), lw * 1.1, { a: 0.4, b: 0.35 });
  ink(ctx, sp([[134, 66], [146, 62], [154, 56]], false), lw);
  // eye seen from the side
  if (o.eyes === "happy" || o.eyes === "closed") ink(ctx, o.eyes === "happy" ? sp([[58, 10], [76, -10], [90, -8], [102, 8]], false) : sp([[58, 4], [76, 14], [90, 13], [104, 2]], false), 12);
  else if (o.eyes === "squeeze") ink(ctx, sp([[62, -14], [98, 2, 1], [60, 16]], false), 13);
  else {
    const wh = sp([[60, -14], [90, -20], [100, 0], [92, 24], [72, 22], [60, 4]]);
    fill(ctx, wh, C.white); ctx.save(); ctx.clip(path(wh));
    const rx = o.eyes === "shock" ? 5 : 10, ry = o.eyes === "shock" ? 8 : 22;
    fill(ctx, oval(86, 4, rx, ry), C.irisDk); fill(ctx, oval(86, 16, rx, ry * 0.55), C.iris); fill(ctx, oval(86, 2, rx * 0.5, ry * 0.5), "#1E0A0C"); fill(ctx, oval(82, -7, 4.5, 7), "#FFFFFF");
    ctx.restore();
    fill(ctx, sp([[52, -10, 1], [70, -25], [92, -26], [106, -14, 1], [94, -16], [76, -17], [60, -8]]), LN);
    ink(ctx, sp([[76, 28], [90, 27], [98, 18]], false), 5);
  }
  fill(ctx, sp([[52, -40, 1], [82, -55], [118, -44, 1], [84, -45], [56, -31]]), "#481721");
  if (o.mouth === "talk" || o.mouth === "o") { const h = 10 + o.open * 26; const m = sp([[125, 98, 1], [92, 106], [104, 106 + h], [124, 104 + h]]); fill(ctx, m, C.mouth); stroke(ctx, m, LN, lw); }
  else if (o.mouth === "grin") { const m = sp([[125, 97, 1], [84, 100, 1], [100, 122], [122, 120]]); fill(ctx, m, C.mouth); ctx.save(); ctx.clip(path(m)); fill(ctx, poly([[78, 90], [134, 90], [134, 106], [78, 106]]), "#FFF8EE"); ctx.restore(); stroke(ctx, m, LN, lw); }
  else if (o.mouth === "wobble") ink(ctx, sp([[122, 108], [110, 102], [100, 112], [88, 106]], false), 8);
  else ink(ctx, sp([[121, 103], [106, 113], [88, 106]], false), 9);
  // ear
  cel(ctx, sp([[-44, -2], [-18, -8], [-6, 14], [-14, 44], [-30, 60], [-44, 46]]), C.skin, { lw, tones: [[sp([[-34, 12], [-18, 10], [-24, 40], [-36, 46]]), C.skinSh]] });
  // glasses: near lens turned away, arm back to the ear
  ink(ctx, sp([[62, 0], [18, 2], [-26, 14]], false), lw * 1.7, { col: C.frame, a: 0.05, b: 0.1 });
  const lens = oval(88, 8, 27, 44);
  ctx.save(); ctx.clip(path(lens)); fill(ctx, poly([[56, 12], [92, -46], [104, -46], [62, 30]]), "rgba(255,255,255,0.32)"); ctx.restore();
  stroke(ctx, lens, C.frame, lw * 1.6);
  ink(ctx, sp([[114, -2], [126, -8], [132, 6]], false), lw * 1.5, { col: C.frame, a: 0.1, b: 0.1 });
  // front hair
  const front = sp([[-30, -228], [68, -218], [118, -164], [132, -92, 1], [106, -112], [98, -52, 1], [82, -102], [54, -50, 1], [48, -108], [20, -72, 1], [12, -112], [-14, -60], [-30, -10, 1], [-42, -60], [-60, -40], [-56, -100], [-88, -140], [-80, -190]]);
  cel(ctx, front, C.hair, { lw: lw * 1.3, tones: [[sp([[96, -214], [150, -90], [100, -90], [96, -130]]), C.hairSh], [sp([[20, -74], [14, -112], [34, -130], [30, -94]]), C.hairSh], [sp([[54, -52], [48, -108], [66, -120], [68, -82]]), C.hairSh],
    [sp([[-96, -140, 1], [-72, -166], [-58, -190, 1], [-34, -170], [-4, -208, 1], [16, -178], [52, -200, 1], [66, -172], [98, -164, 1], [68, -158, 1], [48, -164], [18, -144, 1], [-4, -170], [-34, -138, 1], [-52, -158], [-78, -130, 1]]), C.hairHi]] });
  for (const d of [[[-10, -208], [10, -160], [14, -118]], [[44, -204], [72, -158], [82, -104]], [[-60, -196], [-70, -150], [-58, -104]]]) ink(ctx, sp(d, false), lw * 1.1, { a: 0.5, b: 0.25 });
  const c = clamp(o.cow, -1, 1), ang = c < 0 ? -c * 1.75 : -c * 0.35, sc = 1 + Math.max(0, c) * 0.3;
  const R = pts => pts.map(([x, y]) => { const dx = (x + 4) * sc, dy = (y + 220) * sc; return [-4 + dx * Math.cos(ang) - dy * Math.sin(ang), -220 + dx * Math.sin(ang) + dy * Math.cos(ang)]; });
  const lock = (pts, w) => { ink(ctx, sp(R(pts), false), w + lw * 2.6, { a: 0.02, b: 0.85, min: 0.16, col: LN }); ink(ctx, sp(R(pts), false), w, { a: 0.02, b: 0.85, min: 0.05, col: C.hair }); };
  lock([[-18, -222], [-36, -262], [-66, -284], [-100, -276]], 16);
  lock([[-4, -220], [-8, -282], [24, -322], [70, -330], [100, -308], [106, -280]], 33);
}

function slipperSide(ctx, x, y, ang) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  cel(ctx, sp([[-34, -6], [-12, -24], [22, -20], [58, -2], [74, 18], [58, 30], [0, 34], [-36, 26]]), C.slipper, { lw: 4, tones: [[sp([[-50, 16], [90, 12], [90, 50], [-50, 50]]), C.slipperSh]] });
  cel(ctx, sp([[-28, -16], [-12, -28], [6, -22], [18, -28], [26, -14], [6, -8], [-16, -8]]), "#FFF2E0", { lw: 3.5 });
  ctx.restore();
}

// side-view walk cycle. phase in radians; stride 0 = standing
export function walker(ctx, x, y, s, phase, o = {}) {
  o = { stride: 1, face: {}, mugHand: false, toast: 0, lean: 0.05, ...o };
  actor(ctx, o.name ?? "hollis", x - 130 * s, y - 1010 * s, x + 130 * s, y);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const bob = -16 * Math.abs(Math.cos(phase)) * o.stride, hip = [0, -462 + bob];
  const leg = ph => { const th = 0.46 * Math.sin(ph) * o.stride, bend = Math.max(0, Math.cos(ph)) * 0.95 * o.stride; const k = [hip[0] + Math.sin(th) * 232, hip[1] + Math.cos(th) * 232]; return [hip, k, [k[0] + Math.sin(th - bend) * 214, k[1] + Math.cos(th - bend) * 214]]; };
  const sh = [hip[0] + o.lean * 300, hip[1] - 292];
  const arm = ph => { const th = -0.5 * Math.sin(ph) * o.stride + 0.04, e = [sh[0] + Math.sin(th) * 166, sh[1] + Math.cos(th) * 166]; return [sh, e, [e[0] + Math.sin(th + 0.42) * 150, e[1] + Math.cos(th + 0.42) * 150]]; };
  const drawLeg = (J, back) => { limb(ctx, J, [48, 38, 28], back ? C.pjSh : C.pj, back ? "#728BB4" : C.pjSh, { stripes: back ? C.stripeSh : C.stripe, sw: 8 }); const [, k, a] = J; slipperSide(ctx, a[0] + 4, a[1] + 12, clamp(Math.atan2(a[0] - k[0], a[1] - k[1]) * -0.5, -0.5, 0.5)); };
  const drawArm = (J, back) => { limb(ctx, J, [30, 28, 22], back ? C.cardSh : C.card, back ? "#8A4C18" : C.cardSh, { crease: true }); const [, m, e] = J, ang = Math.atan2(e[1] - m[1], e[0] - m[0]) - Math.PI / 2; hand(ctx, e[0], e[1], ang, "relax", 0.96, -1); return e; };
  drawArm(arm(phase), true);
  drawLeg(leg(phase + Math.PI), true);
  drawLeg(leg(phase), false);
  const T = pts => sp(pts.map(([a, b, c]) => [hip[0] + a + o.lean * -b, hip[1] + b, c]), true);
  cel(ctx, T([[-40, -342], [26, -348], [66, -302], [72, -190], [56, -80], [68, 34, 1], [-10, 42], [-68, 34, 1], [-58, -80], [-72, -200], [-74, -296]]), C.card, { lw: 4.4, tones: [[T([[-90, -330], [-40, -300], [-34, -120], [-40, 50], [-90, 50]]), C.cardSh], [T([[22, -330], [46, -300], [50, -210], [30, -250]]), C.cardHi]] });
  cel(ctx, T([[28, -346], [60, -304], [66, -190], [52, -80], [60, 32, 1], [38, 36, 1], [36, -90], [40, -220]]), C.pj, { lw: 3.6, deco: c => stroke(c, poly([[hip[0] + 52, hip[1] - 330], [hip[0] + 50, hip[1] + 40]], false), C.stripe, 7) });
  ink(ctx, sp([[hip[0] - 30, hip[1] - 80], [hip[0] - 8, hip[1] - 70], [hip[0] + 18, hip[1] - 84]], false), 6);
  // free arm: swings, or holds the mug out to toast
  let J;
  if (o.mugHand) { const th = 0.55 + o.toast * 0.7, e = [sh[0] + Math.sin(th) * 150, sh[1] + Math.cos(th) * 150]; J = [sh, e, [e[0] + Math.sin(th + 1.35) * 140, e[1] + Math.cos(th + 1.35) * 140]]; }
  else J = arm(phase + Math.PI);
  const collar = [sh[0] - 4, hip[1] - 336];
  ctx.save(); ctx.translate(collar[0], collar[1]); ctx.translate(0, -200 * 0.47); ctx.scale(0.47, 0.47); headSide(ctx, o.face); ctx.restore();
  const e = drawArm(J, false);
  if (o.mugHand) mug(ctx, e[0] + 26, e[1] - 22, 0.92, o.t ?? 0);
  ctx.restore();
}

// ---------------- back view, scrambling up a roof nobody can see ----------------
function headBack(ctx, cow) {
  const lw = 6.4;
  for (const s of [-1, 1]) cel(ctx, oval(s * 142, 22, 20, 32), C.skin, { lw });
  cel(ctx, sp([[-48, 100], [-56, 228], [56, 228], [48, 100]]), C.skin, { lw, tones: [[poly([[-60, 80], [60, 80], [60, 160], [-60, 160]]), C.skinSh]] });
  const dome = sp([[-120, 96, 1], [-150, 30], [-190, 40, 1], [-160, -30], [-172, -112], [-196, -128, 1], [-146, -170], [-96, -222], [-50, -252, 1], [-8, -236], [92, -224], [176, -186, 1], [156, -130], [164, -40], [196, 20, 1], [152, 24], [128, 100, 1], [94, 74], [70, 138, 1], [36, 92], [8, 150, 1], [-30, 94], [-62, 134, 1], [-86, 76]]);
  cel(ctx, dome, C.hair, { lw: lw * 1.35, tones: [[sp([[40, -250], [220, -100], [220, 160], [20, 160], [96, 40], [110, -90]]), C.hairSh], [sp([[-118, -132, 1], [-92, -158], [-80, -184, 1], [-62, -162], [-34, -204, 1], [-14, -176], [22, -212, 1], [48, -180], [82, -196, 1], [98, -168], [74, -160, 1], [50, -146], [34, -170, 1], [10, -142], [-14, -168, 1], [-36, -136], [-56, -160, 1], [-80, -134]]), C.hairHi]] });
  for (const d of [[[-6, -220], [-60, -90], [-62, 80]], [[0, -220], [10, -60], [8, 110]], [[6, -220], [70, -90], [70, 90]]]) ink(ctx, sp(d, false), lw * 1.2, { a: 0.4, b: 0.3 });
  const c = clamp(cow, -1, 1), ang = c < 0 ? -c * 1.75 : -c * 0.4;
  const R = pts => pts.map(([x, y]) => { const dx = x - 8, dy = y + 224; return [8 + dx * Math.cos(ang) - dy * Math.sin(ang), -224 + dx * Math.sin(ang) + dy * Math.cos(ang)]; });
  const pts = [[8, -222], [2, -284], [34, -326], [80, -334], [112, -312], [118, -284]];
  ink(ctx, sp(R(pts), false), 50, { a: 0.02, b: 0.85, min: 0.16, col: LN }); ink(ctx, sp(R(pts), false), 34, { a: 0.02, b: 0.85, min: 0.05, col: C.hair });
}
export function climber(ctx, x, y, s, phase, o = {}) {
  actor(ctx, "hollis", x - 150 * s, y - 960 * s, x + 150 * s, y - 100 * s);
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot ?? 0.18); ctx.scale(s, s);
  const k = (Math.sin(phase) + 1) / 2, hip = [Math.sin(phase) * 18, -450];
  const chain = (o0, a, l1, l2, side) => { const m = [o0[0] + Math.sin(a[0]) * side * l1, o0[1] + Math.cos(a[0]) * l1]; return [o0, m, [m[0] + Math.sin(a[0] + a[1]) * side * l2, m[1] + Math.cos(a[0] + a[1]) * l2]]; };
  for (const side of [-1, 1]) {
    const u = side < 0 ? k : 1 - k;
    const J = chain([hip[0] + side * 48, hip[1]], [lerp(0.12, 1.15, u), lerp(-0.1, -1.7, u)], 220, 205, side);
    limb(ctx, J, [50, 40, 31], C.pj, C.pjSh, { stripes: C.stripe, sw: 9, crease: true });
    cel(ctx, oval(J[2][0], J[2][1] + 10, 34, 40), C.slipper, { lw: 4, tones: [[oval(J[2][0] + 14, J[2][1] + 22, 30, 34), C.slipperSh]] });
  }
  const T = pts => sp(pts.map(([a, b, c]) => [hip[0] + a, hip[1] + b, c]), true);
  cel(ctx, T([[-50, -346], [-108, -318], [-120, -248], [-94, -150], [-90, -40], [-104, 36], [0, 46], [104, 36], [90, -40], [94, -150], [120, -248], [108, -318], [50, -346]]), C.card, { lw: 4.4, tones: [[T([[44, -370], [140, -310], [100, -150], [130, 70], [50, 70], [66, -60], [58, -190]]), C.cardSh], [T([[-100, -312], [-72, -318], [-90, -246], [-76, -170], [-114, -244]]), C.cardHi]] });
  ink(ctx, poly([[hip[0], hip[1] - 320], [hip[0] - 4, hip[1] + 40]], false), 6, { a: 0.2, b: 0.2 });
  ink(ctx, sp([[hip[0] - 66, hip[1] - 250], [hip[0] - 20, hip[1] - 226], [hip[0] + 8, hip[1] - 250]], false), 5);
  for (const side of [-1, 1]) {
    const u = side < 0 ? 1 - k : k;
    const J = chain([hip[0] + side * 88, hip[1] - 296], [lerp(2.2, 2.85, u), lerp(0.75, 0.05, u)], 166, 150, side);
    limb(ctx, J, [31, 30, 24], C.card, C.cardSh, { crease: true });
    const [, m, e] = J; hand(ctx, e[0], e[1], Math.atan2(e[1] - m[1], e[0] - m[0]) - Math.PI / 2, "open", 1, side > 0 ? -1 : 1);
  }
  ctx.save(); ctx.translate(hip[0], hip[1] - 338 - 96); ctx.scale(0.47, 0.47); headBack(ctx, o.cow ?? 0.8); ctx.restore();
  ctx.restore();
}

// ---------------- the girl on her bike, seen from the side, riding right ----------------
export function rider(ctx, x, y, s, phase, o = {}) {
  actor(ctx, "girl", x - 150 * s, y - 540 * s, x + 150 * s, y);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const OV = "#7FA77A", OVSH = "#4F7461", crank = [-30, -88], hip = [-78, -262], sh = [-34, -376];
  const pedal = ph => [crank[0] + Math.cos(ph) * 36, crank[1] + Math.sin(ph) * 36];
  const leg = (ph, back) => { const J = ik(hip, pedal(ph), 112, 108, 1); limb(ctx, J, [30, 23, 17], back ? OVSH : OV, back ? "#3B5848" : OVSH, { lw: 4.2 }); const f = J[2]; cel(ctx, sp([[f[0] - 18, f[1] - 14], [f[0] + 18, f[1] - 14], [f[0] + 36, f[1] + 4], [f[0] + 30, f[1] + 16], [f[0] - 18, f[1] + 16]]), back ? "#8E2D3A" : "#C8403F", { lw: 4.2 }); };
  leg(phase + Math.PI, true);
  bike(ctx, 0, 0, 1, phase);
  limb(ctx, [hip, sh], [44, 38], "#F6E7CF", "#C9AEA8", { lw: 4.4, stripes: "#E5605A", sw: 12 });
  limb(ctx, [hip, [lerp(hip[0], sh[0], 0.5), lerp(hip[1], sh[1], 0.5)]], [47, 40], OV, OVSH, { lw: 4.4 });
  leg(phase, false);
  const A = ik([sh[0] + 4, sh[1] + 18], [72, -272], 88, 84, 1);
  limb(ctx, A, [19, 15, 12], C.skin, C.skinSh, { lw: 4.2 });
  limb(ctx, [A[0], [lerp(A[0][0], A[1][0], 0.45), lerp(A[0][1], A[1][1], 0.45)]], [25, 21], "#F6E7CF", "#C9AEA8", { lw: 4.2, stripes: "#E5605A", sw: 6 });
  hand(ctx, A[2][0], A[2][1], -0.9, "fist", 0.6, -1);
  ctx.save(); ctx.translate(sh[0] + 18, sh[1] - 76); ctx.rotate(o.tilt ?? 0.04); ctx.scale(0.55, 0.55); girlHead(ctx, { turn: 0.85, mouth: "grin", ...(o.face || {}), lw: 7 }); ctx.restore();
  ctx.restore();
}

// ---------------- the boy: brown skin, black curls, green bucket hat, orange tee ----------------
export function boyHead(ctx, o = {}) {
  o = { eyes: "open", mouth: "smile", open: 0.5, turn: 0, ...o };
  const lw = 7, SK = "#C0855C", SH = "#8F5A3E";
  for (const s of [-1, 1]) cel(ctx, oval(s * 118, 30, 20, 28), SK, { lw });
  cel(ctx, poly([[-34, 90], [34, 90], [34, 170], [-34, 170]]), SK, { lw, tones: [[poly([[-50, 80], [50, 80], [34, 140], [-34, 124]]), SH]] });
  const face = sp([[-118, -50], [-118, 20], [-102, 74], [-66, 112], [0, 134], [66, 112], [102, 74], [118, 20], [118, -50], [70, -130], [-70, -130]]);
  cel(ctx, face, SK, { lw: lw * 1.15, tones: [[sp([[130, -40], [132, 50], [84, 108], [20, 140], [92, 60], [100, -40]]), SH], [poly([[-140, -150], [140, -150], [140, -14], [-140, -14]]), SH]] });
  ctx.save(); ctx.translate(o.turn * 24, 0);
  for (const s of [-1, 1]) {
    const cx = s * 50, cy = 24;
    if (o.eyes === "happy") { ink(ctx, sp([[cx - 24, cy + 6], [cx, cy - 12], [cx + 24, cy + 6]], false), 12); continue; }
    const big = o.eyes === "shock" ? 1.2 : 1;
    cel(ctx, oval(cx, cy, 25 * big, 30 * big), "#FFFDF6", { lw: 5 });
    fill(ctx, oval(cx + 3, cy + 3, o.eyes === "shock" ? 9 : 17, o.eyes === "shock" ? 11 : 22), "#3A1D14"); fill(ctx, oval(cx - 3, cy - 8, 7, 8), "#FFFFFF");
    ink(ctx, sp([[cx - 26, cy - 40], [cx, cy - 50 - (o.eyes === "shock" ? 8 : 0)], [cx + 26, cy - 40]], false), 11, { col: "#221018" });
  }
  ink(ctx, sp([[-4, 54], [6, 66], [-8, 68]], false), 6);
  if (o.mouth === "o") { cel(ctx, oval(0, 96, 18, 22), C.mouth, { lw }); }
  else if (o.mouth === "talk" || o.mouth === "grin") { const h = o.mouth === "grin" ? 28 : 8 + o.open * 24; const m = sp([[-32, 84, 1], [0, 88], [32, 84, 1], [16, 84 + h], [-16, 84 + h]]); fill(ctx, m, C.mouth); ctx.save(); ctx.clip(path(m)); fill(ctx, poly([[-40, 76], [40, 76], [40, 94], [-40, 94]]), "#FFF8EE"); fill(ctx, poly([[-5, 76], [5, 76], [5, 95], [-5, 95]]), C.mouth); ctx.restore(); stroke(ctx, m, LN, lw); }
  else ink(ctx, sp([[-22, 90], [0, 100], [22, 90]], false), 8);
  ctx.restore();
  for (const [x, y, r] of [[-108, -42, 30], [-92, -70, 32], [108, -42, 30], [92, -70, 32]]) cel(ctx, oval(x, y, r, r), "#2A1A22", { lw });
  cel(ctx, sp([[-152, -48, 1], [-104, -78], [-96, -156], [-40, -186], [44, -184], [96, -154], [106, -78], [154, -46, 1], [70, -66], [0, -74], [-70, -66]]), "#3E9C7A", { lw: lw * 1.2, tones: [[sp([[40, -200], [120, -150], [170, -40], [90, -60], [78, -140]]), "#27705F"]] });
  ink(ctx, sp([[-100, -90], [0, -104], [100, -90]], false), 12, { col: "#F2C14E", a: 0.02, b: 0.02 });
}
export function boy(ctx, x, y, s, o = {}) {
  actor(ctx, "boy", x - 110 * s, y - 610 * s, x + 110 * s, y);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (const sd of [-1, 1]) { limb(ctx, [[sd * 34, -232], [sd * 40, -128], [sd * 44, -26]], [34, 24, 18], "#C0855C", "#8F5A3E", { lw: 4.2 }); limb(ctx, [[sd * 34, -236], [sd * 40, -140]], [40, 33], "#3C4C7C", "#2A355A", { lw: 4.2 }); cel(ctx, sp([[sd * 22, -34], [sd * 60, -36], [sd * 84, -6], [sd * 24, 0]]), "#EDEDF2", { lw: 4.2 }); }
  cel(ctx, sp([[-34, -408], [-78, -386], [-80, -300], [-70, -222], [70, -222], [80, -300], [78, -386], [34, -408]]), "#F2863C", { lw: 4.4, tones: [[sp([[30, -420], [100, -380], [90, -210], [44, -210], [54, -330]]), "#B9562F"]] });
  cel(ctx, oval(0, -318, 30, 30), "#FFF2E0", { lw: 4 }); fill(ctx, oval(0, -318, 16, 16), "#3E9C7A");
  for (const sd of [-1, 1]) {
    const a = sd < 0 ? (o.armL ?? [0.3, -0.1]) : (o.armR ?? [0.3, -0.1]);
    const p0 = [sd * 70, -378], m = [p0[0] + Math.sin(a[0]) * sd * 90, p0[1] + Math.cos(a[0]) * 90], e = [m[0] + Math.sin(a[0] + a[1]) * sd * 82, m[1] + Math.cos(a[0] + a[1]) * 82];
    limb(ctx, [p0, m, e], [23, 17, 14], "#C0855C", "#8F5A3E", { lw: 4.2 });
    limb(ctx, [p0, [lerp(p0[0], m[0], 0.5), lerp(p0[1], m[1], 0.5)]], [28, 23], "#F2863C", "#B9562F", { lw: 4.2 });
    hand(ctx, e[0], e[1], Math.atan2(e[1] - m[1], e[0] - m[0]) - Math.PI / 2, "relax", 0.66, sd > 0 ? -1 : 1);
  }
  ctx.save(); ctx.translate(0, -478); ctx.rotate(o.tilt ?? 0); ctx.scale(0.55, 0.55); boyHead(ctx, o.face || {}); ctx.restore();
  ctx.restore();
}

// ---------------- grandma and her rotary phone (head units) ----------------
export function grandma(ctx, x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const lw = 7;
  cel(ctx, sp([[-70, 130], [-190, 160], [-260, 260], [-270, 420, 1], [270, 420, 1], [260, 260], [190, 160], [70, 130], [0, 190]]), "#8E5BA8", { lw, tones: [[sp([[80, 100], [300, 200], [300, 440], [150, 440], [170, 240]]), "#62407E"]] });
  cel(ctx, oval(0, -176, 64, 56), "#D9D4E0", { lw, tones: [[oval(26, -160, 52, 48), "#A8A2BC"]] });
  cel(ctx, poly([[-34, 80], [34, 80], [34, 160], [-34, 160]]), "#EDB89A", { lw });
  cel(ctx, sp([[-112, -40], [-108, 50], [-66, 104], [0, 122], [66, 104], [108, 50], [112, -40], [60, -128], [-60, -128]]), "#F6C9AA", { lw: lw * 1.1, tones: [[sp([[124, -30], [118, 60], [50, 130], [84, 40], [92, -40]]), "#D2917A"]] });
  cel(ctx, sp([[-118, -16, 1], [-130, -84], [-80, -142], [0, -156], [80, -142], [130, -84], [118, -16, 1], [96, -76], [40, -102], [0, -82], [-50, -104], [-96, -74]]), "#E7E2EE", { lw, tones: [[sp([[60, -160], [150, -90], [140, 0], [100, -70]]), "#A8A2BC"]] });
  const open = o.open ?? 0.5;
  for (const sd of [-1, 1]) {
    if (o.eyes === "wide") { cel(ctx, oval(sd * 42, -8, 18, 20), "#FFFDF6", { lw: 5 }); fill(ctx, oval(sd * 42, -6, 8, 10), "#231016"); } else ink(ctx, sp([[sd * 20, -2], [sd * 42, -20], [sd * 64, -2]], false), 12);
    stroke(ctx, sp([[sd * 8, 12], [sd * 76, 12], [sd * 62, 40], [sd * 22, 40]], true), "#8A6A3C", 7);
    ink(ctx, sp([[sd * 20, -40], [sd * 44, -54], [sd * 70, -42]], false), 8, { col: "#8A8398" });
    ctx.globalAlpha = 0.45; fill(ctx, oval(sd * 70, 48, 22, 11), "#F0667A"); ctx.globalAlpha = 1;
  }
  stroke(ctx, poly([[-8, 12], [8, 12]], false), "#8A6A3C", 7);
  cel(ctx, oval(0, 74, 18 + open * 6, 6 + open * 20), C.mouth, { lw: 6 });
  // handset to her ear, curly cord
  stroke(ctx, sp([[-130, 86], [-170, 190], [-140, 200], [-176, 250], [-146, 262], [-184, 312], [-150, 330], [-176, 420]], false), "#3A1A2A", 9);
  cel(ctx, sp([[-150, -58], [-112, -66], [-100, -30], [-120, -18], [-124, 44], [-100, 62], [-112, 98], [-150, 92], [-170, 40], [-170, -10]]), "#D4483F", { lw, tones: [[sp([[-180, 20], [-120, 20], [-96, 110], [-180, 110]]), "#962C38"]] });
  hand(ctx, -158, 60, 2.7, "fist", 1.5, 1);
  ctx.restore();
}

// ---------------- small front faces for the bus and the crowds ----------------
export function mini(ctx, x, y, s, seed, open = 0) {
  const r = rng(seed), pick = a => a[(r() * a.length) | 0];
  const skin = pick(["#F5C6A2", "#D99C77", "#A86A4C", "#FBD9BC"]), hair = pick(["#2B2230", "#6E3B2C", "#B85C38", "#D8D2D0", "#3A2A55", "#C9974A"]), coat = pick(["#C8553D", "#3E7CB1", "#6D9F71", "#E9A52A", "#D97F9C"]), style = (r() * 4) | 0, lw = 7;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  cel(ctx, sp([[-40, 66], [-110, 96], [-126, 200, 1], [126, 200, 1], [110, 96], [40, 66]]), coat, { lw });
  cel(ctx, sp([[-72, -30], [-68, 34], [-34, 72], [0, 82], [34, 72], [68, 34], [72, -30], [40, -80], [-40, -80]]), skin, { lw, tones: [[sp([[84, -20], [70, 50], [20, 90], [52, 30], [56, -30]]), "rgba(60,10,40,0.22)"]] });
  cel(ctx, sp([[-82, 6, 1], [-86, -56], [-44, -100], [20, -108], [76, -76], [84, 6, 1], [60, -42], [10, -52], [-22, -30], [-40, -54], [-68, -30]]), hair, { lw });
  if (style === 1) cel(ctx, oval(0, -112, 32, 26), hair, { lw });
  if (style === 2) for (const sd of [-1, 1]) cel(ctx, oval(sd * 90, 14, 24, 38, sd * 0.3), hair, { lw });
  for (const sd of [-1, 1]) {
    if (style === 3) { ink(ctx, sp([[sd * 14, 0], [sd * 30, -14], [sd * 46, 0]], false), 11); }
    else { fill(ctx, oval(sd * 29, -2, 10, 15), "#231016"); fill(ctx, oval(sd * 29 - 4, -9, 4, 5), "#FFFFFF"); }
  }
  cel(ctx, oval(0, 44, 11 + open * 5, 4 + open * 15), C.mouth, { lw: 6 });
  ctx.restore();
}

// ---------------- props ----------------
export function sign(ctx, cx, gy, w, h, by, lines, o = {}) {
  const post = o.post ?? 26, wood = "#B07A4F", woodSh = "#7E5033";
  for (const px of [cx - w * 0.34, cx + w * 0.34]) cel(ctx, poly([[px - post / 2, gy], [px - post / 2, by + h - 6], [px + post / 2, by + h - 6], [px + post / 2, gy]]), wood, { lw: 5, tones: [[poly([[px + 2, 0], [px + post, 0], [px + post, 2600], [px + 2, 2600]]), woodSh]] });
  cel(ctx, poly([[cx - w / 2 - 18, by - 18], [cx + w / 2 + 18, by - 18], [cx + w / 2 + 18, by + h + 18], [cx - w / 2 - 18, by + h + 18]]), wood, { lw: 6, tones: [[poly([[cx + w / 2 - 6, by - 40], [cx + w / 2 + 40, by - 40], [cx + w / 2 + 40, by + h + 40], [cx + w / 2 - 6, by + h + 40]]), woodSh]] });
  const face = poly([[cx - w / 2, by], [cx + w / 2, by], [cx + w / 2, by + h], [cx - w / 2, by + h]]);
  cel(ctx, face, "#FFF4DC", { lw: 4, tones: [[poly([[cx - w / 2, by + h * 0.72], [cx + w / 2, by + h * 0.52], [cx + w / 2, by + h], [cx - w / 2, by + h]]), "#F1DDBC"]] });
  for (const sx of [-1, 1]) for (const sy of [0, 1]) cel(ctx, oval(cx + sx * (w / 2 - 20), by + 20 + sy * (h - 40), 7, 7), "#8A8398", { lw: 3 });
  ctx.save(); ctx.textAlign = "center";
  for (const [text, size, dy, col] of lines) {
    ctx.font = `${size}px ${FONT}`; record(ctx, text, cx, by + dy, size, 2);
    ctx.fillStyle = col ?? "#C2342F"; ctx.fillText(text, cx, by + dy);
  }
  ctx.restore();
}
export function arrowDown(ctx, x, y, s, col = "#C2342F") {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  cel(ctx, poly([[-24, -60], [24, -60], [24, 0], [54, 0], [0, 64], [-54, 0], [-24, 0]]), col, { lw: 8 });
  ctx.restore();
}
export function sticker(ctx, x, y, r, text, size, k = 1, rot = -0.12) {
  // k: 0..1 slap-on (big and tilted, then snaps flat)
  const sc = 1 + (1 - k) * 0.55;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot + (1 - k) * 0.3); ctx.scale(sc, sc);
  const pts = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, rr = i % 2 ? r * 0.84 : r; pts.push([Math.cos(a) * rr * 1.3, Math.sin(a) * rr * 0.78]); }
  ctx.save(); ctx.globalAlpha = 0.3; fill(ctx, poly(pts.map(([a, b]) => [a + 10, b + 14])), "#2B141C"); ctx.restore();
  cel(ctx, poly(pts), "#E5382F", { lw: 8, tones: [[poly([[-r * 1.4, r * 0.2], [r * 1.4, -r * 0.2], [r * 1.4, r], [-r * 1.4, r]]), "#B9232F"]] });
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = "center"; record(ctx, text, 0, size * 0.34, size, size * 0.1);
  ctx.lineJoin = "round"; ctx.lineWidth = size * 0.22; ctx.strokeStyle = "#2B141C"; ctx.strokeText(text, 0, size * 0.34); ctx.fillStyle = "#FFF8EC"; ctx.fillText(text, 0, size * 0.34);
  ctx.restore();
}
export function tumbleweed(ctx, x, y, r, ang) {
  const R = rng(23);
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  fill(ctx, oval(0, 0, r * 0.8, r * 0.8), "rgba(150,104,60,0.28)");
  for (let i = 0; i < 46; i++) {
    const a = R() * 6.283, b = a + 1 + R() * 2.4, k = 0.5 + R() * 0.52;
    ink(ctx, sp([[Math.cos(a) * r * k, Math.sin(a) * r * k], [Math.cos((a + b) / 2) * r * (0.2 + R() * 0.9), Math.sin((a + b) / 2) * r * (0.2 + R() * 0.9)], [Math.cos(b) * r * k, Math.sin(b) * r * k]], false), 4 + R() * 5, { col: R() < 0.5 ? "#8A5A34" : "#B8864C", a: 0.15, b: 0.15 });
  }
  ctx.restore();
}
export function camera90(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  cel(ctx, sp([[-62, -34, 1], [-24, -34], [-16, -50], [24, -50], [32, -34], [62, -34, 1], [62, 38, 1], [-62, 38, 1]]), "#3E4468", { lw: 5, tones: [[poly([[-70, 12], [70, 12], [70, 44], [-70, 44]]), "#2A2E4C"]] });
  cel(ctx, oval(6, 4, 25, 25), "#9FD8F0", { lw: 5 }); fill(ctx, oval(-2, -4, 8, 8), "#FFFFFF");
  cel(ctx, poly([[-50, -26], [-30, -26], [-30, -10], [-50, -10]]), "#FFF2B0", { lw: 4 });
  ctx.restore();
}
export function scissors(ctx, x, y, s, open) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (const sd of [-1, 1]) { ctx.save(); ctx.rotate(sd * (0.08 + open * 0.34)); cel(ctx, sp([[-8, 0], [-6, -90], [0, -130, 1], [12, -80], [10, 6]]), "#D8DCEA", { lw: 5 }); stroke(ctx, oval(sd * 8, 40, 22, 28), LN, 18); stroke(ctx, oval(sd * 8, 40, 22, 28), "#4E76B8", 9); ctx.restore(); }
  cel(ctx, oval(0, 0, 8, 8), "#8A8398", { lw: 4 });
  ctx.restore();
}

// barber shop interior, painted once
let shop = null;
export function barberShop() {
  if (shop) return shop;
  const [cv, c] = canvas(1080, 1920);
  c.fillStyle = lin(c, 0, 0, 0, 1920, [[0, "#2F7C80"], [0.6, "#5BA8A0"], [1, "#2E5E6A"]]); c.fillRect(0, 0, 1080, 1920);
  for (let x = 0; x < 1080; x += 120) { c.fillStyle = "rgba(255,246,220,0.09)"; c.fillRect(x, 0, 46, 1260); }
  dabs(c, null, ["#3C8E8E", "#79BEB0", "#27666E"], { box: [0, 0, 1080, 1300], n: 620, len: 110, th: 24, alpha: 0.18, ang: 1.5, jit: 0.15, seed: 91 });
  // shelf of bottles and a big mirror
  cel(c, oval(540, 640, 330, 420), "#C9964E", { lw: 8 }); const glass = oval(540, 640, 290, 378);
  cel(c, glass, "#BFE3EA", { lw: 6, tones: [[poly([[200, 880], [900, 640], [900, 1100], [200, 1100]]), "#9CCBD8"], [poly([[320, 330], [450, 270], [300, 760], [250, 660]]), "#E6F7FA"], [poly([[520, 262], [566, 262], [360, 900], [330, 860]]), "#E6F7FA"]] });
  cel(c, poly([[-20, 1060], [1100, 1060], [1100, 1104], [-20, 1104]]), "#9A6446", { lw: 6 });
  const r = rng(12); for (let x = 40; x < 1060; x += 96 + r() * 30) { const h = 70 + r() * 90, col = ["#E9A52A", "#E5605A", "#7FA77A", "#8E5BA8", "#4E76B8"][(r() * 5) | 0]; cel(c, sp([[x - 24, 1060, 1], [x - 26, 1060 - h * 0.7], [x - 10, 1060 - h * 0.86], [x - 9, 1060 - h], [x + 9, 1060 - h], [x + 10, 1060 - h * 0.86], [x + 26, 1060 - h * 0.7], [x + 24, 1060, 1]]), col, { lw: 5, tones: [[poly([[x + 6, 800], [x + 40, 800], [x + 40, 1062], [x + 6, 1062]]), "rgba(40,10,60,0.3)"], [poly([[x - 18, 900], [x - 11, 900], [x - 11, 1050], [x - 18, 1050]]), "rgba(255,255,255,0.45)"]] }); }
  const floor = poly([[-20, 1500], [1100, 1500], [1100, 1940], [-20, 1940]]); fill(c, floor, "#F1E6D2");
  for (let j = 0; j < 5; j++) for (let i = -6; i < 12; i++) if ((i + j) % 2 === 0) { const y0 = 1500 + j * j * 22 + j * 40, y1 = 1500 + (j + 1) * (j + 1) * 22 + (j + 1) * 40, k0 = 1 + j * 0.22, k1 = 1 + (j + 1) * 0.22; fill(c, poly([[540 + (i * 120 - 540) * k0, y0], [540 + ((i + 1) * 120 - 540) * k0, y0], [540 + ((i + 1) * 120 - 540) * k1, y1], [540 + (i * 120 - 540) * k1, y1]]), "#4A3A5C"); }
  cel(c, poly([[-20, 1104], [1100, 1104], [1100, 1500], [-20, 1500]]), "#7E4C46", { lw: 6, tones: [[poly([[-20, 1104], [1100, 1104], [1100, 1136], [-20, 1136]]), "#53303A"]] });
  for (let x = 30; x < 1080; x += 260) { cel(c, poly([[x, 1160], [x + 220, 1160], [x + 220, 1470], [x, 1470]]), "#8E5A4E", { lw: 5 }); stroke(c, poly([[x + 22, 1184], [x + 198, 1184], [x + 198, 1446], [x + 22, 1446], [x + 22, 1184]], false), "#5E3640", 6); }
  c.save(); c.globalCompositeOperation = "screen"; puff(c, 540, 260, 600, "#FFD89A", 0.35); c.restore();
  return (shop = cv);
}
export function barberPole(ctx, x, y, h, t) {
  cel(ctx, oval(x, y - h / 2 - 26, 48, 30), "#C9964E", { lw: 6 }); cel(ctx, oval(x, y + h / 2 + 22, 48, 26), "#C9964E", { lw: 6 });
  const body = poly([[x - 40, y - h / 2], [x + 40, y - h / 2], [x + 40, y + h / 2], [x - 40, y + h / 2]]);
  cel(ctx, body, "#FFF8EC", { lw: 6, deco: c => { for (let k = -3; k < 14; k++) { const yy = y - h / 2 + k * 80 + ((t * 70) % 160); fill(c, poly([[x - 44, yy], [x + 44, yy - 56], [x + 44, yy - 22], [x - 44, yy + 34]]), k % 2 ? "#D9433C" : "#3E6FC0"); } c.fillStyle = "rgba(40,10,60,0.24)"; c.fillRect(x + 14, y - h / 2, 30, h); c.fillStyle = "rgba(255,255,255,0.5)"; c.fillRect(x - 28, y - h / 2, 9, h); } });
}
