// Builds index.html for the Swiss poster style. Every frame is a pure function of time: renderAt(t).
// usage: node build.mjs
import fs from "node:fs";

const DUR = 57.6;
const C = { paper: "#F2EFE8", red: "#E1251B", redDk: "#B5160F", ink: "#111111", blue: "#1E50E0", blueDk: "#163096", ice: "#C9D6F7", white: "#FFFFFF", stone: "#8C8A84" };

// ---------- cue times (seconds), taken from the delivered voice take ----------
const Q = {
  s: { s1: 0, s2: 6.30, s3: 8.88, s4: 11.08, s5: 15.00, s6: 21.82, s7: 27.14, s8: 33.96, s9: 36.02, s10: 39.36, s11: 43.64, s12: 49.58, s13: 53.46 },
  pay: 1.62, move: 2.38, fam: [3.44, 3.62, 3.82, 4.04], roll: 4.46, money: 5.16,
  four: 6.82, big: 7.24, catches: 7.84, dock: 8.40,
  running: 9.72, people: 10.30,
  c1: 11.24, age: 12.18, adults: 12.98, mustbe: 13.26, under: 13.84, n45: 14.10,
  c2: 15.18, buy: 16.14, build: 16.72, least: 17.58, n230: 17.88, chf: 19.40, nearly: 20.06, triple: 20.42, eighty: 21.12,
  c3: 22.06, ten: 22.99, leave: 24.04, pay_back: 24.80, all: 25.14, kids: 26.06,
  c4: 27.40, bigone: 28.30, one: 28.58, notswiss: 29.14, need: 30.04, permit: 30.34, which: 31.56, five: 32.38, to10: 32.80, years: 33.18,
  luck: 34.15, world: 34.82, heard: 35.38,
  unluck: 36.20, fine: 37.10, didnot: 37.68, not: 37.94, viral: 38.68,
  about: 39.60, twelve: 39.82, requests: 40.66, approved: 42.06, n21: 42.90,
  twist: 43.92, thats: 44.74, n33: 45.02, newn: 45.36, neigh: 45.84, village: 46.62, n250: 47.36, thats2: 48.52, huge: 48.92,
  even: 49.80, hasto: 50.38, noticed: 50.88, nobody: 51.63, somewhere: 52.06, never: 52.58,
  so: 53.63, packing: 54.26, how: 55.26, old: 55.40,
};
const ORDER = Object.keys(Q.s);

// beats of the music bed (audio/beats.json when it exists, else a 104 BPM grid)
let beats = [];
if (fs.existsSync("../audio/beats.json")) beats = JSON.parse(fs.readFileSync("../audio/beats.json", "utf8")).filter((b) => b < DUR);
if (!beats.length) for (let b = 0; b < DUR; b += 60 / 104) beats.push(+b.toFixed(3));

// ---------- seeded order ----------
function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

// ---------- geometry ----------
function peak(cx, top, halfL, halfR, base, light, dark) {
  const L = [cx - halfL, base], R = [cx + halfR, base], T = [cx, top], foot = [cx + halfR * 0.16, base];
  const h = (base - top) * 0.27, xl = cx - halfL * 0.27, xr = cx + halfR * 0.27;
  return `<polygon points="${L} ${T} ${foot}" fill="${light}"/><polygon points="${T} ${R} ${foot}" fill="${dark}"/>` +
    `<polygon points="${T} ${xr},${top + h} ${cx + halfR * 0.13},${top + h * 0.72} ${cx + halfR * 0.04},${top + h * 1.12} ${cx - halfL * 0.07},${top + h * 0.78} ${xl},${top + h}" fill="${C.white}"/>` +
    `<polygon points="${T} ${xr},${top + h} ${cx + halfR * 0.13},${top + h * 0.72} ${cx + halfR * 0.04},${top + h * 1.12}" fill="${C.ice}"/>`;
}
let winSeed = rng(77);
function chalet(x, y, w, roof, body, win) {
  const h = w * 0.64, rh = w * 0.27, o = w * 0.1;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${body}"/><rect x="${x + w * 0.62}" y="${y}" width="${w * 0.38}" height="${h}" fill="#000" opacity=".22"/>`;
  s += `<polygon points="${x - o},${y + 4} ${x + w / 2},${y - rh} ${x + w + o},${y + 4}" fill="${roof}"/><rect x="${x - o}" y="${y}" width="${w + 2 * o}" height="${Math.max(5, w * 0.045)}" fill="${C.paper}"/>`;
  s += `<rect x="${x}" y="${y + h * 0.8}" width="${w}" height="${h * 0.2}" fill="${C.stone}"/>`;
  const ww = w * 0.13, gap = (w - 3 * ww) / 4;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) s += `<rect class="w" data-k="${winSeed().toFixed(4)}" data-f="${win}" x="${x + gap + c * (ww + gap)}" y="${y + h * 0.16 + r * h * 0.3}" width="${ww}" height="${ww * 1.05}" fill="${win}"/>`;
  return s;
}
function church(x, y, k) {
  return `<rect x="${x}" y="${y}" width="${64 * k}" height="${250 * k}" fill="${C.paper}"/><rect x="${x + 40 * k}" y="${y}" width="${24 * k}" height="${250 * k}" fill="${C.ice}"/>` +
    `<polygon points="${x - 8 * k},${y + 2} ${x + 32 * k},${y - 118 * k} ${x + 72 * k},${y + 2}" fill="${C.ink}"/><circle cx="${x + 32 * k}" cy="${y + 52 * k}" r="${17 * k}" fill="${C.red}"/>` +
    `<rect x="${x + 22 * k}" y="${y + 96 * k}" width="${20 * k}" height="${36 * k}" fill="${C.ink}"/>`;
}
function villageBand(y0, slope, road = C.paper) {
  winSeed = rng(77);
  let s = `<polygon points="-80,${y0 + 185} 1160,${y0 - 45} 1160,1980 -80,1980" fill="${slope}"/>`;
  const houses = [
    [618, 40, 104, 1], [738, 10, 92, 0], [846, 0, 118, 2], [980, -22, 108, 0],
    [330, 120, 96, 0], [438, 100, 122, 2], [574, 128, 100, 0], [800, 108, 126, 1], [942, 96, 140, 2],
    [96, 188, 112, 2], [222, 214, 134, 1], [372, 210, 116, 0], [504, 232, 148, 2], [676, 214, 108, 0], [884, 224, 150, 1],
    [-30, 296, 150, 0], [138, 328, 128, 2], [288, 322, 162, 0], [770, 312, 150, 2], [938, 340, 170, 0],
  ];
  const roofs = [C.ink, C.red, C.ink], bodies = [C.ink, C.ink, C.paper], wins = [C.paper, C.paper, C.ink];
  const drawn = houses.map(([x, dy, w, t]) => ({ y: y0 + dy, svg: chalet(x, y0 + dy, w, t === 0 && slope === C.ink ? C.red : roofs[t], bodies[t], wins[t]) }));
  drawn.push({ y: y0 + 60, svg: church(500, y0 - 40, 0.92) });
  s += drawn.sort((p, q) => p.y - q.y).map((d) => d.svg).join("");
  s += `<polyline points="1160,${y0 + 470} 520,${y0 + 505} 760,${y0 + 556} 120,${y0 + 618} 420,${y0 + 700} -80,${y0 + 795}" fill="none" stroke="${road}" stroke-width="30"/>`;
  return s;
}
const svg = (body, id = "", extra = "") => `<svg ${id ? `id="${id}"` : ""} class="abs" width="1080" height="1920" viewBox="0 0 1080 1920" style="left:0;top:0;overflow:visible;${extra}">${body}</svg>`;
const landscape = (sid, body) => svg(`<g id="${sid}-land">${body}</g>`);

// ---------- shared furniture ----------
function frieze(sid, bg, mods) {
  const m = 270;
  const shape = (kind, col) => ({
    quarter: `<path d="M0 0 H${m} A${m} ${m} 0 0 1 0 ${m} Z" fill="${col}"/>`,
    slope: `<polygon points="0,${m} ${m},${m} ${m},0" fill="${col}"/>`,
    block: `<rect width="${m}" height="${m}" fill="${col}"/>`,
    half: `<path d="M0 ${m} A${m / 2} ${m / 2} 0 0 1 ${m} ${m} Z" fill="${col}"/>`,
    peak: `<polygon points="0,${m} ${m / 2},${m * 0.22} ${m},${m}" fill="${col}"/>`,
    dot: `<circle cx="${m / 2}" cy="${m / 2}" r="${m * 0.34}" fill="${col}"/>`,
    none: "",
  })[kind];
  return `<svg class="abs" width="1080" height="270" viewBox="0 0 1080 270" style="left:0;top:0"><rect width="1080" height="270" fill="${bg}"/>` +
    mods.map(([kind, col, rot = 0], i) => `<g transform="translate(${i * m},0)"><g id="${sid}-m${i}" data-r="${rot}" transform="rotate(${rot} ${m / 2} ${m / 2})">${shape(kind, col)}</g></g>`).join("") + `</svg>`;
}
const header = (sid, ink, fill = C.red, filled = 0) => `
  <div class="abs t" style="left:110px;top:300px;font-size:38px;font-weight:850;color:${ink};letter-spacing:-.01em">ALBINEN<span style="font-weight:500;margin-left:18px">Valais, Switzerland</span></div>
  ${[0, 1, 2, 3].map((i) => `<div class="abs" id="${sid}-q${i}" style="left:${798 + i * 46}px;top:306px;width:34px;height:34px;border:5px solid ${i < filled ? fill : ink};background:${i < filled ? fill : "transparent"}"></div>`).join("")}
  <div class="abs" style="left:110px;top:358px;width:860px;height:6px;background:${ink}"></div>`;
// A block of display lines that slide out of their own masks.
const lines = (id, left, top, size, color, arr, extra = "") =>
  `<div class="abs h" id="${id}" style="left:${left}px;top:${top}px;font-size:${size}px;color:${color};${extra}">${arr.map((s, i) => `<div class="ln" id="${id}-${i}"><span>${s}</span></div>`).join("")}</div>`;
const txt = (id, left, top, size, weight, color, s, extra = "") =>
  `<div class="abs t" id="${id}" style="left:${left}px;top:${top}px;font-size:${size}px;font-weight:${weight};color:${color};${extra}">${s}</div>`;
const rect = (id, x, y, w, h, bg, extra = "") => `<div class="abs" id="${id}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${bg};${extra}"></div>`;
const numeral = (id, n, color) => `<div class="abs h" id="${id}" style="left:668px;top:406px;font-size:440px;color:${color};line-height:.727">${n}</div>`;
const photo = (id, src, x, y, w, h, imgStyle) => `<div class="abs" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;overflow:hidden"><img class="abs" id="${id}" src="${src}" style="${imgStyle}"></div>`;
const asterisk = (id) => `<span id="${id}" style="display:inline-block;width:.4em;height:.4em;margin-left:.07em;vertical-align:.36em"><svg viewBox="-50 -50 100 100" width="100%" height="100%" style="display:block">${[0, 60, 120].map((a) => `<rect x="-11" y="-48" width="22" height="96" fill="${C.red}" transform="rotate(${a})"/>`).join("")}</svg></span>`;
const scene = (sid, bg, body) => `<div class="sc" id="${sid}" style="background:${bg}">${body}</div>`;

// ---------- hook poster (scene 1, and again at the end) ----------
const poster = (p, filled) => `
  ${photo(`${p}-photo`, "assets/duo/valley-blue.png", 0, 0, 1080, 262, "left:0;top:-150px;width:1080px;height:810px")}
  ${rect(`${p}-rule`, 0, 262, 1080, 14, C.red)}
  ${header(p, C.ink, C.red, filled)}
  <div class="abs h" id="${p}-hl" style="left:112px;top:382px;line-height:.9"><div class="ln"><span>Swiss</span></div><div class="ln"><span>village</span></div><div class="ln" style="overflow:visible"><span>pays you${asterisk(`${p}-ast`)}</span></div></div>
  ${landscape(p, peak(250, 1285, 430, 380, 1800, C.blue, C.blueDk) + peak(745, 1262, 330, 420, 1800, C.ink, "#000") + villageBand(1438, C.blueDk))}
  ${rect(`${p}-band`, 0, 962, 1080, 290, C.red)}
  <div id="${p}-bandA">
    <div class="abs h" id="${p}-money" style="left:110px;top:990px;color:${C.white};line-height:1;font-variant-numeric:tabular-nums"></div>
    ${txt(`${p}-sub`, 110, 1184, 44, 700, C.white, `to move in. Family of four.<span style="font-weight:500;margin-left:22px">*4 big catches</span>`)}
  </div>`;

// ---------- scenes ----------
const scenes = [];

// S1 hook
const person = (id, x, y, k, col) => `<g id="${id}" transform="translate(${x},${y})"><g transform="scale(${k})"><circle cx="0" cy="-118" r="28" fill="${col}" stroke="${C.ink}" stroke-width="9"/><path d="M-40 0 V-52 A40 40 0 0 1 40 -52 V0 Z" fill="${col}" stroke="${C.ink}" stroke-width="9"/></g></g>`;
scenes.push(scene("s1", C.paper, poster("s1", 0) +
  svg(person("s1-p0", 170, 1795, 1.22, C.red) + person("s1-p1", 296, 1795, 1.16, C.paper) + person("s1-p2", 402, 1795, 0.8, C.white) + person("s1-p3", 486, 1795, 0.72, C.red))));

// S2 four catches
scenes.push(scene("s2", C.ink,
  frieze("s2", C.red, [["peak", C.ink], ["quarter", C.paper], ["half", C.blue], ["block", C.paper]]) +
  header("s2", C.paper, C.red, 0) +
  lines("s2-hl", 112, 440, 156, C.paper, ["Four big", "catches."]) +
  [0, 1, 2, 3].map((i) => `<div class="abs h" id="s2-b${i}" style="left:${110 + i * 220}px;top:820px;width:200px;height:200px;background:${C.red};transform-origin:0 0;color:${C.paper}"><div id="s2-n${i}" class="h" style="font-size:150px;line-height:200px;text-align:center">${i + 1}</div></div>`).join("") +
  landscape("s2", peak(190, 1350, 420, 360, 1920, C.blueDk, "#0E1F63") + peak(660, 1260, 470, 420, 1920, C.blue, C.blueDk) + peak(1020, 1420, 340, 340, 1920, C.red, C.redDk))));

// S3 running out of people
scenes.push(scene("s3", C.paper,
  frieze("s3", C.blue, [["half", C.paper], ["slope", C.ink], ["none"], ["quarter", C.red, 90]]) +
  header("s3", C.ink, C.red, 0) +
  photo("s3-photo", "assets/duo/village-blue.png", 0, 388, 1080, 552, "left:-415px;top:-300px;width:1630px;height:1080px;transform-origin:62% 55%") +
  rect("s3-tag", 110, 742, 420, 170, C.paper) +
  txt("s3-year", 138, 758, 38, 700, C.ink, "residents, 2010") +
  `<div class="abs h" id="s3-count" style="left:134px;top:812px;font-size:104px;line-height:.82;color:${C.red};font-variant-numeric:tabular-nums">278</div>` +
  lines("s3-hl", 112, 962, 104, C.ink, ["Albinen was", "running out", `<span style="color:${C.red}">of people.</span>`]) +
  landscape("s3", peak(880, 1330, 380, 380, 1820, C.ink, "#000") + villageBand(1440, C.blueDk))));

// S4 catch one
const ageX = (a) => 110 + 860 * ((a - 18) / 42);
let ageTicks = "";
for (let a = 18; a <= 60; a++) ageTicks += `<rect x="${ageX(a) - 3}" y="${1150 - (a % 5 === 0 ? 34 : 16)}" width="6" height="${a % 5 === 0 ? 34 : 16}" fill="${a < 45 ? C.paper : C.ink}"/>`;
scenes.push(scene("s4", C.red,
  frieze("s4", C.paper, [["none"], ["quarter", C.red, 90], ["block", C.ink], ["peak", C.blue]]) +
  header("s4", C.paper, C.ink, 0) +
  numeral("s4-num", 1, C.ink) +
  lines("s4-catch", 112, 430, 136, C.paper, ["Catch", "one."]) +
  lines("s4-title", 112, 420, 200, C.paper, ["Age."]) +
  lines("s4-sub", 112, 626, 52, C.paper, ["Adults", "must be", "under"], "line-height:1.18;letter-spacing:-.015em;font-variation-settings:'opsz' 32,'wght' 650") +
  lines("s4-q", 112, 826, 300, C.redDk, ["??"], "line-height:.86") +
  lines("s4-n45", 112, 826, 300, C.paper, ["45"], "line-height:.86") +
  svg(`<clipPath id="s4-clip"><rect id="s4-cliprect" x="100" y="1080" width="0" height="140"/></clipPath><g clip-path="url(#s4-clip)"><rect x="110" y="1150" width="${ageX(45) - 110}" height="30" fill="${C.paper}"/><rect id="s4-over" x="${ageX(45)}" y="1150" width="${970 - ageX(45)}" height="30" fill="${C.ink}"/>${ageTicks}</g><polygon id="s4-mark" points="-24,1070 24,1070 0,1108" fill="${C.ink}"/>`) +
  txt("s4-l18", 110, 1196, 40, 700, C.paper, "age 18") +
  txt("s4-l45", Math.round(ageX(45) - 24), 1196, 40, 800, C.ink, "45") +
  landscape("s4", peak(300, 1330, 460, 420, 1800, C.ink, "#000") + peak(860, 1390, 380, 380, 1820, C.blue, C.blueDk) + villageBand(1470, C.ink))));

// S5 catch two
const HX = 110, HW = 430, EAVE = 746, BASE = 1206, HH = BASE - EAVE, UNIT = HH * 70 / 200;
const blk = (i) => { const top = Math.max(EAVE, BASE - UNIT * (i + 1)); return { y: top, h: BASE - UNIT * i - top }; };
scenes.push(scene("s5", C.paper,
  frieze("s5", C.ink, [["peak", C.paper], ["block", C.red], ["quarter", C.blue], ["none"]]) +
  header("s5", C.ink, C.red, 1) +
  numeral("s5-num", 2, C.red) +
  lines("s5-catch", 112, 408, 118, C.ink, ["Catch", "two."]) +
  lines("s5-title", 112, 410, 128, C.ink, ["Buy or", "build."]) +
  svg(`<polygon id="s5-roof" points="${HX - 34},${EAVE - 12} ${HX + HW / 2},678 ${HX + HW + 34},${EAVE - 12}" fill="${C.ink}"/>` +
    `<rect x="${HX + 3}" y="${EAVE + 3}" width="${HW - 6}" height="${HH - 6}" fill="none" stroke="${C.ink}" stroke-width="6"/>` +
    `<rect id="s5-house" x="${HX}" y="${EAVE}" width="${HW}" height="${HH}" fill="${C.ink}"/>` +
    [0, 1, 2].map((i) => `<rect id="s5-r${i}" x="${HX}" y="${blk(i).y}" width="${HW}" height="${blk(i).h}" fill="${C.red}"/>`).join("") +
    [1, 2].map((i) => `<rect id="s5-gap${i}" x="${HX}" y="${BASE - UNIT * i - 4}" width="${HW}" height="8" fill="${C.paper}"/>`).join("") +
    `<g id="s5-dim"><rect x="${HX + HW + 22}" y="${EAVE}" width="6" height="${HH}" fill="${C.ink}"/><rect x="${HX + HW + 4}" y="${EAVE}" width="48" height="6" fill="${C.ink}"/><rect x="${HX + HW + 4}" y="${BASE - UNIT}" width="48" height="8" fill="${C.red}"/><rect x="${HX + HW + 4}" y="${BASE - 6}" width="48" height="6" fill="${C.ink}"/></g>`) +
  [["1×", 0], ["2×", 1], ["nearly 3×", 2]].map(([s, i]) => txt(`s5-x${i}`, HX + 26, Math.round(blk(i).y + blk(i).h / 2 - 34), 56, 900, C.paper, s)).join("") +
  lines("s5-home", 606, 760, 58, C.ink, ["a home", "in the", "village"], "line-height:1.14;letter-spacing:-.015em;font-variation-settings:'opsz' 32,'wght' 650") +
  `<div id="s5-lab">${txt("s5-min", 606, EAVE, 40, 600, C.ink, "spend at least")}<div class="abs h" id="s5-n230" style="left:604px;top:${EAVE + 62}px;font-size:92px;color:${C.ink};line-height:.9;font-variant-numeric:tabular-nums">≈$234K</div>${txt("s5-chf", 606, EAVE + 152, 36, 500, C.ink, "= CHF 200,000")}</div>` +
  `<div id="s5-give">${txt("s5-they", 606, Math.round(BASE - UNIT + 18), 40, 700, C.red, "they give")}<div class="abs h" id="s5-n82" style="left:604px;top:${Math.round(BASE - UNIT + 78)}px;font-size:92px;color:${C.red};line-height:.9">≈$82K</div></div>` +
  photo("s5-photo", "assets/duo/chalet-black.png", 0, 1262, 1080, 658, "left:0;top:-68px;width:1080px;height:810px;transform-origin:62% 60%") +
  rect("s5-edge", 0, 1236, 1080, 26, C.red)));

// S6 catch three
const yb = (i) => ({ x: 110 + (i % 5) * 176, y: 756 + Math.floor(i / 5) * 170 });
scenes.push(scene("s6", C.blue,
  frieze("s6", C.ink, [["block", C.paper], ["half", C.red], ["slope", C.blue], ["quarter", C.red, 180]]) +
  header("s6", C.paper, C.red, 2) +
  numeral("s6-num", 3, C.paper) +
  lines("s6-catch", 112, 430, 136, C.paper, ["Catch", "three."]) +
  lines("s6-title", 112, 424, 132, C.paper, ["Ten", "years."]) +
  Array.from({ length: 10 }, (_, i) => `<div class="abs" style="left:${yb(i).x}px;top:${yb(i).y}px;width:156px;height:150px;border:5px solid ${C.paper}"></div><div class="abs" id="s6-y${i}" style="left:${yb(i).x}px;top:${yb(i).y}px;width:156px;height:150px;background:${C.paper}"><div class="t" id="s6-yn${i}" style="position:absolute;left:18px;top:86px;font-size:46px;font-weight:800;color:${C.ink}">${i + 1}</div></div>`).join("") +
  rect("s6-stamp", 110, 1110, 860, 136, C.ink) +
  txt("s6-t1", 142, 1126, 84, 900, C.paper, "Leave? Pay it back.", "letter-spacing:-.035em") +
  txt("s6-t2", 142, 1126, 84, 900, C.paper, "Kids' share too.", "letter-spacing:-.035em") +
  landscape("s6", peak(250, 1340, 440, 420, 1800, C.ink, "#000") + peak(800, 1300, 420, 420, 1820, C.blueDk, "#0E1F63") + villageBand(1460, C.red)) +
  svg(`<g id="s6-mover">${chalet(0, 0, 150, C.paper, C.ink, C.paper)}</g>`)));

// S7 catch four
const yx = (v) => 110 + 860 * (v / 10);
let yTicks = "";
for (let i = 0; i <= 10; i++) yTicks += `<rect x="${yx(i) - (i === 10 ? 8 : i === 0 ? 0 : 4)}" y="${1128 - (i % 5 === 0 ? 40 : 18)}" width="8" height="${i % 5 === 0 ? 40 : 18}" fill="${C.paper}"/>`;
scenes.push(scene("s7", C.ink,
  `<div id="s7-shake" style="position:absolute;left:0;top:0;width:1080px;height:1920px">` +
  frieze("s7", C.red, [["quarter", C.paper], ["peak", C.ink], ["block", C.blue], ["half", C.paper]]) +
  header("s7", C.paper, C.red, 3) +
  svg(`<g id="s7-giant">${peak(540, 748, 700, 700, 2000, C.blue, C.blueDk)}</g>`) +
  numeral("s7-num", 4, C.red) +
  lines("s7-catch", 112, 430, 136, C.paper, ["Catch", "four."]) +
  lines("s7-big", 112, 430, 136, C.paper, ["The big", "one."]) +
  lines("s7-title", 112, 420, 132, C.paper, ["Not", "Swiss?"]) +
  lines("s7-sub", 112, 712, 54, C.paper, ["You need", "permit C."], "line-height:1.18;letter-spacing:-.015em;font-variation-settings:'opsz' 32,'wght' 650") +
  `<div class="abs h" id="s7-ph" style="left:112px;top:866px;font-size:176px;color:#383838;line-height:.9">?? YRS</div>` +
  `<div class="abs h" id="s7-yrs" style="left:112px;top:866px;font-size:176px;color:${C.paper};line-height:.9"><span id="s7-y5" style="display:inline-block">5</span><span id="s7-y10" style="display:inline-block">–10 YRS</span></div>` +
  txt("s7-live", 110, 1040, 40, 600, C.paper, "living in Switzerland first") +
  svg(`<rect x="110" y="1128" width="860" height="34" fill="none" stroke="${C.paper}" stroke-width="3"/><rect id="s7-f5" x="110" y="1128" width="0" height="34" fill="${C.red}"/><rect id="s7-f10" x="${yx(5)}" y="1128" width="0" height="34" fill="${C.blue}"/>${yTicks}`) +
  txt("s7-r0", 110, 1176, 44, 800, C.paper, "0") + txt("s7-r5", Math.round(yx(5) - 13), 1176, 44, 800, C.paper, "5") + txt("s7-r10", 916, 1176, 44, 800, C.paper, "10") +
  landscape("s7", peak(190, 1420, 420, 360, 1960, C.blueDk, "#0E1F63") + peak(640, 1300, 470, 420, 1960, C.blue, C.blueDk) + peak(1010, 1470, 340, 340, 1960, C.red, C.redDk)) +
  `</div>`));

// S8 the whole world heard
const GX = 540, GY = 996, GR = 236, AX = 590, AY = 934;
const rays = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2 + 0.22;
  return { x: AX + Math.cos(a) * 900, y: AY + Math.sin(a) * 900, d: (i * 5) % 14 };
});
scenes.push(scene("s8", C.paper,
  svg(`<circle cx="${GX}" cy="${GY}" r="${GR}" fill="${C.blue}"/><g id="s8-grat" fill="none" stroke="${C.paper}" stroke-width="5">${[0, 1, 2].map((i) => `<ellipse id="s8-mer${i}" cx="${GX}" cy="${GY}" rx="${GR * (0.25 + 0.3 * i)}" ry="${GR}"/>`).join("")}<line x1="${GX - GR}" x2="${GX + GR}" y1="${GY}" y2="${GY}"/><line x1="${GX - 204}" x2="${GX + 204}" y1="${GY - 118}" y2="${GY - 118}"/><line x1="${GX - 204}" x2="${GX + 204}" y1="${GY + 118}" y2="${GY + 118}"/></g>` +
    rays.map((r, i) => `<line id="s8-ray${i}" x1="${r.x}" y1="${r.y}" x2="${r.x}" y2="${r.y}" stroke="${C.red}" stroke-width="7"/><rect id="s8-msg${i}" width="26" height="26" fill="${C.red}"/>`).join("") +
    `<rect id="s8-dot" x="${AX - 28}" y="${AY - 28}" width="56" height="56" fill="${C.red}" stroke="${C.paper}" stroke-width="8"/>`) +
  rect("s8-plate", 0, 270, 1080, 458, C.paper) +
  frieze("s8", C.red, [["dot", C.paper], ["half", C.ink], ["block", C.blue], ["slope", C.ink]]) +
  header("s8", C.ink, C.red, 4) +
  lines("s8-luck", 112, 392, 56, C.red, ["Luckily,"]) +
  lines("s8-hl", 112, 468, 124, C.ink, ["the whole", "world heard."]) +
  landscape("s8", villageBand(1440, C.blueDk))));

// S9 the fine print did not go viral
const cards = Array.from({ length: 12 }, (_, i) => ({ x: 110 + (i % 4) * 220, y: 712 + Math.floor(i / 4) * 96 }));
scenes.push(scene("s9", C.paper,
  frieze("s9", C.ink, [["block", C.red], ["quarter", C.red, 270], ["peak", C.paper], ["dot", C.red]]) +
  header("s9", C.ink, C.red, 4) +
  lines("s9-un", 112, 388, 56, C.red, ["Unluckily..."]) +
  lines("s9-hl", 112, 462, 106, C.ink, ["the fine print", `did <b id="s9-not" style="font-weight:900">not</b> go viral.`]) +
  cards.map((c, i) => `<div class="abs h" id="s9-c${i}" style="left:${c.x}px;top:${c.y}px;width:200px;height:82px;background:${C.red};color:${C.paper};font-size:52px;line-height:82px;text-align:center">$80K!</div>`).join("") +
  `<div class="abs" id="s9-fp" style="left:110px;top:1006px;width:860px;height:244px;background:${C.white};border:6px solid ${C.ink}">` +
    `<div class="abs t" id="s9-fpt" style="left:24px;top:12px;font-size:34px;font-weight:850">The fine print</div>` +
    ["Art. 6 Mindestinvestition", "Art. 12 Anspruchsberechtigte Gesuchsteller", "Art. 16 Rückzahlung", "Art. 17 Eintrag ins Grundbuch", "Art. 21 Periodische Überprüfung"].map((s, i) => `<div class="abs t" id="s9-a${i}" data-layout-ignore style="left:24px;top:${60 + i * 31}px;font-size:25px;font-weight:500">${s}</div>`).join("") +
  `</div>` +
  landscape("s9", peak(260, 1340, 420, 400, 1820, C.blue, C.blueDk) + villageBand(1450, C.red))));

// S10 12,000 vs 21
const bigSq = Array.from({ length: 21 }, (_, k) => ({ c: k % 7, r: Math.floor(k / 7) }));
scenes.push(scene("s10", C.paper,
  frieze("s10", C.blue, [["block", C.red], ["slope", C.ink], ["none"], ["dot", C.paper]]) +
  header("s10", C.ink, C.red, 4) +
  `<div class="abs h" id="s10-n" style="left:112px;top:386px;font-size:188px;line-height:.94;font-variant-numeric:tabular-nums">≈12,000</div>` +
  lines("s10-req", 110, 592, 50, C.ink, ["requests in year one."], "letter-spacing:-.015em;line-height:1.1") +
  `<canvas id="s10-grid" class="abs" width="860" height="408" style="left:110px;top:668px"></canvas>` +
  svg(`<polygon id="s10-wedge" points="110,1076 150,1076 426,1112 110,1112" fill="${C.red}" opacity=".2"/><rect id="s10-box" x="103" y="${668 + 77 * 5.1 - 7}" width="${7 * 860 / 150 + 14}" height="${3 * 5.1 + 14}" fill="none" stroke="${C.red}" stroke-width="6"/>` +
    bigSq.map((_, k) => `<rect id="s10-sq${k}" width="40" height="40" fill="${C.red}"/>`).join("")) +
  `<div class="abs h" id="s10-q" style="left:520px;top:1112px;font-size:182px;color:${C.red};line-height:.727">?</div>` +
  `<div class="abs h" id="s10-21" style="left:462px;top:1112px;font-size:182px;color:${C.red};line-height:.727">21</div>` +
  `<div id="s10-lab">${txt("s10-l1", 690, 1112, 42, 800, C.red, "applications")}${txt("s10-l2", 690, 1160, 42, 800, C.red, "approved")}${txt("s10-l3", 690, 1212, 32, 500, C.red, "by Dec 2025")}</div>` +
  landscape("s10", peak(860, 1330, 420, 380, 1800, C.blue, C.blueDk) + villageBand(1450, C.ink))));

// S11 thirty-three new neighbors, in a village of 245
const CW = 860 / 25;
const sq33 = Array.from({ length: 33 }, (_, i) => {
  const adult = i < 19, s = adult ? 29 : 19;
  return { x: 110 + (i % 25) * CW + (CW - s) / 2, y: 668 + Math.floor(i / 25) * CW + (CW - s) / 2, s };
});
const sq245 = Array.from({ length: 245 }, (_, i) => ({ x: 110 + (i % 25) * CW + 3, y: 818 + Math.floor(i / 25) * CW + 3 }));
scenes.push(scene("s11", C.paper,
  frieze("s11", C.red, [["slope", C.ink, 90], ["block", C.paper], ["peak", C.blue], ["half", C.ink]]) +
  header("s11", C.ink, C.red, 4) +
  lines("s11-twist", 112, 640, 180, C.ink, ["The", `<span style="color:${C.red}">twist?</span>`]) +
  `<div class="abs h" id="s11-33" style="left:112px;top:428px;font-size:250px;color:${C.red};line-height:.727;transform-origin:0% 50%">33</div>` +
  lines("s11-nn", 462, 424, 100, C.ink, ["new", "neighbors."]) +
  lines("s11-huge", 462, 424, 100, C.ink, ["That's", `<span style="color:${C.red}">huge.</span>`]) +
  svg(sq33.map((q, i) => `<rect id="s11-a${i}" x="${q.x}" y="${q.y}" width="${q.s}" height="${q.s}" fill="${C.red}"/>`).join("") +
    `<g id="s11-ghost">` + sq245.map((q) => `<rect x="${q.x + 1.5}" y="${q.y + 1.5}" width="${CW - 9}" height="${CW - 9}" fill="none" stroke="#C9C5BB" stroke-width="3"/>`).join("") + `</g>` +
    sq245.map((q, i) => `<rect id="s11-v${i}" x="${q.x}" y="${q.y}" width="${CW - 6}" height="${CW - 6}" fill="${C.ink}"/>`).join("")) +
  txt("s11-lab1", 110, 746, 38, 700, C.red, "19 adults + 14 children, by Dec 2025") +
  txt("s11-lab2", 110, 1184, 38, 700, C.ink, "the village: 245 residents (2025)") +
  landscape("s11", peak(240, 1330, 430, 420, 1800, C.blue, C.blueDk) + peak(860, 1360, 400, 400, 1820, C.ink, "#000") + villageBand(1480, C.blueDk))));

// S12 lesson
scenes.push(scene("s12", C.paper,
  frieze("s12", C.ink, [["half", C.red], ["none"], ["dot", C.red], ["slope", C.blue]]) +
  header("s12", C.ink, C.red, 4) +
  photo("s12-photo", "assets/duo/village-blue.png", 0, 388, 1080, 550, "left:-415px;top:-300px;width:1630px;height:1080px;transform-origin:62% 55%") +
  `<svg class="abs" width="1080" height="550" viewBox="0 388 1080 550" style="left:0;top:388px;overflow:hidden"><g id="s12-lens" fill="none" stroke="${C.red}" stroke-width="30"><circle cx="0" cy="0" r="212"/><line x1="-150" y1="150" x2="-430" y2="430"/></g></svg>` +
  lines("s12-a", 112, 962, 112, C.ink, ["Even a village", "has to get", `<span style="color:${C.red}">noticed.</span>`], "line-height:.9") +
  lines("s12-b", 112, 972, 92, C.ink, ["Nobody moves", "somewhere they've", `<span style="color:${C.red}">never heard of.</span>`], "line-height:1") +
  landscape("s12", peak(300, 1360, 420, 400, 1800, C.blue, C.blueDk) + peak(880, 1420, 360, 380, 1820, C.ink, "#000") + villageBand(1500, C.red))));

// S13 callback poster
scenes.push(scene("s13", C.paper, poster("s13", 4) +
  `<div id="s13-bandB">${lines("s13-pack", 112, 1038, 124, C.white, ["Still packing?"])}</div>` +
  `<div id="s13-bandC">${lines("s13-how", 112, 986, 98, C.white, ["How old are", "you again?"], "line-height:.92")}</div>` +
  svg(`<g id="s13-ruler"><rect x="110" y="1206" width="${ageX(45) - 110}" height="20" fill="${C.white}"/><rect x="${ageX(45)}" y="1206" width="${970 - ageX(45)}" height="20" fill="${C.ink}"/><polygon id="s13-mark" points="-20,1178 20,1178 0,1204" fill="${C.ink}"/></g>`) +
  txt("s13-45", Math.round(ageX(45) + 40), 1150, 48, 900, C.white, "45?") +
  svg(`<g id="s13-case"><rect x="-34" y="-158" width="68" height="46" fill="none" stroke="${C.paper}" stroke-width="14"/><rect x="-80" y="-120" width="160" height="110" fill="${C.red}" stroke="${C.ink}" stroke-width="10"/><rect x="-80" y="-76" width="160" height="16" fill="${C.paper}"/><circle id="s13-w1" cx="-48" cy="-2" r="17" fill="${C.ink}" stroke="${C.paper}" stroke-width="6"/><circle id="s13-w2" cx="48" cy="-2" r="17" fill="${C.ink}" stroke="${C.paper}" stroke-width="6"/></g>`)));

// ---------- page ----------
const css = `
@font-face{font-family:'InterV';src:url('assets/fonts/Inter-VF.ttf') format('truetype');font-weight:100 900;font-display:block}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:${C.paper}}
#root{position:relative;width:100%;height:100%;overflow:hidden;font-family:'InterV';color:${C.ink};font-kerning:normal;-webkit-font-smoothing:antialiased}
.sc{position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden}
.abs{position:absolute}
.h{font-variation-settings:'opsz' 32,'wght' 900;font-weight:900;letter-spacing:-.045em;line-height:.94;white-space:nowrap}
.t{font-variation-settings:'opsz' 32;letter-spacing:-.015em;white-space:nowrap}
.ln{display:block;width:max-content;overflow:hidden;padding:.1em .08em .22em .08em;margin:-.1em -.08em -.22em -.08em}
.ln>span{display:block}
#wipe{position:absolute;top:0;width:28px;height:1920px;z-index:50;display:none}
`;

const runtime = fs.readFileSync("runtime.js", "utf8");
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=1080, height=1920">
<title>TOFU F: Albinen</title>
<script src="assets/lib/gsap.min.js"></script>
<style>${css}</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1080" data-height="1920">
${scenes.join("\n")}
<div id="wipe"></div>
</div>
<script>
const CFG = ${JSON.stringify({ DUR, Q, ORDER, beats, C, sq33, rays, AX, AY, GX, GY, GR, yb: Array.from({ length: 10 }, (_, i) => yb(i)), ageX45: ageX(45), age18: ageX(18), UNIT, BASE, EAVE })};
${runtime}
</script>
</body>
</html>`;
fs.writeFileSync("index.html", html);
console.log("index.html", Math.round(html.length / 1024), "KB,", scenes.length, "scenes, duration", DUR, "s, beats", beats.length);
