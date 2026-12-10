// Builds index.html for the retro-web-desktop style (example film: "A whole town sold on an auction site").
// Every frame is a pure function of time: renderAt(t) in runtime-core.js + film.js.
// usage: node build.mjs   (also writes cues.json for audio/mix.py)
//
// What lives where:  ui.mjs = reusable UI parts · runtime-core.js = reusable engine (page reveal, dialogs, cursor, confetti, jolts)
//                    build.mjs (this file) = the story: cue table Q, pages, dialogs, the cue tables the engine reads
//                    film.js = the story's per-page animation. For a new topic you rewrite build.mjs and film.js.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
process.chdir(path.dirname(fileURLToPath(import.meta.url)));   // run from anywhere
import { C, town, win, icoInfo, lampSvg, dropSvg, globeSvg, hourSvg, lcdBox, banner, desktopIcons, footer, css } from "./ui.mjs";

const DUR = 54.4;

// ---------- cue times (seconds): word onsets of the delivered take (voice/words.json), corrected with voice/phrases.json ----------
const Q = {
  won: 1.62, town: 2.32, ebay: 3.34,
  load1: 3.86, bridge: 4.40, cal: 4.94, bidding: 6.04, five: 6.84, k000: 7.24,
  almost: 8.40, n250: 8.66, later: 9.84, hold: 10.39, mill: 10.84, million: 11.86,
  sellers: 13.05, n775: 14.04, thats: 16.04, dbl: 16.54,
  so: 17.46, with: 19.00,
  post: 19.84, zip: 21.02, cem: 21.94, river: 23.16,
  waterIn: 24.64, waterOut: 25.84, lightsIn: 26.04, lightsOut: 26.98, even: 27.28, evenOut: 28.62,
  fig0: 29.10, fig1: 30.26, landlord: 30.78, whoever: 31.76, ok: 32.30,
  lucky: 32.74, world: 33.34, congOut: 34.80,
  unl: 35.06, winner: 36.08, paid: 36.54, retry1: 37.10, retry2: 37.38,
  in2004: 37.52, town2: 38.54, real: 39.32, v700: 40.08, notEven: 41.64, half: 42.08,
  yet: 42.98, first: 44.36, ebay2: 45.78,
  att: 46.70, famous: 47.22, notFunded: 48.10,
  bids: 49.02, buyers: 49.58,
  so2: 50.48, bid2: 51.32, street: 52.08, included: 52.40, end: 52.99,
};

// ---------- the fictional site (always generic, always an .example address, never a real brand) ----------
const SITE = {
  brand: "ONLINE AUCTION", nav: "Home | Browse | Sell | Help",
  url: "http://auction.example/item/entire-town-bridgeville-ca",
  taskbar: "Online Auction - Bridgeville",
  modem: "This page works best with a 56k modem. Please be patient while images load.",
  // window title by time: the last entry whose time has passed wins
  titles: [[0, "Entire Town - Online Auction - Browser"], [Q.almost, "Bid History - Entire Town - Browser"], [Q.so, "Item description - Browser"], [Q.in2004, "Sold! - Browser"], [Q.yet, "Search - Browser"]],
};
const bannerMain = banner({ brand: SITE.brand, nav: SITE.nav });

// ---------- highlight overlays that sit on the town drawing (film-specific: post office, ZIP tag, cemetery, river) ----------
const hl = (idp) => `
  <rect id="${idp}-post" x="318" y="190" width="236" height="240" rx="10" fill="none" stroke="#FF2A2A" stroke-width="10" stroke-dasharray="26 12" opacity="0"/>
  <g id="${idp}-zip" opacity="0"><rect x="352" y="256" width="166" height="54" rx="6" fill="#FFE94A" stroke="#000" stroke-width="5"/><text x="435" y="296" text-anchor="middle" font-family="Lcd, monospace" font-size="40" font-weight="700" fill="#000">95526</text></g>
  <ellipse id="${idp}-cem" cx="648" cy="436" rx="78" ry="40" fill="none" stroke="#FF2A2A" stroke-width="10" stroke-dasharray="26 12" opacity="0"/>
  <path id="${idp}-riv" d="M0 470 C 200 430, 320 500, 520 450 S 800 440, 900 470" fill="none" stroke="#FFE94A" stroke-width="16" stroke-dasharray="34 16" opacity="0"/>`;

// ---------- pages (coordinates are local to the page container; abs x = 72 + x, abs y = 272 + y) ----------
const pages = [];
const page = (id, inner) => pages.push(`<div class="pg" id="${id}">${inner}</div>`);

// H: hook page + the first listing view (frame 0 = thumbnail)
page("pH", `${bannerMain}
  <div id="h-crumb" style="position:absolute;left:40px;top:118px;font-size:27px;color:#555;font-weight:700">Real Estate &gt; Land &gt; <u style="color:${C.link}">Entire Towns</u></div>
  <div id="h-head" style="position:absolute;left:40px;top:156px;font-size:88px;line-height:.94;font-weight:700;letter-spacing:-.02em;color:${C.ink};white-space:nowrap">A WHOLE<br>TOWN.<br><span style="color:${C.red}">SOLD</span><br><span style="color:${C.red}">ONLINE.</span></div>
  <div id="h-head2" style="position:absolute;left:40px;top:156px;font-size:92px;line-height:.94;font-weight:700;letter-spacing:-.02em;color:${C.ink};white-space:nowrap;opacity:0"><span id="h2a"></span><br><span id="h2b"></span><span id="h2c" style="font-size:36px;letter-spacing:0;display:block;margin-top:28px;color:#555;font-weight:400"></span></div>
  <div id="h-year" style="position:absolute;right:42px;top:128px;background:${C.yellow};border:5px solid #000;transform:rotate(7deg);padding:4px 20px;font-size:44px;font-weight:700">2002!</div>
  <div id="h-new" style="position:absolute;right:56px;top:214px;background:${C.red};color:#fff;border:4px solid #000;padding:2px 12px;font-size:30px;font-weight:700;transform:rotate(-5deg)">NEW!!</div>
  <div id="h-burst" style="position:absolute;right:46px;top:296px;width:190px;height:190px;background:${C.yellow};clip-path:polygon(50% 0,60% 18%,80% 8%,80% 30%,100% 36%,86% 54%,98% 74%,76% 76%,70% 98%,52% 84%,34% 100%,28% 78%,6% 76%,18% 56%,2% 38%,24% 32%,22% 10%,42% 20%);display:flex;align-items:center;justify-content:center;text-align:center;font-weight:700;font-size:40px;line-height:1;transform:rotate(9deg)">1<br>TOWN<br>FOR<br>SALE</div>
  ${lcdBox("h-bid", "CURRENT BID", "$1,777,877", "", "position:absolute;left:40px;top:500px;width:500px;height:128px;padding:4px 14px;font-size:62px")}
  ${lcdBox("h-clk", "TIME LEFT", "00:00:07", "grn", "position:absolute;left:560px;top:500px;width:336px;height:128px;padding:4px 14px;font-size:62px")}
  <div style="position:absolute;left:40px;top:648px;width:856px;font-size:26px;line-height:1.3;background:#FFFBD0;border:3px solid #000;padding:8px 16px;white-space:nowrap"><b>Seller asks $775,000.</b> <b style="color:${C.red}">Bidding started at $5,000.</b></div>
  <div style="position:absolute;left:40px;top:722px;width:856px;height:520px;border:5px solid #000;overflow:hidden;background:#6CB4F5">${town("tH", 846, 510)}</div>
  `);

// C: bid history / ladder
const cols = Array.from({ length: 30 }, (_, i) => `<div class="col" id="c${i}" style="position:absolute;left:${28 + i * 27}px;bottom:34px;width:20px;height:0;background:#2F6FDB;border:2px solid #000"></div>`).join("");
page("pC", `${bannerMain}
  <div style="position:absolute;left:40px;top:116px;font-size:42px;font-weight:700;color:${C.ink}">Bid history</div>
  <div class="lcd" style="position:absolute;left:640px;top:112px;width:256px;height:62px;font-size:40px;line-height:54px;padding:0 12px"><span style="font-size:22px;color:#fff;text-shadow:none;font-family:Lib">BIDS </span><span id="c-n">0</span></div>
  <div class="lcd" id="c-bigbox" style="position:absolute;left:40px;top:192px;width:856px;height:168px;font-size:122px;line-height:158px;text-align:center"><span id="c-big">$5,000</span></div>
  <div style="position:absolute;left:40px;top:384px;width:856px;border:4px solid #000;font-size:31px;background:#fff">
    <div id="c-r1" class="row"><span>Nov 27</span><span class="m">first bid</span><span>$5,000</span></div>
    <div id="c-r2" class="row" style="background:#FFFBD0;font-weight:700"><span>asking price</span><span class="m">seller wants</span><span>$775,000</span></div>
    <div id="c-r3" class="row" style="color:#888"><span>...</span><span></span><span>...</span></div>
    <div id="c-r4" class="row" style="background:#CFFFD5;font-weight:700;border-bottom:0"><span>Dec 27</span><span class="m">winning bid</span><span>$1,777,877</span></div>
  </div>
  <div style="position:absolute;left:40px;top:686px;width:856px;height:564px;border:4px solid #000;background:#fff">
    <div style="position:absolute;left:24px;top:12px;font-size:24px;font-weight:700">bids over one month</div>
    <div style="position:absolute;left:24px;right:24px;bottom:32px;height:3px;background:#000"></div>
    ${cols}
    <div id="c-ask" style="position:absolute;left:24px;right:24px;bottom:0;height:0;border-top:4px dashed ${C.red};opacity:0"></div>
    <div id="c-asklbl" style="position:absolute;left:30px;bottom:0;background:${C.yellow};border:3px solid #000;font-size:22px;font-weight:700;padding:1px 8px;opacity:0">asked: $775,000</div>
    <div id="c-br" style="position:absolute;right:140px;width:0;border-left:5px solid ${C.red};opacity:0"></div>
    <div id="c-x2" style="position:absolute;right:30px;top:90px;background:${C.red};color:#fff;border:5px solid #000;font-size:64px;font-weight:700;padding:0 18px;transform:rotate(-6deg);opacity:0">x2.3</div>
  </div>`);

// D: item description (checklist that ticks on the spoken words, 24 tenants, highlights on the town)
const rows = [["post", "Post office", "<svg width='54' height='54' viewBox='0 0 54 54'><rect x='6' y='16' width='42' height='30' fill='#E7B63A' stroke='#000' stroke-width='3'/><path d='M6 16 L27 34 L48 16' fill='none' stroke='#000' stroke-width='3'/></svg>"],
  ["zip", "Its own ZIP code", "<div style='font-family:Lcd;font-size:34px;font-weight:700;border:3px solid #000;background:#FFE94A;padding:0 8px'>95526</div>"],
  ["cem", "A cemetery", "<svg width='54' height='54' viewBox='0 0 54 54'><path d='M14 50 V20 A13 13 0 0 1 40 20 V50Z' fill='#B8B8B8' stroke='#000' stroke-width='3'/><path d='M27 22 V38 M20 29 H34' stroke='#000' stroke-width='4'/></svg>"],
  ["riv", "A mile and a half of river", "<svg width='60' height='54' viewBox='0 0 60 54'><path d='M2 20 q14 -12 28 0 t28 0 M2 34 q14 -12 28 0 t28 0 M2 48 q14 -12 28 0 t28 0' fill='none' stroke='#3E8EE0' stroke-width='6'/></svg>"]];
const figs = Array.from({ length: 24 }, (_, i) => `<svg class="fig" id="f${i}" width="30" height="54" viewBox="0 0 30 54" style="position:absolute;left:${i * 35.2}px;top:0"><circle cx="15" cy="10" r="8" fill="${["#F4D9A0", "#E7B58A", "#C98E64", "#F0C9A0"][i % 4]}" stroke="#14283A" stroke-width="3"/><path d="M4 52 V30 A11 11 0 0 1 26 30 V52Z" fill="${["#3C5A9A", "#B83A2E", "#2A8A42", "#E7B63A", "#8B4EC2"][i % 5]}" stroke="#14283A" stroke-width="3"/></svg>`).join("");
page("pD", `${bannerMain}
  <div id="d-h" style="position:absolute;left:40px;top:116px;font-size:37px;font-weight:700;color:${C.ink};white-space:nowrap"><span id="d-ht"></span><span id="d-caret" style="display:inline-block;width:3px;height:36px;background:#000;vertical-align:-5px;margin-left:2px"></span></div>
  ${rows.map((r, i) => `<div class="phb" id="p-${r[0]}" style="position:absolute;left:40px;top:${176 + i * 76}px;width:856px;height:64px;display:flex;align-items:center;gap:18px;font-size:44px;color:#BBB">&#9744;<div style="height:20px;width:${[330, 420, 260, 520][i]}px;background:#E4E4E4"></div></div><div class="chk" id="k-${r[0]}" style="position:absolute;left:40px;top:${176 + i * 76}px;width:856px;height:64px;display:flex;align-items:center;justify-content:space-between;font-size:38px;opacity:0"><span><span class="bx">&#9745;</span> ${r[1]}</span>${r[2]}</div>`).join("")}
  <div style="position:absolute;left:40px;top:500px;width:856px;height:520px;border:5px solid #000;overflow:hidden;background:#6CB4F5">${town("tD", 846, 510, hl("tD"))}<div id="d-tenlbl" style="position:absolute;left:10px;top:10px;font-size:26px;font-weight:700;background:#fff;border:3px solid #000;padding:2px 12px;opacity:0">TENANTS: 20 to 30 people</div></div>
  <div id="d-ten" style="position:absolute;left:40px;top:1038px;width:856px;height:60px;opacity:0"><div style="position:absolute;left:0;top:0;width:856px;height:56px">${figs}</div></div>`);

// E: the gap (two bars to scale, stamp, pie)
page("pE", `${bannerMain}
  <div style="position:absolute;left:40px;top:116px;font-size:42px;font-weight:700;color:${C.ink}">Same town. Two prices.</div>
  <div style="position:absolute;left:40px;top:184px;width:856px;height:1090px;border:4px solid #000;background:#fff">
    <div style="position:absolute;left:26px;top:22px;font-size:32px;font-weight:700">2002 &middot; winning bid, never paid</div>
    <div id="e-b1" style="position:absolute;left:26px;top:64px;height:120px;width:0;background:#9AA8C8;border:4px solid #000;overflow:hidden"><div id="e-v1" style="position:absolute;left:12px;top:16px;font-family:Lcd;font-size:84px;font-weight:700;color:#fff;text-shadow:3px 3px #000;white-space:nowrap">$1,777,877</div></div>
    <div id="e-l2" style="position:absolute;left:26px;top:212px;font-size:32px;font-weight:700;opacity:0">2004 &middot; the town sold for real</div>
    <div id="e-b2" style="position:absolute;left:26px;top:262px;height:120px;width:0;background:${C.green};border:4px solid #000"></div>
    <div id="e-v2" style="position:absolute;top:272px;font-family:Lcd;font-size:84px;font-weight:700;color:${C.green};white-space:nowrap;opacity:0">$700,000</div>
    <div id="e-sold" style="position:absolute;right:30px;top:392px;border:6px solid ${C.red};color:${C.red};font-size:56px;font-weight:700;padding:0 16px;transform:rotate(-9deg);opacity:0;background:#fff">SOLD 2004</div>
    <div id="e-half" style="position:absolute;left:0;top:500px;width:100%;text-align:center;font-size:120px;font-weight:700;color:${C.red};line-height:1;opacity:0">NOT EVEN<br>HALF.</div>
    <div id="e-cents" style="position:absolute;left:0;top:728px;width:100%;text-align:center;font-size:40px;font-weight:700;opacity:0">39 cents on the dollar.</div><div id="e-pie" style="position:absolute;left:278px;top:806px;width:270px;height:270px;border-radius:50%;border:6px solid #000;background:conic-gradient(${C.green} 0 142deg,#C9C9C9 142deg 360deg);opacity:0"></div>
  </div>`);

// F: search page (a second site look: grey banner; same atoms)
page("pF", `${banner({ brand: "SEARCH THE WEB", nav: "Web | Images | Help", from: "#444", to: "#888", italic: false })}
  <div class="sunk" style="position:absolute;left:40px;top:128px;width:650px;height:72px;font-size:36px;line-height:64px;padding:0 14px;white-space:nowrap"><span id="f-q"></span><span id="f-caret" style="display:inline-block;width:3px;height:40px;background:#000;vertical-align:-7px"></span></div>
  <div class="bev btn" style="position:absolute;left:706px;top:128px;height:72px;line-height:48px">Search</div>
  <div id="f-res" style="position:absolute;left:40px;top:236px;width:856px;opacity:0">
    <div id="f-r1" style="position:relative;padding:16px 16px 18px;border:3px solid #000;background:#fff">
      <div id="f-mark" style="position:absolute;left:0;top:0;height:128px;width:0;background:${C.yellow};z-index:0"></div>
      <div style="position:relative;z-index:1"><div style="font-size:36px;font-weight:700;color:${C.link};text-decoration:underline;line-height:1.15">Bridgeville, California: the first town ever sold online</div>
      <div style="font-size:23px;color:${C.green};margin-top:4px">auction.example/bridgeville</div></div>
    </div>
    <div style="margin-top:20px;height:22px;width:92%;background:#D8D8D8"></div><div style="margin-top:12px;height:22px;width:70%;background:#D8D8D8"></div>
    <div style="margin-top:32px;height:30px;width:60%;background:#C9D2E8"></div><div style="margin-top:12px;height:22px;width:88%;background:#D8D8D8"></div>
  </div>
  <div id="f-meters" style="position:absolute;left:40px;top:640px;width:856px;height:420px;opacity:0">
    <div style="font-size:34px;font-weight:700">FAME</div>
    <div style="margin-top:8px;height:96px;border:4px solid #000;background:#fff;position:relative"><div id="f-fame" style="height:100%;width:0;background:linear-gradient(90deg,#2F6FDB,#6AA0FF)"></div></div>
    <div style="margin-top:34px;font-size:34px;font-weight:700">PAID BY THE 2002 WINNER</div>
    <div style="margin-top:8px;height:96px;border:4px solid #000;background:#fff;position:relative"><div id="f-paid" style="position:absolute;left:12px;top:0;font-family:Lcd;font-size:72px;line-height:86px;color:${C.red}">$0</div></div>
  </div>`);

// ---------- dialogs (absolute page coordinates; times are in DLG below) ----------
const okBtn = `<div class="bev btn" style="position:absolute;right:30px;bottom:18px">OK</div>`;
const dlgs = [
  win("d-water", 110, 840, 860, 400, "Item includes...", `<div style="display:flex;gap:30px;padding:34px 30px;align-items:center"><div style="flex:none">${dropSvg(130)}</div><div style="font-size:66px;line-height:1.02;font-weight:700">Its own<br>water system</div></div>${okBtn}`),
  win("d-lights", 110, 840, 860, 400, "Item includes...", `<div style="display:flex;gap:30px;padding:34px 30px;align-items:center"><div style="flex:none">${lampSvg(130)}</div><div style="font-size:66px;line-height:1.02;font-weight:700">...and the<br>street lights</div></div>${okBtn}`),
  win("d-even", 110, 770, 860, 500, "Item includes...", `<div style="display:flex;flex-direction:column;align-items:center;padding-top:6px"><div>${lampSvg(200)}</div><div style="font-size:74px;line-height:1;font-weight:700;text-align:center;margin-top:10px"><span style="color:${C.red}">EVEN</span> THE<br>STREET LIGHTS.</div></div>`),
  win("d-landlord", 110, 850, 860, 400, "Landlord", `<div style="padding:30px 36px"><div style="font-size:44px;font-weight:700">Your new landlord:</div><div class="sunk" style="margin-top:26px;height:96px;font-size:62px;line-height:88px;padding:0 16px;font-family:Lcd;white-space:nowrap"><span id="ll-t"></span><span id="ll-c" style="display:inline-block;width:4px;height:60px;background:#000;vertical-align:-8px"></span></div></div><div style="position:absolute;right:30px;bottom:18px;display:flex;gap:16px"><div class="bev btn">OK</div><div class="bev btn" style="font-weight:400">Cancel</div></div>`),
  win("d-cong", 110, 800, 860, 450, "You won!", `<div style="display:flex;gap:34px;padding:36px 30px;align-items:center"><div style="flex:none">${globeSvg(170)}</div><div><div style="font-size:60px;line-height:1.02;font-weight:700;color:${C.green}">Congratulations!</div><div style="font-size:38px;margin-top:14px;line-height:1.2">You are the<br>winning bidder.</div></div></div>${okBtn}`),
  win("d-wait", 110, 800, 860, 450, "Payment", `<div style="display:flex;gap:34px;padding:36px 30px;align-items:center"><div style="flex:none">${hourSvg(150)}</div><div><div style="font-size:54px;line-height:1.04;font-weight:700">Waiting for<br>payment...</div></div></div><div class="sunk" style="position:absolute;left:30px;right:30px;bottom:96px;height:50px"><div id="w-bar" style="height:100%;width:0;background:repeating-linear-gradient(90deg,#1B3FA0 0 26px,transparent 26px 30px)"></div></div>`),
  win("d-err", 110, 800, 860, 450, "Payment", `<div style="display:flex;gap:30px;padding:40px 32px 0;align-items:flex-start">${icoInfo(C.red, "x", "#fff")}<div><div style="font-size:62px;line-height:1.04;font-weight:700">The winner<br>never paid.</div><div style="font-size:30px;margin-top:20px;color:#222">Payment not received.<br>Please try again later.</div></div></div><div style="position:absolute;right:30px;bottom:20px;display:flex;gap:16px"><div class="bev btn" id="e-retry">Retry</div><div class="bev btn">Cancel</div></div>`, { err: true }),
  win("d-note", 110, 640, 860, 420, "Untitled - Notepad", `<div class="sunk" style="position:absolute;left:0;right:0;top:0;bottom:0;padding:34px 30px;font-family:Lcd;font-size:76px;line-height:1.1;white-space:nowrap"><span id="n-t"></span><span id="n-c" style="display:inline-block;width:6px;height:64px;background:#000;vertical-align:-8px"></span></div>`),
  win("d-bid", 110, 640, 860, 560, "Place a bid", `<div style="padding:30px 36px"><div style="font-size:46px;font-weight:700">Your bid:</div><div class="sunk" style="margin-top:20px;height:100px;font-size:72px;line-height:90px;padding:0 16px;font-family:Lcd">$<span id="b-c" style="display:inline-block;width:6px;height:68px;background:#000;vertical-align:-10px"></span></div><div style="margin-top:34px;font-size:44px;display:flex;align-items:center;gap:20px"><div class="sunk" id="b-box" style="width:56px;height:56px;line-height:44px;text-align:center;font-size:52px;font-weight:700"></div>Street lights included</div></div><div style="position:absolute;right:30px;bottom:18px;display:flex;gap:16px"><div class="bev btn">Place Bid</div><div class="bev btn" style="font-weight:400">Cancel</div></div>`),
].join("\n");

// ---------- what the engine (runtime-core.js) reads: pages, dialogs, cursor clicks, window jolts, effects ----------
const ENGINE = {
  // [page id, time it appears]; each new page is revealed top to bottom like an image loading on dial-up
  PAGES: [["pH", 0], ["pC", Q.almost], ["pD", Q.so], ["pE", Q.in2004], ["pF", Q.yet]],
  // the first page re-loads in steps (loading bar + modem lights) between these two times
  RELOAD: [Q.load1, Q.bridge],
  // [dialog id, in, out, taskbar title]
  DLG: [
    ["d-water", Q.waterIn, Q.waterOut, "Item includes..."],
    ["d-lights", Q.lightsIn, Q.lightsOut, "Item includes..."],
    ["d-even", Q.even, Q.evenOut, "Item includes..."],
    ["d-landlord", Q.landlord, Q.lucky, "Landlord"],
    ["d-cong", Q.lucky, Q.unl, "You won!"],
    ["d-wait", Q.unl, Q.paid, "Payment"],
    ["d-err", Q.paid, Q.in2004, "Payment"],
    ["d-note", Q.bids - 0.12, Q.so2 - 0.1, "Untitled - Notepad"],
    ["d-bid", Q.so2, DUR + 1, "Place a bid"],
  ],
  // [time of the click, target id]; targets are measured once at setup (the dialog's x button or any element inside a dialog)
  CLICKS: [[Q.waterOut, "d-water", ".xb"], [Q.lightsOut, "d-lights", ".xb"], [Q.evenOut, "d-even", ".xb"], [Q.retry1, "d-err", "#e-retry"], [Q.retry2, "d-err", "#e-retry"]],
  // dialogs that shake when they appear (an error box), and dialogs that re-pop when their button is clicked
  SHAKE: [["d-err", Q.paid]],
  REPOP: [["d-err", [Q.retry1, Q.retry2]]],
  // times of the big bangs: the whole browser window jolts
  JOLTS: [Q.million, Q.even, Q.paid],
  // confetti behind a dialog and rings spreading over the page: [from, to] (rings start at `world`, 75 ms apart)
  CONFETTI: [Q.lucky, Q.unl], PINGS: [Q.world, Q.unl],
};

const icons = desktopIcons([["My Computer", 40, "background:linear-gradient(#DDD,#999);border:4px solid #222;box-shadow:inset 0 0 0 5px #3A78D8"], ["Recycle Bin", 290, "background:#8FA;border:4px solid #222;border-radius:0 0 18px 18px"], ["Inbox (1)", 560, "background:#FFF;border:4px solid #222;background-image:linear-gradient(135deg,transparent 48%,#222 49% 52%,transparent 53%),linear-gradient(45deg,transparent 48%,#222 49% 52%,transparent 53%)"], ["Dial-up", 850, "background:#F2C14A;border:4px solid #222;border-radius:50%"]]);
const confetti = Array.from({ length: 46 }, (_, i) => `<i class="cf" id="cf${i}" style="position:absolute;left:0;top:0;width:${12 + (i % 3) * 4}px;height:${9 + (i % 4) * 3}px;background:${["#FF2A2A", "#FFE94A", "#3CFF6A", "#3A78D8", "#FF8A00"][i % 5]};opacity:0"></i>`).join("");
const pings = Array.from({ length: 16 }, (_, i) => `<i class="pg2" id="pn${i}" style="position:absolute;left:0;top:0;width:20px;height:20px;border:6px solid #FFE94A;border-radius:50%;opacity:0"></i>`).join("");

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=1080, height=1920">
<title>retro-web-desktop example</title>
<script src="assets/lib/gsap.min.js"></script>
<style>${css}</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1080" data-height="1920">
${icons}
<div class="abs bev" id="win" style="left:60px;top:134px;width:960px;height:1690px;padding:6px">
  <div class="title"><span id="w-title">${SITE.titles[0][1]}</span><span class="tb"><i class="bev">_</i><i class="bev">&#9633;</i><i class="bev">x</i></span></div>
  <div style="position:absolute;left:6px;right:6px;top:70px;bottom:6px">
    <div class="bev" style="height:64px;display:flex;align-items:center;gap:10px;padding:0 10px;font-size:28px"><b class="bev btn" style="padding:6px 22px;font-size:26px">Back</b><b class="bev btn" style="padding:6px 22px;font-size:26px">Stop</b><div class="sunk" style="flex:1;height:48px;line-height:42px;padding:0 12px;font-size:23px;overflow:hidden;white-space:nowrap">${SITE.url}</div></div>
    <div id="loadbar" style="position:absolute;left:0;right:0;top:64px;height:8px;background:#ccc"><div id="loadfill" style="height:100%;width:0;background:#2F6FDB"></div></div>
    <div class="sunk" id="pgc" style="position:absolute;left:0;right:0;top:72px;bottom:56px;overflow:hidden">
      ${pages.join("\n")}
      ${footer(SITE.modem)}
    </div>
    <div class="bev" style="position:absolute;left:0;right:0;bottom:0;height:48px;font-size:24px;line-height:42px;padding:0 12px;display:flex;justify-content:space-between"><span id="status">Done</span><span><i id="tx1" style="display:inline-block;width:14px;height:14px;background:#2B2B2B;margin-right:5px"></i><i id="tx2" style="display:inline-block;width:14px;height:14px;background:#2B2B2B;margin-right:12px"></i>Internet</span></div>
  </div>
</div>
${dlgs}
<div id="fx" class="abs" style="left:0;top:0;width:1080px;height:1920px;z-index:25;pointer-events:none;overflow:hidden">${confetti}${pings}</div>
<svg id="cursor" class="abs" width="44" height="64" viewBox="0 0 22 32" style="left:0;top:0;z-index:60;opacity:0"><path d="M2 2 V24 L8 18 L12 28 L16 26 L12 17 L20 17Z" fill="#fff" stroke="#000" stroke-width="2" stroke-linejoin="round"/></svg>
<div class="task bev" style="border-radius:0">
  <div class="bev btn" style="padding:8px 24px;font-size:32px">&#9632; Start</div>
  <div class="sunk" style="height:62px;width:400px;font-size:26px;line-height:56px;padding:0 12px;overflow:hidden;white-space:nowrap;font-weight:700">${SITE.taskbar}</div>
  <div class="bev" id="tab2" style="height:62px;width:330px;font-size:26px;line-height:56px;padding:0 12px;overflow:hidden;white-space:nowrap;opacity:0"></div>
  <div class="sunk" style="margin-left:auto;height:62px;width:150px;font-size:28px;line-height:56px;text-align:center" id="clock">11:59 PM</div>
</div>
</div>
<script>
const CFG = ${JSON.stringify({ DUR, Q, C, URL: SITE.url, TITLES: SITE.titles, ...ENGINE })};
${fs.readFileSync("runtime-core.js", "utf8")}
${fs.readFileSync("film.js", "utf8")}
</script>
</body>
</html>`;
fs.writeFileSync("index.html", html);
fs.writeFileSync("cues.json", JSON.stringify({ DUR, Q }, null, 1));
console.log("index.html", Math.round(html.length / 1024), "KB, duration", DUR);
