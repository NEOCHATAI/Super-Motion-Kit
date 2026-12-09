// Clay stop-motion material and sculpting kit (original, deterministic, no external textures).
import * as THREE from "three";
import { mergeVertices, mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// ---------- deterministic random + noise ----------
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash3 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 | 0); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = (t) => t * t * (3 - 2 * t);
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), xf), L(c(0, 1, 0), c(1, 1, 0), xf), yf), L(L(c(0, 0, 1), c(1, 0, 1), xf), L(c(0, 1, 1), c(1, 1, 1), xf), yf), zf) * 2 - 1;
}

// ---------- tileable clay texture: R = height (thumbprints, pits, tool drags), G = colour mottle, B = roughness ----------
function periodicNoise(period, seed) {
  const r = rng(seed), g = new Float32Array(period * period);
  for (let i = 0; i < g.length; i++) g[i] = r();
  return (u, v) => { // u, v in [0,1)
    const x = u * period, y = v * period, xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
    const at = (a, b) => g[(((b % period) + period) % period) * period + (((a % period) + period) % period)];
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * xf, b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * xf;
    return a + (b - a) * yf;
  };
}
function makeClayTexture(N = 1024) {
  const H = new Float32Array(N * N), M = new Float32Array(N * N), Ro = new Float32Array(N * N);
  const n8 = periodicNoise(8, 11), n24 = periodicNoise(24, 12), n96 = periodicNoise(96, 13), m6 = periodicNoise(6, 14), m20 = periodicNoise(20, 15), w = periodicNoise(32, 16);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = y * N + x;
    H[i] = 0.50 + (n8(u, v) - 0.5) * 0.30 + (n24(u, v) - 0.5) * 0.12 + (n96(u, v) - 0.5) * 0.05;
    M[i] = 0.5 + (m6(u, v) - 0.5) * 0.9 + (m20(u, v) - 0.5) * 0.45;
    Ro[i] = 0.5 + (m20(v, u) - 0.5) * 0.8;
  }
  const r = rng(99);
  const stamp = (cx, cy, rad, fn) => {
    for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
      const i = (((cy + dy) % N + N) % N) * N + (((cx + dx) % N + N) % N);
      fn(i, dx, dy);
    }
  };
  // thumbprints: a soft press with whorl ridges
  for (let p = 0; p < 22; p++) {
    const cx = (r() * N) | 0, cy = (r() * N) | 0, rx = 46 + r() * 50, ry = rx * (1.2 + r() * 0.4), a = r() * Math.PI, ca = Math.cos(a), sa = Math.sin(a), freq = 7 + r() * 3;
    stamp(cx, cy, Math.ceil(ry), (i, dx, dy) => {
      const lx = (dx * ca + dy * sa) / rx, ly = (-dx * sa + dy * ca) / ry, d = Math.hypot(lx, ly);
      if (d >= 1) return;
      const warp = (w((dx + cx) / N, (dy + cy) / N) - 0.5) * 0.14, mask = sm(Math.min(1, (1 - d) * 2.2));
      H[i] += (Math.sin((d + warp * 1.5 + lx * 0.16) * freq * Math.PI * 2) * 0.05 - (1 - d * d) * 0.10) * mask;
      Ro[i] -= 0.22 * mask;
    });
  }
  // pits and crumbs
  for (let p = 0; p < 900; p++) {
    const cx = (r() * N) | 0, cy = (r() * N) | 0, rad = 1 + ((r() * r() * 7) | 0), sign = r() < 0.7 ? -1 : 1;
    stamp(cx, cy, rad, (i, dx, dy) => { const d = Math.hypot(dx, dy) / rad; if (d < 1) H[i] += sign * (1 - d * d) * 0.13; });
  }
  // tool drags
  for (let p = 0; p < 36; p++) {
    let x = r() * N, y = r() * N; const a = r() * Math.PI * 2, len = 60 + r() * 160, wid = 2 + r() * 4;
    for (let s = 0; s < len; s++) {
      const t = s / len, x2 = (x + Math.cos(a + t * 0.6) * s) | 0, y2 = (y + Math.sin(a + t * 0.6) * s) | 0;
      stamp(x2, y2, Math.ceil(wid), (i, dx, dy) => { const d = Math.hypot(dx, dy) / wid; if (d < 1) H[i] -= (1 - d) * 0.012 * Math.sin(t * Math.PI); });
    }
  }
  const data = new Uint8Array(N * N * 4), cl = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let i = 0; i < N * N; i++) { data[i * 4] = cl(H[i]); data[i * 4 + 1] = cl(M[i]); data[i * 4 + 2] = cl(Ro[i]); data[i * 4 + 3] = 255; }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true; tex.anisotropy = 8; tex.needsUpdate = true;
  return tex;
}
let CLAY_TEX = null;
export const boil = { value: new THREE.Vector3() }; // shared: re-seeded on every stop-motion pose

// MeshStandardMaterial with triplanar thumbprints. tile = world units per texture repeat, depth = bump height in world units.
export function clay(color, o = {}) {
  CLAY_TEX ||= makeClayTexture();
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.74, metalness: 0 });
  const u = { uClayTex: { value: CLAY_TEX }, uTile: { value: o.tile ?? 1.5 }, uDepth: { value: o.depth ?? 0.017 }, uMottle: { value: o.mottle ?? 0.10 }, uBoil: o.still ? { value: new THREE.Vector3() } : boil };
  m.userData.u = u;
  if (o.emissive !== undefined) { m.emissive = new THREE.Color(color); m.emissiveIntensity = o.emissive; }
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTriP;\nvarying vec3 vTriN;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vec3 triScale = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
        vTriP = position * triScale + vec3(modelMatrix[3].x * 0.13, modelMatrix[3].y * 0.07, modelMatrix[3].z * 0.11);
        vTriN = normal;`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vTriP; varying vec3 vTriN;
        uniform sampler2D uClayTex; uniform float uTile; uniform float uDepth; uniform float uMottle; uniform vec3 uBoil;
        vec3 clayTri() {
          vec3 p = (vTriP + uBoil) / uTile;
          vec3 w = pow(abs(normalize(vTriN)), vec3(4.0)); w /= (w.x + w.y + w.z);
          return texture2D(uClayTex, p.zy).rgb * w.x + texture2D(uClayTex, p.xz + 0.37).rgb * w.y + texture2D(uClayTex, p.xy + 0.71).rgb * w.z;
        }
        vec3 clayBump(vec3 surfPos, vec3 n, vec2 dH, float faceDir) {
          vec3 sx = dFdx(surfPos), sy = dFdy(surfPos);
          vec3 r1 = cross(sy, n), r2 = cross(n, sx);
          float det = dot(sx, r1) * faceDir;
          vec3 g = sign(det) * (dH.x * r1 + dH.y * r2);
          return normalize(abs(det) * n - g);
        }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec3 ct = clayTri();
        diffuseColor.rgb *= 1.0 + (ct.g - 0.5) * 2.0 * uMottle + (ct.r - 0.5) * 0.12;`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (ct.b - 0.5) * 0.45, 0.3, 1.0);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        float hc = ct.r * uDepth * 3.0;
        normal = clayBump(-vViewPosition, normal, vec2(dFdx(hc), dFdy(hc)), faceDirection);`);
  };
  m.customProgramCacheKey = () => "clay-v1";
  return m;
}

// ---------- hand-sculpted geometry ----------
function weld(g) { g.deleteAttribute("uv"); g.deleteAttribute("normal"); const m = mergeVertices(g, 1e-4); g.dispose(); return m; }
function lumps(g, amp, freq, seed) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const d = (noise3(x * freq + seed, y * freq, z * freq) * 0.7 + noise3(x * freq * 2.7, y * freq * 2.7 + seed, z * freq * 2.7) * 0.3) * amp;
    p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d);
  }
  g.computeVertexNormals();
  return g;
}
export function slab(w, h, d, r = 0.08, o = {}) {
  r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
  const seg = (s) => Math.max(6, Math.min(o.maxSeg ?? 44, Math.round(s / (o.res ?? Math.max(r / 3, 0.05)))));
  let g = new THREE.BoxGeometry(w, h, d, seg(w), seg(h), seg(d));
  const p = g.attributes.position, half = [w / 2 - r, h / 2 - r, d / 2 - r], v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(Math.max(-half[0], Math.min(half[0], v.x)), Math.max(-half[1], Math.min(half[1], v.y)), Math.max(-half[2], Math.min(half[2], v.z)));
    v.sub(c).normalize().multiplyScalar(r).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g = weld(g);
  return lumps(g, o.lump ?? Math.min(0.018, Math.min(w, h, d) * 0.06), o.freq ?? 2.4, o.seed ?? 3);
}
export function blob(r, o = {}) {
  let g = weld(new THREE.IcosahedronGeometry(r, o.detail ?? 12));
  if (o.s) g.scale(o.s[0], o.s[1], o.s[2]);
  return lumps(g, o.lump ?? r * 0.06, o.freq ?? 1.6 / r, o.seed ?? 5);
}
export function lathe(profile, o = {}) { // profile: [[radius, y], ...] bottom to top
  let g = new THREE.LatheGeometry(new THREE.SplineCurve(profile.map((p) => new THREE.Vector2(p[0], p[1]))).getPoints(o.points ?? 36), o.sides ?? 48);
  g = weld(g);
  return lumps(g, o.lump ?? 0.008, o.freq ?? 5, o.seed ?? 7);
}
// a rolled clay "snake" through points, with rounded ends
export function snake(points, radius, o = {}) {
  const pts = points.map((p) => new THREE.Vector3(...p));
  const curve = new THREE.CatmullRomCurve3(pts, !!o.closed, "catmullrom", o.tension ?? 0.35);
  const len = curve.getLength(), tub = Math.max(8, Math.min(220, Math.round(len / Math.max(radius * 0.7, 0.02))));
  const body = new THREE.TubeGeometry(curve, tub, radius, 14, !!o.closed);
  const parts = [body];
  if (!o.closed) for (const e of [pts[0], pts[pts.length - 1]]) { const s = new THREE.SphereGeometry(radius * 1.0, 14, 10); s.translate(e.x, e.y, e.z); parts.push(s); }
  for (const g of parts) { g.deleteAttribute("uv"); }
  const g = mergeGeometries(parts.map((g) => (g.index ? g : mergeVertices(g))), false);
  return lumps(g, o.lump ?? radius * 0.08, o.freq ?? 3 / radius * 0.4, o.seed ?? 9);
}

export function mesh(geo, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true;
  return m;
}

// ---------- extruded clay lettering from a real font (marching squares on a canvas) ----------
function contours(alpha, W, Hh) {
  const at = (x, y) => alpha[y * W + x] - 127.5;
  const pts = new Map(), adj = new Map();
  const edgePoint = (key, x1, y1, x2, y2) => {
    if (!pts.has(key)) { const a = at(x1, y1), b = at(x2, y2), t = a / (a - b); pts.set(key, [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]); }
    return key;
  };
  const link = (a, b) => { (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); };
  for (let y = 0; y < Hh - 1; y++) for (let x = 0; x < W - 1; x++) {
    const tl = at(x, y) > 0, tr = at(x + 1, y) > 0, br = at(x + 1, y + 1) > 0, bl = at(x, y + 1) > 0;
    const idx = (tl ? 8 : 0) | (tr ? 4 : 0) | (br ? 2 : 0) | (bl ? 1 : 0);
    if (idx === 0 || idx === 15) continue;
    const T = () => edgePoint(`h${x},${y}`, x, y, x + 1, y), B = () => edgePoint(`h${x},${y + 1}`, x, y + 1, x + 1, y + 1);
    const L = () => edgePoint(`v${x},${y}`, x, y, x, y + 1), R = () => edgePoint(`v${x + 1},${y}`, x + 1, y, x + 1, y + 1);
    switch (idx) {
      case 1: case 14: link(L(), B()); break;
      case 2: case 13: link(B(), R()); break;
      case 3: case 12: link(L(), R()); break;
      case 4: case 11: link(T(), R()); break;
      case 6: case 9: link(T(), B()); break;
      case 7: case 8: link(L(), T()); break;
      case 5: link(L(), T()); link(B(), R()); break;
      case 10: link(L(), B()); link(T(), R()); break;
    }
  }
  const seen = new Set(), loops = [];
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const loop = []; let cur = start, prev = null;
    while (cur && !seen.has(cur)) { seen.add(cur); loop.push(pts.get(cur)); const [a, b] = adj.get(cur); const next = a !== prev && !seen.has(a) ? a : b; prev = cur; cur = next; }
    if (loop.length > 8) loops.push(loop);
  }
  return loops;
}
function simplify(loop, eps) {
  const keep = new Uint8Array(loop.length); keep[0] = 1;
  let far = 0, fd = 0;
  for (let i = 1; i < loop.length; i++) { const d = Math.hypot(loop[i][0] - loop[0][0], loop[i][1] - loop[0][1]); if (d > fd) { fd = d; far = i; } }
  keep[far] = 1;
  const rec = (a, b) => {
    const [ax, ay] = loop[a], [bx, by] = loop[b % loop.length], L = Math.hypot(bx - ax, by - ay) || 1;
    let m = -1, md = eps;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((bx - ax) * (ay - loop[i][1]) - (ax - loop[i][0]) * (by - ay)) / L; if (d > md) { md = d; m = i; } }
    if (m >= 0) { keep[m] = 1; rec(a, m); rec(m, b); }
  };
  rec(0, far); rec(far, loop.length);
  return loop.filter((_, i) => keep[i]);
}
const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c; } return c; };
export function shapesFromLoops(loops) { // loops in y-up coordinates
  const depth = loops.map((l, i) => loops.reduce((n, o, j) => n + (i !== j && inside(l[0], o) ? 1 : 0), 0));
  const out = [];
  loops.forEach((l, i) => {
    if (depth[i] % 2) return;
    const s = new THREE.Shape(l.map((p) => new THREE.Vector2(p[0], p[1])));
    loops.forEach((h, j) => { if (depth[j] === depth[i] + 1 && inside(h[0], l)) s.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1])))); });
    out.push(s);
  });
  return out;
}
const glyphCache = new Map();
// returns { geo, width, height } in the same units as `size` (cap height ≈ 0.72 × size); centred on the baseline middle
export function textGeometry(text, size, o = {}) {
  const font = o.font ?? "Archivo Black", depth = o.depth ?? size * 0.2, bevel = o.bevel ?? size * 0.045, track = o.track ?? 0.01;
  const key = [text, size, font, depth, bevel, track].join("|");
  if (glyphCache.has(key)) return glyphCache.get(key);
  const R = 260, c = document.createElement("canvas"), x = c.getContext("2d");
  x.font = `${R}px "${font}"`; x.letterSpacing = `${track * R}px`;
  const mt = x.measureText(text);
  c.width = Math.ceil(mt.width + R * 0.5); c.height = Math.ceil(R * 1.5);
  x.font = `${R}px "${font}"`; x.letterSpacing = `${track * R}px`; x.fillStyle = "#fff"; x.textBaseline = "alphabetic";
  x.fillText(text, R * 0.25, R * 1.1);
  const img = x.getImageData(0, 0, c.width, c.height).data, alpha = new Uint8Array(c.width * c.height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = img[i * 4 + 3];
  const k = size / R, cx = c.width / 2, base = R * 1.1;
  const loops = contours(alpha, c.width, c.height).map((l) => simplify(l, 0.9).map((p) => [(p[0] - cx) * k, (base - p[1]) * k]));
  const shapes = shapesFromLoops(loops);
  let g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelOffset: -bevel * 0.55, bevelSegments: 5, curveSegments: 1 });
  g.translate(0, 0, -depth / 2);
  g = toCreasedNormals(g, Math.PI / 3);
  g.computeBoundingBox();
  const b = g.boundingBox;
  const out = { geo: g, width: b.max.x - b.min.x, height: b.max.y - b.min.y, box: b };
  glyphCache.set(key, out);
  return out;
}
// a word built as separate clay letters (so each can pop, squash and jitter on its own)
export function word(text, size, mat, o = {}) {
  const font = o.font ?? "Archivo Black", track = o.track ?? 0.015;
  const x = document.createElement("canvas").getContext("2d");
  x.font = `260px "${font}"`;
  const W = (s) => (x.measureText(s).width / 260) * size;
  const total = W(text) + track * size * (text.length - 1);
  const group = new THREE.Group(); group.userData.letters = [];
  let cursor = -total / 2;
  const r = rng(o.seed ?? text.length * 31);
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], w = W(ch);
    if (ch !== " ") {
      const tg = textGeometry(ch, size, o);
      const m = mesh(tg.geo, mat, cursor + w / 2, (r() - 0.5) * size * 0.03, 0);
      m.rotation.z = (r() - 0.5) * (o.wonk ?? 0.055);
      m.userData.home = { x: m.position.x, y: m.position.y, rz: m.rotation.z };
      group.add(m); group.userData.letters.push(m);
    }
    cursor += w + track * size;
  }
  group.userData.width = total;
  return group;
}
