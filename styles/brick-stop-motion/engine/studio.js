// Offline "photo studio" renderer: every frame is an average of N exposures, each with
//  - the lens moved across the aperture (true depth of field, with a tiltable focus plane = real tilt-shift),
//  - the key light moved across its softbox (soft shadows),
//  - a sky light from a new direction (contact darkening / ambient occlusion),
//  - a sub-pixel offset (antialiasing).
// A second "title" layer (clay lettering in pixel space) is rendered without lens blur and composited with a soft drop shadow.
import * as THREE from "three";

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const disk = (i, n, turn = 0) => { const r = Math.sqrt((i + 0.5) / n), a = i * 2.399963229728653 + turn; return [r * Math.cos(a), r * Math.sin(a)]; };

const QUAD_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export function createStudio(canvas, W = 1080, H = 1920) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const rt = (type, w = W, h = H, depth = false) => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const sample = rt(THREE.HalfFloatType, W, H, true), accum = rt(THREE.FloatType), uiAccum = rt(THREE.FloatType);
  const blurA = rt(THREE.HalfFloatType, W / 4, H / 4), blurB = rt(THREE.HalfFloatType, W / 4, H / 4);
  // the first exposure sits at the middle of the lens: keep its depth to size the gap-filling blur
  const first = rt(THREE.HalfFloatType, W, H, true); first.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
  const filled = rt(THREE.HalfFloatType);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadGeo = new THREE.PlaneGeometry(2, 2);
  const pass = (frag, uniforms, extra = {}) => { const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...extra }); s.add(new THREE.Mesh(quadGeo, m)); return { s, m }; };

  const add = pass(`varying vec2 vUv; uniform sampler2D t; uniform float w; void main(){ gl_FragColor = texture2D(t, vUv) * w; }`,
    { t: { value: sample.texture }, w: { value: 1 } },
    { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
  const blur = pass(`varying vec2 vUv; uniform sampler2D t; uniform vec2 dir;
    void main(){ float a = 0.0, s = 0.0; for (int i = -8; i <= 8; i++) { float w = exp(-float(i*i) / 24.0); a += texture2D(t, vUv + dir * float(i)).a * w; s += w; } gl_FragColor = vec4(0.0, 0.0, 0.0, a / s); }`,
    { t: { value: null }, dir: { value: new THREE.Vector2() } });
  const grade = pass(`
    varying vec2 vUv; uniform sampler2D tBase, tUI, tShadow; uniform float exposure, vignette, grain, seed, hasUI, warmth;
    vec3 neutral(vec3 c) { // Khronos PBR Neutral
      const float start = 0.76, desat = 0.15;
      float x = min(c.r, min(c.g, c.b)); float off = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= off;
      float peak = max(c.r, max(c.g, c.b)); if (peak < start) return c;
      float d = 1.0 - start; float np = 1.0 - d * d / (peak + d - start); c *= np / peak;
      float g = 1.0 - 1.0 / (desat * (peak - np) + 1.0); return mix(c, vec3(np), g);
    }
    vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
    void main() {
      vec3 c = srgb(neutral(texture2D(tBase, vUv).rgb * exposure));
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 1.07);
      c *= mix(vec3(1.0), vec3(1.035, 1.0, 0.955), warmth);
      vec2 q = (vUv - vec2(0.5, 0.52)) * vec2(0.9, 0.75);
      c *= 1.0 - vignette * smoothstep(0.18, 0.62, length(q));
      if (hasUI > 0.5) {
        c *= 1.0 - 0.34 * texture2D(tShadow, vUv + vec2(-0.008, 0.0085)).a;
        vec4 u = texture2D(tUI, vUv);
        if (u.a > 0.0005) c = mix(c, srgb(neutral(u.rgb / u.a)), clamp(u.a, 0.0, 1.0));
      }
      c += (hash(gl_FragCoord.xy) - 0.5) * grain;
      gl_FragColor = vec4(c, 1.0);
    }`,
    { tBase: { value: filled.texture }, tUI: { value: uiAccum.texture }, tShadow: { value: blurB.texture }, exposure: { value: 1 }, vignette: { value: 0.34 }, grain: { value: 0.022 }, seed: { value: 0 }, hasUI: { value: 0 }, warmth: { value: 1 } });

  // out-of-focus areas built from N discrete lens positions show ghost grids; blur each pixel by the gap between them
  const fill = pass(`
    varying vec2 vUv; uniform sampler2D t, tDepth; uniform mat4 projInv; uniform vec3 n; uniform float d, aperture, pxPerUnit, gap; uniform vec2 texel;
    float radius(vec2 uv) {
      vec4 p = projInv * vec4(uv * 2.0 - 1.0, texture2D(tDepth, uv).r * 2.0 - 1.0, 1.0); p.xyz /= p.w;
      float coc = aperture * abs(1.0 - dot(n, p.xyz) / d) / max(0.1, -p.z) * pxPerUnit;
      return clamp(coc * gap, 0.0, 9.0);
    }
    void main() {
      float r = radius(vUv);
      for (int k = 0; k < 4; k++) { float a = float(k) * 1.5708 + 0.4; r = min(r, radius(vUv + vec2(cos(a), sin(a)) * r * texel) + 0.5); }
      if (r < 0.7) { gl_FragColor = texture2D(t, vUv); return; }
      vec4 sum = texture2D(t, vUv); float w = 1.0;
      for (int i = 0; i < 20; i++) {
        float f = sqrt((float(i) + 0.5) / 20.0), a = float(i) * 2.39996;
        sum += texture2D(t, vUv + vec2(cos(a), sin(a)) * f * r * texel); w += 1.0;
      }
      gl_FragColor = sum / w;
    }`,
    { t: { value: accum.texture }, tDepth: { value: first.depthTexture }, projInv: { value: new THREE.Matrix4() }, n: { value: new THREE.Vector3() }, d: { value: 1 }, aperture: { value: 0 }, pxPerUnit: { value: 1 }, gap: { value: 0.3 }, texel: { value: new THREE.Vector2(1 / W, 1 / H) } });

  const clearTo = (target) => { renderer.setRenderTarget(target); renderer.setClearColor(0x000000, 0); renderer.clear(true, true, false); };

  // world: { scene, camera, key, sky, focus: Vector3, aperture, keyDir, keySoft, tilt }
  function expose(world, target, N, lens) {
    const { scene, camera, key, sky } = world;
    clearTo(target);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    const P = camera.projectionMatrix.clone(), M = new THREE.Matrix4(), J = new THREE.Matrix4();
    // focus plane in camera space: through the focus point, facing the camera horizontally (tilt = 1) or parallel to the film (tilt = 0)
    const fCam = (world.focus ?? new THREE.Vector3()).clone().applyMatrix4(camera.matrixWorldInverse);
    const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
    const horiz = fwd.clone().setY(0).normalize();
    const nW = fwd.clone().lerp(horiz, world.tilt ?? 0.75).normalize();
    const n = nW.transformDirection(camera.matrixWorldInverse);
    const d = n.dot(fCam);
    const keyBase = world.keyDir.clone().normalize(), t1 = new THREE.Vector3(0, 1, 0).cross(keyBase).normalize(), t2 = keyBase.clone().cross(t1);
    const R = world.shadowRadius ?? 12, tgt = world.shadowCenter ?? new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const [lx, ly] = disk(i, N), ap = lens ? world.aperture ?? 0 : 0, ex = lx * ap, ey = ly * ap;
      // M: p' = p - e (1 - (n.p)/d)  keeps every point of the focus plane fixed on screen while the lens moves
      M.set(1 + (ex * n.x) / d, (ex * n.y) / d, (ex * n.z) / d, -ex,
            (ey * n.x) / d, 1 + (ey * n.y) / d, (ey * n.z) / d, -ey,
            0, 0, 1, 0,
            0, 0, 0, 1);
      J.makeTranslation(((halton(i + 1, 2) - 0.5) * 2) / W, ((halton(i + 1, 3) - 0.5) * 2) / H, 0);
      camera.projectionMatrix.copy(J).multiply(P).multiply(M);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      if (key) {
        const [kx, ky] = disk((i * 17) % N, N, 1.7), soft = world.keySoft ?? 0.09;
        const dir = keyBase.clone().addScaledVector(t1, kx * soft).addScaledVector(t2, ky * soft).normalize();
        key.position.copy(tgt).addScaledVector(dir, R * 3); key.target.position.copy(tgt); key.target.updateMatrixWorld();
      }
      if (sky) { // cosine-weighted hemisphere, slightly lifted off the horizon
        const u = halton(i + 1, 5), v = halton(i + 1, 7), r = Math.sqrt(u) * 0.94, th = v * Math.PI * 2;
        const dir = new THREE.Vector3(r * Math.cos(th), Math.sqrt(1 - r * r), r * Math.sin(th));
        sky.position.copy(tgt).addScaledVector(dir, R * 3); sky.target.position.copy(tgt); sky.target.updateMatrixWorld();
      }
      const into = lens && i === 0 ? first : sample;
      renderer.setRenderTarget(into); renderer.setClearColor(0x000000, 0); renderer.clear(true, true, false);
      renderer.render(scene, camera);
      add.m.uniforms.t.value = into.texture;
      add.m.uniforms.w.value = 1 / N;
      renderer.setRenderTarget(target); renderer.autoClear = false; renderer.render(add.s, quadCam); renderer.autoClear = true;
    }
    camera.projectionMatrix.copy(P); camera.projectionMatrixInverse.copy(P).invert();
    if (lens) {
      const u = fill.m.uniforms;
      u.projInv.value.copy(camera.projectionMatrixInverse); u.n.value.copy(n); u.d.value = d; u.aperture.value = world.aperture ?? 0;
      u.pxPerUnit.value = (P.elements[5] * H) / 2; u.gap.value = 1.7 / Math.sqrt(N);
      renderer.setRenderTarget(filled); renderer.render(fill.s, quadCam);
    }
  }

  return {
    renderer, W, H,
    render(world, ui, o = {}) {
      expose(world, accum, o.samples ?? 40, true);
      grade.m.uniforms.hasUI.value = ui ? 1 : 0;
      if (ui) {
        expose(ui, uiAccum, o.uiSamples ?? 12, false);
        blur.m.uniforms.t.value = uiAccum.texture; blur.m.uniforms.dir.value.set(2.2 / W, 0);
        renderer.setRenderTarget(blurA); renderer.render(blur.s, quadCam);
        blur.m.uniforms.t.value = blurA.texture; blur.m.uniforms.dir.value.set(0, 2.2 / H);
        renderer.setRenderTarget(blurB); renderer.render(blur.s, quadCam);
      }
      grade.m.uniforms.exposure.value = world.exposure ?? 1;
      grade.m.uniforms.vignette.value = world.vignette ?? 0.3;
      grade.m.uniforms.seed.value = (o.grainSeed ?? 0) % 97;
      renderer.setRenderTarget(null); renderer.render(grade.s, quadCam);
    },
  };
}

// standard warm studio rig; returns a world object the studio can expose
export function studioWorld(o = {}) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(o.fov ?? 26, 1080 / 1920, 0.5, 400);
  const R = o.shadowRadius ?? 12, map = o.mapSize ?? 2048;
  const dl = (color, intensity, softR) => {
    const l = new THREE.DirectionalLight(color, intensity);
    l.castShadow = true; l.shadow.mapSize.set(map, map);
    Object.assign(l.shadow.camera, { left: -softR, right: softR, top: softR, bottom: -softR, near: 0.5, far: softR * 7 });
    l.shadow.bias = -0.0004; l.shadow.normalBias = softR * 0.0022;
    scene.add(l, l.target); return l;
  };
  const key = dl(o.keyColor ?? 0xffdcb4, o.keyI ?? 2.5, R);
  const sky = dl(o.skyColor ?? 0xdfe9ff, o.skyI ?? 1.15, R);
  const hemi = new THREE.HemisphereLight(0xfff0dc, 0x9a6b4c, o.hemiI ?? 0.55); scene.add(hemi);
  const rim = new THREE.DirectionalLight(0xffc89a, o.rimI ?? 0.7); rim.position.set(6, 5, -8); scene.add(rim);
  return { scene, camera, key, sky, hemi, rim, keyDir: new THREE.Vector3(...(o.keyDir ?? [-0.62, 0.72, 0.42])), keySoft: o.keySoft ?? 0.11, shadowRadius: R, shadowCenter: new THREE.Vector3(), focus: new THREE.Vector3(), aperture: o.aperture ?? 0.2, tilt: o.tilt ?? 0.75, exposure: o.exposure ?? 1.2, vignette: 0.28 };
}

// title layer: 1 unit = 1 output pixel, origin bottom-left (use uiY() to place from the top)
export const uiY = (pxFromTop) => 1920 - pxFromTop;
export function uiWorld() {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1080, 1920, 0, 1, 5000);
  camera.position.set(0, 0, 2000);
  const key = new THREE.DirectionalLight(0xfff0dc, 2.75); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -1200, right: 1200, top: 1200, bottom: -1200, near: 10, far: 8000 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 2;
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb59a86, 1.85);
  scene.add(key, key.target, hemi);
  return { scene, camera, key, sky: null, keyDir: new THREE.Vector3(-0.45, 0.62, 0.64), keySoft: 0.16, shadowRadius: 1300, shadowCenter: new THREE.Vector3(540, 960, 0), focus: new THREE.Vector3(540, 960, 0), aperture: 0, tilt: 0 };
}
