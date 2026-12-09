// usage: node scripts/measure-text.mjs  -> qa/text_bounds.json + report (exit 1 on any failure)
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import fs from 'fs'; import path from 'path';
const FRAMES = [0, 30, 100, 150, 210, 330, 380, 420, 450, 480, 510, 540, 610, 700, 730, 760, 790, 820, 870, 930, 955];
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const inputProps = { bgm: false, measure: true };
const comp = await selectComposition({ serveUrl, id: 'ProductFilm', inputProps, browserExecutable: process.env.KIT_CHROME || null });
const rows = []; const fails = [];
fs.mkdirSync('qa', { recursive: true });
for (const f30 of FRAMES) { const frame = Math.round(f30 * comp.fps / 30);
  let got = null;
  await renderStill({ composition: comp, serveUrl, inputProps, frame, output: `qa/m-${frame}.png`, scale: 0.25, browserExecutable: process.env.KIT_CHROME || null,
    onBrowserLog: (l) => { if (l.text.startsWith('MEASURE ')) got = JSON.parse(l.text.slice(8)); } });
  if (!got) { fails.push(`frame ${frame}: no measurement`); continue; }
  for (const r of got.out) { r.frame = frame; rows.push(r); if (r.probs.length) fails.push(`f${frame} [${r.kind}] "${r.txt}": ${r.probs.join('; ')}`); }
}
fs.writeFileSync('qa/text_bounds.json', JSON.stringify(rows, null, 1));
console.log(`${rows.length} text blocks measured over ${FRAMES.length} frames, ${fails.length} failing`); fails.forEach((f) => console.log(' FAIL', f));
process.exit(fails.length ? 1 : 0);
