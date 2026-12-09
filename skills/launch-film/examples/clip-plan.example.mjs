// clip-plan.example.mjs — pre-cut a hero clip into one file per scene, speed-ramped so its moments land on beats.
// Copy to your project root, edit SCENES (source start, source end, film beats, master) and the stills list, run it.
// HyperFrames plays each file at 1x; ramps are baked here. See references/footage.md.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const SONG = JSON.parse(fs.readFileSync('song.json', 'utf8'));
const BEAT = SONG.gridBar / 4;
const SRC24 = 'assets/clip/tour-1080.mp4';     // 24 fps, lanczos-upscaled
const SRCI = 'assets/clip/tour-interp.mp4';    // 72 fps motion-interpolated (for the slow-motion parts)

// [sourceStart, sourceEnd, filmBeats, master]
const SCENES = {
  s01: [[0.0, 0.6, 1, SRC24], [0.6, 1.0, 0.5, SRC24], [1.0, 1.8, 1.5, SRC24], [1.8, 2.45, 1, SRC24]], // door on b1, bedroom, whip
  s02: [[2.45, 3.1, 1, SRC24], [3.1, 4.0, 1, SRC24], [4.0, 5.2, 1, SRC24], [5.2, 6.62, 1, SRC24]],   // corridor ramps 1.2× → 2.6×
  s03: [[6.62, 7.2, 1, SRCI], [7.2, 7.8, 3, SRCI]],                                                // burst ON the drop, then slow-mo
  s04: [[7.8, 9.95, 8, SRCI]],                                                                        // the room, ~0.53×
};

if (!fs.existsSync(SRCI)) {
  // interpolate only where slow motion is needed (6.4 s → end), at the source's 720p, then upscale like the master
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '6.4', '-i', 'assets/clip/tour-source.mp4', '-an',
    '-vf', 'minterpolate=fps=72:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,scale=1920:1080:flags=lanczos,unsharp=5:5:0.6:5:5:0.0',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', SRCI], { stdio: 'inherit' });
}
const OFFSET = { [SRC24]: 0, [SRCI]: 6.4 }; // the interpolated master starts at source 6.4 s

for (const [name, segs] of Object.entries(SCENES)) {
  const inputs = [], parts = [];
  const masters = [...new Set(segs.map((s) => s[3]))];
  masters.forEach((m) => inputs.push('-i', m));
  let total = 0;
  segs.forEach(([a, b, beats, m], i) => {
    const dur = beats * BEAT, factor = dur / (b - a), o = OFFSET[m];
    total += dur;
    parts.push(`[${masters.indexOf(m)}:v]trim=start=${(a - o).toFixed(4)}:end=${(b - o).toFixed(4)},setpts=(PTS-STARTPTS)*${factor.toFixed(6)},fps=60[v${i}]`);
  });
  const fc = parts.join(';') + ';' + segs.map((_, i) => `[v${i}]`).join('') + `concat=n=${segs.length}:v=1:a=0,eq=contrast=1.06:brightness=0.01:saturation=1.07,tpad=stop_mode=clone:stop_duration=0.1,trim=duration=${total.toFixed(4)},setpts=PTS-STARTPTS[out]`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', fc, '-map', '[out]', '-an', '-c:v', 'libx264', '-preset', 'slow',
    '-crf', '14', '-pix_fmt', 'yuv420p', '-r', '60', '-g', '30', '-movflags', '+faststart', `assets/clip/${name}.mp4`], { stdio: 'inherit' });
  const d = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `assets/clip/${name}.mp4`]).toString().trim();
  console.log(`${name}: ${segs.length} segments → ${total.toFixed(3)} s planned, ${d} s written (speeds ${segs.map(([a, b, beats]) => ((b - a) / (beats * BEAT)).toFixed(2) + '×').join(' ')})`);
}

// stills for the graphic scenes (backgrounds behind the proof cards and the end card)
fs.mkdirSync('assets/stills', { recursive: true });
for (const [n, t] of [['bedroom', 1.55], ['corridor', 3.6], ['living', 7.45], ['fireplace', 9.9]]) {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', SRC24, '-frames:v', '1', '-q:v', '2', `assets/stills/${n}.jpg`]);
}
console.log('stills: bedroom, corridor, living, fireplace');
