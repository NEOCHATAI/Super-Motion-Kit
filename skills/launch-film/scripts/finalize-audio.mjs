#!/usr/bin/env node
// finalize-audio.mjs — point the assembled index.html's single <audio> at the pre-mixed track from make-sfx.mjs.
// Fades, ducks and the limiter are baked into the WAV, so the element plays it from 0 with only a safety ceiling.
// Run from the project root AFTER assemble-index + transitions inject (re-run it every time you re-assemble):
//   node finalize-audio.mjs [--track assets/bgm/mix.wav] [--total <seconds, default = the index root's data-duration>]
import fs from 'node:fs';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const TRACK = opt('track', 'assets/bgm/mix.wav');
let html = fs.readFileSync('index.html', 'utf8');
const rootDur = /data-composition-id="main"[^>]*?data-duration="([\d.]+)"/.exec(html) || /data-duration="([\d.]+)"[^>]*?data-composition-id="main"/.exec(html);
const TOTAL = Number(opt('total', rootDur ? rootDur[1] : NaN));
if (!Number.isFinite(TOTAL)) throw new Error('could not read the root duration — pass --total <seconds>');
if (!fs.existsSync(TRACK)) throw new Error(`${TRACK} not found — run make-sfx.mjs first`);

const chain = { version: 1, nodes: [{ type: 'truepeak', id: 'n1', label: 'Delivery ceiling', params: { ceiling: -1, lookahead: 3, release: 80 } }] };
const q = (o) => JSON.stringify(o).split('"').join('&quot;');
const a = html.indexOf('<audio');
if (a < 0) throw new Error('no <audio> in index.html — give assemble-index an audio_meta.json with "bgm": { "path": "' + TRACK + '", "volume": 1 }');
const tagEnd = html.indexOf('>', a);
const oldTag = html.slice(a, tagEnd + 1);
const hf = /data-hf-id="[^"]*"/.exec(oldTag);
const track = /data-track-index="([^"]*)"/.exec(oldTag)?.[1] ?? '11';
const tag = `<audio ${hf ? hf[0] + ' ' : ''}id="el-bgm" src="${TRACK}" data-start="0" data-duration="${TOTAL}" data-media-start="0" data-track-index="${track}" data-volume="1" data-fx-chain="${q(chain)}">`;
html = html.slice(0, a) + tag + html.slice(tagEnd + 1);
// float noise from the transition injector (e.g. 38.275999999999996) — tidy to 3 decimals
html = html.replace(/data-(start|duration)="(\d+\.\d{4,})"/g, (_, k, v) => `data-${k}="${Number(Number(v).toFixed(3))}"`);
fs.writeFileSync('index.html', html);
console.log('audio → ' + TRACK + ' (0 → ' + TOTAL + ' s), true-peak ceiling −1 dBTP');
