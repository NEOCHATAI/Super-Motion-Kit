// Builds index.html for the example film "Your first frame is your thumbnail": slammed type, one keep/cut colour pair, recreated phone UI.
// Every frame is a pure function of time: renderAt(t). All cue times come from the voice (words.json snapped to voice onsets).
// To make your own film: write voice/lines.json, narrate it (tools/narrate.py), run tools/word_timings.py and scripts/voice_onsets.py,
// then rewrite the cue table T and the scene blocks s1..s9 below. runtime.js animates whatever build.mjs puts in the page.
// usage: node build.mjs   -> index.html, ../audio/cues.json
import fs from "node:fs";

const DUR = 48.6;
const tl = JSON.parse(fs.readFileSync("../voice/timeline.json", "utf8"));
const words = JSON.parse(fs.readFileSync("../voice/words.json", "utf8"));
let onsets = []; try { onsets = JSON.parse(fs.readFileSync("../voice/onsets.json", "utf8")); } catch (e) { console.log("no voice/onsets.json: cues use the word times as they are"); }
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const PH = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
const snapOn = (t) => { let best = t, bd = 0.09; for (const o of onsets) { const d = Math.abs(o - t); if (d < bd) { bd = d; best = o; } } return best; };
function W(pid, tok, nth = 0) {
  const p = PH[pid]; const c = words.filter((w) => w.s >= p.start - 0.5 && w.s <= p.end + 0.1 && norm(w.w) === tok);
  if (c.length <= nth) throw new Error(`word ${pid}/${tok}/${nth} not found`);
  return +snapOn(Math.min(Math.max(c[nth].s, p.start), p.end - 0.1)).toFixed(3);
}
let beats = []; try { beats = JSON.parse(fs.readFileSync("../audio/music/bed_1.beatmap.json", "utf8")).beats.filter((x) => x < DUR); } catch (e) {}
const C = { ground: "#07080C", text: "#F4F5F7", dim: "#8A90A0", lime: "#C8FF2E", coral: "#FF3D5A", cyan: "#34E0FF", blue: "#0A6CFF" };

// ---------- cue times (seconds) ----------
const T = {
  // scene boundaries: the whip is centred on each, 0.34 s long
  B: [5.70, 10.95, 14.30, 20.18, 25.24, 31.87, 38.50, 43.15],
  // s1
  crops: W("p01", "crops"), reels1: W("p01", "reels"), cut: W("p01", "cut"), hook1: W("p01", "hook"), off: W("p01", "off"),
  three: W("p02", "three"), steps: W("p02", "steps"), today: W("p02", "today"),
  // s2
  inst: PH.p03.start, adam: W("p03", "adam"), announced: W("p03", "announced"), taller: W("p03", "taller"), grid3: W("p03", "grid"), jan: W("p03", "january"), y25: W("p03", "2025"),
  // s3
  each: W("p04", "each"), your4: W("p04", "your"), x34: W("p04", "3x4"), x916: W("p04", "9x16"),
  // s4
  so: PH.p05.start, quarter: W("p05", "quarter"), top5: W("p05", "top"), bottom5: W("p05", "bottom"), trimmed: W("p05", "trimmed"),
  anything: W("p06", "anything"), edges6: W("p06", "edges"), vanish: W("p06", "vanish"),
  // s5
  step1: W("p07", "step"), hook7: W("p07", "hook"), middle: W("p07", "middle"), frame7: W("p07", "frame"),
  keep: W("p08", "keep"), top8: W("p08", "top"), bottom8: W("p08", "bottom"), edges8: W("p08", "edges"),
  // s6
  step2: W("p09", "step"), cover9: W("p09", "cover"), one9: W("p09", "one"), detail: W("p09", "detail"), single: W("p09", "single"),
  tap: W("p10", "tap"), edit: W("p10", "edit"), coverW: W("p10", "cover"), stone: W("p10", "stone"), fireplace: W("p10", "fireplace"), not10: W("p10", "not"), wide: W("p10", "wide"), room: W("p10", "room"),
  // s7
  step3: W("p11", "step"), check: W("p11", "check"), tile11: W("p11", "tile"), post: W("p11", "post"),
  open: W("p12", "open"), profile12: W("p12", "profile"), ask: W("p12", "ask"), stranger: W("p12", "stranger"), read: W("p12", "read"), hook12: W("p12", "hook"),
  // s8
  at: W("p13", "at"), build: W("p13", "build"), reels13: W("p13", "reels"), carousels: W("p13", "carousels"), photos: W("p13", "photos"), film: W("p13", "film"), nothing: W("p13", "nothing"),
  // s9
  treat: W("p14", "treat"), first: W("p14", "first"), frame14: W("p14", "frame"), like: W("p14", "like"), thumbnail: W("p14", "thumbnail"), make: W("p14", "make"), worth: W("p14", "worth"), tap14: W("p14", "tap"),
  voiceEnd: PH.p14.end,
};
// hits that shake the camera / flash the frame: [time, shake px, flash 0..1]
T.hits = [
  [T.crops, 10, 0.18], [T.cut, 22, 0.5], [T.x34, 8, 0.12], [T.x916, 8, 0.12], [T.top5, 7, 0.08], [T.bottom5, 7, 0.08], [T.trimmed, 26, 0.6],
  [T.step1, 8, 0.12], [T.hook7, 6, 0.1], [T.step2, 8, 0.12], [T.cover9, 6, 0.1], [T.step3, 8, 0.12], [T.check, 6, 0.1],
  [T.at, 9, 0.2], [T.film, 12, 0.3], [T.nothing, 10, 0.25], [T.treat, 8, 0.15], [T.tap14, 16, 0.4],
];
const GR = { ph: (n) => `assets/photos/${n}.jpg` };
const ph = GR.ph;

// ---------- markup ----------
const tile = (n, pos, extra = "", st = "", size = "") => `<div class="tile ${extra}" style="${st}"><div class="timg" style="background-image:url(${ph(n)});background-position:${pos};${size}"></div></div>`;
const GRIDPH = [["ext_charles", "38% 50%"], ["fire2", "62% 50%"], ["kit_blue", "50% 50%"], ["ext_white", "30% 50%"], ["door_qc", "50% 40%"], ["ext_blue", "50% 50%"], ["ext_brick", "50% 50%"], ["ext_beauport", "50% 50%"], ["fire1", "50% 50%"]];
const slab = (id, txt, st, cls = "") => `<div class="slab ${cls}" id="${id}" style="${st}">${txt}</div>`;
const mono = (id, txt, st) => `<div class="mono" id="${id}" style="${st}">${txt}</div>`;

const s1 = `<div class="grp" id="s1">
  <div class="streak" id="st1" style="top:640px"></div><div class="streak s2" id="st2" style="top:760px"></div>
  ${slab("h1a", "YOUR GRID", `left:140px;top:342px;font-size:164px;color:${C.text}`)}
  <div class="slab cutword" id="h1b" style="left:140px;top:488px;font-size:292px;color:${C.coral}"><span class="a">CROPS</span><span class="b">CROPS</span><u id="h1u"></u></div>
  ${slab("h1c", "YOUR REELS", `left:140px;top:802px;font-size:164px;color:${C.text}`)}
  <div class="pill" id="pill1" style="left:140px;top:1040px;font-size:25px"><i></i>3 STEPS SO IT CAN'T CUT YOUR HOOK<span class="pips"><b id="pp1"></b><b id="pp2"></b><b id="pp3"></b></span></div>
  <div class="tilt" id="tilt1">
    ${[0, 1, 2, 3, 4, 5].map((i) => {
      const [n, pos] = i === 1 ? ["fire2", "62% 50%"] : [["ext_charles", "38% 50%"], null, ["kit_blue", "50% 50%"], ["ext_white", "30% 50%"], ["door_qc", "50% 40%"], ["ext_blue", "50% 50%"]][i];
      const x = (i % 3) * 362, y = Math.floor(i / 3) * 482;
      if (i === 1) return `<div class="tile hero" id="ht1" style="left:${x}px;top:${y}px"><div class="timg" style="background-image:url(${ph(n)});background-position:${pos}"></div>
        <div class="tx big" id="ht1t" style="top:30px">WAIT FOR<br>THE FIREPLACE</div>
        <div class="band cut" id="ht1a" style="top:0;height:92px"></div><div class="band cut" id="ht1b" style="bottom:0;height:92px"></div><div class="ghost"></div><div class="sweep" id="ht1s"></div></div>`;
      const cap = i === 0 ? `<div class="tx sm">JUST LISTED<br>THIS WEEKEND</div>` : i === 2 ? `<div class="tx sm">OPEN HOUSE<br>SUNDAY</div>` : "";
      return `<div class="tile" style="left:${x}px;top:${y}px"><div class="timg" style="background-image:url(${ph(n)});background-position:${pos}"></div>${cap}</div>`;
    }).join("")}
  </div>
</div>`;

const s2 = `<div class="grp" id="s2">
  <div class="card" id="card2" style="left:132px;top:340px;width:816px;height:570px">
    <div class="avr"></div><div class="who">mosseri<small>THREADS</small></div><div class="date" id="dt2">19 JAN 2025</div>
    <div class="quote" id="q2">${["We", "launched", "a", "new", "tall", "grid"].map((w, i) => `<span id="qw${i}">${w}</span>`).join(" ")}<span id="qdots">&hellip;</span></div>
    <div class="skel" id="skel2"><i></i><i></i><i></i></div><div class="caret" id="caret2"></div><div class="srcline" id="src2">SOURCE: THREADS @MOSSERI, 19 JAN 2025</div>
  </div>
  <div class="pill" id="tag2" style="left:132px;top:948px;background:${C.lime}"><i></i>NOW: TALL GRID</div>
  <div class="gw2" id="gw2"></div>
</div>`;

const s3 = `<div class="grp" id="s3">
  ${slab("h3a", `EACH TILE <span id="n34" style="color:${C.lime};display:inline-block">3:4</span>`, `left:140px;top:342px;font-size:120px;color:${C.text}`)}
  ${slab("h3b", `YOUR REEL <span id="n916" style="color:${C.coral};display:inline-block">9:16</span>`, `left:140px;top:476px;font-size:120px;color:${C.text}`)}
  <div class="gw3" id="gw3"></div>
</div>`;

// the reel (scenes 4 and 5)
const REEL = { x: 240, y: 640, w: 600 }; REEL.h = 1067; REEL.wh = 800; REEL.by = 133;
const sr = `<div class="grp" id="sr">
  <div class="pw" id="pwr"><div class="floor" id="floorr"></div>
    <div class="reel" id="reel" style="left:${REEL.x}px;top:${REEL.y}px;width:${REEL.w}px;height:${REEL.h}px">
      <div class="rimg" style="background-image:url(${ph("fire2")});background-position:63% 50%"></div>
      <div class="hk" id="hk4" style="top:46px">WAIT FOR<br>THE FIREPLACE</div>
      <div class="band cut" id="bandT" style="top:0;height:${REEL.by}px"><div class="bfill" id="bfT"></div><i>CUT</i></div>
      <div class="band cut" id="bandB" style="bottom:0;height:${REEL.by}px"><div class="bfill" id="bfB"></div><i>CUT</i></div>
      <div class="win" id="win" style="top:${REEL.by}px;height:${REEL.wh}px"><s class="c1"></s><s class="c2"></s><s class="c3"></s><s class="c4"></s></div>
      <div class="hk mid" id="hk5" style="top:355px">WAIT FOR<br>THE FIREPLACE<em id="ok5">&#10003; INSIDE THE 3:4</em></div>
    </div>
    <div class="dimv" id="dimR" style="left:${REEL.x + REEL.w + 26}px;top:${REEL.y}px;height:${REEL.h}px"><span>1920</span></div>
    <div class="dimv lime" id="dimL" style="left:${REEL.x - 40}px;top:${REEL.y + REEL.by}px;height:${REEL.wh}px"><span>1440</span></div>
    <div class="dimh" id="dimT" style="left:${REEL.x + REEL.w + 52}px;top:${REEL.y}px;height:${REEL.by}px"><span>240 PX</span></div>
    <div class="dimh" id="dimB" style="left:${REEL.x + REEL.w + 52}px;top:${REEL.y + REEL.by + REEL.wh}px;height:${REEL.by}px"><span>240 PX</span></div>
  </div>
</div>
<div class="grp" id="h4">
  ${slab("h4a", `YOUR REEL <span style="color:${C.coral}">9:16</span>`, `left:140px;top:342px;font-size:120px;color:${C.text}`)}
  ${slab("h4b", `THE TILE <span style="color:${C.lime}">3:4</span>`, `left:140px;top:474px;font-size:120px;color:${C.text}`)}
  <div class="stat" id="stat4"><b id="n25">0%</b><span>OF THE HEIGHT TRIMMED<em>240 PX TOP + 240 PX BOTTOM</em></span></div>
</div>
<div class="grp" id="h5">
  <div class="num" id="num1" style="left:146px;top:342px">01</div>
  ${slab("h5a", "HOOK IN", `left:404px;top:350px;font-size:96px;color:${C.text};line-height:.98`)}
  ${slab("h5b", "THE MIDDLE", `left:404px;top:454px;font-size:96px;color:${C.lime};line-height:.98`)}
  <div class="stat lime" id="stat5"><b id="n240">0</b><span>PX OF SAFE MARGIN<em id="e240">KEEP TEXT BETWEEN Y 240 AND Y 1680</em></span></div>
</div>`;

const s6 = `<div class="grp" id="s6">
  <div class="num" id="num2" style="left:146px;top:342px">02</div>
  ${mono("cap6", "PICK A COVER", `left:408px;top:372px;font-size:38px;color:${C.lime};font-weight:800;opacity:0`)}
  ${slab("h6a", "ONE", `left:404px;top:350px;font-size:96px;color:${C.text};line-height:.98`)}
  ${slab("h6b", "DETAIL COVER", `left:404px;top:454px;font-size:96px;color:${C.lime};line-height:.98`)}
  <div class="cmp" id="cmpL" style="left:70px;top:640px"><div class="timg" style="background-image:url(${ph("fire1")});background-position:50% 50%"></div><div class="tag bad" id="tagL">&#10005; WIDE ROOM</div></div>
  <div class="cmp good" id="cmpR" style="left:570px;top:640px"><div class="timg" id="cmpRimg"></div><div class="tag ok" id="tagR">&#10003; ONE DETAIL</div></div>
  <div class="panel" id="panel6" style="left:0;top:1290px;width:1080px;height:630px">
    <div class="grab"></div><div class="ptitle">Select cover</div>
    <div class="strip">${["door_qc", "ext_white", "fire1", "fire2", "kit_blue", "ext_brick", "ext_blue"].map((n, i) => `<div class="fr" id="fr${i}" style="background-image:url(${ph(n)});background-position:${i === 3 ? "62% 50%" : "50% 50%"}"></div>`).join("")}</div>
    <div class="scrub"><i id="handle"></i></div>
    <div class="btn" id="btnE">Edit cover</div><div class="btn solid" id="btnD">Done</div>
  </div>
  <div class="finger" id="fg6"></div>
</div>`;

const s7 = `<div class="grp" id="s7">
  <div class="num" id="num3" style="left:146px;top:342px">03</div>
  ${slab("h7a", "CHECK", `left:404px;top:350px;font-size:96px;color:${C.text};line-height:.98`)}
  ${slab("h7b", "THE TILE", `left:404px;top:454px;font-size:96px;color:${C.lime};line-height:.98`)}
  <div class="phone" id="phone7">
    <div class="prof"><div class="av" id="av7"></div><div class="nm">demo.listings<small>SAMPLE PROFILE</small></div><div class="tabs"><i class="on"></i><i></i><i></i></div></div>
    <div class="gridwrap" id="gw7">
      ${GRIDPH.map(([n, p], i) => `<div class="tile2 ${i === 1 ? "hero" : ""}" id="t7_${i}" style="left:${(i % 3) * 362}px;top:${Math.floor(i / 3) * 482}px"><div class="timg" style="background-image:url(${ph(n)});background-position:${p}"></div>${i === 1 ? `<div class="tx big sm2" style="top:150px">WAIT FOR<br>THE FIREPLACE</div>` : ""}</div>`).join("")}
    </div>
  </div>
  <div class="lensq2" id="lensq" style="left:84px;top:1040px">CAN YOU STILL READ YOUR HOOK?</div>
  <div class="lens" id="lens7"><div class="lensimg" style="background-image:url(${ph("fire2")});background-size:auto 220%;background-position:62% 36%"></div><div class="lensh">WAIT FOR<br>THE FIREPLACE</div><div class="chk" id="chk7">&#10003;</div></div>
  <div class="lbl" id="lbl7">THUMB SIZE</div>
  <div class="finger" id="fg7"></div>
</div>`;

const s8 = `<div class="grp" id="s8">
  <img class="logo8" id="logo8" src="assets/img/brand-badge.png">
  <div class="cpc" id="cpc"><b id="cp0">PLAN.</b><b id="cp1">CHECK.</b><b id="cp2">POST.</b></div>
  ${slab("w1", "REELS.", `left:140px;top:700px;font-size:150px;color:${C.text}`)}
  ${slab("w2", "CAROUSELS.", `left:140px;top:846px;font-size:150px;color:${C.lime}`)}
  ${slab("w3", "FROM YOUR LISTING PHOTOS.", `left:140px;top:996px;font-size:72px;color:${C.text}`)}
  ${slab("y1", "YOU FILM", `left:140px;top:706px;font-size:190px;line-height:.95;color:${C.text}`)}
  <div class="slab" id="y2" style="left:140px;top:894px;font-size:190px;line-height:.95"><span class="hl" id="hl8">NOTHING.</span></div>
  ${mono("sub8", "REELS, AI VIDEO AND CAROUSELS FROM YOUR LISTING PHOTOS", `left:140px;top:1176px;width:740px;font-size:27px;line-height:1.35;color:${C.dim};white-space:normal`)}
  <div class="tilt flat" id="tilt8">${["fire2", "ext_charles", "kit_blue"].map((n, i) => `<div class="tile" id="t8_${i}" style="left:${i * 362}px;top:0;height:560px;width:354px"><div class="timg" style="background-image:url(${ph(n)});background-position:50% 50%"></div></div>`).join("")}</div>
  <div class="botband"></div><div class="url8" id="url8">yourbrand.example</div>
</div>`;

const s9 = `<div class="grp" id="s9">
  ${slab("e1", "TREAT YOUR", `left:140px;top:342px;font-size:108px;color:${C.text};line-height:.98`)}
  ${slab("e2", "FIRST FRAME", `left:140px;top:450px;font-size:108px;color:${C.text};line-height:.98`)}
  ${slab("e3", "LIKE A THUMBNAIL.", `left:140px;top:558px;font-size:108px;color:${C.lime};line-height:.98;white-space:nowrap`)}
  <div class="pw9" id="pw9"><div class="floor9"></div>
    <div class="tile hero big9" id="t9" style="left:260px;top:760px;width:560px;height:747px"><div class="timg" style="background-image:url(${ph("fire2")});background-position:62% 50%"></div><div class="tx big" style="top:250px;font-size:96px">WAIT FOR<br>THE FIREPLACE</div><div class="tag ok" id="tag9" style="font-size:26px">&#10003; READABLE AT THUMB SIZE</div></div>
  </div>
  <div class="row9" id="row9">${["ext_charles", "kit_blue", "ext_white", "door_qc"].map((n, i) => `<div class="tile" style="left:${i * 272}px;top:0;width:262px;height:350px"><div class="timg" style="background-image:url(${ph(n)});background-position:50% 50%"></div></div>`).join("")}</div>
  <div class="finger" id="fg9"></div>
  <div class="ring9" id="ring9"></div>
</div>`;

const css = `
@font-face{font-family:'AN';src:url('assets/fonts/Anton-Regular.woff2');font-display:block}
@font-face{font-family:'IN';src:url('assets/fonts/Inter-VF.ttf');font-weight:100 900;font-display:block}
@font-face{font-family:'JB';src:url('assets/fonts/JetBrainsMono-VF.ttf');font-weight:100 800;font-display:block}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1920px;overflow:hidden;background:${C.ground}}
#root{position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(180deg,#090B11,#05060A);font-family:'IN',sans-serif;color:${C.text};-webkit-font-smoothing:antialiased}
.gl{position:absolute;pointer-events:none}
#glowL{right:-300px;top:-380px;width:1100px;height:1000px;background:radial-gradient(closest-side,rgba(200,255,46,.36),transparent)}
#glowC{left:-420px;bottom:-420px;width:1300px;height:1100px;background:radial-gradient(closest-side,rgba(255,61,90,.3),transparent)}
#glowB{left:-100px;top:200px;width:1300px;height:1100px;background:radial-gradient(closest-side,rgba(10,108,255,.38),transparent);opacity:0}
#gridl{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px);background-size:60px 60px;mask-image:radial-gradient(900px 1200px at 50% 45%,#000,transparent 85%)}
#grain{position:absolute;inset:-20px;background:url(assets/img/grain.png);background-size:512px;opacity:.1;mix-blend-mode:overlay;pointer-events:none;z-index:60}
#flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:70}
.chrome{position:absolute;left:132px;right:132px;top:250px;font:600 24px/1 'JB';letter-spacing:.16em;color:${C.dim};display:flex;align-items:center;gap:14px;text-transform:uppercase;z-index:40}
.chrome b{margin-left:auto;font-weight:600;color:#5E6475}
.chrome .dot{width:14px;height:14px;border-radius:50%;background:${C.lime};box-shadow:0 0 18px ${C.lime}}
.ticks{position:absolute;top:0;bottom:0;width:26px;background:repeating-linear-gradient(180deg,rgba(255,255,255,.28) 0 2px,transparent 2px 30px);mask-image:linear-gradient(180deg,transparent,#000 15%,#000 85%,transparent);z-index:40}
.ticks.l{left:20px}.ticks.r{right:20px}
#shaker,#cam{position:absolute;left:0;top:0;width:1080px;height:1920px}
#cam{transform-origin:540px 900px;will-change:transform}
.grp{position:absolute;left:0;top:0;width:1080px;height:1920px;display:none;transform-origin:540px 900px}
.slab{position:absolute;font-family:'AN';text-transform:uppercase;line-height:.92;letter-spacing:.005em;white-space:nowrap;text-shadow:0 10px 40px rgba(0,0,0,.5);transform-origin:0 60%;opacity:0}
.cutword{position:absolute;width:620px;height:292px}
.cutword .a,.cutword .b{position:absolute;left:0;top:0}
.cutword .a{clip-path:polygon(0 0,100% 0,100% 40%,0 62%);transform:translate(-14px,-4px)}
.cutword .b{clip-path:polygon(0 62%,100% 40%,100% 100%,0 100%);transform:translate(16px,6px)}
.cutword u{position:absolute;left:-40px;right:-60px;top:52%;height:6px;background:${C.lime};box-shadow:0 0 24px ${C.lime},0 0 60px rgba(200,255,46,.6);transform:rotate(-3.6deg) translateY(-70px)}
.streak{position:absolute;left:-100px;width:900px;height:12px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.85) 60%,rgba(200,255,46,.9));filter:blur(3px);transform:skewX(-30deg);opacity:0;z-index:2}.streak.s2{width:520px;height:6px;left:-40px}
.pill{position:absolute;display:flex;align-items:center;gap:14px;padding:22px 30px;background:${C.lime};color:#0A0C10;font:800 30px/1 'JB';letter-spacing:.06em;border-radius:14px;box-shadow:0 0 50px rgba(200,255,46,.35);white-space:nowrap}
.pill i{width:18px;height:18px;border-radius:50%;background:#0A0C10}
.pips{display:flex;gap:8px;margin-left:10px}.pips b{width:16px;height:16px;border-radius:50%;background:rgba(10,12,16,.25);display:block}
.mono{position:absolute;font-family:'JB';letter-spacing:.12em;text-transform:uppercase;white-space:nowrap}
.tilt{position:absolute;left:-30px;top:1176px;width:1090px;height:960px;transform-origin:50% 0}
.tilt.flat{left:0;top:1340px;width:1080px}
.tile,.tile2{position:absolute;width:354px;height:472px;overflow:hidden;border-radius:6px;background:#111;box-shadow:0 30px 60px rgba(0,0,0,.55)}
.timg{position:absolute;inset:0;background-size:cover;background-position:50% 50%;filter:saturate(.82) contrast(1.05) brightness(.9)}
.timg::after,.rimg::after,.fr::after,.lensimg::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(7,8,12,.38),rgba(7,8,12,0) 32%,rgba(7,8,12,0) 62%,rgba(7,8,12,.5)),linear-gradient(90deg,rgba(7,8,12,.3),transparent 28%,transparent 72%,rgba(7,8,12,.3))}
.tx{position:absolute;left:0;right:0;text-align:center;font:400 54px/1 'AN';text-transform:uppercase;color:#fff;text-shadow:0 4px 24px rgba(0,0,0,.7);letter-spacing:.01em}
.tx.sm{top:auto;bottom:34px;font-size:40px;line-height:1.04}.tx.big{font-size:76px;line-height:.98}.tx.sm2{font-size:62px}
.band.cut{position:absolute;left:0;right:0;background:repeating-linear-gradient(135deg,rgba(255,61,90,.55) 0 10px,rgba(8,8,12,.78) 10px 22px);z-index:3;overflow:hidden}
.band.cut i{position:absolute;right:14px;top:50%;transform:translateY(-50%);font:800 22px/1 'JB';letter-spacing:.2em;color:#fff;background:${C.coral};padding:7px 10px;border-radius:5px;font-style:normal;z-index:2}
.bfill{position:absolute;inset:0;background:rgba(8,8,12,.97);opacity:0}
.tile .band.cut i,.tile .band.cut .bfill{display:none}
.tile.hero{outline:5px solid ${C.lime};box-shadow:0 0 0 2px #000,0 0 60px rgba(200,255,46,.35),0 30px 60px rgba(0,0,0,.6);z-index:4}
.tile.hero .tx{z-index:2}
.ghost{position:absolute;left:-4px;right:-4px;top:-84px;bottom:-84px;border:3px dashed ${C.coral};z-index:7}
.sweep{position:absolute;left:-20%;right:-20%;height:8px;top:0;background:${C.lime};box-shadow:0 0 30px ${C.lime};z-index:8;opacity:0;transform:rotate(-4deg)}
.pw{position:absolute;inset:0;transform:perspective(2200px) rotateY(-9deg) rotateX(3deg);transform-origin:50% 55%}
.pw .floor{position:absolute;left:150px;width:780px;top:1560px;height:260px;background:radial-gradient(closest-side,rgba(200,255,46,.28),transparent);filter:blur(10px)}
.reel{position:absolute;border-radius:26px;overflow:hidden;box-shadow:0 40px 90px rgba(0,0,0,.65),0 0 0 2px rgba(255,255,255,.18);transform-origin:50% 50%}
.reel::after{content:"";position:absolute;inset:0;border-radius:26px;box-shadow:inset 0 0 0 2px rgba(255,255,255,.28),inset 6px 0 40px rgba(200,255,46,.12);pointer-events:none;z-index:6}
.rimg{position:absolute;inset:0;background-size:cover;filter:saturate(.82) contrast(1.05) brightness(.92)}
.win{position:absolute;left:0;right:0;border-top:3px solid ${C.lime};border-bottom:3px solid ${C.lime};box-shadow:0 0 40px rgba(200,255,46,.18) inset;z-index:4}
.win s{position:absolute;width:44px;height:44px;border:6px solid ${C.lime}}
.win .c1{left:10px;top:10px;border-right:0;border-bottom:0}.win .c2{right:10px;top:10px;border-left:0;border-bottom:0}.win .c3{left:10px;bottom:10px;border-right:0;border-top:0}.win .c4{right:10px;bottom:10px;border-left:0;border-top:0}
.hk{position:absolute;left:0;right:0;text-align:center;font:400 70px/.98 'AN';text-transform:uppercase;color:#fff;text-shadow:0 4px 30px rgba(0,0,0,.8);z-index:2}
.hk.mid{z-index:5;opacity:0}
.hk em{display:block;margin-top:22px;font:800 22px/1 'JB';letter-spacing:.14em;color:#0A0C10;background:${C.lime};padding:10px 14px;width:max-content;margin-left:auto;margin-right:auto;border-radius:8px;font-style:normal}
.dimv{position:absolute;width:14px;display:flex;align-items:center;justify-content:center;transform-origin:50% 0}
.dimv::before{content:"";position:absolute;top:0;bottom:0;left:6px;border-left:2px solid ${C.coral}}
.dimv::after{content:"";position:absolute;left:0;right:0;top:0;bottom:0;border-top:2px solid ${C.coral};border-bottom:2px solid ${C.coral}}
.dimv span{position:absolute;writing-mode:vertical-rl;font:700 22px/1 'JB';letter-spacing:.14em;color:${C.coral};left:20px;background:${C.ground};padding:8px 0}
.dimv.lime::before{border-color:${C.lime}}.dimv.lime::after{border-color:${C.lime}}.dimv.lime span{color:${C.lime};left:auto;right:20px}
.dimh{position:absolute;width:14px;display:flex;align-items:center;transform-origin:50% 0;opacity:0}
.dimh::before{content:"";position:absolute;top:0;bottom:0;left:6px;border-left:2px solid ${C.lime}}
.dimh::after{content:"";position:absolute;left:0;right:0;top:0;bottom:0;border-top:2px solid ${C.lime};border-bottom:2px solid ${C.lime}}
.dimh span{position:absolute;left:24px;font:700 22px/1 'JB';letter-spacing:.14em;color:${C.lime};white-space:nowrap}
.stat{position:absolute;left:140px;right:84px;top:1726px;display:flex;align-items:center;gap:28px}
.stat b{font:400 190px/.9 'AN';color:${C.coral};text-shadow:0 0 50px rgba(255,61,90,.5);min-width:330px;display:block;transform-origin:0 60%}
.stat span{font:800 30px/1.25 'JB';letter-spacing:.08em;color:${C.text}}
.stat span em{display:block;margin-top:10px;font:600 22px/1.3 'JB';letter-spacing:.1em;color:${C.dim};font-style:normal}
.stat.lime b{color:${C.lime};text-shadow:0 0 50px rgba(200,255,46,.45)}
.num{position:absolute;font:400 240px/.82 'AN';color:transparent;-webkit-text-stroke:4px ${C.lime};text-shadow:0 0 40px rgba(200,255,46,.35);opacity:0;transform-origin:0 60%}
.cmp{position:absolute;width:440px;height:586px;border-radius:20px;overflow:hidden;box-shadow:0 30px 70px rgba(0,0,0,.6),0 0 0 3px rgba(255,61,90,.7);opacity:0}
.cmp.good{box-shadow:0 0 0 6px ${C.lime},0 0 80px rgba(200,255,46,.4),0 30px 70px rgba(0,0,0,.6)}
.tag{position:absolute;left:0;right:0;bottom:0;padding:22px 0;text-align:center;font:800 30px/1 'JB';letter-spacing:.12em;color:#0A0C10;z-index:3;transform-origin:50% 100%}
.tag.bad{background:${C.coral};color:#fff}.tag.ok{background:${C.lime}}
.panel{position:absolute;background:linear-gradient(180deg,#1A2030,#0B0E15);border-radius:44px 44px 0 0;border-top:2px solid rgba(200,255,46,.55);box-shadow:0 -2px 40px rgba(200,255,46,.18),0 -30px 80px rgba(0,0,0,.6);z-index:5}
.grab{position:absolute;left:50%;top:18px;width:110px;height:8px;margin-left:-55px;border-radius:5px;background:rgba(255,255,255,.28)}
.ptitle{position:absolute;left:0;right:0;top:50px;text-align:center;font:700 38px/1 'IN';color:#fff}
.strip{position:absolute;left:34px;right:34px;top:130px;display:flex;gap:10px}
.fr{position:relative;flex:1;height:250px;border-radius:12px;background-size:cover;opacity:.6}
.scrub{position:absolute;left:34px;right:34px;top:416px;height:6px;border-radius:3px;background:rgba(255,255,255,.2)}
.scrub i{position:absolute;left:0;top:-13px;width:32px;height:32px;margin-left:-16px;border-radius:50%;background:${C.lime};box-shadow:0 0 24px ${C.lime}}
.btn{position:absolute;left:34px;top:480px;width:470px;padding:26px 0;text-align:center;border-radius:18px;border:2px solid rgba(255,255,255,.28);font:700 34px/1 'IN'}
.btn.solid{left:auto;right:34px;background:rgba(200,255,46,.12);color:rgba(255,255,255,.55);border-color:rgba(255,255,255,.2)}
.phone{position:absolute;left:0;top:640px;width:1080px;height:1300px;background:linear-gradient(180deg,#10141C,#080A0F);border-radius:46px 46px 0 0;border-top:2px solid rgba(200,255,46,.55);overflow:hidden;box-shadow:0 -2px 40px rgba(200,255,46,.18),0 -30px 80px rgba(0,0,0,.6)}
.prof{position:absolute;left:0;right:0;top:0;height:200px;z-index:3;background:linear-gradient(180deg,#10141C,#0E1219)}
.av{position:absolute;left:44px;top:36px;width:110px;height:110px;border-radius:50%;background:conic-gradient(from 200deg,${C.lime},${C.cyan},${C.blue},${C.lime});box-shadow:0 0 0 6px #10141C inset}
.nm{position:absolute;left:186px;top:44px;font:700 40px/1.1 'IN'}.nm small{display:block;font:600 20px/1 'JB';letter-spacing:.16em;color:${C.dim};margin-top:12px}
.tabs{position:absolute;left:0;right:0;bottom:0;height:4px;display:flex}.tabs i{flex:1;background:rgba(255,255,255,.1)}.tabs i.on{background:#fff}
.gridwrap{position:absolute;left:0;top:200px;width:1080px}
.tile2.hero{outline:6px solid ${C.lime};z-index:2;box-shadow:0 0 70px rgba(200,255,46,.4)}
.lens{position:absolute;left:470px;top:1180px;width:520px;height:520px;border-radius:50%;border:8px solid ${C.lime};overflow:hidden;box-shadow:0 0 0 6px rgba(0,0,0,.5),0 40px 100px rgba(0,0,0,.7),0 0 90px rgba(200,255,46,.4);z-index:8;opacity:0}
.lensimg{position:absolute;inset:0;background-repeat:no-repeat;filter:saturate(.82) brightness(.8)}
.lensh{position:absolute;left:0;right:0;top:150px;text-align:center;font:400 78px/.98 'AN';color:#fff;text-shadow:0 4px 28px rgba(0,0,0,.85)}
.chk{position:absolute;right:34px;top:30px;width:92px;height:92px;border-radius:50%;background:${C.lime};color:#0A0C10;font:800 62px/92px 'IN';text-align:center;box-shadow:0 0 40px rgba(200,255,46,.7)}
.lensq2{position:absolute;padding:22px 28px;background:${C.lime};color:#0A0C10;font:800 26px/1.2 'JB';letter-spacing:.05em;border-radius:14px;width:262px;z-index:9;box-shadow:0 0 50px rgba(200,255,46,.35);opacity:0;transform-origin:0 50%}
.lbl{position:absolute;left:520px;top:1120px;font:700 20px/1 'JB';letter-spacing:.18em;color:#fff;z-index:9;background:rgba(0,0,0,.6);padding:8px 10px;border-radius:6px;opacity:0}
.finger{position:absolute;left:0;top:0;width:150px;height:150px;margin:-75px 0 0 -75px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.55),rgba(255,255,255,.16) 60%,transparent 70%);z-index:30;box-shadow:0 0 0 4px rgba(255,255,255,.4);opacity:0}
.logo8{position:absolute;left:140px;top:342px;width:560px;opacity:0;filter:drop-shadow(0 0 40px rgba(10,108,255,.6));transform-origin:0 50%}
.cpc{position:absolute;left:140px;top:750px}.cpc b{display:block;width:max-content;padding:14px 28px;margin-bottom:18px;border:3px solid #C8FF2E;color:#C8FF2E;font:800 54px/1 'JB';letter-spacing:.08em;border-radius:16px;opacity:0;transform-origin:0 50%;background:rgba(200,255,46,.06)}
.hl{background:${C.lime};color:#0A0C10;padding:0 22px;display:inline-block;transform:rotate(-1.5deg)}
.botband{position:absolute;left:0;right:0;bottom:0;height:200px;background:linear-gradient(180deg,transparent,rgba(5,6,10,.92) 60%);z-index:8}
.url8{position:absolute;left:0;right:0;bottom:72px;text-align:center;font:600 30px/1 'JB';letter-spacing:.2em;color:${C.text};z-index:9;opacity:0}
.card{position:absolute;background:linear-gradient(180deg,#151A24,#0E1118);border-radius:34px;border:2px solid rgba(255,255,255,.14);box-shadow:0 40px 90px rgba(0,0,0,.6),0 0 60px rgba(200,255,46,.12);transform-origin:50% 50%;opacity:0}
.avr{position:absolute;left:44px;top:44px;width:96px;height:96px;border-radius:50%;background:conic-gradient(from 200deg,${C.lime},${C.cyan},${C.blue},${C.lime})}
.who{position:absolute;left:166px;top:52px;font:700 44px/1.1 'IN'}.who small{display:block;font:600 20px/1 'JB';letter-spacing:.2em;color:${C.dim};margin-top:12px}
.date{position:absolute;right:44px;top:62px;padding:12px 18px;border-radius:12px;border:2px solid rgba(255,255,255,.25);font:700 24px/1 'JB';letter-spacing:.1em;color:${C.text};transform-origin:100% 50%}
.quote{position:absolute;left:44px;right:44px;top:196px;font:800 74px/1.08 'IN';letter-spacing:-.02em;color:#fff}
.quote span{opacity:0;display:inline-block}
.skel{position:absolute;left:44px;right:44px;top:210px}.skel i{display:block;height:34px;border-radius:17px;background:rgba(255,255,255,.1);margin-bottom:26px}.skel i:nth-child(2){width:86%}.skel i:nth-child(3){width:58%}
.caret{position:absolute;left:44px;top:204px;width:6px;height:78px;background:#C8FF2E;box-shadow:0 0 20px #C8FF2E}
.srcline{position:absolute;left:44px;bottom:40px;font:600 22px/1 'JB';letter-spacing:.12em;color:${C.dim};opacity:0}
.gw2,.gw3{position:absolute;left:0;top:0;width:1080px;height:1920px}
.t2{position:absolute;width:354px;overflow:hidden;border-radius:6px;background:#111;box-shadow:0 30px 60px rgba(0,0,0,.55);transform-origin:50% 0}
.ring9{position:absolute;left:0;top:0;width:200px;height:200px;margin:-100px 0 0 -100px;border-radius:50%;border:6px solid ${C.lime};opacity:0;z-index:31}
.pw9{position:absolute;inset:0;transform:perspective(2000px) rotateX(5deg)}
.floor9{position:absolute;left:180px;width:720px;top:1380px;height:260px;background:radial-gradient(closest-side,rgba(200,255,46,.3),transparent);filter:blur(12px)}
.tile.hero.big9{transform-origin:50% 50%}
.row9{position:absolute;left:0;top:1560px;width:1080px;height:360px;transform-origin:50% 0}
`;

const body = `
<div class="gl" id="glowL"></div><div class="gl" id="glowC"></div><div class="gl" id="glowB"></div><div id="gridl"></div>
<div class="chrome"><span class="dot"></span><span id="chromeL">FIRST-FRAME CHECK</span><b>SAMPLE CONTENT</b></div><div class="ticks l"></div><div class="ticks r"></div>
<div id="shaker"><div id="cam">${s1}${s2}${s3}${sr}${s6}${s7}${s8}${s9}</div></div>
<div id="flash"></div><div id="grain"></div>`;

const runtime = fs.readFileSync("runtime.js", "utf8");
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=1080, height=1920">
<title>Kinetic type + phone UI: your first frame is your thumbnail</title>
<script src="assets/lib/gsap.min.js"></script>
<style>${css}</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1080" data-height="1920">
${body}
</div>
<script>
const CFG = ${JSON.stringify({ DUR, T, C, beats })};
${runtime}
</script>
</body>
</html>`;
fs.writeFileSync("index.html", html);
fs.mkdirSync("../audio", { recursive: true });
fs.writeFileSync("../audio/cues.json", JSON.stringify({ DUR, T }, null, 1));
console.log("index.html", Math.round(html.length / 1024), "KB, duration", DUR);
console.log(Object.entries(T).filter(([k]) => k !== "hits" && k !== "B").map(([k, v]) => `${k}=${v}`).join(" "));
