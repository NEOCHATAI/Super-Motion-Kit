// Reusable early-2000s desktop UI kit for the retro-web-desktop style. Pure string builders: nothing here knows the film.
// build.mjs imports these, lays the pages out, and keeps every number and sentence of the story.

export const C = { desk: "#0B7F85", grey: "#C3C3C3", greyLt: "#DFDFDF", shade: "#7B7B7B", dark: "#2B2B2B", navy: "#0A246A", sky: "#3A78D8", red: "#D61F1F", yellow: "#FFE94A", link: "#0000EE", green: "#0B8A2B", lcd: "#101410", lcdOn: "#FF3B2F", lcdGreen: "#3CFF6A", ink: "#101060" };

// ---------- clip-art town: flat colours with a hard dark outline (swap this for your own scene; keep the outline rule) ----------
export function town(id, w, h, extra = "") {
  const ol = "#14283A";
  const house = (x, y, bw, bh, wall, roof) => `<g stroke="${ol}" stroke-width="4" stroke-linejoin="round"><rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="${wall}"/><polygon points="${x - 10},${y} ${x + bw / 2},${y - bh * .55} ${x + bw + 10},${y}" fill="${roof}"/><rect x="${x + bw * .14}" y="${y + bh * .28}" width="${bw * .2}" height="${bh * .26}" fill="#CFE8FF"/><rect x="${x + bw * .6}" y="${y + bh * .28}" width="${bw * .2}" height="${bh * .26}" fill="#CFE8FF"/><rect x="${x + bw * .42}" y="${y + bh * .55}" width="${bw * .16}" height="${bh * .45}" fill="#6B3E1B"/></g>`;
  const pine = (x, y, s) => `<g stroke="${ol}" stroke-width="4" stroke-linejoin="round"><polygon points="${x},${y - 150 * s} ${x + 46 * s},${y - 60 * s} ${x - 46 * s},${y - 60 * s}" fill="#1E6B33"/><polygon points="${x},${y - 100 * s} ${x + 60 * s},${y} ${x - 60 * s},${y}" fill="#2A8A42"/><rect x="${x - 8 * s}" y="${y}" width="${16 * s}" height="${26 * s}" fill="#5A3416"/></g>`;
  const lamp = (x, y) => `<g stroke="${ol}" stroke-width="4"><rect x="${x - 4}" y="${y - 90}" width="8" height="90" fill="#555"/><rect x="${x - 4}" y="${y - 90}" width="38" height="8" fill="#555"/><circle cx="${x + 32}" cy="${y - 74}" r="13" fill="#FFF07A"/></g>`;
  return `<svg id="${id}" width="${w}" height="${h}" viewBox="0 0 900 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" style="display:block">
  <defs><linearGradient id="${id}-sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6CB4F5"/><stop offset="1" stop-color="#D5ECFF"/></linearGradient></defs>
  <rect width="900" height="520" fill="url(#${id}-sk)"/>
  <polygon points="0,300 140,170 260,270 400,130 560,290 700,170 900,300 900,520 0,520" fill="#5E8F6B" stroke="${ol}" stroke-width="4"/>
  <polygon points="400,130 440,176 420,172 400,196 380,170 360,176" fill="#fff" stroke="${ol}" stroke-width="3"/>
  <rect x="0" y="300" width="900" height="220" fill="#7DBB5B" stroke="${ol}" stroke-width="4"/>
  <path d="M0 470 C 200 430, 320 500, 520 450 S 800 440, 900 470 L900 520 L0 520Z" fill="#3E8EE0" stroke="${ol}" stroke-width="4"/>
  <path d="M60 488 C 220 456, 330 512, 520 470" stroke="#A8D4FF" stroke-width="6" fill="none"/>
  ${pine(70, 380, 1.1)}${pine(150, 395, .8)}${pine(840, 385, 1.1)}${pine(770, 400, .85)}
  ${house(190, 330, 110, 80, "#F4D9A0", "#B83A2E")}${house(560, 336, 120, 76, "#E9B8B0", "#3C5A9A")}${house(700, 346, 90, 66, "#BFD8A0", "#B83A2E")}
  <g stroke="${ol}" stroke-width="4" stroke-linejoin="round"><rect x="340" y="318" width="190" height="100" fill="#F2F2F2"/><polygon points="330,318 435,262 540,318" fill="#C23B2E"/><rect x="420" y="352" width="30" height="66" fill="#6B3E1B"/><rect x="360" y="340" width="40" height="34" fill="#CFE8FF"/><rect x="470" y="340" width="40" height="34" fill="#CFE8FF"/><rect x="430" y="200" width="6" height="64" fill="#444"/><polygon points="436,202 486,214 436,228" fill="#D61F1F"/></g>
  ${lamp(310, 420)}${lamp(560, 424)}${lamp(120, 430)}
  <g stroke="${ol}" stroke-width="3" fill="#B8B8B8"><rect x="610" y="420" width="16" height="30"/><rect x="640" y="424" width="16" height="30"/><rect x="670" y="418" width="16" height="30"/></g>
  ${extra}
  </svg>`;
}

// ---------- UI atoms ----------
// A dialog box. x, y, w, h are page coordinates; the runtime pops it in and out. o.err gives it a red title bar.
export const win = (id, x, y, w, h, title, body, o = {}) => `
<div class="abs bev dlg" id="${id}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;padding:6px;opacity:0;transform-origin:50% 50%">
  <div class="title ${o.err ? "err" : ""}"><span>${title}</span><span class="tb"><i class="bev">_</i><i class="bev">&#9633;</i><i class="bev xb">x</i></span></div>
  <div style="position:absolute;left:6px;right:6px;top:70px;bottom:6px">${body}</div>
</div>`;
export const icoInfo = (bg, glyph, fg = "#000") => `<div style="flex:none;width:130px;height:130px;background:${bg};border:6px solid #14283A;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:92px;font-weight:700;color:${fg}">${glyph}</div>`;
export const lampSvg = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100"><g stroke="#14283A" stroke-width="5" stroke-linejoin="round"><rect x="26" y="20" width="9" height="76" fill="#555"/><rect x="26" y="20" width="44" height="9" fill="#555"/><circle cx="72" cy="40" r="19" fill="#FFF07A"/><rect x="16" y="90" width="30" height="8" fill="#555"/></g><g stroke="#FFD500" stroke-width="5"><path d="M72 8 V0 M92 22 L98 14 M98 42 H100 M48 22 L42 14"/></g></svg>`;
export const dropSvg = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100"><path d="M50 6 C 50 6 18 46 18 66 A 32 32 0 0 0 82 66 C 82 46 50 6 50 6Z" fill="#3E8EE0" stroke="#14283A" stroke-width="6"/><path d="M34 64 A 18 18 0 0 0 48 82" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>`;
export const globeSvg = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="#3E8EE0" stroke="#14283A" stroke-width="6"/><g fill="none" stroke="#fff" stroke-width="4"><ellipse cx="50" cy="50" rx="18" ry="42"/><path d="M8 50 H92 M14 28 H86 M14 72 H86"/></g><path d="M30 30 L44 26 L46 40 L34 46Z M58 52 L74 48 L70 68 L56 66Z" fill="#7DBB5B" stroke="#14283A" stroke-width="3"/></svg>`;
export const hourSvg = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100"><g stroke="#14283A" stroke-width="6" stroke-linejoin="round"><path d="M22 8 H78 L78 22 L56 50 L78 78 V92 H22 V78 L44 50 L22 22Z" fill="#fff"/><path d="M30 14 H70 L56 40 H44Z" fill="#E7B63A" stroke="none"/><path d="M36 86 H64 L56 66 H44Z" fill="#E7B63A" stroke="none"/></g></svg>`;

// LCD readout with a small label above (the runtime changes both text nodes: ids `${id}` and `${id}-l`).
export const lcdBox = (id, label, val, cls, style) => `<div class="lcd ${cls}" style="${style}"><div id="${id}-l" style="font-size:24px;color:#fff;text-shadow:none;font-family:Lib">${label}</div><div id="${id}" style="line-height:1">${val}</div></div>`;
// 88x31-style footer badge
export const badge = (t, bg, fg, w = 176) => `<div style="width:${w}px;height:62px;background:${bg};color:${fg};border:3px solid;border-color:#fff #333 #333 #fff;font-size:18px;line-height:1.05;font-weight:700;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 6px">${t}</div>`;
// Site banner at the top of a page. Brand and nav are plain strings: keep the site fictional (see STYLE.md, "no real brand on screen").
export const banner = ({ brand, nav, from = "#0A246A", to = "#2F6FDB", italic = true }) => `<div style="height:98px;background:linear-gradient(90deg,${from},${to});color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 46px 0 40px;border-bottom:6px solid ${C.yellow}"><b style="font-size:44px;letter-spacing:.02em;${italic ? "font-style:italic" : ""}">${brand}</b><span style="font-size:23px">${nav}</span></div>`;

// Desktop icons along the top of the wallpaper: [label, left, css for the 62px glyph]
export const desktopIcons = (list) => list
  .map(([n, x, css]) => `<div class="abs" style="left:${x}px;top:12px;width:170px;margin-left:-10px;text-align:center;color:#fff;font-size:24px;text-shadow:1px 1px #000"><div style="margin:0 auto 6px;width:62px;height:62px;${css}"></div>${n}</div>`).join("");

// Footer badges + modem line, shown on every page at the bottom of the browser pane (decorative furniture, outside the text safe zone)
export const footer = (modemLine) => {
  const b = (...a) => badge(...a);
  return `<div style="position:absolute;left:40px;top:1290px;z-index:10;width:856px;display:flex;gap:14px;flex-wrap:nowrap">${b("BEST VIEWED<br>800 x 600", "#0A246A", "#fff", 150)}${b("NOW IN<br>COLOR!", "#A01010", "#FFE94A", 150)}${b("SIGN MY<br>GUESTBOOK", "#075F20", "#fff", 150)}${b("WEB RING<br>&lt; PREV | NEXT &gt;", "#FFE94A", "#000", 200)}${b("UNDER<br>CONSTRUCTION", "#FF8A00", "#000", 150)}</div>
<div style="position:absolute;left:40px;top:1370px;z-index:10;width:856px;font-size:22px;color:#444;text-align:center">${modemLine}</div>`;
};

export const css = `
@font-face{font-family:'Lib';src:url('assets/fonts/LiberationSans-Regular.ttf');font-weight:400;font-display:block}
@font-face{font-family:'Lib';src:url('assets/fonts/LiberationSans-Bold.ttf');font-weight:700;font-display:block}
@font-face{font-family:'Lcd';src:url('assets/fonts/ShareTechMono-Regular.ttf');font-display:block}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:${C.desk}}
#root{position:relative;width:1080px;height:1920px;overflow:hidden;font-family:'Lib',Arial,sans-serif;color:#000;-webkit-font-smoothing:none;
  background:${C.desk};background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.045) 0 2px,transparent 2px 4px)}
.abs{position:absolute}
.bev{background:${C.grey};border:3px solid;border-color:#fff ${C.dark} ${C.dark} #fff;box-shadow:inset -2px -2px 0 ${C.shade},inset 2px 2px 0 ${C.greyLt}}
.sunk{background:#fff;border:3px solid;border-color:${C.shade} #fff #fff ${C.shade};box-shadow:inset 2px 2px 0 ${C.dark}}
.title{height:58px;display:flex;align-items:center;justify-content:space-between;padding:0 8px 0 14px;background:linear-gradient(90deg,${C.navy},${C.sky});color:#fff;font-weight:700;font-size:30px;white-space:nowrap}
.title.err{background:linear-gradient(90deg,#7A0A0A,#D61F1F)}
.tb{display:flex;gap:6px}.tb i{width:44px;height:40px;font-style:normal;font-size:28px;text-align:center;line-height:34px;color:#000}
.btn{display:inline-block;padding:10px 30px;font-size:30px;font-weight:700}
.lcd{font-family:'Lcd',monospace;background:${C.lcd};color:${C.lcdOn};border:4px solid;border-color:${C.shade} #fff #fff ${C.shade};letter-spacing:.04em;text-shadow:0 0 10px rgba(255,59,47,.55);overflow:hidden;white-space:nowrap}
.lcd.grn{color:${C.lcdGreen};text-shadow:0 0 10px rgba(60,255,106,.5)}
.pg{position:absolute;left:0;top:0;width:100%;height:100%;background:#fff;display:none}
.row{display:flex;justify-content:space-between;padding:14px 22px;border-bottom:3px solid #000;background:#fff;opacity:0}.row .m{color:#444;font-weight:400}
.dlg{z-index:30}
.chk .bx{font-size:44px}
.task{position:absolute;left:0;bottom:0;width:1080px;height:84px;display:flex;align-items:center;gap:10px;padding:0 10px;z-index:40}
`;
