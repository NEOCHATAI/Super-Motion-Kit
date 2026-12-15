/* You were the rat that caused the plague - retro story cut.
   Rules: each shot shows what the sentence says; 2-4 things per shot; camera always moving;
   a different caption system per scene; cuts sit in the gaps between clauses. */
'use strict';
const DUR = 73.6;
const PLATES = ['pl_triumph', 'pl_triumph2', 'pl_proverbs', 'pl_tournai', 'pl_nave', 'pl_florence', 'pl_dubrovnik', 'pl_fevrier',
  'pl_atlas_asia', 'pl_atlas_caravan', 'pl_atlas_lake', 'pl_atlas_med', 'pl_lake'];
const CLEAN = ['rat', 'marmot', 'flea', 'louse', 'flag'];
const CUTS = ['sc_jews', 'disc_yersinia', 'sc_nave', 'mini1', 'mini2', 'mini3', 'mini4', 'mini5', 'mini6', 'mini7', 'mini8', 'mini9'];
const PAPER = ['stamp_notyet', 'stamp_guilty_cream'];
const ASSETS = PLATES.map(n => [n, `../assets/plates/${n}.jpg`]).concat(CLEAN.map(n => ['c_' + n, `../assets/clean/${n}.png`]),
  CUTS.map(n => [n, `../assets/cut/${n}.png`]), PAPER.map(n => [n, `../assets/paper/${n}.png`]));
const FONTS = [['PF', 'Playfair.ttf', '400 900'], ['PFI', 'PlayfairItalic.ttf', '400 900'], ['Anton', 'Anton.ttf', '400'], ['Elite', 'SpecialElite.ttf', '400']];
const GOLD = '#ffd23f', CREAM = '#f7f0e2', RED = '#d4202e', CYAN = '#38e1ff', ORANGE = '#ff8a2a', GREEN = '#4bff5a';

// captions live a little behind the camera so a hard push does not blow them up
const cap = fn => L(0.3, fn, { roll: 0.4 });
// dark gradient under the lower third so the words always read
function shade(y0, y1, a = 0.6) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
}
function shadeTop(y1, a = 0.55) { const g = ctx.createLinearGradient(0, 0, 0, y1); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, y1); }
function capsule(x, y, r, rot, a, c1, c2) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= a;
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8;
  ctx.fillStyle = c1; ctx.beginPath(); ctx.roundRect(-r * 2, -r, r * 2, r * 2, [r, 0, 0, r]); ctx.fill();
  ctx.fillStyle = c2; ctx.beginPath(); ctx.roundRect(0, -r, r * 2, r * 2, [0, r, r, 0]); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-r * 1.6, -r * 0.7, r * 3.2, r * 0.22);
  ctx.restore();
}
function days(x0, y0, cols, cell, from, to, t0, t1, color) {
  for (let i = from; i < to; i++) {
    const t = t0 + (t1 - t0) * (i - from) / Math.max(1, to - from - 1), u = P(t, 0.14);
    if (u <= 0) continue;
    const x = x0 + (i % cols) * cell, y = y0 + Math.floor(i / cols) * cell;
    ctx.save(); ctx.translate(x, y); ctx.scale(E.outBack(u), E.outBack(u));
    ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.strokeRect(-cell * 0.38, -cell * 0.38, cell * 0.76, cell * 0.76);
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-cell * 0.26, -cell * 0.26); ctx.lineTo(cell * 0.26, cell * 0.26);
    ctx.moveTo(cell * 0.26, -cell * 0.26); ctx.lineTo(-cell * 0.26, cell * 0.26); ctx.stroke(); ctx.restore();
  }
}
// where a cut-out sits when it flies in from the edge, settles, and (optionally) leaves
function fly(t0, from, to, d = 0.55, tOut, toOut) {
  const a = slideIn(t0, from, to, d, 'outQuart');
  if (tOut === undefined) return a;
  const b = slideIn(tOut, to, toOut, 0.4, 'inCubic');
  return P(tOut, 0.4) > 0 ? b : a;
}

/* ---- 1. You were the rat that caused the plague. Not literally, but stay with me. ---- */
function shot1(sh) {
  L(0.45, () => plate('pl_triumph', { k: 1.3, fx: 0.5, fy: 0.55, gray: 1, bright: 0.55, blur: pull(0, 1.0, 10) }));
  L(0.7, () => fog(0, 4.4, '150,120,80', 0.35));
  L(1, () => {
    const p = fly(0.0, [560, 1700], [560, 1310], 0.5);
    el('c_rat', { x: p.x, y: p.y + Math.sin(T * 1.6) * 5, h: 1000, r: -2, sh: 60, sha: 0.55, blur: pull(0, 0.9, 16) });
  });
  cap(() => {
    shadeTop(900, 0.5);
    const o = 2.0;
    type('You were the', { x: 540, y: 235, size: 70, t: 0.0, out: o, softness: 18 });
    type('rat', { x: 540, y: 405, size: 270, t: 0.58, out: o, color: GOLD, glow: 'rgba(255,200,40,.9)', wt: 700, softness: 22 });
    type('that caused', { x: 540, y: 575, size: 70, t: 0.8, out: o });
    type('the plague.', { x: 540, y: 690, size: 130, t: 1.24, out: o, color: GOLD, glow: 'rgba(255,200,40,.8)', wt: 700 });
    serifWords(2.22, 4.28, { y: 600, size: 78 });
  });
}
/* ---- 2. 1338, a lake in Central Asia. The bacterium lives in wild rodents like marmots, ---- */
function shot2(sh) {
  L(0.5, () => plate('pl_lake', { k: 1.15, fx: 0.55 + 0.05 * P(sh.t0, 5), fy: 0.55, blur: pull(sh.t0, 0.9, 12), dim: 'rgba(30,18,8,.18)' }));
  L(0.75, () => { shade(700, 1920, 0.5); });
  L(1, () => {
    const m = fly(8.0, [560, 2250], [560, 1730], 0.8);
    el('c_marmot', { x: m.x, y: m.y, w: 1180, r: 0, sh: 50, sha: 0.55, blur: pull(8.0, 0.8, 14) });
  });
  cap(() => {
    dateText('1338', { t: 4.4, x: 540, y: 520, size: 330, out: 6.7 });
    serifWords(5.3, 9.46, { y: 640, size: 74 });
  });
}
/* ---- 3. not city rats. ---- */
function shot3(sh) {
  L(0.5, () => plate('pl_proverbs', { k: 1.3, fx: 0.5, fy: 0.35, gray: 1, bright: 0.6, blur: pull(sh.t0, 0.4, 8) }));
  L(1, () => {
    const p = fly(9.5, [1300, 1380], [610, 1360], 0.4);
    el('c_rat', { x: p.x, y: p.y, h: 880, r: -5, sh: 50, sha: 0.55 });
    strokeLine([[300, 1100], [900, 1600]], { t: 9.85, d: 0.18, w: 34 });
    strokeLine([[900, 1090], [300, 1620]], { t: 10.0, d: 0.18, w: 34 });
  });
  cap(() => { shadeTop(700, 0.5); serifWords(9.46, 10.5, { y: 340, size: 96 }); });
}
/* ---- 4. Then people move it. Caravans carry it west. ---- */
function shot4(sh) {
  L(0.55, () => plate('pl_atlas_caravan', { k: 1.4, fx: 0.5, fy: 0.34, dx: 110 * (1 - 2 * P(sh.t0, sh.t1 - sh.t0)), dim: 'rgba(40,22,8,.12)' }));
  L(1, () => strokeLine([[960, 700], [700, 640], [420, 760], [150, 700]], { t: 11.7, d: 0.9, w: 16, dash: [30, 18], head: true }));
  cap(() => ribbon(10.5, 13.19, { y: 1560, r: -2.2 }));
}
/* ---- 5. By October 1347, Genoese ships reach Sicily with sailors already dying. ---- */
function shot5(sh) {
  L(0.5, () => plate('pl_nave', { k: 1.15, fx: 0.55, fy: 0.5, dim: 'rgba(16,10,4,.12)', blur: pull(sh.t0, 0.8, 12) }));
  L(0.8, () => shade(1150, 1920, 0.68));
  cap(() => {
    dateText('OCT 1347', { t: 13.3, x: 540, y: 520, size: 260, out: 15.0 });
    serifWords(15.26, 18.22, { y: 1560, size: 72 });
  });
}
/* ---- 6. Rats get the blame. ---- */
function shot6(sh) {
  L(0.5, () => plate('pl_triumph2', { k: 1.3, fx: 0.5, fy: 0.5, gray: 1, bright: 0.5, blur: pull(sh.t0, 0.3, 8) }));
  L(0.6, () => { ctx.fillStyle = 'rgba(120,10,16,.38)'; ctx.fillRect(0, 0, W, H); });
  L(1, () => {
    const p = fly(18.2, [-300, 1330], [540, 1300], 0.38);
    el('c_rat', { x: p.x, y: p.y, h: 960, r: 3, sh: 50, sha: 0.6 });
    stamp('stamp_guilty_cream', { t: 18.85, x: 560, y: 1230, w: 940, r: -9 });
  });
  cap(() => { shadeTop(760, 0.55); serifWords(18.22, 19.3, { y: 420, size: 112 }); });
}
/* ---- 7. But in 2018, researchers tested nine European outbreaks. ---- */
function shot7(sh) {
  paperBg('#efe6d2', '#cdbd9c', { grid: true, step: 70, gridColor: 'rgba(70,50,30,.2)', oy: -T * 12 });
  L(0.5, () => streaks(0.2));
  L(1, () => {
    for (let i = 0; i < 9; i++) {
      const cx = 215 + (i % 3) * 325, cy = 700 + Math.floor(i / 3) * 330;
      const p = slideIn(20.7 + i * 0.1, [cx + (i % 2 ? 900 : -900), cy - 220], [cx, cy], 0.45, 'outQuart');
      if (p.u <= 0) continue;
      el('mini' + (i + 1), { x: p.x, y: p.y, w: 300, r: (i % 2 ? 3 : -3) + (i % 3), sh: 30, sha: 0.45 });
    }
  });
  cap(() => {
    dateText('2018', { t: 19.4, x: 540, y: 560, size: 330, color: '#b3182a', out: 20.55 });
    ribbon(19.46, 22.82, { y: 290, r: -1.6 });
  });
}
/* ---- 8. The best fit wasn't rats. It was fleas and lice, living on people, ---- */
function shot8(sh) {
  paperBg('#d9c9a6', '#a88e62', { grid: true, step: 70, gridColor: 'rgba(60,40,20,.18)' });
  L(0.5, () => streaks(0.18));
  L(1, () => {
    const r = fly(23.0, [-380, 1300], [380, 1250], 0.4, 24.5, [-500, 1250]);
    el('c_rat', { x: r.x, y: r.y, h: 640, r: -4, sh: 40, sha: 0.5 });
    if (T > 23.5 && T < 24.6) { strokeLine([[130, 1010], [610, 1500]], { t: 23.6, d: 0.15, w: 30 }); strokeLine([[610, 1010], [130, 1500]], { t: 23.75, d: 0.15, w: 30 }); }
    // the people appear last: that is where they live
    const pe = slideIn(25.9, [540, 2300], [540, 1330], 0.7, 'outQuart');
    el('c_flag', { x: pe.x, y: pe.y, w: 940, sh: 40, sha: 0.5 });
    const f = fly(24.8, [1250, 700], [300, 760], 0.5);
    const fu = E.inOut(P(26.3, 0.5));
    el('c_flea', { x: lerp(f.x, 400, fu), y: lerp(f.y, 1080, fu), w: lerp(520, 190, fu), r: lerp(-10, 12, fu), sh: 30, sha: 0.5, a: T < 24.8 ? 0 : 1 });
    const l = fly(25.5, [-300, 700], [800, 800], 0.5);
    const lu = E.inOut(P(26.4, 0.5));
    el('c_louse', { x: lerp(l.x, 700, lu), y: lerp(l.y, 1120, lu), h: lerp(430, 170, lu), r: lerp(20, -12, lu), sh: 30, sha: 0.5, a: T < 25.5 ? 0 : 1 });
  });
  cap(() => serifWords(22.82, 27.06, { y: 430, size: 80, color: '#2a190c' }));
}
/* ---- 9. crowded towns, shared beds, ---- */
function shot9(sh) {
  L(0.5, () => plate('pl_proverbs', { k: 1.5, fx: 0.62, fy: 0.62, blur: pull(sh.t0, 0.5, 12), dim: 'rgba(30,16,6,.1)' }));
  L(0.8, () => shade(1200, 1920, 0.6));
  cap(() => serifWords(27.06, 28.98, { y: 1560, size: 82 }));
}
/* ---- 10. wool clothes that lice loved. ---- */
function shot10(sh) {
  L(0.5, () => plate('pl_fevrier', { k: 1.7, fx: 0.4, fy: 0.84, blur: pull(sh.t0, 0.5, 12) }));
  L(0.8, () => shadeTop(800, 0.5));
  L(1, () => {
    const l = fly(29.7, [1350, 1500], [760, 1250], 0.6);
    el('c_louse', { x: l.x, y: l.y, h: 540, r: -34, sh: 44, sha: 0.55, blur: pull(29.7, 0.6, 10) });
  });
  cap(() => serifWords(28.98, 30.8, { y: 330, size: 78 }));
}
/* ---- 11. We were the highway, ---- */
function shot11(sh) {
  L(0.5, () => plate('pl_proverbs', { k: 1.45, fx: 0.5, fy: 0.78, gray: 1, bright: 0.65, dx: 130 * (1 - 2 * P(sh.t0, 1.25)) }));
  L(1, () => {
    const u = clamp((T - 30.9) / 1.0), x = lerp(-120, 1200, E.inOut(u)), y = 980 - Math.abs(Math.sin(u * Math.PI * 3)) * 380;
    el('c_flea', { x, y, w: 260, r: lerp(-20, 25, u) + Math.sin(u * 20) * 6, sh: 36, sha: 0.6 });
  });
  cap(() => { shade(1300, 1920, 0.6); serifWords(30.8, 32.05, { y: 1560, size: 88 }); });
}
/* ---- 12. and nobody knew what to do. They blamed bad air. They blamed outsiders. ---- */
function shot12(sh) {
  L(0.5, () => plate('pl_tournai', { k: 1.35, fx: 0.5, fy: 0.42, dim: 'rgba(14,20,14,.2)' }));
  L(0.8, () => fog(33.4, 36.1, '100,150,110', 0.55));
  cap(() => {
    shade(1250, 1920, 0.6);
    serifWords(32.05, 33.7, { y: 1560, size: 76 });
    const lift = P(33.7, 1.4);
    type('bad air', { x: 330, y: 560 - lift * 30, size: 120, t: 33.74, r: -7, color: '#a8ffb6', glow: 'rgba(80,255,120,.85)', out: 35.0, wt: 700 });
    type('outsiders', { x: 690, y: 1400, size: 124, t: 35.02, r: 6, color: '#ffb0a8', glow: 'rgba(255,70,60,.9)', wt: 700 });
  });
}
/* ---- 13. In Strasbourg, in 1349, the city's Jews were accused of poisoning the wells and burned. ---- */
function shot13(sh) {
  L(0.5, () => plate('pl_atlas_med', { k: 1.4, fx: 0.5, fy: 0.28 + 0.2 * P(sh.t0, 5.4), gray: 1, bright: 0.45, blur: pull(sh.t0, 0.5, 10) }));
  L(1, () => {
    const c = slideIn(38.3, [540, 2250], [540, 1020], 0.8, 'outQuart');
    el('sc_jews', { x: c.x, y: c.y, w: 860, r: -1.5, sh: 50, sha: 0.6 });
  });
  cap(() => {
    dateText('1349', { t: 36.3, x: 540, y: 520, size: 320, out: 38.2 });
    serifWords(36.04, 41.49, { y: 1680, size: 64 });
  });
}
/* ---- 14. The plague hadn't even arrived. ---- */
function shot14(sh) {
  L(0.5, () => plate('pl_atlas_med', { k: 1.3, fx: 0.4, fy: 0.5 + 0.1 * P(sh.t0, 1.8), blur: pull(sh.t0, 0.4, 10), dim: 'rgba(30,16,6,.1)' }));
  L(1, () => { stamp('stamp_notyet', { t: 41.85, x: 540, y: 980, w: 900, r: -7 }); });
  cap(() => { shadeTop(700, 0.5); serifWords(41.49, 43.28, { y: 400, size: 84 }); });
}
/* ---- 15. Anyone who could afford it fled the cities and took it with them. ---- */
function shot15(sh) {
  L(0.5, () => plate('pl_florence', { k: 1.4, fx: 0.7 - 0.45 * P(sh.t0, 3), fy: 0.45, dim: 'rgba(30,18,8,.1)' }));
  L(1, () => {
    strokeLine([[880, 1150], [640, 1100], [380, 1160], [90, 1100]], { t: 44.5, d: 1.2, w: 16, dash: [30, 18], head: true });
    const u = E.inOut(clamp((T - 44.5) / 1.5));
    el('c_flea', { x: lerp(880, 170, u), y: lerp(1150, 1090, u) - Math.sin(u * Math.PI) * 120, w: 170, r: -90 * u + 5, sh: 30, sha: 0.6, a: T < 44.5 ? 0 : 1 });
  });
  cap(() => { shadeTop(1100, 0.0); stair(43.28, 46.24, { x0: 900, y0: 280, dx: -58, dy: 92, size: 60, out: 46.1, r: -4, color: '#150d06' }); });
}
/* ---- 16. In about four years, it killed somewhere between a third and half of Europe. ---- */
function shot16(sh) {
  L(0.5, () => plate('pl_triumph', { k: 1.9 - 0.6 * E.outCubic(P(sh.t0, 3.4)), fx: 0.5, fy: 0.62, dim: 'rgba(60,8,6,.25)' }));
  cap(() => {
    shadeTop(500, 0.5); shade(1000, 1920, 0.5);
    serifWords(46.24, 48.5, { y: 330, size: 74 });
    dateText('A THIRD', { t: 48.6, x: 540, y: 800, size: 300, r: -3 });
    dateText('to HALF', { t: 49.1, x: 540, y: 1150, size: 300, color: '#ff9a8c', r: 2 });
  });
}
/* ---- 17. Then, in 1377, one port, Ragusa, tried something new. ---- */
function shot17(sh) {
  L(0.5, () => plate('pl_dubrovnik', { k: 1.9 - 0.7 * E.outCubic(P(sh.t0, 3.2)), fx: 0.55, fy: 0.6 }));
  L(0.8, () => shade(1200, 1920, 0.55));
  cap(() => {
    dateText('1377', { t: 50.4, x: 540, y: 480, size: 330, out: 52.0 });
    serifWords(50.07, 52.8, { y: 1620, size: 74 });
    extrude('RAGUSA', { t: 52.84, x: 540, y: 1040, size: 230 });
    type('(today: Dubrovnik)', { x: 540, y: 1250, size: 44, f: 'elite', t: 53.4, color: CREAM });
  });
}
/* ---- 18. Arrivals had to wait 30 days. Later, 40. Quaranta. Quarantine. ---- */
function shot18(sh) {
  L(0.5, () => plate('pl_nave', { k: 1.3, fx: 0.5, fy: 0.45, gray: 1, bright: 0.38 }));
  L(1, () => { days(165, 600, 10, 84, 0, 30, 55.2, 55.7, CREAM); if (T > 56.8) days(165, 600 + 3 * 84, 10, 84, 30, 40, 56.86, 57.2, '#ffd23f'); });
  cap(() => {
    serifWords(54.43, 56.5, { y: 360, size: 78 });
    dateText('30 DAYS', { t: 55.34, x: 540, y: 1180, size: 220, out: 56.4 });
    dateText('40', { t: 56.86, x: 540, y: 1250, size: 420, color: '#ffd23f', out: 57.9 });
    neon([{ txt: 'QUARANTA', x: 540, y: 1360, t: 57.56, d: 0.6, color: CYAN, size: 120 }, { txt: 'QUARANTINE', x: 540, y: 1560, t: 58.32, d: 0.45, color: ORANGE, size: 150 }]);
  });
}
/* ---- 19. The same bacterium is still out there. About seven Americans catch it each year. ---- */
function shot19(sh) {
  paperBg('#26211c', '#0f0d0b', {});
  L(0.6, () => { ctx.fillStyle = 'rgba(90,70,40,.18)'; ctx.fillRect(0, 0, W, H); });
  L(1, () => {
    const p = slideIn(sh.t0, [540, -500], [540, 640], 0.7, 'outQuart');
    el('disc_yersinia', { x: p.x, y: p.y, w: 700, r: 3 + Math.sin(T * 0.8) * 2, sh: 50, sha: 0.6, blur: pull(sh.t0, 0.6, 14) });
  });
  cap(() => {
    serifWords(58.91, 61.1, { y: 1640, size: 76 });
    dateText('7', { t: 61.22, x: 540, y: 1290, size: 520, color: '#ffd23f', out: 62.9, skew: -0.04 });
    serifWords(61.1, 63.01, { y: 1640, size: 68 });
  });
}
/* ---- 20. Antibiotics treat it. The germ didn't change. Our response did. ---- */
function shot20(sh) {
  paperBg('#1b1b1d', '#0c0c0d', {});
  L(0.8, () => { ctx.fillStyle = 'rgba(20,40,38,.22)'; ctx.fillRect(0, 0, W, H); });
  L(1, () => {
    const cols = [['#c3322a', '#f0e8d4'], ['#2f7f68', '#f0e8d4'], ['#d79a2f', '#f0e8d4']];
    for (let i = 0; i < 14; i++) {
      const t0 = 63.1 + i * 0.05, u = P(t0, 0.9);
      if (u <= 0) continue;
      const x = 120 + (i % 5) * 210 + hash(i) * 50, y = lerp(-200, 360 + Math.floor(i / 5) * 150, E.outBack(u));
      capsule(x, y, 40, (hash(i + 4) - 0.5) * 2.6 + T * 0.12 * (i % 2 ? 1 : -1), 0.9, cols[i % 3][0], cols[i % 3][1]);
    }
  });
  cap(() => {
    serifWords(63.01, 64.3, { y: 760, size: 80 });
    neon([{ txt: 'THE GERM', x: 540, y: 960, t: 64.36, d: 0.3, color: '#ffffff', size: 90 }, { txt: "DIDN'T CHANGE", x: 540, y: 1110, t: 64.74, d: 0.55, color: CYAN, size: 130 },
      { txt: 'OUR RESPONSE', x: 540, y: 1330, t: 65.64, d: 0.45, color: ORANGE, size: 120 }, { txt: 'DID.', x: 540, y: 1560, t: 66.1, d: 0.25, color: '#ff3b4a', size: 260 }]);
  });
}
/* ---- 21. So, who caused the plague? ---- */
function shot21(sh) {
  L(0.5, () => plate('pl_triumph2', { k: 1.3, fx: 0.5, fy: 0.5, gray: 1, bright: 0.32 }));
  L(1, () => {
    const L5 = [['c_marmot', 300, 1000, 560, 66.7], ['c_rat', 800, 1000, 520, 66.85], ['c_flea', 300, 1430, 440, 67.0], ['c_louse', 790, 1450, 330, 67.15], ['sc_nave', 540, 1760, 600, 67.3]];
    for (const [n, x, y, w, t0] of L5) { const p = slideIn(t0, [x, y + 500], [x, y], 0.4, 'outQuart'); if (p.u > 0) el(n, { x: p.x, y: p.y, w, sh: 36, sha: 0.55, r: (x > 540 ? 3 : -3) }); }
  });
  cap(() => { shadeTop(640, 0.6); serifWords(66.61, 68.2, { y: 380, size: 98 }); });
}
/* ---- 22. The rat carried a flea. We carried the rest. ---- */
function shot22(sh) {
  L(0.5, () => plate('pl_proverbs', { k: 1.5, fx: 0.5, fy: 0.55, gray: 1, bright: 0.45 + 0.25 * P(69.6, 1.2), blur: defocus(sh.t0, 0.01, 0) }));
  L(1, () => {
    const p = fly(68.2, [-300, 1350], [540, 1310], 0.45, 69.6, [540, 2300]);
    el('c_rat', { x: p.x, y: p.y, h: 920, r: -2, sh: 50, sha: 0.6 });
    const f = slideIn(69.0, [980, 600], [560, 960], 0.4, 'outBack');
    if (T < 69.6) el('c_flea', { x: f.x, y: f.y, w: 220, r: -12, sh: 34, sha: 0.6, a: T < 69.0 ? 0 : 1 });
  });
  cap(() => { shadeTop(560, 0.55); serifWords(68.2, 71.07, { y: 340, size: 92 }); });
}
/* ---- 23. You were the rat. ---- */
function shot23(sh) {
  paperBg('#e9dfc8', '#b9a780', { grid: true, step: 70, gridColor: 'rgba(60,40,20,.16)' });
  L(0.5, () => streaks(0.22));
  L(1, () => {
    const p = slideIn(71.07, [540, 2300], [560, 1290], 0.6, 'outQuart'), ink = T > 71.95;
    el('c_rat', { x: p.x, y: p.y, h: 980, r: -2, sh: 50, sha: 0.5, bright: ink ? 0.03 : 1 });
  });
  cap(() => {
    type('You were', { x: 540, y: 250, size: 120, t: 71.3, color: '#2a190c', shadow: 0 });
    type('the rat.', { x: 540, y: 470, size: 250, t: 71.84, color: '#b3182a', glow: 'rgba(255,60,50,.35)', wt: 700, pop: 1.3 });
  });
}

const SHOTS_DEF = [
  [0, 4.28, shot1, '#0c0907', [{ t: 0, z: 2.5, x: -300, y: 40 }, { t: 1.3, z: 1.12, x: 0, y: 0, e: 'outQuart' }, { t: 4.28, z: 1.2, e: 'lin' }], 'rat: National Media Museum, via Wikimedia Commons · The Triumph of Death, Brueghel the Younger'],
  [4.28, 9.46, shot2, '#10202e', [{ t: 0, z: 1.9, x: 200, y: -60 }, { t: 1.4, z: 1.1, x: 0, y: 0, e: 'outQuart' }, { t: 5.2, z: 1.22, e: 'lin' }], 'lake: Bgag (CC0) · marmot: Pierre5018 (CC BY), Wikimedia Commons'],
  [9.46, 10.50, shot3, '#0d0b09', [{ t: 0, z: 1.3, x: 60 }, { t: 1.04, z: 1.05, x: -40, e: 'outCubic' }], 'Netherlandish Proverbs, Pieter Bruegel the Elder, 1559 (public domain)'],
  [10.50, 13.19, shot4, '#cdb98f', [{ t: 0, z: 1.25, x: -70 }, { t: 2.69, z: 1.12, x: 60, e: 'lin' }], 'caravan detail: Catalan Atlas, Abraham Cresques, 1375 (public domain)'],
  [13.19, 18.22, shot5, '#10161c', [{ t: 0, z: 1.9, x: 120, y: 200 }, { t: 1.2, z: 1.12, x: 0, y: 0, e: 'outQuart' }, { t: 5.03, z: 1.26, e: 'lin' }], 'A Genoese nave, Quinto Cenni (public domain), Wikimedia Commons'],
  [18.22, 19.30, shot6, '#0d0b09', [{ t: 0, z: 1.2, y: 40 }, { t: 1.08, z: 1.08, e: 'outCubic' }], 'rat: National Media Museum · The Triumph of Death, Brueghel the Younger'],
  [19.30, 22.82, shot7, '#d9ccb0', [{ t: 0, z: 1.18, x: 40 }, { t: 3.52, z: 1.06, x: -30, e: 'lin' }], 'details: Bruegel, Brueghel the Younger, Pierart dou Tielt, Catalan Atlas, Cenni, Limbourg brothers (public domain)'],
  [22.82, 27.06, shot8, '#b39a70', [{ t: 0, z: 1.12 }, { t: 4.24, z: 1.2, y: 30, e: 'lin' }], 'flea: CDC/Dr. Pratt · louse: CDC/J. H. Carr · flagellants: Pierart dou Tielt (public domain) · rat: Natl. Media Museum'],
  [27.06, 28.98, shot9, '#1a120a', [{ t: 0, z: 1.7, x: -120, y: 60 }, { t: 1.2, z: 1.12, x: 0, y: 0, e: 'outQuart' }, { t: 1.92, z: 1.16, e: 'lin' }], 'Netherlandish Proverbs, Pieter Bruegel the Elder, 1559 (public domain)'],
  [28.98, 30.80, shot10, '#1a1a22', [{ t: 0, z: 1.5, y: -90 }, { t: 1.2, z: 1.1, y: 0, e: 'outQuart' }, { t: 1.82, z: 1.14, e: 'lin' }], 'Limbourg brothers, Très Riches Heures, February (public domain) · louse: CDC/J. H. Carr'],
  [30.80, 32.05, shot11, '#0d0b09', [{ t: 0, z: 1.15, x: 60 }, { t: 1.25, z: 1.12, x: -60, e: 'lin' }], 'Netherlandish Proverbs, Bruegel, 1559 · flea: CDC/Dr. Pratt'],
  [32.05, 36.04, shot12, '#0d130e', [{ t: 0, z: 1.12 }, { t: 3.99, z: 1.24, x: 40, e: 'lin' }], 'Flagellants at Tournai, 1349, Pierart dou Tielt (public domain)'],
  [36.04, 41.49, shot13, '#0d0b09', [{ t: 0, z: 1.3, y: 60 }, { t: 1.2, z: 1.08, y: 0, e: 'outQuart' }, { t: 5.45, z: 1.16, e: 'lin' }], 'manuscript illustration, 1349 burning of Jews, Pierart dou Tielt · map: Catalan Atlas (public domain)'],
  [41.49, 43.28, shot14, '#cdb98f', [{ t: 0, z: 1.22 }, { t: 1.79, z: 1.1, e: 'outCubic' }], 'map: Catalan Atlas, Abraham Cresques, 1375 (public domain)'],
  [43.28, 46.24, shot15, '#1a140e', [{ t: 0, z: 1.12, x: 90 }, { t: 2.96, z: 1.2, x: -90, e: 'lin' }], 'La peste di Firenze, after Boccaccio (Wellcome Collection, CC BY) · flea: CDC/Dr. Pratt'],
  [46.24, 50.07, shot16, '#1a0b08', [{ t: 0, z: 1.1 }, { t: 3.83, z: 1.2, e: 'lin' }], 'The Triumph of Death, Pieter Brueghel the Younger, c. 1608 (public domain)'],
  [50.07, 54.43, shot17, '#0f1c2a', [{ t: 0, z: 1.1 }, { t: 4.36, z: 1.2, e: 'lin' }], 'Dubrovnik: Laszlo Szalai (public domain), Wikimedia Commons'],
  [54.43, 58.91, shot18, '#0d0f12', [{ t: 0, z: 1.14 }, { t: 4.48, z: 1.24, e: 'lin' }], 'A Genoese nave, Quinto Cenni (public domain)'],
  [58.91, 63.01, shot19, '#0f0d0b', [{ t: 0, z: 1.14, y: -40 }, { t: 4.1, z: 1.22, e: 'lin' }], 'Yersinia pestis, scanning electron micrograph: NIAID (public domain) · cases: CDC'],
  [63.01, 66.61, shot20, '#0c0c0d', [{ t: 0, z: 1.1, r: 2 }, { t: 3.6, z: 1.2, r: -2, e: 'lin' }], 'US plague: CDC, about 7 human cases a year in recent decades'],
  [66.61, 68.20, shot21, '#0d0b09', [{ t: 0, z: 1.16 }, { t: 1.59, z: 1.06, e: 'outCubic' }], 'marmot: Pierre5018 · rat: Natl. Media Museum · flea/louse: CDC · ship: Q. Cenni'],
  [68.20, 71.07, shot22, '#0d0b09', [{ t: 0, z: 1.14 }, { t: 1.4, z: 1.08, e: 'lin' }, { t: 2.87, z: 1.28, e: 'inOut' }], 'rat: National Media Museum · Netherlandish Proverbs, Bruegel, 1559'],
  [71.07, 99, shot23, '#cfc2a2', [{ t: 0, z: 1.2, y: 80 }, { t: 1.0, z: 1.06, y: 0, e: 'outQuart' }, { t: 3, z: 1.12, e: 'lin' }], 'rat: National Media Museum, via Wikimedia Commons'],
];
SHOTS = SHOTS_DEF.map(([t0, t1, draw, bg, cam, credit]) => ({ t0, t1, draw, bg, cam, credit }));

// transitions sit on the cut and are motivated by something in the picture
const TR_DEF = [
  [4.28, 0.5, 'slit', { cx: 700, color: '#caa14a' }], [9.46, 0.3, 'whip', { dir: 1 }], [10.50, 0.34, 'slit', { cx: 380, color: '#8c1f19' }],
  [13.19, 0.5, 'slats', { color: ['#241a12', '#4b3a2a'] }], [18.22, 0.28, 'whip', { dir: -1 }], [19.30, 0.34, 'flash'],
  [22.82, 0.34, 'whip', { dir: 1 }], [27.06, 0.3, 'whip', { dir: -1 }], [28.98, 0.34, 'zoom'], [30.80, 0.3, 'whip', { dir: 1 }],
  [32.05, 0.34, 'zoom'], [36.04, 0.4, 'slats', { color: ['#16110c', '#2e2418'], dir: -1 }], [41.49, 0.3, 'whip', { dir: 1 }],
  [43.28, 0.34, 'slit', { cx: 300, color: '#caa14a' }], [46.24, 0.3, 'whip', { dir: -1 }], [50.07, 0.4, 'zoom'], [54.43, 0.34, 'whip', { dir: 1 }],
  [58.91, 0.34, 'slats', { color: ['#14100c', '#2b221a'], dir: 1 }], [63.01, 0.34, 'zoom'], [66.61, 0.28, 'whip', { dir: -1 }],
  [68.20, 0.28, 'whip', { dir: 1 }], [71.07, 0.4, 'slit', { cx: 540, color: '#b3182a' }],
];
for (const [t, d, kind, o] of TR_DEF) TRANS.push(Object.assign({ t, d, kind }, o));

// when the picture moves fast, average several instants: that is the shutter
const FAST = [[0, 0.7, 8, 0.02], [8.0, 8.8, 8, 0.02], [9.5, 9.9, 8, 0.02], [18.2, 18.6, 8, 0.02], [20.7, 21.6, 6, 0.016], [23.0, 23.4, 6, 0.016],
  [24.8, 25.4, 6, 0.016], [25.5, 26.0, 6, 0.016], [25.9, 26.6, 6, 0.016], [29.7, 30.3, 6, 0.016], [30.9, 31.9, 8, 0.02], [38.3, 39.1, 6, 0.016],
  [44.5, 46.0, 6, 0.016], [66.7, 67.7, 6, 0.016], [68.2, 68.7, 6, 0.016], [69.6, 70.1, 8, 0.02], [71.07, 71.7, 6, 0.016]];
function blurPlan(t) {
  for (const x of TRANS) if (Math.abs(t - x.t) < x.d / 2 + 0.02) return { n: x.kind === 'flash' ? 2 : 12, shutter: x.kind === 'whip' ? 0.045 : 0.03 };
  for (const [a, b, n, s] of FAST) if (t >= a && t < b) return { n, shutter: s };
  return { n: 1, shutter: 0 };
}
// the hits the mixer listens to
function hitList() { return { cuts: TRANS.map(x => [x.t, x.kind, x.d]), shots: SHOTS.map(s => s.t0) }; }
