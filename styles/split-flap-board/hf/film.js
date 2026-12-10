// ===== film.js: the story's own scenes (example: "Your house moves to a new city every night"). Rewrite this per topic. =====
// The engine (mkGroup, mkDisplay, lbl, div, blocks, sky, snap, P, outCubic ...) comes from board-core.js.
// Cue times: T (one-off moments) and N (the six nights) come from build.mjs through CFG.
// Rule for every function: output = f(t). No state, no Date.now, no Math.random.
const { T, N } = CFG;

// ---------- art: the house, skylines ----------
function houseSvg(x, y, s = 1, extra = "") {
  return `<svg class="house" style="position:absolute;left:${x}px;top:${y}px;width:${220 * s}px;height:${200 * s}px;${extra}" viewBox="0 0 220 200">
  <ellipse cx="110" cy="190" rx="92" ry="9" fill="#000" opacity=".45"/>
  <rect x="32" y="86" width="156" height="98" fill="${C.cream}"/><rect x="146" y="86" width="42" height="98" fill="#000" opacity=".16"/>
  <polygon points="8,94 110,18 212,94" fill="${C.coral}"/><polygon points="110,18 212,94 168,94 110,50" fill="#000" opacity=".18"/>
  <rect x="150" y="30" width="18" height="40" fill="#B9402D"/><rect x="146" y="26" width="26" height="8" fill="#8E2E20"/>
  <rect x="48" y="108" width="68" height="58" fill="#1A1A1E"/><rect x="52" y="112" width="60" height="50" fill="${C.glass}"/>
  <rect x="58" y="134" width="48" height="16" rx="4" fill="${C.teal}"/><rect x="55" y="140" width="10" height="20" rx="4" fill="#23857F"/><rect x="99" y="140" width="10" height="20" rx="4" fill="#23857F"/><rect x="58" y="148" width="48" height="12" rx="3" fill="#2FA6A0"/>
  <rect x="82" y="112" width="3" height="50" fill="#1A1A1E"/>
  <rect x="132" y="120" width="34" height="64" fill="${C.amber}"/><circle cx="160" cy="154" r="3.2" fill="#6B4A00"/>
  <rect x="26" y="182" width="168" height="6" fill="#00000055"/></svg>`;
}
const CITY = {
  apron: () => sky("#0A0E24", "#202B5C", "ga") + blocks(5, 400, 40, 90, "#10152F", "#FFB81C", 0.1, -10, 1100, 70, 140),
  lisbon: () => sky("#0B1030", "#3A2A5E", "gl") +
    blocks(11, 330, 70, 150, "#1E2652", "#FFC95C", 0.14, -20, 1100, 44, 84, "#7C2B3A") +
    `<circle cx="300" cy="190" r="48" fill="#26306A"/><rect x="252" y="190" width="96" height="140" fill="#26306A"/><rect x="296" y="116" width="8" height="30" fill="#26306A"/>` +
    blocks(23, 420, 60, 130, "#121838", "#FFB81C", 0.2, -20, 1100, 50, 96, "#7C2B3A") +
    `<g transform="translate(730 388)"><rect width="110" height="46" rx="10" fill="#F2B21A"/><rect x="10" y="8" width="26" height="18" fill="#FFE9A8"/><rect x="42" y="8" width="26" height="18" fill="#FFE9A8"/><rect x="74" y="8" width="26" height="18" fill="#FFE9A8"/><circle cx="26" cy="48" r="7" fill="#111"/><circle cx="86" cy="48" r="7" fill="#111"/></g>`,
  serra: () => sky("#050820", "#222E5E", "gs", 110) +
    `<polygon points="-20,330 120,230 230,290 380,170 520,260 650,140 800,250 940,190 1100,280 1100,470 -20,470" fill="#16204A"/>` +
    `<polygon points="380,170 340,210 372,204 392,228 420,206 440,214" fill="#DDE6FF" opacity=".75"/><polygon points="650,140 612,182 644,176 664,200 690,178 712,188" fill="#DDE6FF" opacity=".75"/>` +
    `<polygon points="-20,390 160,300 330,360 520,300 700,370 880,310 1100,380 1100,470 -20,470" fill="#0F1738"/>` +
    [[120, 400], [210, 420], [300, 396], [770, 404], [860, 424], [960, 398]].map(([x, y]) => `<g><rect x="${x}" y="${y}" width="40" height="28" fill="#0A1030"/><polygon points="${x - 4},${y} ${x + 20},${y - 18} ${x + 44},${y}" fill="#0A1030"/><rect x="${x + 8}" y="${y + 8}" width="8" height="9" fill="#FFC95C"/></g>`).join("") +
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => `<polygon points="${60 + i * 88},${446} ${76 + i * 88},${392 - (i % 3) * 12} ${92 + i * 88},${446}" fill="#08102A"/>`).join(""),
  paris: () => sky("#0B1030", "#3B2A60", "gp") +
    `<g fill="#171D49"><polygon points="520,160 536,160 556,330 540,330"/><polygon points="560,160 576,160 556,330 540,330" opacity="0"/></g>` +
    `<polygon points="548,104 560,104 590,330 518,330" fill="#171D49"/><rect x="528" y="236" width="64" height="6" fill="#20285E"/><rect x="534" y="184" width="52" height="5" fill="#20285E"/><circle cx="554" cy="98" r="5" fill="#FFC95C"/><circle cx="554" cy="98" r="22" fill="#FFC95C" opacity=".14"/>` +
    blocks(51, 372, 70, 130, "#232A5A", "#FFD27A", 0.24, -20, 1100, 70, 120, "#161B40") +
    blocks(52, 440, 50, 110, "#141A3C", "#FFB81C", 0.22, -20, 1100, 80, 130, "#0E1330"),
  stetienne: () => sky("#07102A", "#2C3053", "gt") +
    `<polygon points="-20,360 200,300 420,350 640,290 900,340 1100,310 1100,470 -20,470" fill="#161C45"/>` +
    `<g fill="#10153A"><polygon points="640,170 664,170 690,330 612,330"/><rect x="624" y="170" width="56" height="10"/><circle cx="652" cy="156" r="26" fill="none" stroke="#10153A" stroke-width="8"/><circle cx="690" cy="150" r="20" fill="none" stroke="#10153A" stroke-width="8"/><rect x="600" y="330" width="100" height="90"/></g>` +
    [[110, 220], [200, 250], [860, 230], [960, 262]].map(([x, h]) => `<rect x="${x}" y="${440 - h}" width="22" height="${h}" fill="#0E1336"/><ellipse cx="${x + 11}" cy="${440 - h - 14}" rx="26" ry="14" fill="#2A2F5C" opacity=".55"/>`).join("") +
    blocks(61, 440, 40, 88, "#1B2150", "#FFC95C", 0.16, -20, 1100, 60, 110, "#0C1130"),
  hk: () => sky("#0A0A28", "#432062", "gh") +
    `<polygon points="-20,380 200,260 420,330 640,200 860,300 1100,250 1100,470 -20,470" fill="#1A1A4A"/>` +
    blocks(71, 400, 110, 330, "#14184A", "#BFE0FF", 0.36, -10, 1100, 38, 62, null, "#FFC95C") +
    blocks(72, 450, 50, 170, "#0E1238", "#FFC95C", 0.3, -10, 1100, 48, 84, null, "#BFE0FF") +
    `<rect x="130" y="250" width="12" height="60" fill="${C.coral}"/><rect x="790" y="210" width="12" height="70" fill="${C.teal}"/><rect x="520" y="170" width="12" height="52" fill="${C.amber}"/>` +
    `<rect x="0" y="448" width="1080" height="30" fill="#0C2347"/><g opacity=".3">${[452, 462, 470].map((y) => `<rect x="0" y="${y}" width="1080" height="2" fill="#9CB9F5"/>`).join("")}</g>`,
  monaco: () => sky("#0A0E2A", "#1D3A66", "gm") +
    `<polygon points="-20,420 140,250 330,190 520,230 700,170 900,230 1100,300 1100,440 -20,440" fill="#17214A"/>` +
    blocks(31, 380, 90, 250, "#141C42", "#FFC95C", 0.3, 40, 1060, 36, 70) +
    blocks(47, 440, 40, 100, "#0E1431", "#FFB81C", 0.25, -10, 1100, 48, 84) +
    `<rect x="0" y="430" width="1080" height="60" fill="#0C2347"/>` +
    [[120, 400, 1], [440, 420, 1.3], [790, 398, 1.1]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><polygon points="0,0 190,0 160,32 24,32" fill="#E8ECF5"/><rect x="40" y="-22" width="90" height="22" fill="#CFD6E8"/><rect x="60" y="-40" width="40" height="18" fill="#B9C3DD"/><rect x="0" y="32" width="190" height="4" fill="#111" opacity=".3"/></g>`).join(""),
};

// ---------- build: persistent furniture (header with logo and clock, the night view band, the house) ----------
function sofa(s = 1) { return `<svg width="${72 * s}" height="${44 * s}" viewBox="0 0 72 44"><rect x="6" y="6" width="60" height="22" rx="8" fill="${C.ink}"/><rect x="0" y="16" width="16" height="24" rx="7" fill="${C.ink}"/><rect x="56" y="16" width="16" height="24" rx="7" fill="${C.ink}"/><rect x="10" y="24" width="52" height="16" rx="5" fill="${C.ink}"/><rect x="12" y="38" width="6" height="6" fill="${C.ink}"/><rect x="54" y="38" width="6" height="6" fill="${C.ink}"/></svg>`; }
let logoEl, clockD, pips = [], gateEl, houseEl, skyEls = {}, dustEls = [], bandEl, ruleEl;
const tNight = N.map((n) => n.nightW);
const NIGHT_IN = N.map((n) => n.in);

function filmSetup() {
  stage.board = div(stage, "", "position:absolute;left:0;top:0;width:1080px;height:1920px");
  div(stage.board, "bez", "");
  // header
  const hdr = div(stage.board, "", "position:absolute;left:0;top:0;width:1080px;height:300px");
  logoEl = div(hdr, "", `left:110px;top:66px;width:96px;height:96px;border-radius:22px;background:${C.amber};display:flex;align-items:center;justify-content:center;position:absolute`, sofa(1.05));
  div(hdr, "", `position:absolute;left:226px;top:60px;font:700 72px/1 'BC';letter-spacing:.04em;color:${C.cream}`, "COUCH AIR");
  div(hdr, "", `position:absolute;left:228px;top:134px;font:500 26px/1 'JB';letter-spacing:.14em;color:${C.dim}`, "NIGHT DEPARTURES");
  div(hdr, "", `position:absolute;left:110px;top:196px;font:500 24px/1 'JB';letter-spacing:.14em;color:${C.dim}`, "NIGHT");
  for (let k = 0; k < 6; k++) pips.push(div(hdr, "pip", `left:${217 + k * 50}px;top:196px`, String(k + 1)));
  ruleEl = div(stage.board, "rule", "top:350px");
  // clock (a group of its own, always on)
  const cg = { id: "clock", el: hdr, wins: [[0, 999]], displays: [], upd: [] }; GROUPS.push(cg);
  const clk = [["2350", -1], ["0010", NIGHT_IN[0]], ["0055", NIGHT_IN[1]], ["0140", NIGHT_IN[2]], ["0225", NIGHT_IN[3]], ["0310", NIGHT_IN[4]], ["0355", NIGHT_IN[5]], ["0700", T.endIn], ["2350", T.hookBack]];
  mkDisplay({ group: cg, x: 700, y: 66, w: 54, h: 84, fs: 74, color: C.amber, gap: 6, init: clk[0][0].slice(0, 2), sched: clk.slice(1).map(([q, t]) => ({ t, text: q.slice(0, 2), stag: 0.05, cyc: 3 })) });
  mkDisplay({ group: cg, x: 826, y: 66, w: 30, h: 84, fs: 74, color: C.dim, gap: 6, init: ":" });
  mkDisplay({ group: cg, x: 862, y: 66, w: 54, h: 84, fs: 74, color: C.amber, gap: 6, init: clk[0][0].slice(2), sched: clk.slice(1).map(([q, t]) => ({ t: t + 0.12, text: q.slice(2), stag: 0.05, cyc: 3 })) });
  // band: the night view
  bandEl = div(stage.board, "", "position:absolute;left:0;top:1262px;width:1080px;height:658px;overflow:hidden");
  for (const k of Object.keys(CITY)) {
    const s = div(bandEl, "", "position:absolute;left:0;top:0;width:1080px;height:658px;opacity:0");
    s.innerHTML = `<svg width="1080" height="658" viewBox="0 0 1080 658" style="position:absolute;left:0;top:0">${CITY[k]()}</svg>`; skyEls[k] = s;
  }
  div(bandEl, "", "position:absolute;left:0;top:0;width:1080px;height:658px;z-index:10", `<svg width="1080" height="658" viewBox="0 0 1080 658" style="position:absolute;left:0;top:0"><rect x="0" y="470" width="1080" height="196" fill="#14161C"/><rect x="0" y="470" width="1080" height="4" fill="#2C303A"/><rect x="0" y="566" width="1080" height="9" fill="${C.amber}" opacity=".9"/>${Array.from({ length: 9 }, (_, i) => `<circle cx="${60 + i * 120}" cy="${520 + (i % 2) * 6}" r="6" fill="${C.amber}" opacity=".9"/><circle cx="${60 + i * 120}" cy="${520 + (i % 2) * 6}" r="16" fill="${C.amber}" opacity=".15"/>`).join("")}<rect x="0" y="586" width="1080" height="72" fill="#08090C"/></svg>`);
  for (let i = 0; i < 7; i++) dustEls.push(div(bandEl, "", `position:absolute;width:34px;height:34px;border-radius:50%;background:#C9CCE0;opacity:0;z-index:11`));
  houseEl = div(bandEl, "", "position:absolute;left:402px;top:330px;width:275px;height:250px;transform-origin:50% 92%;z-index:12", houseSvg(0, 0, 1.25));
  gateEl = div(bandEl, "mono", `left:110px;top:606px;width:700px;font-size:24px;color:${C.dim};z-index:12`, "FLIGHT 100  ·  GATE 01  ·  SEAT 1A");
  div(bandEl, "", "z-index:12;position:absolute;right:110px;top:600px;width:200px;height:34px;background:repeating-linear-gradient(90deg,#9A9DA8 0 4px,transparent 4px 7px,#9A9DA8 7px 8px,transparent 8px 13px,#9A9DA8 13px 18px,transparent 18px 20px)");
  div(stage.board, "", "position:absolute;left:0;top:1262px;width:1080px;height:26px;background:linear-gradient(#2A2D35,#14151A);border-bottom:2px solid #050506");
  buildGroups();
}

// ---------- scenes ----------
function passHtml(night, to = "???", fields = true) {
  return `<div class="pass-main"><div class="pl">PASSENGER</div><div class="pv">YOUR HOUSE</div>
  <div style="display:flex;gap:44px;margin-top:22px"><div><div class="pl">FROM</div><div class="pv2">LAST NIGHT</div></div><div><div class="pl">TO</div><div class="pv2 to">${to}</div></div><div><div class="pl">SEAT</div><div class="pv2">1A  THE COUCH</div></div></div>
  <div class="sw" style="position:absolute;left:36px;bottom:26px;width:190px;font:700 36px/1.08 'BC';letter-spacing:.05em;color:${C.ink}"><span class="swa">SAME WALLS</span><br><span class="swb">SAME COUCH</span></div>
  <div class="stamp" style="position:absolute;right:24px;bottom:26px;background:${C.coral};color:#fff;font:700 48px/1 'BC';letter-spacing:.03em;padding:6px 18px 3px;white-space:nowrap;transform:rotate(-3deg)">DIFFERENT PRICE</div></div>
  <div class="perf"></div><div class="stub"><div class="pl">NIGHT</div><div class="pv" style="font-size:96px">${night}</div><div class="barcode"></div></div>`;
}
let hookG, endG, unitG, nightG = [], turnG, twistG, lessonG;
const CLAIM = [["YOUR HOUSE", C.cream], ["CHANGES CITY", C.cream], ["EVERY NIGHT", C.amber]];
function buildGroups() {
  // ---- hook (frame 0) and the loop return ----
  hookG = mkGroup("hook", [[0, T.unitIn], [T.hookBack, 999]]);
  lbl(hookG.el, "DEPARTURES  ·  TONIGHT", 110, 314, { color: C.amber });
  CLAIM.forEach(([s, col], i) => mkDisplay({ group: hookG, x: 110, y: 378 + i * 142, w: 66, h: 124, fs: 112, color: col, gap: 5, init: s, sched: [flipBlank(T.hookOut - 0.0 + i * 0.05), { t: T.hookBack + i * 0.12, text: s, stag: 0.035, cyc: 3 }] }));
  hookG.pass = div(hookG.el, "pass", "left:116px;top:836px;width:846px;height:380px;", passHtml("01"));
  // ---- unit ----
  unitG = mkGroup("unit", [[T.unitIn, N[0].in]]);
  lbl(unitG.el, "THE THOUGHT EXPERIMENT", 110, 314, { color: C.amber });
  mkDisplay({ group: unitG, x: 110, y: 380, w: 124, h: 190, fs: 176, color: C.cream, gap: 7, sched: [{ t: T.unitIn + 0.28, text: "100 M²", stag: 0.05, cyc: 4 }, flipBlank(N[0].in - 0.42)] });
  mkDisplay({ group: unitG, x: 110, y: 600, w: 70, h: 104, fs: 92, color: C.amber, gap: 5, sched: [{ t: T.unitSq, text: "1,076 SQ FT", stag: 0.03, cyc: 3 }, flipBlank(N[0].in - 0.4)] });
  unitG.plan = div(unitG.el, "", "position:absolute;left:0;top:0;width:1080px;height:1262px", `<svg width="1080" height="1262" viewBox="0 0 1080 1262" style="position:absolute;left:0;top:0;overflow:visible">
    <g id="plan" fill="none" stroke="${C.amber}" stroke-width="8" stroke-linejoin="round"><rect x="380" y="780" width="320" height="320" pathLength="1000" stroke-dasharray="1000" id="plan-wall"/></g>
    <g id="plan-in" opacity="0"><rect x="404" y="1008" width="130" height="52" rx="12" fill="${C.teal}"/><rect x="396" y="1022" width="34" height="62" rx="12" fill="#23857F"/><rect x="508" y="1022" width="34" height="62" rx="12" fill="#23857F"/>
      <rect x="610" y="1092" width="60" height="10" fill="#0A0B0E"/><line x1="440" y1="860" x2="640" y2="860" stroke="#3a3d47" stroke-width="3" stroke-dasharray="10 10"/><line x1="440" y1="900" x2="640" y2="900" stroke="#3a3d47" stroke-width="3" stroke-dasharray="10 10"/><line x1="440" y1="940" x2="640" y2="940" stroke="#3a3d47" stroke-width="3" stroke-dasharray="10 10"/></g>
    <g id="dimB" opacity="0" stroke="${C.cream}" stroke-width="4" fill="none"><line x1="380" y1="1140" x2="700" y2="1140"/><polyline points="404,1126 380,1140 404,1154"/><polyline points="676,1126 700,1140 676,1154"/></g>
    <g id="dimL" opacity="0" stroke="${C.cream}" stroke-width="4" fill="none"><line x1="336" y1="780" x2="336" y2="1100"/><polyline points="322,804 336,780 350,804"/><polyline points="322,1076 336,1100 350,1076"/></g></svg>`);
  const dl = lbl(unitG.el, "10 M", 380, 1152, { color: C.cream, size: 30, w: 320, align: "center", weight: 700 }); dl.style.opacity = 0; unitG.dlB = dl;
  const dl2 = lbl(unitG.el, "10 M", 190, 928, { color: C.cream, size: 30, w: 120, align: "center", weight: 700 }); dl2.style.opacity = 0; unitG.dlL = dl2;
  // ---- nights ----
  N.forEach((n, k) => nightBuild(n, k));
  // ---- turn ----
  turnBuild();
  // ---- twist ----
  twistBuild();
  // ---- lesson ----
  lessonBuild();
  // ---- end ----
  endG = mkGroup("end", [[T.endIn, T.hookBack]]);
  lbl(endG.el, "TONIGHT  ·  SAME HOUSE  ·  NEW ADDRESS", 110, 314, { color: C.amber });
  mkDisplay({ group: endG, x: 110, y: 380, w: 62, h: 118, fs: 108, color: C.cream, gap: 4, hide: true, sched: [{ t: T.endRow1, text: "WHERE DID YOU", stag: 0.035, cyc: 3 }, flipBlank(T.hookBack - 0.3)] });
  mkDisplay({ group: endG, x: 110, y: 520, w: 56, h: 118, fs: 108, color: C.amber, gap: 4, hide: true, sched: [{ t: T.endRow2, text: "WAKE UP TODAY?", stag: 0.035, cyc: 3 }, flipBlank(T.hookBack - 0.28)] });
  endG.pass = div(endG.el, "pass", "left:116px;top:836px;width:846px;height:380px;", passHtml("07", "???"));
  endG.pass.querySelector(".stamp").style.display = "none"; endG.pass.querySelector(".sw").style.display = "none";
  lbl(endG.el, "TO:  ??? ", 150, 1130, { color: C.ink, size: 1, w: 1 });
}

// ----- one night -----
function nightBuild(n, k) {
  const g = mkGroup("n" + (k + 1), [[n.in, n.out]]); nightG.push(g);
  lbl(g.el, "TO", 110, 314, { color: C.amber });
  g.country = lbl(g.el, n.country, 110, 314, { color: C.dim, w: 860, align: "right" });
  const rows = n.city.length;
  n.city.forEach((s, i) => mkDisplay({ group: g, x: 110, y: 380 + i * (n.cityH + 8), w: n.cityW, h: n.cityH, fs: n.cityFs, color: C.cream, gap: n.cityW > 110 ? 7 : 5, sched: [{ t: n.cityT + i * 0.18, text: s, stag: 0.04, cyc: 3 }, flipBlank(n.outT + i * 0.03)] }));
  lbl(g.el, "YOUR 100 M²  HOUSE  (1,076 SQ FT) IS WORTH ABOUT", 110, 620, { color: C.dim, size: 27 });
  const pw = Math.min(156, Math.floor((860 - 8 * (n.price.length - 1)) / n.price.length));
  mkDisplay({ group: g, x: 110, y: 668, w: pw, h: 244, fs: Math.round(pw * 1.5), color: C.amber, gap: 8, sched: [{ t: n.priceT, text: n.price, stag: 0.06, cyc: n.cyc }, flipBlank(n.outT + 0.06)] });
  n.remark.forEach((s, i) => s && mkDisplay({ group: g, x: 110, y: 934 + i * 70, w: 56, h: 62, fs: 54, color: n.remarkCol, gap: 4, sched: [{ t: n.remarkT + i * 0.12, text: s, stag: 0.035, cyc: 3 }, flipBlank(n.outT + 0.1)] }));
  div(g.el, "rule", "top:1090px");
  g.l1 = lbl(g.el, n.l1, 110, 1104, { color: C.cream, size: 30 });
  g.l2 = lbl(g.el, n.l2, 110, 1146, { color: C.dim, size: 26 });
  g.l3 = lbl(g.el, n.l3, 110, 1184, { color: C.dim, size: 26 });
  g.upd.push((t) => {
    const a = P(t, n.cityT - 0.05, 0.3); g.country.style.opacity = a; g.country.style.transform = `translateX(${(1 - outCubic(a)) * 30}px)`;
    [g.l1, g.l2, g.l3].forEach((e, i) => { const p = P(t, n.priceT + i * 0.08, 0.25); e.style.opacity = p * (t < n.outT + 0.1 ? 1 : 0); e.style.transform = `translateX(${(1 - outCubic(p)) * -24}px)`; });
  });
}

// ----- the turn: six rows, bars to scale -----
function turnBuild() {
  const g = mkGroup("turn", [[T.turnIn, T.twistIn]]); turnG = g;
  lbl(g.el, "SAME HOUSE  ·  SAME COUCH  ·  100 M²", 110, 314, { color: C.amber });
  mkDisplay({ group: g, x: 110, y: 372, w: 62, h: 62, fs: 56, color: C.cream, gap: 3, hide: true, sched: [{ t: T.turnQ1, text: "WHAT WERE YOU", stag: 0.03, cyc: 3 }, flipBlank(T.turnOut)] });
  mkDisplay({ group: g, x: 110, y: 446, w: 62, h: 62, fs: 56, color: C.amber, gap: 3, hide: true, sched: [{ t: T.turnQ2, text: "PAYING FOR?", stag: 0.03, cyc: 3 }, flipBlank(T.turnOut + 0.04)] });
  g.rows = [];
  T.turnRows.forEach((r, i) => {
    const y = 530 + i * 112, t0 = T.turnRowT + i * 0.2;
    const hs = div(g.el, "", `position:absolute;left:104px;top:${y + 4}px;width:75px;height:68px;transform-origin:50% 90%`, houseSvg(0, 0, 0.34));
    const nm = div(g.el, "safe", `position:absolute;left:190px;top:${y + 6}px;font:600 38px/1 'BC';letter-spacing:.06em;color:${C.cream};white-space:nowrap`, r.name);
    const bar = div(g.el, "bar", `left:190px;top:${y + 58}px;width:0px;background:${r.col}`);
    mkDisplay({ group: g, x: 110, y: y + 6, w: 42, h: 62, fs: 54, color: r.col, gap: 4, align: "right", hide: true, sched: [{ t: t0, text: r.price, stag: 0.05, cyc: 5 }, flipBlank(T.turnOut + i * 0.02)] });
    g.rows.push({ hs, nm, bar, t0, w: Math.max(6, (r.v / 6243930) * 520), name: r.name });
  });
  g.cap = lbl(g.el, "BAR LENGTH = PRICE.  LONGEST ÷ SHORTEST = 78X", 110, 1214, { color: C.dim, size: 24 });
  g.upd.push((t) => {
    g.rows.forEach((r, i) => {
      const a = P(t, r.t0 - 0.1, 0.25), out = t >= T.turnOut + i * 0.02 ? 0 : 1;
      r.hs.style.opacity = a * out; r.nm.style.opacity = a * out; r.nm.style.transform = `translateX(${(1 - outCubic(a)) * -30}px)`;
      r.hs.style.transform = `translateY(${-14 * bump(t, r.t0 + 0.05, 0.3)}px) scale(${1 + 0.06 * bump(t, r.t0 + 0.05, 0.3)})`;
      r.bar.style.width = r.w * outCubic(P(t, r.t0 + 0.2, 0.7)) + "px"; r.bar.style.opacity = out;
    });
    g.cap.style.opacity = P(t, T.turnRowT + 1.6, 0.3) * (t < T.turnOut ? 1 : 0);
  });
}

// ----- the twist: two buyers, same city -----
const eyeSvg = (c, id) => `<svg id="${id}" width="64" height="40" viewBox="0 0 64 40"><path d="M2 20 Q32 -6 62 20 Q32 46 2 20Z" fill="none" stroke="${c}" stroke-width="4"/><circle cx="32" cy="20" r="9" fill="${c}"/></svg>`;
function twistBuild() {
  const g = mkGroup("twist", [[T.twistIn, T.twistOut + 0.4]]); twistG = g;
  g.lab = lbl(g.el, "LISBON  ·  SAME CITY  ·  APR 2025 TO MAR 2026", 110, 314, { color: C.amber });
  mkDisplay({ group: g, x: 110, y: 372, w: 56, h: 84, fs: 76, color: C.cream, gap: 4, sched: [{ t: T.twistRow1, text: "WHERE IT SITS", stag: 0.035, cyc: 3 }, { t: T.twistRow2, text: "WHO'S LOOKING?", stag: 0.03, cyc: 3 }, flipBlank(T.twistOut)] });
  const pass = (top, rot, label, val, col, id) => div(g.el, "pass", `left:110px;top:${top}px;width:860px;height:250px;transform:rotate(${rot}deg)`,
    `<div class="pass-main" style="padding:26px 34px"><div class="pl">${label}</div><div style="display:flex;align-items:center;gap:28px;margin-top:14px"><div style="margin-top:6px">${eyeSvg(col, "eye-" + id)}</div><div class="pv" style="font-size:112px">${val} <span style="font-size:44px">/M²</span></div></div></div><div class="perf"></div><div class="stub" style="width:150px"><div class="pl">MEDIAN</div><div class="barcode" style="margin-top:20px"></div></div>`);
  g.pA = pass(500, 1.0, "BUYER BASED ABROAD", "€6,325", C.coral, "a");
  g.ghost = div(g.el, "", `position:absolute;left:110px;top:800px;width:860px;height:250px;border:6px dashed #3A3D47;border-radius:20px;display:flex;align-items:center;justify-content:center;font:600 34px/1 'JB';letter-spacing:.12em;color:#4A4D57;transform:rotate(-1deg)`, "BUYER LIVING IN PORTUGAL ?");
  g.pB = pass(800, -1.0, "BUYER LIVING IN PORTUGAL", "€5,000", C.ink, "b");
  g.stamp = div(g.el, "", `position:absolute;left:536px;top:690px;background:${C.coral};color:#fff;font:700 76px/1 'BC';padding:8px 24px 4px;white-space:nowrap;transform-origin:50% 50%;box-shadow:0 8px 20px rgba(0,0,0,.5)`, `+26.5%<div style="font:700 20px/1.1 'JB';letter-spacing:.08em;margin-top:6px">VS BUYERS LIVING IN PORTUGAL</div>`);
  g.cap = lbl(g.el, "MEDIAN PRICE PER M² OF HOMES SOLD  ·  INE PORTUGAL", 110, 1164, { color: C.dim, size: 24 });
  g.upd.push((t) => {
    g.lab.style.opacity = P(t, T.twistLab, 0.25) * (t < T.twistOut ? 1 : 0);
    const slide = (el, a, rot, side) => { const p = snap(P(t, a, 0.5)); el.style.opacity = t >= a ? (t < T.twistOut ? 1 : 0) : 0; el.style.transform = `translateX(${(1 - p) * side * 1000}px) rotate(${rot + (1 - p) * side * 4}deg)`; };
    slide(g.pA, T.twistA, 1.0, 1); slide(g.pB, T.twistB, -1.0, -1);
    const s = snap(P(t, T.twistStamp, 0.4));
    g.stamp.style.opacity = t >= T.twistStamp && t < T.twistOut ? 1 : 0;
    g.stamp.style.transform = `translateY(${(t >= T.twistStamp ? 0 : 0)}px) rotate(-5deg) scale(${t >= T.twistStamp ? lerp(2.6, 1, s) : 2.6})`;
    g.cap.style.opacity = P(t, T.twistA + 0.2, 0.3) * (t < T.twistOut ? 1 : 0);
    g.ghost.style.opacity = P(t, T.twistA + 0.5, 0.3) * (t < T.twistB ? 1 : 0);
    // the eyes open
    const eA = P(t, T.twistA + 0.2, 0.3), eB = P(t, T.twistB + 0.2, 0.3);
    $("eye-a").style.transform = `scaleY(${0.1 + 0.9 * eA})`; $("eye-b").style.transform = `scaleY(${0.1 + 0.9 * eB})`;
  });
}

// ----- lesson: luckily / unluckily, the sky changes city, the house does not -----
function lessonBuild() {
  const g = mkGroup("lesson", [[T.lessonIn, T.endIn]]); lessonG = g;
  lbl(g.el, "NIGHT  ·  SAME HOUSE  ·  EVERY CITY", 110, 314, { color: C.amber });
  mkDisplay({ group: g, x: 110, y: 372, w: 90, h: 140, fs: 124, color: C.green, gap: 4, hide: true, sched: [{ t: T.luckT, text: "LUCKILY", stag: 0.04, cyc: 3 }, { t: T.unluckT - 0.3, text: "", stag: 0.015, cyc: 1 }] });
  mkDisplay({ group: g, x: 110, y: 372, w: 90, h: 140, fs: 124, color: C.coral, gap: 4, hide: true, sched: [{ t: T.unluckT, text: "UNLUCKILY", stag: 0.035, cyc: 4 }, flipBlank(T.lessonOut)] });
  mkDisplay({ group: g, x: 110, y: 554, w: 56, h: 86, fs: 78, color: C.cream, gap: 4, hide: true, sched: [{ t: T.neverT, text: "IT NEVER MOVES", stag: 0.03, cyc: 3 }, { t: T.unluckT - 0.1, text: "", stag: 0.012, cyc: 1 }, { t: T.dependsT, text: "PRICE DEPENDS", stag: 0.03, cyc: 3 }, flipBlank(T.lessonOut)] });
  mkDisplay({ group: g, x: 110, y: 660, w: 56, h: 86, fs: 78, color: C.amber, gap: 4, hide: true, sched: [{ t: T.lookT, text: "WHO'S LOOKING", stag: 0.03, cyc: 3 }, flipBlank(T.lessonOut + 0.04)] });
  const cols = [C.cream, C.coral, C.teal];
  g.eyes = div(g.el, "", "position:absolute;left:0;top:0;width:1080px;height:1262px", `<svg width="1080" height="1262" viewBox="0 0 1080 1262" style="position:absolute;left:0;top:0;overflow:visible">${cols.map((c, i) => `<g id="le${i}" transform="translate(${230 + i * 310},960)"><path id="lep${i}" d="M-110 0 Q0 -110 110 0 Q0 110 -110 0Z" fill="none" stroke="${c}" stroke-width="12" stroke-linejoin="round"/><circle id="lec${i}" cx="0" cy="18" r="40" fill="${c}"/><circle cx="0" cy="18" r="16" fill="#0A0B0E"/></g>`).join("")}</svg>`);
  g.upd.push((t) => {
    cols.forEach((c, i) => {
      const ta = T.eyeT[i], o = snap(P(t, ta, 0.35));
      const open = lerp(0.04, 1, t >= ta ? o : 0), g2 = $("le" + i);
      g2.setAttribute("transform", `translate(${230 + i * 310},960) scale(1,${open})`);
      g2.style.opacity = P(t, T.neverT - 0.1, 0.3) * (t < T.lessonOut ? 1 : 0);
      $("lec" + i).setAttribute("cx", String(lerp(-26, 0, outCubic(P(t, ta + 0.2, 0.4))))); // each eye turns to look at the house
    });
  });
}

// ---------- the house: flights, hops, landing squash ----------
const FLIGHTS = []; // {a,b,type}
function houseEvents() {
  FLIGHTS.length = 0;
  N.forEach((n, k) => {
    FLIGHTS.push({ type: "in", a: n.land - 0.6, b: n.land });
    if (k < N.length - 1) FLIGHTS.push({ type: "out", a: N[k + 1].in - 0.42, b: N[k + 1].in + 0.04 });
  });
  FLIGHTS.unshift({ type: "out", a: N[0].in - 0.42, b: N[0].in + 0.04, first: true });
  FLIGHTS.sort((p, q) => p.a - q.a);
  // lesson/end: the house stays put (no flights after night 6)
}
houseEvents();
function housePose(t) {
  let x = 0, y = 0, rot = 0, sx = 1, sy = 1, vis = true, landAt = -9;
  let st = "here";
  for (const f of FLIGHTS) {
    if (t < f.a) break;
    if (t < f.b) {
      const u = (t - f.a) / (f.b - f.a);
      if (f.type === "in") { const e = outCubic(u); x = -640 * (1 - e); y = -260 * 4 * u * (1 - u) * (1 - 0.0); rot = -10 * (1 - u); }
      else { const e = u * u; x = 700 * e; y = -240 * 4 * u * (1 - u) * 0.9; rot = 8 * u; }
      return { x, y, rot, sx, sy, vis: true, landAt };
    }
    st = f.type === "in" ? "here" : "away"; if (f.type === "in") landAt = f.b;
  }
  vis = st === "here";
  if (landAt > -9) { const lt = t - landAt; if (lt >= 0 && lt < 0.7) { const k = Math.exp(-lt * 11) * Math.cos(lt * 26); sy = 1 - 0.16 * k; sx = 1 + 0.12 * k; } }
  for (const h of T.hops) { const u = (t - h) / 0.42; if (u > 0 && u < 1) { y -= 70 * 4 * u * (1 - u); const lt = Math.max(0, t - (h + 0.42)); } }
  for (const h of T.hops) { const lt = t - (h + 0.42); if (lt >= 0 && lt < 0.6) { const k = Math.exp(-lt * 12) * Math.cos(lt * 26); sy = 1 - 0.1 * k; sx = 1 + 0.07 * k; } }
  return { x, y, rot, sx, sy, vis, landAt };
}

// ---------- sky timeline (which night view is on) ----------
const CROSS = 0.28;

// ---------- the story's part of each frame; board-core.js calls it after the groups are drawn ----------
function filmFrame(t, cur) {
  // hook pass pieces
  const hp = hookG.pass.style, hsw = hookG.pass;
  const passIn = (t >= T.hookBack) ? snap(P(t, T.hookBack + 0.1, 0.5)) : 1;
  hp.transform = `rotate(-1.6deg) translateY(${(1 - passIn) * 700}px)`;
  const hpo = t >= T.hookOut && t < T.hookBack ? 0 : 1; hp.opacity = hpo;
  const loopBack = t >= T.hookBack;
  hsw.querySelector(".swa").style.opacity = loopBack ? 0 : P(t, T.swalls, 0.2);
  hsw.querySelector(".swb").style.opacity = loopBack ? 0 : P(t, T.scouch, 0.2);
  const stp = hsw.querySelector(".stamp"), sa = snap(P(t, T.diff, 0.35));
  stp.style.opacity = !loopBack && t >= T.diff ? 1 : 0; stp.style.transform = `rotate(-3deg) scale(${lerp(2.4, 1, sa)})`;
  hsw.querySelector(".to").style.opacity = (Math.floor(t * 2.2) % 2 === 0) ? 1 : 0.15;
  endG.pass.style.transform = `rotate(-1.6deg) translateY(${(1 - snap(P(t, T.endPass, 0.5))) * 700}px)`;
  endG.pass.querySelector(".to").style.opacity = (Math.floor(t * 2.2) % 2 === 0) ? 1 : 0.15;
  // unit plan
  const w = $("plan-wall"); w.setAttribute("stroke-dashoffset", String(1000 * (1 - inOut(P(t, T.unitSq - 0.1, 0.9)))));
  $("plan-in").setAttribute("opacity", P(t, T.unitSq + 0.7, 0.3)); $("dimB").setAttribute("opacity", P(t, T.unitSq + 0.4, 0.3)); $("dimL").setAttribute("opacity", P(t, T.unitSq + 0.5, 0.3));
  unitG.dlB.style.opacity = P(t, T.unitSq + 0.45, 0.3); unitG.dlL.style.opacity = P(t, T.unitSq + 0.55, 0.3);
  // sky crossfade
  let si = 0; T.sky.forEach((q, j) => { if (t >= q.t) si = j; });
  const sf = si > 0 ? P(t, T.sky[si].t, CROSS) : 1;
  for (const k of Object.keys(skyEls)) { skyEls[k].style.opacity = 0; skyEls[k].style.zIndex = 0; }
  if (si > 0 && sf < 1) { const pv = skyEls[T.sky[si - 1].id]; pv.style.opacity = 1; pv.style.zIndex = 1; }
  const cs = skyEls[T.sky[si].id]; cs.style.opacity = sf; cs.style.zIndex = 2;
  // the house
  const hz = housePose(t);
  houseEl.style.opacity = hz.vis ? 1 : 0;
  houseEl.style.transform = `translate(${hz.x}px,${hz.y}px) rotate(${hz.rot}deg) scale(${hz.sx},${hz.sy})`;
  // landing dust
  dustEls.forEach((e, i) => {
    const lt = t - hz.landAt, on = hz.landAt > -9 && lt >= 0 && lt < 0.5;
    const dir = i < 3 ? -1 : 1, d = (i % 3) + 1;
    e.style.opacity = on ? 0.5 * (1 - lt / 0.5) : 0;
    e.style.left = `${540 + dir * (90 + d * 34) * (0.4 + outCubic(P(lt, 0, 0.5)) * 1.2) - 17}px`;
    e.style.top = `${495 - (i % 2) * 8 - 18 * outCubic(P(lt, 0, 0.5))}px`;
    e.style.transform = `scale(${0.5 + P(lt, 0, 0.5) * 1.2})`;
  });
  // gate text
  let gate = 1; N.forEach((n, k) => { if (t >= n.in) gate = k + 1; }); if (t < N[0].in) gate = 1;
  gateEl.textContent = `FLIGHT 100  ·  GATE 0${gate}  ·  SEAT 1A`;
  // pips
  let curK = -1; tNight.forEach((q, k) => { if (t >= q) curK = k; });
  pips.forEach((p, k) => {
    const lit = k <= curK && t < T.hookBack, now = k === curK;
    p.style.background = lit ? (now ? C.amber : "#5A4210") : "#1B1D23"; p.style.color = lit ? (now ? C.ink : "#C9A24A") : "#4A4D57";
    p.style.transform = `scale(${1 + 0.35 * bump(t, tNight[k], 0.35)})`;
  });
  // the beat pulse on the logo
  const bp = beatPulse(t); logoEl.style.transform = `scale(${1 + 0.05 * bp})`;
}
