// The map world for the iso-data-map style: a small neighbourhood (street, houses, shop, park, lake, cross streets), data towers, slide cards,
// routes, clouds and the stage (renderer, lights, shadows). Everything is drawn in code: flat-shaded boxes, prisms, cones. No tiles, no photos, no logos.
// three.js is copied into assets/vendor by vendor.mjs (not committed).
import * as THREE from "../assets/vendor/three.module.min.js";

export const PAL = {
  bg0: "#0A1A2A", bg1: "#12354D", ink: "#0F2233",
  grass: "#A9D18B", grass2: "#97C47A", park: "#8CCB7C", sidewalk: "#E9E4D6", curb: "#CFC8B6",
  road: "#2C3B4C", roadLine: "#F4EFE2",
  amber: "#FFB224", coral: "#FF6A4D", teal: "#25C2B0", sky: "#8EC8F0", cream: "#F6EFDF",
  soil1: "#8A6A4F", soil2: "#6E513B", soil3: "#4C3829",
  walls: ["#F6EFDF", "#F2D9C2", "#CFE3F1", "#D9E8C8", "#F0E1A8", "#E3D3EA"],
  roofs: ["#C96A4E", "#5F7A8E", "#8C5A44", "#6E8F7A", "#A25B5B", "#4E6479"],
  trees: ["#5FA55A", "#4E9A58", "#6DB267", "#7BBF6A"],
};

export function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
const M = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o });
const E = (c, i = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) });

function mesh(geo, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m;
}
export function box(w, h, d, mat, x, y, z, parent) {
  const m = mesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z); parent && parent.add(m); return m;
}
function prism(w, h, d, mat, x, y, z, parent) { // gable roof: triangle in XY, extruded along Z
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
  const m = mesh(g, mat, x, y, z); parent && parent.add(m); return m;
}
function cyl(rt, rb, h, seg, mat, x, y, z, parent) { const m = mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y + h / 2, z); parent && parent.add(m); return m; }

export function tree(x, z, s = 1, parent, r = Math.random) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const c = PAL.trees[Math.floor(r() * PAL.trees.length)];
  cyl(0.07 * s, 0.1 * s, 0.5 * s, 6, M("#7A5A40"), 0, 0, 0, g);
  const a = mesh(new THREE.ConeGeometry(0.5 * s, 0.9 * s, 7), M(c), 0, 0.45 * s + 0.45 * s, 0); g.add(a);
  const b = mesh(new THREE.ConeGeometry(0.38 * s, 0.7 * s, 7), M(c), 0, 0.95 * s + 0.35 * s, 0); g.add(b);
  parent.add(g); return g;
}
export function roundTree(x, z, s, parent, r) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const c = PAL.trees[Math.floor(r() * PAL.trees.length)];
  cyl(0.07 * s, 0.09 * s, 0.6 * s, 6, M("#7A5A40"), 0, 0, 0, g);
  g.add(mesh(new THREE.IcosahedronGeometry(0.46 * s, 0), M(c), 0, 0.9 * s, 0));
  parent.add(g); return g;
}
function lamp(x, z, parent, lit = true) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  cyl(0.03, 0.04, 1.1, 6, M("#35475A"), 0, 0, 0, g);
  g.add(mesh(new THREE.SphereGeometry(0.1, 8, 6), E("#FFE7A8", lit ? 1 : 0.3), 0, 1.15, 0, false));
  parent.add(g);
}
function car(x, z, rot, col, parent) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; g.userData.car = true;
  box(1.5, 0.28, 0.72, M(col), 0, 0.1, 0, g);
  box(0.8, 0.26, 0.62, M("#DDE9F2"), -0.08, 0.38, 0, g);
  [[-0.5, 0.38], [0.5, 0.38], [-0.5, -0.38], [0.5, -0.38]].forEach(([a, b]) => { const w = cyl(0.14, 0.14, 0.1, 10, M("#1B2430"), a, 0, b, g); w.rotation.x = Math.PI / 2; w.position.y = 0.14; });
  parent.add(g);
}

// A house. door faces +Z in local space. Returns {group, door:{x,z}, glow}
export function house(opts, parent) {
  const { x, z, rot = 0, w = 2.2, d = 1.9, h: h0 = 1.15, floors = 1, wall = PAL.walls[0], roof = PAL.roofs[0], lit = false, hero = false } = opts;
  const h = h0 * (floors === 2 ? 1.75 : 1);
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
  box(w, h, d, M(wall), 0, 0, 0, g);
  if (floors === 2) { box(w + 0.02, 0.07, d + 0.02, M("#FFFFFF", { transparent: true, opacity: 0.35 }), 0, h0, 0, g); box(0.42, 0.34, 0.06, E(lit ? "#FFD27A" : "#BFD9EA"), w * 0.22, h0 + 0.35, d / 2 + 0.01, g); box(0.42, 0.34, 0.06, E(lit ? "#FFD27A" : "#BFD9EA"), -w * 0.2, h0 + 0.35, d / 2 + 0.01, g); }
  prism(d + 0.3, 0.75, w + 0.3, M(roof), 0, h, 0, g).rotation.y = Math.PI / 2;  // ridge along X
  box(0.2, 0.55, 0.2, M("#8A5A48"), w * 0.28, h + 0.25, -d * 0.15, g);              // chimney
  // door + windows on +Z face
  box(0.36, 0.62, 0.06, M(hero ? PAL.amber : "#3B4A5C"), -w * 0.18, 0, d / 2 + 0.01, g);
  const winMat = E(lit ? "#FFD27A" : "#BFD9EA", lit ? 1 : 0.95);
  box(0.42, 0.36, 0.06, winMat, w * 0.22, 0.45, d / 2 + 0.01, g);
  box(0.42, 0.34, 0.06, winMat, -w * 0.38, 0.62, d / 2 + 0.01, g).visible = false;
  // side window
  box(0.06, 0.34, 0.4, winMat, w / 2 + 0.01, 0.5, 0, g);
  // step / path
  box(0.5, 0.05, 0.5, M(PAL.sidewalk), -w * 0.18, 0, d / 2 + 0.28, g);
  // ---- detail so the street-level shot is not plain ----
  const white = M("#FFFFFF"), trim = M("#F4F1EA");
  const tr = (cx, cy, ww, hh) => { box(ww + 0.12, 0.05, 0.05, trim, cx, cy + hh, d / 2 + 0.02, g); box(ww + 0.12, 0.05, 0.05, trim, cx, cy - 0.05, d / 2 + 0.02, g); box(0.05, hh + 0.1, 0.05, trim, cx - ww / 2 - 0.04, cy - 0.05, d / 2 + 0.02, g); box(0.05, hh + 0.1, 0.05, trim, cx + ww / 2 + 0.04, cy - 0.05, d / 2 + 0.02, g); };
  tr(w * 0.22, 0.45, 0.42, 0.36);
  const shut = M(opts.shutter || "#3F6E8C");
  box(0.1, 0.4, 0.04, shut, w * 0.22 - 0.31, 0.43, d / 2 + 0.03, g); box(0.1, 0.4, 0.04, shut, w * 0.22 + 0.31, 0.43, d / 2 + 0.03, g);
  box(0.5, 0.05, 0.4, M("#F1ECE0"), -w * 0.18, 0.7, d / 2 + 0.22, g);                             // door canopy
  box(0.04, 0.7, 0.04, white, -w * 0.18 - 0.22, 0, d / 2 + 0.4, g); box(0.04, 0.7, 0.04, white, -w * 0.18 + 0.22, 0, d / 2 + 0.4, g);
  box(0.06, 0.1, 0.06, M("#FFE7A8", {}), -w * 0.18 + 0.3, 0.55, d / 2 + 0.04, g);                 // porch light
  if (opts.garage) { box(0.95, 0.62, 0.9, M(wall), -w / 2 - 0.5, 0, 0.0, g); box(1.0, 0.06, 0.95, M(roof), -w / 2 - 0.5, 0.62, 0, g); box(0.7, 0.46, 0.04, M("#E6E1D5"), -w / 2 - 0.5, 0.02, 0.46, g); for (let k = 0; k < 3; k++) box(0.7, 0.015, 0.045, M("#B8B2A4"), -w / 2 - 0.5, 0.14 + k * 0.14, 0.47, g); }
  // picket fence + hedge along the front yard
  const fz = d / 2 + 0.95, n = Math.round((w + 0.9) / 0.2);
  for (let k = 0; k < n; k++) box(0.07, 0.3, 0.03, white, -w / 2 - 0.45 + k * 0.2, 0, fz, g);
  box(w + 0.9, 0.04, 0.03, white, 0, 0.1, fz, g); box(w + 0.9, 0.04, 0.03, white, 0, 0.22, fz, g);
  for (let k = 0; k < 4; k++) g.add(mesh(new THREE.IcosahedronGeometry(0.17, 0), M(k % 2 ? "#4E9A58" : "#5FA55A"), w * 0.5 - 0.1 - k * 0.22, 0.18, d / 2 + 0.38));
  [0, 1, 2].forEach((k) => box(0.1, 0.1, 0.1, M(["#FF6A4D", "#FFD36B", "#E58AC0"][k]), -w * 0.18 - 0.4 + k * 0.16, 0.05, d / 2 + 0.55, g));  // flower bed
  box(0.05, 0.35, 0.05, M("#6B5646"), -w * 0.18 + 0.6, 0, fz + 0.2, g); box(0.16, 0.12, 0.12, M("#4B5D70"), -w * 0.18 + 0.6, 0.35, fz + 0.2, g);   // mailbox
  g.userData.winMat = winMat; g.userData.house = true; g.userData.hero = hero;
  parent.add(g);
  const doorW = new THREE.Vector3(-w * 0.18, 0.4, d / 2 + 0.3).applyMatrix4(g.matrixWorld.clone().compose(g.position, new THREE.Quaternion().setFromEuler(g.rotation), new THREE.Vector3(1, 1, 1)));
  return { group: g, door: doorW, winMat };
}

export function shop(x, z, rot, parent) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
  box(2.6, 1.3, 2.0, M("#F2D9C2"), 0, 0, 0, g);
  box(2.62, 0.12, 2.02, M("#5F7A8E"), 0, 1.3, 0, g);
  box(1.6, 0.62, 0.06, E("#CFE9F5"), -0.25, 0.35, 1.01, g);                         // shop window
  box(0.46, 0.8, 0.06, M("#3B4A5C"), 0.95, 0, 1.01, g);
  // striped awning (generic, no lettering)
  for (let i = 0; i < 8; i++) {
    const a = box(0.33, 0.06, 0.62, M(i % 2 ? PAL.cream : PAL.coral), -1.15 + i * 0.33, 1.0, 1.28, g); a.rotation.x = 0.28;
  }
  box(0.5, 0.5, 0.08, M(PAL.teal), -1.0, 1.45, 1.05, g);                           // blank sign board
  cyl(0.12, 0.09, 0.2, 10, M(PAL.cream), -1.0, 1.5, 1.12, g).rotation.x = Math.PI / 2; // generic cup icon
  // planters
  box(0.4, 0.22, 0.3, M("#8C5A44"), -1.25, 0, 1.45, g); box(0.4, 0.22, 0.3, M("#8C5A44"), 1.2, 0, 1.45, g);
  [-1.25, 1.2].forEach((px) => g.add(mesh(new THREE.IcosahedronGeometry(0.2, 0), M("#5FA55A"), px, 0.38, 1.45)));
  parent.add(g); return g;
}

export function parkBlock(x, z, w, d, parent, r) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  box(w, 0.06, d, M(PAL.park), 0, 0, 0, g);
  const pond = cyl(1.1, 1.1, 0.04, 20, M("#6FB6E6"), -w * 0.18, 0.06, d * 0.1, g); pond.scale.set(1, 1, 0.7);
  box(0.4, 0.06, d * 0.9, M(PAL.sidewalk), w * 0.22, 0.06, 0, g);                    // path
  for (let i = 0; i < 7; i++) roundTree((r() - 0.5) * (w - 1), (r() - 0.5) * (d - 1), 0.9 + r() * 0.5, g, r);
  box(0.8, 0.12, 0.25, M("#8C5A44"), w * 0.05, 0.06, d * 0.3, g);                      // bench
  parent.add(g); return g;
}

// ---------- the neighbourhood ----------
// Street runs along Z (x = 0). Lots on both sides. Cross street at z = -9. Returns handles for cameras and overlays.
export function buildWorld(scene, seed = 7) {
  const r = rng(seed); const W = new THREE.Group(); scene.add(W);
  const H = {}; H.houses = []; H.trees = []; H.group = W;
  const X0 = -14, X1 = 14, Z0 = -16, Z1 = 16;                       // board extents
  // ground: grass slab + strata (diorama edge)
  const sx = X1 - X0, sz = Z1 - Z0;
  box(sx, 0.5, sz, M(PAL.grass), 0, -0.5, 0, W).receiveShadow = true;
  box(sx, 0.4, sz, M(PAL.soil1), 0, -0.9, 0, W);
  box(sx, 0.4, sz, M(PAL.soil2), 0, -1.3, 0, W);
  box(sx, 0.5, sz, M(PAL.soil3), 0, -1.8, 0, W);
  // checker grass tint for lots
  for (let ix = X0; ix < X1; ix += 2) for (let iz = Z0; iz < Z1; iz += 2) if (((ix + iz) / 2) % 2 === 0) box(2, 0.01, 2, M(PAL.grass2), ix + 1, 0, iz + 1, W);
  // roads
  const road = (x, z, w, d) => { box(w, 0.04, d, M(PAL.road), x, 0, z, W); };
  road(0, 0, 3.2, sz);                                              // main street
  road(0, -9, sx, 3.0);                                             // cross street
  road(0, 9, sx, 3.0);                                              // lower cross street
  for (let z = Z0 + 0.5; z < Z1; z += 1.4) box(0.12, 0.01, 0.7, M(PAL.roadLine), 0, 0.045, z, W);
  for (let x = X0 + 0.5; x < X1; x += 1.4) { if (Math.abs(x) < 1.8) continue; box(0.7, 0.01, 0.12, M(PAL.roadLine), x, 0.045, -9, W); box(0.7, 0.01, 0.12, M(PAL.roadLine), x, 0.045, 9, W); }
  // sidewalks along main street and cross streets
  [-1, 1].forEach((s) => { box(0.7, 0.08, sz, M(PAL.sidewalk), s * 1.95, 0, 0, W); });
  [-9, 9].forEach((zz) => [-1, 1].forEach((s) => box(sx, 0.08, 0.6, M(PAL.sidewalk), 0, 0, zz + s * 1.8, W)));
  // houses on both sides, between cross streets
  const hero = { side: 1, z: -3.6 };
  let idx = 0;
  [-1, 1].forEach((side) => {
    for (const zc of [-6.3, -3.6, -1.0, 1.4, 4.0, 6.7, -12.2, -14.5, 12.0, 14.3]) {
      if (Math.abs(zc) > 15.2) continue;
      const isHero = side === hero.side && Math.abs(zc - hero.z) < 0.9;
      const hx = side * 4.6, rot = side === 1 ? -Math.PI / 2 : Math.PI / 2;     // doors face the street
      const w = 2.0 + r() * 0.6, d = 1.8 + r() * 0.4;
      const hh = house({ x: hx, z: isHero ? hero.z : zc, rot, w, d, h: 1.0 + r() * 0.35, floors: (!isHero && r() > 0.62) ? 2 : 1, garage: r() > 0.55, shutter: ["#3F6E8C", "#7A3B3B", "#2F5D50", "#8C6A3F"][Math.floor(r() * 4)], wall: isHero ? "#FFE3C7" : PAL.walls[idx % PAL.walls.length], roof: isHero ? PAL.coral : PAL.roofs[(idx * 3 + 1) % PAL.roofs.length], lit: isHero, hero: isHero }, W);
      hh.isHero = isHero; H.houses.push(hh); if (isHero) H.hero = hh; idx++;
      // front path + hedge
      box(1.7, 0.05, 0.4, M(PAL.sidewalk), side * 2.95, 0, isHero ? hero.z : zc, W);
      if (r() > 0.45) car(side * 1.05, (isHero ? hero.z : zc) + 1.2 * (r() > 0.5 ? 1 : -1), Math.PI / 2, ["#E9564A", "#5C90D6", "#F4B63F", "#FFFFFF", "#4B5D70"][Math.floor(r() * 5)], W);
    }
    // far-side back-yard trees and street trees
    for (let z = -14; z <= 14; z += 2.6) { if (Math.abs(((z + 9) % 18)) < 2) continue; H.trees.push(tree(side * 2.4, z + (r() - 0.5) * 0.6, 0.8 + r() * 0.3, W, r)); }
    for (let i = 0; i < 16; i++) { const zz = -15 + r() * 30; if (Math.abs(Math.abs(zz) - 9) < 2.1) continue; if (side === 1 && zz < -8.5) continue; H.trees.push(roundTree(side * (7.4 + r() * 5.2), zz, 0.9 + r() * 0.6, W, r)); }
  });
  // lake (north-east) with a sand shore: a big blue colour zone
  box(9.6, 0.03, 7.2, M("#E7D9AE"), 9.2, 0, -12.2, W); box(8.6, 0.05, 6.2, M("#4FA5E0"), 9.2, 0, -12.2, W);
  for (let i = 0; i < 5; i++) box(1.1 + r(), 0.06, 0.16, E("#CFE9FB"), 7 + r() * 4.5, 0.05, -14 + r() * 3.6, W);
  // lamps
  for (let z = -13; z <= 14; z += 3.5) { lamp(-2.2, z, W); lamp(2.2, z + 1.7, W); }
  // corner shop at the far (north) end, near the cross street
  H.shop = shop(-4.6, -10.9, Math.PI / 2, W);
  // park on the near-south east block
  H.park = parkBlock(7.6, 12.2, 5.6, 5.4, W, r);
  // a trail through the south west
  box(0.5, 0.05, 6, M("#DDC9A0"), -7.2, 0, 12.2, W);
  [-1, 1].forEach((s) => box(0.1, 0.05, 6, M("#CFB88A"), -7.2 + s * 0.3, 0, 12.2, W));
  // cross-street cars
  car(-6, -9, 0, "#E9564A", W); car(6.5, -9, Math.PI, "#5C90D6", W); car(0.5, 8.4, Math.PI / 2, "#F4B63F", W);
  // extension ground beyond the board: the map reads full-bleed until the closing pull-out sinks it
  const ext = new THREE.Group(); W.add(ext); H.ext = ext;
  const eg = new THREE.Group(); ext.add(eg); H.extGround = eg;
  const slab = (x0, x1, z0, z1) => box(x1 - x0, 0.5, z1 - z0, M(PAL.grass), (x0 + x1) / 2, -0.52, (z0 + z1) / 2, eg);
  slab(-70, 70, -78, Z0); slab(-70, 70, Z1, 78); slab(-70, X0, Z0, Z1); slab(X1, 70, Z0, Z1);
  for (let ix = -70; ix < 70; ix += 2) for (let iz = -78; iz < 78; iz += 2) { if (ix > X0 - 1 && ix < X1 && iz > Z0 - 1 && iz < Z1) continue; if (((ix + iz) / 2) % 2 === 0) box(2, 0.01, 2, M(PAL.grass2), ix + 1, -0.02, iz + 1, eg); }
  // roads continue into the distance
  box(3.2, 0.04, 70, M(PAL.road), 0, -0.02, Z0 - 35, eg); box(3.2, 0.04, 70, M(PAL.road), 0, -0.02, Z1 + 35, eg);
  box(70, 0.04, 3.0, M(PAL.road), X0 - 35, -0.02, -9, eg); box(70, 0.04, 3.0, M(PAL.road), X1 + 35, -0.02, -9, eg); box(70, 0.04, 3.0, M(PAL.road), X0 - 35, -0.02, 9, eg); box(70, 0.04, 3.0, M(PAL.road), X1 + 35, -0.02, 9, eg);
  const r2 = rng(99);
  for (let i = 0; i < 160; i++) { const x = (r2() - 0.5) * 120, z = (r2() - 0.5) * 140; if (x > X0 - 2 && x < X1 + 2 && z > Z0 - 2 && z < Z1 + 2) continue; if (Math.abs(x) < 2.4 || Math.abs(z + 9) < 2.4 || Math.abs(z - 9) < 2.4) continue; (r2() > 0.5 ? roundTree : tree)(x, z, 1 + r2() * 0.6, eg, r2); }
  for (let i = 0; i < 50; i++) { const x = (r2() - 0.5) * 100, z = (r2() - 0.5) * 120; if (x > X0 - 3 && x < X1 + 3 && z > Z0 - 3 && z < Z1 + 3) continue; if (Math.abs(x) < 3 || Math.abs(z + 9) < 3 || Math.abs(z - 9) < 3) continue; house({ x, z, rot: Math.floor(r2() * 4) * Math.PI / 2, w: 2.2, d: 1.9, h: 1.1, wall: PAL.walls[i % 6], roof: PAL.roofs[(i * 5) % 6] }, eg); }
  H.W = { X0, X1, Z0, Z1 };
  return H;
}

// extruded data tower with a flat-top label anchor
export function tower(x, z, w, h, color, parent) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const top = new THREE.Color(color);
  box(w, h, w, M(color), 0, 0, 0, g);
  box(w + 0.1, 0.08, w + 0.1, E(top.clone().lerp(new THREE.Color("#ffffff"), 0.45), 1), 0, h, 0, g);
  parent.add(g); return g;
}

export function cloud(x, y, z, s, parent) {
  const g = new THREE.Group(); g.position.set(x, y, z); const m = new THREE.MeshLambertMaterial({ color: "#FFFFFF", emissive: "#EAF3FF", emissiveIntensity: 0.75, flatShading: true, fog: false });
  [[0, 0, 0, 1.0], [0.9, -0.1, 0.1, 0.75], [-0.9, -0.15, 0, 0.7], [0.3, 0.35, 0, 0.7]].forEach(([a, b, c, r]) => { const q = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), m); q.position.set(a * s, b * s, c * s); q.scale.y = 0.62; q.castShadow = false; q.receiveShadow = false; g.add(q); });
  parent.add(g); return g;
}

// a floating slide card (carousel) painted with a tiny flat scene
export function slideCard(kind, parent, x, y, z, rotY, scale = 1) {
  const cw = 512, ch = 640, c = document.createElement("canvas"); c.width = cw; c.height = ch; const g = c.getContext("2d");
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  g.fillStyle = "#F7F1E3"; rr(0, 0, cw, ch, 36); g.fill(); g.save(); rr(18, 18, cw - 36, ch - 150, 24); g.clip();
  const sky = g.createLinearGradient(0, 0, 0, ch); sky.addColorStop(0, kind === "cafe" ? "#FFD9B0" : "#9ED3F5"); sky.addColorStop(1, kind === "cafe" ? "#FFEFD8" : "#E4F3FF"); g.fillStyle = sky; g.fillRect(0, 0, cw, ch);
  const tri = (x1, y1, x2, y2, x3, y3, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.fill(); };
  if (kind === "park") { g.fillStyle = "#8CCB7C"; g.fillRect(0, 300, cw, 300); g.fillStyle = "#6FB6E6"; g.beginPath(); g.ellipse(170, 400, 130, 46, 0, 0, 7); g.fill();
    [[360, 330, 1], [430, 360, 0.8], [90, 290, 0.7]].forEach(([tx, ty, s]) => { g.fillStyle = "#7A5A40"; g.fillRect(tx - 8 * s, ty, 16 * s, 70 * s); g.fillStyle = "#4E9A58"; g.beginPath(); g.arc(tx, ty - 20 * s, 56 * s, 0, 7); g.fill(); });
    g.fillStyle = "#FFD36B"; g.beginPath(); g.arc(400, 110, 44, 0, 7); g.fill(); }
  if (kind === "cafe") { g.fillStyle = "#F2D9C2"; g.fillRect(60, 200, 392, 330); g.fillStyle = "#5F7A8E"; g.fillRect(50, 180, 412, 30);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#F6EFDF" : "#FF6A4D"; g.fillRect(66 + i * 48, 216, 48, 56); }
    g.fillStyle = "#CFE9F5"; g.fillRect(100, 300, 190, 150); g.fillStyle = "#3B4A5C"; g.fillRect(330, 300, 80, 170);
    g.fillStyle = "#F6EFDF"; g.beginPath(); g.roundRect(120, 330, 70, 60, 10); g.fill(); g.fillStyle = "#8C5A44"; g.fillRect(0, 530, cw, 120); }
  if (kind === "trail") { g.fillStyle = "#A9D18B"; g.fillRect(0, 260, cw, 400); g.fillStyle = "#DDC9A0"; g.beginPath(); g.moveTo(210, 600); g.lineTo(300, 600); g.lineTo(270, 260); g.lineTo(236, 260); g.fill();
    for (let i = 0; i < 9; i++) { const tx = i % 2 ? 80 + (i * 37) % 120 : 360 + (i * 29) % 110, ty = 290 + i * 28; g.fillStyle = "#7A5A40"; g.fillRect(tx - 5, ty, 10, 40); tri(tx - 36, ty + 4, tx + 36, ty + 4, tx, ty - 76, "#4E9A58"); }
    tri(0, 260, 140, 130, 280, 260, "#7FA6C8"); tri(180, 260, 340, 100, 512, 260, "#6B93B6"); }
  g.restore(); g.fillStyle = "#0F2233"; g.font = "800 54px Manrope, sans-serif"; g.fillText(kind === "park" ? "The park" : kind === "cafe" ? "The corner cafe" : "The trail", 36, ch - 62);
  g.fillStyle = "#5C7A90"; g.font = "700 28px SpaceMono, monospace"; g.fillText("SLIDE " + (kind === "park" ? "1" : kind === "cafe" ? "2" : "3"), 36, ch - 104);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = rotY; grp.scale.setScalar(scale);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.0), new THREE.MeshBasicMaterial({ map: tex })); face.position.z = 0.09; grp.add(face);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.1, 0.12), new THREE.MeshLambertMaterial({ color: "#F7F1E3", emissive: "#FFFFFF", emissiveIntensity: 0.5 })); slab.castShadow = true; grp.add(slab);
  parent.add(grp); return grp;
}

// a data tower built from one thin slab per percentage point (reads like a stack of buyers)
export function slabTower(x, z, w, pct, unit, color, parent) {
  const g = new THREE.Group(); g.position.set(x, 0, z); const c = new THREE.Color(color);
  for (let i = 0; i < pct; i++) { const k = i % 2 ? 0.8 : 1.0; box(w, unit * 0.86, w, M(c.clone().multiplyScalar(k), { emissive: c.clone().multiplyScalar(0.42) }), 0, i * unit, 0, g); }
  box(w + 0.14, 0.1, w + 0.14, E(c.clone().lerp(new THREE.Color("#ffffff"), 0.5), 1), 0, pct * unit, 0, g);
  parent.add(g); return g;
}
// a floating data plinth with a visible cutaway edge
export function plinth(w, d, parent, top = "#D9E6EE") {
  const g = new THREE.Group(); box(w, 0.35, d, M(top), 0, -0.35, 0, g); box(w, 0.35, d, M(PAL.soil1), 0, -0.7, 0, g); box(w, 0.35, d, M(PAL.soil2), 0, -1.05, 0, g); box(w, 0.45, d, M(PAL.soil3), 0, -1.5, 0, g);
  parent.add(g); return g;
}

export function glowRing(x, z, rad, color, parent, op = 0.5) {
  const g = new THREE.Mesh(new THREE.RingGeometry(rad * 0.7, rad, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false }));
  g.rotation.x = -Math.PI / 2; g.position.set(x, 0.12, z); parent.add(g);
  const f = new THREE.Mesh(new THREE.CircleGeometry(rad * 0.7, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op * 0.35, side: THREE.DoubleSide, depthWrite: false }));
  f.rotation.x = -Math.PI / 2; f.position.set(x, 0.11, z); parent.add(f); return g;
}

export function dashedRoute(points, color, parent, y = 0.12, width = 0.16) {
  const grp = new THREE.Group(); parent.add(grp);
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1]; const len = a.distanceTo(b); const n = Math.max(1, Math.floor(len / 0.42));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n; const p = a.clone().lerp(b, t);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, width), new THREE.MeshBasicMaterial({ color }));
      seg.position.set(p.x, y, p.z); seg.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); grp.add(seg);
    }
  }
  return grp;
}

export function makeStage(canvas, w, h) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: true });
  renderer.setSize(w, h, false); renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight("#EAF4FF", "#7E8F78", 1.05); scene.add(hemi);
  const fill = new THREE.DirectionalLight("#BFDFFF", 0.75); fill.position.set(16, 10, 18); scene.add(fill);
  const sun = new THREE.DirectionalLight("#FFF1D6", 2.05); sun.position.set(-14, 22, 10); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); const sc = sun.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 80; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun); scene.add(sun.target);
  return { renderer, scene, sun };
}
export { THREE };
