// Clay titles and tags in output pixels, plus a measurable layout report (safe zone + overlaps).
import * as THREE from "three";
import { clay, slab, word, mesh } from "./clay.js";
import { uiY } from "./studio.js";

export const SAFE = { x0: 110, x1: 930, y0: 300, y1: 1250 };
const cache = new Map();
export const U = (color) => { if (!cache.has(color)) cache.set(color, clay(color, { tile: 700, depth: 2.2, mottle: 0.06, still: true, rough: 0.7 })); return cache.get(color); };

// one line of chunky clay letters; (x, y) = centre in pixels from the top-left. Shrinks to maxW.
export function headline(text, o) {
  const size = o.size ?? 130, g = new THREE.Group(), w = word(text, size, U(o.color ?? 0xfff4e0), { depth: size * 0.2, bevel: size * 0.05, track: o.track ?? 0.02, wonk: o.wonk ?? 0.05, font: o.font });
  w.position.y = -size * 0.36; // letters sit on a baseline; centre the cap height
  g.add(w);
  // fit the real extruded outline (bevel and wonk included), leaving room for the pop overshoot
  g.rotation.set(o.tipX ?? 0.2, o.tipY ?? 0, o.roll ?? 0); g.updateMatrixWorld(true);
  const real = new THREE.Box3().setFromObject(g, true), maxW = Math.min(o.maxW ?? 776, 776), s = Math.min(1, maxW / (real.max.x - real.min.x));
  g.scale.setScalar(s); g.position.set(o.x ?? 540, uiY(o.y), o.z ?? 0);
  g.userData = { id: o.id ?? text, letters: w.userData.letters, text };
  return g;
}
// a rolled-flat clay tag with lettering pressed on it
export function tag(text, o) {
  const size = o.size ?? 40, font = o.font ?? "Space Mono", g = new THREE.Group();
  const w = word(text, size, U(o.color ?? 0x2b2440), { font, depth: 8, bevel: size * 0.025, track: o.track ?? 0.0, wonk: 0.02 });
  const maxW = (o.maxW ?? SAFE.x1 - SAFE.x0) - size * 1.4, s = Math.min(1, maxW / w.userData.width);
  const bw = w.userData.width + size * 1.3, bh = size * 1.62;
  g.add(mesh(slab(bw, bh, 22, bh * 0.4, { lump: 2.2, freq: 0.016, res: 7, maxSeg: 90 }), U(o.bg ?? 0xfff4e0), 0, 0, -12));
  w.position.set(0, -size * 0.35, 6);
  g.add(w);
  g.scale.setScalar(s); g.position.set(o.x ?? 540, uiY(o.y), o.z ?? 0); g.rotation.set(o.tipX ?? 0.1, 0, o.roll ?? 0);
  g.userData = { id: o.id ?? text, text };
  return g;
}
export function measure(group) {
  const out = [], v = new THREE.Box3();
  group.updateMatrixWorld(true);
  for (const c of group.children) {
    if (!c.userData.id || !c.visible) continue;
    v.setFromObject(c, true);
    out.push({ id: c.userData.id, x0: Math.round(v.min.x), x1: Math.round(v.max.x), y0: Math.round(1920 - v.max.y), y1: Math.round(1920 - v.min.y) });
  }
  const issues = [];
  out.forEach((a, i) => {
    if (a.x0 < 110 || a.x1 > SAFE.x1 || a.y0 < SAFE.y0 - 10 || a.y1 > SAFE.y1) issues.push(`outside safe zone: ${a.id} [${a.x0},${a.y0}..${a.x1},${a.y1}]`);
    for (let j = i + 1; j < out.length; j++) { const b = out[j]; if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) issues.push(`overlap: ${a.id} x ${b.id}`); }
  });
  return { boxes: out, issues };
}
