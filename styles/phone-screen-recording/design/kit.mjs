// Shared look of the phone-screen-recording style: dark native UI recreated in HTML (feed cards, tabs, icons, SAMPLE chip).
// Native phone screen-recording look, dark UI. Everything is a recreation marked SAMPLE; all names are fictional.
export const C = {
  bg: "#07070A", surf: "#15161B", surf2: "#1D1E25", hair: "#2A2B33", text: "#F5F5F7", dim: "#9A9BA6", dim2: "#63646E",
  A: "#9AA4FF", B: "#FF8A3D", like: "#FF3B5C", blue: "#4C8DFF", green: "#35D07F", brand: "#0A72FF",
};

export const FONT = `@font-face{font-family:Inter;src:url("../assets/fonts/Inter-VF.ttf");font-weight:100 900}`;

export const BASE_CSS = `
${FONT}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1920px;overflow:hidden;background:${C.bg}}
body{font-family:Inter,system-ui,sans-serif;color:${C.text};position:relative;-webkit-font-smoothing:antialiased}
.abs{position:absolute}
.screen{position:absolute;inset:0;overflow:hidden;background:${C.bg}}
.glow{position:absolute;inset:-200px;filter:blur(90px) saturate(1.4);opacity:.55}
.vig{position:absolute;inset:0;background:radial-gradient(120% 80% at 50% 38%,transparent 40%,rgba(0,0,0,.6) 100%)}
.chip{display:inline-flex;align-items:center;gap:10px;height:54px;padding:0 24px;border-radius:27px;font-weight:700;font-size:26px;letter-spacing:.06em;white-space:nowrap}
.sample{border:2px solid rgba(255,255,255,.35);color:rgba(255,255,255,.82);background:rgba(255,255,255,.06)}
.photo{background-size:cover;background-position:center}
.glass{background:rgba(24,24,30,.62);backdrop-filter:blur(34px) saturate(1.5);border:1.5px solid rgba(255,255,255,.14)}
.finger{position:absolute;width:118px;height:118px;margin:-59px 0 0 -59px;border-radius:50%;
  background:radial-gradient(circle at 38% 30%,rgba(255,255,255,.9),rgba(235,238,255,.55) 55%,rgba(210,215,255,.38) 100%);
  border:3px solid rgba(255,255,255,.95);box-shadow:0 22px 44px rgba(0,0,0,.55),0 0 0 16px rgba(255,255,255,.14),0 0 0 34px rgba(255,255,255,.06),inset 0 -10px 18px rgba(120,130,200,.25)}
.card{position:absolute;border-radius:52px;background:linear-gradient(170deg,#1C1D24,#121318);overflow:hidden;
  box-shadow:0 0 0 1.5px rgba(255,255,255,.09),0 2px 0 rgba(255,255,255,.07) inset,0 30px 70px -10px rgba(0,0,0,.85),0 80px 140px -30px rgba(0,0,0,.8)}
.fadeTop{position:absolute;left:0;top:0;width:1080px;height:300px;background:linear-gradient(180deg,rgba(7,7,10,.96) 0,rgba(7,7,10,.82) 38%,rgba(7,7,10,0) 100%);z-index:35;pointer-events:none}
.fadeBot{position:absolute;left:0;bottom:0;width:1080px;height:360px;background:linear-gradient(0deg,rgba(7,7,10,.98) 0,rgba(7,7,10,.8) 45%,rgba(7,7,10,0) 100%);z-index:30;pointer-events:none}
.finger.press{transform:scale(.82)}
.ripple{position:absolute;border-radius:50%;border:4px solid rgba(255,255,255,.55)}
.avatar{border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;color:#fff}
.home-bar{position:absolute;left:390px;bottom:22px;width:300px;height:10px;border-radius:5px;background:rgba(255,255,255,.85)}
`;

// ---- icons (generic, stroke style) ----
const I = (d, s = 64, sw = 3.2, fill = "none", col = "#fff") =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill}" stroke="${col}" stroke-width="${sw / 3.2 * 1.6}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const icon = {
  heart: (s = 64, col = "#fff", fill = "none") => I(`<path d="M12 20.5s-8-4.8-8-11A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8 2.9c0 6.2-8 11-8 11z"/>`, s, 3.2, fill, col),
  comment: (s = 64, col = "#fff") => I(`<path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 20.5l1.6-5A8.5 8.5 0 1 1 21 11.5z"/>`, s, 3.2, "none", col),
  send: (s = 64, col = "#fff", fill = "none") => I(`<path d="M21.5 3 2.5 10.6l7.2 3 3 7.2z"/><path d="M9.7 13.6 21.5 3"/>`, s, 3.2, fill, col),
  bookmark: (s = 64, col = "#fff") => I(`<path d="M6 3.5h12v17l-6-4.4-6 4.4z"/>`, s, 3.2, "none", col),
  home: (s = 60, col = "#fff", fill = "none") => I(`<path d="M3.5 11 12 3.8 20.5 11v9H14.5v-5.5h-5V20h-6z"/>`, s, 3.2, fill, col),
  search: (s = 60, col = "#fff") => I(`<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>`, s, 3.2, "none", col),
  plus: (s = 60, col = "#fff") => I(`<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M12 8v8M8 12h8"/>`, s, 3.2, "none", col),
  reel: (s = 60, col = "#fff") => I(`<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M3.5 9h17M9 3.5l3 5.5M14.5 3.5 17 9"/><path d="m10.5 12.5 4 2.5-4 2.5z" fill="${col}"/>`, s, 3.2, "none", col),
  user: (s = 60, col = "#fff") => I(`<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5"/>`, s, 3.2, "none", col),
  back: (s = 56, col = "#fff") => I(`<path d="m15 4-8 8 8 8"/>`, s, 4, "none", col),
  more: (s = 56, col = "#fff") => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${col}"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>`,
  check: (s = 40, col = "#fff") => I(`<path d="m4.5 12.5 5 5 10-11"/>`, s, 4.2, "none", col),
};

// ---- status bar (screen-recording chrome, no device art) ----
export function status(time = "12:04", dark = false) {
  const c = dark ? "#000" : "#fff";
  return `<div class="abs" style="left:0;top:0;width:1080px;height:96px;z-index:50">
   <div class="abs" style="left:78px;top:30px;font-weight:700;font-size:40px;letter-spacing:-.01em;color:${c}">${time}</div>
   <div class="abs" style="right:70px;top:32px;display:flex;gap:18px;align-items:center">
     <svg width="46" height="30" viewBox="0 0 46 30" fill="${c}"><rect x="0" y="20" width="7" height="10" rx="2"/><rect x="12" y="14" width="7" height="16" rx="2"/><rect x="24" y="7" width="7" height="23" rx="2"/><rect x="36" y="0" width="7" height="30" rx="2"/></svg>
     <svg width="44" height="32" viewBox="0 0 44 32" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round"><path d="M3 11a27 27 0 0 1 38 0"/><path d="M9 18a18 18 0 0 1 26 0"/><circle cx="22" cy="26" r="2.4" fill="${c}"/></svg>
     <svg width="72" height="34" viewBox="0 0 72 34"><rect x="1.5" y="2" width="62" height="30" rx="9" fill="none" stroke="${c}" stroke-opacity=".55" stroke-width="3"/><rect x="5" y="5.5" width="46" height="23" rx="6" fill="${c}"/><rect x="66" y="12" width="5" height="10" rx="2.5" fill="${c}" fill-opacity=".55"/></svg>
   </div></div>`;
}

// ---- tab bar ----
export function tabbar(active = 0, top = 1782) {
  const items = [icon.home(62, "#fff", active === 0 ? "#fff" : "none"), icon.search(62), icon.plus(62), icon.reel(62), icon.user(62)];
  return `<div class="abs glass" style="left:0;top:${top}px;width:1080px;height:${1920 - top}px;border-radius:0;border-left:none;border-right:none;border-bottom:none;z-index:40">
   <div style="display:flex;justify-content:space-around;margin:26px 36px 0">${items.map((x, i) => `<div style="opacity:${i === active ? 1 : .62}">${x}</div>`).join("")}</div>
   <div class="home-bar" style="bottom:20px"></div></div>`;
}

// ---- post header / actions / caption ----
export function postHead(y, name = "harbour.homes", sub = "Sample listing · country house", hue = 210) {
  return `<div class="abs" style="left:110px;top:${y}px;width:860px;height:100px;display:flex;align-items:center;gap:24px">
    <div class="avatar" style="width:76px;height:76px;background:conic-gradient(from 200deg,#6B7BFF,#C77DFF,#FF8A3D,#6B7BFF);font-size:30px"><div class="avatar" style="width:66px;height:66px;background:#15161B;font-size:26px">HH</div></div>
    <div style="flex:1;line-height:1.15"><div class="t" style="font-weight:700;font-size:34px">${name}</div><div class="t" style="font-size:26px;color:${C.dim}">${sub}</div></div>
    <div style="margin-right:-8px">${icon.more(52, C.dim)}</div></div>`;
}
export function actions(y, { sendCol = "#fff", sendFill = "none", liked = false } = {}) {
  return `<div class="abs" style="left:104px;top:${y}px;width:880px;height:84px;display:flex;align-items:center;gap:36px">
    ${icon.heart(66, liked ? C.like : "#fff", liked ? C.like : "none")}${icon.comment(66)}${icon.send(66, sendCol, sendFill)}
    <div style="flex:1"></div>${icon.bookmark(66)}</div>`;
}

// photo url helper (design/ -> ../assets/photos)
export const ph = (n) => `url('../assets/photos/${n}.jpg')`;

// SAMPLE tag
export const sampleChip = (x, y, text = "SAMPLE") => `<div class="abs chip sample" style="left:${x}px;top:${y}px;z-index:60">${text}</div>`;
