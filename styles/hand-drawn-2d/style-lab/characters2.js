// characters2.js - Duchess (the listing house), the street, props, balloons, memory bubble.
import { PAL, rect, rrect, ellipse, arc, bez, mulberry } from "./ink.js";
import { rig, windowEye } from "./characters.js";

export const HOUSES = {
  duchess: { w: 380, h: 560, roof: "mansard", wall: "#C9B3D9", shade: "#A68DBA", roofCol: "#5E4A78", roofShade: "#46365C", eyeY: -420, eyeW: 92, eyeH: 112, eyeDX: 92, door: "door", lid: "#E8A0A0", attic: true, lashes: true, brow: "#5E4A78" },
  blue:    { w: 360, h: 330, roof: "flat", wall: "#7FA7C9", shade: "#5C86AA", roofCol: "#4A4458", roofShade: "#35303F", eyeY: -220, eyeW: 84, eyeH: 88, eyeDX: 86, door: "door", lid: "#F2B84B", brow: "#4A4458" },
  garage:  { w: 420, h: 300, roof: "gable", wall: "#A9C28F", shade: "#87A06E", roofCol: "#6B5B53", roofShade: "#4E423C", eyeY: -230, eyeW: 76, eyeH: 70, eyeDX: 110, door: "garage", lid: "#C8553D", brow: "#6B5B53" },
  pink:    { w: 330, h: 300, roof: "aframe", wall: "#E8A0A0", shade: "#C97F80", roofCol: "#4F8A8B", roofShade: "#356566", eyeY: -200, eyeW: 76, eyeH: 82, eyeDX: 76, door: "door", lid: "#8DA47E", closet: true, brow: "#356566" },
};

// text that rides the character's deform (so it squashes and boils with it)
export function inkText(k, txt, x, y, size, col, maxW = 1e9, rot = 0, font = "900 SIZEpx 'Arial Black', Impact, sans-serif") {
  const [X, Y] = k.deform(x, y), c = k.c, jx = Math.sin(k.seed * 2.3) * 1.2, jy = Math.cos(k.seed * 1.9) * 1.2;
  const [X2] = k.deform(x + 100, y), S = Math.abs(X2 - X) / 100;
  c.save(); c.translate(X + jx, Y + jy); c.rotate(rot + Math.sin(k.seed * 1.3) * .008); c.scale(S, S);
  c.font = font.replace("SIZE", size); const tw = c.measureText(txt).width; const f = Math.min(1, maxW / tw); c.scale(f, f);
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(txt, 0, 0); c.restore();
}

export function house(k, p, cfg) {
  const { w, h } = cfg, rh = cfg.roof === "aframe" ? w * .85 : cfg.roof === "mansard" ? 150 : cfg.roof === "flat" ? 0 : w * .5;
  rig(k, p, h + rh);
  const m = p.mouth ?? 0, br = p.brow ?? 0, wd = p.wide ?? 0;
  k.blob(ellipse(0, 6, w * .66, 24, 28), "rgba(60,40,30,0.18)");
  if (cfg.roof === "gable" || cfg.roof === "aframe") {
    k.shape([[-w / 2 + 4, -h + 14], [0, -h - rh + 22], [w / 2 - 4, -h + 14]], cfg.wall, { shade: cfg.shade, w: 4 });
    if (cfg.attic) k.shape(ellipse(0, -h - rh * .42, 32, 32, 22), PAL.windowDark, { w: 5 });
  }
  if (cfg.roof === "mansard") {
    k.shape([[-w / 2 - 16, -h + 6], [-w / 2 + 34, -h - rh], [w / 2 - 34, -h - rh], [w / 2 + 16, -h + 6]], cfg.roofCol, { shade: cfg.roofShade });
    for (let i = 1; i < 4; i++) k.line([[-w / 2 - 16 + i * 12, -h + 6 - i * 38], [w / 2 + 16 - i * 12, -h + 6 - i * 38]], false, { w: 2.5, alpha: .45 });
    k.shape(rect(-w / 2 + 40, -h - rh - 20, w - 80, 24), cfg.roofShade, { w: 4.5 });
  }
  k.shape(rrect(-w / 2, -h, w, h, 16), cfg.wall, { shade: cfg.shade });
  if (cfg.roof === "gable" || cfg.roof === "aframe") k.shape([[-w / 2 - 48, -h + 26], [-20, -h - rh], [20, -h - rh], [w / 2 + 48, -h + 26], [w / 2 + 26, -h + 44], [0, -h - rh + 36], [-w / 2 - 26, -h + 44]], cfg.roofCol, { shade: cfg.roofShade });
  if (cfg.roof === "flat") { k.shape(rect(-w / 2 - 24, -h - 34, w + 48, 40), cfg.roofCol, { shade: cfg.roofShade }); }
  if (cfg.roof === "mansard" && cfg.attic) {
    k.shape(rrect(-46, -h - rh + 30, 92, 96, 40), PAL.roofShade, { w: 5 });
    const op = p.attic ?? 0; // shutters fly open
    k.shape(ellipse(0, -h - rh + 82, 34, 38, 22), op > .05 ? "#2A2233" : PAL.windowDark, { w: 5 });
    if (op > .05) { k.shape([[-34, -h - rh + 50], [-34 - 50 * op, -h - rh + 40], [-34 - 50 * op, -h - rh + 124], [-34, -h - rh + 114]], cfg.wall, { w: 4 }); k.shape([[34, -h - rh + 50], [34 + 50 * op, -h - rh + 40], [34 + 50 * op, -h - rh + 124], [34, -h - rh + 114]], cfg.wall, { w: 4 }); }
  }
  // brows
  for (const sgn of [-1, 1]) { const cx = sgn * cfg.eyeDX, y = cfg.eyeY - cfg.eyeH / 2 - 26, t = -br * 16 * sgn; k.shape([[cx - 52, y - t], [cx + 52, y + t], [cx + 46, y + 18 + t], [cx - 46, y + 18 - t]], cfg.brow, { w: 4.5 }); }
  for (const sgn of [-1, 1]) windowEye(k, sgn * cfg.eyeDX, cfg.eyeY, cfg.eyeW, cfg.eyeH, p, { lid: cfg.lid });
  if (cfg.lashes) for (const sgn of [-1, 1]) for (let i = 0; i < 3; i++) { const cx = sgn * cfg.eyeDX + sgn * (cfg.eyeW / 2 - 6), y = cfg.eyeY - cfg.eyeH / 2 + 18 + i * 16; k.line([[cx, y], [cx + sgn * 26, y - 14 + i * 6]], false, { w: 4 }); }
  // mouth
  if (cfg.door === "garage") {
    const gw = 230, gh = 170, lift = Math.max(p.garage ?? 0, m * .22), gx = -gw / 2, gy = -gh;
    k.shape(rect(gx, gy, gw, gh), "#2A2233", { w: 5 });
    if (p.boxes) { const r = mulberry(5); const fall = p.topple ?? 0;
      for (let row = 0; row < 4; row++) for (let i = 0; i < 4; i++) { if (row === 3 && i === 2) continue; const bw = 54, bh = 40, x = gx + 8 + i * 56, y = -bh - row * 41 - 2; k.shape(rect(x + (r() - .5) * 4, y, bw, bh), r() < .5 ? "#C9A27A" : "#B48A62", { w: 3.5 }); }
      const bx = gx + 8 + 2 * 56 + fall * 70, by = -40 - 3 * 41 - 2 + fall * fall * 125; k.c.save(); k.shape([[bx, by], [bx + 54, by + fall * 12], [bx + 54 - fall * 10, by + 40 + fall * 12], [bx - fall * 10, by + 40]], "#C9A27A", { w: 3.5 }); k.c.restore(); }
    const dh = gh * (1 - lift);
    if (dh > 4) { k.shape(rect(gx, gy, gw, dh), "#F4EFE6"); for (let i = 1; i < 4; i++) if (i * 42 < dh - 6) k.line([[gx + 8, gy + i * 42], [gx + gw - 8, gy + i * 42]], false, { w: 2.5 }); }
  } else {
    const dw = (84 + 40 * m) * (1 + .25 * wd), top = -130 - 22 * m;
    if (m < .05) { k.shape(rrect(-42, -130, 84, 130, 38), cfg.roofShade); k.blob(ellipse(24, -62, 7, 7, 8), PAL.junie); }
    else {
      k.shape([...arc(0, top + dw / 2, dw / 2, dw / 2, Math.PI, Math.PI * 2, 14), [dw / 2, 0], [-dw / 2, 0]], PAL.windowDark);
      if (cfg.closet && p.closet) { k.line([[-dw / 2 + 10, top + dw / 2 + 4], [dw / 2 - 10, top + dw / 2 + 4]], false, { w: 4, col: PAL.woodLight }); k.line([[0, top + dw / 2 + 4], [0, top + dw / 2 + 14], [-22, top + dw / 2 + 34], [22, top + dw / 2 + 34], [0, top + dw / 2 + 14]], false, { w: 3, col: "#FFF6E4" }); }
      else k.blob(ellipse(0, -14, dw * .36, 16 + 10 * m, 18), "#D9655A");
      k.shape([[dw / 2, -4], [dw / 2 + 40 * (1 - m * .5), -18], [dw / 2 + 40 * (1 - m * .5), top + 30], [dw / 2, top + dw / 2 - 6]], cfg.roofShade, { w: 5 });
    }
  }
  if (p.drip !== undefined) { // leaky roof: a drop falls from the eave into a bucket
    const x = w / 2 - 20, y0 = -h + 10, y1 = -90, y = y0 + (y1 - y0) * p.drip * p.drip;
    k.shape(rrect(x - 50, -96, 100, 96, 10), "#9AA3AD", { w: 5 }); k.shape(ellipse(x, -96, 50, 13, 18), "#5D6E7E", { w: 4 });
    if (p.drip < 1) k.shape([[x, y - 36], [x + 16, y], ...arc(x, y, 16, 16, 0, Math.PI, 8), [x - 16, y]], "#8FC6E8", { w: 4 });
    else k.line(arc(x, -64, 22, 10, Math.PI, Math.PI * 2, 8), false, { w: 3, col: "#8FC6E8" });
  }
}

export function shoe(k, p) { // POV sneaker + trouser leg coming down from the top of frame (no person shown)
  rig(k, p, 300);
  k.shape([[-40, -900], [40, -900], [46, -110], [-46, -110]], "#4F5D75");
  k.shape(rect(-44, -130, 88, 40), "#FFF6E4", { w: 4 });
  k.shape([[-60, -100], [40, -110], [120, -60], [130, -20], [-60, -10]], PAL.signRed);
  k.shape(rrect(-66, -24, 206, 28, 12), "#FFF6E4", { w: 5 });
  for (let i = 0; i < 3; i++) k.line([[10 + i * 22, -96 + i * 10], [30 + i * 22, -80 + i * 10]], false, { w: 3.5, col: "#FFF6E4" });
}

export function easel(k, p) { // OPEN HOUSE easel sign
  rig(k, p, 420);
  k.line([[-90, 0], [-20, -400]], false, { w: 10, col: PAL.woodShade, blunt: true }); k.line([[90, 0], [20, -400]], false, { w: 10, col: PAL.woodShade, blunt: true });
  k.shape(rrect(-150, -380, 300, 200, 12), PAL.sign); k.shape(rrect(-136, -366, 272, 172, 8), null, { w: 3, col: PAL.teal });
  inkText(k, "OPEN", 0, -318, 62, PAL.tealDark, 250); inkText(k, "HOUSE", 0, -248, 62, PAL.tealDark, 250);
  k.shape([[-60, -180], [60, -180], [70, -150], [-70, -150]], PAL.wood, { w: 4 });
}

export function listingCard(k, p) { // the listing, hand-drawn
  rig(k, p, 700);
  k.shape(rrect(-300, -700, 600, 700, 26), "#FFFDF6", { shade: "#EFE6D2" });
  k.shape(rect(-250, -650, 500, 300), PAL.plaster, { shade: "#D6AF88" });
  k.shape(rrect(-200, -470, 200, 70, 14), PAL.bed, { w: 4 }); k.shape(rect(-140, -620, 90, 90), PAL.window, { w: 4 }); // tiny room sketch
  for (let i = 0; i < 4; i++) k.line([[-250, -300 + i * 48], [-250 + [430, 380, 450, 300][i], -300 + i * 48]], false, { w: 5, col: "#B9AFA5" });
  const st = p.stamp ?? 0;
  if (st > 0.01) { const sc = 1 + (1 - st) * 1.4; k.c.save(); k.c.globalAlpha = Math.min(1, st * 1.5);
    const [X, Y] = k.deform(0, -260), c = k.c, S = (p.s ?? 1) * sc; c.translate(X, Y); c.rotate(-.12); c.scale(S, S);
    c.strokeStyle = PAL.signRed; c.lineWidth = 10; c.strokeRect(-230, -80, 460, 160);
    c.font = "900 120px 'Arial Black', Impact, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = PAL.signRed; c.fillText("“COZY”", 0, 8); c.restore(); }
}

export function balloon(k, x, y, w, h, tx, ty, txt, pop = 1, size = 70) { // speech balloon, pops in with overshoot
  if (pop <= 0.01) return;
  const s = pop, cx = x, cy = y, P = [];
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; P.push([cx + Math.cos(a) * w / 2 * s, cy + Math.sin(a) * h / 2 * s]); }
  const save = k.deform; k.deform = (a, b) => [a, b];
  const ang = Math.atan2(ty - cy, tx - cx), bx = cx + Math.cos(ang) * w * .38 * s, by = cy + Math.sin(ang) * h * .38 * s, nx = -Math.sin(ang) * 26 * s, ny = Math.cos(ang) * 26 * s;
  k.shape([[bx + nx, by + ny], [cx + (tx - cx) * .9 * s, cy + (ty - cy) * .9 * s], [bx - nx, by - ny]], "#FFFDF6", { w: 5 });
  k.shape(P, "#FFFDF6", { w: 6 });
  k.c.save(); k.c.translate(cx, cy); k.c.scale(s, s); k.c.translate(-cx, -cy);
  inkText(k, txt, cx, cy + 4, size, PAL.ink, w * .82); k.c.restore();
  k.deform = save;
}

export function bubble(k, cx, cy, R, alpha, draw) { // memory bubble: a painted cloud with a vignette inside
  if (alpha <= 0.01) return;
  const c = k.c, save = k.deform; k.deform = (a, b) => [a, b];
  const P = []; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, r = R * (1 + .07 * Math.sin(a * 7)); P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * .82]); }
  c.save(); c.globalAlpha = alpha;
  k.shape(P, "#FFF6E4", { w: 6 });
  c.save(); c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip(); draw(k, cx, cy, R); c.restore();
  k.line(P, true, { w: 6 });
  for (const [dx, dy, r] of [[R * .35, R * .95, 30], [R * .2, R * 1.18, 18]]) k.shape(ellipse(cx + dx, cy + dy, r, r * .85, 16), "#FFF6E4", { w: 5 });
  c.restore(); k.deform = save;
}
export const VIGNETTES = {
  kitchen(k, cx, cy, R) { // morning sun across a kitchen table
    k.shape(rect(cx - R, cy - R, 2 * R, 2 * R), "#F6DDB0", { line: false });
    k.shape(rect(cx - 150, cy - 190, 170, 150), "#CDEBF5", { w: 5 }); k.line([[cx - 65, cy - 190], [cx - 65, cy - 40]], false, { w: 4 }); k.line([[cx - 150, cy - 115], [cx + 20, cy - 115]], false, { w: 4 });
    k.blob(ellipse(cx - 100, cy - 150, 34, 34, 18), "#FFD25E");
    k.c.save(); k.c.globalAlpha = .35; k.blob([[cx - 150, cy - 40], [cx + 20, cy - 40], [cx + 260, cy + 160], [cx - 20, cy + 200]], "#FFE7A0"); k.c.restore();
    k.shape(rect(cx - 220, cy + 60, 440, 30), PAL.wood, { w: 5 }); k.line([[cx - 190, cy + 90], [cx - 190, cy + 230]], false, { w: 8 }); k.line([[cx + 190, cy + 90], [cx + 190, cy + 230]], false, { w: 8 });
    k.shape(ellipse(cx + 60, cy + 46, 40, 14, 16), "#FFFDF6", { w: 4 }); k.shape(rrect(cx + 120, cy + 10, 44, 50, 8), PAL.blush, { w: 4 });
  },
  kids(k, cx, cy, R) { // three pencil height marks on a door frame
    k.shape(rect(cx - R, cy - R, 2 * R, 2 * R), "#E9D7BC", { line: false });
    k.shape(rect(cx - 60, cy - R, 120, 2 * R), "#F7F1E6", { w: 5 });
    [[-60, "#4F8A8B"], [30, "#C8553D"], [110, "#8DA47E"]].forEach(([y, col], i) => { k.line([[cx - 56, cy - 10 - y], [cx + 36, cy - 10 - y]], false, { w: 6, col }); k.blob(ellipse(cx + 70 + i * 12, cy - 12 - y, 12, 12, 10), col); });
    k.shape([[cx - 200, cy + 200], [cx - 180, cy + 40], [cx - 130, cy + 40], [cx - 110, cy + 200]], PAL.junie, { w: 4 }); k.shape(ellipse(cx - 155, cy + 10, 34, 34, 16), PAL.blush, { w: 4 });
  },
  door(k, cx, cy, R, t = 0) { // the back door that sticks in July: sun overhead, door wobbles
    k.shape(rect(cx - R, cy - R, 2 * R, 2 * R), "#F6C89F", { line: false });
    k.blob(ellipse(cx + 150, cy - 160, 60, 60, 22), "#FFD25E"); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.line([[cx + 150 + Math.cos(a) * 76, cy - 160 + Math.sin(a) * 76], [cx + 150 + Math.cos(a) * 104, cy - 160 + Math.sin(a) * 104]], false, { w: 5, col: "#E8A23A" }); }
    const wob = Math.sin(t * 40) * 6;
    k.shape(rect(cx - 130, cy - 170, 220, 380), PAL.wood, { w: 5 });
    k.shape(rect(cx - 112 + wob, cy - 152, 184, 362), PAL.teal); k.blob(ellipse(cx + 50 + wob, cy + 30, 10, 10, 10), PAL.junie);
    k.line([[cx - 150, cy - 60], [cx - 125 + wob, cy - 60]], false, { w: 4 }); k.line([[cx - 150, cy + 40], [cx - 125 + wob, cy + 40]], false, { w: 4 });
  },
};
