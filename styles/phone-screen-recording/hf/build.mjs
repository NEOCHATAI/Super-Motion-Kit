// Builds index.html for the example film "Same house. Two posts. Which one gets sent?": a native phone screen recording.
// Every frame is a pure function of time: renderAt(t). To make your own: rewrite voice/lines.json, narrate it, then change the
// cue table T (times of taps, flicks, typing) and the screens in runtime.js; recreated UI parts live in ../design/kit.mjs.
// usage: node build.mjs   -> index.html, ../audio/cues.json
import fs from "node:fs";
import { C, icon } from "../design/kit.mjs";

const tl = JSON.parse(fs.readFileSync("../voice/timeline.json", "utf8"));
const wordsRaw = JSON.parse(fs.readFileSync("../voice/words.json", "utf8"));
const DUR = 50.04;

// ---------- words (whisper, same file) ----------
const W = wordsRaw.map((w) => ({ w: w.w, s: w.s, e: Math.max(w.e, w.s + 0.06) }));
const ph = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
// every word knows which phrase it is in; WW("p12", "sends") = the word "sends" in phrase p12 (WW(.., .., 1) = its second occurrence).
// Cue the picture with WW(), never with a word index: a new voice take moves the indexes, not the words.
const lineOf = (w) => { const m = (w.s + w.e) / 2; return tl.lines.reduce((a, l) => (Math.max(l.start - m, m - l.end, 0) < Math.max(a.start - m, m - a.end, 0) ? l : a)).id; };
for (const w of W) w.line = lineOf(w);
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const WW = (line, tok, nth = 0) => { const c = W.filter((w) => w.line === line && norm(w.w) === tok); if (c.length <= nth) throw new Error(`word ${line}/${tok}/${nth} not found`); return c[nth]; };

// ---------- the cue sheet: every visual and every sound hangs on these ----------
const T = {
  // quiz
  tapA: 3.0, flick: 5.38, flickRel: 5.66, morphBack: 8.65,
  three: WW("p04", "three").s, cdStart: ph.p04.end, // 11.293: the 3.0 s silent hold begins, the arc is full
  cdEnd: ph.p05.start,                  // 14.293: the arc is empty, the finger taps B, BANG 1
  roll2: ph.p04.end + 1.0, roll1: ph.p04.end + 2.0,
  bang1: ph.p05.start,
  pill: [WW("p05", "three").s, WW("p05", "steps").s, WW("p05", "you").s + 0.05],
  // step 1 editor
  pill1Tap: 17.28, edIn: 17.34, press: 19.22, lift: 19.55, dragA: 19.85, dragB: 20.95, drop: 21.02, coverSwap: 21.05,
  // step 2 caption
  capIn: 22.84, selA: 24.0, selB: 25.22, del: 25.92, type1: 26.42, type1End: 28.22,
  // step 3 tag a friend
  step3: WW("p10", "three").s, type2: 29.0, tagTap: 29.78, type3: 30.45, type3End: 31.55, shareTap: 31.72,
  // proof
  dmIn: 31.92, sheet: 32.75, nameBig: 33.05, slam: 34.72, subT: WW("p12", "are").s - 0.1, srcT: 35.2, quoteT: 37.56, rowsT: 33.25, sheetOut: 40.9,
  // brand notification (the one soft mention of your brand)
  notif: WW("p14", "at").s - 0.1, notifLine: 41.9, film: WW("p14", "you").s - 0.05, url: 45.35, notifOut: 46.2,
  // end
  tapPlane: 47.92, planeFly: 48.04, lockup: WW("p15", "post").s - 0.02, end: DUR,
};

// typing schedules (char times)
function sched(str, t0, t1) { const n = str.length; return [...str].map((ch, i) => ({ ch, t: t0 + ((t1 - t0) * i) / Math.max(1, n - 1) + (i % 5 === 3 ? 0.012 : 0) })); }
const TYPE1 = sched("okay, you have to see this fireplace.", T.type1, T.type1End);
const TYPE2 = sched("@da", T.type2, T.type2 + 0.34);
const TYPE3 = sched(" always wanted a real one.", T.type3, T.type3End);
const OLD = "JUST LISTED | 4 BED | 3 BATH. Open floor plan. Call today to book a showing!";

const I = { heart: icon.heart(66), comment: icon.comment(66), send: icon.send(66, "#fff"), sendB: icon.send(66, C.B), sendA: icon.send(48, C.A), sendBs: icon.send(48, C.B), more: icon.more(52, C.dim),
  bookmark: icon.bookmark(66), back: icon.back(54), home: icon.home(62, "#fff", "#fff"), search: icon.search(62), plus: icon.plus(62), reel: icon.reel(62), user: icon.user(62),
  check: icon.check(34, "#0A0A0D"), sendDark: icon.send(48, "#0A0A0D"), moreD: icon.more(52, C.dim) };

const css = `
@font-face{font-family:Inter;src:url('assets/fonts/Inter-VF.ttf');font-weight:100 900;font-display:block}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:#07070A}
body{font-family:Inter,system-ui,sans-serif;color:#F5F5F7;-webkit-font-smoothing:antialiased}
#root{position:relative;width:100%;height:100%;overflow:hidden;background:#07070A}
#cam{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:540px 900px;will-change:transform}
.abs{position:absolute}
.ph{overflow:hidden;position:absolute}.pi{position:absolute;inset:0;background-size:cover;background-position:50% 50%}
.chip{display:inline-flex;align-items:center;gap:10px;height:54px;padding:0 24px;border-radius:27px;font-weight:700;font-size:26px;letter-spacing:.06em;white-space:nowrap}
.sample{border:2px solid rgba(255,255,255,.35);color:rgba(255,255,255,.82);background:rgba(255,255,255,.06)}
.glass{background:rgba(24,24,30,.62);backdrop-filter:blur(34px) saturate(1.5);border:1.5px solid rgba(255,255,255,.14)}
.card{position:absolute;border-radius:52px;background:linear-gradient(170deg,#1C1D24,#121318);overflow:hidden;box-shadow:0 0 0 1.5px rgba(255,255,255,.09),0 2px 0 rgba(255,255,255,.07) inset,0 30px 70px -10px rgba(0,0,0,.85),0 80px 140px -30px rgba(0,0,0,.8)}
.avatar{border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;color:#fff}
.finger{position:absolute;width:118px;height:118px;margin:-59px 0 0 -59px;border-radius:50%;left:0;top:0;opacity:0;
  background:radial-gradient(circle at 38% 30%,rgba(255,255,255,.9),rgba(235,238,255,.55) 55%,rgba(210,215,255,.38) 100%);border:3px solid rgba(255,255,255,.95);
  box-shadow:0 22px 44px rgba(0,0,0,.55),0 0 0 16px rgba(255,255,255,.14),0 0 0 34px rgba(255,255,255,.06),inset 0 -10px 18px rgba(120,130,200,.25)}
.ripple{position:absolute;border-radius:50%;border:5px solid rgba(255,255,255,.7);opacity:0;left:0;top:0}
.fadeTop{position:absolute;left:0;top:0;width:1080px;height:300px;background:linear-gradient(180deg,rgba(7,7,10,.96) 0,rgba(7,7,10,.82) 38%,rgba(7,7,10,0) 100%);pointer-events:none}
.fadeBot{position:absolute;left:0;bottom:0;width:1080px;height:420px;background:linear-gradient(0deg,rgba(7,7,10,.98) 0,rgba(7,7,10,.8) 45%,rgba(7,7,10,0) 100%);pointer-events:none}
.home-bar{position:absolute;left:390px;bottom:22px;width:300px;height:10px;border-radius:5px;background:rgba(255,255,255,.85)}
.t{white-space:normal}
.nw{white-space:nowrap}
.key{position:absolute;height:112px;border-radius:18px;background:linear-gradient(180deg,#575863,#484953);box-shadow:0 5px 0 #17181D,0 14px 24px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;font-size:48px;font-weight:500}
.key.fn{background:#34353D;font-size:38px}
.sel{background:rgba(76,141,255,.45);border-radius:8px;box-decoration-break:clone;-webkit-box-decoration-break:clone;padding:3px 0}
.tok{color:#6EA8FF;font-weight:800;background:rgba(76,141,255,.18);border-radius:12px;padding:2px 12px 2px 6px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.hl{background:linear-gradient(180deg,transparent 58%,rgba(255,214,64,.55) 58%,rgba(255,214,64,.55) 92%,transparent 92%)}
`;

const runtime = fs.readFileSync("runtime.js", "utf8");
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=1080, height=1920">
<title>Phone screen recording: same house, two posts</title>
<script src="assets/lib/gsap.min.js"></script>
<style>${css}</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1080" data-height="1920">
<div id="cam"></div>
</div>
<script>
const CFG = ${JSON.stringify({ DUR, T, W, C, I, TYPE1, TYPE2, TYPE3, OLD })};
${runtime}
</script>
</body>
</html>`;
fs.writeFileSync("index.html", html);
fs.mkdirSync("../audio", { recursive: true });
fs.writeFileSync("../audio/cues.json", JSON.stringify({ T, W, TYPE1, TYPE2, TYPE3 }, null, 1));
console.log("index.html", Math.round(html.length / 1024), "KB, duration", DUR);
