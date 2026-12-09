// cast.js - supporting cast, all original designs: the girl with the bike, the sink cat, the grumpy pigeon,
// the friend, the barber, and back-view onlookers.
import { sp, oval, poly, path, cel, fill, stroke, ink, rng, lerp, actor } from "./cel.js";
import { limb, hand, C } from "./hollis.js";

const LN = C.line;

// ---------------- the girl: strawberry-blonde puffs, freckles, sage overalls ----------------
const G = { hair: "#F29A55", hairSh: "#B4523F", hairHi: "#FFD08A", iris: "#2F8C78", irisDk: "#123F3C", tee: "#F6E7CF", teeSh: "#C9AEA8", band: "#E5605A", ov: "#7FA77A", ovSh: "#4F7461", shoe: "#C8403F", tie: "#2FA3A0" };

export function girlHead(ctx, o = {}) {
  o = { eyes: "open", mouth: "smile", look: [0, 0], open: 0.5, lw: 6, ...o };
  const lw = o.lw;
  const puffAt = (s) => {
    cel(ctx, sp([[s * 112, -50], [s * 160, -74], [s * 196, -48], [s * 224, -50, 1], [s * 206, -22], [s * 226, 18], [s * 204, 30, 1], [s * 208, 62], [s * 168, 52], [s * 150, 78, 1], [s * 128, 40], [s * 108, 10]]), G.hair, {
      lw, tones: [[sp([[s * 150, 10], [s * 240, -10], [s * 230, 90], [s * 120, 90], [s * 128, 30]]), G.hairSh], [sp([[s * 140, -58], [s * 176, -56], [s * 194, -34], [s * 164, -40]]), G.hairHi]],
    });
    cel(ctx, oval(s * 112, -22, 17, 30, s * 0.35), G.tie, { lw });
  };
  puffAt(-1); puffAt(1);
  cel(ctx, sp([[-34, 90], [-34, 168], [34, 168], [34, 90]]), C.skin, { lw, tones: [[sp([[-50, 80], [50, 80], [34, 148], [-34, 128]]), C.skinSh]] });
  for (const s of [-1, 1]) cel(ctx, oval(s * 121, 28, 19, 27), C.skin, { lw });
  const face = sp([[-120, -50], [-121, 14], [-108, 66], [-76, 104], [-30, 132], [0, 138], [30, 132], [76, 104], [108, 66], [121, 14], [120, -50], [70, -134], [0, -154], [-70, -134]]);
  cel(ctx, face, C.skin, {
    lw: lw * 1.15, tones: [
      [sp([[132, -40], [134, 50], [86, 108], [24, 142], [66, 106], [98, 62], [106, 10], [100, -40]]), C.skinSh],
      [sp([[-140, -170], [140, -170], [130, -4], [102, -40, 1], [66, -22], [44, -56, 1], [10, -18], [-14, -58, 1], [-56, -24], [-84, -52, 1], [-114, -8], [-140, -20]]), C.skinSh]],
  });
  const turn = o.turn ?? 0;
  ctx.save(); ctx.translate(turn * 26, 0);
  for (const s of [-1, 1]) {
    const cx = s * 54, cy = 26;
    if (o.eyes === "happy") { ink(ctx, sp([[cx - 28, cy + 8], [cx - 8, cy - 12], [cx + 8, cy - 12], [cx + 28, cy + 8]], false), 12); continue; }
    const wh = sp([[cx - 29, cy - 14], [cx - 10, cy - 30], [cx + 14, cy - 29], [cx + 31, cy - 12], [cx + 27, cy + 22], [cx + 6, cy + 36], [cx - 16, cy + 33], [cx - 28, cy + 14]]);
    fill(ctx, wh, C.white); ctx.save(); ctx.clip(path(wh));
    const ix = cx + o.look[0], iy = cy + 5 + o.look[1];
    fill(ctx, oval(ix, iy, 21, 30), G.irisDk); fill(ctx, oval(ix, iy + 14, 18, 18), G.iris); fill(ctx, oval(ix, iy + 22, 11, 7), "#8FE3C0");
    fill(ctx, oval(ix, iy, 9, 13), "#0D1F22");
    fill(ctx, oval(ix - 9, iy - 13, 9, 11, -0.5), "#FFFFFF"); fill(ctx, oval(ix + 9, iy + 11, 4.5, 4.5), "#FFFFFF");
    ctx.restore(); stroke(ctx, oval(ix, iy, 0.1, 0.1), LN, 0);
    fill(ctx, sp([[cx - 32, cy - 10, 1], [cx - 12, cy - 34], [cx + 16, cy - 33], [cx + 36, cy - 14], [cx + 38 * (s > 0 ? 1 : 0.9), cy - 2, 1], [cx + 27, cy - 15], [cx + 12, cy - 25], [cx - 10, cy - 25], [cx - 28, cy - 9]]), LN);
    ink(ctx, sp([[cx - 10, cy + 40], [cx + 8, cy + 39], [cx + 22, cy + 32]], false), 5);
    ink(ctx, sp([[cx - 22, cy - 50], [cx + 2, cy - 58], [cx + 26, cy - 50]], false), 7, { col: G.hairSh });
  }
  ink(ctx, sp([[2, 56], [9, 64], [0, 68]], false), 6);
  for (const s of [-1, 1]) {
    ctx.globalAlpha = 0.45; fill(ctx, oval(s * 78, 70, 24, 11), "#F0667A"); ctx.globalAlpha = 1;
    for (const [dx, dy] of [[-12, -4], [2, 3], [13, -5]]) fill(ctx, oval(s * 76 + dx, 66 + dy, 3.2, 3.2), "#B4664E");
  }
  if (o.mouth === "talk" || o.mouth === "o") {
    const h = o.mouth === "o" ? 22 : 8 + o.open * 26, m = sp([[-18, 90], [0, 87], [18, 90], [10, 90 + h], [-10, 90 + h]]);
    fill(ctx, m, C.mouth); ctx.save(); ctx.clip(path(m)); fill(ctx, oval(0, 92 + h, 14, h * 0.45), C.tongue); ctx.restore(); stroke(ctx, m, LN, lw);
  } else if (o.mouth === "grin") {
    const m = sp([[-30, 86, 1], [0, 90], [30, 86, 1], [18, 112], [0, 120], [-18, 112]]);
    fill(ctx, m, C.mouth); ctx.save(); ctx.clip(path(m)); fill(ctx, poly([[-40, 78], [40, 78], [40, 96], [-40, 96]]), "#FFF8EE"); fill(ctx, poly([[-6, 78], [4, 78], [4, 96], [-6, 96]]), C.mouth); fill(ctx, oval(0, 118, 18, 11), C.tongue); ctx.restore(); stroke(ctx, m, LN, lw);
  } else ink(ctx, sp([[-20, 90], [0, 100], [20, 90]], false), 8);
  ctx.restore();
  const bangs = sp([[-124, 20, 1], [-136, -60], [-116, -134], [-56, -186], [8, -198], [74, -182], [122, -130], [138, -56], [124, 22, 1], [114, -38], [100, -56, 1], [66, -24, 1], [58, -66], [44, -70, 1], [10, -22, 1], [0, -64], [-14, -74, 1], [-58, -28, 1], [-62, -68], [-84, -66, 1], [-112, -14, 1], [-112, -46]]);
  cel(ctx, bangs, G.hair, {
    lw: lw * 1.2, tones: [[sp([[56, -200], [150, -130], [150, 40], [118, 30], [118, -70], [96, -140]]), G.hairSh], [sp([[8, -26], [-4, -72], [-22, -96], [8, -78]]), G.hairSh], [sp([[-58, -30], [-66, -76], [-92, -90], [-60, -86]]), G.hairSh],
      [sp([[-100, -118, 1], [-74, -138], [-62, -160, 1], [-40, -142], [-12, -172, 1], [8, -148], [40, -170, 1], [60, -146], [90, -140, 1], [58, -132, 1], [38, -144], [10, -120, 1], [-14, -142], [-40, -116, 1], [-62, -136], [-84, -108, 1]]), G.hairHi]],
  });
  ink(ctx, sp([[-4, -194], [-14, -232], [10, -250], [34, -240]], false), 16, { a: 0.02, b: 0.8, col: LN });
  ink(ctx, sp([[-4, -194], [-14, -232], [10, -250], [34, -240]], false), 8, { a: 0.02, b: 0.8, col: G.hair });
}

// pose: armL/armR [a,b], legL/legR [a,b], tilt, face:{}
export function girl(ctx, x, y, s, P = {}) {
  actor(ctx, P.name ?? "girl", x - 110 * s, y - 610 * s, x + 110 * s, y);
  const p = { armL: [0.3, -0.1], armR: [0.3, -0.1], legL: [0.08, 0], legR: [0.08, 0], handL: "relax", handR: "relax", tilt: 0, lean: 0, face: {}, ...P };
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const hip = [0, -232];
  const rot = (a, b) => [hip[0] + a * Math.cos(p.lean) - b * Math.sin(p.lean), hip[1] + a * Math.sin(p.lean) + b * Math.cos(p.lean)];
  const R = pts => sp(pts.map(([a, b, c]) => [...rot(a, b), c]), true);
  const chain = (o0, a, l1, l2, side) => { const m = [o0[0] + Math.sin(a[0]) * side * l1, o0[1] + Math.cos(a[0]) * l1]; return [o0, m, [m[0] + Math.sin(a[0] + a[1]) * side * l2, m[1] + Math.cos(a[0] + a[1]) * l2]]; };
  for (const [side, a] of [[-1, p.legL], [1, p.legR]]) {
    const J = chain(rot(side * 32, 0), a, 110, 100, side);
    limb(ctx, J, [36, 27, 20], G.ov, G.ovSh, { lw: 4.2 });
    const e = J[2];
    ctx.save(); ctx.translate(e[0], e[1]); ctx.scale(side, 1);
    cel(ctx, sp([[-22, -6], [14, -8], [42, 10], [40, 28], [-22, 30]]), G.shoe, { lw: 4.2, tones: [[poly([[-40, 18], [60, 18], [60, 40], [-40, 40]]), "#FFF2E0"]] });
    ctx.restore();
  }
  cel(ctx, R([[-34, -176], [-72, -156], [-76, -80], [-66, 0], [66, 0], [76, -80], [72, -156], [34, -176]]), G.tee, { lw: 4.4, tones: [[R([[30, -190], [90, -150], [90, 20], [44, 20], [52, -90]]), G.teeSh]], deco: c => { for (const yy of [-150, -118, -86]) { const a = rot(-90, yy), b = rot(90, yy); stroke(c, poly([a, b], false), G.band, 13); } } });
  cel(ctx, R([[-46, -106], [46, -106], [52, -60], [72, -40], [70, 22], [10, 30], [0, 4], [-10, 30], [-70, 22], [-72, -40], [-52, -60]]), G.ov, { lw: 4.4, tones: [[R([[20, -120], [100, -60], [90, 40], [30, 40], [48, -30]]), G.ovSh]] });
  for (const s2 of [-1, 1]) { stroke(ctx, sp([rot(s2 * 40, -104), rot(s2 * 46, -140), rot(s2 * 36, -176)], false), LN, 22); stroke(ctx, sp([rot(s2 * 40, -104), rot(s2 * 46, -140), rot(s2 * 36, -176)], false), G.ov, 14); const b = rot(s2 * 38, -98); cel(ctx, oval(b[0], b[1], 8, 8), "#F2C14E", { lw: 3 }); }
  cel(ctx, R([[-24, -74], [24, -74], [22, -36], [-22, -36]]), G.ovSh, { lw: 3.4 });
  for (const [side, a, h] of [[-1, p.armL, p.handL], [1, p.armR, p.handR]]) {
    const J = chain(rot(side * 66, -150), a, 90, 82, side);
    limb(ctx, J, [22, 17, 14], C.skin, C.skinSh, { lw: 4.2 });
    { // set-in puff sleeve, turned to follow the upper arm
      const [p0, p1] = J; ctx.save(); ctx.translate(p0[0], p0[1]); ctx.rotate(Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) - Math.PI / 2);
      const o2 = side > 0 ? 1 : -1;
      cel(ctx, sp([[-o2 * 18, -14], [o2 * 8, -24], [o2 * 29, -4], [o2 * 27, 22], [o2 * 21, 40, 1], [-o2 * 19, 40, 1], [-o2 * 20, 12]]), G.tee, { lw: 4.2, tones: [[sp([[o2 * 8, -30], [o2 * 36, -2], [o2 * 32, 46], [o2 * 8, 46]]), G.teeSh]], deco: c => { for (const yy of [-4, 16]) stroke(c, poly([[-40, yy], [40, yy]], false), G.band, 9); } });
      stroke(ctx, poly([[-o2 * 19, 34], [o2 * 21, 34]], false), G.band, 5);
      ctx.restore();
    }
    const [, m, e] = J, ang = Math.atan2(e[1] - m[1], e[0] - m[0]) - Math.PI / 2;
    hand(ctx, e[0], e[1], ang, h, 0.66, side > 0 ? -1 : 1);
  }
  const neck = rot(0, -168);
  ctx.save(); ctx.translate(neck[0], neck[1]); ctx.rotate(p.tilt); ctx.translate(0, -80); ctx.scale(0.55, 0.55); girlHead(ctx, { ...p.face, lw: 7 }); ctx.restore();
  ctx.restore();
}

export function bike(ctx, x, y, s, spin = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (const wx of [-150, 150]) {
    stroke(ctx, oval(wx, -90, 90, 90), LN, 24); stroke(ctx, oval(wx, -90, 90, 90), "#4B4452", 13); stroke(ctx, oval(wx, -90, 74, 74), "#D8D6DE", 6);
    for (let a = 0; a < 6; a++) stroke(ctx, poly([[wx, -90], [wx + 74 * Math.cos(a * Math.PI / 3 + 0.3 + spin), -90 + 74 * Math.sin(a * Math.PI / 3 + 0.3 + spin)]], false), "#B9B6C2", 3);
    cel(ctx, oval(wx, -90, 13, 13), "#D8D6DE", { lw: 4 });
  }
  for (const d of [poly([[-150, -90], [-30, -86], [70, -210], [-72, -200], [-150, -90]], false), poly([[-30, -86], [-82, -228]], false), poly([[150, -90], [70, -210], [58, -258], [96, -270]], false)]) { stroke(ctx, d, LN, 22); stroke(ctx, d, "#2FA3A0", 12); }
  cel(ctx, sp([[-118, -236], [-60, -240], [-50, -224], [-108, -214]]), "#6B3B3B", { lw: 5 });
  cel(ctx, sp([[84, -266, 1], [178, -266, 1], [166, -200], [100, -200]]), "#C99A5B", { lw: 5, deco: c => { for (let i = 90; i < 180; i += 18) stroke(c, poly([[i, -270], [i - 6, -196]], false), "#8C6334", 5); stroke(c, poly([[80, -232], [182, -232]], false), "#8C6334", 5); } });
  ctx.restore();
}

// ---------------- the sink cat: cream and ginger, one chocolate ear with a notch ----------------
const K = { cream: "#FBE8C8", creamSh: "#D9AD93", ginger: "#EC9440", gingerSh: "#B4592F", choc: "#6E3B2C", pink: "#F29AA0" };
export function cat(ctx, x, y, s, o = {}) {
  actor(ctx, "cat", x - 150 * s, y - 160 * s, x + 150 * s, y + 24 * s);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const br = 1 + Math.sin((o.t ?? 0) * 2.4) * 0.025;
  ctx.save(); ctx.scale(1, br);
  cel(ctx, sp([[-150, -20], [-152, -86], [-98, -138], [-10, -158], [84, -146], [144, -96], [156, -32], [112, 4], [0, 14], [-110, 6]]), K.cream, {
    lw: 7, tones: [
      [sp([[-20, -170], [80, -166], [150, -100], [160, -36], [120, -20], [96, -84], [40, -112], [-6, -118]]), K.ginger],
      [sp([[-180, -50], [-110, -30], [0, -18], [120, -28], [190, -60], [190, 40], [-180, 40]]), K.creamSh],
      [sp([[96, -90], [160, -40], [150, 0], [120, -10], [124, -50]]), K.gingerSh]],
  });
  for (const d of [[[30, -156], [42, -130], [38, -108]], [[68, -150], [84, -124], [82, -100]], [[106, -130], [120, -106], [118, -84]]]) ink(ctx, sp(d, false), 15, { col: K.gingerSh, a: 0.1, b: 0.8 });
  ctx.restore();
  // head resting on paws
  cel(ctx, sp([[-150, -104], [-134, -164, 1], [-98, -132], [-66, -134], [-26, -166, 1], [-14, -106], [-6, -64], [-24, -26], [-82, -10], [-140, -26], [-160, -64]]), K.cream, {
    lw: 7, tones: [[sp([[-160, -180], [-108, -140], [-114, -92], [-170, -70]]), K.choc], [sp([[-60, -140], [0, -180], [10, -80], [-40, -92], [-54, -112]]), K.ginger], [sp([[-170, -40], [-100, -34], [-40, -38], [0, -66], [0, 0], [-170, 0]]), K.creamSh]],
  });
  fill(ctx, poly([[-138, -140], [-130, -150], [-124, -134], [-133, -136]]), "#F3E9D2"); // notch
  fill(ctx, sp([[-34, -150, 1], [-48, -128], [-24, -118]]), K.pink); fill(ctx, sp([[-132, -146, 1], [-136, -122], [-114, -128]]), K.pink);
  if (o.awake) {
    for (const ex of [-112, -50]) { cel(ctx, oval(ex, -84, 17, o.awake === "half" ? 9 : 17), "#F6D34B", { lw: 5 }); fill(ctx, oval(ex, -84, 4.5, o.awake === "half" ? 8 : 14), "#1D0E10"); fill(ctx, oval(ex - 6, -90, 4, 4), "#FFFFFF"); }
  } else for (const ex of [-112, -50]) ink(ctx, sp([[ex - 20, -86], [ex - 6, -74], [ex + 8, -74], [ex + 20, -86]], false), 9);
  fill(ctx, sp([[-89, -66, 1], [-72, -66, 1], [-81, -55]]), K.pink);
  ink(ctx, sp([[-81, -56], [-90, -45], [-102, -50]], false), 6); ink(ctx, sp([[-81, -56], [-72, -45], [-60, -50]], false), 6);
  for (const sd of [-1, 1]) for (const dy of [-6, 8]) ink(ctx, sp([[-81 + sd * 48, -54 + dy], [-81 + sd * 100, -60 + dy * 2.2]], false), 4, { a: 0.05, b: 0.8, col: K.choc });
  for (const px of [-112, -52]) { cel(ctx, oval(px, -12, 30, 19), K.cream, { lw: 6 }); ink(ctx, sp([[px - 8, -2], [px - 8, 6]], false), 4); ink(ctx, sp([[px + 8, -2], [px + 8, 6]], false), 4); }
  // tail wraps across the front
  ink(ctx, sp([[150, -34], [140, 12], [68, 24], [-8, 14]], false), 52, { a: 0.02, b: 0.5, min: 0.55 });
  ink(ctx, sp([[150, -34], [140, 12], [68, 24], [-8, 14]], false), 38, { a: 0.02, b: 0.5, min: 0.5, col: K.ginger });
  ink(ctx, sp([[40, 20], [8, 17], [-14, 14]], false), 26, { a: 0.05, b: 0.4, col: K.cream });
  ctx.restore();
}

// ---------------- the pigeon: heavy-lidded and unimpressed ----------------
export function pigeon(ctx, x, y, s, o = {}) {
  actor(ctx, "pigeon", x - 100 * s, y - 160 * s, x + 100 * s, y);
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.flip ? -1 : 1), s);
  const fly = o.fly ?? null; // 0..1 wing phase
  // a: -1 (down stroke) .. 1 (up stroke); the wing pivots at the shoulder
  const wing = (far, col) => {
    const a = Math.sin((fly ?? 0) * Math.PI * 2);
    ctx.save(); ctx.translate(far ? 26 : -4, far ? -84 : -70); ctx.scale(far ? 0.8 : 1, (far ? 0.8 : 1) * (a >= -0.15 ? 0.45 + 0.55 * Math.max(0, a) : -0.35 - 0.45 * -a)); ctx.rotate(0.12);
    cel(ctx, sp([[-24, 0], [-22, -62], [4, -124], [46, -158, 1], [48, -122], [80, -126, 1], [66, -88], [92, -76, 1], [62, -50], [76, -32, 1], [40, -4]]), col, { lw: 6, tones: [[sp([[10, 10], [30, -70], [60, -110], [110, -90], [90, 10]]), "#4E577C"]] });
    ink(ctx, sp([[2, -22], [14, -74], [40, -126]], false), 6, { col: "#3E4464" });
    ctx.restore();
  };
  if (fly !== null) wing(true, "#5F6890");
  if (fly === null) for (const lx of [-14, 14]) { stroke(ctx, poly([[lx, -22], [lx, 0], [lx - 16, 6]], false), "#C9586A", 8); stroke(ctx, poly([[lx, 0], [lx + 10, 7]], false), "#C9586A", 8); }
  cel(ctx, sp([[-58, -92], [-6, -106], [42, -88], [86, -56], [124, -42, 1], [84, -30], [46, -16], [-10, -10], [-50, -30], [-66, -62]]), "#8E9BC0", { lw: 7, tones: [[sp([[-80, -46], [0, -36], [60, -44], [140, -56], [130, 0], [-80, 0]]), "#5F6890"], [sp([[-52, -88], [-14, -100], [-30, -82], [-52, -68]]), "#B9C4E0"]] });
  cel(ctx, oval(-44, -118, 36, 34), "#7C88B0", { lw: 7, tones: [[sp([[-90, -104], [-40, -96], [0, -108], [0, -70], [-90, -70]]), "#3F9C8C"], [sp([[-90, -92], [-40, -84], [0, -96], [0, -60], [-90, -60]]), "#8A5BA8"]] });
  cel(ctx, sp([[-74, -126], [-108, -112, 1], [-74, -108]]), "#E9B45A", { lw: 5 }); fill(ctx, oval(-76, -125, 9, 6), "#F6EEE4");
  cel(ctx, oval(-54, -122, 11, 11), "#F59A3C", { lw: 4 }); fill(ctx, oval(-56, -120, 5, 5), "#1D0E10");
  fill(ctx, poly([[-70, -138], [-36, -136], [-36, -122], [-70, -126]]), "#7C88B0"); ink(ctx, poly([[-72, -128], [-36, -122]], false), 7, { a: 0.1, b: 0.1 });
  ink(ctx, sp([[-30, -148], [-22, -166], [-6, -168]], false), 8, { a: 0.02, b: 0.8, col: "#5F6890" });
  if (fly !== null) wing(false, "#76819F"); else { cel(ctx, sp([[-18, -78], [30, -82], [70, -52], [102, -38, 1], [56, -34], [4, -34], [-24, -52]]), "#76819F", { lw: 6 }); ink(ctx, sp([[10, -52], [44, -46], [76, -40]], false), 6, { col: "#3E4464" }); ink(ctx, sp([[2, -64], [34, -60], [60, -50]], false), 6, { col: "#3E4464" }); }
  ctx.restore();
}

// ---------------- the barber: slick hair, enormous moustache, white smock ----------------
export function barber(ctx, x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  cel(ctx, sp([[-78, -120], [-210, -70], [-264, 40], [-286, 420, 1], [286, 420, 1], [264, 40], [210, -70], [78, -120]]), "#F3F1EE", { lw: 8, tones: [[sp([[70, -140], [320, 0], [320, 440], [150, 440], [170, 80]]), "#C3C1D4"]] });
  ink(ctx, sp([[-20, -100], [-4, 80], [-10, 420]], false), 9, { a: 0.05, b: 0.05 });
  for (const by of [10, 110, 210]) cel(ctx, oval(34, by, 13, 13), "#4E76B8", { lw: 5 });
  cel(ctx, poly([[-190, 60], [-90, 60], [-90, 140], [-190, 140]]), "#E6E3E4", { lw: 6 });
  stroke(ctx, poly([[-168, 62], [-168, 6]], false), "#33222A", 20); for (let k = 0; k < 5; k++) stroke(ctx, poly([[-158, 12 + k * 10], [-142, 12 + k * 10]], false), "#33222A", 5);
  cel(ctx, poly([[-46, -150], [46, -150], [56, -100], [-56, -100]]), "#E0A07E", { lw: 7 });
  const face = sp([[-104, -300], [-112, -240], [-96, -172], [-50, -128], [0, -120], [50, -128], [96, -172], [112, -240], [104, -300], [60, -360], [-60, -360]]);
  for (const sd of [-1, 1]) cel(ctx, oval(sd * 112, -236, 18, 28), "#F2BD98", { lw: 7 });
  cel(ctx, face, "#F2BD98", { lw: 8, tones: [[sp([[130, -330], [130, -200], [60, -124], [10, -112], [70, -160], [90, -240], [84, -330]]), "#CC8470"]] });
  cel(ctx, sp([[-112, -268], [-120, -340], [-70, -392], [10, -400], [88, -380], [118, -320], [112, -262], [92, -314], [30, -338], [-4, -320, 1], [-10, -352], [-76, -322]]), "#2E2733", { lw: 8, tones: [[sp([[-90, -350], [-40, -384], [-20, -374], [-70, -340]]), "#6B6488"], [sp([[16, -380], [70, -368], [90, -340], [44, -362]]), "#6B6488"]] });
  for (const sd of [-1, 1]) { if (o.eyes === "open") { cel(ctx, oval(sd * 42, -256, 16, 18), "#FFFDF6", { lw: 6 }); fill(ctx, oval(sd * 38, -254, 8, 10), "#231016"); } else ink(ctx, sp([[sd * 20, -250], [sd * 42, -266], [sd * 64, -250]], false), 12); ink(ctx, sp([[sd * 16, -288], [sd * 44, -304], [sd * 74, -290]], false), 16, { col: "#2E2733" }); }
  cel(ctx, oval(4, -222, 22, 26), "#EDAB8A", { lw: 7 });
  cel(ctx, sp([[0, -198], [-40, -214], [-86, -192], [-120, -204], [-146, -238, 1], [-142, -188], [-108, -158], [-56, -160], [0, -178], [56, -160], [108, -158], [142, -188], [146, -238, 1], [120, -204], [86, -192], [40, -214]]), "#3B2C35", { lw: 7, tones: [[sp([[-100, -196], [-50, -206], [-20, -194], [-66, -184]]), "#6B556A"]] });
  cel(ctx, oval(0, -148, 20, 7 + (o.open ?? 0.5) * 16), "#6E1F2C", { lw: 6 });
  ctx.restore();
}

// ---------------- onlookers seen from behind (for crowds) ----------------
export function onlooker(ctx, x, y, s, seed, o = {}) {
  const r = rng(seed), pick = a => a[(r() * a.length) | 0];
  const coat = o.coat ?? pick(["#C8553D", "#3E7CB1", "#6D9F71", "#8E5BA8", "#E9A52A", "#D97F9C", "#EDE3D0"]);
  const hair = pick(["#2B2230", "#6E3B2C", "#B85C38", "#D8D2D0", "#3A2A55", "#C9974A"]), skin = pick(["#F5C6A2", "#D99C77", "#A86A4C", "#FBD9BC"]);
  const style = o.style ?? ((r() * 5) | 0), w = 0.92 + r() * 0.2;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * w, s);
  const dark = "rgba(35,10,45,0.3)";
  if (o.point) limb(ctx, [[o.point * 96, -92], [o.point * 170, -170], [o.point * 190, -306]], [34, 27, 20], coat, "#6A3A66", { lw: 5 });
  cel(ctx, sp([[-34, -156], [-96, -128], [-128, -76], [-138, 40], [-132, 300, 1], [132, 300, 1], [138, 40], [128, -76], [96, -128], [34, -156]]), coat, { lw: 6, tones: [[sp([[40, -170], [160, -90], [160, 320], [60, 320], [80, -40]]), dark]] });
  ink(ctx, sp([[-96, -40], [-104, 90], [-98, 260]], false), 7); ink(ctx, sp([[96, -40], [104, 90], [98, 260]], false), 7);
  cel(ctx, poly([[-22, -196], [22, -196], [26, -146], [-26, -146]]), skin, { lw: 5, tones: [[poly([[-30, -196], [30, -196], [30, -178], [-30, -178]]), dark]] });
  cel(ctx, sp([[-44, -158], [0, -134], [44, -158], [34, -168], [0, -152], [-34, -168]]), "#F4EEE6", { lw: 4 });
  for (const sd of [-1, 1]) cel(ctx, oval(sd * 60, -234, 11, 18), skin, { lw: 5 });
  const dome = sp([[-58, -240], [-52, -290], [0, -312], [52, -290], [58, -240], [44, -196], [18, -184], [0, -192], [-18, -184], [-44, -196]]);
  cel(ctx, dome, hair, { lw: 6, tones: [[oval(34, -216, 52, 64), "rgba(30,5,35,0.34)"], [sp([[-44, -268], [-24, -298], [10, -302], [-16, -286], [-30, -256]]), "rgba(255,240,215,0.4)"]] });
  ink(ctx, sp([[2, -306], [-8, -262], [-6, -226]], false), 5, { col: "rgba(25,5,30,0.55)" });
  if (style === 1) cel(ctx, oval(0, -318, 30, 26), hair, { lw: 6 });
  if (style === 2) for (const sd of [-1, 1]) cel(ctx, sp([[sd * 44, -252], [sd * 100, -236], [sd * 96, -152, 1], [sd * 74, -176], [sd * 58, -158, 1], [sd * 48, -200]]), hair, { lw: 6 });
  if (style === 3) { cel(ctx, sp([[-64, -254], [-52, -312], [0, -330], [52, -312], [64, -254], [0, -272]]), pick(["#E5605A", "#2FA3A0", "#F2C14E"]), { lw: 6 }); }
  if (style === 4) cel(ctx, sp([[-30, -216], [-16, -150], [-34, -96, 1], [4, -126], [10, -70, 1], [26, -150], [30, -216], [0, -240]]), hair, { lw: 6 });
  ctx.restore();
}

// the bath duck (floats in frame 0 as a plant for the twist)
export function duck(ctx, x, y, s = 1) {
  actor(ctx, "duck", x - 40 * s, y - 26 * s, x + 68 * s, y + 50 * s);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  cel(ctx, sp([[-12, 18], [34, 12], [70, -16, 1], [64, 34], [32, 52], [-8, 46]]), "#FFD23F", { lw: 4, tones: [[sp([[-20, 34], [30, 30], [80, 10], [80, 70], [-20, 70]]), "#E9A126"]] });
  cel(ctx, oval(0, 0, 27, 25), "#FFD23F", { lw: 4, tones: [[oval(12, 14, 24, 20), "#E9A126"]] });
  cel(ctx, sp([[-22, -2], [-46, 6, 1], [-22, 14]]), "#F2762E", { lw: 3.6 });
  fill(ctx, oval(-6, -5, 4.5, 4.5), "#231016"); fill(ctx, oval(-7.5, -7, 1.6, 1.6), "#FFFFFF");
  ctx.restore();
}
