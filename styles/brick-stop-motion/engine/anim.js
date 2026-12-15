// Stop-motion timing helpers. Clay moves on 2s (12 poses a second); the camera moves on every frame.
import * as THREE from "three";

export const POSE = 12;
export const onTwos = (t) => Math.floor(t * POSE + 1e-4) / POSE;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const lerp = (a, b, k) => a + (b - a) * k;
export const eio = (k) => 0.5 - 0.5 * Math.cos(Math.PI * k);
export const eout = (k) => 1 - (1 - k) ** 3;
export const ein = (k) => k * k * k;
export const back = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
// value held per pose, starting at t0: before = first, after = last
export const seq = (tq, t0, values) => { const i = Math.floor((tq - t0) * POSE + 1e-4); return i < 0 ? values[0] : values[Math.min(i, values.length - 1)]; };
export const pop = (tq, t0) => (tq < t0 - 1e-4 ? 0 : seq(tq, t0, [0.45, 1.2, 0.9, 1.05, 1]));
// squash and stretch around a growth hit: returns [wide, tall]
export const squash = (tq, t0, amt = 1) => {
  if (tq < t0 - 1e-4) return [1, 1];
  const [w, h] = seq(tq, t0, [[1.09, 0.83], [0.9, 1.17], [1.05, 0.93], [0.98, 1.03], [1, 1]]);
  return [1 + (w - 1) * amt, 1 + (h - 1) * amt];
};
// size jump on a word: from -> to with a stop-motion anticipation and overshoot
export const jump = (tq, t0, from, to) => {
  if (tq < t0 - 0.17) return from;
  if (tq < t0 - 1e-4) return from * 0.93; // anticipation
  return lerp(from, to, seq(tq, t0, [0.55, 1.14, 0.95, 1.035, 1]));
};
// camera keys: [t, [x,y,z], dist, pitch, yaw]
export function keys(list, t) {
  if (t <= list[0][0]) return { target: list[0][1], dist: list[0][2], pitch: list[0][3], yaw: list[0][4] };
  for (let i = 0; i < list.length - 1; i++) {
    const a = list[i], b = list[i + 1];
    if (t <= b[0]) {
      const k = eio(seg(t, a[0], b[0]));
      return { target: a[1].map((v, j) => lerp(v, b[1][j], k)), dist: lerp(a[2], b[2], k), pitch: lerp(a[3], b[3], k), yaw: lerp(a[4], b[4], k) };
    }
  }
  const z = list[list.length - 1];
  return { target: z[1], dist: z[2], pitch: z[3], yaw: z[4] };
}
export function aim(world, c) {
  const p = THREE.MathUtils.degToRad(c.pitch), y = THREE.MathUtils.degToRad(c.yaw), t = new THREE.Vector3(...c.target);
  world.camera.position.set(t.x + c.dist * Math.cos(p) * Math.sin(y), t.y + c.dist * Math.sin(p), t.z + c.dist * Math.cos(p) * Math.cos(y));
  world.camera.lookAt(t);
  world.camera.updateMatrixWorld(true);
}
export const place = (obj, x, y, z, ry = 0, s) => { obj.position.set(x, y, z); obj.rotation.y = ry; if (s !== undefined) obj.scale.setScalar(s); return obj; };
// tiny per-pose wobble so held puppets still feel handled
export const jitter = (tq, seed, amt) => { const n = Math.sin((tq * POSE + seed * 17.3) * 12.9898) * 43758.5453; return (n - Math.floor(n) - 0.5) * 2 * amt; };
