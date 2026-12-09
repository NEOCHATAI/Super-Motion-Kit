// Objective motion analysis of a rendered video: frame-to-frame difference series.
// usage: node motion-analyze.mjs <video.mp4> [fps=30] [outCsv]   (run from the project root: bars come from song.json)
// Reports: (a) isolated spikes ("pops": a frame whose change is far larger than both neighbours),
//          (b) freezes (long runs of ~zero change), (c) per-bar motion energy, (d) overall smoothness stats.
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const file = process.argv[2];
const fps = Number(process.argv[3] || 30);
const csv = process.argv[4];
const W = 320, H = 180, N = W * H;
const BAR = (() => { try { return JSON.parse(fs.readFileSync('song.json', 'utf8')).gridBar || 2.734; } catch { return 2.734; } })();

const ff = spawn('ffmpeg', ['-v', 'error', '-i', file, '-vf', `fps=${fps},scale=${W}:${H}:flags=area,format=gray`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { stdio: ['ignore', 'pipe', 'inherit'] });
let prev = null, buf = Buffer.alloc(0);
const d = [];
ff.stdout.on('data', (chunk) => {
  buf = Buffer.concat([buf, chunk]);
  while (buf.length >= N) {
    const f = buf.subarray(0, N);
    if (prev) {
      let s = 0;
      for (let i = 0; i < N; i++) s += Math.abs(f[i] - prev[i]);
      d.push(s / N);
    }
    prev = Buffer.from(f);
    buf = buf.subarray(N);
  }
});
ff.on('close', () => {
  const t = (i) => ((i + 1) / fps);
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const overall = med(d);
  // spikes: d[i] much bigger than both neighbours (ratio) and non-trivial in absolute terms
  const spikes = [];
  for (let i = 2; i < d.length - 2; i++) {
    const nb = Math.max(d[i - 1], d[i + 1], d[i - 2], d[i + 2], 0.05);
    if (d[i] > 3.2 * nb && d[i] > 1.2) spikes.push({ t: t(i), v: d[i], nb });
  }
  // merge spikes within 3 frames
  const merged = [];
  for (const s of spikes) { const l = merged[merged.length - 1]; if (l && s.t - l.t < 3 / fps) { if (s.v > l.v) merged[merged.length - 1] = s; } else merged.push(s); }
  // freezes: runs where d < 0.02 for >= 0.6 s
  const freezes = [];
  let run = 0;
  for (let i = 0; i < d.length; i++) {
    if (d[i] < 0.02) run++; else { if (run >= 0.6 * fps) freezes.push({ from: t(i - run), to: t(i - 1), sec: run / fps }); run = 0; }
  }
  if (run >= 0.6 * fps) freezes.push({ from: t(d.length - run), to: t(d.length - 1), sec: run / fps });
  // per bar motion energy
  const bars = [];
  for (let b = 0; b * BAR < d.length / fps; b++) {
    const a = Math.floor(b * BAR * fps), z = Math.min(d.length, Math.floor((b + 1) * BAR * fps));
    if (z > a) bars.push({ b, mean: d.slice(a, z).reduce((x, y) => x + y, 0) / (z - a), max: Math.max(...d.slice(a, z)) });
  }
  // jerk: second difference magnitude (how abruptly the motion speed changes), median-normalised
  const jerk = [];
  for (let i = 2; i < d.length; i++) jerk.push(Math.abs(d[i] - 2 * d[i - 1] + d[i - 2]));
  console.log(`frames analysed: ${d.length + 1} @ ${fps}fps | median change/frame: ${overall.toFixed(3)} | median jerk: ${med(jerk).toFixed(3)} | p95 jerk: ${[...jerk].sort((a, b) => a - b)[Math.floor(jerk.length * 0.95)].toFixed(3)}`);
  console.log(`\nPOPS (isolated single-frame jumps) — ${merged.length}:`);
  for (const s of merged) console.log(`  t=${s.t.toFixed(2)}s  change=${s.v.toFixed(2)}  neighbours<=${s.nb.toFixed(2)}  bar=${(s.t / BAR).toFixed(2)}`);
  console.log(`\nFREEZES (>=0.6s of no change) — ${freezes.length}:`);
  for (const f of freezes) console.log(`  ${f.from.toFixed(2)}s → ${f.to.toFixed(2)}s (${f.sec.toFixed(1)}s)`);
  console.log('\nbar | mean change | peak change');
  for (const x of bars) console.log(String(x.b).padStart(3), x.mean.toFixed(2).padStart(8), x.max.toFixed(2).padStart(8), '#'.repeat(Math.min(60, Math.round(x.mean * 4))));
  if (csv) fs.writeFileSync(csv, 't,change\n' + d.map((v, i) => `${t(i).toFixed(3)},${v.toFixed(4)}`).join('\n'));
});
