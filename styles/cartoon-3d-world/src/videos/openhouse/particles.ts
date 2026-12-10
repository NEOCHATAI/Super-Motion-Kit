// GPU particles in one draw call each: a stream of rising hearts (one per like) and ballistic bursts (confetti, dust).
// Everything is a pure function of (attributes, uniforms): seek-safe, no per-frame CPU work except setting uT.
import * as THREE from "three";
import { NOINK } from "./skill/ink";
import { rng } from "./skill/paint";

const heartTex = () => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  g.translate(64, 62); g.scale(0.78, 0.78);
  g.beginPath(); g.moveTo(0, 56); g.bezierCurveTo(-110, -18, -64, -92, 0, -42); g.bezierCurveTo(64, -92, 110, -18, 0, 56); g.closePath();
  g.fillStyle = "#e8344a"; g.fill(); g.lineWidth = 12; g.strokeStyle = "#241726"; g.lineJoin = "round"; g.stroke();
  g.beginPath(); g.ellipse(-34, -24, 12, 8, -0.6, 0, 7); g.fillStyle = "rgba(255,255,255,.65)"; g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};

const VS_HEART = /* glsl */ `
attribute vec4 aP; uniform float uT; uniform float uAmt; uniform float uRise; uniform float uPx;
void main() {
  float ph = fract( aP.x + uT * aP.y * 0.25 );
  float on = step( aP.w, uAmt );
  vec3 p = position + vec3( sin( ph * 6.2831853 + aP.x * 20.0 ) * 0.9, ph * uRise, 0.0 );
  vec4 mv = modelViewMatrix * vec4( p, 1.0 );
  gl_Position = projectionMatrix * mv;
  float s = aP.z * smoothstep( 0.0, 0.08, ph ) * ( 1.0 - smoothstep( 0.78, 1.0, ph ) ) * on;
  gl_PointSize = s * uPx / max( -mv.z, 0.1 );
}`;
const FS_TEX = /* glsl */ `
uniform sampler2D uTex;
void main() { vec4 c = texture2D( uTex, gl_PointCoord ); if ( c.a < 0.5 ) discard; gl_FragColor = vec4( c.rgb, 1.0 ); }`;

/** rising hearts: `amt` 0..1 is the share of the stream that is alive (rank-ordered, so a tiny amt is exactly a few hearts) */
export class Hearts {
  pts: THREE.Points; u: Record<string, THREE.IUniform>;
  constructor(parent: THREE.Object3D, n: number, region: { x: [number, number]; z: [number, number]; y: [number, number] }, size = 1.6, rise = 22, seed = 3) {
    const r = rng(seed), pos = new Float32Array(n * 3), ap = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      pos.set([region.x[0] + r() * (region.x[1] - region.x[0]), region.y[0] + r() * (region.y[1] - region.y[0]), region.z[0] + r() * (region.z[1] - region.z[0])], i * 3);
      ap.set([r(), 0.7 + r() * 0.6, size * (0.6 + r() * 0.8), i / n], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aP", new THREE.BufferAttribute(ap, 4));
    this.u = { uT: { value: 0 }, uAmt: { value: 1 }, uRise: { value: rise }, uPx: { value: 1000 }, uTex: { value: heartTex() } };
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS_HEART, fragmentShader: FS_TEX, transparent: false, depthWrite: true, fog: false }));
    this.pts.frustumCulled = false; this.pts.layers.set(NOINK); this.pts.renderOrder = 4; parent.add(this.pts);
  }
  update(t: number, amt: number, fovDeg: number, heightPx: number) {
    this.u.uT.value = t; this.u.uAmt.value = amt; this.u.uPx.value = heightPx / (2 * Math.tan((fovDeg * Math.PI) / 360)); this.pts.visible = amt > 0;
  }
}

const VS_BURST = /* glsl */ `
attribute vec4 aV; attribute vec3 aC; uniform float uT; uniform vec3 uO; uniform float uT0; uniform float uPx; uniform float uG; uniform float uLife; uniform float uSize;
varying vec3 vC;
void main() {
  float dt = uT - uT0;
  float alive = step( 0.0, dt ) * ( 1.0 - step( uLife, dt ) );
  vec3 p = uO + aV.xyz * dt * ( 1.0 - 0.35 * dt / uLife ) + vec3( sin( dt * 5.0 + aV.w * 9.0 ) * 0.25, -uG * dt * dt, 0.0 );
  vec4 mv = modelViewMatrix * vec4( p, 1.0 );
  gl_Position = projectionMatrix * mv;
  float s = uSize * ( 0.6 + aV.w * 0.8 ) * ( 1.0 - smoothstep( 0.7, 1.0, dt / uLife ) ) * alive;
  gl_PointSize = s * uPx / max( -mv.z, 0.1 );
  vC = aC;
}`;
const FS_BURST = /* glsl */ `varying vec3 vC; uniform float uRound; void main() { if ( uRound > 0.5 && length( gl_PointCoord - 0.5 ) > 0.5 ) discard; gl_FragColor = vec4( vC, 1.0 ); }`;
export type BurstKind = "confetti" | "dust";

/** a ballistic burst from a point (confetti or dust), fired at a time with fire() */
export class Burst {
  pts: THREE.Points; u: Record<string, THREE.IUniform>;
  constructor(parent: THREE.Object3D, n: number, kind: BurstKind = "confetti", seed = 5) {
    const r = rng(seed), v = new Float32Array(n * 4), c = new Float32Array(n * 3), pos = new Float32Array(n * 3);
    const cols = kind === "confetti" ? ["#e2453c", "#f2c230", "#3f6fb5", "#d8588a", "#4fa84a", "#f4f1ea", "#7b5ac9"] : ["#cdbfa6", "#b9ab92", "#e0d4bd"];
    const col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, e = kind === "confetti" ? 0.35 + r() * 0.9 : 0.05 + r() * 0.35, sp = kind === "confetti" ? 6 + r() * 9 : 1 + r() * 3.2;
      v.set([Math.cos(a) * Math.cos(e) * sp, Math.sin(e) * sp, Math.sin(a) * Math.cos(e) * sp, r()], i * 4);
      col.set(cols[i % cols.length]); c.set([col.r, col.g, col.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aV", new THREE.BufferAttribute(v, 4)); g.setAttribute("aC", new THREE.BufferAttribute(c, 3));
    this.u = { uT: { value: 0 }, uT0: { value: 1e9 }, uO: { value: new THREE.Vector3() }, uPx: { value: 1000 }, uG: { value: kind === "confetti" ? 4.2 : 0.4 }, uLife: { value: kind === "confetti" ? 3.2 : 1.4 }, uSize: { value: kind === "confetti" ? 0.2 : 0.5 }, uRound: { value: kind === "confetti" ? 0 : 1 } };
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS_BURST, fragmentShader: FS_BURST, fog: false }));
    this.pts.frustumCulled = false; this.pts.layers.set(NOINK); this.pts.renderOrder = 4; parent.add(this.pts);
  }
  fire(x: number, y: number, z: number, t0: number) { (this.u.uO.value as THREE.Vector3).set(x, y, z); this.u.uT0.value = t0; }
  update(t: number, fovDeg: number, heightPx: number) { this.u.uT.value = t; this.u.uPx.value = heightPx / (2 * Math.tan((fovDeg * Math.PI) / 360)); }
}
