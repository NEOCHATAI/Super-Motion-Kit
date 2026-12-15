/* Demo film for the retro story rig. It uses no pictures at all: paper, shapes and type are drawn in code,
   so it renders on a fresh install. It shows the five rules in 18 seconds:
   1 each shot stages its sentence  2 few elements  3 camera never stops
   4 transitions come from an object or pattern  5 a different caption system per scene.
   To make your own film: copy this folder to projects/<name>, replace the shots below, put your narration
   timings in voice/words.json (tools/word_timings.py makes them) and keep every cut inside a pause. */
'use strict';
const DUR = 18.4;
const ASSETS = [];                                   // [name, path] pictures; none needed here
const FONTS = [['PF', 'Playfair.ttf', '400 900'], ['PFI', 'PlayfairItalic.ttf', '400 900'], ['Anton', 'Anton.ttf', '400'], ['Elite', 'SpecialElite.ttf', '400']];
const GOLD = '#ffd23f', CREAM = '#f7f0e2', CYAN = '#38e1ff', ORANGE = '#ff8a2a', GREEN = '#4bff5a', RED = '#d4202e';

const cap = fn => L(0.3, fn, { roll: 0.4 });          // captions sit a little behind the camera

/* things drawn in code (a hero for the shot) */
function clapper(x, y, w, r, open) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(r * Math.PI / 180);
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 28;
  const h = w * 0.78;
  ctx.fillStyle = '#16120f'; ctx.beginPath(); ctx.roundRect(-w / 2, -h * 0.28, w, h * 0.78, 14); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#f2ece0'; ctx.font = `700 ${w * 0.09}px Anton`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('SCENE 1   TAKE 1', -w * 0.4, h * 0.02); ctx.fillText('DEMO', -w * 0.4, h * 0.2);
  ctx.save(); ctx.translate(-w / 2, -h * 0.28); ctx.rotate(-open * Math.PI / 180);       // the clapper arm
  ctx.fillStyle = '#16120f'; ctx.fillRect(0, -h * 0.2, w, h * 0.2);
  ctx.fillStyle = '#f2ece0'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(i * w / 6, -h * 0.2); ctx.lineTo(i * w / 6 + w / 12, -h * 0.2); ctx.lineTo(i * w / 6 + w / 12 - 40, 0); ctx.lineTo(i * w / 6 - 40, 0); ctx.fill(); }
  ctx.restore(); ctx.restore();
}
function paperCard(x, y, w, r, lines, t0) {
  const u = P(t0, 0.5); if (u <= 0) return;
  ctx.save(); ctx.translate(x, y + (1 - E.outQuart(u)) * 900); ctx.rotate((r + (1 - E.outQuart(u)) * 14) * Math.PI / 180);
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 24;
  ctx.fillStyle = '#f2efe8'; ctx.fillRect(-w / 2, -w * 0.62, w, w * 1.24);
  ctx.shadowColor = 'transparent'; ctx.strokeStyle = '#3a2d22'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  lines.forEach((ln, i) => { const k = P(t0 + 0.4 + i * 0.35, 0.5); if (k <= 0) return; ctx.beginPath(); ctx.moveTo(-w * 0.36, -w * 0.38 + i * w * 0.2); ctx.lineTo(-w * 0.36 + ln * w * 0.72 * E.outCubic(k), -w * 0.38 + i * w * 0.2); ctx.stroke(); });
  ctx.restore();
}
function tower(x, base, w, h, c, d) {                  // a plain shape at some depth: the camera shows depth by moving past it
  L(d, () => { ctx.fillStyle = c; ctx.fillRect(x - w / 2, base - h, w, h); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(x - w / 2, base - h, w * 0.18, h); });
}

/* 1. "This is a demo film." : camera opens tight and soft, pulls back; glow type block */
function shot1(sh) {
  paperBg('#3a2a1d', '#120d09', { grid: true, step: 90, gridColor: 'rgba(255,200,120,.07)' });
  L(0.6, () => lightRays(540, -60, 0.22));
  L(1, () => { const p = slideIn(0.0, [540, 1900], [540, 1180], 0.6, 'outQuart'); clapper(p.x, p.y, 640, -4, 26 * (1 - E.outBack(P(1.3, 0.35)))); });
  cap(() => {
    type('This is a', { x: 540, y: 330, size: 72, t: 0.2, softness: 18 });
    type('demo', { x: 540, y: 520, size: 250, t: 0.7, color: GOLD, glow: 'rgba(255,200,40,.9)', wt: 700 });
    type('film.', { x: 540, y: 700, size: 120, t: 1.1, color: GOLD, glow: 'rgba(255,200,40,.8)', wt: 700 });
  });
}
/* 2. "Every scene shows what the sentence says." : the hero draws what is said; words one at a time */
function shot2(sh) {
  paperBg('#d8c7a3', '#a98f63', { grid: true, step: 70, gridColor: 'rgba(60,40,20,.2)', oy: -T * 14 });
  L(0.5, () => streaks(0.2));
  L(1, () => paperCard(540, 1020, 640, -3, [0.9, 0.7, 0.85, 0.5], 3.75));
  cap(() => serifWords(3.6, 7.4, { y: 1620, size: 84, color: '#2a190c' }));
}
/* 3. "The camera never stops." : depth. Three layers at three depths slide past at three speeds */
function shot3(sh) {
  paperBg('#1c2c3b', '#0b121a', {});
  tower(180, 1500, 220, 700, '#223548', 0.35); tower(820, 1500, 260, 900, '#223548', 0.35);
  tower(420, 1600, 300, 760, '#2d4660', 0.65); tower(930, 1600, 240, 560, '#2d4660', 0.65);
  L(1, () => { ctx.fillStyle = '#e4a23a'; ctx.beginPath(); ctx.roundRect(160, 1180, 360, 420, 10); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(160, 1180, 360, 40); });
  L(1.5, () => { ctx.fillStyle = 'rgba(8,12,18,.92)'; ctx.fillRect(-120, 1560, 1400, 500); });
  cap(() => ribbon(7.4, 11.0, { y: 520, r: -2 }));
}
/* 4. "Captions change style every scene." : typed neon */
function shot4(sh) {
  paperBg('#1b1b1d', '#0b0b0c', {});
  L(0.8, () => { ctx.fillStyle = 'rgba(20,40,38,.25)'; ctx.fillRect(0, 0, W, H); });
  cap(() => neon([{ txt: 'CAPTIONS', x: 540, y: 700, t: 11.3, d: 0.5, color: CYAN, size: 170 }, { txt: 'CHANGE', x: 540, y: 930, t: 11.9, d: 0.4, color: ORANGE, size: 170 },
    { txt: 'STYLE', x: 540, y: 1160, t: 12.4, d: 0.35, color: GREEN, size: 170 }, { txt: 'EVERY SCENE.', x: 540, y: 1400, t: 13.0, d: 0.5, color: '#ff3b4a', size: 120 }]));
}
/* 5. "And nothing is on screen for no reason." : staircase of words, then it holds */
function shot5(sh) {
  paperBg('#efe6d2', '#c9b88f', { grid: true, step: 70, gridColor: 'rgba(70,50,30,.2)' });
  L(0.5, () => streaks(0.25));
  L(1, () => { const u = E.outCubic(P(14.7, 0.8)); ctx.save(); ctx.translate(540, 1500); ctx.rotate(-0.1); ctx.fillStyle = RED; ctx.globalAlpha = u; ctx.fillRect(-90 * u, -12, 180 * u, 24); ctx.restore(); });
  cap(() => stair(14.6, 18.4, { x0: 230, y0: 420, dx: 88, dy: 140, size: 80, color: '#1d1209' }));
}

const SHOTS_DEF = [
  [0, 3.6, shot1, '#0c0907', [{ t: 0, z: 2.3, x: -90, y: 60 }, { t: 1.3, z: 1.1, x: 0, y: 0, e: 'outQuart' }, { t: 3.6, z: 1.2, e: 'lin' }]],
  [3.6, 7.4, shot2, '#cdb98f', [{ t: 0, z: 1.2, x: 50 }, { t: 3.8, z: 1.08, x: -40, e: 'lin' }]],
  [7.4, 11.0, shot3, '#0b121a', [{ t: 0, z: 1.05, x: 150 }, { t: 3.6, z: 1.3, x: -150, e: 'inOut' }]],
  [11.0, 14.6, shot4, '#0c0c0d', [{ t: 0, z: 1.1, r: 2 }, { t: 3.6, z: 1.2, r: -2, e: 'lin' }]],
  [14.6, 99, shot5, '#cfc2a2', [{ t: 0, z: 1.2, y: 60 }, { t: 1.0, z: 1.06, y: 0, e: 'outQuart' }, { t: 4, z: 1.12, e: 'lin' }]],
];
SHOTS = SHOTS_DEF.map(([t0, t1, draw, bg, cam, credit]) => ({ t0, t1, draw, bg, cam, credit }));

// transitions sit on the cut and come from something in the picture: [time, length, kind, options]
const TR_DEF = [[3.6, 0.5, 'slit', { cx: 700, color: '#caa14a' }], [7.4, 0.3, 'whip', { dir: 1 }], [11.0, 0.45, 'slats', { color: ['#16110c', '#2e2418'], dir: 1 }], [14.6, 0.34, 'zoom']];
for (const [t, d, kind, o] of TR_DEF) TRANS.push(Object.assign({ t, d, kind }, o));

// when the picture moves fast, average several instants: that is the camera shutter. [from, to, samples, shutter seconds]
const FAST = [[0, 0.7, 8, 0.02], [3.75, 4.3, 6, 0.016]];
function blurPlan(t) {
  for (const x of TRANS) if (Math.abs(t - x.t) < x.d / 2 + 0.02) return { n: x.kind === 'flash' ? 2 : 12, shutter: x.kind === 'whip' ? 0.045 : 0.03 };
  for (const [a, b, n, s] of FAST) if (t >= a && t < b) return { n, shutter: s };
  return { n: 1, shutter: 0 };
}
function hitList() { return { cuts: TRANS.map(x => [x.t, x.kind, x.d]), shots: SHOTS.map(s => s.t0) }; }
