// Generates index.html + compositions/*.html for "These houses cost €1. Here's the catch." (Vox-collage TOFU short)
// All timing comes from ../voice/timeline.json (real word timings). Run: node build.mjs
import fs from "fs";
const T = JSON.parse(fs.readFileSync("timeline.json", "utf8"));
const DUR = T.dur;
const FW = 1080, FH = 1920;

// ---------- word timing ----------
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
function W(line, word, nth = 1) { // absolute start of the nth occurrence of `word` in `line`
  let k = 0;
  for (const w of T.words) if (w.line === line && norm(w.w) === norm(word) && ++k === nth) return w.s;
  throw new Error(`word ${word} (${nth}) not in ${line}`);
}
const L = (id) => T.lines.find((l) => l.id === id);

// ---------- seeded random (build side) ----------
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------- palette ----------
const C = { ink: "#1c1a17", paper: "#efe6d0", yellow: "#ffd21f", red: "#e0382b", ochre: "#d9a24a", brick: "#8b4636", blue: "#2f6fc4", cream: "#f8f3e6" };

// ---------- drawn shapes (SVG strings) ----------
function starburst(n, rOut, rIn, fill, seed = 1, stroke = "") {
  const r = rng(seed); const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n - Math.PI / 2; const rr = i % 2 ? rIn * (0.85 + 0.3 * r()) : rOut * (0.82 + 0.28 * r());
    pts.push(`${(rOut + Math.cos(a) * rr).toFixed(1)},${(rOut + Math.sin(a) * rr).toFixed(1)}`);
  }
  return `<svg viewBox="0 0 ${rOut * 2} ${rOut * 2}" width="100%" height="100%"><polygon points="${pts.join(" ")}" fill="${fill}" ${stroke}/></svg>`;
}
function wobblePath(pts, seed = 1, amp = 3) { // smooth hand-drawn path through points, with wobble
  const r = rng(seed); const P = pts.map(([x, y]) => [x + (r() - 0.5) * amp, y + (r() - 0.5) * amp]);
  let d = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`;
  for (let i = 1; i < P.length; i++) {
    const p0 = P[i - 1], p1 = P[i]; const mx = (p0[0] + p1[0]) / 2 + (r() - 0.5) * amp * 2, my = (p0[1] + p1[1]) / 2 + (r() - 0.5) * amp * 2;
    d += ` Q${mx.toFixed(1)},${my.toFixed(1)} ${p1[0].toFixed(1)},${p1[1].toFixed(1)}`;
  }
  return d;
}
// hand-drawn arrow from (x0,y0) to (x1,y1) with a bend; returns svg path group sized to box w,h
function arrowSVG(w, h, x0, y0, x1, y1, bend = 0.25, seed = 3, color = C.ink, sw = 10, cls = "") {
  const mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend;
  const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([(1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y1]); }
  const a = Math.atan2(y1 - pts[7][1], x1 - pts[7][0]); const hl = sw * 4.2;
  const h1 = [x1 - Math.cos(a - 0.5) * hl, y1 - Math.sin(a - 0.5) * hl], h2 = [x1 - Math.cos(a + 0.5) * hl, y1 - Math.sin(a + 0.5) * hl];
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="overflow:visible"><g fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">
  <path class="draw ${cls}" pathLength="1" d="${wobblePath(pts, seed, 4)}"/><path class="draw ${cls}" pathLength="1" d="M${h1[0].toFixed(1)},${h1[1].toFixed(1)} L${x1},${y1} L${h2[0].toFixed(1)},${h2[1].toFixed(1)}"/></g></svg>`;
}
function scribbleLoop(w, h, seed = 5, color = C.red, sw = 9, turns = 1.25) { // hand-drawn ellipse around something
  const r = rng(seed); const pts = []; const n = Math.round(28 * turns);
  for (let i = 0; i <= n; i++) { const a = -2.3 + (i / n) * turns * Math.PI * 2; const k = 1 + (r() - 0.5) * 0.08 + i * 0.002; pts.push([w / 2 + Math.cos(a) * (w / 2 - sw) * k, h / 2 + Math.sin(a) * (h / 2 - sw) * k]); }
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="overflow:visible"><path class="draw" pathLength="1" d="${wobblePath(pts, seed, 3)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/></svg>`;
}
function scribbleStrike(w, h, seed = 7, color = C.red, sw = 12) { // zig-zag cross-out
  const r = rng(seed); const pts = []; for (let i = 0; i <= 6; i++) pts.push([w * (i / 6) + (r() - 0.5) * 10, i % 2 ? h * 0.25 : h * 0.75]);
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="overflow:visible"><path class="draw" pathLength="1" d="${wobblePath(pts, seed, 6)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function underline(w, seed = 9, color = C.red, sw = 9) {
  const r = rng(seed); const pts = []; for (let i = 0; i <= 5; i++) pts.push([w * i / 5, 14 + (r() - 0.5) * 8]);
  return `<svg viewBox="0 0 ${w} 30" width="${w}" height="30" style="overflow:visible"><path class="draw" pathLength="1" d="${wobblePath(pts, seed, 4)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/></svg>`;
}
function roughPoly(w, h, seed, amp = 6) { // rough-edged rectangle clip-path polygon (percent)
  const r = rng(seed); const p = []; const n = 9;
  for (let i = 0; i <= n; i++) p.push([i / n * 100, (r() * amp / h) * 100]);
  for (let i = 0; i <= n; i++) p.push([100 - (r() * amp / w) * 100, i / n * 100]);
  for (let i = n; i >= 0; i--) p.push([i / n * 100, 100 - (r() * amp / h) * 100]);
  for (let i = n; i >= 0; i--) p.push([(r() * amp / w) * 100, i / n * 100]);
  return `polygon(${p.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(",")})`;
}
function tornPath(w, h, seed, jag = 14, sides = "tb") { // torn paper polygon in px for clip-path:path()
  const r = rng(seed); let d = "";
  const edge = (n) => { const a = []; let v = 0; for (let i = 0; i <= n; i++) { v += (r() - 0.5) * jag; v *= 0.8; a.push(v + (r() - 0.5) * jag * 0.6); } return a; };
  const st = 16, nx = Math.ceil(w / st), ny = Math.ceil(h / st);
  const top = edge(nx), bot = edge(nx), lft = edge(ny), rgt = edge(ny);
  const P = [];
  for (let i = 0; i <= nx; i++) P.push([i * w / nx, sides.includes("t") ? jag + top[i] : 0]);
  for (let i = 0; i <= ny; i++) P.push([sides.includes("r") ? w - jag + rgt[i] : w, i * h / ny]);
  for (let i = nx; i >= 0; i--) P.push([i * w / nx, sides.includes("b") ? h - jag + bot[i] : h]);
  for (let i = ny; i >= 0; i--) P.push([sides.includes("l") ? jag + lft[i] : 0, i * h / ny]);
  d = "M" + P.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L") + " Z";
  return d;
}
function priceTag(text, w = 330, h = 190, fs = 120, fill = "#fffdf6") {
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="overflow:visible">
  <path d="M-90,-160 C-60,-80 -20,-10 ${h * 0.22},${h / 2}" stroke="${C.red}" stroke-width="5" fill="none"/>
  <path d="M${h * 0.42},4 L${w - 8},4 Q${w},4 ${w},14 L${w},${h - 14} Q${w},${h - 4} ${w - 8},${h - 4} L${h * 0.42},${h - 4} L6,${h / 2} Z" fill="${fill}" stroke="${C.ink}" stroke-width="5"/>
  <circle cx="${h * 0.24}" cy="${h / 2}" r="13" fill="${C.paper}" stroke="${C.ink}" stroke-width="5"/>
  <text x="${(w + h * 0.36) / 2}" y="${h / 2 + fs * 0.36}" text-anchor="middle" font-family="Archivo Black" font-size="${fs}" fill="${C.ink}">${text}</text></svg>`;
}
function cupSVG(w = 300) {
  return `<svg viewBox="0 0 300 300" width="${w}" height="${w}" style="overflow:visible">
  <ellipse cx="150" cy="262" rx="140" ry="28" fill="#fffdf6" stroke="${C.ink}" stroke-width="7"/>
  <ellipse cx="150" cy="256" rx="96" ry="16" fill="#e8dfca" stroke="${C.ink}" stroke-width="5"/>
  <path d="M62,120 L238,120 Q236,230 150,250 Q64,230 62,120 Z" fill="#fffdf6" stroke="${C.ink}" stroke-width="7"/>
  <path d="M236,140 Q292,140 284,182 Q276,220 222,212" fill="none" stroke="${C.ink}" stroke-width="12"/>
  <ellipse cx="150" cy="122" rx="88" ry="16" fill="#7a4a24" stroke="${C.ink}" stroke-width="6"/>
  <ellipse cx="140" cy="120" rx="50" ry="7" fill="#c08a52"/>
  <g fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"><path class="draw steam" pathLength="1" d="M110,95 C90,70 130,55 110,25"/><path class="draw steam" pathLength="1" d="M150,92 C130,65 170,50 150,15"/><path class="draw steam" pathLength="1" d="M190,95 C170,70 210,55 190,25"/></g></svg>`;
}
function smallCup(id) {
  return `<symbol id="${id}" viewBox="0 0 60 60"><ellipse cx="30" cy="52" rx="27" ry="6" fill="#fffdf6" stroke="${C.ink}" stroke-width="3"/><path d="M12,22 L48,22 Q47,46 30,50 Q13,46 12,22 Z" fill="#fffdf6" stroke="${C.ink}" stroke-width="3"/><path d="M47,27 Q58,27 56,35 Q54,42 45,41" fill="none" stroke="${C.ink}" stroke-width="3"/><ellipse cx="30" cy="22" rx="18" ry="4" fill="#7a4a24"/></symbol>`;
}
function houseIcon(id) {
  return `<symbol id="${id}" viewBox="0 0 40 40"><path d="M5,19 L20,6 L35,19 L35,36 L5,36 Z" fill="#fffdf6" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><rect x="16" y="24" width="8" height="12" fill="${C.ink}"/></symbol>`;
}
function envelopeSVG(w = 560) {
  return `<svg viewBox="0 0 560 360" width="${w}" style="overflow:visible">
  <rect x="10" y="10" width="540" height="340" rx="6" fill="#f3e3bd" stroke="${C.ink}" stroke-width="7"/>
  <path d="M10,10 L280,200 L550,10" fill="#e9d3a0" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/>
  <path d="M10,350 L210,160 M550,350 L350,160" stroke="${C.ink}" stroke-width="5"/>
  <text x="280" y="300" text-anchor="middle" font-family="Archivo Black" font-size="74" fill="${C.ink}">€5,000</text></svg>`;
}
function padlockSVG(w = 190) {
  return `<svg viewBox="0 0 190 230" width="${w}" style="overflow:visible"><path d="M45,100 L45,65 Q45,15 95,15 Q145,15 145,65 L145,100" fill="none" stroke="${C.ink}" stroke-width="18"/><path d="M45,100 L45,65 Q45,15 95,15 Q145,15 145,65 L145,100" fill="none" stroke="#b9b2a2" stroke-width="8"/>
  <rect x="15" y="95" width="160" height="125" rx="14" fill="${C.yellow}" stroke="${C.ink}" stroke-width="8"/><circle cx="95" cy="145" r="15" fill="${C.ink}"/><rect x="88" y="150" width="14" height="40" fill="${C.ink}"/></svg>`;
}
function clockSVG(id, w = 640) {
  let ticks = ""; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ticks += `<line x1="${320 + Math.sin(a) * 250}" y1="${320 - Math.cos(a) * 250}" x2="${320 + Math.sin(a) * (i % 3 ? 225 : 205)}" y2="${320 - Math.cos(a) * (i % 3 ? 225 : 205)}" stroke="${C.ink}" stroke-width="${i % 3 ? 8 : 14}" stroke-linecap="round"/>`; }
  return `<svg viewBox="0 0 640 640" width="${w}" height="${w}" style="overflow:visible"><circle cx="320" cy="320" r="290" fill="#fffdf6" stroke="${C.ink}" stroke-width="16"/>
  <circle cx="320" cy="320" r="270" fill="url(#${id}-ht)" opacity="0.5"/>${ticks}
  <g id="${id}-hr" style="transform-origin:320px 320px"><line x1="320" y1="320" x2="320" y2="170" stroke="${C.ink}" stroke-width="20" stroke-linecap="round"/></g>
  <g id="${id}-mn" style="transform-origin:320px 320px"><line x1="320" y1="340" x2="320" y2="95" stroke="${C.red}" stroke-width="12" stroke-linecap="round"/></g>
  <circle cx="320" cy="320" r="22" fill="${C.ink}"/>
  <defs><pattern id="${id}-ht" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="8" cy="8" r="3.2" fill="${C.ochre}"/></pattern></defs></svg>`;
}
function keySVG(w = 520) {
  return `<svg viewBox="0 0 520 220" width="${w}" style="overflow:visible"><circle cx="110" cy="110" r="88" fill="${C.ochre}" stroke="${C.ink}" stroke-width="10"/><circle cx="110" cy="110" r="34" fill="${C.paper}" stroke="${C.ink}" stroke-width="8"/>
  <path d="M195,92 L500,92 L500,128 L470,128 L470,170 L440,170 L440,128 L410,128 L410,160 L380,160 L380,128 L195,128 Z" fill="${C.ochre}" stroke="${C.ink}" stroke-width="10" stroke-linejoin="round"/></svg>`;
}
function planeSVG(w = 240) {
  return `<svg viewBox="0 0 240 120" width="${w}" style="overflow:visible"><path d="M10,62 L200,52 Q232,52 232,62 Q232,72 200,72 L10,66 Z M120,58 L80,8 L104,8 L160,58 Z M120,68 L80,116 L104,116 L160,68 Z M30,60 L14,34 L28,34 L52,60 Z" fill="#fffdf6" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/></svg>`;
}
function docSheet(title, seed) {
  const r = rng(seed); let lines = ""; for (let i = 0; i < 9; i++) lines += `<div style="height:10px;margin:14px 0;background:#cfc6b2;width:${(55 + r() * 40).toFixed(0)}%"></div>`;
  return `<div class="mono" style="font-size:30px;letter-spacing:3px;color:${C.ink};border-bottom:5px solid ${C.ink};padding-bottom:8px">${title}</div>${lines}`;
}

// ---------- element helpers (HTML) ----------
// every placed element: outer div (main motion) > .j (jitter) > content
function el(id, x, y, w, h, inner, { z = 1, cls = "", style = "", jstyle = "" } = {}) {
  return `<div id="${id}" class="abs ${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${h === "auto" ? "auto" : h + "px"};z-index:${z};${style}"><div id="${id}-j" class="j" style="${jstyle}">${inner}</div></div>`;
}
const img = (src, w, extra = "") => `<img src="assets/img/${src}" style="width:${w}px;display:block;${extra}" alt=""/>`;
function circle(id, cx, cy, d, color = C.yellow, z = 0) {
  return el(id, cx - d / 2, cy - d / 2, d, d, `<div style="width:${d}px;height:${d}px;border-radius:50%;background:${color};position:relative;overflow:hidden"><div style="position:absolute;inset:0;background-image:radial-gradient(rgba(150,95,0,.22) 28%,transparent 31%);background-size:15px 15px;-webkit-mask-image:linear-gradient(200deg,transparent 35%,#000 95%);mask-image:linear-gradient(200deg,transparent 35%,#000 95%)"></div></div>`, { z });
}
function burst(id, cx, cy, d, color, seed, z = 0, n = 14, style = "") { return el(id, cx - d / 2, cy - d / 2, d, d, starburst(n, 100, 56, color, seed), { z, style }); }
function strip(id, x, y, w, h, bg, seed, z = 1, sides = "tb") {
  return el(id, x, y, w, h, `<div style="width:${w}px;height:${h}px;background:${bg};clip-path:path('${tornPath(w, h, seed, 16, sides)}');filter:drop-shadow(0 6px 0 rgba(0,0,0,.0))"></div>`, { z, style: "filter:drop-shadow(6px 10px 8px rgba(40,25,10,.35))" });
}
function tape(id, x, y, w = 190, h = 54, z = 6) {
  return el(id, x, y, w, h, `<div style="width:${w}px;height:${h}px;background:rgba(236,226,196,.82);clip-path:polygon(0 8%,4% 0,8% 10%,12% 0,100% 0,96% 12%,100% 25%,96% 40%,100% 55%,96% 70%,100% 85%,100% 100%,6% 100%,2% 88%,6% 75%,0 60%,4% 45%,0 30%,4% 18%)"></div>`, { z, style: "filter:drop-shadow(1px 3px 2px rgba(0,0,0,.18))" });
}
function head(id, x, y, w, lines, { size = 104, z = 20, color = C.ink, hl = [] } = {}) {
  // lines: array of strings; words wrapped in [[ ]] get a yellow highlighter bar (animated separately as `${id}-hl${n}`)
  let n = 0; const html = lines.map((ln) => `<div style="white-space:nowrap">${ln.replace(/\[\[(.+?)\]\]/g, (_, w) => `<span class="hlw"><span class="hlbar" id="${id}-hl${n++}" style="clip-path:${roughPoly(400, 90, 40 + n, 9)}"></span><span class="hlt">${w}</span></span>`)}</div>`).join("");
  return el(id, x, y, w, "auto", `<div class="h1" style="font-size:${size}px;color:${color}">${html}</div>`, { z });
}
function label(id, x, y, text, { size = 30, bg = C.ink, color = C.cream, z = 22, rot = 0 } = {}) {
  return el(id, x, y, "auto", "auto", `<div class="mono" style="display:inline-block;white-space:nowrap;font-size:${size}px;background:${bg};color:${color};padding:8px 16px 6px;letter-spacing:1px">${text}</div>`, { z }).replace("width:autopx", "width:auto");
}
function note(id, x, y, text, { size = 64, color = C.red, z = 23, w = 600 } = {}) {
  return el(id, x, y, w, "auto", `<div class="hand" style="font-size:${size}px;line-height:.95;color:${color};font-weight:700">${text}</div>`, { z });
}
function stamp(id, x, y, text, { size = 92, color = C.red, z = 24, pad = "6px 22px" } = {}) {
  return el(id, x, y, "auto", "auto", `<div class="h1" style="display:inline-block;white-space:nowrap;font-size:${size}px;color:${color};border:9px solid ${color};padding:${pad};border-radius:10px;mix-blend-mode:multiply;opacity:.92;-webkit-mask-image:url(assets/img/grain2.png);mask-size:540px">${text}</div>`, { z }).replace("width:autopx", "width:auto");
}
function src(id, x, y, text, z = 25) { // small source line on screen
  return el(id, x, y, 860, "auto", `<div class="mono" style="font-size:28px;color:#4a4236;background:rgba(239,230,208,.9);display:inline-block;padding:3px 8px">${text}</div>`, { z });
}
function photo(id, x, y, w, file, z = 3) { return el(id, x, y, w, "auto", img(file, w), { z }); }

// ---------- runtime helpers injected into each scene ----------
const LIB = `
const tl = gsap.timeline({ paused: true });
const $ = (s) => document.querySelector(s);
function R(seed){let s=seed>>>0;return()=>((s=(s*1664525+1013904223)>>>0)/4294967296)}
function Z(sel,v){ tl.set(sel,Object.assign({},v),0); gsap.set(sel,Object.assign({},v)); }
function H0(sel){ Z(sel,{opacity:0}); }
function hide(sel){ H0(sel); }
function slam(sel,t,{from=1.55,rot=0,dur=0.34,ease='back.out(2.4)',y=0,x=0}={}){ tl.fromTo(sel,{opacity:0,scale:from,rotation:rot+(from>1?-6:6),x:x,y:y},{opacity:1,scale:1,rotation:rot,x:0,y:0,duration:dur,ease,immediateRender:false},t); H0(sel); }
function pop(sel,t,{rot=0,dur=0.4}={}){ tl.fromTo(sel,{opacity:0,scale:0.2,rotation:rot-12},{opacity:1,scale:1,rotation:rot,duration:dur,ease:'back.out(2.6)',immediateRender:false},t); H0(sel); }
function slideIn(sel,t,{x=0,y=0,rot=0,dur=0.45,ease='power3.out'}={}){ tl.fromTo(sel,{opacity:1,x,y,rotation:rot+(x>0?8:-8)},{x:0,y:0,rotation:rot,duration:dur,ease,immediateRender:false},t); H0(sel); tl.set(sel,{opacity:1},t); }
function stepIn(sel,t,{x=0,y=0,rot=0,dur=0.5,fps=12}={}){ const n=Math.max(2,Math.round(dur*fps)); tl.fromTo(sel,{x,y,rotation:rot+ (x>0?10:-10)},{x:0,y:0,rotation:rot,duration:dur,ease:'steps('+n+')',immediateRender:false},t); H0(sel); tl.set(sel,{opacity:1},t); }
function out(sel,t,{dur=0.2,y=0,x=0,scale=0.6}={}){ tl.to(sel,{opacity:0,scale,x,y,duration:dur,ease:'power2.in'},t); }
function setRot(sel,r){ tl.set(sel,{rotation:r},0); }
function draw(scope,t,dur=0.45,stagger=0.08){ const els=document.querySelectorAll(scope+' .draw'); els.forEach((e,i)=>{ tl.fromTo(e,{strokeDasharray:1,strokeDashoffset:1},{strokeDashoffset:0,duration:dur,ease:'power1.inOut',immediateRender:true},t+i*stagger); }); }
function hl(id,t,dur=0.28){ tl.fromTo(id,{scaleX:0},{scaleX:1,duration:dur,ease:'power2.out',immediateRender:true},t); }
// paper stop-motion jitter on threes (10 fps) applied to the inner .j wrapper
function jitter(sel,t0,t1,{amp=3,rot=1.1,fps=10,seed=1}={}){ const r=R(seed); for(let t=t0;t<t1;t+=1/fps){ tl.set(sel+'-j',{x:(r()-0.5)*2*amp,y:(r()-0.5)*2*amp,rotation:(r()-0.5)*2*rot},t); } }
// smooth camera push + parallax
function push(sel,t0,t1,s0=1,s1=1.07,y0=0,y1=-30){ tl.fromTo(sel,{scale:s0,y:y0},{scale:s1,y:y1,duration:t1-t0,ease:'none',immediateRender:true},t0); }
function drift(sel,t0,t1,dy,dx=0){ tl.fromTo(sel,{y:0,x:0},{y:dy,x:dx,duration:t1-t0,ease:'none',immediateRender:true},t0); }
// whip-in with chromatic aberration on the scene stage
function whip(stage,ca,dir=1,t=0,dur=0.3){
  tl.fromTo(stage,{x:dir*1150,skewX:-dir*8},{x:0,skewX:0,duration:dur,ease:'expo.out',immediateRender:true},t);
  aberr(stage,ca,t,dur+0.05,26*dir);
}
function aberr(stage,ca,t,dur,amt=22){
  tl.set(stage,{filter:'url(#'+ca+')'},t);
  tl.fromTo('#'+ca+'-r',{attr:{dx:amt}},{attr:{dx:0},duration:dur,ease:'power2.out',immediateRender:false},t);
  tl.fromTo('#'+ca+'-b',{attr:{dx:-amt}},{attr:{dx:0},duration:dur,ease:'power2.out',immediateRender:false},t);
  tl.set(stage,{filter:'none'},t+dur);
}
function shake(sel,t,amp=18,n=6){ const r=R(7); for(let i=0;i<n;i++) tl.set(sel,{x:(r()-0.5)*2*amp*(1-i/n),y:(r()-0.5)*2*amp*(1-i/n)},t+i/30); tl.set(sel,{x:0,y:0},t+n/30); }
// paper flutter: skew wobble that settles (skewX is not used by any other tween)
function flutter(sel,t,amp=4){ tl.to(sel,{keyframes:[{skewX:amp,skewY:-amp*0.3,duration:0.08},{skewX:-amp*0.7,skewY:amp*0.2,duration:0.09},{skewX:amp*0.4,skewY:0,duration:0.1},{skewX:0,duration:0.14}],ease:'sine.inOut'},t); }
// camera punch-in on the stage, cumulative (call in time order)
let PS=1; function punch(stage,t,ds=0.035,dur=0.45){ tl.fromTo(stage,{scale:PS},{scale:PS+ds,duration:dur,ease:'power2.out',immediateRender:false},t); PS+=ds; }
function count(sel,t,dur,a,b,fmt){ const o={v:a}; const e=$(sel); tl.fromTo(o,{v:a},{v:b,duration:dur,ease:'power2.out',immediateRender:false,onUpdate:()=>{e.textContent=fmt(o.v)}},t); }
`;
const CA = (id) => `<svg width="0" height="0" style="position:absolute"><filter id="${id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
<feOffset in="SourceGraphic" dx="0" dy="0" id="${id}-r" result="r0"/><feColorMatrix in="r0" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r"/>
<feOffset in="SourceGraphic" dx="0" dy="0" id="${id}-b" result="b0"/><feColorMatrix in="b0" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="b"/>
<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="g"/>
<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/></filter></svg>`;

const BASECSS = `
@font-face{font-family:'Caveat';src:url('assets/fonts/Caveat-VF.ttf') format('truetype');font-weight:400 700;}
#ROOT{position:absolute;inset:0;overflow:hidden}
#ROOT .stage{position:absolute;inset:0;will-change:transform}
#ROOT .cam{position:absolute;inset:0;transform-origin:50% 42%}
#ROOT .abs{position:absolute}
#ROOT .j{position:relative;will-change:transform}
#ROOT .h1{font-family:'Archivo Black',sans-serif;text-transform:uppercase;line-height:.9;letter-spacing:-.005em}
#ROOT .mono{font-family:'Space Mono',monospace;font-weight:700;text-transform:uppercase}
#ROOT .hand{font-family:'Caveat',cursive}
#ROOT .hlw{position:relative;display:inline-block;padding:0 .08em}
#ROOT .hlbar{position:absolute;left:-.06em;right:-.06em;top:.12em;bottom:.02em;background:${C.yellow};transform-origin:0 50%;z-index:-1;mix-blend-mode:multiply}
#ROOT .hlt{position:relative}
#ROOT img{user-select:none}
`;

// ---------- scenes ----------
const scenes = [];
function scene(id, a, b, html, js, dir = 1) { scenes.push({ id, a, b, html, js, dir }); }
const loc = (a) => (t) => +(t - a).toFixed(3);

// =====================================================================================
// MOFU 09 "3 mistakes that make buyers scroll past your listing" (editorial newsroom explainer)
// Everything below is cued to the voice phrase timings in timeline.json (phrase ids p01..p27).
// =====================================================================================
C.paper = "#efe9dc"; C.blue = "#2f6fc4";
const P = (id) => L(id).start;               // phrase start
const PE = (id) => L(id).end;                // phrase end
const Wd = (id, w, n = 1) => { try { return W(id, w, n); } catch { return P(id); } };
const FONTCSS = `
@font-face{font-family:'Archivo Black';src:url('assets/fonts/ArchivoBlack-Regular.ttf') format('truetype');}
@font-face{font-family:'Space Mono';src:url('assets/fonts/SpaceMono-Bold.ttf') format('truetype');font-weight:700;}
#ROOT *{box-sizing:border-box}
#ROOT .ui{font-family:'Segoe UI',Arial,sans-serif;text-transform:none}
#ROOT .phone{position:absolute;border-radius:84px;background:#141414;box-shadow:0 30px 60px rgba(40,25,10,.35), inset 0 0 0 3px #2b2b2b}
#ROOT .screen{position:absolute;left:22px;top:22px;right:22px;bottom:22px;border-radius:64px;background:#fff;overflow:hidden}
#ROOT .isl{position:absolute;left:50%;top:18px;width:150px;height:40px;margin-left:-75px;border-radius:20px;background:#141414;z-index:9}
#ROOT .sbar{position:absolute;left:0;right:0;top:0;height:74px;z-index:8;background:#fff;display:flex;justify-content:space-between;align-items:center;padding:14px 48px 0 56px;font:600 26px 'Segoe UI',Arial,sans-serif;color:#111}
#ROOT .apph{position:absolute;left:0;right:0;top:74px;height:76px;z-index:8;background:#fff;border-bottom:1px solid #e6e6e6;display:flex;align-items:center;padding:0 30px;font:700 34px 'Segoe UI',Arial,sans-serif;color:#111}
#ROOT .feed{position:absolute;left:0;right:0;top:150px}
#ROOT .post{width:100%;background:#fff}
#ROOT .ph{display:flex;align-items:center;height:84px;padding:0 24px;gap:16px;font:600 25px 'Segoe UI',Arial,sans-serif;color:#111}
#ROOT .av{width:50px;height:50px;border-radius:50%;background:linear-gradient(135deg,#ffb347,#e2342b);box-shadow:0 0 0 3px #fff,0 0 0 5px #e2342b}
#ROOT .pimg{position:relative;width:100%;overflow:hidden;background:#ddd}
#ROOT .pimg img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#ROOT .act{height:76px;display:flex;align-items:center;gap:26px;padding:0 24px}
#ROOT .cap{height:70px;padding:0 24px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:400 25px/1.35 'Segoe UI',Arial,sans-serif;color:#111}
#ROOT .act{position:relative}
#ROOT .nb{display:inline-block;background:#fffdf6;padding:2px 22px 6px;box-shadow:4px 8px 14px rgba(40,25,10,.28)}
#ROOT .sample{position:absolute;z-index:12;font-family:'Space Mono',monospace;font-weight:700;font-size:22px;letter-spacing:2px;color:#fff;background:#e2342b;padding:5px 12px 3px;border-radius:4px}
#ROOT .card{position:absolute;background:#fffdf7;box-shadow:0 18px 40px rgba(40,25,10,.28),0 2px 0 rgba(0,0,0,.05)}
`;
const ICON = {
  heart: `<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2"><path d="M12 21s-7.5-4.6-9.6-9.2C1 8.6 3 5 6.4 5c2.2 0 3.6 1.3 4.6 2.8C12 6.3 13.4 5 15.6 5 19 5 21 8.6 19.6 11.8 17.5 16.4 12 21 12 21z"/></svg>`,
  comment: `<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5A8.5 8.5 0 1 1 21 12z"/></svg>`,
  send: (id = "", col = "#111") => `<svg ${id ? `id="${id}"` : ""} width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"><path d="M22 3L9.5 13.5M22 3l-7 18-5.5-7.5L2 10z"/></svg>`,
  save: `<svg width="40" height="44" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2"><path d="M5 3h14v18l-7-5-7 5z"/></svg>`,
};
function post(id, photo, { h = 600, cap = "", carousel = false, name = "yourhandle" } = {}) {
  return `<div class="post" id="${id}">
    <div class="ph"><div class="av"></div><div>${name}<div style="font-weight:400;font-size:21px;color:#666">Sponsored · Sample listing</div></div></div>
    <div class="pimg" id="${id}-img" style="height:${h}px">${(Array.isArray(photo) ? photo : [photo]).map((p, i) => `<img id="${id}-im${i}" src="assets/img/${p}" alt=""/>`).join("")}
      ${carousel ? `<div class="ui" style="position:absolute;right:20px;top:20px;z-index:3;background:rgba(20,20,20,.72);color:#fff;font:600 26px 'Segoe UI',Arial;padding:6px 16px;border-radius:22px;width:96px;height:42px"><span style="visibility:hidden">20/20</span>${Array.from({ length: 20 }, (_, k) => `<span class="${id}-c" style="position:absolute;right:16px;top:6px">${k + 1}/20</span>`).join("")}</div>` : ""}
    </div>
    <div class="act">${ICON.heart}${ICON.comment}${ICON.send(id + "-send")}<div style="flex:1"></div>${ICON.save}
    ${carousel ? `<div id="${id}-dots" style="position:absolute;left:50%;top:28px;margin-left:-115px;width:230px;height:20px;display:flex;gap:7px;justify-content:center;align-items:center">${Array.from({ length: 12 }, (_, i) => `<i style="display:block;width:${i ? 9 : 11}px;height:${i ? 9 : 11}px;border-radius:50%;background:${i ? "#c7c7c7" : "#2f6fc4"}"></i>`).join("")}</div>` : ""}</div>
    <div class="cap"><b>yourhandle</b> ${cap}</div></div>`;
}
// phone: outer 640 x 1300, screen 596 wide
function phone(id, x, y, inner, { z = 5, w = 640, h = 1300, header = "Listings" } = {}) {
  return el(id, x, y, w, h, `<div class="phone" style="width:${w}px;height:${h}px"><div class="screen"><div class="isl"></div>
    <div class="sbar"><span>9:41</span><span style="font-size:22px">&#9679;&#9679;&#9679;&#9679; &#9646;</span></div>
    <div class="apph">${header}</div>
    <div class="feed" id="${id}-feed">${inner}</div></div>
    <div class="sample" style="right:44px;top:96px">SAMPLE</div></div>`, { z });
}
function headMix(id, x, y, w, lines, { z = 20, color = C.ink, lh = 0.92 } = {}) { // lines: [[text, size], ...]; [[word]] = highlighter
  let n = 0; const html = lines.map(([ln, sz, col]) => `<div style="white-space:nowrap;font-size:${sz}px;line-height:${lh};${col ? `color:${col}` : ""}">${ln.replace(/\[\[(.+?)\]\]/g, (_, ww) => `<span class="hlw"><span class="hlbar" id="${id}-hl${n++}" style="clip-path:${roughPoly(400, 90, 40 + n, 9)}"></span><span class="hlt">${ww}</span></span>`)}</div>`).join("");
  return el(id, x, y, w, "auto", `<div class="h1" style="color:${color}">${html}</div>`, { z });
}
function noteB(id, x, y, text, { size = 64, color = C.red, z = 26, w = 600 } = {}) { // hand note on a cream paper scrap so it reads over photos
  return el(id, x, y, w, "auto", `<div class="nb"><div class="hand" style="font-size:${size}px;line-height:1;color:${color};font-weight:700;white-space:nowrap">${text}</div></div>`, { z });
}
function tab(id, x, y, text, { bg = C.ink, color = C.cream, size = 34 } = {}) { return label(id, x, y, text, { size, bg, color, z: 24 }); }
const planeSVG2 = (w = 160, col = C.ink) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="#fffdf6" stroke="${col}" stroke-width="1.6" stroke-linejoin="round"><path d="M22 3L9.5 13.5M22 3l-7 18-5.5-7.5L2 10z"/></svg>`;

// -------- S1 HOOK (frame 0 = thumbnail: everything already landed) --------
{
  const a = 0, b = P("p03"), t = loc(a);
  const feed = [post("s1-pa", "ph_ext_white.jpg", { cap: "Just listed! 3 bed, 2 bath..." }), post("s1-pb", "ph_ext_charles.jpg", { cap: "Open house this Sunday..." }),
    post("s1-pc", "ph_ext_brick.jpg", { cap: "Just listed..." }), post("s1-pd", "ph_ext_beauport.jpg", { cap: "New price..." }), post("s1-pe", "ph_ext_blue.jpg", { cap: "Just listed..." }), post("s1-pf", "ph_door_pgh.jpg", { cap: "Just listed..." })].join("");
  const html = `<div class="cam" id="s1-cam">
   ${label("s1-kick", 135, 330, "LISTING POSTS · A BREAKDOWN", { size: 28, bg: C.red })}
   ${headMix("s1-head", 135, 392, 835, [["3 mistakes", 120], ["that make buyers", 60], ["[[scroll past]]", 102], ["your listing", 60]])}
   ${phone("s1-ph", 220, 870, feed, { z: 5 })}
   ${note("s1-fix", 590, 712, "...and the 1 fix", { size: 70, w: 400, z: 26 })}
   ${el("s1-arr", 690, 778, 160, 130, arrowSVG(160, 130, 30, 10, 120, 118, 0.3, 4, C.red, 9), { z: 26 })}
  </div>`;
  const js = `
  setRot('#s1-ph',-2); setRot('#s1-fix',-5); setRot('#s1-kick',-1.5);
  tl.set('#s1-head-hl0',{scaleX:1},0);
  push('#s1-cam',0,${t(b)},1.0,1.03,0,-6);
  // feed scrolls fast the whole hook (thumb flicking), slight motion blur during flicks
  tl.fromTo('#s1-ph-feed',{y:-120},{y:-3900,duration:${t(b)},ease:'power1.in',immediateRender:true},0);
  tl.fromTo('#s1-ph-feed',{filter:'blur(0px)'},{filter:'blur(3px)',duration:0.4,immediateRender:false},${t(Wd("p01", "scroll"))});
  punch('#s1-stage',${t(Wd("p01", "scroll"))},0.02,0.4); /*HIT@${t(Wd("p01", "scroll"))}:whoosh:feed flick on SCROLL*/
  tl.fromTo('#s1-head-hl0',{scaleX:0.35},{scaleX:1,duration:0.3,ease:'power2.out',immediateRender:false},${t(Wd("p01", "scroll"))});
  hide('#s1-arr'); tl.set('#s1-arr',{opacity:1},${t(P("p02"))}); draw('#s1-arr',${t(P("p02"))},0.3);
  slam('#s1-fix',${t(Wd("p02", "fix"))},{rot:-5,from:1.7});
  jitter('#s1-head',0,${t(b)},{amp:1.2,rot:0.25,seed:5}); jitter('#s1-fix',${t(Wd("p02", "fix")) + 0.35},${t(b)},{amp:2,rot:0.8,seed:6});
  tl.to('#s1-cam',{opacity:0,x:520,duration:0.13,ease:'power2.in'},${t(b) - 0.13});
  `;
  scene("s1", a, b, html, js);
}

// -------- S2 MISTAKE 1: the front door --------
{
  const a = P("p03"), b = P("p07"), t = loc(a);
  const feed = [post("s2-pa", "ph_door_qc.jpg", { h: 700, cap: "Just listed. Welcome home!" }), post("s2-pb", "ph_door_pgh.jpg", { h: 700, cap: "Just listed..." }), post("s2-pc", "ph_ext_brick.jpg", { h: 700, cap: "Just listed..." }), post("s2-pd", "ph_ext_white.jpg", { h: 700, cap: "Just listed..." }), post("s2-pe", "ph_door_qc.jpg", { h: 700, cap: "Just listed..." })].join("");
  const html = `<div class="cam" id="s2-cam">
   ${tab("s2-tab", 135, 330, "MISTAKE 01")}
   ${headMix("s2-head", 135, 402, 835, [["You open on", 80], ["the [[front door]]", 80]])}
   ${phone("s2-ph", 220, 640, feed, { z: 5 })}
   ${noteB("s2-n1", 590, 1010, "seen it.", { size: 80, w: 330 })}
   ${el("s2-swipe", 380, 1180, 300, 520, `<svg viewBox="0 0 300 520" width="300" height="520" style="overflow:visible"><g fill="none" stroke="${C.red}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"><path class="draw" pathLength="1" d="M150,500 C120,380 190,250 150,40"/><path class="draw" pathLength="1" d="M95,95 L150,30 L205,95"/></g></svg>`, { z: 27 })}
   ${noteB("s2-n2", 130, 1650, "...the thumb keeps going", { size: 64, w: 760 })}
  </div>`;
  const js = `
  setRot('#s2-ph',1.5); setRot('#s2-n1',-7); setRot('#s2-n2',-3); setRot('#s2-tab',-1);
  whip('#s2-stage','s2-ca',1,0,0.3);
  slam('#s2-tab',0.02,{from:1.5}); /*HIT@0.02:label:MISTAKE 01 tab*/
  slam('#s2-head',${t(P("p04"))},{from:1.3});
  Z('#s2-head-hl0',{scaleX:0}); hl('#s2-head-hl0',${t(Wd("p04", "front"))},0.3);
  slideIn('#s2-ph',0.12,{y:900,dur:0.45,ease:'expo.out'}); /*HIT@0.12:slide-in:phone rises with front-door post*/
  push('#s2-cam',0,${t(b)},1.0,1.03,0,-6);
  // "Most listings do": the feed steps through door after door
  ${[0, 1, 2, 3].map((k) => `tl.to('#s2-ph-feed',{y:${-(k + 1) * 930},duration:0.22,ease:'power3.inOut'},${t(P("p05"))}+${(k * 0.24).toFixed(2)}); /*HIT@${(t(P("p05")) + k * 0.24).toFixed(3)}:tick:feed step to another front door*/`).join("\n  ")}
  slam('#s2-n1',${t(PE("p05")) - 0.1},{rot:-7,from:1.6});
  out('#s2-n1',${t(P("p06")) - 0.05},{dur:0.15});
  hide('#s2-swipe'); tl.set('#s2-swipe',{opacity:1},${t(P("p06"))}); draw('#s2-swipe',${t(P("p06"))},0.3);
  tl.to('#s2-swipe',{y:-260,opacity:0,duration:0.35,ease:'power2.in'},${t(P("p06")) + 0.45});
  tl.to('#s2-ph-feed',{y:-6000,duration:0.9,ease:'power3.in'},${t(Wd("p06", "keeps"))}); /*HIT@${t(Wd("p06", "keeps"))}:whoosh:thumb flicks the feed away*/
  tl.to('#s2-ph-feed',{filter:'blur(4px)',duration:0.3},${t(Wd("p06", "keeps"))});
  slam('#s2-n2',${t(Wd("p06", "thumb"))},{rot:-3,from:1.4});
  jitter('#s2-head',0.4,${t(b)},{amp:1.2,rot:0.25,seed:7});
  tl.to('#s2-cam',{opacity:0,x:-520,duration:0.13,ease:'power2.in'},${t(b) - 0.13});
  `;
  scene("s2", a, b, html, js, -1);
}

// -------- S3 MISTAKE 2: twenty photos, no story --------
{
  const a = P("p07"), b = P("p11"), t = loc(a);
  const pics = ["ph_ext_white.jpg", "ph_kit_blue.jpg", "ph_kit_berlin.jpg", "ph_ftl_kit.jpg", "ph_int_phone.jpg", "ph_fire1.jpg", "ph_ext_beauport.jpg", "ph_kit_blue.jpg", "ph_kit_berlin.jpg", "ph_int_phone.jpg"];
  const feed = post("s3-p", pics, { h: 760, carousel: true, cap: "Just listed! Swipe for all the photos..." });
  const html = `<div class="cam" id="s3-cam">
   ${tab("s3-tab", 135, 330, "MISTAKE 02")}
   ${headMix("s3-head", 135, 402, 835, [["20 photos.", 96], ["[[No story.]]", 96]])}
   ${phone("s3-ph", 220, 640, feed, { z: 5 })}
   ${el("s3-loop", 690, 878, 190, 124, scribbleLoop(190, 124, 8, C.red, 8), { z: 26 })}
   ${noteB("s3-n1", 470, 1010, "...so what?", { size: 70, w: 400 })}
   ${stamp("s3-stamp", 300, 1080, "NEXT.", { size: 150 })}
  </div>`;
  const js = `
  setRot('#s3-ph',-1.5); setRot('#s3-n1',-6); setRot('#s3-stamp',-14); setRot('#s3-tab',1);
  whip('#s3-stage','s3-ca',1,0,0.3);
  slam('#s3-tab',0.02,{from:1.5}); /*HIT@0.02:label:MISTAKE 02 tab*/
  slideIn('#s3-ph',0.08,{y:900,dur:0.45,ease:'expo.out'}); /*HIT@0.08:slide-in:phone rises with carousel post*/
  slam('#s3-head',${t(P("p08"))},{from:1.3});
  Z('#s3-head-hl0',{scaleX:0}); hl('#s3-head-hl0',${t(P("p09"))},0.3);
  push('#s3-cam',0,${t(b)},1.0,1.03,0,-6);
  // carousel: photos flip fast, counter 1/20 -> 20/20
  const ims=document.querySelectorAll('#s3-p-img img'); Z(ims,{opacity:0}); Z(ims[0],{opacity:1});
  const cs=document.querySelectorAll('.s3-p-c'); Z(cs,{opacity:0}); Z(cs[0],{opacity:1}); const t0=${t(P("p08"))}, t1=${t(PE("p09"))};
  for(let k=1;k<20;k++){ const tk=t0+(t1-t0)*k/19; const cur=ims[k%ims.length], prev=ims[(k-1)%ims.length];
    tl.set(prev,{opacity:0},tk); tl.fromTo(cur,{opacity:1,x:120},{x:0,duration:0.09,ease:'power2.out',immediateRender:false},tk); tl.set(cur,{opacity:1},tk);
    tl.set(cs[k-1],{opacity:0},tk); tl.set(cs[k],{opacity:1},tk); }
  /*HIT@${t(P("p08"))}:counter:carousel swipes 1..20 dur:${(PE("p09") - P("p08")).toFixed(2)}*/
  hide('#s3-loop'); tl.set('#s3-loop',{opacity:1},${t(Wd("p09", "story"))}); draw('#s3-loop',${t(Wd("p09", "story"))},0.4);
  slam('#s3-n1',${t(Wd("p09", "story")) + 0.25},{rot:-6,from:1.5});
  slam('#s3-stamp',${t(Wd("p10", "stop"))},{rot:-14,from:2.2,dur:0.25,ease:'power4.out'}); /*HIT@${t(Wd("p10", "stop"))}:stamp:NEXT. stamp*/
  shake('#s3-cam',${t(Wd("p10", "stop"))}+0.03,10,5);
  jitter('#s3-head',0.4,${t(b)},{amp:1.2,rot:0.25,seed:8});
  tl.to('#s3-cam',{opacity:0,x:520,duration:0.13,ease:'power2.in'},${t(b) - 0.13});
  `;
  scene("s3", a, b, html, js);
}

// -------- S4 MISTAKE 3: the caption is a spec sheet --------
{
  const a = P("p11"), b = P("p15"), t = loc(a);
  const rows = ["JUST LISTED", "3 BED · 2 BATH", "2-CAR GARAGE", "FINISHED BASEMENT", "CLOSE TO SCHOOLS", "CALL FOR DETAILS"];
  const sheet = `<div class="card" style="left:0;top:0;width:820px;height:960px;padding:56px 60px;border-radius:6px">
     <div class="mono" style="font-size:26px;letter-spacing:3px;color:#7a6f5c;border-bottom:4px solid ${C.ink};padding-bottom:12px;display:flex;justify-content:space-between"><span>CAPTION.TXT</span><span style="color:${C.red}">SAMPLE</span></div>
     ${rows.map((r, i) => `<div class="mono" id="s4-r${i}" style="position:relative;font-size:56px;line-height:1;margin-top:${i ? 50 : 56}px;color:${C.ink};white-space:nowrap">${i === 1 ? `<span class="hlw"><span class="hlbar" id="s4-rhl" style="clip-path:${roughPoly(400, 90, 77, 9)}"></span><span class="hlt">${r}</span></span>` : r}</div>`).join("")}
   </div>`;
  const html = `<div class="cam" id="s4-cam">
   ${tab("s4-tab", 135, 330, "MISTAKE 03")}
   ${headMix("s4-head", 135, 402, 835, [["The caption is", 86], ["a [[spec sheet]]", 86]])}
   ${el("s4-sheet", 130, 610, 820, 960, sheet, { z: 6 })}
   ${el("s4-plane", 150, 1630, 200, 200, planeSVG2(180), { z: 27 })}
   ${el("s4-x", 135, 1615, 230, 230, `<svg viewBox="0 0 230 230" width="230" height="230" style="overflow:visible"><g fill="none" stroke="${C.red}" stroke-width="13" stroke-linecap="round"><path class="draw" pathLength="1" d="${wobblePath([[115,8],[190,40],[222,115],[190,190],[115,222],[40,190],[8,115],[40,40],[112,10]], 5, 5)}"/><path class="draw" pathLength="1" d="M45,45 L185,185"/></g></svg>`, { z: 28 })}
   ${note("s4-n1", 390, 1680, "would you send this?", { size: 70, w: 640, z: 26 })}
  </div>`;
  const js = `
  setRot('#s4-sheet',-1.2); setRot('#s4-n1',-4); setRot('#s4-plane',-8); setRot('#s4-tab',-1);
  whip('#s4-stage','s4-ca',-1,0,0.3);
  slam('#s4-tab',0.02,{from:1.5}); /*HIT@0.02:label:MISTAKE 03 tab*/
  slam('#s4-head',${t(P("p12"))},{from:1.3});
  Z('#s4-head-hl0',{scaleX:0}); hl('#s4-head-hl0',${t(Wd("p12", "spec"))},0.3);
  slideIn('#s4-sheet',0.06,{y:1100,dur:0.5,ease:'expo.out'}); /*HIT@0.06:slide-in:caption sheet slides up*/
  ${rows.map((r, i) => `tl.fromTo('#s4-r${i}',{opacity:0,x:-14},{opacity:1,x:0,duration:0.08,immediateRender:true},${(t(P("p12")) + 0.05 + i * 0.2).toFixed(3)}); /*HIT@${(t(P("p12")) + 0.05 + i * 0.2).toFixed(3)}:type:typed caption line*/`).join("\n  ")}
  Z('#s4-rhl',{scaleX:0}); hl('#s4-rhl',${t(P("p13"))},0.35);
  tl.fromTo('#s4-r1',{scale:1},{scale:1.06,duration:0.14,yoyo:true,repeat:1,transformOrigin:'0% 50%',ease:'power2.out',immediateRender:false},${t(P("p13"))});
  push('#s4-cam',0,${t(b)},1.0,1.03,0,-6);
  pop('#s4-plane',${t(Wd("p14", "sends"))},{rot:-8});
  hide('#s4-x'); tl.set('#s4-x',{opacity:1},${t(Wd("p14", "sheet")) - 0.05}); draw('#s4-x',${t(Wd("p14", "sheet")) - 0.05},0.3);
  slam('#s4-n1',${t(Wd("p14", "friend"))},{rot:-4,from:1.5});
  jitter('#s4-head',0.4,${t(b)},{amp:1.2,rot:0.25,seed:9}); jitter('#s4-sheet',0.6,${t(b)},{amp:1.5,rot:0.3,seed:10});
  tl.to('#s4-cam',{opacity:0,x:-520,duration:0.13,ease:'power2.in'},${t(b) - 0.13});
  `;
  scene("s4", a, b, html, js, -1);
}

// -------- S5 WHY: Mosseri on sends --------
{
  const a = P("p15"), b = P("p18"), t = loc(a);
  const clip = `<div style="position:relative;width:900px;height:900px;background:#fbf8f0;clip-path:path('${tornPath(900, 900, 31, 14, "tblr")}');padding:64px 58px">
     <div class="mono" style="font-size:26px;letter-spacing:3px;color:#6b6252;border-bottom:4px solid ${C.ink};padding-bottom:12px;display:flex;justify-content:space-between"><span>INSTAGRAM · 2 JUL 2024</span><span>@MOSSERI</span></div>
     <div class="h1" id="s5-sends" style="font-size:132px;margin-top:40px;color:${C.red}">SENDS:</div>
     <div class="h1" id="s5-q" style="font-size:70px;line-height:1.02;margin-top:20px;color:${C.ink}">
       <div style="white-space:nowrap">“one of the</div><div style="white-space:nowrap"><span class="hlw"><span class="hlbar" id="s5-hl" style="clip-path:${roughPoly(400, 90, 55, 9)}"></span><span class="hlt">biggest signals</span></span></div><div style="white-space:nowrap">we use in</div><div style="white-space:nowrap">ranking.”</div></div>
     <div class="mono" id="s5-attr" style="font-size:28px;margin-top:34px;color:${C.ink}">ADAM MOSSERI, HEAD OF INSTAGRAM</div>
   </div>`;
  const html = `<div class="cam" id="s5-cam">
   ${tab("s5-tab", 135, 330, "WHY IT MATTERS", { bg: C.red })}
   ${el("s5-clip", 90, 405, 900, 900, clip, { z: 6, style: "filter:drop-shadow(8px 14px 14px rgba(40,25,10,.3))" })}
   ${src("s5-src", 135, 1335, "SOURCE: @MOSSERI POST, 2 JUL 2024")}
   ${el("s5-plane", 150, 1460, 300, 300, planeSVG2(290), { z: 27 })}
   ${el("s5-trail", 260, 1330, 760, 420, `<svg viewBox="0 0 760 420" width="760" height="420" style="overflow:visible"><path class="draw" pathLength="1" d="M40,380 C200,420 300,250 420,250 C560,250 560,90 720,40" fill="none" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/></svg>`, { z: 25 })}
  </div>`;
  const js = `
  setRot('#s5-clip',1.2); setRot('#s5-tab',-1);
  whip('#s5-stage','s5-ca',1,0,0.3);
  slam('#s5-tab',0.02,{from:1.5}); /*HIT@0.02:label:WHY IT MATTERS tab*/
  stepIn('#s5-clip',0.12,{y:1000,rot:1.2,dur:0.4}); /*HIT@0.12:paper:news clipping slides in*/
  Z('#s5-sends',{opacity:0}); slam('#s5-sends',${t(Wd("p17", "sends"))},{from:1.6}); /*HIT@${t(Wd("p17", "sends"))}:slam:SENDS*/
  Z('#s5-hl',{scaleX:0}); hl('#s5-hl',${t(Wd("p17", "biggest"))},0.4);
  pop('#s5-src',${t(P("p16")) + 0.4});
  pop('#s5-plane',${t(Wd("p17", "sends"))}+0.1,{rot:-10}); /*HIT@${t(Wd("p17", "sends"))}+0.1:pop:paper plane appears*/
  tl.fromTo('#s5-plane',{x:0,y:0,rotation:-10},{x:620,y:-330,rotation:12,duration:0.9,ease:'power2.inOut',immediateRender:false},${t(Wd("p17", "ranking"))}); /*HIT@${t(Wd("p17", "ranking"))}:whoosh:paper plane flies (a send)*/
  hide('#s5-trail'); tl.set('#s5-trail',{opacity:1},${t(Wd("p17", "ranking"))}); draw('#s5-trail',${t(Wd("p17", "ranking"))},0.9);
  push('#s5-cam',0,${t(b)},1.0,1.03,0,-6);
  jitter('#s5-clip',0.6,${t(b)},{amp:1.5,rot:0.3,seed:12});
  tl.to('#s5-cam',{opacity:0,x:520,duration:0.13,ease:'power2.in'},${t(b) - 0.13});
  `;
  scene("s5", a, b, html, js);
}

// -------- S6 THE FIX: lead with one detail --------
{
  const a = P("p18"), b = P("p24"), t = loc(a);
  const feed = post("s6-p", "ph_fire2.jpg", { h: 760, cap: "The stone fireplace you'll want to sit by all winter..." });
  const dm = `<div id="s6-dm" style="position:absolute;inset:0;background:#fff;z-index:7;padding-top:170px">
     <div class="ui" style="text-align:center;font:600 28px 'Segoe UI',Arial;color:#111;margin-bottom:30px">Alex</div>
     <div style="margin:0 34px 0 auto;width:360px;border-radius:30px;overflow:hidden;border:1px solid #ddd"><img src="assets/img/ph_fire2.jpg" style="width:360px;height:300px;object-fit:cover;display:block" alt=""/><div class="ui" style="font:600 22px 'Segoe UI',Arial;padding:12px 16px;color:#111">yourhandle</div></div>
     <div id="s6-msg" class="ui" style="margin:22px 34px 0 auto;width:max-content;max-width:420px;background:#3797f0;color:#fff;font:400 40px 'Segoe UI',Arial;padding:18px 30px;border-radius:40px">this is so you</div>
   </div>`;
  const html = `<div class="cam" id="s6-cam">
   ${tab("s6-tab", 135, 330, "THE FIX", { bg: C.yellow, color: C.ink, size: 40 })}
   ${headMix("s6-head", 135, 410, 835, [["Lead with", 86], ["[[one detail]]", 86]])}
   ${phone("s6-ph", 220, 640, feed + dm, { z: 5 })}
   ${el("s6-loop", 380, 1010, 360, 340, scribbleLoop(360, 340, 21, C.red, 10), { z: 26 })}
   ${noteB("s6-n1", 660, 930, "this!", { size: 88, w: 260 })}
   ${el("s6-arr", 600, 1330, 260, 230, arrowSVG(260, 230, 240, 220, 40, 20, -0.25, 6, C.red, 10), { z: 26 })}
   ${noteB("s6-n2", 130, 1690, "the thing they point at", { size: 66, w: 800 })}
  </div>`;
  const js = `
  setRot('#s6-ph',-1.5); setRot('#s6-n1',-8); setRot('#s6-n2',-3); setRot('#s6-tab',-1.5);
  whip('#s6-stage','s6-ca',-1,0,0.3);
  slam('#s6-tab',0.02,{from:1.6}); /*HIT@0.02:label:THE FIX tab*/
  slam('#s6-head',${t(P("p19"))},{from:1.3});
  Z('#s6-head-hl0',{scaleX:0}); hl('#s6-head-hl0',${t(Wd("p19", "detail"))},0.35);
  slideIn('#s6-ph',0.12,{y:900,dur:0.45,ease:'expo.out'}); /*HIT@0.12:slide-in:phone rises with the fireplace post*/
  Z('#s6-dm',{opacity:0});
  push('#s6-cam',0,${t(b)},1.0,1.03,0,-6);
  hide('#s6-loop'); tl.set('#s6-loop',{opacity:1},${t(Wd("p20", "fireplace"))}); draw('#s6-loop',${t(Wd("p20", "fireplace"))},0.45);
  slam('#s6-n1',${t(Wd("p20", "fireplace")) + 0.3},{rot:-8,from:1.6});
  tl.fromTo('#s6-p-img img',{scale:1},{scale:1.12,duration:1.2,ease:'power2.out',transformOrigin:'50% 45%',immediateRender:false},${t(Wd("p20", "stone"))}); /*HIT@${t(Wd("p20", "stone"))}:camera move:push into the fireplace*/
  hide('#s6-arr'); tl.set('#s6-arr',{opacity:1},${t(Wd("p21", "points"))}); draw('#s6-arr',${t(Wd("p21", "points"))},0.3);
  slam('#s6-n2',${t(Wd("p21", "points")) + 0.15},{rot:-3,from:1.4});
  // "and says: this is so you" -> annotations clear, DM screen slides over, message sends
  out('#s6-loop',${t(P("p22"))},{dur:0.15}); out('#s6-n1',${t(P("p22"))},{dur:0.15}); out('#s6-arr',${t(P("p22"))},{dur:0.15}); out('#s6-n2',${t(P("p22"))},{dur:0.15});
  tl.fromTo('#s6-dm',{opacity:1,x:620},{x:0,duration:0.35,ease:'power3.out',immediateRender:false},${t(P("p22"))}); /*HIT@${t(P("p22"))}:slide-in:DM thread slides over*/
  tl.fromTo('#s6-msg',{opacity:0,y:40,scale:0.6},{opacity:1,y:0,scale:1,duration:0.3,ease:'back.out(2.5)',transformOrigin:'100% 100%',immediateRender:true},${t(P("p23"))}); /*HIT@${t(P("p23"))}:send:message sent - this is so you*/
  jitter('#s6-head',0.4,${t(b)},{amp:1.2,rot:0.25,seed:13});
  tl.to('#s6-cam',{opacity:0,x:-520,duration:0.13,ease:'power2.in'},${t(b) - 0.13});
  `;
  scene("s6", a, b, html, js, -1);
}

// -------- S7 the brand, named once, softly --------
{
  const a = P("p24"), b = P("p26"), t = loc(a);
  const card = `<div class="card" style="left:0;top:0;width:820px;height:610px;border-radius:10px;padding:46px 56px">
     <img src="assets/img/brand-logo.png" style="width:340px;display:block" alt="your logo"/>
     <div class="h1" id="s7-l1" style="font-size:56px;line-height:1.0;margin-top:34px;text-transform:none;letter-spacing:0">What you do,<br>in one line.</div>
     <div class="h1" id="s7-l2" style="font-size:56px;margin-top:22px;color:${C.red};text-transform:none;letter-spacing:0"><span class="hlw"><span class="hlbar" id="s7-hl" style="clip-path:${roughPoly(400, 90, 61, 9)}"></span><span class="hlt">Try it once.</span></span></div>
     <div class="mono" style="font-size:26px;margin-top:34px;color:#6b6252;letter-spacing:2px">YOURBRAND.EXAMPLE</div>
   </div>`;
  const html = `<div class="cam" id="s7-cam">
   ${el("s7-card", 130, 380, 820, 610, card, { z: 6 })}
   ${el("s7-house", 150, 1110, 780, 600, `<img src="assets/img/st_charles.png" style="width:780px;display:block" alt=""/>`, { z: 5 })}
   ${tape("s7-tp", 430, 1090, 200, 56, 8)}
  </div>`;
  const js = `
  setRot('#s7-card',-1); setRot('#s7-house',3); setRot('#s7-tp',-6);
  whip('#s7-stage','s7-ca',1,0,0.3);
  slideIn('#s7-card',0.04,{y:-900,dur:0.45,ease:'expo.out'}); /*HIT@0.04:slide-in:brand card drops in*/
  Z('#s7-l2',{opacity:0});
  stepIn('#s7-house',0.35,{y:800,rot:3,dur:0.4}); /*HIT@0.35:photo cut-out:photo sticker*/
  pop('#s7-tp',${t(Wd("p24", "easy"))},{rot:-6});
  slam('#s7-l2',${t(P("p25"))},{from:1.3}); /*HIT@${t(P("p25"))}:slam:Try it once*/
  Z('#s7-hl',{scaleX:0}); hl('#s7-hl',${t(Wd("p25", "once"))},0.3);
  push('#s7-cam',0,${t(b)},1.0,1.03,0,-6);
  jitter('#s7-house',0.8,${t(b)},{amp:1.5,rot:0.4,seed:14});
  tl.to('#s7-cam',{opacity:0,x:520,duration:0.13,ease:'power2.in'},${t(b) - 0.13});
  `;
  scene("s7", a, b, html, js);
}

// -------- S8 END: one detail, worth sending --------
{
  const a = P("p26"), b = DUR, t = loc(a);
  const html = `<div class="cam" id="s8-cam">
   ${headMix("s8-head", 135, 390, 835, [["One detail.", 116], ["[[Worth sending.]]", 82]])}
   ${el("s8-print", 150, 740, 780, 600, `<img src="assets/img/pr_fire_close.png" style="width:780px;display:block" alt=""/>`, { z: 5 })}
   ${el("s8-loop", 360, 820, 360, 330, scribbleLoop(360, 330, 23, C.red, 10), { z: 26 })}
   ${el("s8-plane", 640, 1440, 220, 220, planeSVG2(200), { z: 27 })}
  </div>`;
  const js = `
  setRot('#s8-print',-3); setRot('#s8-plane',-10);
  whip('#s8-stage','s8-ca',-1,0,0.3);
  Z('#s8-head > .j > .h1 > div:nth-child(2)',{opacity:0});
  stepIn('#s8-print',0.05,{y:900,rot:-3,dur:0.4}); /*HIT@0.05:photo cut-out:fireplace print lands*/
  hide('#s8-loop'); tl.set('#s8-loop',{opacity:1},${t(Wd("p26", "detail"))}); draw('#s8-loop',${t(Wd("p26", "detail"))},0.4);
  tl.fromTo('#s8-head > .j > .h1 > div:nth-child(2)',{opacity:0,scale:1.4},{opacity:1,scale:1,duration:0.3,ease:'back.out(2.4)',immediateRender:false},${t(P("p27"))}); /*HIT@${t(P("p27"))}:slam:WORTH SENDING*/
  Z('#s8-head-hl0',{scaleX:0}); hl('#s8-head-hl0',${t(Wd("p27", "sending"))},0.35);
  pop('#s8-plane',${t(P("p27")) + 0.1},{rot:-10});
  tl.to('#s8-plane',{x:520,y:-700,rotation:15,duration:1.1,ease:'power2.in'},${t(PE("p27")) + 0.25}); /*HIT@${t(PE("p27")) + 0.25}:whoosh:paper plane leaves (sent)*/
  push('#s8-cam',0,${t(b)},1.0,1.03,0,-6);
  jitter('#s8-print',0.5,${t(b)},{amp:1.5,rot:0.3,seed:15});
  `;
  scene("s8", a, b, html, js);
}

// ---------- write files ----------
fs.mkdirSync("compositions", { recursive: true });
for (const f of fs.readdirSync("compositions")) if (/^s\d+\.html$/.test(f)) fs.unlinkSync("compositions/" + f);
for (const s of scenes) {
  const dur = +(s.b - s.a).toFixed(3);
  const css = (FONTCSS + BASECSS).replaceAll("#ROOT", `#${s.id}`);
  const f = `<template>
<style>${css}</style>
<div id="${s.id}" data-composition-id="${s.id}" data-width="${FW}" data-height="${FH}" data-duration="${dur}" data-layout-allow-overflow data-layout-allow-overlap>
  ${CA(s.id + "-ca")}
  <div class="stage" id="${s.id}-stage">${s.html}</div>
</div>
<script>
(function(){
${LIB}
${s.js}
tl.set({}, {}, ${dur});
window.__timelines["${s.id}"] = tl;
})();
</script>
</template>
`;
  fs.writeFileSync(`compositions/${s.id}.html`, f);
}
const grainSets = []; for (let i = 0; i < Math.ceil(DUR * 12); i++) grainSets.push(`tl.set('#fx-g',{backgroundImage:'url(assets/img/grain${i % 6}.png)',backgroundPosition:'${(i * 37) % 200}px ${(i * 91) % 300}px'},${(i / 12).toFixed(3)});`);
fs.writeFileSync("compositions/fx.html", `<template>
<style>#fx{position:absolute;inset:0;pointer-events:none} #fx .l{position:absolute;inset:0}</style>
<div id="fx" data-composition-id="fx" data-width="${FW}" data-height="${FH}" data-duration="${DUR}" data-layout-ignore>
  <div class="l" id="fx-grunge" style="background:url(assets/img/grunge.png) center/cover;opacity:.2"></div>
  <div class="l" id="fx-g" style="background:url(assets/img/grain0.png);mix-blend-mode:overlay;opacity:.2"></div>
  <div class="l" style="background:radial-gradient(ellipse at 50% 45%,transparent 58%,rgba(60,35,10,.28) 100%)"></div>
</div>
<script>(function(){ const tl=gsap.timeline({paused:true});
${grainSets.join("\n")}
tl.fromTo('#fx-grunge',{x:0,y:0},{x:-30,y:-60,duration:${DUR},ease:'none'},0);
window.__timelines["fx"]=tl; })();</script>
</template>`);
// desk/paper ground: newsprint paper + faint ruled column lines + masthead rule
fs.writeFileSync("compositions/paper.html", `<template>
<style>#paper{position:absolute;inset:0}</style>
<div id="paper" data-composition-id="paper" data-width="${FW}" data-height="${FH}" data-duration="${DUR}" data-layout-ignore>
  <div id="paper-bg" style="position:absolute;inset:-40px;background:url(assets/img/paper.jpg) center/cover;filter:saturate(.55) brightness(1.06)"></div>
  <div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,transparent 0 63px,rgba(60,90,140,.07) 63px 65px)"></div>
  <div style="position:absolute;left:84px;top:0;bottom:0;width:3px;background:rgba(200,60,50,.18)"></div>
  <div style="position:absolute;left:110px;right:110px;top:250px;height:5px;background:#1c1a17;opacity:.85"></div>
  <div style="position:absolute;left:110px;right:110px;top:262px;height:2px;background:#1c1a17;opacity:.85"></div>
</div>
<script>(function(){ const tl=gsap.timeline({paused:true}); tl.fromTo('#paper-bg',{scale:1.0},{scale:1.04,duration:${DUR},ease:'none'},0); window.__timelines["paper"]=tl; })();</script>
</template>`);
const hosts = scenes.map((s) => `      <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${s.a.toFixed(3)}" data-duration="${(s.b - s.a).toFixed(3)}" data-track-index="1" data-track-kind="graphics" data-width="${FW}" data-height="${FH}" style="z-index:10"></div>`).join("\n");
const AUD = fs.existsSync("assets/audio/mix.wav") ? "assets/audio/mix.wav" : (fs.existsSync("assets/audio/voice.wav") && !T.mock ? "assets/audio/voice.wav" : null);
fs.writeFileSync("index.html", `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${FW}, height=${FH}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${FW}px; height: ${FH}px; overflow: hidden; background: ${C.paper}; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="${FW}" data-height="${FH}">
      <div id="paper" data-composition-id="paper" data-composition-src="compositions/paper.html" data-start="0" data-duration="${DUR}" data-track-index="0" data-track-kind="graphics" data-width="${FW}" data-height="${FH}" style="z-index:1"></div>
${hosts}
      <div id="fx" data-composition-id="fx" data-composition-src="compositions/fx.html" data-start="0" data-duration="${DUR}" data-track-index="3" data-track-kind="graphics" data-width="${FW}" data-height="${FH}" style="z-index:60"></div>
${AUD ? `      <audio id="vo" class="clip" src="${AUD}" data-start="0" data-duration="${DUR}" data-track-index="4" data-volume="1"></audio>` : ""}
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`);
// hit list for the sound designer
const hits = [];
for (const s of scenes) for (const m of s.js.matchAll(/\/\*HIT@([0-9.+\-]+):([^:]+):([^*]+)\*\//g)) hits.push({ t: +(s.a + Function(`return (${m[1]})`)()).toFixed(3), type: m[2], what: m[3], scene: s.id });
const AUTO = { slam: "slam", pop: "pop", stepIn: "slide", slideIn: "slide", hl: "marker", draw: "pen" };
const HMM = ["#s3-n1", "#s5-tab"];            // question / "why" beats get a thinking cue
for (const s of scenes) for (const m of s.js.matchAll(/\b(slam|pop|stepIn|slideIn|hl|draw)\(\s*'([^']+)'\s*,\s*([0-9.+\-]+)\s*[,)]/g)) {
  const t = +(s.a + Function(`return (${m[3]})`)()).toFixed(3); if (t < 0.01 && s.id === "s1") continue;   // frame 0 is already landed
  if (hits.some((h) => Math.abs(h.t - t) < 0.06)) continue;                                                   // explicit cue wins a shared frame
  hits.push({ t, type: HMM.includes(m[2]) ? "hmm" : AUTO[m[1]], what: `${m[1]} ${m[2]}`, scene: s.id });
}
for (const s of scenes.slice(1)) hits.push({ t: +s.a.toFixed(3), type: "whip", what: "scene whip " + s.id, scene: s.id });
hits.sort((x, y) => x.t - y.t);
fs.writeFileSync("hits.json", JSON.stringify({ dur: DUR, scenes: scenes.map((s) => ({ id: s.id, a: s.a, b: s.b })), hits }, null, 1));
console.log("scenes", scenes.map((s) => `${s.id} ${s.a.toFixed(2)}-${s.b.toFixed(2)}`).join(" | "), "dur", DUR, "hits", hits.length);
