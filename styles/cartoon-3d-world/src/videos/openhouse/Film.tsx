// "Every like sends one real person": the example film. One OpenWorld, one timeline built to the word times of voice/words.json.
// Shots are hard cuts on words; every hold creeps; the crowd is a handful of instanced meshes whose counts ride the likes.
//
// How this file is organised (see STYLE.md, "Adapting to a new topic"):
//   REUSE AS IT IS   helpers, camAt/shotAt (key interpolation), makeBloom, the post chain inside FilmScene, Overlay's pill and flashes
//   REWRITE PER FILM CUE (word times), SHOTS (camera keys), FROZEN/animT (rewinds and freezes), mobCount/likesAt/TAGS/POPS (the counts and
//                    the counter), the outfits, build() (what is in the world) and the `if (S.name === ...)` hero blocks in FilmScene
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, noInkFallback } from "./skill/ink";
import { LensBlur } from "./skill/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./skill/grade";
import { OpenWorld, FONT, useWorldFonts } from "./scene";
import { Crowd } from "./crowd";
import { Hearts, Burst } from "./particles";
import { Pen, bodyFront, Outfit, SKINS, INK, Expr } from "./skill/toon";

export const FPS = 30;
export const FILM_SECONDS = 53.6;
export const FILM_FRAMES = Math.round(FILM_SECONDS * FPS);
type V3 = [number, number, number];

// ---------- helpers ----------
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = (x: number) => { const u = clamp(x); return u * u * u * (u * (u * 6 - 15) + 10); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const easeOut = (u: number) => 1 - (1 - clamp(u)) ** 3;
const spring = (u: number) => { const x = clamp(u); return x >= 1 ? 1 : 1 - Math.exp(-6 * x) * Math.cos(x * 9.5); };

// ---------- word cues (seconds, from voice/words.json): REWRITE PER FILM ----------
export const CUE = {
  million1: 5.78, rewind: 6.62, one: 7.8, man: 8.58, coffee: 9.42, early: 10.5,
  hundred: 11.58, party: 12.58, wedding: 13.84, gift: 15.58,
  ten: 17.06, concert: 18.24, rocks: 19.32, yard: 20.88, shirts: 22.1,
  hk: 23.74, stadium: 25.14, mailbox: 27.2, gone: 27.98, bang1: 28.94, nine: 30.0, jam: 32.34,
  luckily: 34.94, unluckily: 37.1, exactly: 37.92, one2: 38.28, buy: 39.26,
  likes: 40.38, thumb: 41.9, afternoon: 43.32, reason: 45.24,
  buyer: 47.36, first: 48.46, back: 49.5, cold: 50.7, waiting: 51.7,
};

// ---------- cameras: the types and camAt() are reusable, the SHOTS list is the film ----------
type K = { t: number; p: V3; l: V3; f: number };
type Shot = { a: number; b: number; keys: K[]; cInf: number; focus?: V3; light: "day" | "golden"; az?: number; el?: number; name: string };
const k = (t: number, p: V3, l: V3, f: number): K => ({ t, p, l, f });
const SHOTS: Shot[] = [
  { name: "hook", a: 0, b: CUE.rewind, cInf: 5, focus: [0, 5, 6], light: "day", az: 125, el: 42,
    keys: [k(0, [2.5, 8.6, 48], [0, 6.4, 6], 40), k(CUE.rewind, [1.4, 10.6, 39.5], [0, 7.4, 6], 37)] },
  { name: "rewind", a: CUE.rewind, b: 7.7, cInf: 5, focus: [0, 5, 6], light: "day", az: 125, el: 42,
    keys: [k(CUE.rewind, [1.4, 10.6, 39.5], [0, 7.4, 6], 37), k(7.7, [2.8, 15, 64], [0, 6.4, 6], 40)] },
  { name: "man", a: 7.7, b: CUE.hundred, cInf: 6, focus: [0.2, 1.5, 6.4], light: "day", az: 125, el: 44,
    keys: [k(7.7, [-1.6, 1.25, 11.6], [0.0, 1.62, 5.6], 34), k(CUE.hundred, [-0.7, 1.25, 10.0], [-0.05, 1.7, 5.8], 31)] },
  { name: "party", a: CUE.hundred, b: CUE.ten, cInf: 7, focus: [0, 1.6, 12], light: "day", az: 125, el: 44,
    keys: [k(CUE.hundred, [7, 3.2, 29], [0, 1.9, 10], 40), k(CUE.ten, [4, 8.5, 33], [0, 1.8, 9], 40)] },
  { name: "concert", a: CUE.ten, b: CUE.yard, cInf: 6, focus: [0, 3, 14], light: "day", az: 125, el: 40,
    keys: [k(CUE.ten, [-6, 10.5, 54], [0, 3.6, 8], 40), k(CUE.yard, [10, 12.5, 50], [0, 4.2, 9], 40)] },
  { name: "yard", a: CUE.yard, b: CUE.shirts, cInf: 4, focus: [-2, 4.5, 8], light: "day", az: 125, el: 40,
    keys: [k(CUE.yard, [38, 7.5, 32], [-2, 4.5, 8], 40), k(CUE.shirts, [30, 8, 30], [-2, 4.8, 8], 40)] },
  { name: "cart", a: CUE.shirts, b: CUE.hk, cInf: 6, focus: [13.2, 1.7, 33.4], light: "day", az: 125, el: 44,
    keys: [k(CUE.shirts, [21.5, 2.5, 42], [13.2, 1.9, 33.4], 34), k(CUE.hk, [19.5, 2.4, 40.5], [13.2, 1.9, 33.4], 32)] },
  { name: "aerial", a: CUE.hk, b: CUE.mailbox, cInf: 0, light: "day", az: 125, el: 42,
    keys: [k(CUE.hk, [0, 21, 70], [0, 2, 20], 42), k(CUE.mailbox, [0, 33, 86], [0, 0, 22], 42)] },
  { name: "mailbox", a: CUE.mailbox, b: CUE.bang1, cInf: 5, focus: [3.4, 1, 18.2], light: "day", az: 125, el: 42,
    keys: [k(CUE.mailbox, [6.6, 3.6, 24.4], [3.4, 0.9, 18.2], 36), k(CUE.bang1, [6.0, 3.3, 23.0], [3.4, 0.6, 18.2], 33)] },
  { name: "hold", a: CUE.bang1, b: CUE.nine, cInf: 5, focus: [0, 5, 6], light: "day", az: 125, el: 42,
    keys: [k(CUE.bang1, [2.5, 8.6, 47], [0, 6.6, 6], 40), k(CUE.nine, [2.2, 8.9, 45.5], [0, 6.8, 6], 39)] },
  { name: "pullup", a: CUE.nine, b: CUE.jam, cInf: 0, light: "day", az: 125, el: 42,
    keys: [k(CUE.nine, [2.2, 8.9, 45.5], [0, 6.8, 6], 39), k(CUE.jam, [0, 70, 112], [0, 0, 34], 44)] },
  { name: "jam", a: CUE.jam, b: CUE.luckily, cInf: 0, light: "day", az: 90, el: 34,
    keys: [k(CUE.jam, [-46, 14, 40], [70, 3.2, 20], 44), k(CUE.luckily, [-18, 11, 38], [120, 3.2, 20], 44)] },
  { name: "luckily", a: CUE.luckily, b: CUE.unluckily, cInf: 6, focus: [0, 2, 24], light: "day", az: 125, el: 44,
    keys: [k(CUE.luckily, [3, 2.6, 36], [0, 2.3, 16], 42), k(CUE.unluckily, [2, 3.0, 33], [0, 2.4, 16], 40)] },
  { name: "unluckily", a: CUE.unluckily, b: CUE.likes, cInf: 4, focus: [0.1, 1.5, 74], light: "day", az: 125, el: 44,
    keys: [k(CUE.unluckily, [0.3, 2.2, 83], [0.2, 3.0, 8], 36), k(38.18, [0.3, 2.1, 81.6], [0.2, 2.8, 8], 35),
      k(38.55, [0.45, 1.8, 78.8], [0.1, 1.85, 74], 28), k(CUE.likes, [0.5, 1.8, 78.4], [0.1, 1.9, 74], 27)] },
  { name: "lesson", a: CUE.likes, b: CUE.afternoon, cInf: 0, light: "day", az: 125, el: 42,
    keys: [k(CUE.likes, [0, 30, 100], [0, 3, 30], 42), k(CUE.afternoon, [0, 33, 103], [0, 3, 30], 42)] },
  { name: "lesson-gold", a: CUE.afternoon, b: CUE.buyer, cInf: 0, light: "golden",
    keys: [k(CUE.afternoon, [-6, 22, 104], [0, 5, 20], 42), k(CUE.buyer, [4, 26, 108], [0, 5, 20], 42)] },
  { name: "buyer", a: CUE.buyer, b: CUE.back, cInf: 4, focus: [0.1, 1.6, 74], light: "golden",
    keys: [k(CUE.buyer, [1.0, 1.7, 78.8], [0.05, 1.75, 74], 30), k(CUE.first, [0.6, 1.7, 77.8], [0.1, 1.8, 74], 26), k(CUE.back, [0.5, 1.75, 77.6], [0.1, 1.8, 74], 26)] },
  { name: "back", a: CUE.back, b: CUE.cold, cInf: 3, focus: [0.1, 1.5, 74], light: "golden",
    keys: [k(CUE.back, [0.5, 1.75, 77.6], [0.1, 1.8, 74], 26), k(CUE.cold, [0.2, 11, 100], [0, 5, 30], 38)] },
  { name: "cup", a: CUE.cold, b: CUE.waiting, cInf: 5, focus: [0.4, 1.2, 74], light: "golden",
    keys: [k(CUE.cold, [0.85, 1.5, 76.3], [0.4, 1.2, 74], 24), k(CUE.waiting, [0.75, 1.45, 76.0], [0.4, 1.2, 74], 22)] },
  { name: "end", a: CUE.waiting, b: FILM_SECONDS + 1, cInf: 4, focus: [0.1, 1.5, 74], light: "golden",
    keys: [k(CUE.waiting, [0.6, 1.9, 78], [0.1, 1.9, 74], 32), k(FILM_SECONDS, [0.7, 2.0, 80], [0.1, 2.3, 74], 36)] },
];
const shotAt = (t: number) => SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1];
const camAt = (s: Shot, t: number) => {
  const ks = s.keys; let i = 0;
  while (i < ks.length - 2 && t > ks[i + 1].t) i++;
  const a = ks[i], b = ks[Math.min(i + 1, ks.length - 1)], u = a === b ? 0 : sm((t - a.t) / (b.t - a.t));
  return { p: lerp3(a.p, b.p, u), l: lerp3(a.l, b.l, u), f: lerp(a.f, b.f, u) };
};

// ---------- time of the crowd's own animation (rewinds and freezes) ----------
const FROZEN: [number, number][] = [[28.25, 30.0], [CUE.unluckily, CUE.likes]];
const animT = (t: number) => {
  let x = t;
  if (t > CUE.rewind) x = t < 7.7 ? CUE.rewind - 5 * (t - CUE.rewind) : CUE.rewind - 5 * (7.7 - CUE.rewind) + (t - 7.7);
  let off = 0;
  for (const [a, b] of FROZEN) { if (t >= b) off += b - a; else if (t > a) off += t - a; }
  return x - off;
};

// ---------- counts that ride the likes ----------
const MOB = 40000, LAWN = 100;
const mobCount = (t: number) => {
  if (t < CUE.rewind) return 15000;
  if (t < 7.5) return 15000 * (1 - easeOut((t - CUE.rewind) / 0.88)) ** 2;
  if (t < 17.1) return 0;
  if (t < 18.9) return 10000 * sm((t - 17.1) / 1.8);
  if (t < CUE.hk + 0.12) return 10000;
  if (t < 25.1) return lerp(10000, MOB, sm((t - CUE.hk - 0.12) / 1.2));
  return MOB;
};
const likesAt = (t: number): number => {
  const roll = (a: number, b: number, from: number, to: number, x: number) => Math.exp(lerp(Math.log(from), Math.log(to), easeOut((x - a) / (b - a))));
  if (t < CUE.rewind) return 1e6;
  if (t < 7.45) return roll(CUE.rewind, 7.45, 1e6, 1, t);
  if (t < CUE.hundred) return 1;
  if (t < 12.4) return roll(CUE.hundred, 12.4, 1, 100, t);
  if (t < CUE.ten) return 100;
  if (t < 18.0) return roll(CUE.ten, 18.0, 100, 1e4, t);
  if (t < CUE.hk) return 1e4;
  if (t < 24.7) return roll(CUE.hk, 24.7, 1e4, 1e5, t);
  if (t < CUE.bang1) return 1e5;
  if (t < 29.5) return roll(CUE.bang1, 29.5, 1e5, 1e6, t);
  return 1e6;
};
const TAGS: [number, number, string][] = [
  [CUE.wedding, 16.6, "about 1 wedding: 115 guests"],
  [CUE.rocks, 21.8, "Red Rocks: 9,525 seats"],
  [CUE.stadium, 28.3, "Michigan Stadium: 107,601 seats"],
  [CUE.nine, 34.4, "9 stadiums = 968,409 seats"],
];
const POPS = [CUE.million1, CUE.one, CUE.hundred, CUE.ten, CUE.hk, CUE.bang1];

// ---------- the buyer ----------
const MAN: Outfit = { jacket: "#f5c518", pants: "#33415f", boots: INK, skin: SKINS[1], hat: "hair", hair: "#4a3020", build: "adult" };
const BRIDE: Outfit = { jacket: "#ffffff", dress: "#ffffff", pants: "#ffffff", boots: "#ffffff", skin: SKINS[0], hat: "hair", hair: "#7a4a2a", build: "adult" };
const GROOM: Outfit = { jacket: "#2a2f45", pants: "#1f2230", boots: INK, skin: SKINS[2], hat: "hair", hair: "#1b1b1f", build: "adult" };
const VENDOR: Outfit = { jacket: "#2f9aa8", pants: "#3b3f52", boots: INK, skin: SKINS[3], hat: "cap", cap: "#e2453c", build: "adult" };
const BUYER_AT: V3 = [0.1, 0, 74];
const q = (v: number, n: number) => Math.round(v * n) / n;

// ---------- the post chain ----------
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass; const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

type Rig = { world: OpenWorld; lawn: Crowd; mobC: Crowd; mobI: Crowd; jamA: Crowd; jamB: Crowd; carsA: { setCount: (c: number) => void }; carsB: { setCount: (c: number) => void };
  stage: THREE.Group; row: THREE.Group; table: THREE.Group; cart: THREE.Group; hearts: Hearts; heartOne: Hearts; bursts: { b: Burst; t: number; at: V3 }[] };

const build = (): Rig => {
  const w = new OpenWorld();
  const r = (() => { let s = 12345; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
  // the mob: 40k places, nearest to the lawn first, so the first n people fill outwards from the house
  const P: [number, number][] = [];
  for (let i = 0; i < MOB; i++) P.push([-60 + r() * 120, 5.5 + r() * 65.5]);
  P.sort((a, b) => Math.hypot(a[0], a[1] - 14) - Math.hypot(b[0], b[1] - 14));
  const mobC = w.crowdAt("cheer", 0.5, 40, P, 11, 1.2), mobI = w.crowdAt("idle", 0.5, 40, P, 11, 0.4);
  const L: [number, number][] = Array.from({ length: LAWN }, () => [-9 + r() * 18, 6.2 + r() * 10]);
  const lawn = w.crowdAt("cheer", 0.64, 24, L, 5, 1.4);
  const jP = (n: number, z0: number, z1: number): [number, number][] =>
    Array.from({ length: n }, () => [-60 + 700 * Math.pow(r(), 1.35), z0 + r() * (z1 - z0)] as [number, number]).sort((a, b) => a[0] - b[0]);
  const jamA = w.crowdAt("walk", 0.32, 56, jP(30000, 6, 19), 21), jamB = w.crowdAt("walk", 0.32, 56, jP(18000, 29.5, 48), 22);
  const row = w.row(52, Math.PI, -60, 620);
  const carsA = w.cars([21.4, 26.6], -90, 1400), carsB = w.cars([21.4, 26.6], -90, 1400, 6.4, 8);
  const stage = w.stage(0, 10);
  w.buildMailbox(3.4, 18.2);
  const table = w.buildGiftTable(-5.4, 11.0), cart = w.buildCart(13.5, 33.5);
  const hearts = new Hearts(w.root, 260, { x: [-30, 30], z: [8, 34], y: [2, 6] }, 0.62, 20, 3);
  const heartOne = new Hearts(w.root, 1, { x: [-1.3, -1.3], z: [8.4, 8.4], y: [1.0, 1.0] }, 0.5, 4.5, 9);
  const times: [number, V3][] = [[CUE.million1, [0, 12, 6]], [12.7, [0, 5, 10]], [14.7, [0.5, 3, 12.5]], [18.3, [0, 8, 10]], [35.2, [-6, 6, 22]], [35.9, [6, 6, 22]], [CUE.buy, [0.1, 2.6, 74]]];
  const bursts = times.map(([t, at], i) => ({ b: new Burst(w.root, 220, "confetti", 30 + i), t, at }));
  const dust = new Burst(w.root, 90, "dust", 77); bursts.push({ b: dust, t: CUE.gone, at: [3.4, 0.25, 18.2] });
  return { world: w, lawn, mobC, mobI, jamA, jamB, carsA, carsB, stage, row, table, cart, hearts, heartOne, bursts };
};

const heroDraw = (o: Outfit, expr: Expr, extra: object, light: number) => (p: Pen) =>
  bodyFront(p, o, { mode: "stand", expr, light, seed: 3, facing: 0, ...extra });

export const FilmScene: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const { camera, scene, gl } = useThree();
  const R = useMemo(build, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera), lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }), bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
  }), [camera, scene]);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      <primitive object={fx.ink} dispose={null} /><primitive object={fx.lens.pre} dispose={null} /><primitive object={fx.lens.main} dispose={null} />
      <primitive object={fx.bloom} dispose={null} /><primitive object={fx.tone} dispose={null} /><primitive object={fx.grade} dispose={null} />
    </EffectComposer>
  ), [fx]);
  const cam = camera as THREE.PerspectiveCamera, W = R.world;
  const S = shotAt(t), c = camAt(S, t);
  // impact kicks (fov punch, decays over ~0.25 s) on the three bangs
  const kick = [CUE.million1, CUE.bang1, CUE.one2].reduce((a, tb) => a + (t >= tb ? 2.4 * Math.exp(-(t - tb) * 14) * Math.cos((t - tb) * 38) : 0), 0);
  const fov = c.f - kick;
  cam.position.set(...c.p); cam.up.set(0, 1, 0); cam.lookAt(...c.l); cam.fov = fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  W.rig(cam, scene, new THREE.Vector3(...c.l), S.light, S.az, S.el);
  const T = animT(t), height = gl.domElement.height || 1920;
  const idleMob = t >= CUE.unluckily;
  const inJam = S.name === "jam";
  const buyerShot = t >= CUE.unluckily && t < FILM_SECONDS + 1 && (S.name === "unluckily" || S.name === "buyer" || S.name === "back" || S.name === "cup" || S.name === "end");

  // ---- crowds ----
  const mc = mobCount(t);
  const cull = 3.2;
  for (const cr of [R.mobC, R.mobI]) {
    cr.setTime(T); cr.setCull(cull);
    if (buyerShot) cr.setHole(BUYER_AT[0], BUYER_AT[2], 1.5); else if (t > CUE.shirts && t < CUE.hk) cr.setHole(13.5, 34.5, 2.6); else if (t > CUE.mailbox - 0.3 && t < CUE.bang1) cr.setHole(3.4, 18.2, t < CUE.gone ? 2.2 : 1.5); else cr.setHole(0, -100, 0);
  }
  R.mobC.setCount(idleMob || inJam ? 0 : mc); R.mobI.setCount(idleMob && !inJam ? mc : 0);
  R.mobC.setBox(0, 0, 0, 0); R.mobI.setBox(0, 0, 0, 0);
  const stageOn = t >= 17.9 && t < CUE.hk;
  if (stageOn) { R.mobC.setBox(-10.5, 10.5, 6.5, 13.6); }
  const lawnOn = t >= CUE.hundred && t < CUE.hk;
  R.lawn.setTime(T); R.lawn.setCull(cull); R.lawn.setCount(lawnOn ? LAWN * sm((t - CUE.hundred) / 0.9) : 0);
  if (stageOn) R.lawn.setBox(-10.5, 10.5, 6.5, 13.6); else R.lawn.setBox(0, 0, 0, 0);
  if (t >= 13.8 && t < CUE.ten) R.lawn.setHole(0.2, 12.8, 1.7); else R.lawn.setHole(0, -100, 0);
  const ju = clamp((t - CUE.jam) / 1.3) ** 1.2, jamOn = t >= CUE.jam && t < CUE.luckily;
  R.jamA.setTime(T); R.jamB.setTime(T); R.jamA.setCull(3); R.jamB.setCull(3);
  R.jamA.setCount(jamOn ? 30000 * ju : 0); R.jamB.setCount(jamOn ? 18000 * ju : 0);
  R.carsA.setCount(jamOn ? 515 * ju : 0); R.carsB.setCount(jamOn ? 515 * ju : 0);

  // ---- props ----
  R.row.visible = jamOn; R.stage.visible = stageOn;
  R.stage.position.y = -9 * (1 - clamp(spring((t - 18.2) / 0.9)));
  R.world.cones.forEach((cn, i) => { cn.rotation.x = 0.35 * (1 - i) + 0.22 * Math.sin(t * 2.1 + i * 2); cn.rotation.z = (i - 1) * 0.3 + 0.25 * Math.cos(t * 1.7 + i); });
  const tab = clamp(spring((t - CUE.gift) / 0.5));
  R.table.visible = t >= CUE.gift && t < CUE.ten; R.table.scale.setScalar(Math.max(0.001, tab));
  R.cart.visible = t >= 21.9 && t < CUE.hk;
  W.squashMailbox(t >= CUE.gone ? easeOut((t - CUE.gone) / 0.12) : 0);

  // ---- hearts + bursts ----
  const heartAmt = t < CUE.rewind ? 1 : t < 7.7 ? 1 : t < CUE.ten ? 0.15 : t < 28.25 ? 0.4 : t < CUE.unluckily ? 1 : t < CUE.likes ? 0 : 0;
  R.hearts.update(T, t >= 7.7 && t < 11.4 ? 0 : heartAmt, fov, height);
  R.heartOne.update(t - CUE.one, t >= CUE.one && t < 11.3 ? 1 : 0, fov, height);
  for (const b of R.bursts) { b.b.fire(b.at[0], b.at[1], b.at[2], b.t); b.b.update(t, fov, height); }

  // ---- hero cards ----
  let nh = 0;
  const goldenLight = S.light === "golden" ? -1.25 : -Math.PI / 4;
  const hero = (key: string, o: Outfit, expr: Expr, extra: object, x: number, y: number, z: number, sc: number, kRes = 1.8) => {
    W.hero(nh++, `${key}|${expr}|${JSON.stringify(extra)}|${goldenLight}`, heroDraw(o, expr, extra, goldenLight), x, y, z, sc, cam, kRes);
  };
  if (S.name === "man") {
    const mv = clamp((t - 8.3) / 0.8), x = lerp(-3.0, -0.05, sm(mv)), moving = mv > 0 && mv < 1;
    const sip = Math.exp(-(((t - 9.95) / 0.22) ** 2));
    const exp: Expr = t < CUE.early ? "smile_closed" : "neutral";
    const look = t >= CUE.early && t < 11.3 ? Math.round(Math.sin((t - CUE.early) * 7)) : 0;
    hero("man", MAN, exp, { mode: moving ? "stroll" : "stand", prop: "coffee", phase: moving ? q((t * 1.8) % 1, 12) : 0, headTilt: q(-11 * sip, 2), look, blink: q(((t % 2.4) < 0.13 ? 1 : 0), 1) }, x, 0, 6.4, 1.0);
  }
  if (S.name === "party" && t >= CUE.wedding) {
    const pop = clamp(spring((t - CUE.wedding) / 0.5)), sad = t >= CUE.gift;
    hero("bride", BRIDE, sad ? "nervous" : "grin", { wave: sad ? undefined : 1 }, -0.5, 0, 12.8, 1.0 * pop + 0.001, 1.0);
    hero("groom", GROOM, sad ? "stern" : "smile", {}, 0.9, 0, 12.8, 1.0 * pop + 0.001, 1.0);
  }
  if (S.name === "cart" || S.name === "yard") hero("vendor", VENDOR, "grin", { wave: 1 }, 14.9, 0, 34.9, 1.0, 1.0);
  if (buyerShot) {
    const key = t >= 38.5 && t < CUE.likes;
    const cold = t >= CUE.cold - 0.02;
    const sad = t >= CUE.waiting && t < 52.4;
    const gold = S.light === "golden";
    const exp: Expr = key ? (t < 39.8 ? "grin" : "smile_closed") : sad ? "pained" : "neutral";
    const blink = (t % 2.3) < 0.13 ? 1 : 0;
    if (key) hero("buyer", MAN, exp, { mode: "stand", wave: 1, prop: "key", blink }, BUYER_AT[0], 0, BUYER_AT[2], 1.0);
    else hero("buyer", MAN, exp, { mode: "stand", prop: "coffee", headTilt: q(gold ? 3 * Math.sin(t * 1.3) : 0, 1), blink, look: q(sad ? 1 : 0, 1) }, BUYER_AT[0], 0, BUYER_AT[2], 1.0);
    void cold;
  }
  W.flushHeroes(nh);

  noInkFallback(W.root);
  cam.getWorldDirection(fwd); fpt.set(...(S.focus ?? c.l));
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd)); fx.lens.cInf = S.cInf;
  gradeFor(fx.grade, S.light);
  return (<><primitive object={W.root} dispose={null} />{post}</>);
};

// ---------- on-screen UI (the like counter, the buyer chip, the three lesson icons) ----------
const fmt = (n: number) => Math.max(1, Math.round(n)).toLocaleString("en-US");
const Heart: React.FC<{ s: number }> = ({ s }) => (
  <svg width={s} height={s} viewBox="-70 -70 140 140"><path d="M0 52 C-100 -16 -60 -84 0 -38 C60 -84 100 -16 0 52Z" fill="#e8344a" stroke="#241726" strokeWidth="11" strokeLinejoin="round" /></svg>
);
const KeyIcon: React.FC<{ s: number }> = ({ s }) => (
  <svg width={s} height={s} viewBox="-70 -70 140 140"><g fill="#f2c230" stroke="#241726" strokeWidth="10" strokeLinejoin="round"><circle cx="-26" cy="-26" r="30" /><path d="M-6 -6 L48 48 L62 34 L50 22 L58 14 L46 2 L30 18 L10 -2Z" /></g><circle cx="-26" cy="-26" r="11" fill="#fff" stroke="#241726" strokeWidth="8" /></svg>
);
const Thumb: React.FC = () => (
  <svg width="230" height="230" viewBox="-100 -100 200 200"><g fill="#ffe2c2" stroke="#241726" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round">
    <path d="M-70 -8 H-36 V70 H-70Z" fill="#3f6fb5" /><path d="M-30 -6 L-6 -62 C6 -80 30 -66 22 -42 L16 -22 H62 C84 -22 86 4 74 12 C84 22 82 40 70 46 C78 58 70 72 56 74 H-30Z" /></g></svg>
);
const Sun: React.FC = () => (
  <svg width="230" height="230" viewBox="-100 -100 200 200"><g stroke="#241726" strokeWidth="9" strokeLinecap="round">
    {Array.from({ length: 10 }, (_, i) => <line key={i} x1="0" y1="-62" x2="0" y2="-88" transform={`rotate(${i * 36})`} stroke="#f08a2c" />)}
    <circle r="48" fill="#f2c230" /></g></svg>
);
const Bulb: React.FC = () => (
  <svg width="230" height="230" viewBox="-100 -100 200 200"><g stroke="#241726" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round">
    <path d="M0 -76 C-46 -76 -62 -30 -38 2 C-28 16 -26 24 -26 36 H26 C26 24 28 16 38 2 C62 -30 46 -76 0 -76Z" fill="#fff3a8" />
    <rect x="-24" y="38" width="48" height="14" rx="5" fill="#9aa1b3" /><rect x="-16" y="56" width="32" height="12" rx="5" fill="#9aa1b3" /></g></svg>
);

export const Overlay: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const likes = likesAt(t);
  const pop = POPS.reduce((a, tp) => a + (t >= tp && t < tp + 0.5 ? 0.14 * Math.sin(((t - tp) / 0.5) * Math.PI) : 0), 0);
  const tag = TAGS.find(([a, b]) => t >= a && t < b);
  const tagIn = tag ? sm((t - tag[0]) / 0.25) * (1 - sm((t - (tag[1] - 0.3)) / 0.3)) : 0;
  const showCounter = t < FILM_SECONDS + 1;
  const buyerIn = t >= CUE.one2 ? spring((t - CUE.one2) / 0.5) : 0;
  const icon = t >= CUE.thumb && t < 46.95 ? (t < CUE.afternoon ? "thumb" : t < CUE.reason ? "sun" : "bulb") : null;
  const iconStart = icon === "thumb" ? CUE.thumb : icon === "sun" ? CUE.afternoon : CUE.reason;
  const iconEnd = icon === "thumb" ? 43.1 : icon === "sun" ? 45.0 : 46.95;
  const iu = icon ? spring((t - iconStart) / 0.4) * (1 - sm((t - (iconEnd - 0.25)) / 0.25)) : 0;
  const flashW = t >= CUE.bang1 && t < CUE.bang1 + 0.13 ? 1 - (t - CUE.bang1) / 0.13 : 0;
  const flashG = t >= CUE.afternoon && t < CUE.afternoon + 0.2 ? 1 - (t - CUE.afternoon) / 0.2 : 0;
  const flashB = t >= CUE.one2 && t < CUE.one2 + 0.1 ? 1 - (t - CUE.one2) / 0.1 : 0;
  const pill: React.CSSProperties = { background: "#fff", border: "8px solid #241726", borderRadius: 54, boxShadow: "0 10px 0 rgba(36,23,38,.28)", fontFamily: FONT, color: "#241726", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {showCounter && (
        <div style={{ position: "absolute", left: 0, right: 0, top: t >= 7.7 && t < CUE.hundred ? 300 : 320, display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <div style={{ ...pill, width: 840, padding: "14px 0", transform: `scale(${1 + pop})` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 26 }}><Heart s={104} /><span style={{ fontSize: 108, letterSpacing: -2, fontVariantNumeric: "tabular-nums" }}>{fmt(likes)}</span></div>
            {tag && <div style={{ fontSize: 40, opacity: tagIn, height: 50 * tagIn, lineHeight: "50px", overflow: "hidden", marginTop: 2 * tagIn, color: "#5a3b4a" }}>{tag[2]}</div>}
          </div>
          {buyerIn > 0 && (
            <div style={{ ...pill, width: 420, padding: "10px 0", transform: `scale(${Math.max(0.01, buyerIn)})`, flexDirection: "row", gap: 22, borderColor: "#241726", background: "#fff6c9" }}>
              <KeyIcon s={90} /><span style={{ fontSize: 66 }}>1 buyer</span>
            </div>
          )}
        </div>
      )}
      {icon && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", transform: `scale(${Math.max(0.01, iu)})` }}>
          <div style={{ width: 340, height: 340, borderRadius: 170, background: "#fff", border: "10px solid #241726", boxShadow: "0 12px 0 rgba(36,23,38,.28)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {icon === "thumb" ? <Thumb /> : icon === "sun" ? <Sun /> : <Bulb />}
          </div>
        </div>
      )}
      {flashW > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flashW * 0.9 }} />}
      {flashB > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flashB * 0.8 }} />}
      {flashG > 0 && <AbsoluteFill style={{ background: "#ffe3b0", opacity: flashG * 0.9 }} />}
    </AbsoluteFill>
  );
};

export const OpenHouseShort: React.FC = () => {
  const fontsReady = useWorldFonts(); // canvas textures (sign, gift table) are drawn once, so the font must exist first
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      {fontsReady && (
        <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.2, far: 1500 }}>
          <FilmScene />
        </ThreeCanvas>
      )}
      <Overlay />
    </AbsoluteFill>
  );
};
