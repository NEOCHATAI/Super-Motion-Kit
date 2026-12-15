// Brick-built props. Each helper adds bricks to a BrickSet (studs, drop-in times) and returns what it made.
// Positions are in studs; y = PL is the top of a baseplate.
import { BR, PL, COL, fillRun } from "./bricks.js";

const FRONT = (r, i) => !((i === 3 || i === 4) && r <= 2) && !((i === 1 || i === 6) && (r === 1 || r === 2));   // door and two windows
const SIDE = (r, j) => !((j === 2 || j === 3) && (r === 1 || r === 2));                                           // a window on each side

/** The wall bricks of an 8 x 6 house, five courses, as plain specs (so a film can swap, move or colour them). */
export function houseWalls(hx, hz = 0, t0 = 0.25, step = 0.3) {
  const walls = [];
  for (let r = 0; r < 5; r++) {
    const t = t0 + r * step, y = PL + r * BR;
    for (const [jz, solid] of [[5, (i) => FRONT(r, i)], [0, () => true]]) {
      let i = 0;
      while (i < 8) {
        if (!solid(i)) { i++; continue; }
        let n = 0; while (i + n < 8 && solid(i + n)) n++;
        let p = i; for (const l of fillRun(n, r % 2)) { walls.push({ W: l, x: hx - 4 + p + l / 2, y, z: hz - 3 + jz + 0.5, t: t + ((p * 7 + jz) % 5) * 0.03, ry: 0, r }); p += l; }
        i += n;
      }
    }
    for (const ix of [0, 7]) {
      let j = 1;
      while (j < 5) {
        if (!SIDE(r, j)) { j++; continue; }
        let n = 0; while (j + n < 5 && SIDE(r, j + n)) n++;
        let p = j; for (const l of fillRun(n, r % 2)) { walls.push({ W: l, x: hx - 4 + ix + 0.5, y, z: hz - 3 + p + l / 2, t: t + ((p * 5 + ix) % 5) * 0.03, ry: Math.PI / 2, r }); p += l; }
        j += n;
      }
    }
  }
  return walls;
}
/** Door, window glass, a five-step roof and a chimney for a house made with houseWalls(). t = when they start to drop. */
export function houseExtras(set, hx, t, o = {}) {
  const hz = o.z ?? 0;
  set.put(2, 1, BR * 3, o.door ?? COL.white, hx, PL, hz + 2.5, t, { studs: false, from: "front" });
  for (const i of [1, 6]) set.put(1, 1, BR * 2, COL.sky, hx - 4 + i + 0.5, PL + BR, hz + 2.5, t + 0.05, { studs: false, glass: true, from: "front" });
  for (const ix of [0, 7]) set.put(2, 1, BR * 2, COL.sky, hx - 4 + ix + 0.5, PL + BR, hz, t + 0.05, { studs: false, glass: true, ry: Math.PI / 2, from: ix ? "right" : "left" });
  [10, 8, 6, 4, 2].forEach((W, l) => set.put(W, 7, BR, o.roof ?? 0x4a5560, hx, PL + 5 * BR + l * BR, hz, t + 0.3 + l * 0.22));
  set.put(1, 1, BR, COL.orange, hx + 2, PL + 6 * BR, hz - 1.2, t + 1.5); set.put(1, 1, BR, COL.orange, hx + 2, PL + 7 * BR, hz - 1.2, t + 1.6);
}
/** A tree: a brown trunk and three green layers. */
export function tree(set, x, z, t0) {
  for (let k = 0; k < 3; k++) set.put(1, 1, BR, COL.brown, x, PL + k * BR, z, t0 + k * 0.1);
  set.put(3, 3, BR, COL.dgreen, x, PL + 3 * BR, z, t0 + 0.3); set.put(2, 2, BR, COL.dgreen, x, PL + 4 * BR, z, t0 + 0.4); set.put(1, 1, BR, COL.lime, x, PL + 5 * BR, z, t0 + 0.5);
}
/** Single-brick flowers: [[x, z, colour], ...] */
export function flowers(set, list, t0) { list.forEach(([x, z, c], i) => set.put(1, 1, PL * 2, c, x, PL, z, t0 + i * 0.07)); }
/** A road across the front of a baseplate (no studs). */
export function road(set, width, z, t0 = 0) { set.put(width, 3, PL, COL.gray, 0, PL, z, t0, { studs: false }); }
