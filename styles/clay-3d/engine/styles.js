// Phase 1 style tests: four representative beats of the film.
import * as THREE from "three";
import { slab, blob, snake, mesh, word, rng, noise3 } from "./clay.js";
import { studioWorld, uiWorld, uiY } from "./studio.js";
import * as P from "./props.js";
import { headline, tag } from "./titles.js";

const { C, M } = P;

export function sky(stops) {
  const c = document.createElement("canvas"); c.width = 64; c.height = 1024;
  const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 1024);
  for (const [o, col] of stops) g.addColorStop(o, col);
  x.fillStyle = g; x.fillRect(0, 0, 64, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const aim = (world, target, dist, pitch, yaw) => {
  const p = THREE.MathUtils.degToRad(pitch), y = THREE.MathUtils.degToRad(yaw), t = new THREE.Vector3(...target);
  world.camera.position.set(t.x + dist * Math.cos(p) * Math.sin(y), t.y + dist * Math.sin(p), t.z + dist * Math.cos(p) * Math.cos(y));
  world.camera.lookAt(t);
  world.camera.updateMatrixWorld(true);
};
const at = (obj, x, y, z, ry = 0, s = 1) => { obj.position.set(x, y, z); obj.rotation.y = ry; obj.scale.multiplyScalar(s); return obj; };
export const project = (cam, v) => { const p = v.clone().project(cam); return [(p.x * 0.5 + 0.5) * 1080, (0.5 - p.y * 0.5) * 1920]; };

// ---------- A: frame 0, the hook ----------
function hook() {
  const w = studioWorld({ shadowRadius: 9, aperture: 0.34 }), s = w.scene;
  s.background = sky([[0, "#58a8e4"], [0.3, "#9fd6f2"], [0.5, "#ffe9c8"], [1, "#ffd9ae"]]);
  s.add(P.ground(30, 26, C.grass));
  const house = P.house(); s.add(at(house, 0, 0, -0.4));
  // chimney smoke
  const smokeM = M(C.white, { emissive: 0.15 });
  const ch = house.userData.chimney;
  [[0, 0.13, 0.09], [0.14, 0.32, 0.13]].forEach(([dx, dy, r]) => s.add(mesh(blob(r, { detail: 9, lump: r * 0.12 }), smokeM, ch.x + dx, ch.y + dy, ch.z - 0.4)));
  // path of stepping stones to the door
  const r = rng(5);
  for (let i = 0; i < 9; i++) s.add(mesh(blob(0.24, { s: [1.15, 0.2, 0.78], detail: 9 }), M(C.stone), (r() - 0.5) * 0.22 - i * 0.05, 0.005, 1.2 + i * 0.5));
  const owner = P.person({ shirt: C.coral, pants: C.navy, style: "curls", hair: 0x5a2f1c, mouth: "oh" });
  owner.pose({ raiseL: 1.75, raiseR: 1.75, swingL: 0.55, swingR: 0.55, tilt: 0.07 });
  s.add(at(owner.group, -0.82, 0, 1.75, 0.2, 1.2));
  s.add(at(P.bathtub(), 0.84, 0, 1.75, -0.3, 0.92));
  s.add(at(P.tree(1.5, 2), -2.35, 0, -1.2), at(P.tree(1.2, 5), 2.5, 0, -1.7), at(P.tree(1.7, 8), 2.9, 0, -5.2), at(P.tree(1.35, 9), -3.6, 0, -6.5), at(P.tree(1.0, 12), -1.2, 0, -7.4));
  s.add(P.fence([-4.6, 0, -2.5], [-1.55, 0, -2.5]), P.fence([1.55, 0, -2.5], [4.6, 0, -2.5]));
  // neighbours, soft in the distance
  s.add(at(P.house({ w: 1.7, d: 1.5, h: 1.05, wall: 0x9fc6d8, flowerBoxes: false }), -3.0, 0, -8.5, 0.35), at(P.house({ w: 1.8, d: 1.5, h: 1.1, wall: 0xeba6a0, flowerBoxes: false }), 2.0, 0, -10, -0.3));
  const cols = [C.coral, C.pink, C.gold, C.white, 0xa77be0];
  for (let i = 0; i < 46; i++) {
    const x = -3.4 + r() * 6.8, z = -0.4 + r() * 6.2;
    if (Math.abs(x) < 1.6 && z < 2.5) continue;
    if (Math.abs(x + i * 0) < 0.55) continue;
    s.add(at(P.flower(cols[(r() * cols.length) | 0], i), x, 0, z, 0, 0.9 + r() * 0.5));
  }
  for (const [x, z] of [[-1.6, 0.35], [1.62, 0.3], [-1.85, 0.7], [1.9, 0.75]]) s.add(mesh(blob(0.3, { s: [1.15, 0.85, 1], detail: 10, lump: 0.05, freq: 6 }), M(C.leaf), x, 0.18, z));
  s.add(P.tufts(420, [-6, 6, -6, 6], (x, z) => (Math.abs(x) < 1.35 && z < 0.9 && z > -1.7) || (Math.abs(x) < 0.5 && z > 0) || (Math.hypot(x - 0.84, z - 1.75) < 0.7)));
  s.add(at(P.cloud(0.78, 3), -2.3, 5.15, -5), at(P.cloud(0.6, 4), 2.45, 3.95, -4));
  aim(w, [0, 2.25, 0.2], 17.2, 17, 11);
  w.focus.set(-0.1, 0.8, 1.1);
  const u = uiWorld();
  u.scene.add(headline("YOUR HOUSE", { size: 116, y: 392, x: 516, maxW: 780 }), headline("GROWS", { size: 116, y: 516, x: 516, roll: -0.012 }),
    headline("1% A DAY", { size: 176, y: 686, x: 516, color: 0xff5338, roll: 0.018, maxW: 780 }));
  return { world: w, ui: u };
}

// ---------- B: year 1, most of a football field ----------
function field() {
  const w = studioWorld({ shadowRadius: 12, aperture: 0.5, keyDir: [-0.7, 0.7, 0.3] }), s = w.scene;
  s.background = sky([[0, "#4a95d2"], [0.5, "#a9daee"], [1, "#ffe8c9"]]);
  s.add(P.ground(44, 44, 0x8dbb55));
  const f = P.footballField(); s.add(f);
  // the house: 160 ft x 236 ft = 37,760 sq ft on a 360 x 160 field (1 unit = 40 ft)
  const hw = 4.0, hd = 5.9;
  const house = P.house({ w: hw - 0.3, d: hd - 0.3, h: 1.45, roofH: 1.25, detail: 1.15 }); s.add(at(house, 0, 0.02, -4.5 + hd / 2));
  // bleachers with a tiny crowd on both sides
  const r = rng(21), crowd = [C.coral, C.navy, C.gold, C.teal, C.plum, C.white];
  for (const side of [-1, 1]) for (let row = 0; row < 3; row++) {
    const x = side * (2.75 + row * 0.42);
    s.add(mesh(slab(0.42, 0.22 + row * 0.2, 8.4, 0.05, { res: 0.12 }), M(C.stone), x, (0.22 + row * 0.2) / 2, -0.2));
    for (let i = 0; i < 22; i++) {
      const z = -4.2 + i * 0.38 + (r() - 0.5) * 0.1;
      if (r() < 0.14) continue;
      const y = 0.22 + row * 0.2, col = crowd[(r() * crowd.length) | 0];
      s.add(mesh(blob(0.11, { s: [1, 1.25, 1], detail: 6 }), M(col), x, y + 0.11, z), mesh(blob(0.085, { detail: 6 }), M([0xe9ac7e, 0xb97a52, 0xf2c4a0, 0x8a5636][(r() * 4) | 0]), x - side * 0.02, y + 0.31, z));
    }
  }
  const carrier = P.person({ shirt: 0x3d6fb8, pants: 0x2b3a67, style: "cap", cap: 0x2b3a67, mouth: "flat", skin: 0xb97a52 });
  carrier.pose({ raiseR: 0.5, swingR: 0.9, raiseL: 0.2, nod: -0.22, tilt: 0.22 });
  s.add(at(carrier.group, -1.2, 0.02, 2.55, 0.55, 1.25));
  const bag = new THREE.Group();
  bag.add(mesh(slab(0.34, 0.3, 0.18, 0.07), M(C.wood)), mesh(slab(0.2, 0.13, 0.03, 0.01), M(C.white), 0.02, 0.17, 0.04), mesh(slab(0.18, 0.12, 0.03, 0.01), M(C.cream), -0.04, 0.16, -0.01));
  s.add(at(bag, -1.64, 0.2, 2.72, 0.5));
  const q = word("?", 0.85, M(C.coral), { depth: 0.18, bevel: 0.045 }); s.add(at(q, -0.62, 1.45, 2.55, 0.1));
  for (const [x, z, sc, sd] of [[-5.6, -5, 1.5, 3], [5.4, -6.5, 1.8, 4], [-4.9, -9, 1.9, 5], [1.5, -9.5, 1.6, 6], [5.9, -1, 1.2, 7], [-6, 1.5, 1.25, 8], [5.2, 4.6, 1.1, 9], [-5, 5.4, 1.2, 10], [-1.8, -8.5, 1.4, 11], [3.6, -12, 1.8, 12]]) s.add(at(P.tree(sc, sd), x, 0, z));
  s.add(P.tufts(500, [-8, 8, -9, 8], (x, z) => Math.abs(x) < 3.8 && Math.abs(z) < 5.2));
  s.add(at(P.cloud(1.1, 3, 0), -4.5, 6.2, -12), at(P.cloud(0.9, 4, 0), 4.2, 5.2, -11));
  aim(w, [0, 2.35, -0.2], 27.5, 27, 13);
  w.focus.set(-0.4, 0.8, 1.6);
  const u = uiWorld();
  u.scene.add(headline("YEAR 1", { size: 176, y: 420, x: 520 }), tag("MOST OF A FOOTBALL FIELD", { size: 40, y: 560, x: 520 }),
    tag("37,800 SQ FT", { size: 34, y: 646, x: 520, bg: 0xff5338, color: 0xfff4e0, id: "sqft" }));
  return { world: w, ui: u };
}

// ---------- C: year 5, bigger than Delaware (same scale, same distance) ----------
function delaware(geo) {
  const w = studioWorld({ shadowRadius: 10, aperture: 0.42, keyDir: [-0.65, 0.75, 0.25] }), s = w.scene;
  s.background = sky([[0, "#3d93c4"], [1, "#6fc0da"]]);
  s.add(mesh(slab(40, 0.6, 40, 0.2, { lump: 0.03, freq: 1.1, maxSeg: 120 }), M(C.sea, { tile: 1.8, depth: 0.05, rough: 0.45, mottle: 0.14, still: true }), 0, -0.42, 0, { cast: false }));
  const r = rng(12);
  for (let i = 0; i < 110; i++) {
    const x = -9 + r() * 18, z = -11 + r() * 20, l = 0.18 + r() * 0.28;
    if (Math.abs(x) < 3.1 && Math.abs(z) < 3.0) continue;
    s.add(mesh(snake([[x - l, -0.1, z], [x - l * 0.4, -0.085, z - 0.07], [x, -0.095, z], [x + l * 0.45, -0.085, z - 0.06], [x + l, -0.1, z]], 0.022), M(0x8fd6ea, { rough: 0.5 })));
  }
  // 1 unit = 19.2 miles
  const mi = 1 / 19.2, lat0 = 39.15, lon0 = -75.42, kx = 69.17 * Math.cos((lat0 * Math.PI) / 180);
  const proj = ([lon, lat]) => [(lon - lon0) * kx * mi, (lat - lat0) * 69.0 * mi];
  const de = P.mapPiece(geo.states.Delaware, proj, 0.34, M(C.coral, { tile: 1.1 }), { bevel: 0.05 });
  s.add(at(de, -1.42, -0.05, 0.15));
  // tiny residents staring across the water
  [[-1.55, 1.2, 0.4], [-1.18, 0.55, 0.9], [-1.78, 0.1, 1.15], [-1.62, -0.9, 1.0]].forEach(([x, z, ry], i) => {
    const p = P.person({ shirt: [C.gold, C.teal, C.white, C.plum][i], mouth: "oh", seed: i + 2, style: i % 2 ? "bun" : "curls" });
    p.pose({ raiseL: i % 2 ? 2.2 : 0.2, raiseR: 1.9 - i * 0.3, nod: -0.25 });
    s.add(at(p.group, x, 0.32, z, ry, 0.42));
  });
  // the house: 40 mi x 70 mi = 2,800 sq mi
  const hw = 40 * mi, hd = 70 * mi;
  // no pad: the visible footprint is exactly the house's area
  const house = P.house({ w: hw, d: hd, h: 0.95, roofH: 0.8, detail: 0.7, flowerBoxes: false }); s.add(at(house, 1.45, -0.1, 0.1));
  // a very small ferry
  const boat = new THREE.Group();
  boat.add(mesh(slab(0.26, 0.14, 0.6, 0.06), M(C.white)), mesh(slab(0.18, 0.13, 0.24, 0.04), M(C.roof), 0, 0.12, -0.04), mesh(snake([[0, 0.18, 0.04], [0, 0.34, 0.04]], 0.04), M(C.ink)));
  s.add(at(boat, 0.0, -0.06, 2.55, -0.7));
  // mainland behind
  const green = M(C.sage, { tile: 1.4 });
  for (const [name, col] of [["Maryland", C.sage], ["New Jersey", 0xc9d58e], ["Pennsylvania", 0xb7cd9a]]) {
    const piece = P.mapPiece(geo.states[name], proj, 0.18, M(col, { tile: 1.4 }), { bevel: 0.04, minArea: 0.05 });
    s.add(at(piece, -0.05, -0.2, -6.2));
  }
  aim(w, [0, 0.2, -2.25], 28.5, 47, 0);
  w.focus.set(0, 0.7, 0.2);
  const u = uiWorld();
  u.scene.add(headline("YEAR 5", { size: 176, y: 410, x: 520 }), tag("BIGGER THAN DELAWARE", { size: 42, y: 548, x: 520 }),
    tag("DELAWARE", { size: 34, x: 322, y: 668, id: "de1", maxW: 360 }), tag("2,489 SQ MI", { size: 32, x: 322, y: 734, id: "de2", maxW: 360, bg: 0xff6a4d, color: 0xfff4e0 }),
    tag("YOUR HOUSE", { size: 34, x: 718, y: 668, id: "h1", maxW: 360 }), tag("2,790 SQ MI", { size: 32, x: 718, y: 734, id: "h2", maxW: 360, bg: 0xf6c65b }));
  return { world: w, ui: u };
}

// ---------- D: year 8, the whole planet ----------
function globe(geo) {
  const w = studioWorld({ shadowRadius: 7, aperture: 0.3, keyDir: [-0.7, 0.55, 0.55], hemiI: 0.45, skyI: 0.9, rimI: 1.7, skyColor: 0xb9c4ff }), s = w.scene;
  s.background = sky([[0, "#15163a"], [0.55, "#2c2c66"], [1, "#6b4a86"]]);
  const R = 2.05, mask = P.landMask(geo.land);
  const body = new THREE.Group(); s.add(body);
  body.add(P.planet(R, mask, 0xe78a3c, C.butter, { lon0: -92, relief: 0.03 }));
  // windows with roommates, door, doormat
  const trim = M(C.cream), glass = M(C.glass, { rough: 0.3 });
  const win = (seed) => {
    const g = new THREE.Group(), r = rng(seed);
    g.add(mesh(slab(0.4, 0.46, 0.09, 0.04), M(0x35284a), 0, 0.23, 0));
    const skin = [0xe9ac7e, 0xb97a52, 0xf2c4a0, 0x8a5636][(r() * 4) | 0], shirt = [C.coral, C.teal, C.gold, C.plum, 0x3d6fb8][(r() * 5) | 0];
    g.add(mesh(blob(0.14, { s: [1, 0.75, 0.6], detail: 8 }), M(shirt), 0, 0.1, 0.06), mesh(blob(0.105, { detail: 9 }), M(skin), 0, 0.26, 0.08));
    for (const e of [-0.035, 0.035]) g.add(mesh(blob(0.017, { detail: 5 }), M(C.ink, { rough: 0.3 }), e, 0.28, 0.182));
    g.add(mesh(blob(0.08, { s: [1.15, 0.6, 0.9], detail: 7 }), M([0x4a2a1a, 0x1c1714, 0xd8a13a, 0xc0c0c8][(r() * 4) | 0]), 0, 0.355, 0.05));
    for (const [p, q] of [[[-0.21, 0], [0.21, 0]], [[0.21, 0], [0.21, 0.46]], [[0.21, 0.46], [-0.21, 0.46]], [[-0.21, 0.46], [-0.21, 0]]]) g.add(mesh(snake([[p[0], p[1], 0.09], [q[0], q[1], 0.09]], 0.038), trim));
    if (r() < 0.55) { const arm = [[0.13, 0.12, 0.12], [0.26, 0.26, 0.19], [0.28, 0.4, 0.17]]; g.add(mesh(snake(arm, 0.032), M(shirt)), mesh(blob(0.044, { detail: 6 }), M(skin), 0.28, 0.43, 0.17)); }
    return g;
  };
  // window "stands" upright against the wall: tilt it so its face looks outward
  const stick = (obj, lon, lat, lift = 0) => {
    const n = P.sphPos(1, lon, lat), g = new THREE.Group(), up = new THREE.Vector3(0, 1, 0);
    const right = up.clone().cross(n).normalize(), top = n.clone().cross(right).normalize();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, top, n));
    g.position.copy(n).multiplyScalar(R + 0.045 + lift); obj.position.y -= 0.23; g.add(obj); return g;
  };
  [[-52, 28], [-14, 34], [27, 26], [58, 6], [-68, -4], [-34, 3], [38, -14], [-48, -32], [48, -38], [6, 12], [-6, 52], [44, 45], [-45, 55], [74, 30], [-80, 30], [20, -45], [-18, -50]].forEach(([lon, lat], i) => body.add(stick(win(40 + i), lon, lat)));
  const door = new THREE.Group();
  door.add(mesh(slab(0.52, 0.82, 0.12, 0.06), M(C.teal), 0, 0.23, 0), mesh(blob(0.05, { detail: 6 }), M(C.gold, { rough: 0.4 }), 0.15, 0.22, 0.09));
  door.add(mesh(snake([[-0.3, -0.18, 0.07], [-0.3, 0.5, 0.07], [-0.17, 0.68, 0.07], [0.17, 0.68, 0.07], [0.3, 0.5, 0.07], [0.3, -0.18, 0.07]], 0.05), trim));
  body.add(stick(door, 9, -22));
  // roof cap, pressed on over the north pole
  const rows = 7, capLat = 57, sh = slab(0.3, 0.085, 0.27, 0.04, { res: 0.04 });
  const cone = mesh(new THREE.ConeGeometry(R * Math.cos((capLat * Math.PI) / 180) + 0.05, 1.12, 48, 1, true), M(C.roofDark), 0, R * Math.sin((capLat * Math.PI) / 180) + 0.5, 0);
  body.add(cone);
  const rb = R * Math.cos((capLat * Math.PI) / 180) + 0.1, y0 = R * Math.sin((capLat * Math.PI) / 180) - 0.04, hcone = 1.14;
  const tiles = new THREE.InstancedMesh(sh, M(C.roof), 400), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  let k = 0;
  for (let row = 0; row < rows; row++) {
    const t = row / rows, rad = rb * (1 - t) + 0.03, y = y0 + hcone * t, n = Math.max(5, Math.round((Math.PI * 2 * rad) / 0.25));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + row * 0.35;
      q.setFromEuler(new THREE.Euler(Math.atan2(hcone, rb), a, 0, "YXZ"));
      m4.compose(new THREE.Vector3(Math.sin(a) * rad, y + 0.08, Math.cos(a) * rad), q, new THREE.Vector3(1, 1, 1));
      tiles.setMatrixAt(k++, m4);
    }
  }
  tiles.count = k; tiles.castShadow = tiles.receiveShadow = true; body.add(tiles);
  body.add(mesh(blob(0.13, { detail: 9 }), M(C.gold), 0, y0 + hcone + 0.12, 0));
  body.add(mesh(slab(0.34, 0.8, 0.34, 0.06), M(C.brick), 0.78, R * 0.99, 0.1), mesh(slab(0.45, 0.11, 0.45, 0.045), M(C.stone), 0.78, R * 0.99 + 0.42, 0.1));
  const smokeM = M(0xdcd8f0, { emissive: 0.2 });
  [[0.98, R + 0.6, 0.12], [1.3, R + 0.66, 0.16], [1.68, R + 0.6, 0.19]].forEach(([x, y, r]) => body.add(mesh(blob(r, { detail: 9, lump: r * 0.12 }), smokeM, x, y, 0.1)));
  body.rotation.z = 0.06;
  // moon and clay stars on strings
  s.add(mesh(blob(0.42, { detail: 14, lump: 0.05, freq: 5 }), M(0xd9d4e6), -2.55, -2.2, 0.9));
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? 0.08 : 0.18; star[i ? "lineTo" : "moveTo"](Math.cos(a) * rr, Math.sin(a) * rr); }
  const sg = new THREE.ExtrudeGeometry(star, { depth: 0.05, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.03, bevelSegments: 3 });
  const r = rng(77);
  for (let i = 0; i < 26; i++) {
    const x = -5 + r() * 10, y = -5 + r() * 11, z = -3 - r() * 7;
    const m = mesh(sg, M(C.gold, { emissive: 0.35 }), x, y, z, { cast: false }); m.scale.setScalar(0.5 + r() * 0.8); m.rotation.z = r() * 6; s.add(m);
  }
  aim(w, [0, 1.5, 0], 20.2, 6, 0);
  w.focus.set(0, 0, R + 0.1);
  const u = uiWorld();
  u.scene.add(headline("YEAR 8", { size: 176, y: 410, x: 520 }), tag("THE ENTIRE PLANET", { size: 42, y: 548, x: 520 }));
  return { world: w, ui: u };
}

export const STYLES = { hook, field, delaware, globe };
