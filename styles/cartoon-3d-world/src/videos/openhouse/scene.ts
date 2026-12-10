// The open-house world: a painted suburban street with one hero house, sky, hills, balloons, a sign, a like counter,
// and crowds (crowd.ts) of any size. Lighting, sky, fog and card tint use the same machinery as the bridge world
// (lights.ts presets, shade.ts two-tone, tone-map-inverted sky colours), so it reads as the same cartoon style.
import * as THREE from "three";
import React from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import { Batch, boxGeo, V, lam, quad, house } from "./skill/build";
import { ctex, rep, grassHD, cobbleHD, stoneHD, cloudHD, rng } from "./skill/paint";
import { LIGHTS, LOOK, LightPreset } from "./skill/lights";
import { TONE, CHAR, untone, twoTone } from "./skill/shade";
import { NOINK } from "./skill/ink";
import { Pen, INK } from "./skill/toon";
import { Atlas, Crowd, Kind, BUST_GEO } from "./crowd";
import { Pool, Actor } from "./skill/cast";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const mergeGeoms = (g: THREE.BufferGeometry[]) => mergeGeometries(g.map((x) => (x.index ? x.toNonIndexed() : x)), false)!;

// ---------- small helpers ----------
const up = (x0: number, x1: number, z0: number, z1: number, y: number, u = 1, v = 1) =>
  quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), u, v);
const ball = (r: number, y: number) => new THREE.SphereGeometry(r, 14, 10).translate(0, y, 0);

const asphalt = () => ctex("asphalt", 512, 512, (g, r) => {
  g.fillStyle = "#6c7080"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,.06)" : "rgba(20,20,40,.08)"; g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3); }
  g.strokeStyle = "rgba(30,30,50,.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(60, 120); g.bezierCurveTo(140, 150, 200, 100, 330, 170); g.stroke();
});
const walk = () => ctex("walk", 512, 512, (g, r) => {
  g.fillStyle = "#d9d3c7"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(120,110,100,.55)"; g.lineWidth = 3;
  for (let i = 0; i <= 512; i += 128) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
  for (let i = 0; i < 400; i++) { g.fillStyle = "rgba(0,0,0,.04)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
});

const discTex = () => ctex("disc", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "#fff"); gr.addColorStop(0.5, "#fff"); gr.addColorStop(0.52, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });

// ---------- cards: sign, like counter ----------
export const FONT = `"Archivo Black", "Arial Black", Arial, sans-serif`;
/** Loads Archivo Black (SIL OFL, public/fonts/) before anything draws text on a canvas. Render children only when it returns true. */
export const useWorldFonts = () => {
  const [handle] = React.useState(() => delayRender("Archivo Black"));
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    const face = new FontFace("Archivo Black", `url(${staticFile("fonts/ArchivoBlack-Regular.ttf")})`, { weight: "400 900" });
    face.load().then((f) => { (document.fonts as unknown as { add(face: FontFace): void }).add(f); setReady(true); continueRender(handle); }).catch((e) => cancelRender(e));
  }, [handle]);
  return ready;
};
export const likeCard = (label: string) => {
  const cv = document.createElement("canvas"); cv.width = 1500; cv.height = 440;
  const g = cv.getContext("2d")!, p = new Pen(g);
  p.poly(rr(26, 26, 1474, 414, 70), "#ffffff", 14);
  // heart
  g.save(); g.translate(250, 225); g.scale(1.5, 1.5);
  g.beginPath(); g.moveTo(0, 60); g.bezierCurveTo(-120, -20, -70, -100, 0, -45); g.bezierCurveTo(70, -100, 120, -20, 0, 60); g.closePath();
  g.fillStyle = "#e8344a"; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.restore();
  g.fillStyle = "#241726"; g.font = `900 176px ${FONT}`; g.textAlign = "left"; g.textBaseline = "middle";
  g.fillText(label, 405, 232);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
const rr = (x0: number, y0: number, x1: number, y1: number, r: number): [number, number][] => {
  const pts: [number, number][] = [];
  for (const [cx, cy, a0] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]] as const)
    for (let i = 0; i <= 8; i++) { const a = ((a0 + (i / 8) * 90) * Math.PI) / 180; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return pts;
};
const signTex = (l1: string, l2: string) => {
  const cv = document.createElement("canvas"); cv.width = 800; cv.height = 560;
  const g = cv.getContext("2d")!, p = new Pen(g);
  p.poly(rr(20, 20, 780, 540, 50), "#e2453c", 16);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `900 150px ${FONT}`; g.fillText(l1, 400, 190);
  g.font = `900 120px ${FONT}`; g.fillText(l2, 400, 360);
  // little house glyph
  g.fillStyle = "#fff"; g.beginPath(); g.moveTo(400, 410); g.lineTo(470, 460); g.lineTo(330, 460); g.closePath(); g.fill();
  g.fillRect(345, 458, 110, 50);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};

export type CrowdSpec = { kind: Kind; n: number; area: (r: () => number) => [number, number, number?]; seed?: number; hop?: number; scale?: [number, number]; near?: boolean };

export class OpenWorld {
  root = new THREE.Group();
  hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight;
  sky: THREE.Mesh; skyMat: THREE.ShaderMaterial; fog = new THREE.Fog("#bccbec", 25, 420);
  clouds: THREE.Mesh[] = [];
  crowds: Crowd[] = [];
  counter: THREE.Mesh; counterMat: THREE.MeshBasicMaterial;
  pool = new Pool(); actors: Actor[] = [];
  atlases = new Map<string, Atlas>();

  constructor() {
    const R = this.root;
    // ---- sky ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    const cm = [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3 + 2.2, d = 700 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cm[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 150 + (i % 4) * 34;
      m.position.set(Math.cos(a) * d, 130 + (i % 4) * 40, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground, street, sidewalks (z grows toward the camera side; the hero house faces +z at the origin) ----
    const b = new Batch(), r = rng(7);
    const grassM = lam("grassHD", () => ({ map: grassHD() })), roadM = lam("asphalt", () => ({ map: asphalt() })), walkM = lam("walk", () => ({ map: walk() }));
    const lineM = lam("yellow", () => ({ color: "#f2c230" })), curbM = lam("curb", () => ({ color: "#cfc7b8" }));
    b.add(up(-1500, 1500, -1500, 1500, 0, 250, 250), grassM);
    b.add(up(-1500, 1500, 20, 28, 0.015, 600, 3), roadM);                       // street, z 20..28
    for (let x = -1500; x < 1500; x += 6) b.add(up(x, x + 3, 23.85, 24.15, 0.03), lineM);
    b.add(up(-1500, 1500, 17, 20, 0.02, 600, 1.3), walkM);                      // near sidewalk
    b.add(up(-1500, 1500, 28, 31, 0.02, 600, 1.3), walkM);                      // far sidewalk
    b.add(boxGeo(V(-1500, 0, 19.85), V(1500, 0.14, 20.0), 3), curbM);
    // hero house + neighbours (all facing the street)
    const nb = [[-34, 11, 8.5, 6.4, 1], [-17, 10, 8, 6.2, 3], [17, 10.5, 8, 7.0, 2], [34, 11, 8.5, 6.4, 7], [51, 10, 8, 6.2, 4], [-51, 10, 8, 6.4, 5], [68, 11, 8, 6.2, 0], [-68, 10, 8, 6.4, 6]];
    for (const [x, w, d, h, si] of nb) house(b, x, 0, 0, w, d, h, si, 0);
    house(b, 0, 0, 0, 12, 9.5, 7.4, 3, 0);                                       // the open house: cream timber, big
    // path + porch step
    b.add(up(-1.1, 1.1, 4.8, 17, 0.03, 1, 4), walkM);
    // picket fences along the lawn edge
    const wood = lam("white", () => ({ color: "#f4efe4" }));
    for (const x of [...Array.from({ length: 70 }, (_, i) => -70 + i * 2), ...Array.from({ length: 70 }, (_, i) => 2 + i * 2)]) {
      if (Math.abs(x) < 1.6) continue;
      b.add(boxGeo(V(x - 0.07, 0, 16.6), V(x + 0.07, 1.0, 16.74)), wood);
    }
    b.add(boxGeo(V(-70, 0.32, 16.6), V(-1.4, 0.4, 16.7)), wood); b.add(boxGeo(V(-70, 0.72, 16.6), V(-1.4, 0.8, 16.7)), wood);
    b.add(boxGeo(V(1.4, 0.32, 16.6), V(72, 0.4, 16.7)), wood); b.add(boxGeo(V(1.4, 0.72, 16.6), V(72, 0.8, 16.7)), wood);
    // trees + hedges
    const leaf = [lam("leaf1", () => ({ color: "#5aa846" })), lam("leaf2", () => ({ color: "#4a9440" })), lam("leaf3", () => ({ color: "#6fb94d" }))];
    const bark = lam("bark", () => ({ color: "#8a5a3c" }));
    const tree = (x: number, z: number, s: number) => {
      b.add(new THREE.CylinderGeometry(0.22 * s, 0.32 * s, 2.6 * s, 8).translate(x, 1.3 * s, z), bark);
      for (let k = 0; k < 3; k++) b.add(ball((2.0 - k * 0.3) * s, 0).translate(x + (r() - 0.5) * 1.2 * s, (3.6 + k * 1.3) * s, z + (r() - 0.5) * 1.2 * s), leaf[k % 3]);
    };
    for (const x of [-26, -9, 9, 26, 42, -42, 60, -60]) tree(x, 12.5 + r() * 2, 1 + r() * 0.35);
    for (let i = 0; i < 40; i++) tree((r() - 0.5) * 420, -14 - r() * 60, 1.6 + r() * 1.2);
    for (const x of [-4.5, 4.5]) b.add(ball(1.1, 0.7).scale(1.7, 0.9, 1).translate(x, 0, 9), leaf[1]);
    // hills + far forest ridge
    const hillM = lam("hill", () => ({ color: "#6fae48" })), hill2 = lam("hill2", () => ({ color: "#5d9e4a" }));
    for (let i = 0; i < 12; i++) { const a = -1.2 + (i / 11) * 2.4, d = 520 + (i % 3) * 70; b.add(ball(1, 0).scale(150 + (i % 4) * 40, 46 + (i % 3) * 18, 120).translate(Math.sin(a) * d, -6, -Math.cos(a) * d), i % 2 ? hillM : hill2); }
    b.build(R);

    // balloons + mailbox + sign: the open-house signature props
    const balloonCols = ["#e2453c", "#f2c230", "#3f6fb5", "#d8588a", "#4fa84a", "#7b5ac9"];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), twoTone(new THREE.MeshLambertMaterial({ color: balloonCols[i % 6] })));
      m.scale.set(1, 1.18, 1); m.position.set(-3.3 + (i % 3) * 0.55 - 0.3 * Math.floor(i / 3), 3.2 + 0.55 * Math.floor(i / 3) + (i % 2) * 0.25, 17.8 + 0.2 * (i % 2));
      m.castShadow = true; R.add(m);
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.6, 4), new THREE.MeshBasicMaterial({ color: "#f4efe4" }));
      s.position.set(m.position.x * 0.97 + 0.0, 1.7 + 0.2 * Math.floor(i / 3), m.position.z); R.add(s);
    }
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.12), lam("bark", () => ({ color: "#8a5a3c" })));
    post.position.set(2.3, 1.05, 15.0); post.castShadow = true; R.add(post);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.4), new THREE.MeshBasicMaterial({ map: signTex("OPEN", "HOUSE"), alphaTest: 0.5, side: THREE.DoubleSide }));
    board.position.set(2.3, 2.05, 15.1); board.layers.set(NOINK); R.add(board);
    // like counter above the roof
    this.counterMat = new THREE.MeshBasicMaterial({ map: likeCard("1,000,000"), alphaTest: 0.5, transparent: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
    this.counter = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.counterMat);
    this.counter.layers.set(NOINK); this.counter.renderOrder = 3; this.counter.visible = false; R.add(this.counter);
  }


  /** a row of houses facing the street from the far side (z), x from x0 to x1 */
  row(z: number, yaw: number, x0: number, x1: number, seed = 5) {
    const b = new Batch(), r = rng(seed), grp = new THREE.Group();
    for (let x = x0; x < x1; x += 15 + r() * 4) house(b, x, z, yaw, 8 + Math.floor(r() * 2) * 2, 8, 6.2 + r() * 1.6, Math.floor(r() * 8), 0);
    b.build(grp); this.root.add(grp); return grp;
  }

  /** a bare-bones concert stage on the lawn: platform, backdrop, speaker stacks, three light beams */
  stage(x: number, z: number) {
    const grp = new THREE.Group(); this.root.add(grp);
    const b = new Batch(), red = lam("stageRed", () => ({ color: "#d23b4a" })), blk = lam("stageBlk", () => ({ color: "#2b2d3a" })), grey = lam("stageGrey", () => ({ color: "#8a90a6" }));
    b.add(boxGeo(V(x - 8, 0, z - 3), V(x + 8, 1.3, z + 3), 2), red);
    b.add(boxGeo(V(x - 8, 1.3, z - 3), V(x + 8, 7.2, z - 2.6), 3), blk);
    for (const s of [-1, 1]) { b.add(boxGeo(V(x + s * 9.4 - 1.1, 0, z - 1.5), V(x + s * 9.4 + 1.1, 4.4, z + 1.2), 2), blk); b.add(boxGeo(V(x + s * 8 - 0.12, 1.3, z + 2.6), V(x + s * 8 + 0.12, 8.2, z + 2.9), 2), grey); }
    b.add(boxGeo(V(x - 8, 8.1, z + 2.6), V(x + 8, 8.4, z + 2.9), 2), grey);
    b.build(grp);
    const cols = ["#ff5a7a", "#ffd24a", "#4ab8ff"];
    cols.forEach((c, i) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 14, 20, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      cone.position.set(x + (i - 1) * 5.5, 8.2 - 7, z + 1.5 + i * 0.5); cone.rotation.set(0.35 * (1 - i), 0, (i - 1) * 0.3); cone.layers.set(NOINK); grp.add(cone); this.cones.push(cone);
    });
    return grp;
  }
  cones: THREE.Mesh[] = [];

  /** a one-lane-per-z traffic jam of instanced cars (bodies coloured per instance, glass cabins, wheels): 3 draw calls */
  cars(lanes: number[], x0: number, x1: number, gap = 5.8, seed = 3) {
    const r = rng(seed), pos: [number, number, number][] = [];
    for (const z of lanes) for (let x = x0; x < x1; x += gap + r() * 0.8) pos.push([x + r() * 0.4, z, r()]);
    pos.sort((a, b2) => a[0] - b2[0]);
    const n = pos.length, cols = ["#e2453c", "#f08a2c", "#f4f1ea", "#3f6fb5", "#2f9aa8", "#4fa84a", "#7b5ac9", "#d8588a", "#6a6f7a", "#2c3040", "#f2c230"].map((c) => new THREE.Color(c));
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(4.4, 0.95, 1.85).translate(0, 0.78, 0), twoTone(new THREE.MeshLambertMaterial({ color: 0xffffff })), n);
    const cab = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.72, 1.62).translate(-0.1, 1.62, 0), twoTone(new THREE.MeshLambertMaterial({ color: "#a9c8e2" })), n);
    const wg = new THREE.CylinderGeometry(0.36, 0.36, 0.2, 10).rotateX(Math.PI / 2);
    const wheels = [[-1.4, 0.36, 0.9], [1.4, 0.36, 0.9], [-1.4, 0.36, -0.9], [1.4, 0.36, -0.9]].map(([a, b2, c]) => wg.clone().translate(a, b2, c));
    const wheelG = mergeGeoms(wheels);
    const wh = new THREE.InstancedMesh(wheelG, twoTone(new THREE.MeshLambertMaterial({ color: "#2b2d36" })), n);
    const m = new THREE.Matrix4();
    pos.forEach(([x, z, q], i) => {
      m.makeTranslation(x, 0, z); body.setMatrixAt(i, m); cab.setMatrixAt(i, m); wh.setMatrixAt(i, m);
      body.setColorAt(i, cols[Math.floor(q * cols.length) % cols.length]);
    });
    for (const o of [body, cab, wh]) { o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; this.root.add(o); }
    const all = [body, cab, wh], max = n;
    return { n, setCount: (c: number) => { for (const o of all) { o.count = Math.max(0, Math.min(max, Math.round(c))); o.visible = o.count > 0; } } };
  }


  /** crowd from explicit positions (shared by the cheering and the stern version of the same people) */
  crowdAt(kind: Kind, k: number, variants: number, P: [number, number][], seed = 1, hop = 1, scale: [number, number] = [0.9, 1.12]) {
    const atlas = this.atlas(kind, k, variants), c = new Crowd(this.root, { max: P.length, atlas, hop });
    const r = rng(seed);
    P.forEach(([x, z], i) => c.add(x, 0, z, (scale[0] + r() * (scale[1] - scale[0])) * ((i * 7) % 11 === 0 ? 0.75 : 1), Math.floor(r() * variants), r(), 0.1 + r() * 0.12, 1.2 + r() * 1.2));
    c.done(); this.crowds.push(c); return c;
  }

  /** the open-house mailbox at the curb (squash k: 0 standing .. 1 flattened) */
  mailbox: THREE.Group = new THREE.Group();
  buildMailbox(x: number, z: number) {
    const g = this.mailbox, post = lam("bark", () => ({ color: "#8a5a3c" }));
    const box = twoTone(new THREE.MeshLambertMaterial({ color: "#3f6fb5" })), red = twoTone(new THREE.MeshLambertMaterial({ color: "#e2453c" }));
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.14).translate(0, 0.55, 0), post);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.38).translate(0, 1.3, 0), box);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.7, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 1.5, 0), box);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.05).translate(0, 0.15, 0), red); fl.position.set(0.4, 1.35, 0);
    for (const o of [p, m, roof, fl]) { o.castShadow = true; o.receiveShadow = true; g.add(o); }
    g.position.set(x, 0, z); this.root.add(g);
  }
  squashMailbox(k: number) {
    const e = Math.min(1, Math.max(0, k)); this.mailbox.scale.set(1 + 0.9 * e, 1 - 0.88 * e, 1 + 0.5 * e); this.mailbox.rotation.z = -0.5 * e;
  }

  /** an empty gift table with a GIFTS sign */
  buildGiftTable(x: number, z: number) {
    const g = new THREE.Group(), top = twoTone(new THREE.MeshLambertMaterial({ color: "#f4f1ea" })), leg = lam("bark", () => ({ color: "#8a5a3c" }));
    const t = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.9).translate(0, 0.86, 0), top); g.add(t);
    for (const [a, b2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.86, 0.08).translate(a * 1.0, 0.43, b2 * 0.38), leg));
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256;
    const c = cv.getContext("2d")!, p = new Pen(c);
    p.poly(rr(10, 10, 502, 246, 36), "#ffffff", 12); c.fillStyle = "#241726"; c.font = `900 120px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("GIFTS", 256, 136);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }));
    sign.position.set(0, 1.55, 0.2); sign.layers.set(NOINK); g.add(sign);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 0.06).translate(0, 1.0, 0.2), leg));
    for (const o of g.children) if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; }
    g.position.set(x, 0, z); this.root.add(g); return g;
  }

  /** a t-shirt cart with striped awning */
  buildCart(x: number, z: number) {
    const g = new THREE.Group(), teal = twoTone(new THREE.MeshLambertMaterial({ color: "#2f9aa8" })), wood = lam("bark", () => ({ color: "#8a5a3c" }));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.3).translate(0, 0.75, 0), teal));
    for (let i = 0; i < 6; i++) { const c = ["#e2453c", "#f4f1ea"][i % 2]; const m = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 1.8).translate(-1.1 + i * 0.44, 2.55 - 0.0, 0.2), twoTone(new THREE.MeshLambertMaterial({ color: c }))); m.rotation.x = 0.28; g.add(m); }
    for (const sx of [-1.2, 1.2]) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.3, 0.07).translate(sx, 1.2, 0.85), wood));
    const sh = ["#e2453c", "#4fa84a", "#7b5ac9", "#3f6fb5", "#d8588a", "#f08a2c"];
    sh.forEach((c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.05).translate(-1.0 + i * 0.4, 1.85, 0.85), twoTone(new THREE.MeshLambertMaterial({ color: c }))); g.add(m); });
    for (const o of g.children) { o.castShadow = true; o.receiveShadow = true; }
    for (const sx of [-1.0, 1.0]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 12).rotateX(Math.PI / 2).translate(sx, 0.34, 0.7), twoTone(new THREE.MeshLambertMaterial({ color: "#2b2d36" }))); g.add(w); }
    g.position.set(x, 0, z); g.rotation.y = Math.PI / 5; this.root.add(g); return g;
  }

  atlas(kind: Kind, k: number, variants: number) {
    const key = `${kind}|${k}|${variants}`;
    let a = this.atlases.get(key);
    if (!a) { a = new Atlas({ kind, variants, k }); this.atlases.set(key, a); }
    return a;
  }

  /** scatter a crowd: area() returns an [x, z] (optionally [x, z, y]) per call */
  crowd(spec: CrowdSpec) {
    const atlas = spec.near ? this.atlas(spec.kind, 0.64, 24) : this.atlas(spec.kind, 0.32, 56);
    const c = new Crowd(this.root, { max: spec.n, atlas, hop: spec.hop ?? 1 });
    const r = rng(spec.seed ?? 1), [s0, s1] = spec.scale ?? [0.9, 1.12];
    for (let i = 0; i < spec.n; i++) {
      const [x, z, y] = spec.area(r);
      const kid = (i * 7) % 11 === 0;
      c.add(x, y ?? 0, z, (s0 + r() * (s1 - s0)) * (atlas.kind === "walk" ? 1 : 1) * (kid ? 0.75 : 1), Math.floor(r() * atlas.variants), r(), 0.1 + r() * 0.12, 1.2 + r() * 1.2);
    }
    c.done(); this.crowds.push(c);
    return c;
  }

  /** a hero card at 1080-class resolution (the same Actor / Pool path as the bridge cast), for people near the lens */
  hero(i: number, key: string, draw: (p: Pen) => void, x: number, y: number, z: number, scale: number, cam: THREE.Camera, k = 1.8, mirror = false) {
    while (this.actors.length <= i) this.actors.push(new Actor(this.root));
    const a = this.actors[i];
    a.r = this.pool.req(key, Math.round(600 * k), Math.round(1000 * k), k, draw);
    a.mesh.visible = true; a.mesh.position.set(x, y, z);
    a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0);
    a.mesh.scale.set(mirror ? -scale : scale, scale, scale);
    return a;
  }
  flushHeroes(n: number) { this.pool.flush(); for (let i = 0; i < this.actors.length; i++) { if (i < n) this.actors[i].bind(); else this.actors[i].mesh.visible = false; } }

  /** light rig + sky + fog for one camera (copy of the bridge world's per-frame rig, camera-relative sun) */
  rig(cam: THREE.PerspectiveCamera, scene: THREE.Scene, focus: THREE.Vector3, light: "day" | "golden", az?: number, el?: number) {
    const L: LightPreset = LIGHTS[light], K = LOOK[light];
    cam.layers.enable(NOINK);
    const fx = focus.x - cam.position.x, fz = focus.z - cam.position.z, n = Math.hypot(fx, fz) || 1;
    const A = THREE.MathUtils.degToRad(az ?? L.az), E = THREE.MathUtils.degToRad(el ?? L.el);
    const dx = fx / n, dz = fz / n, hx = dx * Math.cos(A) - dz * Math.sin(A), hz = dz * Math.cos(A) + dx * Math.sin(A);
    const sunDir = new THREE.Vector3(hx * Math.cos(E), Math.sin(E), hz * Math.cos(E)).normalize();
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const dist = cam.position.distanceTo(focus), Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera; sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((d) => THREE.MathUtils.degToRad(d)); su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar * 1.3; scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) m.lookAt(cam.position.x, m.position.y, cam.position.z);
  }
}
