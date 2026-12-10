// engine.js: the reusable part of the iso-data-map film. No story in here.
//   easing and window helpers      createCues()    list of sound cues the film announces (render.mjs cues -> audio/cues.json)
//   createCamera(W, H)             keyframed camera: kIso (isometric-style long lens), kPos (a real perspective camera at a position)
//   createOverlay(ov, project)     HTML text layer above the canvas: mk (a positioned block), sty/inout (fade-slide-pop), pins (labels
//                                  that follow a world point with a leader line)
// Everything is a pure function of time: nothing here reads a clock.
import { THREE } from "./world.js";
const V3 = THREE.Vector3;

// ---------- easing ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const eio = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const eio5 = (x) => { x = clamp(x); return x < 0.5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2; };   // slow start, slow end: the camera "leaves" and "arrives"
export const eout = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const eoutBack = (x, s = 1.70158) => { x = clamp(x); const c3 = s + 1; return 1 + c3 * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
export const eoutBounce = (x) => { x = clamp(x); const n1 = 7.5625, d1 = 2.75; if (x < 1 / d1) return n1 * x * x; if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75; if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375; return n1 * (x -= 2.625 / d1) * x + 0.984375; };
export const win = (t, t0, t1) => clamp((t - t0) / (t1 - t0));   // 0..1 progress of t between t0 and t1

// ---------- sound cues ----------
export function createCues() {
  const CUES = []; window.CUES = CUES;
  return { CUES, cue: (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra }) };
}

// ---------- camera ----------
// kIso(t, {view, az, el, tgt, sh, ease, fov}): at time t the camera looks at `tgt` from azimuth/elevation (degrees) with a very long lens (fov 8),
//   `view` = how many world units fit across the frame width, `sh` = [x, y] pixel shift of the picture (to make room for text above the map).
// kPos(t, {pos, tgt, fov, sh, ease}): a normal perspective camera at `pos` (street level, dollies).
// `ease` belongs to the move that ENDS at this key: eio5 for a move with a slow start and finish, (x) => x for a drift, eio for a plain glide.
export function createCamera(W, H) {
  const K = [];
  const kIso = (t, { view = 23, az = 45, el = 42, tgt = [0, 0, -1], sh = [0, 0], ease = eio, fov = 8 } = {}) => K.push({ t, tgt: new V3(...tgt), az, el, fov, vh: view * H / W, sh, ease });
  const kPos = (t, { pos, tgt, fov = 60, sh = [0, 0], ease = eio }) => { const p = new V3(...pos), q = new V3(...tgt), d = p.clone().sub(q); const dist = d.length(); K.push({ t, tgt: q, az: Math.atan2(d.x, d.z) * 180 / Math.PI, el: Math.asin(d.y / dist) * 180 / Math.PI, fov, vh: 2 * dist * Math.tan(fov * Math.PI / 360), sh, ease }); };
  function camAt(t) {
    let i = 0; while (i < K.length - 2 && t >= K[i + 1].t) i++;
    const a = K[i], b = K[i + 1], p = b.ease(clamp((t - a.t) / (b.t - a.t)));
    const tgt = a.tgt.clone().lerp(b.tgt, p);
    return { tgt, az: lerp(a.az, b.az, p), el: lerp(a.el, b.el, p), fov: Math.exp(lerp(Math.log(a.fov), Math.log(b.fov), p)), vh: Math.exp(lerp(Math.log(a.vh), Math.log(b.vh), p)), sh: [lerp(a.sh[0], b.sh[0], p), lerp(a.sh[1], b.sh[1], p)] };
  }
  const cam = new THREE.PerspectiveCamera(8, W / H, 1, 900);
  function applyCam(c, t) {
    const f = c.fov * Math.PI / 180, d = c.vh / (2 * Math.tan(f / 2)), A = c.az * Math.PI / 180, El = c.el * Math.PI / 180;
    cam.fov = c.fov; cam.near = Math.max(0.05, d * 0.01); cam.far = d * 6 + 400; cam.aspect = W / H;
    cam.position.set(c.tgt.x + d * Math.sin(A) * Math.cos(El), c.tgt.y + d * Math.sin(El), c.tgt.z + d * Math.cos(A) * Math.cos(El));
    if (c.fov > 30) { const sway = Math.sin(t * 1.7) * 0.025, bob = Math.sin(t * 2.9) * 0.012; cam.position.x += sway; cam.position.y += bob; }   // handheld drift on the street dolly
    cam.lookAt(c.tgt);
    cam.clearViewOffset(); cam.setViewOffset(W, H, -c.sh[0], -c.sh[1], W, H);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  }
  // world point -> pixel in the 1080x1920 frame (for labels that follow the map)
  const project = (x, y, z) => { const v = new V3(x, y, z).project(cam); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H]; };
  // how fast the camera is moving (0..1): the film blurs the canvas by this much, so moves read as motion
  const speedAt = (t, c) => { const c2 = camAt(t + 1 / 60); return Math.min(1, (c.tgt.distanceTo(c2.tgt) / c.vh * 60 * 0.9 + Math.abs(Math.log(c2.vh / c.vh)) * 60 * 0.6 + (Math.abs(c2.az - c.az) + Math.abs(c2.el - c.el)) * 60 / 90 * 0.5) / 4); };
  return { cam, K, kIso, kPos, camAt, applyCam, project, speedAt };
}

// ---------- overlay ----------
export function createOverlay(ov, project) {
  // a positioned block of HTML on the overlay layer
  const mk = (html, css = "") => { const d = document.createElement("div"); d.className = "abs"; d.style.cssText = css; d.innerHTML = html; d.dataset.disp = d.style.display; ov.appendChild(d); return d; };
  // apply {a: opacity, x, y, s: scale} to a block
  const sty = (el, o) => { el.style.opacity = o.a ?? 1; el.style.transform = `translate(${o.x || 0}px,${o.y || 0}px) scale(${o.s ?? 1})`; el.style.display = (o.a ?? 1) <= 0.001 ? "none" : (el.dataset.disp || ""); };
  // fade in with a small overshoot slide at t0, fade out ending at t1
  const inout = (t, t0, t1, din = 0.45, dout = 0.3) => { const a = eoutBack(win(t, t0, t0 + din), 1.4); const o = 1 - eout(win(t, t1 - dout, t1)); return { a: Math.min(clamp(win(t, t0, t0 + din * 0.6)), o), y: (1 - a) * 46 + (1 - o) * 24, s: 0.96 + 0.04 * a }; };

  // pins: a dot on a world point, an L-shaped leader line and a label chip. wp = world point [x, y, z], dx/dy = where the label sits relative
  // to the dot (pixels), t0..t1 = when it shows. `num` adds a numbered badge. The label is clamped into x 60..1020 so it never leaves the frame.
  const pins = [];
  function mkPin({ wp, dx, dy, t, v, s, w = 300, align = "left", color = "#fff", vcol = "#FFB224", t0, t1, num }) {
    const el = document.createElement("div"); el.className = "pin"; ov.appendChild(el);
    el.innerHTML = `<div class="ln v" style="width:3px"></div><div class="ln h" style="height:3px"></div><div class="dot" style="border-color:${color}"></div>
     <div class="lbl" style="width:${w}px;text-align:${align}">${num ? `<div style="position:absolute;left:-18px;top:-18px;width:44px;height:44px;border-radius:50%;background:#FFB224;color:#0A1A2A;font-weight:800;font-size:28px;line-height:44px;text-align:center">${num}</div>` : ""}<div class="t">${t}</div>${v ? `<div class="v" style="color:${vcol}">${v}</div>` : ""}${s ? `<div class="s">${s}</div>` : ""}</div>`;
    const o = { el, wp, dx, dy, w, align, t0, t1, ln: el.querySelector(".v"), lh: el.querySelector(".h"), dot: el.querySelector(".dot"), lbl: el.querySelector(".lbl") }; pins.push(o); return o;
  }
  // pins are hidden on perspective shots (fov > 30): the street-level dolly keeps the frame clean
  function updatePins(t, curC) {
    pins.forEach((p) => {
      const a = inout(t, p.t0, p.t1, 0.35, 0.25); const [x, y] = project(...p.wp); const lx = x + p.dx, ly = y + p.dy;
      let bx = p.align === "left" ? lx + 14 : lx - 14 - p.w; bx = Math.max(60, Math.min(1020 - p.w, bx));
      p.ln.style.cssText = `left:${x - 1.5}px;top:${Math.min(y, ly)}px;height:${Math.abs(p.dy)}px;width:3px`;
      p.lh.style.cssText = `left:${Math.min(x, lx)}px;top:${ly - 1.5}px;width:${Math.abs(p.dx)}px;height:3px`;
      p.dot.style.cssText = `left:${x}px;top:${y}px`;
      p.lbl.style.left = bx + "px"; p.lbl.style.top = ly - 40 + "px";
      p.el.style.opacity = curC.fov > 30 ? 0 : a.a; p.el.style.display = a.a <= 0.001 || curC.fov > 30 ? "none" : ""; p.el.style.transform = `translateY(${a.y * 0.4}px)`;
    });
  }
  return { mk, sty, inout, mkPin, updatePins, pins };
}
