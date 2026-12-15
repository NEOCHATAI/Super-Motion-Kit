// Demo film for the brick stop-motion style: the ship of Theseus, told in bricks.
// A red house gets its bricks swapped for blue ones, one by one. Then a house is rebuilt from the old red bricks. Which is the real one?
// Every shot shows what the line says; the camera never stops; bricks move on twos (12 poses a second).
import * as THREE from "three";
import { createStudio, studioWorld } from "./studio.js";
import { onTwos, aim, keys, POSE, eio, seg } from "./anim.js";
import { BrickSet, brick, buddy, buildMosaic, COL, K, BR, PL } from "./bricks.js";
import { houseWalls, houseExtras, tree, flowers, road } from "./props.js";

export const DUR = 18.8;
// moments that are not a single brick: whooshes, the wall dropping in, the reveal, hops
export const MARKS = [{ t: 5.3, type: "hop" }, { t: 7.0, type: "whoosh" }, { t: 11.0, type: "wall" }, { t: 11.6, type: "hop" }, { t: 14.3, type: "whoosh" }, { t: 14.9, type: "whoosh" }, { t: 17.0, type: "reveal" }];
export const SHOTS = [
  { id: "build", a: 0, b: 3.4 },      // "Take a house."
  { id: "one", a: 3.4, b: 7.0 },      // "Replace one brick. Still the same house."
  { id: "wave", a: 7.0, b: 11.2 },    // "Replace another. And another. Keep going."
  { id: "same", a: 11.2, b: 14.4 },   // "Every brick is new. Same house?"
  { id: "which", a: 14.4, b: DUR },   // "Now build a house from the old bricks. Which one is the real one?"
];
const HX = -7, H2 = 14;                // house centre (studs) and the offset to the second house
const w = (x, y, z) => [x * K, y * K, z * K];

function sceneBuild() {
  const world = studioWorld({ fov: 26, shadowRadius: 12, mapSize: 2048, keyColor: 0xfff0dc, keyI: 2.8, skyI: 1.25, hemiI: 0.7, aperture: 0.16, exposure: 1.18, keyDir: [-0.55, 0.8, 0.5] });
  const sc = world.scene;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ color: 0xefe2cb, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.002; floor.receiveShadow = true; sc.add(floor);
  const cv = document.createElement("canvas"); cv.width = 4; cv.height = 256; const cx = cv.getContext("2d"), gr = cx.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#9ed3f0"); gr.addColorStop(1, "#e6f3fa"); cx.fillStyle = gr; cx.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(200, 90), new THREE.MeshBasicMaterial({ map: tex })); back.position.set(0, 34, -48); sc.add(back);

  const set = new BrickSet(); sc.add(set.group);
  const base = brick(36, 24, PL, COL.green); sc.add(base);
  const B = (W, D, H, c, x, y, z, t0, o) => set.put(W, D, H, c, x, y, z, t0, o);
  road(set, 36, 8);

  // ---- house one: red walls, left open for the door and windows ----
  const walls = houseWalls(HX);
  // the swap schedule: two slow ones, then a wave from the bottom up
  const order = walls.map((b, i) => i).sort((a, b) => walls[a].y - walls[b].y || walls[a].x - walls[b].x || walls[a].z - walls[b].z);
  const rankOf = new Map(order.map((idx, rank) => [idx, rank]));
  const first = walls.findIndex((b) => b.r === 1 && b.ry === 0 && b.z > 1 && b.x < HX - 1), second = walls.findIndex((b, i) => i !== first && b.r === 2 && b.ry === 0 && b.z > 1);
  const swapAt = (i) => i === first ? 4.7 : i === second ? 6.0 : 7.5 + (rankOf.get(i) / walls.length) * 3.0;
  walls.forEach((b, i) => {
    const ts = swapAt(i), hr = (n) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
    const pile = [1.2 + hr(1) * 5.4, PL + Math.floor(hr(2) * 3) * 0.5, 3.2 + hr(3) * 3.4], spin = [0, (hr(4) - 0.5) * 2.4, (hr(5) - 0.5) * 0.8];
    // the old red brick leaves for the pile, then (later) joins the second house
    B(b.W, 1, BR, COL.red, b.x, b.y, b.z, b.t, { ry: b.ry, legs: [
      { t0: ts - 0.1, t1: ts + 0.45, to: pile, arc: 3.2, spin },
      { t0: 14.9 + (rankOf.get(i) / walls.length) * 1.6, t1: 15.5 + (rankOf.get(i) / walls.length) * 1.6, to: [b.x + H2, b.y, b.z], arc: 4.5, spin: spin.map((v) => -v) }] });
    B(b.W, 1, BR, COL.blue, b.x, b.y, b.z, ts + 0.05, { ry: b.ry });
  });
  // doors, windows and roofs for both houses, a tree and some flowers
  houseExtras(set, HX, 1.45); houseExtras(set, HX + H2, 15.9);
  tree(set, 15, -6, 2.2);
  flowers(set, [[HX - 2.5, 4.4, COL.red], [HX - 1.5, 4.9, COL.yellow], [HX + 3, 4.5, COL.orange]], 2.9);

  // the title wall: SAME HOUSE? ... then WHICH ONE?
  B(40, 1, 34, COL.blue, 0, PL, -12, 11.0, { studs: false });
  buildMosaic(set, "SAME", { x: 0, y: 20, z: -11, color: COL.yellow, t0: 11.5, step: 0.016, rows: 7, leave: 14.3 });
  buildMosaic(set, "HOUSE?", { x: 0, y: 10, z: -11, color: COL.white, t0: 12.0, step: 0.012, rows: 6, leave: 14.3 });
  buildMosaic(set, "WHICH", { x: 0, y: 20, z: -11, color: COL.yellow, t0: 17.0, step: 0.016, rows: 7 });
  buildMosaic(set, "ONE?", { x: 0, y: 10, z: -11, color: COL.white, t0: 17.5, step: 0.012, rows: 7 });
  return { world, set };
}

export async function createFilm(canvas) {
  const face = new FontFace("Archivo Black", "url(../assets/fonts/ArchivoBlack-Regular.ttf)"); await face.load(); document.fonts.add(face);
  const studio = createStudio(canvas);
  const { world, set } = sceneBuild();
  const man = buddy({ shirt: COL.orange, pants: COL.blue, cap: COL.white }); world.scene.add(man);
  const CAM = {
    build: [[0, w(HX, 2.6, 0), 24, 46, 38], [3.4, w(HX, 2.8, 0), 20, 34, -10]],
    one: [[3.4, w(HX + 0.5, 2.4, 3), 14, 20, -28], [7.0, w(HX + 0.5, 2.6, 3), 17, 17, -14]],
    wave: [[7.0, w(HX, 3.2, 2), 17, 22, -10], [11.2, w(HX + 2, 4.5, 2), 30, 22, 6]],
    same: [[11.2, w(HX + 4, 11, -3), 52, 15, 6], [14.4, w(0, 11.5, -3), 58, 16, 0]],
    which: [[14.4, w(0, 12, 0), 58, 20, 0], [DUR, w(0, 12.5, 0), 66, 24, -6]],
  };
  const shotAt = (t) => SHOTS.find((s) => t >= s.a - 1e-4 && t < s.b - 1e-4) ?? SHOTS[SHOTS.length - 1];
  function pose(t) {
    const shot = shotAt(t), tq = onTwos(t), k = Math.floor(tq * POSE + 1e-4);
    set.update(tq);
    // the block person stands by the road and reacts
    if (t >= 3.3) {
      man.visible = true;
      man.position.set((HX + 5.2) * K, PL * K, 6.2 * K);
      man.rotation.y = -0.35;
      const mood = tq < 5.1 ? "think" : tq < 7.0 ? "smile" : tq < 11.2 ? "smile" : tq < 14.4 ? "wow" : tq < 17 ? "think" : "worry";
      man.userData.setMood(mood);
      man.userData.pose({ walk: 0, wave: tq > 7 && tq < 11 ? 0.9 + Math.sin(tq * POSE * 1.2) * 0.4 : 0, think: mood === "think", bob: Math.sin(k * 0.8), hop: (tq > 11.2 && tq < 11.6) || (tq > 5.0 && tq < 5.3) ? 0.45 : 0 });
    } else man.visible = false;
    const c = keys(CAM[shot.id], t);
    aim(world, c);
    world.focus.set(...c.target);
    return { shot };
  }
  return { studio, world, pose, shotAt, events: () => [...set.events(), ...MARKS].sort((a, b) => a.t - b.t), layout: () => ({ issues: [] }), draw(t, o = {}) { const { shot } = pose(t); studio.render(world, null, { samples: o.samples ?? 28, grainSeed: Math.round(t * 60) }); return shot.id; } };
}
