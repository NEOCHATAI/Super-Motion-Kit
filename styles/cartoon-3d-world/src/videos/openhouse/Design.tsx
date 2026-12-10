// Phase 1 style frames + crowd benchmark for "Every like sends one real person": one composition, `view` in inputProps.
// Same post chain as the bridge short: ink -> lens blur (pre + main) -> bloom -> NEUTRAL tone map -> grade, MSAA 4.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, noInkFallback } from "./skill/ink";
import { LensBlur } from "./skill/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./skill/grade";
import { OpenWorld, useWorldFonts } from "./scene";
import { Pen, bodyFront, Outfit, SKINS, INK, Expr } from "./skill/toon";

type V3 = [number, number, number];
type Props = { view?: string; n?: number; post?: { dpr?: number } };
const props = () => getInputProps() as Props;

// ---- the buyer: yellow jacket, one coffee. He is the only yellow in the film. ----
const MAN: Outfit = { jacket: "#f5c518", pants: "#33415f", boots: INK, skin: SKINS[1], hat: "hair", hair: "#4a3020", build: "adult" };
const manDraw = (expr: Expr, extra = {}) => (p: Pen) => bodyFront(p, MAN, { mode: "stand", prop: "coffee", expr, light: -Math.PI / 4, seed: 3, facing: 0, ...extra });

type View = {
  light: "day" | "golden"; az?: number; el?: number; pos: V3; look: V3; fov: number; cInf: number; focus?: V3;
  build: (w: OpenWorld, n: number) => void; heroes?: (w: OpenWorld, cam: THREE.Camera) => number;
  counter?: { pos: V3; w: number };
};
const rect = (x0: number, x1: number, z0: number, z1: number) => (r: () => number): [number, number] => [x0 + r() * (x1 - x0), z0 + r() * (z1 - z0)];

const VIEWS: Record<string, View> = {
  // 1 hook, frame 0: the house at the end of a street packed with people, the counter over the roof
  hook: {
    light: "day", az: 125, el: 42, pos: [2.5, 8.6, 46], look: [0, 6.4, 6], fov: 40, cInf: 5, focus: [0, 5, 6],
    counter: { pos: [0, 14.2, 8], w: 11 },
    build: (w, n) => { w.crowd({ kind: "cheer", n: n || 14000, area: rect(-40, 40, 6, 45), seed: 11 }); },
  },
  // 2 one like = one man with a coffee, at the door, early
  one: {
    light: "day", az: 125, el: 44, pos: [-1.7, 1.5, 11.4], look: [0.3, 1.55, 5.4], fov: 32, cInf: 6, focus: [0.2, 1.5, 6.4],
    build: () => {}, heroes: (w, cam) => { w.hero(0, "man|smile", manDraw("smile_closed"), 0.2, 0, 6.4, 1.0, cam); return 1; },
  },
  // 3 a hundred likes = a party on the lawn
  party: {
    light: "day", az: 125, el: 44, pos: [7, 4.6, 32], look: [0, 1.7, 9], fov: 40, cInf: 7, focus: [0, 1.6, 12],
    build: (w, n) => { w.crowd({ kind: "cheer", n: n || 100, area: rect(-9, 9, 6, 16), seed: 5, near: true, hop: 1.4 }); },
  },
  // 4 ten thousand = a concert
  concert: {
    light: "day", az: 125, el: 40, pos: [-6, 10.5, 54], look: [0, 3.6, 8], fov: 40, cInf: 6, focus: [0, 3, 14],
    build: (w, n) => { w.stage(0, 10); w.crowd({ kind: "cheer", n: n || 10000, area: rect(-30, 30, 14.5, 48), seed: 9, hop: 1.5 }); },
  },
  // 5 a million = a traffic jam to the horizon
  jam: {
    light: "day", az: 90, el: 34, pos: [-46, 14, 40], look: [70, 3.2, 20], fov: 44, cInf: 0,
    build: (w, n) => {
      w.row(52, Math.PI, -60, 620); w.cars([21.4, 26.6], -90, 1400); w.cars([21.4, 26.6], -90, 1400, 6.4, 8);
      w.crowd({ kind: "walk", n: n || 30000, area: (r) => [-60 + 700 * Math.pow(r(), 1.7), 6 + r() * 13], seed: 21 });
      w.crowd({ kind: "walk", n: Math.round((n || 30000) / 1.6), area: (r) => [-60 + 700 * Math.pow(r(), 1.7), 29.5 + r() * 19], seed: 22 });
    },
  },
  // 6 the twist: the first man, way back there, coffee gone cold; the house is a tiny shape at the end of the sea
  back: {
    light: "day", az: 125, el: 44, pos: [0.3, 2.0, 81], look: [0.2, 2.6, 8], fov: 34, cInf: 4, focus: [0.1, 1.4, 74],
    counter: { pos: [0, 16.3, 8], w: 13 },
    build: (w, n) => { w.crowd({ kind: "idle", n: n || 12000, area: rect(-26, 26, 14.5, 71), seed: 13, hop: 0.35 }); },
    heroes: (w, cam) => { w.hero(0, "man|neutral", manDraw("neutral", { blink: 0 }), 0.1, 0, 74, 1.0, cam); return 1; },
  },
};

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass; const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const pr = props(), V = VIEWS[pr.view ?? "hook"];
  const world = useMemo(() => { const w = new OpenWorld(); V.build(w, pr.n ?? 0); return w; }, []);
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
  const cam = camera as THREE.PerspectiveCamera;
  const t = f / 30;
  cam.position.set(...V.pos); cam.up.set(0, 1, 0); cam.lookAt(...V.look); cam.fov = V.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const focus = new THREE.Vector3(...(V.focus ?? V.look));
  world.rig(cam, scene, new THREE.Vector3(...V.look), V.light, V.az, V.el);
  for (const c of world.crowds) c.setTime(t);
  if (V.counter) {
    world.counter.visible = true; world.counter.position.set(...V.counter.pos);
    world.counter.scale.set(V.counter.w, (V.counter.w * 440) / 1500, 1); world.counter.rotation.set(0, 0, 0);
  }
  const nh = V.heroes ? V.heroes(world, cam) : 0;
  world.flushHeroes(nh);
  noInkFallback(world.root);
  cam.getWorldDirection(fwd); fpt.copy(focus);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd)); fx.lens.cInf = V.cInf;
  gradeFor(fx.grade, V.light);
  // benchmark (read by scripts/design-stills.mjs): scene-only pass into an off-screen target, so the captured canvas is untouched
  React.useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => {
      const rt = new THREE.WebGLRenderTarget(1080, 1920, { samples: 0 });
      const prev = gl.getRenderTarget(), ctx = gl.getContext();
      gl.setRenderTarget(rt); gl.render(scene, camera); ctx.finish();
      gl.info.reset(); const t0 = performance.now();
      for (let k = 0; k < 6; k++) gl.render(scene, camera);
      ctx.finish(); const ms = (performance.now() - t0) / 6;
      const i = gl.info; // after the 6th render: the counters of the last one (autoReset)
      gl.setRenderTarget(prev); rt.dispose();
      console.log("STATS " + JSON.stringify({ view: pr.view, instances: world.crowds.reduce((a, c) => a + c.count, 0), calls: i.render.calls, tris: i.render.triangles, sceneMs: +ms.toFixed(2) }));
    }));
    return () => cancelAnimationFrame(id);
  });
  return (<><primitive object={world.root} dispose={null} />{post}</>);
};

export const DESIGN_FRAMES = 60;
export const Design: React.FC = () => {
  const fontsReady = useWorldFonts();
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      {fontsReady && (
        <ThreeCanvas width={1080} height={1920} {...(props().post?.dpr ? { dpr: props().post!.dpr } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.2, far: 1500 }}>
          <Inner />
        </ThreeCanvas>
      )}
    </AbsoluteFill>
  );
};
