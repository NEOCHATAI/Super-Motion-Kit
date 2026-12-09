// characters.js - the five honest houses (original designs) + the raccoon band drummer.
// Every character: fn(kit, pose). pose = { x, y, s, sx, sy, lean, bend, mouth 0..1, blink 0..1, look:[dx,dy], brow -1 (worried)..1 (cross), mood }
// Local units: origin at the base centre, up is negative y. sx/sy squash about the base; bend curves the top sideways (smears, leans).
import { PAL, rect, rrect, ellipse, arc, bez } from "./ink.js";

export function rig(kit, p, H) {
  const s = p.s ?? 1, sx = p.sx ?? 1, sy = p.sy ?? 1, lean = p.lean ?? 0, bend = p.bend ?? 0;
  kit.deform = (x, y) => {
    const h = Math.min(1, Math.max(0, -y / H));
    let X = x * sx + lean * -y * sy + bend * h * h * H, Y = y * sy;
    return [p.x + X * s, p.y + Y * s];
  };
}
const look = p => p.look || [0, 0];

// --- eye helpers -------------------------------------------------------------
export function windowEye(k, cx, cy, w, h, p, o = {}) {
  const [lx, ly] = look(p), bl = p.blink ?? 0;
  k.shape(rrect(cx - w / 2, cy - h / 2, w, h, Math.min(w, h) * .42), o.glass || PAL.window);
  const pr = w * .2; // pupil
  const pp = (p.pupil ?? 1) * pr;
  k.blob(ellipse(cx + lx * w * .2, cy + ly * h * .2 + h * .05, pp, pp * 1.15, 18), PAL.ink);
  k.blob(ellipse(cx + lx * w * .2 - pp * .35, cy + ly * h * .2 - pp * .2, pp * .32, pp * .32, 10), "#FFFDF5");
  if (bl > 0.02) { // the blind comes down as an eyelid
    const lh = h * bl; k.shape(rrect(cx - w / 2, cy - h / 2, w, Math.max(8, lh), Math.min(w, lh) * .3), o.lid || PAL.sage, { w: 5 });
    for (let i = 1; i < 4 && i * 16 < lh - 6; i++) k.line([[cx - w * .42, cy - h / 2 + i * 16], [cx + w * .42, cy - h / 2 + i * 16]], false, { w: 2.2 });
  }
}

// --- JUNIE: the little honest bungalow (hero) ---------------------------------
export function junie(k, p) {
  rig(k, p, 520);
  const m = p.mouth ?? 0, br = p.brow ?? 0;
  k.blob(ellipse(0, 6, 260, 26, 28), "rgba(60,40,30,0.18)");               // contact shadow
  k.shape(rect(95, -470, 52, 120), PAL.roofShade);                           // chimney
  k.shape([[-196, -296], [0, -478], [196, -296]], PAL.junie, { shade: PAL.junieShade, w: 4 });          // gable
  k.shape(ellipse(0, -360, 34, 34, 22), PAL.windowDark, { w: 5 });                                   // attic window (the band lives here)
  if (p.attic) k.blob(ellipse(0, -352, 22 * p.attic, 14 * p.attic, 14), PAL.window);
  k.shape(rrect(-200, -310, 400, 310, 22), PAL.junie, { shade: PAL.junieShade, shadeDir: 1 });
  k.shape([[-250, -280], [-20, -505], [20, -505], [250, -280], [228, -262], [0, -470], [-228, -262]], PAL.roof, { shade: PAL.roofShade });
  // brows = little awnings
  for (const sgn of [-1, 1]) { const cx = sgn * 95, tilt = -br * 18 * sgn; k.shape([[cx - 62, -262 - tilt], [cx + 62, -262 + tilt], [cx + 56, -240 + tilt], [cx - 56, -240 - tilt]], PAL.teal, { w: 5 }); }
  windowEye(k, -95, -190, 96, 104, p); windowEye(k, 95, -190, 96, 104, p);
  for (const sgn of [-1, 1]) { const cx = sgn * 95; k.shape(rrect(cx - 58, -132, 116, 24, 8), PAL.wood, { w: 4.5 }); for (let i = 0; i < 3; i++) k.blob(ellipse(cx - 34 + i * 34, -138, 13, 11, 10), PAL.blush); }
  // door = mouth. closed: a teal door. open: a dark arch with a doormat tongue, the door swung aside.
  const wd = p.wide ?? 0, dw = (92 + 46 * m) * (1 + .25 * wd), top = -140 - 24 * m * (1 - .4 * wd);
  if (m < .05) { k.shape(rrect(-46, -140, 92, 140, 40), PAL.teal); k.blob(ellipse(28, -66, 7, 7, 8), PAL.junie); }
  else {
    k.shape([...arc(0, top + dw / 2, dw / 2, dw / 2, Math.PI, Math.PI * 2, 14), [dw / 2, 0], [-dw / 2, 0]], PAL.windowDark);
    k.blob(ellipse(0, -14, dw * .36, 18 + 10 * m, 18), "#D9655A");                 // doormat tongue
    k.shape([[dw / 2, -4], [dw / 2 + 46 * (1 - m * .5), -18], [dw / 2 + 46 * (1 - m * .5), top + 34], [dw / 2, top + dw / 2 - 6]], PAL.teal, { w: 5 });
  }
  k.shape(rect(-110, -6, 220, 14), PAL.paperShade, { w: 5 });               // step
}

// --- CREAKS: the ninety-year-old staircase -------------------------------------
export function creaks(k, p) {
  rig(k, p, 420);
  const m = p.mouth ?? 0, n = 6, sw = 80, sh = 62, x0 = -240;
  const prof = [[x0, 0]]; for (let i = 0; i < n; i++) { prof.push([x0 + i * sw, -(i + 1) * sh]); prof.push([x0 + (i + 1) * sw, -(i + 1) * sh]); }
  prof.push([x0 + n * sw, 0]);
  k.blob(ellipse(0, 6, 270, 22, 26), "rgba(60,40,30,0.18)");
  // banister: rail + spindles, newel post like a cane
  const top = i => [x0 + i * sw + 40, -(i + 1) * sh - 130];
  for (let i = 0; i < n; i++) k.line([[x0 + i * sw + 40, -(i + 1) * sh], top(i)], false, { w: 5 });
  k.line([[x0 + 33, -sh - 150], top(n - 1)], false, { w: 10, blunt: true });
  k.shape(rrect(x0 + 18, -sh - 170, 30, 170, 10), PAL.woodShade, { w: 5.5 });
  k.shape(prof, PAL.wood, { shade: PAL.woodShade, shadeDir: -1 });
  for (let i = 0; i < n; i++) k.shape(rect(x0 + i * sw - 6, -(i + 1) * sh - 10, sw + 12, 14), PAL.woodLight, { w: 4.5 }); // treads
  for (let i = 0; i < 4; i++) k.line(bez([x0 + 40 + i * 30, -20 - i * 12], [x0 + 200, -120 - i * 30], [x0 + 420, -60 - i * 50]), false, { w: 2, alpha: .35 }); // wood grain
  // face on the stringer: knot eyes with heavy old lids, dust-bunny brows and moustache
  const [lx, ly] = look(p), lid = Math.max(.45, p.blink ?? .45);
  for (const cx of [20, 130]) {
    const cy = -150 + (cx - 20) * -0.25;
    k.shape(ellipse(cx, cy, 30, 26, 22), "#FFF6E4", { w: 5 });
    k.blob(ellipse(cx + lx * 8, cy + 4 + ly * 6, 11, 12, 14), PAL.ink);
    k.shape([...arc(cx, cy, 34, 30, Math.PI, Math.PI * 2, 12), [cx + 34, cy - 30 + 56 * lid], [cx - 34, cy - 30 + 56 * lid]], PAL.woodShade, { w: 4.5 });
    k.shape([[cx - 40, cy - 36], [cx - 20, cy - 54], [cx, cy - 44], [cx + 20, cy - 58], [cx + 42, cy - 40], [cx + 20, cy - 34], [cx - 20, cy - 32]], "#D8D2C8", { w: 3.5 });
  }
  const my = -70, mw = (70 + 20 * m) * (1 + .3 * (p.wide ?? 0));
  if (m > .05) k.shape([[40 - mw / 2, my], [40 + mw / 2, my - 10], [40 + mw / 2 - 8, my + 30 * m], [40 - mw / 2 + 6, my + 34 * m]], PAL.windowDark, { w: 5 });
  else k.line([[40 - mw / 2, my + 4], [40, my - 2], [40 + mw / 2, my - 8]], false, { w: 5 });
  k.shape([[0, my - 14], [40, my - 26], [86, my - 20], [100, my - 4], [70, my - 10], [40, my - 6], [8, my - 2], [-14, my + 6]], "#D8D2C8", { w: 3.5 }); // moustache
}

// --- GLOSS: the freshly painted hallway wall hiding a crack ---------------------
export function gloss(k, p) {
  rig(k, p, 640);
  const m = p.mouth ?? 0, reveal = p.reveal ?? 0, [lx, ly] = look(p);
  k.shape(rect(-230, -640, 460, 640), PAL.mint);
  for (let i = 0; i < 5; i++) k.dry([[-200 + i * 90, -600], [-120 + i * 90, -380]], PAL.mintGloss, 16, .8); // too-glossy streaks
  k.shape(rect(-236, -40, 472, 40), "#F4EFE6", { w: 5 });                     // baseboard
  // eyes = two crooked picture frames
  for (const [cx, rot] of [[-95, -.08], [95, .06]]) {
    const cy = -440, w = 120, h = 100, c = Math.cos(rot), s = Math.sin(rot);
    const R = pts => pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
    k.shape(R(rect(cx - w / 2, cy - h / 2, w, h)), PAL.wood, { w: 5 });
    k.shape(R(rect(cx - w / 2 + 14, cy - h / 2 + 14, w - 28, h - 28)), "#FFF6E4", { w: 3.5 });
    k.blob(ellipse(cx + lx * 14, cy + 4 + ly * 8, 14, 16, 14), PAL.ink);
    k.line([[cx - 20, cy - 74], [cx, cy - 96], [cx + 20, cy - 74]], false, { w: 3 }); // hanging wire
  }
  // nervous paint drips (sweat)
  for (const [x, len] of [[-170, 70 + 60 * m], [160, 50 + 40 * m]]) k.shape([[x - 9, -560], [x + 9, -560], [x + 8, -560 + len], ...arc(x, -560 + len, 9, 11, 0, Math.PI, 8)], PAL.mint, { w: 3.5 });
  // mouth: wobbly worried line, or open
  const my = -300;
  if (m < .05) k.line([[-60, my], [-30, my - 8], [0, my + 2], [30, my - 8], [60, my]], false, { w: 5 });
  else k.shape([[-60, my], [-25, my - 10], [25, my - 10], [60, my], [40, my + 30 * m], [-40, my + 30 * m]], PAL.windowDark, { w: 5 });
  // the confession: paint peels down and the crack shows
  if (reveal > 0.01) {
    const y0 = -230, ph = 170 * reveal;
    k.shape([[-120, y0], [120, y0], [110, y0 + ph], [-110, y0 + ph]], PAL.plaster, { w: 4 });
    k.line([[-100, y0 + 10], [-50, y0 + ph * .5], [-10, y0 + ph * .2], [30, y0 + ph * .8], [70, y0 + ph * .4], [100, y0 + ph]], false, { w: 9, col: PAL.crack });
    k.shape([[-120, y0 + ph], [120, y0 + ph], [128, y0 + ph + 40 * reveal], [-60, y0 + ph + 26 * reveal]], PAL.mint, { w: 4.5 }); // curled flap
  }
}

// --- COZY: the bedroom that is just small ---------------------------------------
export function cozy(k, p) {
  rig(k, p, 480);
  const m = p.mouth ?? 0, sq = p.squeeze ?? .4, bow = 30 * sq;
  // the room box: walls bow inward when it admits it
  k.shape([[-260, -480], [260, -480], [260 + bow * .2, -240], [260, 0], [-260, 0], [-260 - bow * .2, -240]], "#3E3346", { line: false });
  k.shape([[-220, -440], [220, -440], [220 - bow, -240], [220, -70], [-220, -70], [-220 + bow, -240]], PAL.plaster, { shade: "#D6AF88" });
  k.shape([[-220, -70], [220, -70], [260, 0], [-260, 0]], PAL.woodLight);
  k.line([[-220, -440], [-260, -480]]); k.line([[220, -440], [260, -480]]);
  // eyes = two small curtained windows
  const P2 = { ...p, blink: p.blink ?? 0 };
  windowEye(k, -90, -340, 78, 84, P2, { lid: PAL.blush }); windowEye(k, 90, -340, 78, 84, P2, { lid: PAL.blush });
  for (const cx of [-90, 90]) { k.shape([[cx - 50, -392], [cx - 30, -392], [cx - 40, -290]], PAL.blush, { w: 3.5 }); k.shape([[cx + 30, -392], [cx + 50, -392], [cx + 40, -290]], PAL.blush, { w: 3.5 }); }
  // mouth: a sigh
  if (m < .05) k.line(arc(0, -248, 30, 10, 0.2, Math.PI - .2, 10), false, { w: 5 });
  else k.shape(ellipse(0, -246, 22 + 6 * m, 14 + 22 * m, 20), PAL.windowDark, { w: 5 });
  // the bed, jammed wall to wall, squashed
  k.shape(rrect(-216 + bow * .6, -170, 432 - bow * 1.2, 110, 18), PAL.bed, { shade: PAL.bedShade });
  k.shape(rrect(-200 + bow * .6, -200, 120, 52, 20), PAL.pillow, { w: 4.5 });
  k.shape(rect(-226 + bow * .6, -220, 20, 160), PAL.wood, { w: 4.5 }); k.shape(rect(206 - bow * .6, -190, 20, 130), PAL.wood, { w: 4.5 });
}

// --- PLACARD: the yard sign with the honest rider ---------------------------------
export function placard(k, p, txt = "MOTIVATED SELLER!") {
  rig(k, p, 700);
  const m = p.mouth ?? 0, sw = p.swing ?? 0, wd = p.wide ?? 0, rid = p.rider ?? 1;
  k.blob(ellipse(-150, 6, 60, 12, 16), "rgba(60,40,30,0.2)");
  k.shape(rect(-170, -640, 36, 646), PAL.post);                     // post
  k.shape(rect(-176, -640, 400, 30), PAL.post);                     // arm
  const bx = 40 + sw * 30, by = -440;                               // board hangs from the arm
  k.line([[bx - 120, -610], [bx - 120 + sw * 10, by - 125]], false, { w: 3 }); k.line([[bx + 120, -610], [bx + 120 + sw * 10, by - 125]], false, { w: 3 });
  // rider strip hangs UNDER the board on two rings
  if (rid > 0.01) {
    const ry = by + 125 + 14 + (1 - rid) * -60;
    k.line([[bx - 110, by + 122], [bx - 110, ry + 4]], false, { w: 3 }); k.line([[bx + 110, by + 122], [bx + 110, ry + 4]], false, { w: 3 });
    k.shape(rrect(bx - 175, ry, 350, 66, 8), p.riderCol || PAL.signRed);
    const [X, Y] = k.deform(bx, ry + 34), S = (p.s ?? 1), c = k.c;
    c.save(); c.translate(X, Y); c.rotate(-0.015 + Math.sin(k.seed * 1.7) * .01); c.scale(S * (p.sx ?? 1), S * (p.sy ?? 1));
    c.font = "900 40px 'Arial Black', Impact, sans-serif"; const tw = c.measureText(txt).width, f = Math.min(1, 320 / tw);
    c.scale(f, f); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#FFF6E4"; c.fillText(txt, 0, 2); c.restore();
  }
  k.shape(rrect(bx - 175, by - 125, 350, 250, 14), PAL.sign);
  k.shape(rrect(bx - 158, by - 108, 316, 216, 10), null, { w: 3, col: PAL.signRed });
  const [lx, ly] = look(p), bl = p.blink ?? 0;
  for (const cx of [bx - 70, bx + 70]) { k.shape(ellipse(cx, by - 30, 40, 44 * (1 - .85 * bl), 24), "#FFFFFF", { w: 5 }); if (bl < .6) k.blob(ellipse(cx + lx * 14, by - 24 + ly * 12, 16, 18 * (1 - bl), 14), PAL.ink); }
  if (p.sweat) for (const [x, y] of [[bx + 130, by - 70], [bx - 135, by - 40]]) k.shape([[x, y - 18], [x + 9, y + 4], ...[[x, y + 12]], [x - 9, y + 4]], "#BFE3F2", { w: 3 });
  if (m < .05) k.line(arc(bx, by + 40, 60, 18 * (p.smile ?? 1), .2, Math.PI - .2, 12), false, { w: 5 });
  else { k.shape([...arc(bx, by + 34, 70 * (1 + .2 * wd), (20 + 46 * m) * (1 - .3 * wd), 0, Math.PI, 16)], PAL.windowDark, { w: 5 }); k.blob(ellipse(bx, by + 40 + 34 * m * (1 - .3 * wd), 34, 12 * m + 4, 14), "#D9655A"); }
}

// --- the raccoon band (attic) ---------------------------------------------------------
export function raccoon(k, p) {
  rig(k, p, 240);
  const hit = p.hit ?? 0, ins = p.ins || "drum", [lx] = look(p);
  k.shape([[60, -40], [150, -90], [170, -70], [80, -20]], PAL.coon, { w: 4.5 });                 // tail
  for (let i = 0; i < 3; i++) k.line([[85 + i * 26, -50 - i * 14], [95 + i * 26, -30 - i * 14]], false, { w: 7 });
  k.shape(ellipse(0, -70, 70, 72, 26), PAL.coon);                                                    // body
  k.shape(ellipse(0, -60, 40, 44, 20), "#C9C6CC", { w: 3 });                                         // belly
  k.shape(ellipse(0, -160, 58, 48, 24), PAL.coon);                                                   // head
  k.shape([[-48, -196], [-34, -232], [-18, -200]], PAL.coon, { w: 4 }); k.shape([[48, -196], [34, -232], [18, -200]], PAL.coon, { w: 4 });
  k.shape([[-56, -168], [-8, -178], [0, -160], [8, -178], [56, -168], [40, -142], [0, -150], [-40, -142]], PAL.coonDark, { w: 3.5 }); // mask
  for (const cx of [-24, 24]) { k.blob(ellipse(cx, -163, 10, 11, 12), "#FFFFFF"); k.blob(ellipse(cx + lx * 4, -161, 5, 6, 10), PAL.ink); }
  k.blob(ellipse(0, -132, 8, 6, 10), PAL.ink);
  k.line(arc(0, -126, 14, 8 + 6 * hit, .3, Math.PI - .3, 8), false, { w: 3.5 });                   // grin
  if (ins === "drum") {
    k.shape(rrect(-80, -40, 160, 50, 10), PAL.signRed, { w: 4.5 }); k.shape(ellipse(0, -40, 80, 16, 24), "#F4EFE6", { w: 4.5 });
    for (const sgn of [-1, 1]) { const up = (sgn > 0 ? hit : 1 - hit); k.line([[sgn * 56, -92], [sgn * (36 - 12 * up), -44 - 80 * up]], false, { w: 8, col: PAL.woodShade, blunt: true }); }
  } else if (ins === "guitar") {
    k.shape(ellipse(-10, -54, 44, 36, 22), PAL.roof, { w: 4.5 }); k.blob(ellipse(-10, -54, 10, 10, 10), PAL.ink);
    k.shape([[20, -70], [110, -130 + hit * 6], [118, -118 + hit * 6], [28, -58]], PAL.wood, { w: 4 });
    k.line([[-50, -84], [-20, -50 - 16 * hit]], false, { w: 9, col: PAL.coon, blunt: true });
  } else {
    k.shape(rect(-90, -46, 180, 40), PAL.ink, { w: 4 }); for (let i = 0; i < 7; i++) k.shape(rect(-82 + i * 24, -42, 20, 28), "#FFF6E4", { w: 2.5 });
    for (const sgn of [-1, 1]) k.line([[sgn * 50, -96], [sgn * (40 + 10 * (sgn > 0 ? hit : 1 - hit)), -48 - 10 * hit]], false, { w: 9, col: PAL.coon, blunt: true });
  }
}
