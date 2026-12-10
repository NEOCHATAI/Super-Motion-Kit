// Builds index.html for the split-flap-board style (example film: "Your house moves to a new city every night").
// Every frame is a pure function of time: renderAt(t) in board-core.js + film.js.
// usage: node build.mjs   -> hf/index.html, audio/cues.json (read by audio/mix.py)
//
// What lives where:  ui.mjs = palette + stylesheet · board-core.js = reusable split-flap engine
//                    build.mjs (this file) = the story's cue data: T (one-off moments) and N (one entry per night) · film.js = its scenes
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { C, css } from "./ui.mjs";
process.chdir(path.dirname(fileURLToPath(import.meta.url)));   // run from anywhere

const DUR = 57.6;

// ---------- cue times (seconds), taken from voice/words.json and phrases.json (node hf/find_words.mjs "night one" ...) ----------
// N: one entry per night/destination. in = the row appears, nightW = the word "night" ... land = the house lands, cityT / priceT = the spoken
// city and price words, cyc = how many random digits the price cycles before locking, remarkT = the comparison row, outT = the board clears.
// city = rows of tiles (cityW x cityH tile size), l1..l3 = the source lines under the price. Every figure needs a source in your SCRIPT.md.
const N = [
  { in: 8.05, nightW: 8.30, land: 8.70, cityT: 9.15, priceT: 10.45, cyc: 7, remarkT: 11.50, outT: 12.0,
    city: ["LISBON"], cityW: 124, cityH: 190, cityFs: 176, country: "PORTUGAL", price: "$575K", remark: ["BOARDING", ""], remarkCol: C.green,
    l1: "MEDIAN  €5,292 PER M²  ·  Q1 2026", l2: "INE PORTUGAL  ·  ×100 M²  ×1.0846 USD/EUR", l3: "= $573,970  ≈ $575K", name: "LISBON", v: 573970, short: "$575K" },
  { in: 12.44, nightW: 12.68, land: 13.25, cityT: 13.70, priceT: 15.18, cyc: 6, remarkT: 16.46, outT: 17.55,
    city: ["SERRA DA", "ESTRELA"], cityW: 100, cityH: 104, cityFs: 96, country: "PORTUGAL  ·  REGION", price: "$80K", remark: ["7X CHEAPER", "THAN LISBON"], remarkCol: C.green,
    l1: "MEDIAN  €734 PER M²  ·  Q1 2026", l2: "INE PORTUGAL  ·  ×100 M²  ×1.0846 USD/EUR", l3: "= $79,610  ≈ $80K  ·  REGION, NOT A CITY", name: "SERRA DA ESTRELA", v: 79610, short: "$80K" },
  { in: 17.96, nightW: 18.22, land: 18.65, cityT: 19.05, priceT: 19.85, cyc: 6, remarkT: 20.2, outT: 20.85,
    city: ["PARIS"], cityW: 124, cityH: 190, cityFs: 176, country: "FRANCE", price: "$1.04M", remark: ["1.8X LISBON", ""], remarkCol: C.amber,
    l1: "MEDIAN  €9,570 PER M²  ·  JAN-SEP 2025", l2: "FRENCH NOTARIES (CSN)  ·  ×1.0846 USD/EUR", l3: "= $1,037,960  ≈ $1.04M", name: "PARIS", v: 1037960, short: "$1.04M" },
  { in: 21.25, nightW: 21.42, land: 21.9, cityT: 22.28, priceT: 24.05, cyc: 8, remarkT: 26.72, outT: 27.55,
    city: ["SAINT-", "ETIENNE"], cityW: 100, cityH: 104, cityFs: 96, country: "FRANCE", price: "$125K", remark: ["8X CHEAPER", "THAN PARIS"], remarkCol: C.green,
    l1: "MEDIAN  €1,150 PER M²  ·  JAN-SEP 2025", l2: "FRENCH NOTARIES (CSN)  ·  ×1.0846 USD/EUR", l3: "= $124,730  ≈ $125K", name: "SAINT-ETIENNE", v: 124730, short: "$125K" },
  { in: 28.0, nightW: 28.3, land: 28.7, cityT: 29.05, priceT: 30.0, cyc: 7, remarkT: 30.5, outT: 31.15,
    city: ["HONG KONG"], cityW: 90, cityH: 140, cityFs: 128, country: "HK ISLAND  ·  100 M² FLATS", price: "$2.4M", remark: ["2.4X PARIS", ""], remarkCol: C.coral,
    l1: "AVERAGE  HK$191,289 PER M²  ·  2025", l2: "HK RATING & VALUATION DEPT  ·  ×0.12769", l3: "= $2,442,600  ≈ $2.4M", name: "HONG KONG ISL.", v: 2442600, short: "$2.4M" },
  { in: 31.65, nightW: 31.85, land: 32.35, cityT: 32.65, priceT: 33.25, cyc: 9, remarkT: 35.4, outT: 36.95,
    city: ["MONACO"], cityW: 124, cityH: 190, cityFs: 176, country: "MONACO", price: "$6.2M", remark: ["78X", "COUNTRYSIDE"], remarkCol: C.coral,
    l1: "AVERAGE  €57,569 PER M²  ·  2025", l2: "IMSEE MONACO  ·  ×1.0846 USD/EUR", l3: "= $6,243,930  ≈ $6.2M", name: "MONACO", v: 6243930, short: "$6.2M" },
];
const col = (n) => (n.v < 130000 ? C.green : n.v > 2000000 ? C.coral : C.amber);
// T: the one-off moments (hook, unit, the turn, the twist, the lesson, the end card) and the sky timeline.
const T = {
  hookOut: 6.05, unitIn: 6.35, unitSq: 6.78, hookBack: 999,
  swalls: 3.42, scouch: 4.30, diff: 5.18, hops: [1.40, 5.18],
  bang1: 34.34, bang2: 46.40,
  turnIn: 37.40, turnRowT: 37.72, turnQ1: 39.14, turnQ2: 40.32, turnOut: 40.98,
  twistIn: 41.25, twistRow1: 41.42, twistRow2: 42.62, twistLab: 43.72, twistA: 44.62, twistStamp: 46.40, twistB: 47.90, twistOut: 49.0,
  lessonIn: 49.40, luckT: 49.60, neverT: 50.48, unluckT: 51.74, dependsT: 52.58, lookT: 53.46, eyeT: [53.0, 53.5, 53.9], lessonOut: 54.05,
  endIn: 54.35, endRow1: 54.72, endRow2: 55.42, endPass: 54.8,
  sky: [{ t: 0, id: "apron" }, { t: 8.1, id: "lisbon" }, { t: 12.5, id: "serra" }, { t: 18.0, id: "paris" }, { t: 21.3, id: "stetienne" }, { t: 28.05, id: "hk" }, { t: 31.7, id: "monaco" },
    { t: 52.58, id: "lisbon" }, { t: 53.02, id: "paris" }, { t: 53.5, id: "hk" }, { t: 53.92, id: "apron" }],
};
// the turn: ascending by price, bars to scale
T.turnRows = [...N].sort((a, b) => a.v - b.v).map((n) => ({ name: n.name, price: n.short, v: n.v, col: col(n) }));
for (const n of N) n.out = n.outT + 0.5;
N[5].out = T.turnIn;
N[0].out = N[1].in; N[1].out = N[2].in; N[2].out = N[3].in; N[3].out = N[4].in; N[4].out = N[5].in;
T.turnIn = 37.40;

// bangs: the board shakes on these (time, amplitude). Beats of the music bed: audio/beats.json is written by audio/bed.py (optional; no file, no pulse).
const BANGS = [[T.bang1, 14], [T.bang2, 10]];
let beats = [];
if (fs.existsSync("../audio/beats.json")) beats = JSON.parse(fs.readFileSync("../audio/beats.json", "utf8")).filter((b) => b < DUR);

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=1080, height=1920">
<title>split-flap-board example</title>
<script src="assets/lib/gsap.min.js"></script>
<style>${css}</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1080" data-height="1920">
<div id="cam"></div>
</div>
<script>
const CFG = ${JSON.stringify({ DUR, T, C, N, beats, BANGS })};
${fs.readFileSync("board-core.js", "utf8")}
${fs.readFileSync("film.js", "utf8")}
</script>
</body>
</html>`;
fs.writeFileSync("index.html", html);
fs.mkdirSync("../audio", { recursive: true });
fs.writeFileSync("../audio/cues.json", JSON.stringify({ DUR, T, N: N.map((n) => ({ ...n })) }, null, 1));
console.log("index.html", Math.round(html.length / 1024), "KB, duration", DUR, "beats", beats.length);
