// Brick stop-motion kit: glossy studded plastic bricks, brick-built sets, a block character, stud-mosaic lettering.
// Everything is original geometry (no licensed models, no logos). Bricks follow the common system: 1 stud = 1 unit, brick = 1.2, plate = 0.4.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { POSE } from "./anim.js";

export const K = 0.42;                 // world units per stud
export const BR = 1.2, PL = 0.4;       // brick and plate heights in studs
export const COL = { red: 0xc91a09, yellow: 0xf2cd37, blue: 0x0055bf, green: 0x2c8a4a, white: 0xf2f3f2, black: 0x1b2a34, orange: 0xfe8a18, tan: 0xe4cd9e, gray: 0x9ba19d, dgreen: 0x1f6b3a, brown: 0x6a3a1c, lime: 0xa5ca18, sky: 0x4aa8e8, skin: 0xf6c23e };

const mats = new Map();
export function plastic(color, o = {}) {
  const key = color + (o.glass ? "g" : "");
  if (!mats.has(key)) mats.set(key, new THREE.MeshPhysicalMaterial({ color, roughness: o.glass ? 0.12 : 0.3, clearcoat: 0.55, clearcoatRoughness: 0.18, transparent: !!o.glass, opacity: o.glass ? 0.62 : 1 }));
  return mats.get(key);
}

const geos = new Map();
// origin = middle of the bottom face. w, d in studs, h in stud units. Studs on top unless asked not to.
export function brickGeo(w, d, h, studs = true) {
  const key = `${w}x${d}x${h}${studs ? "s" : "n"}`;
  if (geos.has(key)) return geos.get(key);
  const parts = [];
  const body = new RoundedBoxGeometry(w - 0.04, h, d - 0.04, 2, 0.055); body.translate(0, h / 2, 0); parts.push(body);
  if (studs) for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
    const s = new THREE.CylinderGeometry(0.31, 0.31, 0.17, 18); s.translate(i - (w - 1) / 2, h + 0.085, j - (d - 1) / 2); parts.push(s);
  }
  const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)), false);
  g.scale(K, K, K);
  geos.set(key, g);
  return g;
}
export function brick(w, d, h, color, o = {}) {
  const m = new THREE.Mesh(brickGeo(w, d, h, o.studs !== false), plastic(color, o));
  m.castShadow = true; m.receiveShadow = true; m.userData.size = [w, d, h];
  return m;
}

/* A set of bricks that drop in one after another, on twos. Each entry: mesh, home pose, start time, optional flights.
   legs: [{ t0, t1, to: [x, y, z] (studs), arc (studs), spin: [rx, ry, rz] }] move a brick from where it is to somewhere else. */
const clamp01 = (v) => Math.min(1, Math.max(0, v));
export class BrickSet {
  constructor() { this.group = new THREE.Group(); this.items = []; }
  add(mesh, x, y, z, t0, o = {}) {   // x, y, z in stud units (bottom centre of the brick)
    mesh.userData.fin = { x: x * K, y: y * K, z: z * K, rx: o.rx || 0, ry: o.ry || 0, rz: o.rz || 0 };
    mesh.userData.t0 = t0; mesh.userData.tag = o.tag || ""; mesh.userData.from = o.from || "up"; mesh.userData.legs = o.legs || []; mesh.userData.hideAfter = o.hideAfter ?? Infinity;
    this.group.add(mesh); this.items.push(mesh); return mesh;
  }
  put(w, d, h, color, x, y, z, t0, o = {}) { return this.add(brick(w, d, h, color, o), x, y, z, t0, o); }
  /** Everything a sound designer needs: when each brick seats, lifts off and lands. [{ t, type: "seat" | "lift" | "land", size, tag }] */
  events() {
    const ev = [];
    for (const m of this.items) {
      const u = m.userData, size = u.size || [1, 1, BR];
      ev.push({ t: +(u.t0 + 4 / POSE).toFixed(3), type: "seat", size, tag: u.tag });
      for (const L of u.legs) { ev.push({ t: +L.t0.toFixed(3), type: "lift", size, tag: u.tag }); ev.push({ t: +L.t1.toFixed(3), type: "land", size, tag: u.tag }); }
    }
    return ev.sort((a, b) => a.t - b.t);
  }
  update(tq) {
    for (const m of this.items) {
      const u = m.userData, f = u.fin, k = Math.floor((tq - u.t0) * POSE + 1e-4);
      if (k < 0 || tq >= u.hideAfter - 1e-4) { m.visible = false; continue; }
      m.visible = true;
      let pos = [f.x, f.y, f.z], rot = [f.rx, f.ry, f.rz], dropping = true;
      for (const L of u.legs) {
        if (tq < L.t0 - 1e-4) break;
        dropping = false;
        const q = clamp01((tq - L.t0) / (L.t1 - L.t0)), e = 0.5 - 0.5 * Math.cos(Math.PI * q);
        pos = [pos[0] + (L.to[0] * K - pos[0]) * e, pos[1] + (L.to[1] * K - pos[1]) * e + Math.sin(Math.PI * q) * (L.arc || 0) * K, pos[2] + (L.to[2] * K - pos[2]) * e];
        const sp = L.spin || [0, 0, 0]; rot = [rot[0] + sp[0] * e, rot[1] + sp[1] * e, rot[2] + sp[2] * e];
        if (q < 1) break;
      }
      if (dropping) {
        // five poses: far above and tilted, two falling, a tiny bounce, seated
        const seq = [[8, 0.5], [4.2, 0.28], [1.7, 0.12], [0.35, 0.04], [0, 0]][Math.min(k, 4)];
        const dir = u.from === "front" ? [0, 0, seq[0]] : u.from === "left" ? [-seq[0], 0, 0] : u.from === "right" ? [seq[0], 0, 0] : [0, seq[0], 0];
        pos = [pos[0] + dir[0] * K, pos[1] + dir[1] * K, pos[2] + dir[2] * K]; rot = [rot[0] + seq[1] * 0.6, rot[1] + seq[1] * 0.35, rot[2] - seq[1] * 0.4];
      }
      m.position.set(...pos); m.rotation.set(...rot);
    }
  }
}

// fill a run of studs [from, to) with bricks of length 4, 3, 2 or 1, staggered so rows bond
export function fillRun(n, stagger) {
  const out = []; let left = n, first = stagger && n > 2;
  while (left > 0) { let l = first ? Math.min(left, 2) : left >= 4 ? 4 : left >= 3 ? 3 : left >= 2 ? 2 : 1; if (left - l === 1 && l > 1) l--; out.push(l); left -= l; first = false; }
  return out;
}

/* a block person: cube head with a face, box body, arms and legs that swing from their joints */
export function buddy(o = {}) {
  const g = new THREE.Group(), skin = plastic(o.skin ?? COL.skin), shirt = plastic(o.shirt ?? COL.red), pants = plastic(o.pants ?? COL.blue);
  const part = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
  const u = K;
  const legGeo = new RoundedBoxGeometry(0.82 * u, 1.5 * u, 0.9 * u, 2, 0.05 * u); legGeo.translate(0, -0.75 * u, 0);
  const armGeo = new RoundedBoxGeometry(0.6 * u, 1.6 * u, 0.6 * u, 2, 0.05 * u); armGeo.translate(0, -0.7 * u, 0);
  const hips = part(new RoundedBoxGeometry(1.9 * u, 0.5 * u, 1.1 * u, 2, 0.05 * u), pants, 0, 1.55 * u, 0);
  const legL = part(legGeo, pants, -0.5 * u, 1.55 * u, 0), legR = part(legGeo, pants, 0.5 * u, 1.55 * u, 0);
  const torso = part(new RoundedBoxGeometry(2.1 * u, 1.9 * u, 1.2 * u, 2, 0.06 * u), shirt, 0, 2.75 * u, 0);
  const armL = part(armGeo, shirt, -1.35 * u, 3.5 * u, 0), armR = part(armGeo, shirt, 1.35 * u, 3.5 * u, 0);
  const head = new THREE.Group(); head.position.set(0, 3.72 * u, 0);
  head.add(part(new RoundedBoxGeometry(1.75 * u, 1.65 * u, 1.55 * u, 3, 0.2 * u), skin, 0, 0.85 * u, 0));
  // faces are painted in a canvas, one per mood
  const faces = {};
  for (const mood of ["smile", "think", "wow", "worry"]) {
    const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
    x.fillStyle = "#1b1b1b"; x.strokeStyle = "#1b1b1b"; x.lineWidth = 7; x.lineCap = "round";
    const eye = (cx, r) => { x.beginPath(); x.arc(cx, 52, r, 0, 7); x.fill(); };
    if (mood === "wow") { eye(40, 10); eye(88, 10); x.beginPath(); x.ellipse(64, 86, 11, 15, 0, 0, 7); x.fill(); }
    else if (mood === "think") { eye(40, 8); eye(88, 8); x.beginPath(); x.moveTo(26, 36); x.lineTo(52, 30); x.moveTo(76, 30); x.lineTo(102, 40); x.stroke(); x.beginPath(); x.moveTo(48, 84); x.lineTo(84, 80); x.stroke(); }
    else if (mood === "worry") { eye(40, 8); eye(88, 8); x.beginPath(); x.arc(64, 96, 20, Math.PI + 0.35, -0.35); x.stroke(); x.beginPath(); x.moveTo(28, 34); x.lineTo(54, 40); x.moveTo(100, 34); x.lineTo(74, 40); x.stroke(); }
    else { eye(40, 8); eye(88, 8); x.beginPath(); x.arc(64, 70, 26, 0.25, Math.PI - 0.25); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; faces[mood] = t;
  }
  const faceMat = new THREE.MeshStandardMaterial({ map: faces.smile, transparent: true, roughness: 0.4 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.35 * u, 1.35 * u), faceMat);
  face.position.set(0, 0.85 * u, 0.785 * u); head.add(face);
  if (o.cap !== false) { head.add(part(new RoundedBoxGeometry(1.9 * u, 0.5 * u, 1.7 * u, 2, 0.08 * u), plastic(o.cap ?? COL.white), 0, 1.72 * u, 0)); head.add(part(new THREE.CylinderGeometry(0.3 * u, 0.3 * u, 0.17 * u, 18), plastic(o.cap ?? COL.white), 0, 2.05 * u, 0)); }
  g.add(hips, legL, legR, torso, armL, armR, head);
  g.userData = { legL, legR, armL, armR, head, setMood: (m) => { faceMat.map = faces[m] || faces.smile; faceMat.needsUpdate = true; } };
  g.userData.pose = (p) => {                          // p: { walk, wave, bob }
    legL.rotation.x = Math.sin(p.walk) * 0.5; legR.rotation.x = -Math.sin(p.walk) * 0.5;
    armL.rotation.x = -Math.sin(p.walk) * 0.55; armR.rotation.x = Math.sin(p.walk) * 0.55;
    armR.rotation.z = -(p.wave || 0); armR.rotation.x = p.think ? -2.3 : armR.rotation.x; if (p.think) { armR.rotation.z = -0.35; } head.rotation.z = (p.bob || 0) * 0.08; head.position.y = 3.72 * u + Math.abs(Math.sin(p.walk)) * 0.07 * u;
    g.position.y = (p.hop || 0) * u;
  };
  return g;
}

/* stud mosaic lettering: plates turned so the round studs face the camera. A 5 x 7 pixel font, one stud per pixel. */
const G = {
  A: ".###.#...##...#######...##...##...#", B: "####.#...##...#####.#...##...#####.", C: ".###.#...##....#....#....#...#.###.", D: "###..#..#.#...##...##...##..#.###..",
  E: "######....#....####.#....#....#####", F: "######....#....####.#....#....#....", G: ".###.#...##....#.####...##...#.###.", H: "#...##...##...#######...##...##...#",
  I: "#####..#....#....#....#....#..#####", J: "..###...#....#....#....#.#..#..##..", K: "#...##..#.#.#..##...#.#..#..#.#...#", L: "#....#....#....#....#....#....#####",
  M: "#...###.###.#.##.#.##...##...##...#", N: "#...###..##.#.##..###...##...##...#", O: ".###.#...##...##...##...##...#.###.", P: "####.#...##...#####.#....#....#....",
  Q: ".###.#...##...##...##.#.##..#..##.#", R: "####.#...##...#####.#.#..#..#.#...#", S: ".#####....#.....###.....#....#####.", T: "#####..#....#....#....#....#....#..",
  U: "#...##...##...##...##...##...#.###.", V: "#...##...##...##...##...#.#.#...#..", W: "#...##...##...##.#.##.#.###.###...#", X: "#...##...#.#.#...#...#.#.#...##...#",
  Y: "#...##...#.#.#...#....#....#....#..", Z: "#####....#...#...#...#...#....#####", "0": ".###.#...##..###.#.###..##...#.###.", "1": "..#...##....#....#....#....#...###.",
  "2": ".###.#...#....#...#...#...#...#####", "3": "####.....#....#.###.....#....#####.", "4": "...#...##..#.#.#..#.#####...#....#.", "5": "######....####.....#....##...#.###.",
  "6": "..##..#...#....####.#...##...#.###.", "7": "#####....#...#...#...#....#....#...", "8": ".###.#...##...#.###.#...##...#.###.", "9": ".###.#...##...#.####....#...#..##..",
  "?": ".###.#...#....#...#...#.........#..", "!": "..#....#....#....#....#.........#..", "%": "##..###..#...#...#...#...#..###..##", ".": "..........................##...##..",
};
export function mosaic(text) {
  const cells = []; let x = 0;
  for (const ch of text.toUpperCase()) {
    const g = G[ch];
    if (g === undefined || ch === " ") { x += 3; continue; }
    for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (g[j * 5 + i] === "#") cells.push([x + i, j]);
    x += 6;
  }
  return { cells, cols: Math.max(1, x - 1), rows: 7 };
}
export function buildMosaic(set, text, o) {            // o: { x, y, z (studs, centre), color, t0, step, rows }
  const m = mosaic(text, o), grid = new Set(m.cells.map(([i, j]) => i + "," + j));
  let n = 0;
  for (let j = 0; j < m.rows; j++) {
    let i = 0;
    while (i < m.cols) {
      if (!grid.has(i + "," + j)) { i++; continue; }
      let len = 1; while (len < 4 && grid.has(i + len + "," + j)) len++;
      const cx = o.x + (i + (len - 1) / 2) - (m.cols - 1) / 2, cy = o.y + (m.rows - 1 - j) + 0.5;
      // a plate lying flat has its studs up; turn it forward so the studs face the viewer
      const mesh = brick(len, 1, PL, o.color, {});
      const hr = ((Math.sin(n * 12.9898 + 4.1) * 43758.5453) % 1 + 1) % 1;
      const leave = o.leave === undefined ? {} : { legs: [{ t0: o.leave + hr * 0.12, t1: o.leave + 0.55 + hr * 0.12, to: [cx + (hr - 0.5) * 8, cy + 40, o.z], arc: 0, spin: [0, 0, (hr - 0.5) * 3] }], hideAfter: o.leave + 0.75 };
      set.add(mesh, cx, cy, o.z, o.t0 + (n++) * (o.step ?? 0.02), { rx: Math.PI / 2, from: "front", tag: "letter", ...leave });
      mesh.userData.fin.y = cy * K; mesh.userData.fin.z = o.z * K;
      i += len;
    }
  }
  return { cols: m.cols, rows: m.rows, count: n };
}
