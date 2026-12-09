// Every miniature set of the film. update(shot, tq) poses the clay (on 2s); cam(shot, t) moves the camera (every frame).
import * as THREE from "three";
import { slab, blob, snake, lathe, mesh, word, rng } from "./clay.js";
import { studioWorld } from "./studio.js";
import * as P from "./props.js";
import { seg, lerp, eio, eout, seq, pop, squash, jump, keys, jitter, place } from "./anim.js";

const { C, M } = P;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function sky(stops) {
  const c = document.createElement("canvas"); c.width = 64; c.height = 1024;
  const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 1024);
  for (const [o, col] of stops) g.addColorStop(o, col);
  x.fillStyle = g; x.fillRect(0, 0, 64, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const camOf = (list, t, focus, aperture, extra = {}) => ({ ...keys(list, t), focus, aperture, ...extra });
const grow = (obj, s, w = 1, h = 1, base = 1) => obj.scale.set(s * w * base, s * h * base, s * w * base);
const blinkAt = (tq, seed) => { const p = (tq + seed * 0.83) % 2.9; return p > 2.72 && p < 2.9; };

// =====================================================================================  YARD
export function yardSet() {
  const w = studioWorld({ shadowRadius: 9, aperture: 0.34 }), s = w.scene;
  s.background = sky([[0, "#58a8e4"], [0.3, "#9fd6f2"], [0.5, "#ffe9c8"], [1, "#ffd9ae"]]);
  s.add(P.ground(34, 30, C.grass));
  const main = new THREE.Group(), house = P.house(); main.add(house); place(main, 0, 0, -0.4); s.add(main);
  const smoke = new THREE.Group(), ch = house.userData.chimney;
  const puffs = [0.09, 0.13, 0.17].map((r) => { const m = mesh(blob(r, { detail: 9, lump: r * 0.12 }), M(C.white, { emissive: 0.15 }), 0, 0, 0, { cast: false }); smoke.add(m); return m; });
  smoke.position.set(ch.x, ch.y, ch.z); main.add(smoke);
  // guest room that doubles the floor space (same footprint as the cottage) plus its link
  const wing = new THREE.Group(), annex = P.house({ w: 2.4, d: 2.0 });
  annex.position.x = 1.75;
  wing.add(annex, mesh(slab(0.7, 0.86, 1.2, 0.09), M(C.butter), 0.2, 0.43, 0), mesh(slab(0.74, 0.12, 1.32, 0.05), M(C.roof), 0.2, 0.9, 0));
  place(wing, 1.2, 0, -0.4); s.add(wing);
  const r = rng(5);
  for (let i = 0; i < 9; i++) s.add(mesh(blob(0.24, { s: [1.15, 0.2, 0.78], detail: 9 }), M(C.stone), (r() - 0.5) * 0.22 - i * 0.05, 0.005, 1.2 + i * 0.5));
  const owner = P.person({ shirt: C.coral, pants: C.navy, style: "curls", hair: 0x5a2f1c, mouth: "oh" }); s.add(owner.group);
  const tub = P.bathtub(); s.add(tub);
  // magnifying glass, held in the right hand
  const glass = new THREE.Group();
  const ring = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ring.push([Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0]); }
  const lens = mesh(new THREE.CircleGeometry(0.13, 32), new THREE.MeshStandardMaterial({ color: 0xd8f3ff, transparent: true, opacity: 0.28, roughness: 0.1 }), 0, 0, 0, { cast: false });
  glass.add(mesh(snake(ring, 0.026, { closed: true }), M(C.navy)), lens, mesh(snake([[0, -0.14, 0], [0, -0.3, 0]], 0.032), M(C.wood)));
  s.add(glass);
  // the new floor: one day's growth drawn as floorboards, a touch smaller than the bathtub
  const tile = new THREE.Group();
  for (let i = 0; i < 4; i++) tile.add(mesh(slab(0.6, 0.075, 0.145, 0.022), M(i % 2 ? 0xd89a5b : 0xc4844a), 0, 0.045, -0.225 + i * 0.15));
  s.add(tile);
  const trees = [[1.5, 2, -2.35, -1.2], [1.2, 5, 2.5, -1.9], [1.7, 8, 2.9, -5.6], [1.35, 9, -3.6, -6.5], [1.0, 12, -1.2, -7.4], [1.3, 14, 6.4, -4.6]].map(([sc, seed, x, z]) => { const t = place(P.tree(sc, seed), x, 0, z); t.userData.home = t.position.clone(); s.add(t); return t; });
  const bushes = [[-1.6, 0.35], [1.62, 0.3], [-1.85, 0.7], [1.9, 0.75]].map(([x, z]) => { const b = mesh(blob(0.3, { s: [1.15, 0.85, 1], detail: 10, lump: 0.05, freq: 6 }), M(C.leaf), x, 0.18, z); b.userData.home = b.position.clone(); s.add(b); return b; });
  s.add(P.fence([-4.6, 0, -2.6], [-1.6, 0, -2.6]));
  const fenceR = P.fence([1.6, 0, -2.6], [6.2, 0, -2.6]); s.add(fenceR);
  s.add(place(P.house({ w: 1.7, d: 1.5, h: 1.05, wall: 0x9fc6d8, flowerBoxes: false }), -3.0, 0, -8.8, 0.35), place(P.house({ w: 1.8, d: 1.5, h: 1.1, wall: 0xeba6a0, flowerBoxes: false }), 2.0, 0, -10.2, -0.3), place(P.house({ w: 1.7, d: 1.5, h: 1.0, wall: 0xbfd59a, flowerBoxes: false }), 6.6, 0, -9, -0.4));
  const cols = [C.coral, C.pink, C.gold, C.white, 0xa77be0], flowers = [];
  for (let i = 0; i < 96; i++) {
    const x = -4.4 + r() * 10, z = -0.4 + r() * 6.6;
    if (Math.abs(x) < 1.6 && z < 2.6) continue;
    if (Math.abs(x) < 0.55) continue;
    if (Math.hypot(x + 1.25, z - 1.95) < 0.5 || Math.hypot(x - 1.0, z - 1.9) < 0.8) continue;
    const f = place(P.flower(cols[(r() * cols.length) | 0], i), x, 0, z); f.scale.setScalar(0.9 + r() * 0.5); s.add(f); flowers.push(f);
  }
  const tufts = P.tufts(520, [-7, 8, -6, 7], (x, z) => (x > -1.4 && x < 1.4 && z < 0.9 && z > -1.7) || (Math.abs(x) < 0.5 && z > 0) || Math.hypot(x - 1.0, z - 1.9) < 0.75 || (x > 1.2 && x < 4.4 && z < 0.9 && z > -1.7));
  s.add(tufts);
  const clouds = [place(P.cloud(0.78, 3), -2.3, 5.15, -5), place(P.cloud(0.6, 4), 2.45, 3.95, -4), place(P.cloud(0.8, 6), 6.2, 5.3, -6)]; s.add(...clouds);
  // "yesterday" chalk line beside the right wall
  const dashes = new THREE.Group();
  for (let i = 0; i < 9; i++) dashes.add(mesh(snake([[1.232, 0.025, 0.74 - i * 0.26], [1.232, 0.025, 0.6 - i * 0.26]], 0.022), M(C.white, { emissive: 0.25 })));
  s.add(dashes);

  const wingZone = (v) => v.x > 1.2 && v.x < 4.5 && v.z > -1.7 && v.z < 1.1;
  return {
    world: w,
    update(shot, tq) {
      const day70 = shot === "day70", turn = shot === "turn", call = shot === "callback", hook = shot === "hook", day1 = shot === "day1";
      wing.visible = false; tile.visible = false; tub.visible = false; glass.visible = false; dashes.visible = turn;
      owner.lower.visible = true; owner.group.visible = true; owner.group.rotation.set(0, 0, 0); owner.blink(blinkAt(tq, 1));
      trees.forEach((t) => t.position.copy(t.userData.home));
      bushes.forEach((b) => b.position.copy(b.userData.home));
      fenceR.visible = true;
      flowers.forEach((f) => (f.visible = !((day70) && wingZone(f.position))));
      puffs.forEach((m, i) => { const k = (tq * 0.55 + i / 3) % 1; m.position.set(0.05 + k * 0.32, 0.1 + k * 0.62, 0); m.scale.setScalar(0.6 + Math.sin(k * Math.PI) * 0.55); });
      clouds.forEach((c, i) => (c.position.y = [5.15, 3.95, 5.3][i] + Math.sin(tq * 1.1 + i * 2) * 0.06));
      main.scale.set(1, 1, 1);
      if (hook) {
        const g = jump(tq, 16 / 12, 1.0, 1.07), [sw, sh] = squash(tq, 16 / 12);
        main.scale.set(g * sw, g * sh, g * sw);
        const hop = seq(tq, 16 / 12, [0, 0.16, 0.2, 0.07, 0]) * (tq >= 16 / 12 ? 1 : 0);
        place(owner.group, -0.86, hop, 1.75, 0.2 + jitter(tq, 2, 0.015), 1.2);
        const flap = Math.sin(tq * 5) * 0.07;
        owner.pose({ raiseL: 1.75 + flap, raiseR: 1.75 - flap, swingL: 0.55, swingR: 0.55, tilt: 0.07 + Math.sin(tq * 3.1) * 0.04, nod: tq > 2.2 ? -0.18 : 0 });
        owner.mouth("oh");
        tub.visible = true; place(tub, 0.9, 0, 1.78, -0.3, 0.92);
      }
      if (day1) {
        const [sw, sh] = squash(tq, 71 / 12, 0.6); main.scale.set(sw, sh, sw);
        place(owner.group, -1.12, 0, 1.95, 0.38 + jitter(tq, 2, 0.012), 1.2);
        const look = tq > 9.0;
        owner.pose(look ? { raiseR: 1.15, swingR: 0.5, raiseL: 0.25, turn: 0.08, nod: 0.22 } : { raiseR: tq > 6.9 ? 1.9 : 0.5, swingR: 0.6, raiseL: 0.3, turn: -0.1, tilt: 0.06 });
        owner.mouth(tq > 10.4 ? "oh" : "smile");
        if (tq >= 9.0) {
          tile.visible = true;
          const k = seq(tq, 9.0, [0.2, 0.55, 0.85, 1.06, 1]);
          place(tile, lerp(0.46, 0.52, Math.min(k, 1)), seq(tq, 9.0, [0.16, 0.3, 0.2, 0.02, 0]), lerp(1.1, 2.05, Math.min(k, 1.03)));
          const [tw, th] = squash(tq, 9.0 + 3 / 12, 0.8); tile.scale.set(tw, th, tw);
        }
        if (tq >= 10.0) {
          tub.visible = true;
          const y = seq(tq, 10.0, [2.4, 1.5, 0.5, 0, 0.1, 0]), [tw, th] = squash(tq, 10.25, 0.9);
          place(tub, 1.32, y, 1.9, -0.28); tub.scale.set(0.92 * tw, 0.92 * th, 0.92 * tw);
        }
      }
      if (day70) {
        const hopOut = eout(seg(tq, 11.2, 11.9)), bounce = Math.abs(Math.sin(seg(tq, 11.2, 11.9) * Math.PI * 2)) * 0.28;
        bushes.forEach((b, i) => { if (i === 1 || i === 3) b.position.set(b.userData.home.x + hopOut * 3.15, 0.18 + bounce, b.userData.home.z + hopOut * 1.1); });
        trees[1].position.set(2.5 + hopOut * 3.2, bounce, -1.9 - hopOut * 2.4);
        const g = jump(tq, 150 / 12, 0.0, 1), [sw, sh] = squash(tq, 150 / 12);
        wing.visible = tq >= 148 / 12 && g > 0.01;
        wing.scale.set(Math.max(0.01, g) * sw, Math.max(0.25, g) * sh, Math.max(0.25, g) * sw);
        const [mw, mh] = squash(tq, 150 / 12, 0.5); main.scale.set(mw, mh, mw);
        owner.group.visible = tq >= 12.9;
        place(owner.group, 3.2, tq >= 12.9 ? seq(tq, 12.9, [0.5, 0.15, 0]) : 0, 1.75, -0.35 + jitter(tq, 2, 0.012), 1.2);
        const wave = tq > 13.4 ? Math.sin((tq - 13.4) * 13) * 0.4 : 0;
        owner.pose(tq > 13.4 ? { raiseR: 2.05 + wave * 0.8, swingR: 0.45, raiseL: 0.3, tilt: -0.1 } : { turn: -0.5, nod: -0.1, raiseL: tq > 12.5 ? 1.8 : 0.2, raiseR: tq > 12.5 ? 1.8 : 0.2, swingL: 0.4, swingR: 0.4 });
        owner.mouth(tq > 13.4 ? "smile" : tq > 12.4 ? "oh" : "flat");
      }
      if (turn) {
        // rewind: the planet-sized house kneads itself back down to a cottage
        const back = eout(seg(tq, 41.67, 42.5)), g = lerp(1.65, 1, back);
        const creep = 1 + 0.013 * seg(tq, 44.0, 45.4);
        main.scale.set(g * creep, g, g);
        main.position.x = 0;
        bushes.forEach((b, i) => { if (i === 1 || i === 3) b.position.set(b.userData.home.x + 2.4, 0.18, b.userData.home.z - 1.4); });
        place(owner.group, 1.98, 0, 0.98, -1.0 + jitter(tq, 2, 0.01), 1.0);
        owner.group.visible = tq >= 42.5;
        owner.group.position.y = tq >= 42.5 ? seq(tq, 42.5, [0.4, 0.12, 0]) : 0;
        const lean = tq > 43.9 ? 0.3 : 0.14;
        owner.pose({ lean, swingR: 1.35, raiseR: 0.22, raiseL: 0.25, nod: 0.18, turn: tq > 46.6 ? 0.75 : 0.0, tilt: tq > 46.6 ? 0.12 : 0 });
        owner.mouth(tq > 46.6 ? "flat" : "oh");
        glass.visible = tq >= 42.75;
        dashes.visible = tq >= 42.5;
        place(glass, 1.46, 0.55 + Math.sin(tq * 2.4) * 0.015, 1.06, -1.0 + 0.2, 1);
      }
      if (call) {
        tub.visible = true; place(tub, 0.9, 0, 1.78, -0.3, 1.14);
        const [sw, sh] = squash(tq, 634 / 12), g = jump(tq, 634 / 12, 1, 1.06);
        main.scale.set(g * sw, g * sh, g * sw);
        place(owner.group, 0.86, 0.04, 1.79, -0.05 + jitter(tq, 2, 0.012), 1.0);
        owner.lower.visible = false;
        const up = tq >= 52.8;
        owner.pose({ raiseL: 1.25, raiseR: up ? seq(tq, 52.8, [2.0, 2.65, 2.45, 2.55]) : 1.25 + Math.sin(tq * 4) * 0.08, swingR: 0.2, swingL: 0.1, tilt: Math.sin(tq * 2) * 0.07 });
        owner.mouth("smile");
      }
    },
    cam(shot, t) {
      if (shot === "hook") return camOf([[0, [0, 2.25, 0.2], 17.2, 17, 11], [3.0, [0, 2.2, 0.2], 16.0, 16, 8]], t, V(-0.1, 0.8, 1.2), 0.34);
      if (shot === "day1") return camOf([[5.83, [0, 2.3, 0.4], 17.4, 20, 7], [8.2, [0.05, 2.05, 1.0], 15.4, 22, 4], [11.08, [0.15, 1.95, 1.2], 14.6, 23, 1]], t, V(0.2, 0.5, t > 9 ? 1.9 : 1.0), 0.34);
      if (shot === "day70") return camOf([[11.08, [0.35, 2.25, 0.2], 17.2, 19, 7], [12.35, [0.7, 2.2, 0.2], 18.2, 19, 4], [13.05, [1.5, 2.15, 0.2], 24.2, 19, 2], [14.58, [1.55, 2.1, 0.2], 25.2, 19, -1]], t, V(1.6, 0.8, 0.9), 0.4);
      if (shot === "turn") return camOf([[41.67, [0.3, 2.4, 0], 18, 15, 16], [43.1, [1.15, 2.5, 0.7], 13.4, 14, 33], [47.42, [1.25, 2.4, 0.75], 12.2, 14, 29]], t, V(1.45, 0.5, 0.85), 0.24);
      return camOf([[50.58, [0.82, 1.2, 1.6], 9.4, 19, 5], [51.4, [0.8, 1.35, 1.5], 10.2, 19, 7], [53.5, [0, 2.25, 0.2], 17.2, 17, 11]], t, V(0.85, 0.7, 1.8), 0.32);
    },
  };
}

// =====================================================================================  YEAR 1: football field
export function fieldSet() {
  const w = studioWorld({ shadowRadius: 12, aperture: 0.5, keyDir: [-0.7, 0.7, 0.3] }), s = w.scene;
  s.background = sky([[0, "#4a95d2"], [0.5, "#a9daee"], [1, "#ffe8c9"]]);
  s.add(P.ground(56, 56, 0x8dbb55));
  s.add(P.footballField());
  const hw = 4.0, hd = 5.9, house = P.house({ w: hw - 0.3, d: hd - 0.3, h: 1.45, roofH: 1.25, detail: 1.15 }); s.add(house);
  const r = rng(21), crowd = [C.coral, C.navy, C.gold, C.teal, C.plum, C.white], fans = [];
  for (const side of [-1, 1]) for (let row = 0; row < 3; row++) {
    const x = side * (2.75 + row * 0.42);
    s.add(mesh(slab(0.42, 0.22 + row * 0.2, 8.4, 0.05, { res: 0.12 }), M(C.stone), x, (0.22 + row * 0.2) / 2, -0.2));
    for (let i = 0; i < 22; i++) {
      const z = -4.2 + i * 0.38 + (r() - 0.5) * 0.1;
      if (r() < 0.14) continue;
      const y = 0.22 + row * 0.2, fan = new THREE.Group();
      fan.add(mesh(blob(0.11, { s: [1, 1.25, 1], detail: 6 }), M(crowd[(r() * crowd.length) | 0]), 0, 0.11, 0), mesh(blob(0.085, { detail: 6 }), M([0xe9ac7e, 0xb97a52, 0xf2c4a0, 0x8a5636][(r() * 4) | 0]), -side * 0.02, 0.31, 0));
      place(fan, x, y, z); fan.userData = { y, phase: r() * 6 }; s.add(fan); fans.push(fan);
    }
  }
  const carrier = P.person({ shirt: 0x3d6fb8, pants: 0x2b3a67, style: "cap", cap: 0x2b3a67, mouth: "flat", skin: 0xb97a52 }); s.add(carrier.group);
  const bag = new THREE.Group();
  bag.add(mesh(slab(0.34, 0.3, 0.18, 0.07), M(C.wood)), mesh(slab(0.2, 0.13, 0.03, 0.01), M(C.white), 0.02, 0.17, 0.04), mesh(slab(0.18, 0.12, 0.03, 0.01), M(C.cream), -0.04, 0.16, -0.01));
  s.add(place(bag, -1.64, 0.2, 3.27, 0.5));
  const q = word("?", 0.85, M(C.coral), { depth: 0.18, bevel: 0.045 }); s.add(q);
  for (const [x, z, sc, sd] of [[-5.6, -5, 1.5, 3], [5.4, -6.5, 1.8, 4], [-4.9, -9, 1.9, 5], [1.5, -9.5, 1.6, 6], [5.9, -1, 1.2, 7], [-6, 1.5, 1.25, 8], [5.2, 4.6, 1.1, 9], [-5, 5.4, 1.2, 10], [-1.8, -8.5, 1.4, 11], [3.6, -12, 1.8, 12], [-7.5, -12, 1.7, 13], [7.6, -11, 1.5, 14]]) s.add(place(P.tree(sc, sd), x, 0, z));
  s.add(P.tufts(700, [-9, 9, -11, 9], (x, z) => Math.abs(x) < 3.8 && Math.abs(z) < 5.2));
  s.add(place(P.cloud(1.1, 3, 0), -4.5, 6.2, -12), place(P.cloud(0.9, 4, 0), 4.2, 5.2, -11));
  return {
    world: w,
    update(shot, tq) {
      const hit = 193 / 12; // "football"
      const k = jump(tq, hit, 0.4, 1), [sw, sh] = squash(tq, hit, 0.55);
      house.scale.set(k * sw, lerp(0.55, 1, (k - 0.4) / 0.6) * sh, k * sw);
      house.position.set(0, 0.02, -4.5 + (hd * Math.min(k * sw, 1.1)) / 2);
      place(carrier.group, -1.2, 0.02, 3.1, tq < 15.5 ? 0.15 : 0.55 + jitter(tq, 3, 0.012), 1.25);
      carrier.pose(tq < 15.5 ? { raiseR: 0.2, swingR: 1.1, raiseL: 0.2, nod: 0.32 } : { raiseR: tq > hit ? 1.7 : 0.5, swingR: 0.7, raiseL: 0.2, nod: -0.22, tilt: tq > 16.4 ? 0.22 : 0 });
      carrier.mouth(tq > hit ? "oh" : "flat"); carrier.blink(blinkAt(tq, 2));
      const qk = pop(tq, 197 / 12); q.visible = qk > 0; q.scale.setScalar(qk); place(q, -0.62, 1.45 + Math.sin(tq * 6) * 0.04, 3.1, 0.1 + Math.sin(tq * 4) * 0.12);
      fans.forEach((f) => (f.position.y = f.userData.y + (tq > hit ? Math.max(0, Math.sin(tq * 11 + f.userData.phase)) * 0.13 : 0)));
    },
    cam: (shot, t) => camOf([[14.58, [0.0, 2.3, 0.8], 23.5, 24, 5], [16.0, [0, 2.35, 0], 26, 27, 9], [17.17, [0, 2.4, -0.3], 28, 28, 13]], t, V(-0.4, 0.8, 1.6), 0.5),
  };
}

// =====================================================================================  YEAR 2: the Pentagon
export function pentagonSet() {
  const w = studioWorld({ shadowRadius: 11, aperture: 0.46, keyDir: [-0.65, 0.75, 0.3] }), s = w.scene;
  s.background = sky([[0, "#6fb6dd"], [1, "#cfe8d0"]]);
  s.add(P.ground(60, 60, 0x9fc06a));
  const poly = (R, path) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2, x = Math.cos(a) * R, y = Math.sin(a) * R; i ? path.lineTo(x, y) : path.moveTo(x, y); } path.closePath(); return path; };
  const ringGeo = (R, r, h, bev = 0.035) => { const sh = poly(R, new THREE.Shape()); sh.holes.push(poly(r, new THREE.Path())); const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelSize: bev * 0.7, bevelOffset: -bev * 0.7, bevelThickness: bev, bevelSegments: 3 }); g.rotateX(-Math.PI / 2); return g; };
  const pent = new THREE.Group(), R = 1.846; // regular pentagon, same footprint (34 acres with courtyard) as the house (33)
  pent.add(mesh(ringGeo(R, 0.74, 0.34), M(0xd9cfba), 0, 0.04, 0));
  for (const [a, b] of [[1.78, 1.56], [1.42, 1.2], [1.06, 0.86]]) pent.add(mesh(ringGeo(a, b, 0.1), M(0x9c9284), 0, 0.4, 0));
  const court = new THREE.ExtrudeGeometry(poly(0.76, new THREE.Shape()), { depth: 0.07, bevelEnabled: false }); court.rotateX(-Math.PI / 2);
  pent.add(mesh(court, M(C.leaf2), 0, 0.02, 0));
  for (const [x, z] of [[0, 0], [-0.25, 0.18], [0.28, -0.12], [0.1, 0.3], [-0.18, -0.28]]) pent.add(mesh(blob(0.1, { detail: 6 }), M(C.leaf), x, 0.15, z));
  const winM = M(0x4a5a73, { rough: 0.3 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2, b = a + (Math.PI * 2) / 5; // matches the extruded outline after the flip
    for (let k = 1; k < 12; k++) {
      const x = lerp(Math.cos(a) * R, Math.cos(b) * R, k / 12), z = lerp(Math.sin(a) * R, Math.sin(b) * R, k / 12);
      for (const y of [0.14, 0.28]) { const win = mesh(slab(0.07, 0.07, 0.05, 0.015), winM, x, y, z); win.lookAt(x * 2, y, z * 2); pent.add(win); }
    }
  }
  s.add(pent);
  const house = P.house({ w: 2.28, d: 2.86, h: 0.8, roofH: 0.72, detail: 0.72, flowerBoxes: false }); s.add(house);
  // roads, parking and little cars all around
  const road = M(0x8d8a94, { still: true });
  for (const z of [-3.1, 3.2]) s.add(mesh(slab(30, 0.06, 0.55, 0.02, { res: 0.2 }), road, 0, 0.0, z));
  for (const x of [-4.4, 4.3]) s.add(mesh(slab(0.55, 0.06, 30, 0.02, { res: 0.2 }), road, x, 0.005, 0));
  s.add(mesh(slab(30, 0.08, 2.6, 0.2, { res: 0.25 }), M(C.sea, { rough: 0.35, still: true }), 0, 0.0, -9.3));
  const carGeo = slab(0.2, 0.12, 0.34, 0.055), carCols = [C.coral, C.gold, C.white, C.teal, 0x3d6fb8, C.plum], r = rng(33), cars = [];
  for (const [x0, x1, z0, rows] of [[-3.8, 3.8, 3.85, 4], [-3.8, 3.8, -4.3, 2], [-8, -5, -2.5, 8], [4.9, 8, -2.5, 8]]) for (let row = 0; row < rows; row++) for (let x = x0; x < x1; x += 0.34) {
    if (r() < 0.2) continue;
    const c = mesh(carGeo, M(carCols[(r() * carCols.length) | 0]), x, 0.07, z0 + row * 0.62); s.add(c); cars.push(c);
  }
  for (let i = 0; i < 46; i++) { const x = -9 + r() * 18, z = r() < 0.5 ? -6.6 + r() * 1.4 : 6.6 + r() * 5; s.add(place(P.tree(0.35 + r() * 0.3, i), x, 0, z)); }
  const ant = mesh(slab(0.24, 0.14, 0.4, 0.06), M(C.red), 0, 0.09, 3.2, { }); s.add(ant);
  // walkways, flower beds and sightseers round the two buildings
  for (const [z, w] of [[2.35, 8.0], [-2.35, 8.0]]) s.add(mesh(slab(w, 0.05, 0.22, 0.02, { res: 0.12 }), M(C.sand), 0, 0.01, z));
  s.add(mesh(slab(0.2, 0.05, 4.7, 0.02, { res: 0.12 }), M(C.sand), -0.02, 0.012, 0));
  const bloom = [C.coral, C.pink, C.gold, C.white, 0xa77be0], folks = [];
  for (let i = 0; i < 150; i++) { const x = -3.9 + r() * 7.8, z = (r() < 0.5 ? 1 : -1) * (1.95 + r() * 0.28 + (r() < 0.5 ? 0.62 : 0)); s.add(mesh(blob(0.045 + r() * 0.025, { detail: 4 }), M(bloom[(r() * 5) | 0]), x, 0.05, z)); }
  for (let i = 0; i < 34; i++) {
    const g = new THREE.Group(), x = i < 24 ? -3.7 + i * 0.32 + r() * 0.1 : -0.02, z = i < 24 ? (i % 2 ? 2.35 : -2.35) : -1.9 + (i - 24) * 0.42;
    g.add(mesh(blob(0.075, { s: [1, 1.3, 1], detail: 6 }), M(bloom[(r() * 5) | 0]), 0, 0.1, 0), mesh(blob(0.058, { detail: 6 }), M([0xe9ac7e, 0xb97a52, 0xf2c4a0, 0x8a5636][(r() * 4) | 0]), 0, 0.23, 0));
    place(g, x, 0.02, z); g.userData = { p: r() * 6 }; s.add(g); folks.push(g);
  }
  for (const [x, z, sc] of [[-3.5, -2.0, 0.5], [3.5, -1.9, 0.55], [-3.6, 1.8, 0.45], [3.55, 1.85, 0.5], [0.1, -2.85, 0.4], [-2.0, 2.8, 0.4], [1.9, 2.8, 0.42]]) s.add(place(P.tree(sc, (x * 7 + 40) | 0), x, 0, z));
  return {
    world: w,
    update(shot, tq) {
      const slide = eout(seg(tq, 17.17, 17.5));
      place(pent, lerp(-3.0, -1.86, slide), seq(tq, 17.75, [0.18, 0.06, 0]) * (tq >= 17.75 ? 1 : 0), 0.0);
      const hit = 228 / 12; // "Pentagon"
      const k = jump(tq, hit, 0.55, 1), [sw, sh] = squash(tq, hit, 0.6);
      house.scale.set(k * sw, lerp(0.7, 1, (k - 0.55) / 0.45) * sh, k * sw);
      place(house, 1.78, 0.02, 0.0);
      ant.rotation.y = Math.PI / 2; ant.position.x = -9 + ((tq - 17) * 2.6);
      folks.forEach((g) => (g.position.y = 0.02 + (tq > hit ? Math.max(0, Math.sin(tq * 11 + g.userData.p)) * 0.08 : 0)));
    },
    cam: (shot, t) => camOf([[17.17, [0, 0.2, -2.2], 32.4, 50, -2], [19.0, [0, 0.2, -2.2], 31.6, 51, 0], [20.0, [0, 0.2, -2.25], 31.0, 52, 2]], t, V(0, 0.4, 0.2), 0.46),
  };
}

// =====================================================================================  YEAR 3: Central Park
export function parkSet() {
  const w = studioWorld({ shadowRadius: 11, aperture: 0.5, keyDir: [-0.7, 0.68, 0.25] }), s = w.scene;
  s.background = sky([[0, "#79bfe2"], [1, "#ffdcae"]]);
  s.add(P.ground(60, 60, 0xb9ada0));
  const park = new THREE.Group(), r = rng(52);
  park.add(mesh(slab(1.2, 0.14, 6.0, 0.05, { res: 0.06 }), M(C.grass, { still: true }), 0, 0.05, 0));
  for (const [x, z, sx, sz] of [[0.02, -1.35, 0.4, 0.55], [-0.22, 0.75, 0.2, 0.32], [0.18, 2.1, 0.24, 0.2]]) park.add(mesh(blob(1, { s: [sx, 0.045, sz], detail: 14, lump: 0.03, freq: 2 }), M(C.water, { rough: 0.2 }), x, 0.125, z));
  park.add(mesh(snake([[-0.45, 0.135, -2.9], [0.35, 0.135, -2.2], [-0.4, 0.135, -0.4], [0.3, 0.135, 0.4], [0.38, 0.135, 1.4], [-0.3, 0.135, 2.4], [0.2, 0.135, 2.9]], 0.032), M(C.sand)));
  for (let i = 0; i < 210; i++) {
    const x = -0.52 + r() * 1.04, z = -2.9 + r() * 5.8;
    if ((x - 0.02) ** 2 / 0.2 + (z + 1.35) ** 2 / 0.36 < 1 || (x + 0.22) ** 2 / 0.06 + (z - 0.75) ** 2 / 0.14 < 1) continue;
    park.add(mesh(blob(0.055 + r() * 0.045, { detail: 4 }), M(r() < 0.5 ? C.leaf : C.leaf2), x, 0.17, z));
  }
  s.add(park);
  const cols = [0xe9dcc3, 0xd89a7a, 0xa8bccd, 0xcfc2dc, 0xf0cd84, 0x9fb7a5, 0xd6d0c4];
  const geos = cols.map((c, i) => slab(0.4, 1, 0.4, 0.045, { res: 0.09, seed: i }));
  const mats4 = cols.map(() => []);
  for (let x = -9; x <= 9; x += 0.56) for (let z = -12; z <= 8; z += 0.56) {
    if (Math.abs(x) < 1.35 && z > -3.7 && z < 3.7) continue;
    if (r() < 0.1) continue;
    const near = Math.abs(x) < 2.6 && z > -3 && z < 8;
    const h = 0.14 + r() * r() * (z < -3 ? 1.5 : near ? 0.45 : 0.9), c = (r() * cols.length) | 0;
    mats4[c].push(new THREE.Matrix4().compose(V(x + (r() - 0.5) * 0.05, h / 2, z + (r() - 0.5) * 0.05), new THREE.Quaternion(), V(0.7 + r() * 0.45, h, 0.7 + r() * 0.45)));
  }
  mats4.forEach((list, i) => { const inst = new THREE.InstancedMesh(geos[i], M(cols[i]), list.length); list.forEach((m, k) => inst.setMatrixAt(k, m)); inst.castShadow = inst.receiveShadow = true; s.add(inst); });
  const house = P.house({ w: 1.62, d: 6.05, h: 0.72, roofH: 0.6, detail: 0.62, flowerBoxes: false }); s.add(house);
  const clouds = [place(P.cloud(0.8, 3, 0), -3.4, 3.4, -3), place(P.cloud(0.65, 4, 0), 3.3, 2.9, 1.5)]; s.add(...clouds);
  return {
    world: w,
    update(shot, tq) {
      const hit = 257 / 12; // "Central"
      const k = tq < hit ? jump(tq, hit, 0.17, 1) : lerp(0.17, 1, seq(tq, hit, [0.6, 1.03, 0.98, 1.01, 1])), [sw, sh] = squash(tq, hit, 0.4);
      const drop = tq < hit - 0.17 ? 1.45 + Math.sin(tq * 5) * 0.07 : seq(tq, hit - 0.17, [1.9, 1.2, 0.4, 0.09, 0.2, 0.09]);
      house.scale.set(k * sw, Math.max(0.28, k) * sh, k * sw);
      house.position.set(0, drop, 0); house.rotation.y = tq < hit - 0.17 ? Math.sin(tq * 2.2) * 0.09 : 0;
      clouds[0].position.x = -3.4 - seg(tq, hit, 22.6) * 0.5; clouds[1].position.x = 3.3 + seg(tq, hit, 22.6) * 0.5;
    },
    cam: (shot, t) => camOf([[20.0, [0, 0.3, -1.9], 29, 47, -13], [21.4, [0, 0.3, -1.9], 30, 48, -9], [22.67, [0, 0.3, -1.9], 31.5, 49, -5]], t, V(0, 0.5, 0.5), 0.5),
  };
}

// =====================================================================================  YEAR 5: Delaware
export function delawareSet(geo) {
  const w = studioWorld({ shadowRadius: 10, aperture: 0.42, keyDir: [-0.65, 0.75, 0.25] }), s = w.scene;
  s.background = sky([[0, "#3d93c4"], [1, "#6fc0da"]]);
  s.add(mesh(slab(44, 0.6, 44, 0.2, { lump: 0.03, freq: 1.1, maxSeg: 120 }), M(C.sea, { tile: 1.8, depth: 0.05, rough: 0.45, mottle: 0.14, still: true }), 0, -0.42, 0, { cast: false }));
  const r = rng(12), waves = [];
  for (let i = 0; i < 120; i++) {
    const x = -9 + r() * 18, z = -11 + r() * 21, l = 0.18 + r() * 0.28;
    if (Math.abs(x) < 3.1 && Math.abs(z) < 3.0) continue;
    const m = mesh(snake([[-l, 0, 0], [-l * 0.4, 0.015, -0.07], [0, 0.005, 0], [l * 0.45, 0.015, -0.06], [l, 0, 0]], 0.022), M(0x8fd6ea, { rough: 0.5 }), x, -0.1, z);
    m.userData.x = x; s.add(m); waves.push(m);
  }
  const mi = 1 / 19.2, lat0 = 39.15, lon0 = -75.42, kx = 69.17 * Math.cos((lat0 * Math.PI) / 180);
  const proj = ([lon, lat]) => [(lon - lon0) * kx * mi, (lat - lat0) * 69.0 * mi];
  const de = P.mapPiece(geo.states.Delaware, proj, 0.34, M(C.coral, { tile: 1.1 }), { bevel: 0.05 });
  s.add(place(de, -1.42, -0.05, 0.15));
  const folk = [[-1.55, 1.2, 0.4], [-1.18, 0.55, 0.9], [-1.78, 0.1, 1.15], [-1.62, -0.9, 1.0]].map(([x, z, ry], i) => {
    const p = P.person({ shirt: [C.gold, C.teal, C.white, C.plum][i], mouth: "oh", seed: i + 2, style: i % 2 ? "bun" : "curls" });
    s.add(place(p.group, x, 0.32, z, ry, 0.42));
    return p;
  });
  const hw = 40 * mi, hd = 70 * mi, house = P.house({ w: hw, d: hd, h: 0.95, roofH: 0.8, detail: 0.7, flowerBoxes: false }); s.add(house);
  const boat = new THREE.Group();
  boat.add(mesh(slab(0.26, 0.14, 0.6, 0.06), M(C.white)), mesh(slab(0.18, 0.13, 0.24, 0.04), M(C.roof), 0, 0.12, -0.04), mesh(snake([[0, 0.18, 0.04], [0, 0.34, 0.04]], 0.04), M(C.ink)));
  s.add(boat);
  for (const [name, col] of [["Maryland", C.sage], ["New Jersey", 0xc9d58e], ["Pennsylvania", 0xb7cd9a], ["New York", 0xa9c78a], ["Virginia", 0xc9d58e]]) {
    s.add(place(P.mapPiece(geo.states[name], proj, 0.18, M(col, { tile: 1.4 }), { bevel: 0.04, minArea: 0.05 }), -0.05, -0.2, -6.2));
  }
  const dropClouds = [place(P.cloud(0.82, 3, 0), 1.2, 1.5, -1.2), place(P.cloud(0.72, 4, 0), 1.9, 1.9, 0.9), place(P.cloud(0.6, 5, 0), 0.9, 1.2, 2.2)];
  s.add(...dropClouds);
  const shade = mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0c3550, transparent: true, opacity: 0.5, depthWrite: false }), 1.45, -0.08, 0.1, { cast: false, receive: false });
  s.add(shade);
  const splash = [0, 1].map(() => { const pts = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; pts.push([Math.cos(a) * 1.45, 0, Math.sin(a) * 2.15]); } const m = mesh(snake(pts, 0.05, { closed: true }), M(C.white, { emissive: 0.2 })); s.add(m); return m; });
  return {
    world: w,
    update(shot, tq) {
      const flash = shot === "flash", hit = flash ? 59 / 12 : 290 / 12; // "Delaware" (4.9 s and 24.16 s)
      const [sw, sh] = squash(tq, hit);
      if (flash) {
        house.visible = tq >= hit - 0.34;
        house.scale.set(sw, sh, sw);
        house.position.set(1.45, tq < hit ? seq(tq, hit - 0.34, [5.2, 3.4, 1.7, 0.5]) : -0.1, 0.1);
      } else {
        const k = jump(tq, hit, 0.4, 1);
        house.visible = true;
        house.scale.set(k * sw, lerp(0.6, 1, (k - 0.4) / 0.6) * sh, k * sw);
        house.position.set(1.45, -0.1, 0.1);
      }
      const part = eout(seg(tq, hit - 0.34, hit + 0.2));
      dropClouds.forEach((c, i) => { c.visible = flash; c.position.set([1.2, 1.9, 0.9][i] + part * [1.9, 2.1, -0.2][i] + Math.sin(tq * 1.7 + i) * 0.08, [1.5, 1.9, 1.2][i], [-1.2, 0.9, 2.2][i] + part * [-1.5, 0.4, 1.8][i]); });
      const sk = seg(tq, 3.0, hit); shade.visible = flash && tq < hit; shade.scale.set(0.25 + sk * 0.95, 1, 0.4 + sk * 1.6);
      splash.forEach((m, i) => { const k = (tq - hit - i * 0.17) / 0.7; m.visible = k > 0 && k < 1; m.scale.set(1 + k * 0.38, 1 - k * 0.7, 1 + k * 0.3); m.position.set(1.45, -0.09, 0.1); });
      waves.forEach((m, i) => (m.position.x = m.userData.x + Math.sin(tq * 1.6 + i) * 0.07));
      folk.forEach((p, i) => { p.pose({ raiseL: i % 2 ? 2.2 : 0.2, raiseR: tq >= hit ? 2.3 + Math.sin(tq * 9 + i) * 0.25 : 1.2, nod: -0.25 }); p.group.position.y = 0.32 + (tq >= hit ? Math.max(0, Math.sin((tq - hit) * 12 + i)) * 0.07 : 0); });
      place(boat, -0.05 + Math.sin(tq * 0.8) * 0.05, -0.06 + Math.sin(tq * 3) * 0.015, 2.55 - (tq % 30) * 0.004, -0.7);
    },
    cam: (shot, t) => shot === "flash"
      ? camOf([[3.0, [0.05, 0.6, -1.4], 25, 38, 5], [4.35, [0, 0.2, -2.25], 28.8, 47, 0], [5.83, [0, 0.2, -2.25], 27.4, 47.5, -1]], t, V(0, 0.7, 0.2), 0.42)
      : camOf([[22.67, [0, 0.2, -2.25], 30.2, 45, -4], [24.1, [0, 0.2, -2.25], 28.6, 47, -1], [25.0, [0, 0.2, -2.25], 27.8, 48, 0]], t, V(0, 0.7, 0.2), 0.42),
  };
}

// =====================================================================================  YEAR 7: the whole U.S.
export function usaSet(geo) {
  const w = studioWorld({ shadowRadius: 11, aperture: 0.4, keyDir: [-0.65, 0.75, 0.3] }), s = w.scene;
  s.background = sky([[0, "#3d93c4"], [1, "#6fc0da"]]);
  s.add(mesh(slab(60, 0.6, 60, 0.2, { lump: 0.03, freq: 1.1, maxSeg: 120 }), M(C.sea, { tile: 1.8, depth: 0.05, rough: 0.45, mottle: 0.14, still: true }), 0, -0.45, 0, { cast: false }));
  const mi = 1 / 484, lat0 = 38, lon0 = -96, kx = 69.17 * Math.cos((lat0 * Math.PI) / 180);
  const proj = ([lon, lat]) => [(lon - lon0) * kx * mi, (lat - lat0) * 69.0 * mi];
  const near = geo.land.filter((ring) => ring.some(([lon, lat]) => lon > -135 && lon < -55 && lat > 12 && lat < 58));
  s.add(place(P.mapPiece(near, proj, 0.1, M(0xbfcf92, { tile: 1.6 }), { bevel: 0.025, minArea: 0.003 }), 0, -0.17, 0));
  const warm = [0xf3b65a, 0xee8f57, 0xf0cf6e, 0xe9a24a, 0xf59a7a];
  Object.entries(geo.states).filter(([n]) => n !== "Alaska" && n !== "Hawaii").forEach(([name, rings], i) => s.add(place(P.mapPiece(rings, proj, 0.15, M(warm[i % warm.length], { tile: 1.2 }), { bevel: 0.018, minArea: 0.0004 }), 0, -0.09, 0)));
  const house = P.house({ w: 5.55, d: 2.75, h: 0.85, roofH: 0.8, detail: 0.78, flowerBoxes: false }); s.add(house);
  const clouds = [place(P.cloud(0.8, 3, 0), -1.9, 1.5, 0.6), place(P.cloud(0.7, 4, 0), 1.8, 1.7, -0.5)]; s.add(...clouds);
  const r = rng(71), boats = [];
  for (const [x, z] of [[-3.6, 2.6], [3.4, 2.2], [-1.2, 3.6], [2.0, 3.9], [-3.8, 0.2]]) {
    const b = new THREE.Group();
    b.add(mesh(slab(0.14, 0.09, 0.34, 0.035), M(C.white)), mesh(slab(0.1, 0.08, 0.13, 0.025), M(C.roof), 0, 0.07, -0.02));
    s.add(place(b, x, -0.1, z, r() * 6)); boats.push(b);
  }
  for (let i = 0; i < 90; i++) { const x = -9 + r() * 18, z = 2.9 + r() * 7, l = 0.14 + r() * 0.2; s.add(mesh(snake([[x - l, -0.13, z], [x, -0.11, z - 0.05], [x + l, -0.13, z]], 0.018), M(0x8fd6ea, { rough: 0.5 }))); }
  return {
    world: w,
    update(shot, tq) {
      const hit = 321 / 12; // "ENTIRE"
      const kk = tq < hit + 0.25 ? 0.13 + 0.22 * seg(tq, hit - 0.2, hit + 0.17) : jump(tq, hit + 0.25, 0.13, 1);
      const [sw, sh] = squash(tq, hit + 0.25);
      house.scale.set(kk * sw, Math.max(0.3, kk) * sh, kk * sw);
      house.position.set(lerp(-0.3, 0.02, seg(kk, 0.13, 1)), 0.07, lerp(-0.1, 0.05, seg(kk, 0.13, 1)));
      const push = eout(seg(tq, hit, hit + 0.6));
      clouds[0].position.set(-1.9 - push * 2.0, 1.5 + push * 0.4, 0.6 + push * 1.6); clouds[1].position.set(1.8 + push * 1.9, 1.7 + push * 0.4, -0.5 - push * 1.0);
      boats.forEach((b, i) => (b.position.y = -0.1 + Math.sin(tq * 3 + i) * 0.015));
    },
    cam: (shot, t) => camOf([[25.0, [0, 0.2, -2.5], 29, 49, 3], [26.7, [0, 0.2, -2.55], 31, 50, 0], [28.92, [0, 0.2, -2.6], 33.5, 51, -3]], t, V(0, 0.7, 0.3), 0.4),
  };
}

// =====================================================================================  LUCKILY: the closet
export function closetSet() {
  const w = studioWorld({ shadowRadius: 9, aperture: 0.2, keyDir: [-0.25, 0.8, 0.55], hemiI: 0.9, skyI: 0.8 }), s = w.scene;
  s.background = sky([[0, "#4a2f58"], [0.33, "#8a5672"], [0.45, "#ffd9a8"], [1, "#e9c79c"]]);
  for (let i = -4; i <= 4; i++) s.add(mesh(slab(0.4, 0.1, 44, 0.025, { res: 0.1, maxSeg: 60 }), M((i + 20) % 2 ? 0xc98d55 : 0xb87d49, { still: true }), i * 0.42, -0.055, -16, { cast: false }));
  for (const side of [-1, 1]) {
    s.add(mesh(slab(0.24, 3.0, 44, 0.08, { res: 0.18, maxSeg: 80 }), M(0xf0b8a6, { still: true }), side * 1.86, 1.5, -16));
    s.add(mesh(snake([[side * 1.22, 1.62, 3], [side * 1.22, 1.62, -10], [side * 1.22, 1.62, -30]], 0.045), M(C.gold, { rough: 0.4 })));
    s.add(mesh(slab(0.6, 0.11, 40, 0.04, { res: 0.12, maxSeg: 80 }), M(C.cream, { still: true }), side * 1.48, 2.3, -15));
    for (let z = 2.2; z > -30; z -= 2.6) s.add(mesh(slab(0.11, 1.7, 0.11, 0.04), M(C.cream), side * 1.68, 0.85, z), mesh(slab(0.5, 0.07, 0.09, 0.03), M(C.cream), side * 1.45, 1.66, z));
  }
  const hanger = (x, z, ry) => { const g = new THREE.Group(); g.add(mesh(snake([[0, 0.1, 0], [0, 0.2, 0], [0.05, 0.245, 0], [0.09, 0.2, 0]], 0.017), M(C.stone)), mesh(snake([[0, 0.1, 0], [-0.25, -0.07, 0], [0.25, -0.07, 0], [0, 0.1, 0]], 0.022, { tension: 0.05 }), M(C.wood))); place(g, x, 1.45, z, ry); g.scale.setScalar(1.18); return g; };
  const hs = [];
  for (const side of [-1, 1]) for (let z = 1.6; z > -24; z -= 0.42) { if (side < 0 && z > -0.1 && z < 0.8) continue; const h = hanger(side * 1.22, z, 0.5 * side); s.add(h); hs.push(h); }
  const boxCols = [C.teal, C.coral, C.gold, 0x9fc6d8, C.plum];
  const r = rng(9);
  for (const side of [-1, 1]) for (let z = 0.8; z > -24; z -= 0.75) if (r() < 0.55) s.add(mesh(slab(0.36, 0.26 + r() * 0.16, 0.5, 0.07), M(boxCols[(r() * 5) | 0]), side * 1.46, 2.52, z));
  for (let z = -1; z > -30; z -= 4.2) { s.add(mesh(blob(0.2, { detail: 8 }), M(0xfff0c0, { emissive: 0.8 }), 0, 4.3, z, { cast: false }), mesh(snake([[0, 4.45, z], [0, 6.5, z]], 0.012, { lump: 0 }), M(C.stone), 0, 0, 0, { cast: false })); }
  const rug = mesh(blob(0.9, { s: [1.05, 0.04, 0.85], detail: 18 }), M(C.teal, { still: true }), -0.1, 0.01, 0.7); s.add(rug);
  const owner = P.person({ shirt: C.coral, pants: C.navy, style: "curls", hair: 0x5a2f1c }); s.add(owner.group);
  const shirt = new THREE.Group();
  const sh = new THREE.Shape([[-0.13, 0.12], [-0.3, 0.02], [-0.25, -0.11], [-0.16, -0.07], [-0.16, -0.34], [0.16, -0.34], [0.16, -0.07], [0.25, -0.11], [0.3, 0.02], [0.13, 0.12], [0, 0.07]].map((p) => new THREE.Vector2(...p)));
  shirt.add(mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3 }), M(0x3d6fb8), 0, -0.07, -0.035));
  shirt.add(mesh(snake([[0, 0.05, 0], [0, 0.15, 0], [0.04, 0.19, 0], [0.08, 0.15, 0]], 0.016), M(C.stone)));
  s.add(shirt);
  return {
    world: w,
    update(shot, tq) {
      const hung = tq >= 366 / 12; // "closet"
      place(owner.group, hung ? -0.05 : -0.35, 0, 0.75, (hung ? 0.05 : -0.35) + jitter(tq, 4, 0.012), 1.35);
      owner.blink(blinkAt(tq, 3));
      if (hung) { owner.pose({ raiseL: 1.75 + Math.sin(tq * 6) * 0.08, raiseR: 1.75 - Math.sin(tq * 6) * 0.08, swingL: 0.45, swingR: 0.45, tilt: 0.09 }); owner.mouth("smile"); }
      else { owner.pose({ raiseL: 1.75, swingL: 0.25, raiseR: 0.3, turn: -0.3, nod: -0.1 }); owner.mouth("oh"); }
      const k = seq(tq, 363 / 12, [0, 0.4, 0.8, 1.04, 1]);
      place(shirt, lerp(-0.92, -1.22, k), lerp(1.12, 1.43, k) + (hung ? Math.sin((tq - 30.5) * 9) * Math.max(0, 0.03 - (tq - 30.5) * 0.02) : 0), lerp(0.9, 0.35, k), lerp(0.2, 1.1, k), 1.2);
    },
    cam: (shot, t) => camOf([[28.92, [-0.05, 1.95, -0.6], 14.2, 11, 3], [31.58, [-0.1, 1.8, -1.2], 12.4, 10, -2]], t, V(-0.3, 0.9, 0.6), 0.09),
  };
}

// =====================================================================================  UNLUCKILY: the fridge
export function hallSet() {
  const w = studioWorld({ shadowRadius: 10, aperture: 0.07, keyDir: [-0.5, 0.75, 0.45] }), s = w.scene;
  s.background = sky([[0, "#6a74b8"], [0.34, "#c99bb8"], [0.47, "#ffd2a6"], [1, "#e0a97c"]]);
  for (let i = -16; i <= 16; i++) s.add(mesh(slab(0.62, 0.1, 90, 0.025, { res: 0.15, maxSeg: 90 }), M((i + 40) % 2 ? 0xc98d55 : 0xb87d49, { still: true }), i * 0.64, -0.055, -36, { cast: false }));
  for (let z = -0.2; z > -33; z -= 0.9) s.add(mesh(slab(0.13, 0.03, 0.48, 0.012), M(C.cream), 0.95, 0.012, z));
  const couch = new THREE.Group(), cm = M(C.teal), cm2 = M(0x2aa59d);
  couch.add(mesh(slab(1.9, 0.32, 0.9, 0.13), cm, 0, 0.27, 0), mesh(slab(1.9, 0.95, 0.3, 0.13), cm, 0, 0.68, -0.52));
  for (const x of [-1.06, 1.06]) couch.add(mesh(slab(0.3, 0.7, 1.0, 0.14), cm, x, 0.46, -0.05));
  for (const x of [-0.46, 0.46]) couch.add(mesh(slab(0.9, 0.18, 0.78, 0.08), cm2, x, 0.5, 0.03));
  for (const x of [-0.9, 0.9]) couch.add(mesh(blob(0.07, { detail: 6 }), M(C.wood), x, 0.06, 0.3));
  couch.add(mesh(slab(0.5, 0.46, 0.17, 0.08), M(C.gold), -0.58, 0.8, -0.29));
  place(couch, -0.7, 0, 0.5, 0.2); s.add(couch);
  const owner = P.person({ shirt: C.coral, pants: C.navy, style: "curls", hair: 0x5a2f1c, mouth: "flat" }); s.add(owner.group);
  const legs = new THREE.Group();
  for (const x of [-0.11, 0.11]) {
    legs.add(mesh(snake([[x, 0.675, 0.02], [x, 0.675, 0.3], [x, 0.66, 0.55]], 0.08), M(C.navy)), mesh(snake([[x, 0.66, 0.57], [x, 0.4, 0.6], [x, 0.14, 0.6]], 0.075), M(C.navy)), mesh(blob(0.1, { s: [1, 0.65, 1.35], detail: 8 }), M(0x5b3524), x, 0.07, 0.65));
  }
  s.add(legs);
  const lamp = new THREE.Group();
  lamp.add(mesh(snake([[0, 0, 0], [0, 1.35, 0]], 0.035), M(C.wood)), mesh(lathe([[0.36, 0], [0.3, 0.12], [0.18, 0.4], [0.001, 0.42]]), M(0xffe0a0, { emissive: 0.45 }), 0, 1.25, 0), mesh(blob(0.22, { s: [1, 0.25, 1], detail: 8 }), M(C.wood), 0, 0.03, 0));
  s.add(place(lamp, -2.45, 0, 0.0));
  const sign = new THREE.Group();
  sign.add(mesh(slab(0.11, 1.5, 0.11, 0.04), M(C.wood), 0, 0.75, 0), mesh(slab(1.55, 0.86, 0.13, 0.07), M(0x2f8a52), 0, 1.75, 0));
  sign.add(place(word("FRIDGE", 0.31, M(C.white), { depth: 0.06, bevel: 0.012 }), 0, 1.82, 0.1), place(word("2,000 MI", 0.27, M(C.white), { depth: 0.06, bevel: 0.01 }), 0, 1.45, 0.1));
  s.add(place(sign, 1.6, 0, -9.0, -0.12, 0.85));
  const fridge = new THREE.Group();
  fridge.add(mesh(slab(0.9, 1.8, 0.8, 0.14), M(C.white, { emissive: 0.3 }), 0, 0.92, 0), mesh(slab(0.92, 0.05, 0.03, 0.012), M(C.stone), 0, 1.2, 0.41));
  fridge.add(mesh(snake([[-0.28, 1.3, 0.45], [-0.28, 1.65, 0.45]], 0.04), M(C.stone)), mesh(snake([[-0.28, 0.55, 0.45], [-0.28, 1.05, 0.45]], 0.04), M(C.stone)), mesh(blob(0.09, { s: [1, 1, 0.4] }), M(C.coral), 0.15, 1.5, 0.42), mesh(blob(0.08, { s: [1, 1, 0.4] }), M(C.gold), 0.22, 0.8, 0.42));
  s.add(place(fridge, 0.85, 0, -29, -0.05, 1.5));
  const r = rng(61);
  for (const side of [-1, 1]) for (let z = -3; z > -40; z -= 3.1) {
    const x = side * (4.3 + r() * 0.5);
    if (r() < 0.55) s.add(place(P.tree(0.55 + r() * 0.3, (z * -3) | 0), x, 0, z));
    else s.add(place(lamp.clone(), x, 0, z, 0, 0.9));
    if (r() < 0.7) s.add(place(P.cloud(0.45 + r() * 0.4, 2, 0), side * (2.5 + r() * 4), 4.4 + r() * 1.8, z - 6));
  }
  const car = new THREE.Group();
  car.add(mesh(slab(0.78, 0.34, 1.25, 0.15), M(C.red), 0, 0.34, 0), mesh(slab(0.7, 0.26, 0.07, 0.03), M(C.glass, { rough: 0.3 }), 0, 0.63, -0.26));
  const wheels = [];
  for (const x of [-0.42, 0.42]) for (const z of [-0.4, 0.42]) { const wh = new THREE.Group(); wh.add(mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.13, 24).rotateZ(Math.PI / 2), M(C.ink)), mesh(blob(0.07, { detail: 6 }), M(C.stone), Math.sign(x) * 0.07, 0, 0)); place(wh, x, 0.19, z); car.add(wh); wheels.push(wh); }
  for (const x of [-0.22, 0.22]) car.add(mesh(blob(0.065, { detail: 6 }), M(C.gold, { emissive: 0.4 }), x, 0.38, 0.63));
  const driver = P.person({ shirt: C.coral, pants: C.navy, style: "curls", hair: 0x5a2f1c }); driver.lower.visible = false; car.add(driver.group); place(driver.group, 0, 0.22, 0.05, 0, 0.9);
  s.add(car);
  return {
    world: w,
    update(shot, tq) {
      const go = tq >= 406 / 12; // "miles"
      couch.updateMatrixWorld(true);
      const seat = V(0.12, 0, -0.04).applyMatrix4(couch.matrixWorld);
      owner.group.visible = legs.visible = tq < 34.25;
      place(owner.group, seat.x, 0.59 - 0.286, seat.z, 0.2 + jitter(tq, 5, 0.01), 1.3);
      owner.lower.visible = false; place(legs, seat.x, 0, seat.z, 0.2);
      const sigh = tq > 33.2 && !go;
      owner.pose({ raiseL: 0.35, raiseR: sigh ? 0.2 : 0.35, swingL: 0.3, swingR: 0.3, turn: tq < 32.7 ? 0 : tq < 33.55 ? 1.75 : 0.35, nod: sigh && tq > 33.7 ? 0.35 : 0, tilt: sigh ? -0.1 : 0 });
      owner.mouth("flat"); owner.blink(blinkAt(tq, 6));
      car.visible = tq >= 33.9;
      const drive = eio(seg(tq, 34.25, 35.6));
      const bounce = tq >= 34.25 ? Math.abs(Math.sin(tq * 19)) * 0.025 : seq(tq, 33.9, [1.2, 0.5, 0, 0.12, 0]);
      place(car, lerp(1.2, 0.6, Math.min(1, drive * 1.7)), bounce, lerp(0.75, -10.5, drive), Math.PI * seg(tq, 34.08, 34.33), car.visible ? 1 : 0.001);
      driver.group.visible = tq >= 34.25;
      driver.group.rotation.y = tq > 34.9 ? Math.PI - 0.9 : 0;
      driver.pose({ raiseL: 0.2, raiseR: tq > 34.9 ? 2.4 + Math.sin(tq * 12) * 0.35 : 0.2, swingL: 1.0, swingR: tq > 34.9 ? 0.2 : 1.0 });
      driver.mouth("smile");
      wheels.forEach((wh) => (wh.rotation.x = drive * 30));
    },
    cam: (shot, t) => camOf([[31.58, [0.2, 1.9, -2.0], 13.6, 3.5, -7], [33.8, [0.25, 1.8, -2.2], 12.8, 3.5, -5], [35.33, [0.65, 1.6, -5.4], 13.4, 3.5, -1]], t, V(t < 33.9 ? -0.5 : 1.1, 0.9, t < 33.9 ? 0.4 : -4.5), 0.07),
  };
}

// =====================================================================================  YEAR 8: the planet
export function planetSet(geo) {
  const w = studioWorld({ shadowRadius: 7, aperture: 0.3, keyDir: [-0.7, 0.55, 0.55], hemiI: 0.45, skyI: 0.9, rimI: 1.7, skyColor: 0xb9c4ff }), s = w.scene;
  s.background = sky([[0, "#15163a"], [0.55, "#2c2c66"], [1, "#6b4a86"]]);
  const R = 2.05, mask = P.landMask(geo.land);
  const body = new THREE.Group(); s.add(body);
  const ball = P.planet(R, mask, 0xe78a3c, C.butter, { lon0: -92, relief: 0.03 }); body.add(ball);
  // colours: Earth first, then the butter-yellow house skin sweeps over it from the north pole
  const col = ball.geometry.attributes.color, pos = ball.geometry.attributes.position, houseCol = Float32Array.from(col.array), earthCol = new Float32Array(col.count * 3), arrive = new Float32Array(col.count);
  const land = new THREE.Color(C.grass), sea = new THREE.Color(C.sea), orange = new THREE.Color(0xe78a3c), butter = new THREE.Color(C.butter), tmp = new THREE.Color(), v = new THREE.Vector3(), r0 = rng(4);
  for (let i = 0; i < col.count; i++) {
    const t = Math.min(1, Math.max(0, (houseCol[i * 3 + 1] - butter.g) / (orange.g - butter.g)));
    tmp.copy(sea).lerp(land, t); earthCol.set([tmp.r, tmp.g, tmp.b], i * 3);
    v.fromBufferAttribute(pos, i).normalize();
    arrive[i] = Math.acos(v.y) / Math.PI + Math.sin(v.x * 7 + v.z * 5) * 0.035 + Math.sin(v.z * 11 - v.x * 9) * 0.02;
  }
  let lastFront = -9;
  const paint = (front) => {
    if (Math.abs(front - lastFront) < 1e-4) return;
    lastFront = front;
    for (let i = 0; i < col.count; i++) { const k = Math.min(1, Math.max(0, (front - arrive[i]) / 0.025)); for (let j = 0; j < 3; j++) col.array[i * 3 + j] = earthCol[i * 3 + j] + (houseCol[i * 3 + j] - earthCol[i * 3 + j]) * k; }
    col.needsUpdate = true;
  };
  const trim = M(C.cream);
  const stick = (obj, lon, lat, lift = 0) => {
    const n = P.sphPos(1, lon, lat), g = new THREE.Group(), up = V(0, 1, 0);
    const right = up.clone().cross(n).normalize(), top = n.clone().cross(right).normalize();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, top, n));
    g.position.copy(n).multiplyScalar(R + 0.045 + lift); obj.position.y -= 0.23; g.add(obj); return g;
  };
  const win = (seed) => {
    const g = new THREE.Group(), r = rng(seed);
    g.add(mesh(slab(0.4, 0.46, 0.09, 0.04), M(0x35284a), 0, 0.23, 0));
    const skin = [0xe9ac7e, 0xb97a52, 0xf2c4a0, 0x8a5636][(r() * 4) | 0], shirt = [C.coral, C.teal, C.gold, C.plum, 0x3d6fb8][(r() * 5) | 0];
    const guy = new THREE.Group();
    guy.add(mesh(blob(0.14, { s: [1, 0.75, 0.6], detail: 8 }), M(shirt), 0, 0.1, 0.06), mesh(blob(0.105, { detail: 9 }), M(skin), 0, 0.26, 0.08));
    for (const e of [-0.035, 0.035]) guy.add(mesh(blob(0.017, { detail: 5 }), M(C.ink, { rough: 0.3 }), e, 0.28, 0.182));
    guy.add(mesh(blob(0.08, { s: [1.15, 0.6, 0.9], detail: 7 }), M([0x4a2a1a, 0x1c1714, 0xd8a13a, 0xc0c0c8][(r() * 4) | 0]), 0, 0.355, 0.05));
    g.add(guy);
    for (const [p, q] of [[[-0.21, 0], [0.21, 0]], [[0.21, 0], [0.21, 0.46]], [[0.21, 0.46], [-0.21, 0.46]], [[-0.21, 0.46], [-0.21, 0]]]) g.add(mesh(snake([[p[0], p[1], 0.09], [q[0], q[1], 0.09]], 0.038), trim));
    const arm = new THREE.Group(); arm.position.set(0.13, 0.12, 0.13);
    arm.add(mesh(snake([[0, 0, 0], [0.13, 0.14, 0.07], [0.15, 0.28, 0.05]], 0.032), M(shirt)), mesh(blob(0.044, { detail: 6 }), M(skin), 0.15, 0.31, 0.05));
    g.add(arm);
    g.userData = { guy, arm, waves: r() < 0.7, phase: r() * 6 };
    return g;
  };
  const spots = [[-52, 28], [-14, 34], [27, 26], [58, 6], [-68, -4], [-34, 3], [38, -14], [-48, -32], [48, -38], [6, 12], [-6, 43], [44, 37], [-45, 41], [74, 30], [-80, 30], [20, -45], [-18, -50]];
  const wins = spots.map(([lon, lat], i) => { const o = win(40 + i), g = stick(o, lon, lat); body.add(g); return { g, o, a: (90 - lat) / 180 }; });
  const door = new THREE.Group();
  door.add(mesh(slab(0.52, 0.82, 0.12, 0.06), M(C.teal), 0, 0.23, 0), mesh(blob(0.05, { detail: 6 }), M(C.gold, { rough: 0.4 }), 0.15, 0.22, 0.09));
  door.add(mesh(snake([[-0.3, -0.18, 0.07], [-0.3, 0.5, 0.07], [-0.17, 0.68, 0.07], [0.17, 0.68, 0.07], [0.3, 0.5, 0.07], [0.3, -0.18, 0.07]], 0.05), trim));
  const doorG = stick(door, 9, -22); body.add(doorG);
  const roof = new THREE.Group(); body.add(roof);
  const capLat = 57, rows = 7, rb = R * Math.cos((capLat * Math.PI) / 180) + 0.1, y0 = R * Math.sin((capLat * Math.PI) / 180) - 0.04, hcone = 1.14;
  roof.add(mesh(new THREE.ConeGeometry(rb - 0.05, 1.12, 48, 1, true), M(C.roofDark), 0, y0 + 0.54, 0));
  const tiles = new THREE.InstancedMesh(slab(0.3, 0.085, 0.27, 0.04, { res: 0.04 }), M(C.roof), 400), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  let n = 0;
  for (let row = 0; row < rows; row++) {
    const t = row / rows, rad = rb * (1 - t) + 0.03, y = y0 + hcone * t, cnt = Math.max(5, Math.round((Math.PI * 2 * rad) / 0.25));
    for (let i = 0; i < cnt; i++) { const a = (i / cnt) * Math.PI * 2 + row * 0.35; q.setFromEuler(new THREE.Euler(Math.atan2(hcone, rb), a, 0, "YXZ")); m4.compose(V(Math.sin(a) * rad, y + 0.08, Math.cos(a) * rad), q, V(1, 1, 1)); tiles.setMatrixAt(n++, m4); }
  }
  tiles.count = n; tiles.castShadow = tiles.receiveShadow = true;
  roof.add(tiles, mesh(blob(0.13, { detail: 9 }), M(C.gold), 0, y0 + hcone + 0.12, 0));
  roof.add(mesh(slab(0.34, 0.8, 0.34, 0.06), M(C.brick), 0.78, R * 0.99, 0.1), mesh(slab(0.45, 0.11, 0.45, 0.045), M(C.stone), 0.78, R * 0.99 + 0.42, 0.1));
  const smokeM = M(0xdcd8f0, { emissive: 0.2 });
  const puffs = [0.12, 0.16, 0.19].map((rad) => { const m = mesh(blob(rad, { detail: 9, lump: rad * 0.12 }), smokeM, 0, 0, 0); roof.add(m); return m; });
  // dirty dishes: a teetering stack plus a few strays in orbit
  const plate = () => { const g = new THREE.Group(); g.add(mesh(lathe([[0.001, 0], [0.2, 0.005], [0.3, 0.05], [0.31, 0.075], [0.2, 0.04], [0.001, 0.035]]), M(C.white, { rough: 0.35 }))); const r = rng(g.id); for (let i = 0; i < 3; i++) g.add(mesh(blob(0.045, { s: [1, 0.3, 0.8], detail: 6 }), M([0x8a5a2c, 0xb03a2a, 0x6c8a2c][i]), (r() - 0.5) * 0.24, 0.05, (r() - 0.5) * 0.24)); return g; };
  const stack = new THREE.Group(), plates = [];
  for (let i = 0; i < 7; i++) { const p = plate(); p.position.set(Math.sin(i * 2.1) * 0.05, i * 0.085, Math.cos(i * 1.7) * 0.04); stack.add(p); plates.push(p); }
  body.add(stack);
  const strays = [0, 1, 2, 3].map((i) => { const p = plate(); s.add(p); return p; });
  s.add(mesh(blob(0.42, { detail: 14, lump: 0.05, freq: 5 }), M(0xd9d4e6), -2.55, -2.2, 0.9));
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? 0.08 : 0.18; star[i ? "lineTo" : "moveTo"](Math.cos(a) * rr, Math.sin(a) * rr); }
  const sg = new THREE.ExtrudeGeometry(star, { depth: 0.05, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.03, bevelSegments: 3 });
  const r = rng(77), stars = [];
  for (let i = 0; i < 34; i++) { const m = mesh(sg, M(C.gold, { emissive: 0.35 }), -5.5 + r() * 11, -5.5 + r() * 12, -3 - r() * 7, { cast: false }); m.userData = { s: 0.5 + r() * 0.8, p: r() * 6 }; s.add(m); stars.push(m); }
  return {
    world: w,
    update(shot, tq) {
      const hit = 446 / 12; // "whole planet"
      const front = -0.06 + 0.2 * seg(tq, 35.4, 36.6) + 0.94 * eio(seg(tq, 36.6, hit + 0.1));
      paint(front);
      wins.forEach((wn, i) => {
        const t0 = 36.7 + (wn.a * 0.9) + (i % 3) * 0.08;
        const k = i < 11 ? pop(tq, Math.min(t0, 37.9)) : pop(tq, 462 / 12 + (i - 11) / 12 * 1.4); // the rest pop on "eight billion"
        wn.g.visible = k > 0; wn.g.scale.setScalar(Math.max(0.001, k));
        const u = wn.o.userData;
        u.guy.position.y = tq > 38.5 ? Math.max(0, Math.sin(tq * 7 + u.phase)) * 0.05 : 0;
        u.arm.visible = u.waves && tq > 38.4;
        u.arm.rotation.z = Math.sin(tq * 9 + u.phase) * 0.4;
      });
      const dk = pop(tq, hit + 0.05); doorG.visible = dk > 0; doorG.scale.setScalar(Math.max(0.001, dk));
      const rk = tq < 36.6 ? 99 : seq(tq, 36.6, [3.4, 2.2, 1.0, 0, 0.22, 0]);
      roof.visible = rk < 50; roof.position.y = Math.min(rk, 4);
      const [rw, rh] = squash(tq, 36.85, 0.7); roof.scale.set(rw, rh, rw);
      puffs.forEach((m, i) => { const k = (tq * 0.5 + i / 3) % 1; m.position.set(0.9 + k * 0.85, R + 0.55 + Math.sin(k * 2.4) * 0.25, 0.1); m.scale.setScalar(0.5 + Math.sin(k * Math.PI) * 0.6); m.visible = tq < 40.7; });
      const pk = seg(tq, 40.5, 41.0);
      stack.visible = pk > 0;
      stack.position.set(0.78, R * 0.99 + 0.5, 0.1); stack.rotation.z = Math.sin(tq * 8) * 0.09 * pk;
      plates.forEach((p, i) => { p.visible = tq >= 40.5 + i / 12; p.position.x = Math.sin(i * 2.1) * 0.05 + Math.sin(tq * 8) * 0.012 * i; });
      strays.forEach((p, i) => { const k = seg(tq, 40.9 + i * 0.08, 41.7), a = i * 1.7 + 0.6; p.visible = k > 0; p.position.set(Math.cos(a) * (1.7 + k * 1.1), R * 0.7 - k * 1.2 - i * 0.55, 2.2 + Math.sin(a) * 0.3); p.rotation.set(1.1 + tq * 3 + i, 0.3, tq * 2 + i); });
      body.rotation.set(0, lerp(-0.22, 0.2, seg(tq, 35.33, 41.67)), 0.06);
      stars.forEach((m) => { m.scale.setScalar(m.userData.s * (1 + 0.22 * Math.sin(tq * 5 + m.userData.p))); m.rotation.z = m.userData.p + tq * 0.25; });
    },
    cam: (shot, t) => camOf([[35.33, [0, 1.35, 0], 24.5, 6, -5], [37.2, [0, 1.65, 0], 21.6, 6, -2], [39.5, [0, 1.9, 0], 20.8, 6, 0], [41.67, [0, 2.15, 0], 20.4, 6, 4]], t, V(0, 0, R + 0.1), 0.3),
  };
}

// =====================================================================================  LESSON: stack it daily
export function towerSet() {
  const w = studioWorld({ shadowRadius: 9, aperture: 0.3 }), s = w.scene;
  s.background = sky([[0, "#4f9fdc"], [0.45, "#9fd6f2"], [0.62, "#ffe9c8"], [1, "#ffd9ae"]]);
  s.add(P.ground(40, 36, C.grass));
  const cols = [C.butter, C.coral, C.teal, C.gold], count = [1, 2, 3, 5, 8, 13, 21], xs = [-1.78, -1.27, -0.76, -0.25, 0.26, 0.77, 1.58];
  const H = 0.118, columns = count.map((n, i) => {
    const wd = i === 6 ? 0.82 : 0.42, geo = slab(wd, H, wd, 0.045, { res: 0.04, lump: 0.007, seed: i }), slices = [];
    for (let k = 0; k < n; k++) { const m = mesh(geo, M(cols[k % 4]), xs[i] + Math.sin(k * 2.3 + i) * 0.012, H / 2 + k * (H - 0.003), Math.cos(k * 1.7) * 0.012); m.rotation.y = Math.sin(k * 3.1 + i) * 0.07; m.userData = { y: m.position.y, t: i < 4 ? 47.2 + i * 0.03 + k * 0.012 : 47.55 + (i - 4) * 0.4 + (k / n) * 0.3 }; s.add(m); slices.push(m); }
    const home = P.house({ flowerBoxes: false }); home.visible = false; s.add(home);
    return { slices, home, n, x: xs[i], s: [0.07, 0.085, 0.1, 0.118, 0.14, 0.166, 0.13][i] };
  });
  const owner = P.person({ shirt: C.coral, pants: C.navy, style: "curls", hair: 0x5a2f1c }); s.add(owner.group);
  const r = rng(15), cols2 = [C.coral, C.pink, C.gold, C.white, 0xa77be0];
  for (let i = 0; i < 80; i++) { const x = -5 + r() * 10, z = -2 + r() * 7; if ((Math.abs(x) < 2.4 && Math.abs(z) < 0.7) || Math.hypot(x + 1.5, z - 1.3) < 0.6) continue; const f = place(P.flower(cols2[(r() * 5) | 0], i), x, 0, z); f.scale.setScalar(0.9 + r() * 0.5); s.add(f); }
  s.add(P.tufts(420, [-7, 7, -6, 7], (x, z) => Math.abs(x) < 2.3 && Math.abs(z) < 0.5));
  for (const [x, z, sc, sd] of [[-3.8, -4, 1.4, 3], [3.8, -5, 1.7, 4], [-6, -8, 1.8, 5], [5.8, -9, 1.5, 6], [0.5, -10, 1.3, 7], [-1.8, -9, 1.1, 8]]) s.add(place(P.tree(sc, sd), x, 0, z));
  s.add(place(P.house({ wall: 0x9fc6d8, flowerBoxes: false }), -3.0, 0, -7, 0.35, 0.65), place(P.house({ wall: 0xeba6a0, flowerBoxes: false }), 3.1, 0, -7.5, -0.35, 0.65));
  s.add(place(P.cloud(0.8, 3), -3.0, 5.6, -5), place(P.cloud(0.6, 4), 3.4, 4.8, -6));
  s.add(P.fence([-4.4, 0, -2.2], [4.4, 0, -2.2]));
  for (const [x, z] of [[-2.6, -1.4], [-0.9, -1.6], [0.9, -1.55], [2.7, -1.4], [2.9, 0.9], [-2.9, 2.2], [1.6, 2.0], [-0.4, 2.4]]) s.add(mesh(blob(0.3, { s: [1.2, 0.8, 1], detail: 10, lump: 0.05, freq: 6 }), M(C.leaf), x, 0.16, z));
  return {
    world: w,
    update(shot, tq) {
      let tall = 0;
      columns.forEach((c, i) => {
        let top = 0;
        c.slices.forEach((m) => {
          const t0 = Math.floor(m.userData.t * 12) / 12;
          m.visible = tq >= t0 - 1e-4;
          m.position.y = m.userData.y + seq(tq, t0, [0.3, 0.07, 0]);
          if (m.visible) top = m.userData.y + H / 2;
        });
        tall = Math.max(tall, top);
        c.home.visible = top > 0;
        const big = i === 6, hit = 598 / 12; // "small"
        const k = big ? jump(tq, hit, c.s, 0.5) : c.s, [sw, sh] = big ? squash(tq, hit) : [1, 1];
        c.home.scale.set(k * sw, k * sh, k * sw);
        c.home.position.set(c.x, top - 0.004, 0);
      });
      place(owner.group, -2.12, 0, 1.15, 0.7 + jitter(tq, 7, 0.012), 1.1);
      owner.pose({ nod: -Math.min(0.45, tall * 0.18), turn: 0.2, raiseL: tq > 49.85 ? 1.9 : 0.3, raiseR: tq > 49.85 ? 1.9 : tall > 0.9 ? 1.1 : 0.3, swingL: 0.4, swingR: 0.5 });
      owner.mouth(tq > 49.85 ? "oh" : "smile"); owner.blink(blinkAt(tq, 8));
    },
    cam: (shot, t) => camOf([[47.42, [-1.05, 1.55, 0.3], 12.5, 15, -2], [48.7, [-0.12, 2.55, 0], 18.9, 12, 2], [49.9, [-0.12, 3.0, 0], 20.8, 11, 5], [50.58, [-0.1, 3.05, 0], 21.3, 11, 7]], t, V(0.4, 1.2, 0.3), 0.3),
  };
}
