// ===== film.js: the story's own animation (example: "A whole town sold on an auction site"). Rewrite this per topic. =====
// Helpers (P, pop, typed, blink, outCubic, money, txt, op, tf...) come from runtime-core.js. Cue times are Q.* from build.mjs.
// Rule for every function here: output = f(t). No state, no Date.now, no Math.random.
const FINAL = 1777877, ASK = 775000;

function pageH(t) {
  // countdown 7..0 while the voice says "won a whole town on eBay"
  let clk = "00:00:07", clkLabel = "TIME LEFT", bid = money(FINAL), bidLabel = "CURRENT BID", red = false;
  if (t >= Q.won) { const s = Math.max(0, 7 - Math.floor((t - Q.won) / ((Q.ebay - Q.won) / 7))); clk = "00:00:0" + s; }
  if (t >= Q.ebay) { red = Math.floor((t - Q.ebay) / 0.1) % 2 === 0 && t < Q.ebay + 0.5; }
  // the page reloads: the town is back at the start of its auction
  if (t >= Q.bridge) {
    clk = "30 DAYS"; clkLabel = "TIME LEFT"; bidLabel = "STARTING BID";
    bid = money(5000 * outCubic(P(t, Q.bidding, 1.4)));
  }
  txt("h-bid", bid); txt("h-bid-l", bidLabel); txt("h-clk", clk); txt("h-clk-l", clkLabel);
  $("h-clk").style.color = red ? "#fff" : ""; $("h-clk").style.background = red ? C.red : "";
  // thumbnail pulse + starburst spin
  tf("h-year", `rotate(7deg) scale(${1 + 0.12 * Math.sin(Math.PI * P(t, 0.14, 0.5))})`);
  tf("h-burst", `rotate(${9 + 360 * inOut(P(t, Q.town, 0.7))}deg)`);
  // headline swap
  const sw = t >= Q.bridge;
  op("h-head", sw ? 0 : 1); op("h-head2", sw ? 1 : 0);
  if (sw) {
    txt("h2a", typed("Bridgeville,", t, Q.bridge, Q.bridge + 0.46));
    txt("h2b", typed("California.", t, Q.cal, Q.cal + 0.54));
    txt("h2c", typed("Humboldt County, Northern California", t, 5.7, 6.0));
  }
  op("h-new", t >= Q.bridge ? 0 : 1);
}

function pageC(t) {
  const n = t < Q.n250 ? 0 : Math.round(250 * outCubic(P(t, Q.n250, 0.82)));
  txt("c-n", t < Q.n250 ? "0" : t >= Q.n250 + 0.82 ? "~250" : String(n));
  let v = 5000;
  if (t >= Q.almost && t < Q.hold) v = 5000 + 895000 * Math.pow(P(t, Q.almost, Q.hold - Q.almost), 1.7);
  else if (t >= Q.hold && t < Q.mill) v = 900000;
  else if (t >= Q.mill) v = 900000 + (FINAL - 900000) * Math.pow(P(t, Q.mill, Q.million - Q.mill), 1.5);
  txt("c-big", money(v));
  const big = $("c-bigbox"), hit = t >= Q.million && t < Q.million + 0.45;
  big.style.background = hit && Math.floor((t - Q.million) / 0.075) % 2 === 0 ? C.red : "";
  big.style.color = hit && Math.floor((t - Q.million) / 0.075) % 2 === 0 ? "#fff" : "";
  // chart columns grow with the bid
  const H = (x) => 8 + (x / FINAL) * 440;
  for (let i = 0; i < 30; i++) {
    const vi = 5000 + (FINAL - 5000) * Math.pow((i + 1) / 30, 2.2), vp = i === 0 ? 0 : 5000 + (FINAL - 5000) * Math.pow(i / 30, 2.2);
    const g = clamp((v - vp) / (vi - vp)), el = $("c" + i);
    el.style.height = Math.round(H(vi) * g) + "px";
    el.style.background = vi > ASK ? C.red : "#2F6FDB";
    el.style.opacity = g > 0 ? 1 : 0;
  }
  // table rows
  const row = (id, vis) => { const e = $(id); e.style.opacity = vis ? 1 : 0; };
  row("c-r1", t >= Q.almost); row("c-r3", t >= Q.mill); row("c-r4", t >= Q.million);
  { const e = $("c-r2"), p = P(t, Q.sellers, 0.25); e.style.opacity = p > 0 ? 1 : 0; e.style.transform = `translateX(${(1 - outCubic(p)) * 120}px)`; e.style.background = t >= Q.n775 && t < Q.n775 + 0.4 ? C.yellow : "#FFFBD0"; }
  // asking-price line + double bracket
  const askBottom = 34 + H(ASK);
  { const e = $("c-ask"); e.style.opacity = t >= Q.n775 ? 1 : 0; e.style.bottom = askBottom + "px"; const l = $("c-asklbl"); l.style.opacity = t >= Q.n775 ? 1 : 0; l.style.bottom = askBottom + 40 + "px"; l.style.transform = `scale(${pop(P(t, Q.n775, 0.16))})`; }
  { const e = $("c-br"), p = P(t, Q.thats, 0.4); e.style.opacity = p > 0 ? 1 : 0; e.style.bottom = askBottom + "px"; e.style.height = (H(FINAL) - H(ASK)) * outCubic(p) + "px"; e.style.right = "4px"; }
  { const e = $("c-x2"), p = P(t, Q.dbl, 0.18); e.style.opacity = p > 0 ? 1 : 0; e.style.left = "70px"; e.style.right = "auto"; e.style.top = "150px"; e.style.transform = `rotate(-6deg) scale(${lerp(1.9, 1, outCubic(p))})`; }
}

function pageD(t) {
  // heading types out
  const ht = typed("What does a whole town come with?", t, Q.so + 0.12, Q.with + 0.32);
  txt("d-ht", ht); op("d-caret", t < Q.post + 0.3 ? blink(t) || (t < Q.with + 0.35 ? 1 : 0) : 0);
  const items = [["post", Q.post, Q.zip], ["zip", Q.zip, Q.cem], ["cem", Q.cem, Q.river], ["riv", Q.river, Q.waterIn]];
  for (const [k, a, b] of items) {
    const e = $("k-" + k), p = P(t, a, 0.16);
    e.style.opacity = p > 0 ? 1 : 0; e.style.transform = `scale(${pop(p)})`; e.style.transformOrigin = "20% 50%"; $("p-" + k).style.opacity = p > 0 ? 0 : 1;
    const on = t >= a && t < b;
    e.style.background = on ? C.yellow : "transparent";
    const h = k === "zip" ? "tD-zip" : "tD-" + k;
    $(h).setAttribute("opacity", on ? 1 : 0);
  }
  // tenants
  const tn = $("d-ten");
  tn.style.opacity = t >= Q.fig0 ? 1 : 0; op("d-tenlbl", t >= Q.fig0 && t < Q.landlord ? 1 : 0);
  for (let i = 0; i < 24; i++) {
    const a = Q.fig0 + 0.06 + i * ((Q.fig1 - Q.fig0 - 0.06) / 24), p = P(t, a, 0.16);
    const f = $("f" + i); f.style.opacity = p > 0 ? 1 : 0; f.style.transform = `translateY(${(1 - pop(p)) * 30}px) scale(${pop(p)})`;
  }
  // landlord text
  txt("ll-t", typed("whoever won", t, Q.whoever, Q.ok - 0.04)); op("ll-c", blink(t));
}

function pageE(t) {
  const W = 796, w1 = W * outCubic(P(t, Q.in2004 + 0.08, 0.95));
  $("e-b1").style.width = w1 + "px"; op("e-v1", w1 > 420 ? 1 : 0);
  op("e-l2", t >= Q.town2 ? 1 : 0);
  const w2 = W * (700000 / FINAL) * outCubic(P(t, Q.real - 0.2, 0.9));
  $("e-b2").style.width = w2 + "px"; $("e-b2").style.opacity = w2 > 0 ? 1 : 0;
  { const e = $("e-v2"); e.style.left = 26 + W * (700000 / FINAL) + 22 + "px"; e.style.opacity = t >= Q.v700 ? 1 : 0; txt("e-v2", money(700000 * outCubic(P(t, Q.v700, 0.95)))); }
  { const e = $("e-sold"), p = P(t, Q.real, 0.16); e.style.opacity = p > 0 ? 1 : 0; e.style.transform = `rotate(-9deg) scale(${lerp(2.1, 1, outCubic(p))})`; }
  { const e = $("e-half"), p = P(t, Q.notEven, 0.2); e.style.opacity = p > 0 ? 1 : 0; e.style.transform = `scale(${lerp(1.5, 1, outCubic(p))})`; }
  { const pe = $("e-pie"), pp = P(t, Q.half, 0.4); pe.style.opacity = pp > 0 ? 1 : 0; pe.style.transform = `scale(${pop(pp)}) rotate(${(1 - outCubic(pp)) * -90}deg)`; }
  { const e = $("e-cents"), p = P(t, Q.half, 0.3); e.style.opacity = p > 0 ? 1 : 0; e.style.transform = `translateX(${(1 - outCubic(p)) * 140}px)`; }
}

function pageF(t) {
  txt("f-q", typed("bridgeville california town", t, Q.yet + 0.12, Q.yet + 1.15)); op("f-caret", t < Q.first ? 1 : blink(t));
  op("f-res", t >= Q.yet + 1.3 && t < Q.bids - 0.2 ? 1 : 0);
  $("f-mark").style.width = 856 * outCubic(P(t, Q.first - 0.05, 0.35)) + "px"; $("f-mark").style.height = "100%";
  op("f-meters", t >= Q.att && t < Q.bids - 0.2 ? 1 : 0);
  $("f-fame").style.width = 100 * outCubic(P(t, Q.att, 0.86)) + "%";
  op("f-paid", t >= Q.notFunded ? 1 : 0);
  $("f-paid").style.transform = `scale(${pop(P(t, Q.notFunded, 0.16))})`;
}

// things that live inside dialogs: the wait bar that creeps and stalls, the notepad line, the ticked box
function dialogContent(t) {
  $("w-bar").style.width = 34 * Math.sqrt(P(t, Q.unl, 1.5)) + "%";
  txt("n-t", typed("Bids aren't buyers.", t, Q.bids, Q.buyers + 0.34)); op("n-c", blink(t) || t < Q.buyers + 0.5 ? 1 : 0);
  op("b-c", blink(t));
  $("b-box").innerHTML = t >= Q.street + 0.3 ? "<svg width='44' height='44' viewBox='0 0 44 44'><path d='M6 24 L17 35 L38 8' fill='none' stroke='#0B8A2B' stroke-width='8' stroke-linecap='square'/></svg>" : "";
}

// called by runtime-core.js on every frame
function filmScenes(t) {
  pageH(t); pageC(t); pageD(t); pageE(t); pageF(t);
  dialogContent(t);
}
