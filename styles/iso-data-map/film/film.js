// film.js: the example story of the iso-data-map style ("Post the street, not just the house"). Rewrite this per topic.
// window.setT(t) draws one frame, deterministic, no wall clock. The reusable parts are in engine.js (camera, overlay, easing) and world.js (the map).
// Cue times below are seconds of the example narration (voice/timeline.json). For your own script: node render.mjs stills ... and move them.
import { THREE, PAL, buildWorld, makeStage, slabTower, rng, cloud, slideCard, dashedRoute, box } from "./world.js";
import { clamp, lerp, sstep, eio, eio5, eout, eoutBack, eoutBounce, win, createCues, createCamera, createOverlay } from "./engine.js";
const W = 1080, H = 1920, V3 = THREE.Vector3;
const TL = await (await fetch("../voice/timeline.json")).json();
const S = {}, E = {}; TL.lines.forEach((l) => { S[l.id] = l.start; E[l.id] = l.end; });
const DUR = TL.duration;
const wt = (id, f) => S[id] + (E[id] - S[id]) * f;                 // a point inside a phrase (estimate by fraction)

const { CUES, cue } = createCues();

// ---------- stage ----------
const { renderer, scene, sun } = makeStage(document.getElementById("gl"), W, H);
const hemi = scene.children.find((o) => o.isHemisphereLight);
const fill = scene.children.find((o) => o.isDirectionalLight && o !== sun);
const world = buildWorld(scene, 11);
const hero = world.hero, heroDoor = hero.door.clone();
(() => { const s = document.getElementById("lattice"); let h = ""; for (let y = -40; y < 1960; y += 56) for (let x = -40; x < 1120; x += 64) { const o = ((y / 56) % 2) * 32; h += `<circle cx="${x + o}" cy="${y}" r="2.2" fill="#6FA3C4"/>`; } s.innerHTML = h; })();
const bgNight = document.getElementById("bgNight"), bgDay = document.getElementById("bgDay"), lattice = document.getElementById("lattice");
const ov = document.getElementById("ov");

// ---------- the world pieces animated over time ----------
// (a) houses that sink so a data plaza can rise
const th = Math.PI / 4, cth = Math.cos(th), sth = Math.sin(th);
const bandObjs = [];
world.group.children.forEach((o) => { if (o.isGroup && !o.userData.car && o !== world.ext) { const p = o.position, lx = p.x * cth - p.z * sth, lz = p.x * sth + p.z * cth; if (Math.abs(lx) < 11 && Math.abs(lz) < 4.6) bandObjs.push({ o, r: rng(Math.floor(p.x * 31 + p.z * 17 + 400))() }); } });
const plaza = new THREE.Group(); scene.add(plaza); plaza.rotation.y = th;
const plazaMat = new THREE.MeshLambertMaterial({ color: "#8FA6B8" });
const plazaSlab = box(19, 0.16, 7.4, plazaMat, 0, 0, 0, plaza);
const tickMat = new THREE.MeshLambertMaterial({ color: "#2C3B4C" });
for (let i = 0; i <= 36; i++) box(i % 4 === 0 ? 0.07 : 0.04, 0.02, i % 4 === 0 ? 0.5 : 0.28, tickMat, -9 + i * 0.5, 0.17, 3.2, plaza);
plaza.scale.y = 0.0001; plaza.visible = false;

// (b) slab towers (59 / 46 / 36): every slab is its own mesh so it can pop in on time
const U = 0.2, TOW = [
  { v: 59, col: "#FFB224", x: -5.0, g0: 9.0, g1: 10.15, cap: 10.45 },
  { v: 46, col: "#25C2B0", x: 0.0, g0: 13.35, g1: 14.85, cap: 15.15 },
  { v: 36, col: "#7FA6C8", x: 5.0, g0: 16.25, g1: 17.7, cap: 17.95 },
];
TOW.forEach((tw) => {
  const c = new THREE.Color(tw.col); tw.slabs = [];
  for (let i = 0; i < tw.v; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(3.0, U * 0.86, 3.0), new THREE.MeshLambertMaterial({ color: c.clone().multiplyScalar(i % 2 ? 0.8 : 1), emissive: c.clone().multiplyScalar(0.42) }));
    m.castShadow = true; m.receiveShadow = true; m.visible = false; m.position.set(tw.x, 0.16 + i * U + U * 0.43, -0.2); plaza.add(m); tw.slabs.push(m);
    const f = i / tw.v; tw.slabs[i].userData.t = tw.g0 + (tw.g1 - tw.g0) * (1 - Math.pow(1 - f, 1.5));   // slabs come faster and faster (a riser)
  }
  tw.capMesh = new THREE.Mesh(new THREE.BoxGeometry(3.14, 0.1, 3.14), new THREE.MeshBasicMaterial({ color: c.clone().lerp(new THREE.Color("#ffffff"), 0.5) }));
  tw.capMesh.visible = false; plaza.add(tw.capMesh);
  for (let i = 0; i < tw.v; i += 5) cue(tw.slabs[i].userData.t, "tick", { n: i });
  cue(tw.cap, tw.v === 59 ? "bang" : "cap", { v: tw.v });
});
cue(10.15 + 0.02, "hold"); // marks the frozen beat before the 59 cap (silence in the foley)

// (c) hero ring, route, walker, park route, slides, day clouds
const mkRing = (x, z, rad, color, op) => { const g = new THREE.Group(); g.position.set(x, 0.12, z); const r = new THREE.Mesh(new THREE.RingGeometry(rad * 0.7, rad, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false })); r.rotation.x = -Math.PI / 2; g.add(r); const f = new THREE.Mesh(new THREE.CircleGeometry(rad * 0.7, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op * 0.35, side: THREE.DoubleSide, depthWrite: false })); f.rotation.x = -Math.PI / 2; f.position.y = -0.01; g.add(f); g.userData.op = op; g.userData.mats = [r.material, f.material]; scene.add(g); return g; };
const heroRing = mkRing(heroDoor.x + 0.4, heroDoor.z, 2.3, "#FFB224", 0.8);
const shopRing = mkRing(-4.6, -10.9, 2.0, "#25C2B0", 0.65); shopRing.visible = false;
const parkRing = mkRing(7.6, 12.2, 3.0, "#25C2B0", 0.5); parkRing.visible = false;
const rpts = [new V3(heroDoor.x + 0.1, 0, heroDoor.z), new V3(2.15, 0, heroDoor.z), new V3(2.15, 0, -8.2), new V3(-0.2, 0, -9.0), new V3(-2.3, 0, -10.3), new V3(-3.1, 0, -10.9)];
const route = dashedRoute(rpts, "#FFB224", scene, 0.16, 0.26);
const routeLen = []; let acc = 0; routeLen.push(0); for (let i = 1; i < rpts.length; i++) { acc += rpts[i].distanceTo(rpts[i - 1]); routeLen.push(acc); }
const alongRoute = (pts, lens, d) => { d = clamp(d, 0, lens[lens.length - 1]); for (let i = 1; i < lens.length; i++) if (d <= lens[i]) { const k = (d - lens[i - 1]) / (lens[i] - lens[i - 1]); return pts[i - 1].clone().lerp(pts[i], k); } return pts[pts.length - 1].clone(); };
const R0 = 23.95, R1 = 25.75;
route.children.forEach((c, i) => { c.userData.i = i / Math.max(1, route.children.length - 1); c.visible = false; });
const walker = new THREE.Group(); { const m = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), new THREE.MeshBasicMaterial({ color: "#FFB224" })); m.position.y = 0.9; walker.add(m); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), new THREE.MeshBasicMaterial({ color: "#FFB224" })); st.position.y = 0.45; walker.add(st); const b = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), new THREE.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.9 })); b.rotation.x = -Math.PI / 2; b.position.y = 0.18; walker.add(b); walker.visible = false; scene.add(walker); }
for (let k = 0; k < 10; k++) cue(R0 + 0.15 + k * 0.17, "step");
const ppts = [new V3(6.0, 0, 9.9), new V3(2.15, 0, 9.9), new V3(2.15, 0, 4.0), new V3(2.15, 0, -3.6)];
const pRoute = dashedRoute(ppts, "#25C2B0", scene, 0.16, 0.26); const P0 = 43.55, P1 = 45.1;
pRoute.children.forEach((c, i) => { c.userData.i = i / Math.max(1, pRoute.children.length - 1); c.visible = false; });
const slides = [];
{
  const c = new V3(0.6, 4.4, 6.6), r = new V3(1, 0, -1).multiplyScalar(2.95);
  ["park", "cafe", "trail"].forEach((k, i) => { const g = slideCard(k, scene, 0, 0, 0, Math.PI / 4, 1.8); g.visible = false; g.userData = { i, c, r, t0: 38.35 + i * 0.5 }; slides.push(g); cue(38.35 + i * 0.5, "flap"); });
  cue(41.9, "swipe"); cue(43.5, "swipe");
}
const dayClouds = [cloud(30, 10, -26, 3, scene), cloud(-24, 15, -34, 3.2, scene)];
const lanecars = []; world.group.traverse((o) => { if (o.userData.car) lanecars.push(o); });
const houses = world.houses.map((h) => h.group);

// ---------- camera: one continuous move through the story (see engine.js for kIso / kPos) ----------
const { cam, kIso, kPos, camAt, applyCam, project: P, speedAt } = createCamera(W, H);
const { mk, sty, inout, mkPin, updatePins } = createOverlay(ov, P);
kIso(0.0, { view: 23, tgt: [0, 0, -1], sh: [0, 600] });
kIso(8.3, { view: 21.5, tgt: [0.6, 0, -2.2], sh: [0, 560], ease: eio });
kIso(9.8, { view: 22, el: 36, tgt: [0, 4.2, 0], sh: [0, 330], ease: eio5 });
kIso(18.7, { view: 21, az: 53, el: 36, tgt: [0, 4.2, 0], sh: [0, 330], ease: (x) => x });
kIso(20.3, { view: 26, el: 40, tgt: [0, 0, -3], sh: [0, 420], ease: eio });
kIso(22.8, { view: 25.2, el: 40, tgt: [0, 0, -3.2], sh: [0, 420], ease: (x) => x });
kIso(23.9, { view: 17, el: 42, tgt: [0.2, 0, -7.4], sh: [0, 330], ease: eio5 });
kIso(29.2, { view: 15.8, el: 42, tgt: [-0.6, 0, -8.2], sh: [0, 330], ease: (x) => x });
kPos(30.7, { pos: [0.4, 1.9, 8.5], tgt: [2.4, 1.0, -8], sh: [0, 60], ease: eio5 });
kPos(36.5, { pos: [1.1, 1.5, 1.0], tgt: [3.9, 1.15, -3.8], sh: [0, 60], ease: (x) => x * x * (3 - 2 * x) });
kIso(38.0, { view: 18, el: 36, tgt: [0.6, 2.2, 6.6], sh: [0, 250], ease: eio5 });
kIso(45.3, { view: 16.6, az: 42, el: 36, tgt: [0.6, 2.2, 6.6], sh: [0, 250], ease: (x) => x });
kIso(46.4, { view: 24, el: 42, tgt: [0, 0, -1], sh: [0, 430], ease: eio5 });
kIso(50.4, { view: 23.2, az: 46, el: 42, tgt: [0, 0, -1], sh: [0, 440], ease: eio });
kIso(52.0, { view: 28, az: 49, el: 40, tgt: [0, 0, -1], sh: [0, 470], ease: eio });
kIso(54.8, { view: 27, az: 62, el: 37, tgt: [0, -1, -1], sh: [0, 480], ease: eio });
kIso(DUR + 1, { view: 27.4, az: 62.5, el: 37, tgt: [0, -1, -1], sh: [0, 480], ease: (x) => x });
cue(29.45, "whoosh", { len: 1.4 }); cue(36.45, "whoosh", { len: 1.5 }); cue(45.45, "whoosh", { len: 1.1 }); cue(8.35, "whoosh", { len: 1.3 }); cue(18.8, "whoosh", { len: 1.5 }); cue(22.75, "whoosh", { len: 1.0 }); cue(52.2, "whoosh", { len: 2.4 });
// ---------- overlay elements (text blocks, chips, cards) ----------
const hookBlock = mk(`<div class="mono" style="font-size:24px;color:#8FB3CC">Recent U.S. home buyers</div>
  <div class="big amber" style="font-size:310px;margin-top:4px;margin-left:-10px;text-shadow:0 14px 50px rgba(255,178,36,.35)">59<span style="font-size:190px;letter-spacing:0">%</span></div>
  <div style="font-weight:800;font-size:43px;line-height:1.08;letter-spacing:-.02em;margin-top:6px;width:860px">named &ldquo;quality of the <span class="amber">neighborhood</span>&rdquo; as a factor in choosing where to live.</div>`, "left:110px;top:298px;width:860px");
const hookPill = mk(`<span class="pill" style="background:#FFB224;color:#0A1A2A;font-size:42px;letter-spacing:-.02em;padding:14px 26px;box-shadow:0 18px 50px rgba(0,0,0,.45)">Post the street, not just the house.</span>`, "left:110px;top:752px;transform-origin:20% 50%");
const hookSrc = mk(`<div class="srcchip mono">Source: NAR, 2026 Profile of Home Buyers and Sellers, Exhibit 2-7 &middot; recent U.S. buyers</div>`, "left:110px;top:1172px;width:860px");
const barsTitle = mk(`<div class="mono" style="font-size:24px;color:#8FB3CC">Factors in choosing a neighborhood</div><div class="big" style="margin-top:12px;font-size:92px;line-height:.95;width:860px">Quality <span class="amber">comes first.</span></div>`, "left:110px;top:300px;width:860px");
const rowHTML = (c, name, v, id) => `<div id="${id}" style="display:flex;align-items:center;gap:18px;padding:5px 12px;border-radius:14px;margin:0 -12px"><span style="width:28px;height:28px;border-radius:8px;background:${c};flex:none"></span><span style="font-weight:700;font-size:31px;flex:1">${name}</span><span style="font-weight:800;font-size:38px;color:${c}">${v}%</span></div>`;
const legend = mk(`${rowHTML("#FFB224", "Quality of the neighborhood", 59, "r59")}${rowHTML("#25C2B0", "Convenient to friends/family", 46, "r46")}${rowHTML("#7FA6C8", "Overall affordability of homes", 36, "r36")}<div class="mono" style="font-size:17px;color:#8FB3CC;margin-top:6px">Each slab = 1 point &middot; NAR 2026 Profile, Exhibit 2-7 &middot; U.S. buyers</div>`, "left:110px;top:470px;width:860px;padding:16px 32px 14px;border-radius:28px;background:linear-gradient(180deg,rgba(18,48,72,.95),rgba(10,28,44,.95));border:2px solid rgba(160,205,235,.28);box-shadow:0 24px 60px rgba(0,0,0,.45)");
const towerNums = TOW.map((tw, i) => mk(`${tw.v}%`, `width:${i ? 190 : 250}px;text-align:center;font-weight:800;font-size:${i ? 68 : 92}px;letter-spacing:-.04em;color:${tw.col};text-shadow:0 6px 30px rgba(0,0,0,.55);background:rgba(6,16,28,.72);border-radius:20px;padding:4px 0`));
const threeBlock = mk(`<div class="big amber" style="font-size:300px;margin-left:-8px">3</div><div style="font-weight:800;font-size:64px;letter-spacing:-.03em;line-height:1;margin-top:6px">ways to show<br>the street.</div>`, "left:110px;top:300px;width:860px");
const stepBlock = (n, l1, l2, size, dark = false) => mk(`<span class="pill" style="background:${dark ? "#0A1A2A" : "#FFB224"};color:${dark ? "#FFB224" : "#0A1A2A"};font-size:28px;padding:10px 22px">STEP ${n} OF 3</span><div class="big" style="font-size:${size}px;margin-top:20px;line-height:.92;color:${dark ? "#0A1A2A" : "#fff"}">${l1}<br><span style="color:${dark ? "#fff" : "#FFB224"};${dark ? "text-shadow:0 6px 40px rgba(10,26,42,.5)" : ""}">${l2}</span></div>`, "left:110px;top:300px;width:860px");
const step1 = stepBlock(1, "Post the", "walk.", 118), step2 = stepBlock(2, "A street-level", "reel.", 106, true), step3 = stepBlock(3, "A neighborhood", "carousel.", 100);
const exNote = mk(`An example route on a drawn map`, "left:400px;top:318px;font-size:19px;color:#8FB3CC;font-family:SpaceMono;font-weight:700;letter-spacing:.09em;text-transform:uppercase");
const chipHTML = (t, v, s, col) => `<div class="big" style="font-size:112px;color:${col};letter-spacing:-.04em;flex:none">${v}</div><div><div style="font-family:SpaceMono;font-weight:700;font-size:22px;letter-spacing:.1em;text-transform:uppercase;color:#BFE3FA">${t}</div><div style="font-size:31px;color:#fff;font-weight:700;line-height:1.15;margin-top:8px">${s}</div></div>`;
const chipCss = (top) => `left:110px;top:${top}px;width:860px;height:170px;padding:22px 34px;display:flex;align-items:center;gap:30px;border-radius:28px;background:linear-gradient(180deg,rgba(18,48,72,.96),rgba(10,28,44,.96));border:2px solid rgba(160,205,235,.28);box-shadow:0 24px 60px rgba(0,0,0,.45)`;
const chip28 = mk(chipHTML("Design of neighborhood", "28%", "named it a factor when choosing the neighborhood", "#FFB224"), chipCss(1075));
const chip22 = mk(chipHTML("Convenient to parks/recreational facilities", "22%", "One slide for each place a buyer can walk to", "#25C2B0"), chipCss(600));
const distTag = mk(`<div class="mono" style="font-size:22px;color:#BFE3FA">Real distance</div><div style="font-weight:700;font-size:30px">from public sources</div>`, "padding:12px 20px;border-radius:16px;background:rgba(8,22,36,.92);border:1.5px solid rgba(160,205,235,.3)");
// the brand card: replace the drawn logo square, the one-line offer and the address with yours (kept generic here)
const brandCard = mk(`<div style="display:flex;align-items:center;gap:26px"><div style="width:170px;height:170px;border-radius:30px;background:#fff;display:flex;align-items:center;justify-content:center;flex:none;box-shadow:0 10px 30px rgba(0,0,0,.35)"><div class="mono" style="color:#0A1A2A;font-size:30px;letter-spacing:.12em">LOGO</div></div>
  <div><div style="font-weight:800;font-size:38px;line-height:1.1;letter-spacing:-.02em">Reels, videos and carousels from your listing photos.</div></div></div>
  <div style="display:flex;align-items:baseline;justify-content:space-between;margin-top:18px"><span id="film0" style="font-weight:800;font-size:58px;letter-spacing:-.02em;color:#fff">Your promise here.</span><span class="mono" style="font-size:19px;color:#8FB3CC">yourbrand.example</span></div>`,
  "left:110px;top:880px;width:860px;padding:28px 34px;border-radius:28px;background:linear-gradient(180deg,rgba(18,48,72,.96),rgba(10,28,44,.96));border:2px solid rgba(160,205,235,.28);box-shadow:0 24px 60px rgba(0,0,0,.45)");
const promiseEl = brandCard.querySelector("#film0");
const closeBlock = mk(`<div class="mono" style="font-size:24px;color:#8FB3CC">Recent U.S. home buyers</div><div class="big amber" style="font-size:230px;margin-top:4px;margin-left:-8px;text-shadow:0 14px 50px rgba(255,178,36,.35)">59<span style="font-size:140px;letter-spacing:0">%</span></div><div style="font-weight:800;font-size:52px;line-height:1.06;letter-spacing:-.02em;margin-top:4px;width:860px">said neighborhood quality mattered.</div>`, "left:110px;top:298px;width:860px");
const closePill = mk(`<span class="pill" style="background:#FFB224;color:#0A1A2A;font-size:56px;letter-spacing:-.02em;padding:16px 30px;box-shadow:0 18px 50px rgba(0,0,0,.45)">Show them the street.</span>`, "left:110px;top:700px;transform-origin:20% 50%");
const closeSrc = mk(`<div class="srcchip mono">Source: NAR, 2026 Profile of Home Buyers and Sellers, Exhibit 2-7 &middot; recent U.S. buyers</div>`, "left:110px;top:1172px;width:860px");

// pins: dots on the map with a leader line and a label chip (engine.js mkPin)
const pinHouse = mkPin({ wp: [heroDoor.x, 1.9, heroDoor.z], dx: 100, dy: -70, t: "The house", s: "what you posted", w: 290, t0: 1.0, t1: 8.4 });
const pinStreet = mkPin({ wp: [0, 0.1, 1.2], dx: -100, dy: 90, t: "The street", s: "what buyers choose", w: 330, align: "right", color: "#FFB224", t0: 2.6, t1: 8.4 });
const pinShop = mkPin({ wp: [-4.6, 2.0, -10.9], dx: -60, dy: -40, t: "Convenient to shopping", v: "30%", vcol: "#25C2B0", w: 440, align: "right", t0: wt("p07", 0.05), t1: 29.7 });
const pinDoor = mkPin({ wp: [heroDoor.x, 1.5, heroDoor.z], dx: -190, dy: 110, t: "Front door", s: "start here", w: 270, align: "right", t0: 23.9, t1: 29.7 });
const pinW1 = mkPin({ wp: [heroDoor.x, 1.5, heroDoor.z], dx: 90, dy: 80, t: "The walk", w: 250, t0: 20.5, t1: 22.9, num: 1 });
const pinW2 = mkPin({ wp: [0, 0.1, -1.0], dx: -120, dy: 120, t: "The reel", w: 250, align: "right", t0: 21.3, t1: 22.9, num: 2 });
const pinW3 = mkPin({ wp: [7.6, 1.0, 12.2], dx: -70, dy: -90, t: "The carousel", w: 300, align: "right", t0: 21.9, t1: 22.9, num: 3 });
[1.0, 2.6, 20.5, 21.3, 21.9, 23.9, wt("p07", 0.05)].forEach((t) => cue(t, "pin"));

// chips and card cues
[[wt("p07", 0.0), "chip"], [33.65, "chip"], [41.05, "chip"], [45.8, "card"], [9.3, "chip"], [19.3, "chip"], [23.35, "chip"], [30.3, "chip"], [37.25, "chip"], [50.7, "chip"], [52.95, "pill"]].forEach(([t, k]) => cue(t, k));
cue(6.24, "hit");  // the pill stamps on "So post the street": bang 1 is the 59% frame; this is a small hit
// closing windows: bang 3
const WIN0 = 53.04;
cue(WIN0, "bang3"); cue(8.55, "thud"); cue(9.05, "thud"); cue(19.0, "thud"); cue(19.45, "thud"); cue(52.5, "thud");
for (let k = 0; k < 6; k++) cue(WIN0 + 0.12 + k * 0.1, "light");

// ---------- time -> state ----------
const heroZ = heroDoor.z;
function setT(t) {
  // camera
  const c = camAt(t); applyCam(c, t);
  const speed = speedAt(t, c);   // 0..1: how fast the camera moves
  document.getElementById("gl").style.filter = `blur(${(speed * 9).toFixed(2)}px)`;
  // street/day look: factor from fov
  const sf = sstep((c.fov - 14) / 30);
  bgDay.style.opacity = sf; bgNight.style.opacity = 1 - sf; lattice.style.opacity = 0.35 * (1 - sf);
  scene.fog = sf > 0.02 ? new THREE.Fog("#BCDCEF", c.vh / (2 * Math.tan(c.fov * Math.PI / 360)) * (0.6 + 4 * (1 - sf)), c.vh / (2 * Math.tan(c.fov * Math.PI / 360)) * (2.6 + 8 * (1 - sf))) : null;
  dayClouds.forEach((q) => (q.visible = sf > 0.5));
  document.getElementById("scrim").style.opacity = 1 - sf;
  // lights: dusk at the close
  const night = sstep(win(t, 51.8, 53.6));
  sun.intensity = lerp(2.05, 0.75, night); hemi.intensity = lerp(1.05, 0.55, night); fill.intensity = lerp(0.75, 0.35, night);
  sun.color.set(night > 0.5 ? "#FFD9B0" : "#FFF1D6");
  // street camera hides lane cars
  const inStreet = t > 29.6 && t < 37.4; lanecars.forEach((o) => { o.visible = !(inStreet && Math.abs(o.position.x) < 2.2 && o.position.z > -7); });
  // extension ground sinks in the pull-out so the diorama edge shows
  const sink = eio(win(t, 52.4, 54.4)); world.ext.position.y = -sink * 7; world.ext.visible = sink < 0.999;
  // band houses sink / return around the data plaza
  const down = (t < 14 ? 1 : 0);
  bandObjs.forEach((b) => { const pd = down ? eio(win(t, 8.3 + b.r * 0.5, 8.9 + b.r * 0.5)) : 1 - eio(win(t, 19.0 + b.r * 0.5, 19.6 + b.r * 0.5)); b.o.position.y = -pd * 2.4; b.o.visible = pd < 0.999; });
  // plaza + towers
  const pUp = down ? eoutBack(win(t, 8.7, 9.35), 1.2) : 1 - eio(win(t, 18.9, 19.5));
  plaza.visible = t > 8.65 && t < 19.6; plaza.scale.y = Math.max(0.0001, pUp);
  TOW.forEach((tw, ti) => {
    const grow = t > tw.g0 - 0.2 && t < 19.6, sinkP = eio(win(t, 18.7, 19.3));
    tw.slabs.forEach((m, i) => {
      const age = t - m.userData.t, vis = age > 0 && sinkP < 1 - i / tw.v * 0.9 + 0.001 && t < 19.6;
      m.visible = vis; if (vis) { const k = eoutBack(win(age, 0, 0.14), 2.2); m.scale.y = Math.max(0.01, 0.35 + 0.65 * k); m.position.y = 0.16 + i * U + U * 0.43 - (1 - sinkP) * 0 - sinkP * (i * U * 0.6); }
    });
    const capAge = t - tw.cap, top = 0.16 + tw.v * U - sinkP * tw.v * U * 0.6;
    tw.capMesh.visible = capAge > -0.0 && t < 19.6; const drop = 1 - eoutBounce(win(capAge, 0, 0.5)); tw.capMesh.position.set(tw.x, top + 0.05 + drop * 2.6, -0.2);
    // number rides the top
    const el = towerNums[ti]; plaza.updateMatrixWorld(true);
    const wp = new V3(tw.x, top + 0.9 + drop * 2.6, -0.2).applyMatrix4(plaza.matrixWorld); const [px, py] = P(wp.x, wp.y, wp.z);
    const a = capAge > -0.05 && t < 18.8 ? eoutBack(win(capAge, -0.0, 0.3), 2.5) : 0;
    el.style.left = px - (ti ? 95 : 125) + "px"; el.style.top = py - 70 + "px"; sty(el, { a: clamp(a * 1.2) * (1 - win(t, 18.5, 18.9)), s: 0.8 + 0.25 * a });
  });
  // legend rows light with each cap
  [["r59", 10.45], ["r46", 15.15], ["r36", 17.95]].forEach(([id, ct]) => { const e = document.getElementById(id); const a = clamp(win(t, ct, ct + 0.3)) * (1 - win(t, ct + 1.4, ct + 1.8) * (id === "r36" ? 0 : 1)); e.style.background = `rgba(255,255,255,${(0.1 * a).toFixed(3)})`; });
  // rings
  const pulse = 1 + 0.06 * Math.sin(t * 5.2) + (t > 6.2 && t < 7.0 ? 0.25 * Math.sin((t - 6.2) / 0.8 * Math.PI) : 0);
  heroRing.scale.set(pulse, 1, pulse); heroRing.userData.mats.forEach((m, i) => (m.opacity = heroRing.userData.op * (i ? 0.35 : 1) * (0.9 + 0.1 * Math.sin(t * 5.2))));
  shopRing.visible = t > 25.7 && t < 30.6; shopRing.scale.setScalar(1 + 0.05 * Math.sin(t * 5));
  parkRing.visible = t > wt("p11", 0.45) && t < 46.6;
  // step 1 route + walker
  route.children.forEach((c) => (c.visible = t > R0 + c.userData.i * (R1 - R0) - (R1 - R0) * 0.0 && t < 30.6 && c.userData.i <= (t - R0) / (R1 - R0) + 0.001));
  const wk = win(t, R0, R1 + 0.1); walker.visible = t > R0 && t < 30.4;
  if (walker.visible) { const pos = alongRoute(rpts, routeLen, eio(wk) * routeLen[routeLen.length - 1]); walker.position.set(pos.x, 0.05 + Math.abs(Math.sin(t * 7)) * 0.1, pos.z); }
  pRoute.children.forEach((c) => (c.visible = t > P0 && t < 46.8 && c.userData.i <= (t - P0) / (P1 - P0) + 0.001));
  // slides
  slides.forEach((g) => {
    const u = g.userData, vis = t > u.t0 && t < 45.9; g.visible = vis; if (!vis) return;
    const a = eoutBack(win(t, u.t0, u.t0 + 0.55), 1.6), out = 1 - eio(win(t, 45.3, 45.9));
    const flick = eio(win(t, 41.9, 42.35)) + eio(win(t, 43.5, 43.95)), drift = (t - 40) * 0.05;
    let s = ((u.i + 1.5 - flick - drift) % 3 + 3) % 3 - 1.5;
    const sc = Math.max(0.001, a * out * (s > 1.15 || s < -1.15 ? clamp(1.5 - Math.abs(s), 0, 1) : 1 - 0.14 * Math.abs(s)) * 1.0);
    g.position.set(u.c.x + u.r.x * s, u.c.y + (s === 0 ? 0.5 : 0) + (1 - a) * -2.5 + Math.sin(t * 1.6 + u.i) * 0.08, u.c.z + u.r.z * s);
    g.scale.setScalar(1.5 * sc); g.rotation.x = (1 - a) * -0.9;
  });
  // windows lit at the close
  houses.forEach((g) => { const wm = g.userData.winMat; if (!wm) return; const dly = WIN0 + Math.abs(g.position.z - heroZ) * 0.035 + (g.userData.hero ? -0.3 : 0); const k = sstep(win(t, dly, dly + 0.25)); const base = new THREE.Color("#BFD9EA"), warm = new THREE.Color("#FFD27A"); wm.color.copy(base).lerp(warm, k).multiplyScalar(0.95 + k * 0.45); });

  // ----- overlay -----
  // hook (frame 0 is fully landed)
  const hk = 1 - eout(win(t, 8.0, 8.5));
  sty(hookBlock, { a: hk, y: -(1 - hk) * 40 }); const hp = t < 6.24 ? 1 : 1 + 0.12 * Math.sin(win(t, 6.24, 6.7) * Math.PI);
  sty(hookPill, { a: hk, y: -(1 - hk) * 40, s: hp }); sty(hookSrc, { a: hk });
  const tb = inout(t, 9.2, 18.7, 0.5, 0.35); sty(barsTitle, { a: tb.a, y: tb.y }); const lg = inout(t, 9.45, 18.6, 0.5, 0.35); sty(legend, { a: lg.a, y: lg.y });
  sty(threeBlock, inout(t, 19.25, 22.85, 0.5, 0.3));
  sty(step1, inout(t, 23.3, 29.7, 0.45, 0.3)); sty(exNote, { a: inout(t, 23.5, 29.7, 0.4, 0.3).a });
  sty(step2, inout(t, 30.25, 36.9, 0.45, 0.3)); sty(chip28, inout(t, 33.6, 37.0, 0.45, 0.3));
  sty(step3, inout(t, 37.2, 45.5, 0.45, 0.3)); sty(chip22, inout(t, 41.0, 45.5, 0.45, 0.3));
  const ac = inout(t, 45.75, 50.4, 0.5, 0.35); sty(brandCard, { a: ac.a, y: ac.y, s: ac.s });
  const fl = t > 49.19 ? 1 : 0; promiseEl.style.color = fl ? "#FFB224" : "#fff"; promiseEl.style.transform = `scale(${1 + (fl ? 0.1 * Math.sin(win(t, 49.19, 49.7) * Math.PI) : 0)})`; promiseEl.style.transformOrigin = "0 60%";
  const cb = inout(t, 50.6, DUR + 1, 0.5, 0.01); sty(closeBlock, { a: cb.a, y: cb.y });
  const cp = inout(t, 52.9, DUR + 1, 0.4, 0.01); sty(closePill, { a: cp.a, y: cp.y, s: cp.s * (t > 52.9 ? 1 + 0.1 * Math.sin(win(t, 52.9, 53.4) * Math.PI) : 1) });
  sty(closeSrc, { a: clamp(win(t, 51.4, 51.9)) });
  // distance tag
  { const [px, py] = P(2.15, 0.4, 3.0); distTag.style.left = px + 40 + "px"; distTag.style.top = py - 20 + "px"; sty(distTag, { a: win(t, P0 + 0.5, P0 + 0.9) * (1 - win(t, 45.3, 45.7)) }); }
  // pins follow the camera
  updatePins(t, c);
  renderer.render(scene, cam);
}
window.setT = setT; window.DUR = DUR;
cue(0.12, "voice0"); CUES.sort((a, b) => a.t - b.t);
window.ready = true;
