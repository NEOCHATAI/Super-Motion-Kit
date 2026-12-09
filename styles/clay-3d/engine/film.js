// The cut: shots, title cues (pinned to the narration's word times) and draw(t).
import * as THREE from "three";
import { boil, rng } from "./clay.js";
import { createStudio, uiWorld } from "./studio.js";
import * as S from "./sets.js";
import { headline, tag, measure } from "./titles.js";
import { onTwos, aim, seq, POSE } from "./anim.js";

export const DUR = 54.6;
// every cut sits on the pose grid, just before the first word of its line
const f = (k) => k / 12;
export const SHOTS = [
  { id: "hook", set: "yard", a: 0 }, { id: "flash", set: "delaware", a: f(36) }, { id: "day1", set: "yard", a: f(70) },
  { id: "day70", set: "yard", a: f(133) }, { id: "field", set: "field", a: f(175) }, { id: "pentagon", set: "pentagon", a: f(206) },
  { id: "park", set: "park", a: f(240) }, { id: "delaware", set: "delaware", a: f(272) }, { id: "usa", set: "usa", a: f(300) },
  { id: "closet", set: "closet", a: f(347) }, { id: "hall", set: "hall", a: f(379) }, { id: "planet", set: "planet", a: f(424) },
  { id: "turn", set: "yard", a: f(500) }, { id: "tower", set: "tower", a: f(569) }, { id: "callback", set: "yard", a: f(607) },
];
SHOTS.forEach((s, i) => (s.b = i + 1 < SHOTS.length ? SHOTS[i + 1].a : DUR));
// match-cut continuity: the ladder shots arrive already pulling back and leave accelerating away
const LADDER = new Set(["day70", "field", "pentagon", "park", "delaware", "usa"]);
const PUSH_OUT = new Set(["hook", "day70", "field", "pentagon", "park", "delaware"]);

const BUILD = { yard: S.yardSet, field: S.fieldSet, pentagon: S.pentagonSet, park: S.parkSet, delaware: S.delawareSet, usa: S.usaSet, closet: S.closetSet, hall: S.hallSet, planet: S.planetSet, tower: S.towerSet };

const X = 520, CORAL = 0xff5338, CREAM = 0xfff4e0, BUTTER = 0xf6c65b, INK = 0x2b2440;
const H = (id, a, b, text, y, size, o = {}) => ({ id, a, b, kind: "h", make: () => headline(text, { id, y, size, x: X, ...o }) });
const T = (id, a, b, text, y, size, o = {}) => ({ id, a, b, kind: "t", make: () => tag(text, { id, y, size, x: X, ...o }) });
const red = { bg: CORAL, color: CREAM };
// the two name cards of a comparison: what it is compared with (left) and the house (right)
const versus = (id, a1, a2, b, name, figure, house) => [
  T(`${id}-n`, a1, b, name, 668, 32, { x: 322, maxW: 372 }), T(`${id}-v`, a1, b, figure, 736, 32, { x: 322, maxW: 372, ...red }),
  T(`${id}-hn`, a2, b, "YOUR HOUSE", 668, 32, { x: 718, maxW: 372 }), T(`${id}-hv`, a2, b, house, 736, 32, { x: 718, maxW: 372, bg: BUTTER, color: INK }),
];
export const CUES = [
  H("h1", -1, f(36), "YOUR HOUSE", 392, 116, { maxW: 780 }), H("h2", -1, f(36), "GROWS", 516, 116, { roll: -0.012 }), H("h3", -1, f(36), "1% A DAY", 686, 176, { color: CORAL, roll: 0.018, maxW: 780 }),
  T("h4", -1, f(36), "FLOOR SPACE, FROM 1,000 SQ FT", 822, 34),

  H("f1", 3.08, 4.83, "IN 5 YEARS?", 430, 150), H("f2", 4.9, f(70), "BIGGER THAN", 400, 118), H("f3", 4.9, f(70), "DELAWARE", 548, 160, { color: CORAL }),

  H("s1", 5.92, 6.9, "START SMALL", 430, 124),
  H("s2", 6.98, 8.17, "1,000 SQ FT", 420, 148), T("s3", 7.26, 8.17, "OF FLOOR SPACE", 560, 44), T("s4", 7.54, 8.17, "+1% EVERY DAY", 650, 40, red),
  H("d1", 8.25, f(133), "DAY 1", 420, 172), T("d2", 9.08, f(133), "+10 SQ FT OF FLOOR", 560, 42, red), T("d3", 10.33, f(133), "BATHTUB: ABOUT 13 SQ FT", 650, 38),

  H("c1", f(133), f(135), "DAY 2", 420, 172), H("c2", f(135), f(136), "DAY 9", 420, 172), H("c3", f(136), f(137), "DAY 23", 420, 172), H("c4", f(137), f(138), "DAY 44", 420, 172),
  H("c5", f(138), f(150), "DAY 70", 420, 172), H("c6", f(150), f(175), "DOUBLED!", 420, 162, { color: CORAL }), T("c7", 12.75, f(175), "FLOOR SPACE: 2,000 SQ FT", 562, 38),

  H("y1", 14.67, f(206), "YEAR 1", 420, 176), T("y1a", 15.58, f(206), "MOST OF A FOOTBALL FIELD", 560, 40), T("y1b", 16.14, f(206), "FLOOR SPACE: 37,800 SQ FT", 648, 34, red),

  H("y2", 17.25, f(240), "YEAR 2", 420, 176), T("y2a", 19.04, f(240), "THE SIZE OF THE PENTAGON", 560, 40), ...versus("y2", 17.83, 19.04, f(240), "PENTAGON", "34 ACRES", "33 ACRES"),

  H("y3", 20.08, f(272), "YEAR 3", 420, 176), T("y3a", 21.46, f(272), "BIGGER THAN CENTRAL PARK", 560, 40), ...versus("y3", 20.5, 21.75, f(272), "CENTRAL PARK", "843 ACRES", "1,238 ACRES"),

  H("y5", 22.75, f(300), "YEAR 5", 420, 176), T("y5a", 24.16, f(300), "BIGGER THAN DELAWARE", 560, 42), ...versus("y5", 23.0, 24.25, f(300), "DELAWARE", "2,489 SQ MI", "2,790 SQ MI"),

  H("y7", 25.08, f(347), "YEAR 7", 420, 176), T("y7a", 26.7, f(347), "BIGGER THAN THE ENTIRE U.S.", 560, 40), ...versus("y7", 25.33, 27.25, f(347), "ALL 50 STATES", "3.8M SQ MI", "4.0M SQ MI"),

  H("l1", 29.14, f(379), "LUCKILY...", 430, 150), T("l2", 30.48, f(379), "ENOUGH CLOSET SPACE", 570, 44),

  H("u1", 31.64, f(424), "UNLUCKILY...", 430, 140), T("u2", 33.14, f(424), "FRIDGE TO COUCH: 2,000 MILES", 570, 40),

  H("p1", 35.42, 38.6, "YEAR 8", 420, 176), T("p2", 37.2, 38.6, "THE ENTIRE PLANET", 560, 44),
  H("p3", 38.68, f(500), "8 BILLION", 405, 158, { color: BUTTER }), H("p4", 39.2, f(500), "ROOMMATES", 565, 134), T("p5", 40.46, f(500), "NOBODY DOES DISHES", 690, 40, red),

  H("w1", 41.83, 43.9, "THE WEIRD", 400, 128), H("w2", 42.08, 43.9, "PART?", 545, 150, { color: BUTTER }),
  H("w3", 44.0, 45.7, "+1%", 430, 200, { color: CORAL }), T("w4", 44.5, 45.7, "YOU'D NEVER SEE IT", 580, 44),
  H("w5", 45.76, f(569), "1% LOOKS LIKE", 405, 108), H("w6", 46.58, f(569), "NOTHING", 545, 162, { color: CORAL }),

  H("k1", 47.5, 48.67, "STACK IT", 405, 150), H("k2", 47.92, 48.67, "DAILY", 560, 160, { color: CORAL }),
  H("k3", 48.75, f(607), "SMALL STOPS", 405, 122), H("k4", 49.08, f(607), "BEING SMALL", 545, 122, { color: BUTTER }),

  T("e1", 50.67, DUR + 1, "ALL OF THAT STARTED WITH", 390, 40), H("e2", 52.33, DUR + 1, "LESS THAN A", 510, 118), H("e3", 52.83, DUR + 1, "BATHTUB", 665, 168, { color: CORAL }),
];

function buildUI() {
  const ui = uiWorld();
  const items = CUES.map((c) => {
    const g = c.make();
    g.userData.base = g.scale.x;
    g.visible = false;
    ui.scene.add(g);
    return { ...c, g };
  });
  return { ui, items };
}
// stop-motion pop for titles: letters one after another, cards as a whole
function poseTitles(items, tq) {
  for (const it of items) {
    const a = it.a < 0 ? -9 : Math.floor(it.a * POSE + 1e-4) / POSE, b = Math.floor(it.b * POSE + 1e-4) / POSE;
    const on = tq >= a - 1e-4 && tq < b - 1e-4;
    it.g.visible = on;
    if (!on) continue;
    const leaving = b < DUR && tq >= b - 1 / POSE - 1e-4 ? 0.86 : 1;
    if (it.kind === "t") it.g.scale.setScalar(it.g.userData.base * seq(tq, a, [0.7, 1.1, 0.97, 1]) * leaving);
    else {
      it.g.scale.setScalar(it.g.userData.base * leaving);
      it.g.userData.letters.forEach((m, i) => {
        const k = Math.floor((tq - a) * POSE + 1e-4) - Math.floor(i * 0.34);
        const sc = [0.001, 0.62, 1.18, 0.94, 1][Math.max(0, Math.min(4, k + 1))];
        m.scale.setScalar(sc);
        m.position.y = m.userData.home.y + (k === 1 ? it.g.userData.letters[0].geometry.boundingBox.max.y * 0.07 : 0);
      });
    }
  }
}

export async function createFilm(canvas) {
  for (const [name, file] of [["Archivo Black", "ArchivoBlack-Regular.ttf"], ["Space Mono", "SpaceMono-Bold.ttf"]]) {
    const face = new FontFace(name, `url(../assets/fonts/${file})`); await face.load(); document.fonts.add(face);
  }
  const geo = await (await fetch("../assets/geo/geo.json")).json();
  const studio = createStudio(canvas);
  const sets = {};
  const get = (name) => (sets[name] ||= BUILD[name](geo));
  const { ui, items } = buildUI();
  let last = null;
  const shotAt = (t) => SHOTS.find((s) => t >= s.a - 1e-4 && t < s.b - 1e-4) ?? SHOTS[SHOTS.length - 1];
  function pose(t) {
    const shot = shotAt(t), set = get(shot.set), tq = Math.max(shot.a, onTwos(t));
    const k = Math.floor(tq * POSE + 1e-4), r = rng(1000 + (k % 3));
    boil.value.set((r() - 0.5) * 0.008, (r() - 0.5) * 0.008, (r() - 0.5) * 0.008);
    set.update(shot.id, tq);
    poseTitles(items, onTwos(t));
    const c = set.cam(shot.id, t);
    if (LADDER.has(shot.id)) c.dist *= 0.85 + 0.15 * (1 - (1 - Math.min(1, (t - shot.a) / 0.55)) ** 3);
    if (PUSH_OUT.has(shot.id)) c.dist *= 1 + 0.17 * Math.max(0, (t - (shot.b - 0.24)) / 0.24) ** 3;
    aim(set.world, c);
    set.world.focus.copy(c.focus);
    set.world.aperture = c.aperture;
    return { shot, set };
  }
  return {
    studio, items, ui, sets, shotAt,
    pose,
    draw(t, o = {}) {
      const { shot, set } = pose(t);
      if (last && last !== set) for (const l of [last.world.key, last.world.sky]) l.shadow.dispose();
      last = set;
      studio.render(set.world, ui, { samples: o.samples ?? 36, uiSamples: o.uiSamples ?? 12, grainSeed: Math.round(t * 60) });
      return shot.id;
    },
    layout(t) { pose(t); return measure(ui.scene); },
  };
}
