// Instanced crowd: thousands of flat bean-head cartoon people in ONE draw call each.
//
// How it stays cheap and still looks like the style:
//  - Every distinct person (outfit x skin x hair x head shape x face) is drawn ONCE with the real toon.ts pen
//    (ink outline, bean head, stick limbs) into a texture atlas, in two poses: A and B.
//  - The crowd is an InstancedMesh of one quad. Per instance: position + scale (instanceMatrix), and one vec4
//    aInfo = (variant, phase, hop height, hop rate). Everything else happens in the vertex shader:
//    yaw billboard toward the camera, pose A/B swap (a two-frame walk or a cheer), hop, lean, squash.
//  - Same card shading as the hero cast (sun tint, shadow-map bright floor, side gradient toward the sun), so a
//    crowd of 30,000 and a hero in front of it come out of the same light.
//  - Cards live on NOINK (they carry their own plum ink); a second InstancedMesh draws the multiply contact blobs.
// Cost is independent of the count except for fill: one draw call, 2 triangles per person.
import * as THREE from "three";
import { Pen, bodyFront, Outfit, Expr, SKINS, INK } from "./skill/toon";
import { NOINK } from "./skill/ink";
import { LFB, CHAR } from "./skill/shade";
import { CARD_K, blobMaterial } from "./skill/cardshade";
import { fxContact } from "./skill/toon";

const SU = 0.00216; // metres per design unit (same as cast.ts): the 1000-unit card is 2.16 m tall, soles at y = 975
export type Kind = "walk" | "cheer" | "idle";

// ---------------- who is in the crowd ----------------
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const JACKETS = ["#e2453c", "#f08a2c", "#9a4fa8", "#4fa84a", "#2f9aa8", "#3f6fb5", "#7b5ac9", "#d8588a", "#8c3b4a", "#5d7a3a", "#f4f1ea", "#3a4a6a", "#a05a3a", "#2b8f6a", "#b5653f", "#6a6f7a"];
const PANTS = ["#2f3447", "#3b3f52", "#4a3d36", "#26292f", "#3d4b63", "#55504a"];
const HAIRS = ["#2a1c16", "#4a3020", "#7a4a2a", "#c9a24a", "#d9d2c0", "#1b1b1f", "#9b3b2a", "#5a3b2a"];
const CAPS = ["#e2453c", "#3f6fb5", "#f2c230", "#2f9aa8", "#f4f1ea", "#7b5ac9"];
const FACES: Expr[] = ["smile", "grin", "laugh", "smile_closed", "neutral", "smile", "grin", "relief"];

export const person = (v: number): Outfit => {
  const r = (k: number) => hh(v, k);
  const pick = <T,>(a: T[], k: number) => a[Math.floor(r(k) * a.length) % a.length];
  const kid = r(1) < 0.14, dress = !kid && r(2) < 0.3, hat = r(3);
  const o: Outfit = { jacket: pick(JACKETS, 4), pants: pick(PANTS, 5), boots: r(6) < 0.5 ? INK : "#f4f1ea", skin: pick(SKINS, 7), build: kid ? "kid" : r(8) < 0.18 ? "stout" : "adult" };
  if (dress) o.dress = pick(JACKETS, 9);
  if (hat < 0.34) { o.hat = "cap"; o.cap = pick(CAPS, 10); }
  else if (hat < 0.8) { o.hat = "hair"; o.hair = pick(HAIRS, 11); }
  else o.hat = null; // bare head
  return o;
};

// ---------------- the atlas ----------------
export type AtlasOpts = { kind: Kind; variants: number; k: number; cols?: number };
export class Atlas {
  tex: THREE.CanvasTexture; cols: number; rows: number; cw: number; ch: number; variants: number; kind: Kind;
  constructor({ kind, variants, k, cols }: AtlasOpts) {
    this.kind = kind; this.variants = variants;
    this.cw = Math.round(600 * k); this.ch = Math.round(1000 * k);
    this.cols = cols ?? Math.max(1, Math.floor(8192 / this.cw / 2));
    this.rows = Math.ceil((variants * 2) / this.cols);
    const cv = document.createElement("canvas");
    cv.width = this.cols * this.cw; cv.height = this.rows * this.ch;
    const g = cv.getContext("2d")!;
    for (let v = 0; v < variants; v++) for (let f = 0; f < 2; f++) {
      const cell = v * 2 + f, cx = (cell % this.cols) * this.cw, cy = Math.floor(cell / this.cols) * this.ch;
      g.save(); g.beginPath(); g.rect(cx, cy, this.cw, this.ch); g.clip(); g.setTransform(k, 0, 0, k, cx, cy);
      const o = person(v), seed = 1 + Math.floor(hh(v, 20) * 7), expr = FACES[v % FACES.length];
      const base = { expr, seed, facing: 0 as const, light: -Math.PI / 4, lift: 70 };
      if (kind === "walk") bodyFront(new Pen(g), o, { ...base, mode: "stroll", phase: f ? 0.75 : 0.25 });
      else if (kind === "cheer") bodyFront(new Pen(g), o, { ...base, mode: "stand", expr: f ? "laugh" : expr, wave: f ? 1 : undefined, tilt: f ? 3 : 0, headTilt: f ? -3 : 0 });
      else bodyFront(new Pen(g), o, { ...base, mode: "stand", expr: f ? "smile_closed" : expr, blink: f ? 1 : false });
      g.restore();
    }
    this.tex = new THREE.CanvasTexture(cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.generateMipmaps = true; this.tex.minFilter = THREE.LinearMipmapLinearFilter; this.tex.anisotropy = 4;
  }
}

// ---------------- the card shader ----------------
const DECL_V = `#include <common>
attribute vec4 aInfo; uniform float uTime; uniform vec2 uAtlas; uniform float uHop; varying vec2 vCardUv;
uniform float uCount; uniform float uCull; uniform vec4 uHole; uniform vec4 uBox;`;
const UV_V = `
vCardUv = uv;
float tt = uTime * aInfo.w + aInfo.y;
float frame = step(0.5, fract(tt));
float cell = aInfo.x * 2.0 + frame;
float acol = mod(cell, uAtlas.x), arow = floor(cell / uAtlas.x);
vMapUv = vec2((acol + uv.x) / uAtlas.x, 1.0 - (arow + 1.0 - uv.y) / uAtlas.y);`;
const BEGIN_V = `
vec3 transformed = vec3( position );
vec3 ip = vec3( instanceMatrix[3] );
vec2 dd = cameraPosition.xz - ip.xz; float dl = max( length( dd ), 1e-4 );
float cy = dd.y / dl, sy = dd.x / dl;
float hopK = abs( sin( tt * 3.14159265 ) );
float lean = sin( tt * 6.2831853 ) * 0.05 * uHop;
float sq = 1.0 + 0.045 * uHop * ( hopK - 0.5 );
float px = transformed.x * cos( lean ) - transformed.y * sin( lean );
float py = ( transformed.x * sin( lean ) + transformed.y * cos( lean ) ) * sq;
float grow = clamp( ( uCount - float( gl_InstanceID ) ) / 5.0, 0.0, 1.0 );
float pop = grow * ( 1.0 + 0.3 * sin( grow * 3.14159265 ) );
vec2 hd = ip.xz - uHole.xy;
if ( dot( hd, hd ) < uHole.z * uHole.z ) pop = 0.0;
if ( uBox.y > uBox.x && ip.x > uBox.x && ip.x < uBox.y && ip.z > uBox.z && ip.z < uBox.w ) pop = 0.0;
pop *= smoothstep( uCull * 0.6, uCull, length( cameraPosition - ip ) );
transformed = vec3( px * cy, py + hopK * aInfo.z * uHop, -px * sy ) * pop;`;
const DECL_F = `#include <common>
varying vec2 vCardUv;
uniform vec3 uCharTint; uniform float uCharShade; uniform float uGrad; uniform float uBodyGrad; uniform vec3 uSideTint;
uniform float uGradK; uniform float uGradKB; uniform float uTintK; uniform float uNorm; uniform float uGain;`;
const CARD_F = `
vec3 tintK = mix( vec3( 1.0 ), uCharTint, uTintK );
tintK /= pow( max( dot( tintK, vec3( 0.2126, 0.7152, 0.0722 ) ), 0.2 ), uNorm );
vec3 outgoingLight = diffuseColor.rgb * tintK;
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunV = directionalLights[ 0 ].direction;
  float side = sign( sunV.x ) * smoothstep( 0.0, 0.35, abs( sunV.x ) );
  float head = smoothstep( 0.565, 0.6, vCardUv.y );
  float hw = mix( 0.15, 0.2, head );
  float uu = clamp( ( vCardUv.x - 0.5 ) / hw, -1.0, 1.0 );
  float t = uu * side;
  float g = mix( uBodyGrad * uGradKB, min( uGrad * uGradK, 0.4 ), head );
  float dark = smoothstep( -0.15, 0.9, -t );
  vec3 sideK = mix( vec3( 1.0 ), uSideTint, dark * clamp( g / max( min( uGrad * uGradK, 0.4 ), 1e-3 ), 0.0, 1.5 ) * 0.5 );
  float lift = 1.0 + 0.04 * smoothstep( 0.0, 0.9, t );
  outgoingLight *= mix( uCharShade, 1.0, sunVis ) * ( 1.0 - g * dark ) * sideK * lift * uGain;
}
#endif
`;

export type CrowdOpts = { max: number; atlas: Atlas; geo?: THREE.BufferGeometry; hop?: number; blobs?: boolean };
const CARD_GEO = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
/** upper part of the card only (head + shoulders), base on y = 0: for people sitting in cars */
export const BUST_GEO = (() => {
  const g = new THREE.PlaneGeometry(600 * SU, 470 * SU);
  g.translate(0, 235 * SU, 0);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 0.53 + uv.getY(i) * 0.47);
  return g;
})();

export class Crowd {
  mesh: THREE.InstancedMesh; blobs: THREE.InstancedMesh | null = null; info: THREE.InstancedBufferAttribute;
  count = 0; atlas: Atlas;
  private u: Record<string, THREE.IUniform>;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = new THREE.Vector3(); private p = new THREE.Vector3();
  constructor(parent: THREE.Object3D, o: CrowdOpts) {
    this.atlas = o.atlas;
    this.u = { uTime: { value: 0 }, uAtlas: { value: new THREE.Vector2(o.atlas.cols, o.atlas.rows) }, uHop: { value: o.hop ?? 1 },
      uCount: { value: 1e9 }, uCull: { value: 3 }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) }, uBox: { value: new THREE.Vector4(0, 0, 0, 0) } };
    const mat = new THREE.MeshLambertMaterial({ map: o.atlas.tex, alphaTest: 0.5, side: THREE.DoubleSide });
    mat.emissive.set(0x000000); mat.alphaToCoverage = false;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, CHAR, CARD_K, this.u);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", DECL_V).replace("#include <uv_vertex>", UV_V).replace("#include <begin_vertex>", BEGIN_V);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", DECL_F)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;", CARD_F);
    };
    mat.customProgramCacheKey = () => "crowd1";
    const geo = (o.geo ?? CARD_GEO).clone();
    this.info = new THREE.InstancedBufferAttribute(new Float32Array(o.max * 4), 4);
    this.info.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("aInfo", this.info);
    this.mesh = new THREE.InstancedMesh(geo, mat, o.max);
    this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.castShadow = false;
    this.mesh.layers.set(NOINK); this.mesh.renderOrder = 1; this.mesh.count = 0;
    parent.add(this.mesh);
    if (o.blobs !== false) {
      const cv = document.createElement("canvas"); cv.width = cv.height = 128;
      fxContact(new Pen(cv.getContext("2d")!), "#7b7e9e");
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
      const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
      this.blobs = new THREE.InstancedMesh(g, blobMaterial(tex), o.max);
      this.blobs.frustumCulled = false; this.blobs.layers.set(NOINK); this.blobs.renderOrder = 0.5; this.blobs.count = 0;
      parent.add(this.blobs);
    }
  }
  /** variant index, phase 0..1 (offsets the walk / hop), hop height in metres (at scale 1), rate in cycles per second */
  add(x: number, y: number, z: number, scale: number, variant: number, phase = 0, hop = 0.12, rate = 1.6) {
    const i = this.count++;
    this.p.set(x, y, z); this.s.set(scale, scale, scale);
    this.mesh.setMatrixAt(i, this.m.compose(this.p, this.q.identity(), this.s));
    this.info.setXYZW(i, variant % this.atlas.variants, phase, hop, rate);
    if (this.blobs) {
      this.p.set(x, y + 0.02, z); this.s.set(0.95 * scale, 1, 0.8 * scale);
      this.blobs.setMatrixAt(i, this.m.compose(this.p, this.q.identity(), this.s));
    }
  }
  done() {
    this.mesh.count = this.count; this.mesh.instanceMatrix.needsUpdate = true; this.info.needsUpdate = true;
    if (this.blobs) { this.blobs.count = this.count; this.blobs.instanceMatrix.needsUpdate = true; }
  }
  setTime(t: number) { this.u.uTime.value = t; }
  /** show the first n people (fractional n pops the newest one in); n <= 0 hides the crowd */
  setCount(n: number) {
    const c = Math.max(0, Math.min(this.count, Math.ceil(n)));
    this.mesh.count = c; this.u.uCount.value = n; this.mesh.visible = c > 0;
    if (this.blobs) { this.blobs.count = c; this.blobs.visible = c > 0; }
  }
  setCull(d: number) { this.u.uCull.value = d; }
  setHole(x: number, z: number, r: number) { (this.u.uHole.value as THREE.Vector4).set(x, z, r, 1); }
  setBox(x0: number, x1: number, z0: number, z1: number) { (this.u.uBox.value as THREE.Vector4).set(x0, x1, z0, z1); }
  setVisible(v: boolean) { this.mesh.visible = v && this.mesh.count > 0; if (this.blobs) this.blobs.visible = this.mesh.visible; }
  /** peek at where person i stands */
  pos(i: number, out = new THREE.Vector3()) { this.mesh.getMatrixAt(i, this.m); return out.setFromMatrixPosition(this.m); }
}
