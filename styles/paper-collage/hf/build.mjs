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
function hide(sel){ tl.set(sel,{opacity:0},0); }
function slam(sel,t,{from=1.55,rot=0,dur=0.34,ease='back.out(2.4)',y=0,x=0}={}){ tl.fromTo(sel,{opacity:0,scale:from,rotation:rot+(from>1?-6:6),x:x,y:y},{opacity:1,scale:1,rotation:rot,x:0,y:0,duration:dur,ease,immediateRender:false},t); tl.set(sel,{opacity:0},0); }
function pop(sel,t,{rot=0,dur=0.4}={}){ tl.fromTo(sel,{opacity:0,scale:0.2,rotation:rot-12},{opacity:1,scale:1,rotation:rot,duration:dur,ease:'back.out(2.6)',immediateRender:false},t); tl.set(sel,{opacity:0},0); }
function slideIn(sel,t,{x=0,y=0,rot=0,dur=0.45,ease='power3.out'}={}){ tl.fromTo(sel,{opacity:1,x,y,rotation:rot+(x>0?8:-8)},{x:0,y:0,rotation:rot,duration:dur,ease,immediateRender:false},t); tl.set(sel,{opacity:0},0); tl.set(sel,{opacity:1},t); }
function stepIn(sel,t,{x=0,y=0,rot=0,dur=0.5,fps=12}={}){ const n=Math.max(2,Math.round(dur*fps)); tl.fromTo(sel,{x,y,rotation:rot+ (x>0?10:-10)},{x:0,y:0,rotation:rot,duration:dur,ease:'steps('+n+')',immediateRender:false},t); tl.set(sel,{opacity:0},0); tl.set(sel,{opacity:1},t); }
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
@font-face{font-family:'Archivo Black';src:url('assets/fonts/ArchivoBlack-Regular.ttf') format('truetype');}
@font-face{font-family:'Space Mono';src:url('assets/fonts/SpaceMono-Bold.ttf') format('truetype');font-weight:700;}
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
// TOFU A — "In Japan, your house is worth zero" (Vox collage). Scenes for the Henry v4 1.1x take.
// Rule: ONE hero card at a time; the old hero leaves (out) before the next one lands.
// =====================================================================================
const HITS = [];  // absolute-time sound cues, read by ../audio/build_audio.py
function hit(t, type, what) { HITS.push({ t: +t.toFixed(3), type, what }); return t; }
const CB = `url(assets/img/cardboard.jpg) center/cover`;
// photo card with a white sticker border and a hard paper shadow
function card(id, x, y, w, file, ar, { z = 5, seed = 1, border = 14, filter = "", crop = "center" } = {}) {
  const h = Math.round(w * ar);
  return el(id, x, y, w + 2 * border, h + 2 * border,
    `<div style="width:${w + 2 * border}px;height:${h + 2 * border}px;background:#fffdf6;padding:${border}px;clip-path:${roughPoly(w, h, seed, 7)}"><div style="width:${w}px;height:${h}px;background:url(assets/img/${file}) ${crop}/cover;${filter}"></div></div>`,
    { z, style: "filter:drop-shadow(8px 12px 0 rgba(40,25,10,.28))" });
}
function sticker(id, x, y, w, file, z = 6) { return el(id, x, y, w, "auto", img(file, w), { z, style: "filter:drop-shadow(7px 11px 0 rgba(40,25,10,.28))" }); }
function bg(id, file, { dim = 0.55, sat = 0.8, z = 0, pos = "center" } = {}) {
  return `<div id="${id}" class="abs" style="left:-60px;top:-60px;right:-60px;bottom:-60px;z-index:${z};background:url(assets/img/${file}) ${pos}/cover;filter:brightness(${dim}) saturate(${sat}) contrast(1.05)"></div>`;
}
function ground(id, y, file, seed, z = 2) { // cardboard ground strip with a torn photo inside: fills the bottom 40%
  const ph = 1920 - y - 40;
  return `${strip(id, -60, y, 1200, 1920 - y + 60, CB, seed, z, "t")}` + (file ? el(id + "-ph", 40, y + 70, 1000, ph,
    `<div style="width:1000px;height:${ph}px;background:url(assets/img/${file}) center/cover;clip-path:path('${tornPath(1000, ph, seed + 5, 14, "tblr")}');filter:saturate(.75) sepia(.15)"></div>`, { z: z + 1 }) : "");
}
const S = (l) => L(l).start;
const cut = (l) => +(S(l) - 0.12).toFixed(3);
const BOUNDS = [0, cut("l02"), cut("l03"), cut("l04"), cut("l05"), cut("l06"), cut("l07"), cut("l08"), cut("l09"), cut("l10"), DUR];
const HEART = `<svg viewBox="0 0 260 240" width="260" height="240" style="overflow:visible"><path class="draw" pathLength="1" d="M130,220 C40,150 10,100 30,60 C50,20 110,20 130,75 C150,20 210,20 230,60 C250,100 220,150 130,220 Z" fill="none" stroke="${C.red}" stroke-width="16" stroke-linejoin="round"/></svg>`;

// ---------- S1 HOOK ----------
{
  const a = BOUNDS[0], b = BOUNDS[1], t = loc(a);
  const tJ = W("l01", "Japan"), tZ = W("l01", "zero"), t25 = W("l01", "25"), tY = W("l01", "years");
  hit(tJ, "pop", "label TOKYO JAPAN"); hit(tZ, "sting", "BANG 1: ¥0 stamp re-slams on ZERO"); hit(t25 - 0.2, "slide", "note after ~25 years"); hit(t25 - 0.2, "ticks", "year counter:0.6:0");
  hit(tY + 0.35, "flutter", "house flutter");
  const html = `
  <div class="cam" id="s1-cam">
   ${ground("s1-gr", 1290, "bg_tokyo_street.webp", 11)}
   ${circle("s1-circ", 540, 880, 900, C.yellow, 1)}
   ${burst("s1-burst", 800, 760, 360, C.red, 3, 2, 16)}
   ${sticker("s1-house", 120, 600, 840, "jp_wooden_house.webp", 6)}
   ${stamp("s1-stamp", 520, 820, "¥0", { size: 210, pad: "0px 26px" })}
   ${label("s1-lab", 110, 300, "TOKYO · JAPAN", { size: 34 })}
   ${head("s1-head", 110, 362, 860, ["Your house is", "worth [[zero]]"], { size: 92 })}
   ${note("s1-note", 120, 1150, "after ~<span id='s1-yr'>25</span> years", { size: 92, w: 700 })}
  </div>`;
  const js = `
  setRot('#s1-house',-2); setRot('#s1-stamp',-9); setRot('#s1-note',-4); setRot('#s1-gr',-2);
  push('#s1-cam',0,${t(b)},1.0,1.06,0,-16);
  tl.fromTo('#s1-burst',{rotation:0},{rotation:35,duration:${t(b)},ease:'none'},0);
  jitter('#s1-house',0,${t(b)},{amp:2,rot:0.4,seed:3}); jitter('#s1-stamp',0,${t(b)},{amp:2,rot:0.8,seed:4}); jitter('#s1-burst',0,${t(b)},{amp:2,rot:2,seed:5});
  slam('#s1-lab',${t(tJ)},{from:1.4});
  tl.fromTo('#s1-head-hl0',{scaleX:1},{scaleX:1,duration:0.01,immediateRender:true},0);
  tl.fromTo('#s1-head-hl0',{scaleX:0.1},{scaleX:1,duration:0.25,ease:'power2.out',immediateRender:false},${t(tZ)});
  tl.fromTo('#s1-stamp',{scale:1.9,rotation:-2},{scale:1,rotation:-9,duration:0.2,ease:'power4.out',immediateRender:false},${t(tZ)}); shake('#s1-cam',${t(tZ)},14,6);
  slam('#s1-note',${t(t25 - 0.2)},{rot:-4,from:1.5}); count('#s1-yr',${t(t25 - 0.2)},0.6,0,25,v=>Math.round(v));
  flutter('#s1-house',${t(tY + 0.35)},3); punch('#s1-stage',${t(tY + 0.05)},0.03,0.5);
  `;
  scene("s1", a, b, html, js);
}
// ---------- S2 NOT BROKEN / MINISTRY ----------
{
  const a = BOUNDS[1], b = BOUNDS[2], t = loc(a);
  const tNot = W("l02", "Not"), tBr = W("l02", "broken"), tMin = W("l02", "Land"), tMk = W("l02", "market"), tWr = W("l02", "writes"), tOff = W("l02", "off");
  hit(a, "whoosh", "scene whip S2"); hit(tBr, "pen", "highlight broken"); hit(tBr + 0.42, "pen", "strike through broken"); hit(tBr + 0.5, "pop", "looks fine? note");
  hit(tMin - 0.18, "slide", "house exits"); hit(tMin, "slap", "MLIT document lands"); hit(tWr, "pen", "red strike on building value"); hit(tOff, "stamp", "WRITTEN OFF stamp");
  const html = `
  <div class="cam" id="s2-cam">
   ${ground("s2-gr", 1300, "suburbs.webp", 21)}
   <div class="abs" id="s2-A" style="inset:0">
    ${circle("s2-circ", 540, 900, 860, C.yellow, 1)}
    ${sticker("s2-house", 140, 620, 800, "jp_wooden_house.webp", 6)}
    ${head("s2-head", 110, 330, 860, ["Not because", "it's [[broken]]"], { size: 104 })}
    ${el("s2-strk", 330, 455, 430, 90, scribbleStrike(430, 90, 7, C.red, 14), { z: 24 })}
    ${note("s2-ok", 600, 1150, "looks fine?", { size: 80, w: 400 })}
   </div>
   <div class="abs" id="s2-B" style="inset:0">
    ${label("s2-lab", 110, 300, "JAPAN'S LAND MINISTRY (MLIT) · 2014", { size: 30 })}
    ${el("s2-doc", 110, 380, 860, 760, `<div style="width:860px;height:760px;box-sizing:border-box;background:#fffdf6;padding:44px 46px;clip-path:${roughPoly(860, 760, 33, 8)}">
      <div class="mono" style="font-size:28px;letter-spacing:2px;border-bottom:5px solid ${C.ink};padding-bottom:10px;color:${C.ink}">USED DETACHED HOUSES · MARKET CUSTOM</div>
      <div class="h1" style="font-size:74px;margin-top:34px;color:${C.ink}">building value</div>
      <div class="h1" style="font-size:150px;color:${C.red};margin-top:8px">= ¥0</div>
      <div class="h1" style="font-size:66px;margin-top:20px;color:${C.ink}">after 20–25 years,</div>
      <div class="h1" style="font-size:50px;margin-top:22px;white-space:nowrap;color:${C.ink}"><span class="hlw"><span class="hlbar" id="s2-hl" style="clip-path:${roughPoly(400, 90, 61, 9)}"></span><span class="hlt">whatever its condition</span></span></div>
     </div>`, { z: 10, style: "filter:drop-shadow(10px 14px 0 rgba(40,25,10,.25))" })}
    ${el("s2-bvs", 140, 520, 600, 90, scribbleStrike(600, 90, 17, C.red, 13), { z: 12 })}
    ${stamp("s2-wo", 290, 905, "WRITTEN OFF", { size: 80 })}
    ${src("s2-src", 110, 1180, "MLIT PRESS RELEASE, 31 MAR 2014")}
   </div>
  </div>`;
  const js = `
  setRot('#s2-house',-2); setRot('#s2-ok',-5); setRot('#s2-doc',1.5); setRot('#s2-wo',-10);
  whip('#s2-stage','s2-ca',1,0,0.3); push('#s2-cam',0,${t(b)},1.0,1.05,0,-12);
  jitter('#s2-house',0,${t(tMin)},{amp:2,rot:0.4,seed:7}); jitter('#s2-doc',${t(tMin) + 0.4},${t(b)},{amp:1.5,rot:0.3,seed:8});
  slam('#s2-head',${t(tNot)},{from:1.4}); hl('#s2-head-hl0',${t(tBr)},0.25);
  hide('#s2-strk'); tl.set('#s2-strk',{opacity:1},${t(tBr + 0.42)}); draw('#s2-strk',${t(tBr + 0.42)},0.25);
  pop('#s2-ok',${t(tBr + 0.5)},{rot:-5});
  out('#s2-A',${t(tMin - 0.18)},{dur:0.18,x:-500,scale:1});
  tl.set('#s2-B',{opacity:0},0); tl.set('#s2-B',{opacity:1},${t(tMin)});
  slam('#s2-lab',${t(tMin)},{from:1.3}); stepIn('#s2-doc',${t(tMin)},{y:900,rot:1.5,dur:0.4});
  tl.set('#s2-hl',{scaleX:0},0); hl('#s2-hl',${t(tMk)},0.3);
  hide('#s2-bvs'); tl.set('#s2-bvs',{opacity:1},${t(tWr)}); draw('#s2-bvs',${t(tWr)},0.3);
  slam('#s2-wo',${t(tOff)},{rot:-10,from:2.0,dur:0.22,ease:'power4.out'});
  pop('#s2-src',${t(tMin) + 0.5});
  `;
  scene("s2", a, b, html, js);
}
// ---------- S3 TAX OFFICE: 22 YEARS ----------
{
  const a = BOUNDS[2], b = BOUNDS[3], t = loc(a);
  const tTax = W("l03", "tax"), tGv = W("l03", "gives"), tWd = W("l03", "wooden"), tUL = W("l03", "useful"), t22 = W("l03", "22"), tY = W("l03", "years");
  hit(a, "whoosh", "scene whip S3"); hit(tTax, "pop", "NTA label"); hit(tGv, "slap", "head"); hit(tWd, "slide", "wooden house card"); hit(tUL, "swing", "tag swings in"); hit(t22, "stamp", "22 YRS bump on tag");
  const html = `
  <div class="cam" id="s3-cam">
   ${ground("s3-gr", 1300, "typical.webp", 31)}
   ${burst("s3-burst", 540, 860, 1000, C.ochre, 9, 1, 18)}
   ${label("s3-lab", 110, 300, "NATIONAL TAX AGENCY", { size: 34 })}
   ${head("s3-head", 110, 362, 860, ["A wooden home's", "useful life:"], { size: 76 })}
   ${card("s3-card", 100, 600, 780, "minami.webp", 0.667, { seed: 32 })}
   ${el("s3-tag", 560, 930, 400, 240, priceTag("22 YRS", 400, 240, 92), { z: 9 })}
   ${src("s3-src", 110, 1205, "STATUTORY USEFUL LIFE · WOODEN HOMES · NTA")}
  </div>`;
  const js = `
  setRot('#s3-card',-2.5); setRot('#s3-tag',10);
  whip('#s3-stage','s3-ca',-1,0,0.3); push('#s3-cam',0,${t(b)},1.0,1.06,0,-14);
  tl.fromTo('#s3-burst',{rotation:0},{rotation:-30,duration:${t(b)},ease:'none'},0);
  slam('#s3-lab',${t(tTax)},{from:1.4}); slam('#s3-head',${t(tGv)},{from:1.3});
  slideIn('#s3-card',${t(tWd)},{x:-1100,rot:-2.5,dur:0.4});
  tl.set('#s3-tag',{opacity:0},0); tl.set('#s3-tag',{opacity:1},${t(tUL)});
  tl.fromTo('#s3-tag',{rotation:60,y:-260},{rotation:10,y:0,duration:0.7,ease:'elastic.out(1,0.45)',immediateRender:false},${t(tUL)});
  tl.fromTo('#s3-tag',{scale:1},{scale:1.22,duration:0.12,yoyo:true,repeat:1,ease:'power2.out',immediateRender:false},${t(t22)});
  shake('#s3-cam',${t(t22)},8,4);
  pop('#s3-src',${t(tY)});
  jitter('#s3-card',${t(tWd) + 0.4},${t(b)},{amp:1.5,rot:0.4,seed:9}); jitter('#s3-tag',${t(tUL) + 0.7},${t(b)},{amp:2.5,rot:1.2,seed:10});
  flutter('#s3-card',${t(tY) + 0.3},3);
  `;
  scene("s3", a, b, html, js);
}
// ---------- S4 WHY? EARTHQUAKES. 1981. RISKY ----------
{
  const a = BOUNDS[3], b = BOUNDS[4], t = loc(a);
  const tWhy = W("l04", "Why"), tEQ = W("l04", "Earthquakes"), tTo = W("l04", "toughened"), t81 = W("l04", "1981"), tSo = W("l04", "so"), tOld = W("l04", "older"), tRk = W("l04", "risky");
  hit(a, "whoosh", "scene whip S4"); hit(tWhy, "hmm", "Why? question cue"); hit(tEQ - 0.1, "rumble", "earthquake shake:1.0"); hit(tEQ, "slap", "old house card");
  hit(tTo - 0.15, "whoosh", "1981 card slides in"); hit(t81, "stamp", "1981 slams"); hit(tSo - 0.1, "slide", "old house returns"); hit(tOld, "pop", "BUILT BEFORE 1981 label"); hit(tRk, "tape", "hazard tape rips across");
  const tape2 = `<div style="width:1240px;height:96px;background:repeating-linear-gradient(-45deg,${C.yellow} 0 46px,${C.ink} 46px 92px);box-shadow:0 8px 0 rgba(0,0,0,.25)"></div>`;
  const seis = (() => { const r = rng(44); const pts = []; for (let i = 0; i <= 60; i++) { const k = Math.exp(-Math.pow((i - 26) / 10, 2)); pts.push([i * 14.3, 60 + (r() - 0.5) * 110 * (0.15 + k)]); } return `<svg viewBox="0 0 860 120" width="860" height="120" style="overflow:visible"><path class="draw" pathLength="1" d="${wobblePath(pts, 44, 2)}" fill="none" stroke="${C.red}" stroke-width="7" stroke-linejoin="round"/></svg>`; })();
  const html = `
  <div class="cam" id="s4-cam">
   ${ground("s4-gr", 1300, "bg_demo_shirokane.webp", 41)}
   <div class="abs" id="s4-A" style="inset:0">${circle("s4-circ", 540, 820, 760, C.yellow, 1)}${note("s4-why", 230, 590, "Why?", { size: 240, w: 640 })}</div>
   <div class="abs" id="s4-B" style="inset:0">
     ${head("s4-eq", 110, 300, 860, ["[[Earthquakes]]."], { size: 92 })}
     ${el("s4-seis", 110, 430, 860, 120, seis, { z: 12 })}
     ${card("s4-old", 110, 590, 830, "old_ebisu.webp", 0.753, { seed: 42 })}
   </div>
   <div class="abs" id="s4-C" style="inset:0">
     ${label("s4-bc", 110, 300, "JAPAN'S BUILDING CODE", { size: 34 })}
     ${el("s4-yc", 110, 380, 860, 700, `<div style="width:860px;height:700px;background:#fffdf6;clip-path:path('${tornPath(860, 700, 45, 18, "tblr")}');padding:70px 60px">
        <div class="mono" style="font-size:34px;color:${C.ink};letter-spacing:2px">NEW QUAKE STANDARD</div>
        <div class="h1" id="s4-yr" style="font-size:270px;color:${C.ink};margin-top:30px;letter-spacing:-.03em">1981</div>
        <div class="mono" style="font-size:30px;color:#5a5040;margin-top:24px">TOUGHER RULES FOR NEW BUILDS</div></div>`, { z: 10, style: "filter:drop-shadow(10px 14px 0 rgba(40,25,10,.28))" })}
     ${src("s4-src", 110, 1200, "STATISTICS BUREAU OF JAPAN · MLIT")}
   </div>
   <div class="abs" id="s4-D" style="inset:0">
     ${label("s4-pre", 110, 300, "BUILT BEFORE 1981", { size: 40, bg: C.red })}
     ${card("s4-old2", 110, 400, 830, "old_ebisu.webp", 0.753, { seed: 46, filter: "filter:sepia(.55) saturate(.7)" })}
     ${el("s4-tape", -80, 760, 1240, 96, tape2, { z: 14 })}
     ${note("s4-rk", 560, 1080, "risky?", { size: 130, w: 420 })}
   </div>
  </div>`;
  const js = `
  setRot('#s4-why',-6); setRot('#s4-old',2); setRot('#s4-yc',-1.5); setRot('#s4-old2',-1.5); setRot('#s4-tape',-8); setRot('#s4-rk',-6);
  whip('#s4-stage','s4-ca',1,0,0.3); push('#s4-cam',0,${t(b)},1.0,1.05,0,-12);
  slam('#s4-why',${t(tWhy)},{rot:-6,from:0.4,dur:0.4,ease:'back.out(3)'}); jitter('#s4-why',${t(tWhy)},${t(tEQ)},{amp:3,rot:2,seed:12});
  out('#s4-A',${t(tEQ - 0.14)},{dur:0.14,scale:1.3});
  tl.set('#s4-B',{opacity:0},0); tl.set('#s4-B',{opacity:1},${t(tEQ)});
  slam('#s4-eq',${t(tEQ)},{from:1.5}); hl('#s4-eq-hl0',${t(tEQ) + 0.15},0.3);
  hide('#s4-seis'); tl.set('#s4-seis',{opacity:1},${t(tEQ)}); draw('#s4-seis',${t(tEQ)},0.7);
  slam('#s4-old',${t(tEQ)},{rot:2,from:1.25});
  for (let i=0;i<14;i++) tl.set('#s4-B',{x:((i*37)%21-10)*2.2*(1-i/14),y:((i*53)%17-8)*2.2*(1-i/14),rotation:((i*29)%9-4)*0.25*(1-i/14)},${t(tEQ)}+i/16);
  tl.set('#s4-B',{x:0,y:0,rotation:0},${t(tEQ)}+0.9);
  out('#s4-B',${t(tTo - 0.16)},{dur:0.16,y:-300,scale:1});
  tl.set('#s4-C',{opacity:0},0); tl.set('#s4-C',{opacity:1},${t(tTo - 0.05)});
  slam('#s4-bc',${t(tTo - 0.05)},{from:1.3}); slideIn('#s4-yc',${t(tTo - 0.05)},{x:1100,rot:-1.5,dur:0.35});
  tl.set('#s4-yr',{opacity:0},0); tl.fromTo('#s4-yr',{opacity:0,scale:1.8},{opacity:1,scale:1,duration:0.22,ease:'power4.out',immediateRender:false},${t(t81)});
  pop('#s4-src',${t(t81) + 0.3}); jitter('#s4-yc',${t(t81)},${t(tSo)},{amp:1.5,rot:0.3,seed:13});
  out('#s4-C',${t(tSo - 0.15)},{dur:0.15,x:-900,scale:1});
  tl.set('#s4-D',{opacity:0},0); tl.set('#s4-D',{opacity:1},${t(tSo - 0.02)});
  slideIn('#s4-old2',${t(tSo - 0.02)},{y:1200,rot:-1.5,dur:0.35}); slam('#s4-pre',${t(tOld)},{from:1.4});
  tl.set('#s4-tape',{opacity:0},0); tl.set('#s4-tape',{opacity:1},${t(tRk)}); tl.fromTo('#s4-tape',{x:-1400},{x:0,duration:0.22,ease:'power3.out',immediateRender:false},${t(tRk)});
  slam('#s4-rk',${t(tRk) + 0.1},{rot:-6,from:1.6}); jitter('#s4-old2',${t(tSo)},${t(b)},{amp:1.5,rot:0.4,seed:14});
  `;
  scene("s4", a, b, html, js);
}
// ---------- S5 BUYERS WANT NEW · 1 IN 7 · MOST ----------
{
  const a = BOUNDS[4], b = BOUNDS[5], t = loc(a);
  const tBuy = W("l05", "buyers"), tNew = W("l05", "new"), tOnly = W("l05", "Only"), tOne = W("l05", "one"), t7 = W("l05", "seven"), tSH = W("l05", "secondhand"), tAm = W("l05", "America"), tBr = W("l05", "Britain"), tMost = W("l05", "most");
  hit(a, "whoosh", "scene whip S5"); hit(tBuy, "slide", "new house card"); hit(tNew, "pop", "NEW starburst");
  hit(tOnly - 0.15, "whoosh", "new card exits"); hit(tOne, "slap", "1 IN 7 head");
  const ROT = [-3, 2, -1, 3, -2, 2.5, -4];
  const tiles = []; for (let i = 0; i < 7; i++) { const tt = tOne + 0.1 + i * ((t7 + 0.2 - tOne) / 6); tiles.push(tt); hit(tt, "snap", `tile ${i + 1}`); }
  hit(tSH, "pen", "red loop around the used tile"); hit(tAm - 0.15, "whoosh", "US/UK card in"); hit(tBr, "slide", "UK sticker"); hit(tMost, "stamp", "MOST slams");
  const files = ["rebuild.webp", "bg_tokyo_street.webp", "suburbs.webp", "rebuild.webp", "bg_tokyo_street.webp", "suburbs.webp", "old_ebisu.webp"];
  const tileHTML = files.map((f, i) => { const row = i < 4 ? 0 : 1, col = i < 4 ? i : i - 4; const x = row ? 230 + col * 215 : 120 + col * 215, y = row ? 860 : 640;
    return el(`s5-t${i}`, x, y, 196, 196, `<div style="width:196px;height:196px;background:#fffdf6;padding:9px;box-shadow:5px 7px 0 rgba(40,25,10,.25)"><div style="width:178px;height:144px;background:url(assets/img/${f}) center 30%/cover;${i === 6 ? "filter:sepia(.6) saturate(.6)" : ""}"></div><div class="mono" style="font-size:24px;text-align:center;margin-top:2px;color:${i === 6 ? C.red : C.ink}">${i === 6 ? "USED" : "NEW"}</div></div>`, { z: 8 }); }).join("");
  const html = `
  <div class="cam" id="s5-cam">
   ${ground("s5-gr", 1300, "bg_tokyo_street.webp", 51)}
   <div class="abs" id="s5-A" style="inset:0">
     ${head("s5-h1", 110, 330, 860, ["Buyers want", "[[new]]."], { size: 100 })}
     ${card("s5-new", 110, 640, 820, "rebuild.webp", 0.58, { seed: 52, crop: "center 22%" })}
     ${burst("s5-nb", 840, 640, 300, C.red, 15, 12, 14)}
     ${el("s5-nbt", 690, 590, 300, 100, `<div class="h1" style="font-size:84px;color:#fffdf6;text-align:center">NEW</div>`, { z: 13 })}
   </div>
   <div class="abs" id="s5-B" style="inset:0">
     ${head("s5-h2", 110, 330, 860, ["1 in 7 home sales", "is [[second-hand]]"], { size: 80 })}
     ${tileHTML}
     ${el("s5-loop", 868, 830, 240, 260, scribbleLoop(240, 260, 18, C.red, 9), { z: 12 })}
     ${src("s5-src", 110, 1140, "JAPAN, 2018: 14.5% OF SALES · MLIT")}
   </div>
   <div class="abs" id="s5-C" style="inset:0">
     ${head("s5-h3", 110, 330, 860, ["In America", "or Britain?"], { size: 96 })}
     ${label("s5-us", 140, 560, "USA", { size: 32 })}${label("s5-uk", 600, 560, "UK", { size: 32 })}
     ${sticker("s5-ush", 100, 610, 440, "us_victorian_house.webp", 6)}
     ${sticker("s5-ukh", 560, 640, 440, "uk_oxford_terrace.webp", 6)}
     ${head("s5-most", 200, 930, 700, ["[[Most]]."], { size: 180, color: C.red })}
     ${src("s5-src2", 110, 1205, "MLIT: JAPAN'S SHARE IS 1/6–1/5 OF THEIRS")}
   </div>
  </div>`;
  const js = `
  setRot('#s5-new',1.5); setRot('#s5-loop',8); setRot('#s5-most',-4);
  ${files.map((_, i) => `setRot('#s5-t${i}',${ROT[i]});`).join(" ")}
  whip('#s5-stage','s5-ca',-1,0,0.3); push('#s5-cam',0,${t(b)},1.0,1.05,0,-12);
  slam('#s5-h1',${t(tBuy)},{from:1.3}); slideIn('#s5-new',${t(tBuy)},{x:1100,rot:1.5,dur:0.38});
  pop('#s5-nb',${t(tNew)}); pop('#s5-nbt',${t(tNew)}); hl('#s5-h1-hl0',${t(tNew)},0.25);
  jitter('#s5-new',${t(tBuy) + 0.4},${t(tOnly)},{amp:1.5,rot:0.4,seed:15});
  out('#s5-A',${t(tOnly - 0.15)},{dur:0.15,y:-400,scale:1});
  tl.set('#s5-B',{opacity:0},0); tl.set('#s5-B',{opacity:1},${t(tOne - 0.05)});
  slam('#s5-h2',${t(tOne)},{from:1.3});
  ${tiles.map((tt, i) => `pop('#s5-t${i}',${t(tt)},{rot:${ROT[i]},dur:0.3});`).join(" ")}
  hide('#s5-loop'); tl.set('#s5-loop',{opacity:1},${t(tSH)}); draw('#s5-loop',${t(tSH)},0.4); hl('#s5-h2-hl0',${t(tSH)},0.3);
  pop('#s5-src',${t(tSH) + 0.3});
  out('#s5-B',${t(tAm - 0.15)},{dur:0.15,x:900,scale:1});
  tl.set('#s5-C',{opacity:0},0); tl.set('#s5-C',{opacity:1},${t(tAm - 0.04)});
  slam('#s5-h3',${t(tAm - 0.04)},{from:1.3}); slideIn('#s5-ush',${t(tAm)},{x:-900,dur:0.35}); slam('#s5-us',${t(tAm) + 0.1},{from:1.3});
  slideIn('#s5-ukh',${t(tBr)},{x:900,dur:0.35}); slam('#s5-uk',${t(tBr) + 0.1},{from:1.3});
  slam('#s5-most',${t(tMost)},{rot:-4,from:2.0,dur:0.24,ease:'power4.out'}); hl('#s5-most-hl0',${t(tMost) + 0.12},0.25);
  pop('#s5-src2',${t(tMost) + 0.25});
  jitter('#s5-ush',${t(tAm) + 0.4},${t(b)},{amp:1.5,rot:0.4,seed:16}); jitter('#s5-ukh',${t(tBr) + 0.4},${t(b)},{amp:1.5,rot:0.4,seed:17});
  `;
  scene("s5", a, b, html, js);
}
// ---------- S6 TORN DOWN? THE LADDER ----------
{
  const a = BOUNDS[5], b = BOUNDS[6], t = loc(a);
  const tHow = W("l06", "How"), tTorn = W("l06", "torn"), tDown = W("l06", "down"), tJ = W("l06", "Japan"), t32 = W("l06", "32"), tA = W("l06", "America"), t67 = W("l06", "67"), tE = W("l06", "England"), t81 = W("l06", "81");
  hit(a, "whoosh", "scene whip S6"); hit(tHow, "slap", "question head"); hit(tTorn - 0.1, "excavator", "excavator swings in"); hit(tDown, "hmm", "torn down? question cue");
  hit(tJ - 0.1, "whoosh", "to the ladder"); hit(tJ, "ticks", "Japan bar grows:" + (t32 - tJ).toFixed(2) + ":0"); hit(t32, "slap", "32 lands");
  hit(tA, "ticks", "USA bar grows:" + (t67 - tA).toFixed(2) + ":1"); hit(t67, "slap", "67 lands"); hit(tE, "ticks", "England bar grows:" + (t81 - tE).toFixed(2) + ":2"); hit(t81, "impact", "BANG 2: 81 lands");
  const base = 1240, ppy = 9.2;
  const bars = [["jp", 32, 140, "jp_wooden_house.webp", 250, 0.71, "JAPAN"], ["us", 67, 420, "us_victorian_house.webp", 250, 0.6, "USA"], ["en", 81, 700, "uk_oxford_terrace.webp", 250, 0.505, "ENGLAND"]];
  const barHTML = bars.map(([k, v, x, f, w, ar, nm]) => { const h = Math.round(v * ppy), top = base - h;
    return el(`s6-b${k}`, x, top, 240, h, `<div style="width:240px;height:${h}px;background:${k === "jp" ? C.red : C.ink};box-shadow:8px 0 0 rgba(40,25,10,.25);position:relative"><div class="h1" style="position:absolute;top:18px;width:100%;text-align:center;font-size:104px;color:#fffdf6" id="s6-n${k}">${v}</div><div class="mono" style="position:absolute;bottom:14px;width:100%;text-align:center;font-size:28px;color:#fffdf6">${nm}</div></div>`, { z: 8, style: "transform-origin:50% 100%" })
      + sticker(`s6-s${k}`, x - 5, top - Math.round(w * ar) - 4, w, f, 9); }).join("");
  const html = `
  <div class="cam" id="s6-cam">
   <div class="abs" id="s6-A" style="inset:0">
     ${bg("s6-bg", "bg_demo3.webp", { dim: 0.6, sat: 0.85 })}
     ${el("s6-hp", 90, 300, 900, 270, `<div style="width:900px;height:270px;background:#fffdf6;clip-path:path('${tornPath(900, 270, 61, 14, "tblr")}')"></div>`, { z: 3 })}
     ${head("s6-h1", 130, 365, 840, ["How old is a house", "when it's [[torn down]]?"], { size: 58 })}
     ${sticker("s6-exc", 300, 720, 520, "excavator_ebisu.webp", 7)}
   </div>
   <div class="abs" id="s6-B" style="inset:0">
     ${ground("s6-gr", 1260, "bg_demo2.webp", 62, 1)}
     ${head("s6-h2", 110, 300, 560, ["Age at", "demolition"], { size: 64 })}
     ${src("s6-src", 110, 440, "AVG. YEARS · MLIT EST.")}
     ${barHTML}
   </div>
  </div>`;
  const js = `
  setRot('#s6-exc',4); setRot('#s6-sjp',-3); setRot('#s6-sus',2); setRot('#s6-sen',-2);
  whip('#s6-stage','s6-ca',1,0,0.3); push('#s6-cam',0,${t(b)},1.0,1.05,0,-10);
  tl.fromTo('#s6-bg',{scale:1.0},{scale:1.08,duration:${t(tJ)},ease:'none'},0);
  slam('#s6-h1',${t(tHow)},{from:1.25}); hl('#s6-h1-hl0',${t(tTorn)},0.3);
  tl.set('#s6-exc',{opacity:0},0); tl.set('#s6-exc',{opacity:1},${t(tTorn - 0.1)});
  tl.fromTo('#s6-exc',{x:900,rotation:25},{x:0,rotation:4,duration:0.45,ease:'back.out(1.6)',immediateRender:false},${t(tTorn - 0.1)});
  tl.to('#s6-exc',{rotation:-6,duration:0.25,yoyo:true,repeat:1,ease:'sine.inOut'},${t(tDown) + 0.05});
  out('#s6-A',${t(tJ - 0.12)},{dur:0.12,scale:1.15});
  tl.set('#s6-B',{opacity:0},0); tl.set('#s6-B',{opacity:1},${t(tJ - 0.02)});
  slam('#s6-h2',${t(tJ)},{from:1.3}); pop('#s6-src',${t(tJ) + 0.2});
  ${bars.map(([k], i) => { const t0 = [tJ, tA, tE][i], t1 = [t32, t67, t81][i]; return `
  tl.set(['#s6-b${k}','#s6-s${k}'],{opacity:0},0); tl.set(['#s6-b${k}','#s6-s${k}'],{opacity:1},${t(t0)});
  tl.fromTo('#s6-b${k}',{scaleY:0.02},{scaleY:1,duration:${(t1 - t0).toFixed(3)},ease:'power2.out',immediateRender:false},${t(t0)});
  tl.fromTo('#s6-s${k}',{y:${Math.round(bars[i][1] * ppy)}},{y:0,duration:${(t1 - t0).toFixed(3)},ease:'power2.out',immediateRender:false},${t(t0)});
  tl.set('#s6-n${k}',{opacity:0},0); tl.fromTo('#s6-n${k}',{opacity:0,scale:1.8},{opacity:1,scale:1,duration:0.2,ease:'power4.out',immediateRender:false},${t(t1)});
  jitter('#s6-s${k}',${t(t1)},${t(b)},{amp:1.5,rot:0.6,seed:${20 + i}});`; }).join("")}
  shake('#s6-cam',${t(t81)},16,6); punch('#s6-stage',${t(t81)},0.05,0.5);
  `;
  scene("s6", a, b, html, js);
}
// ---------- S7 LUCKILY: CHEAP ----------
{
  const a = BOUNDS[6], b = BOUNDS[7], t = loc(a);
  const tL = W("l07", "Luckily"), tOld = W("l07", "old"), tCh = W("l07", "cheap");
  hit(a, "whoosh", "scene whip S7"); hit(tL, "pop", "Luckily note"); hit(tOld - 0.1, "slide", "old house card"); hit(tCh, "register", "CHEAP + arrow");
  const html = `
  <div class="cam" id="s7-cam">
   ${ground("s7-gr", 1300, "suburbs.webp", 71)}
   ${burst("s7-burst", 540, 860, 1050, "#9cc46b", 19, 1, 18)}
   ${note("s7-luck", 110, 300, "Luckily…", { size: 120, color: C.ink, w: 700 })}
   ${card("s7-card", 120, 480, 780, "old_ebisu.webp", 0.62, { seed: 72 })}
   ${head("s7-ch", 170, 1010, 760, ["old = [[cheap]]"], { size: 100 })}
   ${el("s7-arr", 820, 500, 180, 300, arrowSVG(180, 300, 90, 10, 90, 280, 0.12, 73, C.red, 14), { z: 22 })}
  </div>`;
  const js = `
  setRot('#s7-card',-1.5); setRot('#s7-luck',-3); setRot('#s7-ch',-2);
  whip('#s7-stage','s7-ca',-1,0,0.28); push('#s7-cam',0,${t(b)},1.0,1.06,0,-10);
  tl.fromTo('#s7-burst',{rotation:0},{rotation:25,duration:${t(b)},ease:'none'},0);
  slam('#s7-luck',${t(tL)},{rot:-3,from:1.5}); slideIn('#s7-card',${t(tOld - 0.1)},{y:1200,rot:-1.5,dur:0.32});
  slam('#s7-ch',${t(tCh)},{rot:-2,from:1.8,dur:0.24}); hl('#s7-ch-hl0',${t(tCh) + 0.1},0.25);
  hide('#s7-arr'); tl.set('#s7-arr',{opacity:1},${t(tCh)}); draw('#s7-arr',${t(tCh)},0.3);
  jitter('#s7-card',${t(tOld) + 0.3},${t(b)},{amp:1.5,rot:0.4,seed:24});
  `;
  scene("s7", a, b, html, js);
}
// ---------- S8 UNLUCKILY: 9 MILLION EMPTY HOMES ----------
{
  const a = BOUNDS[7], b = BOUNDS[8], t = loc(a);
  const tU = W("l08", "Unluckily"), tJp = W("l08", "Japan"), t9 = W("l08", "9"), tEm = W("l08", "empty"), tH = W("l08", "homes");
  hit(tU, "tear", "hard cut: Unluckily"); hit(t9, "thud", "soft thud on 9 MILLION"); hit(t9, "ticks", "counter rolls:" + (tEm - t9).toFixed(2) + ":3"); hit(tEm, "pop", "EMPTY HOMES label"); hit(tJp, "slide", "akiya sticker");
  const ph = ["akiya_hikari.webp", "akiya_yanai.webp", "akiya_tabuse_ph.webp", "akiya_hikari_side.webp"];
  const tilesT = []; let grid = ""; let k = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) { const tt = tJp - 0.1 + k * 0.085; tilesT.push(tt); grid += el(`s8-g${k}`, c * 360, r * 384, 360, 384, `<div style="width:356px;height:380px;background:url(assets/img/${ph[(k * 7) % 4]}) center/cover;filter:brightness(.5) saturate(.7)"></div>`, { z: 1 }); k++; }
  hit(tJp - 0.1, "tiles", "akiya grid fills:" + (k * 0.085).toFixed(2));
  const html = `
  <div class="cam" id="s8-cam">
   <div class="abs" style="inset:0;background:#2b2a22"></div>
   ${grid}
   ${note("s8-un", 110, 300, "Unluckily…", { size: 120, color: "#fffdf6", w: 760 })}
   ${el("s8-cnt", 110, 440, 860, 190, `<div class="h1" style="display:inline-block;font-size:168px;color:${C.ink};background:${C.yellow};padding:10px 22px 0"><span id="s8-num">0</span></div>`, { z: 20 })}
   ${label("s8-eh", 110, 650, "EMPTY HOMES IN JAPAN", { size: 44, bg: C.red })}
   ${sticker("s8-ak", 90, 760, 900, "akiya_tabuse.webp", 8)}
   ${src("s8-src", 110, 1200, "STATISTICS BUREAU OF JAPAN · 2023 SURVEY")}
  </div>`;
  const js = `
  setRot('#s8-un',-3); setRot('#s8-ak',-1.5);
  push('#s8-cam',0,${t(b)},1.0,1.05,0,-10);
  slam('#s8-un',${t(tU)},{rot:-3,from:1.2,dur:0.2});
  ${tilesT.map((tt, i) => `tl.set('#s8-g${i}',{opacity:0},0); tl.fromTo('#s8-g${i}',{opacity:0,scale:0.6},{opacity:1,scale:1,duration:0.18,ease:'back.out(2)',immediateRender:false},${t(tt)});`).join(" ")}
  slideIn('#s8-ak',${t(tJp)},{y:1100,rot:-1.5,dur:0.35});
  tl.set('#s8-cnt',{opacity:0},0); tl.set('#s8-cnt',{opacity:1},${t(t9)}); tl.fromTo('#s8-cnt',{scale:1.25},{scale:1,duration:0.3,ease:'power3.out',immediateRender:false},${t(t9)});
  count('#s8-num',${t(t9)},${(tEm - t9).toFixed(2)},0,9000000,v=>v>=8990000?'9,000,000':(Math.round(v/1000)*1000).toLocaleString('en-US'));
  slam('#s8-eh',${t(tEm)},{from:1.4}); pop('#s8-src',${t(tH)});
  jitter('#s8-ak',${t(tJp) + 0.4},${t(b)},{amp:1.5,rot:0.4,seed:25});
  `;
  scene("s8", a, b, html, js);
}
// ---------- S9 THE TWIST · LAND · VALUE · WANTS ----------
{
  const a = BOUNDS[8], b = BOUNDS[9], t = loc(a);
  const tTw = W("l09", "twist"), tZ = W("l09", "zero"), tBld = W("l09", "building"), tLand = W("l09", "land"), tPr = W("l09", "priced"), tVal = W("l09", "Value"), tWood = W("l09", "wood"), tIts = W("l09", "Its", 2), tWants = W("l09", "wants");
  hit(tTw - 0.6, "swell", "reveal swell into The twist?:0.6"); hit(tTw, "tear", "paper tears open"); hit(tZ - 0.1, "slide", "house + ¥0");
  hit(tBld + 0.1, "peel", "house sticker peels off"); hit(tLand - 0.05, "slap", "empty lot card"); hit(tLand + 0.1, "pen", "yellow loop around the land"); hit(tPr, "pop", "the land note");
  hit(tVal - 0.15, "whoosh", "wood card"); hit(tWood, "pen", "strike WOOD"); hit(tIts - 0.1, "slide", "wants head"); hit(tWants, "chime", "heart on WANTS");
  const html = `
  <div class="cam" id="s9-cam">
   ${ground("s9-gr", 1300, "bg_tokyo_street.webp", 91)}
   <div class="abs" id="s9-T" style="inset:0">
     ${circle("s9-circ", 540, 860, 980, C.yellow, 1)}
     ${note("s9-tw", 170, 640, "The twist?", { size: 190, color: C.ink, w: 800 })}
   </div>
   <div class="abs" id="s9-tearL" style="left:0;top:0;width:560px;height:1920px;z-index:40"><div style="width:560px;height:1920px;background:url(assets/img/paper.jpg) left/cover;clip-path:path('${tornPath(560, 1920, 93, 26, "r")}')"></div></div>
   <div class="abs" id="s9-tearR" style="left:520px;top:0;width:560px;height:1920px;z-index:40"><div style="width:560px;height:1920px;background:url(assets/img/paper.jpg) right/cover;clip-path:path('${tornPath(560, 1920, 94, 26, "l")}')"></div></div>
   <div class="abs" id="s9-q" style="left:290px;top:560px;width:500px;height:640px;z-index:42;text-align:center"><div class="h1" style="font-size:640px;line-height:1;color:${C.red}">?</div></div>
   ${tape("s9-qt", 400, 1180, 280, 70, 43)}
   <div class="abs" id="s9-A" style="inset:0">
     ${head("s9-h1", 110, 330, 860, ["The zero is only", "the [[building]]"], { size: 78 })}
     ${sticker("s9-house", 140, 620, 800, "jp_wooden_house.webp", 6)}
     ${stamp("s9-st", 560, 780, "¥0", { size: 170, pad: "0 22px" })}
   </div>
   <div class="abs" id="s9-B" style="inset:0">
     ${head("s9-h2", 110, 330, 860, ["The [[land]] is priced", "on its own"], { size: 70 })}
     ${card("s9-lot", 110, 560, 830, "lot.webp", 0.70, { seed: 95 })}
     ${el("s9-loop", 150, 900, 760, 330, scribbleLoop(760, 330, 96, C.yellow, 14), { z: 12 })}
     ${note("s9-ln", 600, 1150, "the land", { size: 90, color: C.ink, w: 360 })}
   </div>
   <div class="abs" id="s9-C" style="inset:0">
     ${head("s9-h3", 110, 330, 860, ["Value was never", "the [[wood]]"], { size: 76 })}
     ${el("s9-strk", 320, 405, 290, 90, scribbleStrike(290, 90, 97, C.red, 14), { z: 24 })}
     ${card("s9-wood", 110, 590, 830, "minami.webp", 0.667, { seed: 98 })}
   </div>
   <div class="abs" id="s9-D" style="inset:0">
     ${head("s9-h4", 110, 330, 860, ["It's whether someone", "[[wants]] it"], { size: 60 })}
     ${circle("s9-c2", 540, 880, 760, C.yellow, 1)}
     ${sticker("s9-house2", 160, 640, 760, "jp_wooden_house.webp", 6)}
     ${el("s9-heart", 690, 560, 260, 240, HEART, { z: 22 })}
   </div>
  </div>`;
  const js = `
  setRot('#s9-house',-2); setRot('#s9-st',-9); setRot('#s9-lot',1.5); setRot('#s9-ln',-5); setRot('#s9-wood',-1.5); setRot('#s9-house2',2); setRot('#s9-heart',8); setRot('#s9-tw',-4);
  push('#s9-cam',0,${t(b)},1.0,1.05,0,-12);
  slam('#s9-q',0.04,{from:1.8,rot:-6}); tl.fromTo('#s9-q',{rotation:-6},{rotation:6,duration:0.22,yoyo:true,repeat:1,ease:'sine.inOut',immediateRender:false},0.24);
  pop('#s9-qt',0.12);
  tl.to('#s9-q',{scale:2.2,opacity:0,duration:0.18,ease:'power2.in'},${t(tTw) - 0.02}); tl.to('#s9-qt',{y:-260,rotation:-40,opacity:0,duration:0.25,ease:'power2.in'},${t(tTw)}); tl.set(['#s9-qt','#s9-q'],{opacity:0,visibility:'hidden'},${t(tTw) + 0.3});
  tl.fromTo('#s9-tearL',{x:0},{x:-640,rotation:-4,duration:0.45,ease:'power3.in',immediateRender:true},${t(tTw)}); tl.fromTo('#s9-tearR',{x:0},{x:640,rotation:4,duration:0.45,ease:'power3.in',immediateRender:true},${t(tTw)});
  tl.fromTo('#s9-tw',{scale:0.8},{scale:1.05,duration:${(tZ - tTw).toFixed(2)},ease:'power1.out',immediateRender:true},${t(tTw)});
  out('#s9-T',${t(tZ - 0.15)},{dur:0.15,scale:1.3});
  tl.set('#s9-A',{opacity:0},0); tl.set('#s9-A',{opacity:1},${t(tZ - 0.1)});
  slam('#s9-h1',${t(tZ - 0.08)},{from:1.3}); slideIn('#s9-house',${t(tZ - 0.1)},{y:1100,rot:-2,dur:0.32}); slam('#s9-st',${t(tZ) + 0.05},{rot:-9,from:1.7,dur:0.2});
  hl('#s9-h1-hl0',${t(tBld)},0.3);
  tl.to(['#s9-house','#s9-st'],{y:-1500,rotation:-28,scale:0.85,duration:0.5,ease:'power3.in'},${t(tBld) + 0.1});
  out('#s9-h1',${t(tLand - 0.2)},{dur:0.15,scale:1});
  tl.set('#s9-B',{opacity:0},0); tl.set('#s9-B',{opacity:1},${t(tLand - 0.05)});
  slam('#s9-h2',${t(tLand - 0.05)},{from:1.25}); slideIn('#s9-lot',${t(tLand - 0.05)},{y:1200,rot:1.5,dur:0.32}); hl('#s9-h2-hl0',${t(tLand) + 0.1},0.3);
  hide('#s9-loop'); tl.set('#s9-loop',{opacity:1},${t(tLand) + 0.1}); draw('#s9-loop',${t(tLand) + 0.1},0.5); slam('#s9-ln',${t(tPr)},{rot:-5,from:1.4});
  jitter('#s9-lot',${t(tLand) + 0.4},${t(tVal)},{amp:1.5,rot:0.4,seed:26});
  out('#s9-B',${t(tVal - 0.15)},{dur:0.15,x:-900,scale:1});
  tl.set('#s9-C',{opacity:0},0); tl.set('#s9-C',{opacity:1},${t(tVal - 0.04)});
  slam('#s9-h3',${t(tVal - 0.04)},{from:1.25}); slideIn('#s9-wood',${t(tVal - 0.04)},{x:1100,rot:-1.5,dur:0.32});
  hide('#s9-strk'); tl.set('#s9-strk',{opacity:1},${t(tWood)}); draw('#s9-strk',${t(tWood)},0.25);
  out('#s9-C',${t(tIts - 0.15)},{dur:0.15,y:-500,scale:1});
  tl.set('#s9-D',{opacity:0},0); tl.set('#s9-D',{opacity:1},${t(tIts - 0.06)});
  slam('#s9-h4',${t(tIts - 0.06)},{from:1.25}); pop('#s9-c2',${t(tIts - 0.06)}); slideIn('#s9-house2',${t(tIts - 0.06)},{y:1100,rot:2,dur:0.32});
  hl('#s9-h4-hl0',${t(tWants)},0.3); hide('#s9-heart'); tl.set('#s9-heart',{opacity:1},${t(tWants)}); draw('#s9-heart',${t(tWants)},0.45);
  tl.fromTo('#s9-house2',{scale:1},{scale:1.06,duration:0.2,yoyo:true,repeat:1,immediateRender:false},${t(tWants)});
  `;
  scene("s9", a, b, html, js);
}
// ---------- S10 CALLBACK ----------
{
  const a = BOUNDS[9], b = BOUNDS[10], t = loc(a);
  const t25 = W("l10", "25"), tZ = W("l10", "zero"), tUn = W("l11", "Unless"), tSb = W("l11", "somebody"), tW = W("l11", "wants");
  hit(a, "whoosh", "scene whip S10"); hit(t25, "ticks", "year counter:0.7:4"); hit(tZ, "stampbang", "BANG 3: ¥0 stamp");
  hit(tUn + 0.1, "peel", "stamp lifts off"); hit(tSb, "pop", "unless note"); hit(tW, "chime", "heart draws");
  const html = `
  <div class="cam" id="s10-cam">
   ${ground("s10-gr", 1290, "bg_tokyo_street.webp", 11)}
   ${circle("s10-circ", 540, 880, 900, C.yellow, 1)}
   ${burst("s10-burst", 800, 760, 360, C.red, 3, 2, 16)}
   ${sticker("s10-house", 160, 590, 760, "jp_wooden_house.webp", 6)}
   ${stamp("s10-stamp", 520, 820, "¥0", { size: 210, pad: "0px 26px" })}
   ${head("s10-head", 110, 330, 860, ["<span id='s10-yr'>0</span> years…", "and it hits [[zero]]"], { size: 80 })}
   ${note("s10-un", 130, 1150, "unless somebody wants it", { size: 84, w: 860 })}
   ${el("s10-heart", 690, 540, 260, 240, HEART, { z: 22 })}
  </div>`;
  const js = `
  setRot('#s10-house',-2); setRot('#s10-stamp',-9); setRot('#s10-un',-3); setRot('#s10-heart',8);
  whip('#s10-stage','s10-ca',1,0,0.3); push('#s10-cam',0,${t(b)},1.0,1.07,0,-16);
  tl.fromTo('#s10-burst',{rotation:0},{rotation:35,duration:${t(b)},ease:'none'},0);
  jitter('#s10-house',0,${t(b)},{amp:2,rot:0.4,seed:3}); jitter('#s10-burst',0,${t(b)},{amp:2,rot:2,seed:5});
  slam('#s10-head',${t(t25) - 0.05},{from:1.3}); count('#s10-yr',${t(t25)},0.7,0,25,v=>Math.round(v));
  tl.set('#s10-stamp',{opacity:0},0); tl.fromTo('#s10-stamp',{opacity:0,scale:2.4,rotation:6},{opacity:1,scale:1,rotation:-9,duration:0.2,ease:'power4.out',immediateRender:false},${t(tZ)});
  hl('#s10-head-hl0',${t(tZ)},0.25); shake('#s10-cam',${t(tZ)},16,6);
  tl.to('#s10-stamp',{y:-1500,x:700,rotation:40,duration:0.55,ease:'power3.in'},${t(tUn) + 0.1});
  slam('#s10-un',${t(tSb)},{rot:-3,from:1.4});
  tl.to('#s10-burst',{opacity:0,scale:0.4,duration:0.2,ease:'power2.in'},${t(tW) - 0.2}); hide('#s10-heart'); tl.set('#s10-heart',{opacity:1},${t(tW)}); draw('#s10-heart',${t(tW)},0.45);
  tl.fromTo('#s10-house',{scale:1},{scale:1.05,duration:0.25,yoyo:true,repeat:1,immediateRender:false},${t(tW)});
  `;
  scene("s10", a, b, html, js);
}
fs.writeFileSync("hits.json", JSON.stringify({ dur: DUR, bounds: BOUNDS, hits: HITS.sort((p, q) => p.t - q.t) }, null, 1));
// ---------- write files ----------
fs.mkdirSync("compositions", { recursive: true });
for (const s of scenes) {
  const dur = +(s.b - s.a).toFixed(3);
  const css = BASECSS.replaceAll("#ROOT", `#${s.id}`);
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
// global layers: paper (under) and grain/grunge/vignette (over)
const grainSets = []; for (let i = 0; i < Math.ceil(DUR * 12); i++) grainSets.push(`tl.set('#fx-g',{backgroundImage:'url(assets/img/grain${i % 6}.png)',backgroundPosition:'${(i * 37) % 200}px ${(i * 91) % 300}px'},${(i / 12).toFixed(3)});`);
const fx = `<template>
<style>#fx{position:absolute;inset:0;pointer-events:none} #fx .l{position:absolute;inset:0}</style>
<div id="fx" data-composition-id="fx" data-width="${FW}" data-height="${FH}" data-duration="${DUR}" data-layout-ignore>
  <div class="l" id="fx-grunge" style="background:url(assets/img/grunge.png) center/cover;opacity:.55"></div>
  <div class="l" id="fx-g" style="background:url(assets/img/grain0.png);mix-blend-mode:overlay;opacity:.42"></div>
  <div class="l" style="background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(60,35,10,.32) 100%)"></div>
</div>
<script>(function(){ const tl=gsap.timeline({paused:true});
${grainSets.join("\n")}
tl.fromTo('#fx-grunge',{x:0,y:0},{x:-30,y:-60,duration:${DUR},ease:'none'},0);
window.__timelines["fx"]=tl; })();</script>
</template>`;
fs.writeFileSync("compositions/fx.html", fx);
const paper = `<template>
<style>#paper{position:absolute;inset:0}</style>
<div id="paper" data-composition-id="paper" data-width="${FW}" data-height="${FH}" data-duration="${DUR}" data-layout-ignore>
  <div id="paper-bg" style="position:absolute;inset:-40px;background:url(assets/img/paper.jpg) center/cover"></div>
</div>
<script>(function(){ const tl=gsap.timeline({paused:true}); tl.fromTo('#paper-bg',{scale:1.0},{scale:1.04,duration:${DUR},ease:'none'},0); window.__timelines["paper"]=tl; })();</script>
</template>`;
fs.writeFileSync("compositions/paper.html", paper);

const hosts = scenes.map((s, i) => `      <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${s.a.toFixed(3)}" data-duration="${(s.b - s.a).toFixed(3)}" data-track-index="${s.overlay ? 2 : 1}" data-track-kind="graphics" data-width="${FW}" data-height="${FH}" style="z-index:${s.overlay ? 40 : 10}"></div>`).join("\n");
const index = `<!doctype html>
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
      ${fs.existsSync("assets/audio/voice.wav") ? `<audio id="vo" class="clip" src="assets/audio/voice.wav" data-start="0" data-duration="${T.voice}" data-track-index="4" data-volume="1"></audio>` : ""}
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
fs.writeFileSync("index.html", index);
console.log("scenes", scenes.map((s) => `${s.id} ${s.a.toFixed(2)}-${s.b.toFixed(2)}`).join(" | "), "dur", DUR);
