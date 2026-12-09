// hollis.js - the owner (original design): auburn swoop with one spring cowlick that acts out his mood,
// round wire glasses, mustard cardigan over striped pajamas, slippers.
// Head space: eye line y=0, chin y=+176, hair crown y=-250. Body space: feet y=0, crown about -1030.
import { sp, oval, poly, path, cel, fill, stroke, ink, lerp, clamp, lin, actor } from "./cel.js";

export const C = {
  line: "#2B141C",
  skin: "#FBD0AC", skinSh: "#DF9279", skinHi: "#FFE6CF",
  hair: "#9A432C", hairSh: "#5A1F2D", hairHi: "#E98B4C",
  card: "#E9A52A", cardSh: "#AD641C", cardHi: "#FFCB5C",
  pj: "#CBE2F3", pjSh: "#8FA9CE", stripe: "#6B8FC4", stripeSh: "#4F6A9E",
  iris: "#B8672A", irisDk: "#4C2012", frame: "#4A2630",
  slipper: "#C84B4B", slipperSh: "#8E2D3A", mouth: "#6E1F2C", tongue: "#E4707A", white: "#FFFDF6",
};

// pretend 3/4 turn: the middle of the face slides, the silhouette edge stays
const turner = (t) => (pts) => pts.map(([x, y, c]) => {
  const far = t !== 0 && Math.sign(x) === Math.sign(t) ? 1 - 0.13 * Math.abs(t) : 1;
  return [x * far + t * 36 * Math.max(0, 1 - (x / 165) ** 2), y, c];
});

const BROWS = { neutral: [0, -9, -3], up: [-18, -28, -18], angry: [17, -3, -18], sad: [-20, -10, 8], flat: [-1, -2, -1], determined: [12, -8, -14] };

function eye(ctx, s, o, W) {
  const squeeze = o.turn && Math.sign(o.turn) === s ? 1 - 0.24 * Math.abs(o.turn) : 1;
  const cx = s * 60, cy = 6, lw = o.lw;
  const P = pts => sp(W(pts.map(([x, y, c]) => [cx + s * x * squeeze, cy + y, c])), true);
  const L = pts => sp(W(pts.map(([x, y, c]) => [cx + s * x * squeeze, cy + y, c])), false);
  const kind = (o.wink === s) ? "happy" : o.eyes;
  if (kind === "happy") { ink(ctx, L([[-30, 12], [-8, -8], [14, -8], [36, 14]]), 12, { col: C.line }); return; }
  if (kind === "closed") { ink(ctx, L([[-30, 6], [-4, 18], [20, 17], [40, 6]]), 11, { col: C.line }); ink(ctx, L([[28, 14], [42, 24]]), 5, { col: C.line }); return; }
  if (kind === "squeeze") { ink(ctx, L([[32, -16], [-22, 2, 1], [34, 18]]), 13, { col: C.line, a: 0.15, b: 0.15 }); return; }
  const lid = kind === "half" ? 0.5 : kind === "narrow" ? 0.32 : kind === "soft" ? 0.2 : 0;
  const wide = kind === "shock" ? 1.12 : 1;
  const top = y => Math.max(y * wide, -26 + lid * 44);
  const sclera = P([[-30, top(-6)], [-13, top(-19)], [13, top(-22)], [34, top(-10)], [33, 10 * wide], [18, 26 * wide], [-8, 28 * wide], [-26, 13 * wide]]);
  fill(ctx, sclera, C.white);
  ctx.save(); ctx.clip(path(sclera));
  fill(ctx, P([[-34, top(-30) - 8], [40, top(-34) - 8], [40, top(-22) + 10], [10, top(-24) + 12], [-34, top(-8) + 8]]), "#C9CBE4"); // lid shadow on the white
  const icx = cx + s * 1 + (o.look?.[0] ?? 0), icy = cy + 6 + (o.look?.[1] ?? 0) + lid * 6;
  const rx = kind === "shock" ? 9 : 18, ry = kind === "shock" ? 11 : 24.5;
  const mx = W([[icx, icy]])[0][0];
  fill(ctx, oval(mx, icy, rx, ry), C.irisDk);
  if (kind !== "shock") {
    ctx.save(); ctx.clip(path(oval(mx, icy, rx - 2.5, ry - 2.5)));
    fill(ctx, oval(mx, icy + 17, rx * 1.15, ry * 0.8), C.iris);
    fill(ctx, oval(mx, icy + 24, rx * 0.7, ry * 0.3), "#F3B35A");
    ctx.restore();
    if (o.detail) { for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, in0 = i % 2 ? 10 : 12; ink(ctx, poly([[mx + Math.cos(a) * in0, icy + Math.sin(a) * in0 * 1.35], [mx + Math.cos(a) * 17, icy + Math.sin(a) * 23]], false), i % 2 ? 1.1 : 1.8, { a: 0.1, b: 0.7, col: Math.sin(a) > 0 ? "#FFD27A" : "#8C4A22" }); } stroke(ctx, oval(mx, icy + 3, 12.5, 17), "rgba(255,206,120,0.7)", 1.2); }
    fill(ctx, oval(mx, icy - 1, 8.5, 12.5), "#1E0A0C");
  }
  stroke(ctx, oval(mx, icy, rx, ry), C.line, lw * 0.8);
  // catchlights (the 90s signature: one big, one small, and a sliver at the bottom)
  fill(ctx, oval(mx - 8, icy - 11, kind === "sparkle" ? 10 : 7, kind === "sparkle" ? 12 : 8.5, -0.5), "#FFFFFF");
  fill(ctx, oval(mx + 8, icy + 10, kind === "sparkle" ? 6 : 3.4, kind === "sparkle" ? 6 : 3.4), "#FFFFFF");
  if (kind === "sparkle") { fill(ctx, oval(mx - 5, icy + 18, 3, 3), "#FFFFFF"); fill(ctx, oval(mx + 9, icy - 12, 2.6, 2.6), "#FFFFFF"); }
  ctx.restore();
  // heavy upper lash, thin lower line, lid crease
  fill(ctx, P([[-34, top(-6) + 2], [-16, top(-22) - 3], [14, top(-27) - 3], [38, top(-14) - 3], [47, top(-6) + 2, 1], [36, top(-8) + 1], [30, top(-13) + 5], [12, top(-20) + 5], [-13, top(-17) + 4], [-30, top(-4) + 3, 1]]), C.line);
  ink(ctx, L([[2, 32 * wide], [20, 28 * wide], [34, 17 * wide]]), lw * 1.5, { col: C.line });
  ink(ctx, L([[-18, top(-34) - 2], [8, top(-40) - 3], [34, top(-28) - 2]]), lw * 0.9, { col: C.skinSh });
}

function mouth(ctx, o, W) {
  const lw = o.lw, k = o.open ?? 0.5;
  const P = pts => sp(W(pts), true), L = pts => sp(W(pts), false);
  const inside = (shape, teethTop, teethBot, tongue) => {
    fill(ctx, shape, C.mouth);
    ctx.save(); ctx.clip(path(shape));
    if (tongue) fill(ctx, tongue, C.tongue);
    if (teethTop) fill(ctx, teethTop, "#FFF8EE");
    if (teethBot) fill(ctx, teethBot, "#F2E6DC");
    ctx.restore(); stroke(ctx, shape, C.line, lw * 1.25);
  };
  switch (o.mouth) {
    case "smile": ink(ctx, L([[-30, 105], [-12, 116], [12, 116], [30, 105]]), lw * 2.2); break;
    case "flat": ink(ctx, L([[-25, 112], [0, 111], [26, 112]]), lw * 2.1, { a: 0.15, b: 0.15 }); break;
    case "frown": ink(ctx, L([[-24, 119], [0, 108], [24, 119]]), lw * 2.2); break;
    case "wobble": ink(ctx, L([[-34, 115], [-22, 107], [-10, 116], [3, 107], [15, 116], [28, 108], [36, 114]]), lw * 1.8, { a: 0.1, b: 0.1 }); break;
    case "smirk": ink(ctx, L([[-22, 114], [4, 115], [30, 101]]), lw * 2.2); break;
    case "o": inside(oval(W([[0, 114]])[0][0], 114, 11 + k * 5, 12 + k * 8), null, null, oval(W([[0, 128]])[0][0], 128, 12, 8)); break;
    case "talk": {
      const h = 8 + k * 34, w = 20 + k * 11;
      inside(P([[-w, 103], [0, 100], [w, 103], [w * 0.6, 103 + h * 0.8], [0, 103 + h], [-w * 0.6, 103 + h * 0.8]]),
        P([[-w, 96], [w, 96], [w, 108], [0, 106 + k * 3], [-w, 108]]), null, oval(W([[0, 104 + h]])[0][0], 104 + h, w * 0.7, h * 0.36)); break;
    }
    case "grin": inside(P([[-44, 100, 1], [0, 104], [44, 100, 1], [28, 130], [0, 143], [-28, 130]]), P([[-50, 90], [50, 90], [44, 112], [0, 116], [-44, 112]]), null, oval(W([[0, 142]])[0][0], 142, 28, 15)); break;
    case "shout": inside(P([[-60, 90], [-24, 80], [0, 86], [24, 80], [60, 90], [55, 128], [34, 162], [0, 174], [-34, 162], [-55, 128]]),
      P([[-70, 70], [70, 70], [58, 100], [30, 96], [0, 102], [-30, 96], [-58, 100]]),
      P([[-40, 158], [0, 150], [40, 158], [40, 190], [-40, 190]]),
      P([[-36, 158], [-16, 136], [0, 144], [16, 136], [36, 158], [0, 184]])); break;
    default: break;
  }
}

export function head(ctx, o = {}) {
  o = { eyes: "open", brows: "neutral", mouth: "smile", cow: 0, turn: 0, glasses: true, glint: 0, lw: 3.4, part: "all", ...o };
  const W = turner(o.turn), Wh = turner(o.turn * 0.45), lw = o.lw;
  const S = (pts, c = true) => sp(W(pts), c), H = (pts, c = true) => sp(Wh(pts), c);

  const neck = () => {
    cel(ctx, S([[-40, 112], [-45, 175], [-58, 232], [0, 266], [58, 232], [45, 175], [40, 112]]), C.skin, {
      lw, tones: [[S([[-70, 96], [70, 96], [62, 190], [20, 208], [-6, 186], [-52, 152]]), C.skinSh]],
    });
  };
  if (o.part === "neck") { neck(); return; }

  // ---- back hair
  const back = H([[-150, 6], [-160, -58], [-142, -132], [-96, -184], [-18, -204], [70, -198], [128, -164], [158, -104], [168, -38], [202, -2, 1], [164, -2], [178, 52, 1], [138, 28], [142, 78, 1], [104, 30], [60, -20], [-60, -20], [-104, 30], [-140, 76, 1], [-138, 28], [-176, 50, 1], [-162, 2], [-198, 6, 1]]);
  cel(ctx, back, C.hairSh, { lw: lw * 1.35 });
  if (o.part === "all") neck();

  // ---- ears
  for (const s of [-1, 1]) {
    if (Math.abs(o.turn) > 0.45 && Math.sign(o.turn) === s) continue;
    const E = pts => sp(pts.map(([x, y, c]) => [s * x - o.turn * 10, y, c]), true);
    cel(ctx, E([[120, -8], [144, -14], [156, 6], [150, 38], [134, 60], [118, 52]]), C.skin, { lw, tones: [[E([[128, 6], [146, 4], [140, 38], [126, 46]]), C.skinSh]] });
  }

  // ---- face
  const face = S([[-128, -76], [-131, -12], [-125, 44], [-110, 94, 1], [-66, 138], [-24, 171], [0, 178], [24, 171], [66, 138], [110, 94, 1], [125, 44], [131, -12], [128, -76], [92, -156], [0, -180], [-92, -156]]);
  const bangShadow = S([[-170, -200], [170, -200], [170, 20], [136, 56, 1], [112, -14], [100, -52, 1], [92, -10], [72, 14, 1], [60, -34], [44, -66, 1], [24, -26], [-4, 0, 1], [-10, -42], [-22, -76, 1], [-42, -36], [-78, -6, 1], [-76, -50], [-88, -72, 1], [-104, -34], [-124, -2, 1], [-170, -20]]);
  const cheekShadow = S([[140, -80], [150, 40], [120, 112], [64, 160], [14, 184], [52, 148], [92, 106], [108, 62], [116, 14], [108, -40]]);
  cel(ctx, face, C.skin, { lw: lw * 1.2, tones: [[cheekShadow, C.skinSh], [bangShadow, C.skinSh], [oval(W([[-74, 62]])[0][0], 62, 26, 12, -0.15), C.skinHi]] });

  // ---- nose
  if (Math.abs(o.turn) > 0.35) {
    const t = Math.sign(o.turn), n = Math.abs(o.turn);
    fill(ctx, S([[t * 6, 34, 1], [t * (14 + 22 * n), 64, 1], [t * 6, 72, 1]]), C.skinSh);
    ink(ctx, S([[t * 4, 22], [t * (8 + 12 * n), 48], [t * (14 + 22 * n), 63], [t * (8 + 8 * n), 70], [t * -4, 70]], false), lw * 1.5, { col: C.line, a: 0.45, b: 0.15 });
  } else {
    fill(ctx, S([[7, 40, 1], [24, 66, 1], [8, 71, 1]]), C.skinSh);
    ink(ctx, S([[8, 44], [17, 63], [14, 68], [1, 71]], false), lw * 1.5, { col: C.line, a: 0.4, b: 0.15 });
  }

  eye(ctx, -1, o, W); eye(ctx, 1, o, W);
  mouth(ctx, o, W);
  if (o.blush) for (const s of [-1, 1]) {
    ctx.globalAlpha = 0.45; fill(ctx, oval(W([[s * 82, 60]])[0][0], 60, 30, 13), "#F0667A"); ctx.globalAlpha = 1;
    for (let i = -1; i <= 1; i++) ink(ctx, S([[s * 82 + i * 15 + 7, 50], [s * 82 + i * 15 - 7, 70]], false), lw * 1.2, { col: "#C23B55" });
  }

  if (o.gloom) { ctx.save(); ctx.clip(path(face)); ctx.globalAlpha = 0.62; ctx.fillStyle = lin(ctx, 0, -120, 0, 40, [[0, "#3B3566"], [1, "rgba(59,53,102,0)"]]); ctx.fillRect(-160, -190, 320, 240); ctx.globalAlpha = 1; for (let x = -96; x <= 96; x += 21) ink(ctx, sp([[x, -90], [x, 28 + (x % 42 === 0 ? 24 : 0)]], false), 4.5, { col: "#2F2A57", a: 0.1, b: 0.7 }); ctx.restore(); }

  // ---- glasses
  if (o.glasses) {
    const slip = o.slip ?? 0;
    const g = o.glint;
    for (const s of [-1, 1]) {
      const gx = W([[s * 61, 8]])[0][0], gy = 9 + slip;
      const lens = oval(gx, gy, 49, 46);
      ctx.save(); ctx.clip(path(lens));
      if (g > 0) {
        ctx.globalAlpha = g; ctx.fillStyle = lin(ctx, gx - 49, gy - 46, gx + 49, gy + 46, [[0, "#FFFFFF"], [0.5, "#DDF4FF"], [0.52, "#8CC9F0"], [1, "#F2FBFF"]]); ctx.fillRect(gx - 60, gy - 60, 120, 120); ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = "rgba(190,230,255,0.07)"; ctx.fillRect(gx - 60, gy - 60, 120, 120);
        fill(ctx, poly([[gx - 50, gy + 4], [gx - 6, gy - 52], [gx + 8, gy - 52], [gx - 50, gy + 22]]), "rgba(255,255,255,0.32)");
        fill(ctx, poly([[gx - 44, gy + 40], [gx + 30, gy - 54], [gx + 35, gy - 54], [gx - 39, gy + 44]]), "rgba(255,255,255,0.22)");
      }
      ctx.restore();
      stroke(ctx, lens, C.frame, lw * 1.7);
      ink(ctx, S([[s * 108, 2 + slip], [s * 134, 6]], false), lw * 1.7, { col: C.frame, a: 0.05, b: 0.05 });
    }
    ink(ctx, S([[-14, 0 + slip], [0, -8 + slip], [14, 0 + slip]], false), lw * 1.7, { col: C.frame, a: 0.05, b: 0.05 });
  }

  // ---- front hair
  const front = H([[-134, 18, 1], [-147, -56], [-146, -112], [-176, -126, 1], [-142, -156], [-98, -208], [-62, -226], [-50, -250, 1], [-8, -236], [46, -242], [92, -224], [140, -190], [176, -186, 1], [154, -140], [160, -94], [149, -18], [134, 40, 1], [122, -30], [100, -66, 1], [93, -26], [72, -2, 1], [61, -48], [43, -86, 1], [27, -44], [-4, -14, 1], [-9, -58], [-23, -96, 1], [-41, -52], [-80, -20, 1], [-75, -66], [-90, -92, 1], [-104, -48], [-124, -14, 1], [-123, -44]]);
  const hsh = [
    H([[58, -250], [124, -196], [142, -110], [134, -40], [140, 44], [170, 10], [180, -150], [110, -236]]),
    H([[-128, -10], [-104, -62], [-94, -94], [-84, -56], [-80, -14], [-66, -48], [-72, -100], [-112, -80], [-140, -20]]),
    H([[-6, -10], [-4, -60], [-24, -104], [-2, -92], [8, -60], [26, -40], [14, -76], [46, -92], [30, -48], [10, -18]]),
    H([[72, 4], [70, -44], [44, -92], [72, -78], [84, -40], [98, -66], [104, -34], [88, -12]]),
  ];
  const ring = H([[-118, -132, 1], [-92, -158], [-80, -184, 1], [-62, -162], [-34, -204, 1], [-14, -176], [22, -212, 1], [48, -180], [82, -196, 1], [98, -168], [120, -146, 1], [94, -152], [74, -160, 1], [50, -146], [34, -170, 1], [10, -142], [-14, -168, 1], [-36, -136], [-56, -160, 1], [-80, -134], [-96, -142, 1]]);
  cel(ctx, front, C.hair, { lw: lw * 1.35, tones: [...hsh.map(d => [d, C.hairSh]), [ring, C.hairHi]] });
  for (const d of [[[-70, -190], [-84, -138], [-84, -92]], [[-2, -208], [-22, -160], [-24, -116]], [[26, -212], [40, -156], [42, -104]], [[84, -190], [106, -140], [101, -92]], [[-108, -168], [-128, -116], [-124, -60]]]) ink(ctx, H(d, false), lw * 1.1, { a: 0.5, b: 0.25 });

  if (o.cap) {
    cel(ctx, H([[-166, -64, 1], [-186, -150], [-124, -236], [0, -268], [124, -236], [186, -150], [168, -64, 1], [90, -102], [0, -116], [-90, -102]]), "#F59BB0", { lw: lw * 1.3, tones: [[H([[60, -280], [196, -200], [196, -40], [130, -80], [128, -170]]), "#C9628C"], [H([[-140, -190], [-70, -238], [-30, -244], [-100, -196], [-134, -140]]), "#FFCBD6"]], deco: c => { for (const [x, y] of [[-100, -150], [-40, -200], [40, -170], [-10, -140], [100, -196], [112, -130], [-130, -108], [60, -230]]) fill(c, oval(x, y, 13, 12), "#FFF6F0"); } });
    ink(ctx, H([[-164, -66], [-90, -104], [0, -118], [90, -104], [166, -66]], false), lw * 3.4, { a: 0.05, b: 0.05, col: "#FFF6F0" });
  }

  // ---- the cowlick: c=1 springs straight up, 0 curls, -1 droops over the side
  const c = clamp(o.cow, -1, 1), ang = c < 0 ? -c * 1.75 : -c * 0.42, sc = 1 + Math.max(0, c) * 0.35;
  const R = pts => pts.map(([x, y, cn]) => { const dx = (x - 8) * sc, dy = (y + 224) * sc; return [8 + dx * Math.cos(ang) - dy * Math.sin(ang), -224 + dx * Math.sin(ang) + dy * Math.cos(ang), cn]; });
  // two tapered locks: outline pass, then colour pass, so they read as hair and not as a stem
  const lock = (pts, w) => {
    ink(ctx, H(R(pts), false), w + lw * 2.6, { a: 0.02, b: 0.85, min: 0.16, col: C.line });
    ink(ctx, H(R(pts), false), w, { a: 0.02, b: 0.85, min: 0.05, col: C.hair });
  };
  lock([[-2, -224], [-16, -266], [-46, -292], [-84, -288]], 17);
  lock([[8, -222], [2, -284], [34, -326], [80, -334], [112, -312], [118, -284]], 34);
  ink(ctx, H(R([[14, -258], [18, -296], [44, -320], [78, -324]]), false), 8, { a: 0.5, b: 0.5, col: C.hairHi });
  ink(ctx, H(R([[20, -228], [18, -272], [40, -304], [76, -316], [100, -304]]), false), 7, { a: 0.3, b: 0.6, col: C.hairSh });

  // ---- brows drawn over the hair (anime convention)
  const [bi, bm, bo] = BROWS[o.brows] || BROWS.neutral;
  for (const s of [-1, 1]) {
    const sk = o.browSkew && s === 1 ? o.browSkew : 0;
    fill(ctx, S([[s * 27, -45 + bi + sk, 1], [s * 60, -56 + bm + sk], [s * 101, -47 + bo + sk, 1], [s * 60, -47 + bm + sk], [s * 30, -36 + bi + sk]]), "#481721");
  }

  // ---- extras
  if (o.sweat) cel(ctx, sp([[156, -106, 1], [177, -62], [170, -38], [152, -36], [142, -58]]), "#BFE8FF", { lw, tones: [[oval(160, -48, 12, 7), "#7CC4F0"], [oval(151, -62, 3.5, 8, 0.4), "#FFFFFF"]] });
  if (o.tears) for (const s of [-1, 1]) cel(ctx, S([[s * 44, 40], [s * 86, 38], [s * 94, 108], [s * 100, 178], [s * 66, 188], [s * 58, 108]]), "#BDE7FF", { lw: lw * 0.8, tones: [[S([[s * 70, 40], [s * 86, 40], [s * 96, 180], [s * 82, 186]]), "#86CBF5"], [S([[s * 54, 52], [s * 62, 52], [s * 72, 160], [s * 66, 160]]), "#FFFFFF"]] });
}

// ---------- limbs and body ----------
// tapered capsules joined as one silhouette (outline first, fill over it), so sharp elbows never pinch.
// Cel shadow sits on the side away from the light (light from the upper left).
function capsule(p, A, ra, B, rb) {
  const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 0.001, a = Math.atan2(dy, dx), off = Math.acos(clamp((ra - rb) / d, -0.98, 0.98));
  p.moveTo(A[0] + Math.cos(a + off) * ra, A[1] + Math.sin(a + off) * ra);
  p.arc(A[0], A[1], ra, a + off, a + Math.PI * 2 - off);
  p.arc(B[0], B[1], rb, a - off, a + off);
  p.closePath();
}
export function limb(ctx, J, R, base, shade, o = {}) {
  const lw = o.lw ?? 4, all = new Path2D();
  for (let i = 0; i < J.length - 1; i++) capsule(all, J[i], R[i], J[i + 1], R[i + 1]);
  ctx.strokeStyle = o.line ?? "#2B141C"; ctx.lineWidth = lw * 2; ctx.lineJoin = "round"; ctx.stroke(all);
  ctx.fillStyle = base; ctx.fill(all);
  ctx.save(); ctx.clip(all);
  const sh = new Path2D();
  for (let i = 0; i < J.length - 1; i++) {
    let nx = -(J[i + 1][1] - J[i][1]), ny = J[i + 1][0] - J[i][0]; const m = Math.hypot(nx, ny) || 1; nx /= m; ny /= m;
    if (nx < -0.2 || (Math.abs(nx) <= 0.2 && ny < 0)) { nx = -nx; ny = -ny; }
    capsule(sh, [J[i][0] + nx * R[i] * 0.9, J[i][1] + ny * R[i] * 0.9], R[i] * 0.84, [J[i + 1][0] + nx * R[i + 1] * 0.9, J[i + 1][1] + ny * R[i + 1] * 0.9], R[i + 1] * 0.84);
  }
  ctx.fillStyle = shade; ctx.fill(sh);
  if (o.stripes) for (let i = 0; i < J.length - 1; i++) {
    let nx = -(J[i + 1][1] - J[i][1]), ny = J[i + 1][0] - J[i][0]; const m = Math.hypot(nx, ny) || 1; nx /= m; ny /= m;
    for (const k of [-0.55, 0.05, 0.62]) stroke(ctx, poly([[J[i][0] + nx * R[i] * k, J[i][1] + ny * R[i] * k], [J[i + 1][0] + nx * R[i + 1] * k, J[i + 1][1] + ny * R[i + 1] * k]], false), o.stripes, o.sw ?? 7);
  }
  ctx.restore();
  if (o.crease && J.length > 2) { const p = J[0], m = J[1], q = J[2]; const bx = (p[0] + q[0]) / 2 - m[0], by = (p[1] + q[1]) / 2 - m[1], bl = Math.hypot(bx, by) || 1; const ux = bl > 3 ? bx / bl : 1, uy = bl > 3 ? by / bl : 0; ink(ctx, sp([[m[0] + ux * R[1] * 0.95, m[1] + uy * R[1] * 0.95], [m[0] + ux * R[1] * 0.35, m[1] + uy * R[1] * 0.35 + 5], [m[0] - ux * R[1] * 0.1, m[1] - uy * R[1] * 0.1 + 3]], false), 4.5, { a: 0.1, b: 0.5 }); }
}

export function hand(ctx, x, y, ang, type = "relax", s = 1, flip = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s * flip, s);
  const k = { lw: 3.6, tones: [[sp([[10, -20], [40, 10], [30, 70], [4, 70], [14, 24]]), C.skinSh]] };
  if (type === "fist") {
    cel(ctx, sp([[-22, -4], [-30, 20], [-26, 46], [-4, 58], [20, 52], [30, 30], [24, -4]]), C.skin, k);
    for (const yy of [22, 34, 45]) ink(ctx, sp([[-28, yy], [-8, yy + 4], [4, yy]], false), 4);
  } else if (type === "open") {
    cel(ctx, sp([[-20, -4], [-40, 20], [-56, 22, 1], [-44, 34], [-28, 34], [-34, 76], [-22, 80], [-14, 46], [-12, 90], [2, 92], [4, 46], [12, 84], [24, 80], [16, 42], [30, 64], [40, 56], [26, 22], [20, -4]]), C.skin, k);
  } else if (type === "point") {
    cel(ctx, sp([[-20, -4], [-28, 22], [-20, 44], [-8, 50], [-6, 96], [10, 98], [10, 50], [24, 42], [28, 20], [20, -4]]), C.skin, k);
  } else {
    cel(ctx, sp([[-18, -4], [-26, 18], [-30, 36], [-22, 40], [-14, 28], [-16, 58], [-4, 68], [10, 66], [24, 52], [24, 20], [18, -4]]), C.skin, k);
    ink(ctx, sp([[-6, 42], [-4, 62]], false), 4); ink(ctx, sp([[8, 40], [10, 62]], false), 4);
  }
  ctx.restore();
}

export function mug(ctx, x, y, s = 1, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stroke(ctx, sp([[34, -22], [62, -12], [58, 18], [30, 24]], false), C.line, 20); stroke(ctx, sp([[34, -22], [62, -12], [58, 18], [30, 24]], false), "#EDE6DA", 11);
  cel(ctx, sp([[-40, -42, 1], [40, -42, 1], [36, 34], [26, 46], [-26, 46], [-36, 34]]), "#F4EFE4", { lw: 4, tones: [[poly([[12, -50], [50, -50], [50, 60], [8, 60]]), "#C8C0C6"]] });
  cel(ctx, oval(0, -42, 40, 10), "#6B3B24", { lw: 4 });
  fill(ctx, oval(-6, 4, 11, 11), "#E4707A");
  ctx.globalAlpha = 0.55;
  for (const dx of [-14, 14]) { const w = Math.sin(t * 3 + dx) * 8; ink(ctx, sp([[dx, -58], [dx + 12 + w, -88], [dx - 8 + w, -118], [dx + 6, -146]], false), 9, { col: "#FFFFFF", a: 0.4, b: 0.6 }); }
  ctx.globalAlpha = 1; ctx.restore();
}

function slipper(ctx, x, y, dir, ang = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(dir, 1);
  cel(ctx, sp([[-36, -4], [-20, -26], [14, -26], [50, -8], [64, 14], [52, 30], [0, 34], [-38, 28]]), C.slipper, { lw: 4, tones: [[sp([[-50, 14], [80, 10], [80, 50], [-50, 50]]), C.slipperSh]] });
  cel(ctx, sp([[-30, -14], [-16, -28], [4, -24], [16, -30], [24, -16], [4, -8], [-18, -8]]), "#FFF2E0", { lw: 3.5 });
  ctx.restore();
}

// pose: { lean, hipX, hipY, armL:[a,b], armR:[a,b], legL:[a,b], legR:[a,b], handL, handR, mug:'L'|'R', tilt, face:{} }
// angles in radians from straight down; positive swings away from the body.
export function hollis(ctx, x, y, s, P = {}) {
  actor(ctx, P.name ?? "hollis", x - 150 * s, y - (P.knees ? 760 : 1010) * s, x + 150 * s, y);
  const p = { lean: 0, hipX: 0, hipY: 0, thigh: 1, knees: false, armL: [0.16, -0.05], armR: [0.16, -0.05], legL: [0.06, -0.02], legR: [0.06, -0.02], handL: "relax", handR: "relax", tilt: 0, face: {}, flare: 0, t: 0, ...P };
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const hip = [p.hipX, -468 + p.hipY];
  const rot = (px, py) => [hip[0] + px * Math.cos(p.lean) - py * Math.sin(p.lean), hip[1] + px * Math.sin(p.lean) + py * Math.cos(p.lean)];
  const chain = (o0, a, l1, l2, side) => { const m = [o0[0] + Math.sin(a[0]) * side * l1, o0[1] + Math.cos(a[0]) * l1]; const e = [m[0] + Math.sin(a[0] + a[1]) * side * l2, m[1] + Math.cos(a[0] + a[1]) * l2]; return [o0, m, e]; };
  const legs = [[-1, p.legL], [1, p.legR]].map(([side, a]) => ({ side, J: chain(rot(side * 48, -6), a, 232 * p.thigh, 218, side) }));
  const arms = [[-1, p.armL, p.handL], [1, p.armR, p.handR]].map(([side, a, h]) => ({ side, h, a, J: chain(rot(side * 90, -290), a, 166, 150, side) }));
  const collar = rot(0, -338), hs = 0.47;
  const headAt = fn => { ctx.save(); ctx.translate(collar[0], collar[1]); ctx.rotate(p.lean * 0.5 + p.tilt); ctx.translate(0, -203 * hs); ctx.scale(hs, hs); fn(); ctx.restore(); };

  const drawLegs = () => {
    for (const L of legs) {
      limb(ctx, L.J, [50, 40, 31], C.pj, C.pjSh, { stripes: C.stripe, sw: 9, crease: !p.knees });
      const e = L.J[2]; slipper(ctx, e[0] + L.side * 8, e[1] + 14, L.side, p.knees ? 0 : (L.side < 0 ? p.legL : p.legR)[0] * L.side * -0.4);
      if (p.knees) { const k = L.J[1]; fill(ctx, oval(k[0] - 8, k[1] - 6, 17, 13, -0.4), "#E8F3FC"); ink(ctx, sp([[k[0] - 26, k[1] + 22], [k[0], k[1] + 34], [k[0] + 24, k[1] + 24]], false), 5); }
    }
  };
  if (!p.knees) drawLegs();
  headAt(() => head(ctx, { ...p.face, part: "neck", lw: 6.4 }));

  // torso: open cardigan over the pajama top; flare lifts the hem (power-up)
  const fl = p.flare;
  const R = pts => sp(pts.map(([a, b, c]) => [...rot(a, b), c]), true);
  cel(ctx, R([[-50, -346], [-108, -318], [-120, -248], [-94, -150], [-90, -40], [-98 - fl * 60, 34 - fl * 40], [-30, 40], [0, 36], [30, 40], [98 + fl * 60, 34 - fl * 40], [90, -40], [94, -150], [120, -248], [108, -318], [50, -346]]), C.card, {
    lw: 4.4, tones: [[R([[48, -370], [140, -310], [100, -150], [130, 60], [52, 60], [66, -60], [58, -190], [88, -290]]), C.cardSh], [R([[-100, -312], [-72, -318], [-90, -246], [-76, -170], [-92, -160], [-114, -244]]), C.cardHi]],
  });
  cel(ctx, R([[-46, -346], [0, -330], [46, -346], [26, -200], [20, -60], [26, 34, 1], [-26, 34, 1], [-20, -60], [-26, -200]]), C.pj, {
    lw: 4, tones: [[R([[4, -360], [60, -360], [40, 50], [12, 50]]), C.pjSh]],
    deco: c => { for (let i = -40; i <= 40; i += 20) { const a = rot(i, -350), b = rot(i * 0.6, 40); stroke(c, poly([a, b], false), C.stripe, 7); } },
  });
  for (const by of [-250, -180, -110, -40]) { const q = rot(2, by); cel(ctx, oval(q[0], q[1], 6, 6), "#F7F1E8", { lw: 2.6 }); }
  for (const s2 of [-1, 1]) { // collar + cardigan lapel + pocket
    cel(ctx, R([[s2 * 4, -332], [s2 * 40, -354], [s2 * 62, -320], [s2 * 30, -296, 1]]), C.pj, { lw: 4 });
    ink(ctx, sp([rot(s2 * 58, -330), rot(s2 * 38, -210), rot(s2 * 34, -60), rot(s2 * 36, 34)], false), 6, { a: 0.1, b: 0.1 });
    ink(ctx, sp([rot(s2 * 48, -82), rot(s2 * 66, -76), rot(s2 * 90, -86)], false), 6);
  }

  if (p.knees) drawLegs();

  for (const A of arms) {
    limb(ctx, A.J, [31, 30, 24], C.card, C.cardSh, { crease: true });
    { const q = rot(A.side * 70, -286); fill(ctx, oval(q[0], q[1], 24, 27), A.side < 0 ? C.card : C.cardSh); ink(ctx, sp([rot(A.side * 62, -318), rot(A.side * 76, -276), rot(A.side * 68, -232)], false), 4, { a: 0.3, b: 0.5 }); }
    const [, m, e] = A.J, ang = Math.atan2(e[1] - m[1], e[0] - m[0]) - Math.PI / 2;
    const ux = Math.cos(ang + Math.PI / 2), uy = Math.sin(ang + Math.PI / 2);
    limb(ctx, [[e[0] - ux * 18, e[1] - uy * 18], [e[0] + ux * 4, e[1] + uy * 4]], [29, 28], C.cardSh, "#8A4C18", { lw: 3.6 });
    hand(ctx, e[0], e[1], ang, A.h, 1, A.side > 0 ? -1 : 1);
    if (p.mug === (A.side < 0 ? "L" : "R")) mug(ctx, e[0] + ux * 34, e[1] + uy * 30 - 16, 0.95, p.t);
  }
  headAt(() => head(ctx, { ...p.face, part: "head", lw: 6.4 }));
  ctx.restore();
  return { hands: arms.map(a => [x + a.J[2][0] * s, y + a.J[2][1] * s]), headY: y + (collar[1] - 203 * hs) * s };
}

// shoulders-up for close shots (head units; origin at the eye line)
export function bust(ctx, x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const lw = o.lw ?? Math.max(2.6, 4.2 / s);
  head(ctx, { ...o, part: "neck", lw });
  const sh = o.shrug ?? 0;
  if (o.bare) {
    cel(ctx, sp([[-56, 200], [-130, 232 - sh], [-206, 262 - sh], [-232, 340 - sh], [-214, 470], [-196, 660, 1], [196, 660, 1], [214, 470], [232, 340 - sh], [206, 262 - sh], [130, 232 - sh], [56, 200], [0, 262]]), C.skin, { lw: lw * 1.3, tones: [[sp([[80, 200], [260, 270], [260, 680], [130, 680], [170, 420], [150, 300]]), C.skinSh]] });
    for (const sd of [-1, 1]) ink(ctx, sp([[sd * 22, 276], [sd * 66, 292], [sd * 112, 276]], false), lw * 1.4, { col: C.skinSh });
    head(ctx, { ...o, part: "head", lw }); ctx.restore(); return;
  }
  cel(ctx, sp([[-66, 200], [-136, 222 - sh], [-214, 250 - sh], [-248, 300 - sh], [-262, 400], [-270, 660, 1], [270, 660, 1], [262, 400], [248, 300 - sh], [214, 250 - sh], [136, 222 - sh], [66, 200], [0, 290]]), C.card, {
    lw: lw * 1.3, tones: [[sp([[96, 190], [300, 250], [300, 680], [200, 680], [196, 470], [172, 400], [190, 330], [168, 262]]), C.cardSh], [sp([[96, 330], [150, 420], [170, 680], [120, 680]]), C.cardSh], [sp([[-236, 296], [-198, 256], [-122, 226], [-176, 270], [-214, 330], [-236, 420]]), C.cardHi]],
  });
  cel(ctx, sp([[-62, 206], [0, 252], [62, 206], [52, 330], [44, 660, 1], [-44, 660, 1], [-52, 330]]), C.pj, {
    lw, tones: [[sp([[10, 200], [90, 200], [70, 660], [20, 660]]), C.pjSh]],
    deco: c => { for (let i = -48; i <= 48; i += 24) stroke(c, poly([[i, 200], [i * 0.85, 660]], false), C.stripe, 9); },
  });
  for (const sd of [-1, 1]) {
    cel(ctx, sp([[sd * 8, 248], [sd * 54, 198], [sd * 92, 236], [sd * 44, 296, 1]]), C.pj, { lw });
    ink(ctx, sp([[sd * 82, 214], [sd * 54, 330], [sd * 50, 480], [sd * 52, 660]], false), lw * 2, { a: 0.1, b: 0.05 });
    ink(ctx, sp([[sd * 160, 356], [sd * 182, 440], [sd * 180, 560], [sd * 186, 660]], false), lw * 2, { a: 0.3, b: 0.05 });
    ink(ctx, sp([[sd * 252, 520], [sd * 220, 548], [sd * 190, 540]], false), lw * 1.4);
    ink(ctx, sp([[sd * 150, 240 - sh], [sd * 178, 300 - sh], [sd * 160, 356]], false), lw * 1.2);
  }
  head(ctx, { ...o, part: "head", lw });
  ctx.restore();
}
