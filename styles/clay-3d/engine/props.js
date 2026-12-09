// Original clay miniature props: house, people, bathtub, yard dressing, maps, planet.
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { clay, slab, blob, lathe, snake, mesh, rng, noise3, shapesFromLoops, word } from "./clay.js";

export const C = {
  butter: 0xf6c65b, butterDark: 0xdb9f3c, roof: 0xd2503a, roofDark: 0xaa3a2c, teal: 0x1f8f8a, cream: 0xfff3da, glass: 0x8fd3ea,
  brick: 0xb86446, wood: 0x9a6238, grass: 0x7fb84a, grass2: 0x95c85a, leaf: 0x4f9a52, leaf2: 0x6cb356, stone: 0xcdbfae,
  white: 0xfbf6ee, water: 0x58b6e0, sea: 0x3f9fc9, pink: 0xf28f8f, coral: 0xff6a4d, navy: 0x2b3a67, mustard: 0xe3a124,
  plum: 0x8a4f7d, ink: 0x1c1714, red: 0xd83a34, sand: 0xe7cf9a, sage: 0xa9c78a, gold: 0xf2c33b,
};
const mats = new Map();
export const M = (color, o) => { const k = color + JSON.stringify(o || {}); if (!mats.has(k)) mats.set(k, clay(color, o)); return mats.get(k); };

// ---------- the house ----------
export function house(o = {}) {
  const w = o.w ?? 2.4, d = o.d ?? 2.0, h = o.h ?? 1.35, rh = o.roofH ?? w * 0.42, g = new THREE.Group();
  const big = o.detail ?? 1; // size of windows/door/shingles relative to the base cottage
  const wall = M(o.wall ?? C.butter), trim = M(C.cream), roof = M(C.roof), roof2 = M(C.roofDark);
  g.add(mesh(slab(w, h, d, 0.09, { lump: 0.014, maxSeg: 56 }), wall, 0, h / 2, 0));
  // gables
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2 + 0.05, 0), new THREE.Vector2(w / 2 - 0.05, 0), new THREE.Vector2(0, rh - 0.05)]);
  const gg = new THREE.ExtrudeGeometry(tri, { depth: 0.09, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 });
  for (const s of [1, -1]) g.add(mesh(gg, wall, 0, h - 0.03, s * (d / 2 - 0.1) - 0.045));
  // roof slopes with rows of pressed shingles
  const run = w / 2 + 0.22, slope = Math.atan2(rh, w / 2), len = run / Math.cos(slope) + 0.06;
  for (const s of [-1, 1]) {
    const side = new THREE.Group();
    side.position.set(0, h + rh + 0.05, 0); side.rotation.z = -s * slope;
    side.add(mesh(slab(len, 0.14, d + 0.34, 0.06, { maxSeg: 40 }), roof2, (s * len) / 2, 0, 0));
    const tile = 0.25 * big, rows = Math.max(3, Math.round((len - 0.04) / (tile * 0.82))), cols = Math.max(4, Math.round((d + 0.3) / tile));
    const sg = slab(((len - 0.04) / rows) * 1.28, 0.065 * big, ((d + 0.3) / cols) * 0.93, 0.03 * big, { lump: 0.006, res: 0.03 * big });
    const inst = new THREE.InstancedMesh(sg, M(C.roof), rows * cols), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), r = rng(7 + s);
    let i = 0;
    for (let row = 0; row < rows; row++) for (let c = 0; c < cols; c++) {
      const x = s * (0.1 + (row + 0.35) * ((len - 0.14) / rows)), z = -(d + 0.3) / 2 + (c + 0.5) * ((d + 0.3) / cols) + (row % 2 ? 0.03 : -0.03) * big;
      e.set(0, (r() - 0.5) * 0.08, -s * 0.09 + (r() - 0.5) * 0.04);
      m4.compose(new THREE.Vector3(x, 0.085 + 0.01 * big, z), q.setFromEuler(e), new THREE.Vector3(1, 1, 1));
      inst.setMatrixAt(i, m4);
      inst.setColorAt(i, new THREE.Color().setScalar(0.9 + r() * 0.2));
      i++;
    }
    inst.castShadow = inst.receiveShadow = true;
    side.add(inst); g.add(side);
  }
  g.add(mesh(snake([[0, h + rh + 0.14, -d / 2 - 0.17], [0, h + rh + 0.15, 0], [0, h + rh + 0.14, d / 2 + 0.17]], 0.09), roof2));
  // chimney
  const cx = w * 0.26, cy = h + rh * (1 - cx / (w / 2));
  const ch = new THREE.Group(); ch.position.set(cx, cy + 0.36 * big, -d * 0.18);
  ch.add(mesh(slab(0.32 * big, 0.8 * big, 0.32 * big, 0.05), M(0xd0805a)), mesh(slab(0.42 * big, 0.11 * big, 0.42 * big, 0.04), M(C.cream), 0, 0.42 * big, 0));
  g.add(ch); g.userData.chimney = new THREE.Vector3(cx, cy + 0.84 * big, -d * 0.18);
  // door, step, windows on the front (+z) and sides
  const fz = d / 2;
  const frame = (cx, cy, cz, fw, fh, rotY = 0) => {
    const f = new THREE.Group(); f.position.set(cx, cy, cz); f.rotation.y = rotY;
    f.add(mesh(slab(fw, fh, 0.07, 0.03), M(C.glass, { rough: 0.35, depth: 0.006 }), 0, 0, 0.005));
    const a = fw / 2 + 0.015, b = fh / 2 + 0.015, tr = 0.04 * big;
    for (const [p, q] of [[[-a, -b], [a, -b]], [[a, -b], [a, b]], [[a, b], [-a, b]], [[-a, b], [-a, -b]]]) f.add(mesh(snake([[...p, 0.05], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.052], [...q, 0.05]], tr), trim));
    f.add(mesh(snake([[0, -b, 0.055], [0, b, 0.055]], tr * 0.62), trim), mesh(snake([[-a, 0, 0.055], [a, 0, 0.055]], tr * 0.62), trim));
    return f;
  };
  const dw = 0.5 * big, dh = 0.88 * big;
  g.add(mesh(slab(dw, dh, 0.1, 0.05), M(C.teal), 0, dh / 2 + 0.02, fz));
  g.add(mesh(snake([[-dw / 2 - 0.035, 0.04, fz + 0.05], [-dw / 2 - 0.035, dh * 0.8, fz + 0.05], [-dw * 0.3, dh + 0.07, fz + 0.05], [dw * 0.3, dh + 0.07, fz + 0.05], [dw / 2 + 0.035, dh * 0.8, fz + 0.05], [dw / 2 + 0.035, 0.04, fz + 0.05]], 0.045 * big, { tension: 0.2 }), trim));
  g.add(mesh(blob(0.045 * big, { detail: 6 }), M(C.gold, { rough: 0.4 }), dw * 0.3, dh * 0.48, fz + 0.085));
  g.add(mesh(slab(dw + 0.3 * big, 0.1, 0.34 * big, 0.04), M(C.stone), 0, 0.05, fz + 0.17 * big));
  const ww = 0.46 * big, wh = 0.46 * big, free = (w - dw) / 2, cols = Math.max(1, Math.floor((free - 0.1) / (ww + 0.34 * big)));
  const storeys = Math.max(1, Math.floor((h - 0.2) / (wh + 0.42 * big)));
  for (let s = 0; s < storeys; s++) for (const side of [-1, 1]) for (let c = 0; c < cols; c++) {
    const x = side * (dw / 2 + (free / cols) * (c + 0.5)), y = 0.36 * big + wh / 2 + s * (wh + 0.45 * big);
    g.add(frame(x, y, fz, ww, wh));
    if (s === 0 && (o.flowerBoxes ?? true)) {
      const fb = new THREE.Group(); fb.position.set(x, y - wh / 2 - 0.13 * big, fz + 0.09);
      fb.add(mesh(slab(ww + 0.14, 0.13 * big, 0.17, 0.04), M(C.wood)));
      const r = rng(31 + c + side);
      for (let i = 0; i < 6; i++) fb.add(mesh(blob(0.05 * big, { detail: 5 }), M([C.coral, C.pink, C.gold, C.white][(r() * 4) | 0]), -ww / 2 + (i / 5) * ww, 0.09 * big + r() * 0.025, (r() - 0.5) * 0.06));
      g.add(fb);
    }
  }
  if (rh > 0.7 * big) {
    const rw = new THREE.Group(); rw.position.set(0, h + rh * 0.34, fz - 0.02);
    rw.add(mesh(new THREE.CylinderGeometry(0.19 * big, 0.19 * big, 0.08, 32).rotateX(Math.PI / 2), M(C.glass, { rough: 0.35, depth: 0.006 }), 0, 0, 0));
    const ring = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ring.push([Math.cos(a) * 0.21 * big, Math.sin(a) * 0.21 * big, 0.04]); }
    rw.add(mesh(snake(ring, 0.04 * big, { closed: true }), trim), mesh(snake([[0, -0.2 * big, 0.05], [0, 0.2 * big, 0.05]], 0.022 * big), trim), mesh(snake([[-0.2 * big, 0, 0.05], [0.2 * big, 0, 0.05]], 0.022 * big), trim));
    g.add(rw);
  }
  const sideCols = Math.max(1, Math.floor((d - 0.4) / (ww + 0.5 * big)));
  for (const s of [-1, 1]) for (let c = 0; c < sideCols; c++) g.add(frame(s * (w / 2), 0.36 * big + wh / 2, -d / 2 + (d / sideCols) * (c + 0.5), ww, wh, (s * Math.PI) / 2));
  g.userData.size = { w, d, h, rh };
  return g;
}

// ---------- clay folk (original peg-people) ----------
export function person(o = {}) {
  const skin = M(o.skin ?? 0xe9ac7e, { tile: 0.9 }), shirt = M(o.shirt ?? C.mustard, { tile: 0.9 }), pants = M(o.pants ?? C.navy, { tile: 0.9 });
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), lower = new THREE.Group();
  g.add(lower);
  for (const s of [-1, 1]) {
    lower.add(mesh(lathe([[0.001, 0], [0.065, 0.015], [0.07, 0.1], [0.06, 0.2], [0.001, 0.22]], { lump: 0.004 }), pants, s * 0.085, 0.05, 0));
    lower.add(mesh(blob(0.085, { s: [1, 0.62, 1.35], detail: 8 }), M(o.shoes ?? 0x5b3524, { tile: 0.9 }), s * 0.09, 0.053, 0.03));
  }
  body.position.y = 0.22;
  body.add(mesh(lathe([[0.001, 0], [0.15, 0.012], [0.19, 0.08], [0.18, 0.2], [0.14, 0.31], [0.085, 0.38], [0.001, 0.4]]), shirt));
  head.position.y = 0.38;
  const HR = 0.215;
  head.add(mesh(blob(HR, { s: [1.04, 0.98, 0.98], detail: 14, lump: 0.006 }), skin, 0, HR * 0.9, 0));
  const hy = HR * 0.9, onHead = (ax, ay, out = 0) => { const v = new THREE.Vector3(Math.sin(ax) * Math.cos(ay) * 1.04, Math.sin(ay) * 0.98, Math.cos(ax) * Math.cos(ay) * 0.98).multiplyScalar(HR + out); v.y += hy; return v; };
  const put = (m, v) => { m.position.copy(v); head.add(m); return m; };
  const eyeW = M(C.white, { depth: 0.002, tile: 0.7 }), ink = M(C.ink, { rough: 0.3, depth: 0.002 });
  const eyes = [], brows = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.copy(onHead(s * 0.37, 0.09, -0.014)); eye.lookAt(eye.position.clone().multiplyScalar(2).setY(eye.position.y)); head.add(eye);
    eye.add(mesh(blob(0.052, { s: [0.92, 1.08, 0.55], detail: 8, lump: 0.001 }), eyeW, 0, 0, 0));
    eye.add(mesh(blob(0.031, { detail: 7, lump: 0.0005 }), ink, 0, 0, 0.022));
    eye.add(mesh(new THREE.SphereGeometry(0.006, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.012, 0.014, 0.053, { cast: false }));
    eyes.push(eye);
    const a = onHead(s * 0.2, 0.55, 0.012), b = onHead(s * 0.39, 0.6, 0.012), c = onHead(s * 0.57, 0.5, 0.012);
    const br = mesh(snake([a.toArray(), b.toArray(), c.toArray()], 0.015), M(o.hair ?? 0x4a2a1a, { tile: 0.6 })); head.add(br); brows.push(br);
    put(mesh(blob(0.043, { s: [1, 0.72, 0.28], detail: 6, lump: 0.001 }), M(C.pink, { depth: 0.002 })), onHead(s * 0.62, -0.17, -0.004)).lookAt(onHead(s * 0.62, -0.17, 1).add(new THREE.Vector3()));
  }
  put(mesh(blob(0.036, { detail: 8, lump: 0.001 }), skin), onHead(0, -0.07, 0.012));
  const mouths = {};
  mouths.smile = mesh(snake([onHead(-0.27, -0.3, 0.006).toArray(), onHead(0, -0.43, 0.012).toArray(), onHead(0.27, -0.3, 0.006).toArray()], 0.016), M(0x9c3b3b));
  mouths.flat = mesh(snake([onHead(-0.2, -0.38, 0.006).toArray(), onHead(0, -0.37, 0.012).toArray(), onHead(0.2, -0.39, 0.006).toArray()], 0.015), M(0x9c3b3b));
  mouths.oh = mesh(blob(0.048, { s: [0.85, 1.15, 0.4], detail: 8, lump: 0.001 }), M(0x4a1418, { depth: 0.002 })); mouths.oh.position.copy(onHead(0, -0.37, -0.006));
  for (const m of Object.values(mouths)) head.add(m);
  const hairM = M(o.hair ?? 0x4a2a1a, { tile: 0.8 });
  const style = o.style ?? "curls", r = rng(o.seed ?? 4);
  if (style === "curls") for (let i = 0; i < 46; i++) { const ax = r() * Math.PI * 2, ay = 0.42 + r() * 1.1; if (Math.cos(ax) > 0.45 && ay < 0.82) continue; put(mesh(blob(0.062 + r() * 0.03, { detail: 5 }), hairM), onHead(ax, ay, 0.004)); }
  if (style === "bun") { for (let i = 0; i < 70; i++) { const ax = r() * Math.PI * 2, ay = 0.35 + r() * 1.2; if (Math.cos(ax) > 0.4 && ay < 0.8) continue; put(mesh(blob(0.07, { s: [1, 0.7, 1], detail: 5 }), hairM), onHead(ax, ay, -0.018)); } put(mesh(blob(0.095, { detail: 9 }), hairM), onHead(Math.PI, 1.05, 0.07)); }
  if (style === "cap") { const capM = M(o.cap ?? C.navy); put(mesh(blob(HR * 1.05, { s: [1.04, 0.56, 1.03], detail: 12, lump: 0.004 }), capM), new THREE.Vector3(0, hy + HR * 0.6, -0.012)); put(mesh(blob(0.1, { s: [1.25, 0.2, 0.95], detail: 8 }), capM), new THREE.Vector3(0, hy + HR * 0.62, HR * 0.98)); }
  body.add(head);
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.15, 0.285, 0);
    arm.add(mesh(snake([[0, 0, 0], [s * 0.095, -0.11, 0.006], [s * 0.135, -0.25, 0.012]], 0.047), shirt));
    arm.add(mesh(blob(0.058, { detail: 8 }), skin, s * 0.148, -0.298, 0.014));
    body.add(arm); arms.push(arm);
  }
  g.add(body);
  const api = {
    group: g, body, head, lower, armL: arms[0], armR: arms[1], eyes,
    blink(closed) { for (const e of eyes) e.scale.y = closed ? 0.12 : 1; },
    mouth(name) { for (const [k, m] of Object.entries(mouths)) m.visible = k === name; },
    pose(p = {}) { // all angles in radians; arms: raise (outwards) and swing (forwards)
      arms[0].rotation.set(-(p.swingL ?? 0), 0, -(p.raiseL ?? 0)); arms[1].rotation.set(-(p.swingR ?? 0), 0, p.raiseR ?? 0);
      head.rotation.set(p.nod ?? 0, p.turn ?? 0, p.tilt ?? 0); body.rotation.set(p.lean ?? 0, 0, p.sway ?? 0);
      body.position.y = 0.22 + (p.bob ?? 0);
    },
  };
  g.userData.person = api;
  api.mouth(o.mouth ?? "smile");
  return api;
}

// ---------- yard ----------
export function bathtub() {
  const g = new THREE.Group();
  const rr = (w, d, r, path) => { const s = path; s.moveTo(-w / 2 + r, -d / 2); s.lineTo(w / 2 - r, -d / 2); s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r); s.lineTo(w / 2, d / 2 - r); s.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2); s.lineTo(-w / 2 + r, d / 2); s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r); s.lineTo(-w / 2, -d / 2 + r); s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2); return s; };
  const shape = rr(1.0, 0.56, 0.24, new THREE.Shape()); shape.holes.push(rr(0.8, 0.38, 0.17, new THREE.Path()));
  const ring = new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 4, curveSegments: 16 });
  ring.rotateX(-Math.PI / 2);
  const white = M(C.white, { rough: 0.42, tile: 0.9, depth: 0.007 });
  g.add(mesh(ring, white, 0, 0.14, 0), mesh(slab(0.92, 0.09, 0.48, 0.04), white, 0, 0.15, 0));
  g.add(mesh(slab(0.82, 0.07, 0.4, 0.03), M(C.water, { rough: 0.18, depth: 0.012, tile: 0.7 }), 0, 0.31, 0));
  const r = rng(17);
  for (let i = 0; i < 16; i++) g.add(mesh(blob(0.035 + r() * 0.05, { detail: 7, lump: 0.002 }), M(C.white, { rough: 0.3, depth: 0.002 }), -0.34 + r() * 0.42, 0.36 + r() * 0.05, -0.14 + r() * 0.2));
  for (const x of [-0.34, 0.34]) for (const z of [-0.17, 0.17]) g.add(mesh(blob(0.062, { s: [1, 1.25, 1], detail: 7 }), M(C.gold, { rough: 0.4 }), x, 0.07, z));
  g.add(mesh(snake([[-0.45, 0.4, 0], [-0.45, 0.55, 0], [-0.35, 0.58, 0], [-0.31, 0.52, 0]], 0.028), M(C.gold, { rough: 0.35 })));
  return g;
}
export function tree(s = 1, seed = 1) {
  const g = new THREE.Group(), r = rng(seed);
  g.add(mesh(lathe([[0.001, 0], [0.19, 0.02], [0.12, 0.25], [0.1, 0.7], [0.001, 0.8]]), M(C.wood), 0, 0, 0));
  const leaves = [M(C.leaf), M(C.leaf2)];
  for (const [x, y, z, rr] of [[0, 1.15, 0, 0.55], [-0.36, 0.9, 0.12, 0.34], [0.38, 0.95, -0.05, 0.36], [0.08, 1.55, 0.05, 0.36]]) g.add(mesh(blob(rr, { detail: 11, lump: rr * 0.13, freq: 5 }), leaves[r() > 0.5 ? 1 : 0], x, y, z));
  g.scale.setScalar(s);
  return g;
}
export function flower(color, seed = 2) {
  const g = new THREE.Group(), r = rng(seed), h = 0.17 + r() * 0.1;
  g.add(mesh(snake([[0, 0, 0], [0.012, h * 0.5, 0], [0, h, 0]], 0.014), M(C.leaf)));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.add(mesh(blob(0.042, { s: [1, 0.45, 1], detail: 5 }), M(color), Math.cos(a) * 0.045, h, Math.sin(a) * 0.045)); }
  g.add(mesh(blob(0.027, { detail: 5 }), M(C.gold), 0, h + 0.018, 0));
  g.rotation.x = 0.22; g.rotation.y = r() * 6;
  return g;
}
export function tufts(n, area, avoid, seed = 8, color = C.grass2) {
  const geo = new THREE.ConeGeometry(0.022, 0.14, 7, 3); geo.translate(0, 0.06, 0);
  const inst = new THREE.InstancedMesh(geo, M(color, { tile: 0.8 }), n * 3), r = rng(seed), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let k = 0, guard = 0;
  while (k < n * 3 && guard++ < n * 20) {
    const x = area[0] + r() * (area[1] - area[0]), z = area[2] + r() * (area[3] - area[2]);
    if (avoid && avoid(x, z)) continue;
    for (let b = 0; b < 3 && k < n * 3; b++, k++) {
      e.set((r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7);
      const s = 0.6 + r() * 0.8;
      m4.compose(new THREE.Vector3(x + (r() - 0.5) * 0.05, 0, z + (r() - 0.5) * 0.05), q.setFromEuler(e), new THREE.Vector3(s, s, s));
      inst.setMatrixAt(k, m4);
    }
  }
  inst.count = k; inst.castShadow = inst.receiveShadow = true;
  return inst;
}
export function fence(from, to) {
  const g = new THREE.Group(), a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), len = a.distanceTo(b), n = Math.max(2, Math.round(len / 0.27)), white = M(C.cream);
  for (let i = 0; i <= n; i++) {
    const p = a.clone().lerp(b, i / n);
    const pk = new THREE.Group(); pk.position.copy(p); pk.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); pk.rotation.z = noise3(i, 3, 1) * 0.07;
    pk.add(mesh(slab(0.12, 0.5, 0.07, 0.035), white, 0, 0.25, 0), mesh(blob(0.068, { s: [0.92, 1, 0.55], detail: 6 }), white, 0, 0.5, 0));
    g.add(pk);
  }
  for (const y of [0.17, 0.37]) g.add(mesh(snake([[a.x, y, a.z - 0.05], [(a.x + b.x) / 2, y + 0.012, (a.z + b.z) / 2 - 0.05], [b.x, y, b.z - 0.05]], 0.032), white));
  return g;
}
export function cloud(s = 1, seed = 3, stringTo = 6) {
  const g = new THREE.Group(), m = M(C.white, { tile: 1.2, emissive: 0.18 });
  for (const [x, y, z, r] of [[0, 0, 0, 0.5], [-0.55, -0.1, 0.05, 0.34], [0.55, -0.08, -0.05, 0.38], [0.22, 0.25, 0, 0.34], [-0.25, 0.18, 0.03, 0.3], [0.95, -0.18, 0, 0.22]]) g.add(mesh(blob(r, { s: [1, 0.82, 0.72], detail: 10 }), m, x, y, z, { cast: false, receive: false }));
  if (stringTo) g.add(mesh(snake([[0, 0.3, 0], [0, stringTo, 0]], 0.008, { lump: 0 }), M(C.stone), 0, 0, 0, { cast: false }));
  g.scale.setScalar(s);
  return g;
}
export function ground(w, d, color = C.grass, o = {}) {
  const m = mesh(slab(w, 0.7, d, 0.22, { lump: 0.012, maxSeg: 90, freq: 1.3 }), M(color, { tile: 2.4, depth: 0.03, mottle: 0.16, still: true }), 0, -0.35 - 0.012, 0, { cast: o.cast ?? false });
  return m;
}

// ---------- football field (long axis = z) : 1 unit = 40 ft ----------
export function footballField() {
  const g = new THREE.Group(), L = 9, W = 4, yard = L / 120;
  for (let i = 0; i < 20; i++) g.add(mesh(slab(W, 0.12, yard * 5, 0.012, { lump: 0.004, res: 0.1 }), M(i % 2 ? 0x57a447 : 0x6bb653, { tile: 1.4, still: true }), 0, -0.052, -L / 2 + yard * 10 + yard * 5 * (i + 0.5)));
  for (const [s, c] of [[-1, C.teal], [1, C.coral]]) g.add(mesh(slab(W, 0.12, yard * 10, 0.012, { lump: 0.004, res: 0.1 }), M(c, { tile: 1.4, still: true }), 0, -0.05, s * (L / 2 - yard * 5)));
  const white = M(C.white, { tile: 0.8 });
  for (let i = 0; i <= 20; i++) { const z = -L / 2 + yard * 10 + yard * 5 * i; g.add(mesh(snake([[-W / 2 + 0.04, 0.008, z], [0, 0.012, z], [W / 2 - 0.04, 0.008, z]], 0.017), white)); }
  for (const x of [-W / 2, W / 2]) g.add(mesh(snake([[x, 0.012, -L / 2], [x, 0.016, 0], [x, 0.012, L / 2]], 0.032), white));
  for (const s of [-1, 1]) {
    const post = new THREE.Group(); post.position.set(0, 0, s * (L / 2 + 0.08));
    const yl = M(C.gold, { rough: 0.5 });
    post.add(mesh(snake([[0, 0, 0], [0, 0.55, 0]], 0.05), yl), mesh(snake([[-0.42, 0.56, 0], [0, 0.55, 0], [0.42, 0.56, 0]], 0.042), yl), mesh(snake([[-0.42, 0.56, 0], [-0.43, 1.35, 0]], 0.036), yl), mesh(snake([[0.42, 0.56, 0], [0.43, 1.35, 0]], 0.036), yl));
    g.add(post);
  }
  g.userData = { L, W };
  return g;
}

// ---------- clay maps from Natural Earth rings ----------
export function mapPiece(rings, project, height, mat, o = {}) {
  const g = new THREE.Group();
  for (const ring of rings) {
    const pts = ring.map(project); // [x, -z]
    let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
    if (Math.abs(area / 2) < (o.minArea ?? 0.004)) continue;
    const clean = pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.012);
    if (clean.length < 3) continue;
    const [shape] = shapesFromLoops([clean]);
    const bev = o.bevel ?? 0.03;
    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: true, bevelSize: bev * 0.8, bevelOffset: -bev * 0.8, bevelThickness: bev, bevelSegments: 3, curveSegments: 1 });
    geo.rotateX(-Math.PI / 2);
    g.add(mesh(geo, mat));
  }
  return g;
}

// ---------- the planet that became a house ----------
export function landMask(land, W = 1024, H = 512) {
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.fillStyle = "#000"; x.fillRect(0, 0, W, H); x.filter = "blur(1.2px)"; x.fillStyle = "#fff";
  for (const ring of land) { x.beginPath(); ring.forEach(([lon, lat], i) => x[i ? "lineTo" : "moveTo"](((lon + 180) / 360) * W, ((90 - lat) / 180) * H)); x.closePath(); x.fill(); }
  const d = x.getImageData(0, 0, W, H).data;
  return (lon, lat) => { const px = Math.min(W - 1, Math.max(0, Math.floor(((lon + 180) / 360) * W))), py = Math.min(H - 1, Math.max(0, Math.floor(((90 - lat) / 180) * H))); return d[(py * W + px) * 4] / 255; };
}
export const sphPos = (R, lon, lat) => { const a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180; return new THREE.Vector3(R * Math.cos(b) * Math.sin(a), R * Math.sin(b), R * Math.cos(b) * Math.cos(a)); };
export function planet(R, mask, landColor, seaColor, o = {}) {
  let geo = new THREE.IcosahedronGeometry(R, o.detail ?? 90);
  geo.deleteAttribute("uv"); geo.deleteAttribute("normal"); geo = mergeVertices(geo, 1e-4);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3(), a = new THREE.Color(landColor), b = new THREE.Color(seaColor), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const lat = (Math.asin(v.y / v.length()) * 180) / Math.PI, lon = (Math.atan2(v.x, v.z) * 180) / Math.PI + (o.lon0 ?? 0);
    const t = mask(((lon + 540) % 360) - 180, lat);
    const lift = 1 + t * (o.relief ?? 0.022) + noise3(v.x * 1.8, v.y * 1.8, v.z * 1.8) * 0.006;
    p.setXYZ(i, v.x * lift, v.y * lift, v.z * lift);
    c.copy(b).lerp(a, Math.min(1, Math.max(0, (t - 0.3) / 0.4)));
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mat = clay(0xffffff, { tile: 2.8, depth: 0.014 }); mat.vertexColors = true;
  return mesh(geo, mat);
}
// stick an object on the sphere: its +y becomes "up" away from the centre, +z faces roughly south (toward the viewer)
export function onSphere(obj, R, lon, lat, lift = 0) {
  const n = sphPos(1, lon, lat), g = new THREE.Group();
  const south = sphPos(1, lon, lat - 1).sub(n).normalize(), east = n.clone().cross(south).normalize();
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(east, n, south));
  g.position.copy(n).multiplyScalar(R + lift);
  g.add(obj);
  return g;
}
