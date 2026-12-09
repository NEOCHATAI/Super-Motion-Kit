// sfx-cues.mjs — the sound-design cue sheet. Copy to <project>/sfx-cues.mjs, then run make-sfx.mjs.
// One cue per ★ in the frame briefs — but TIME EACH ONE FROM THE BUILT FRAME (read its T_* constants / MX.beat() calls),
// not from the brief: builders legitimately move things (5 chips that can't fit 4 sixteenths, a typing run that ends early).
import fs from 'node:fs';

const SONG = JSON.parse(fs.readFileSync(new URL('./song.json', import.meta.url), 'utf8'));
const BAR = SONG.gridBar, B = BAR / 4, E = B / 2, S = E / 2;
const b = (n) => n * B, e = (n) => n * E, s = (n) => n * S;   // beats, eighths, sixteenths — same helpers as MX in the frames

// frame id → film start (seconds). Same order and durations as STORYBOARD.md; transitions never move a start.
export const FRAMES = {
  '01-cold-open': 0,
  '02-logo-drop': 2 * BAR,
  '03-product': 3 * BAR,
  // …
};
export const TOTAL = 18 * BAR; // film length

// [frame, local time, sound, options]
// sounds: impactB (the drop / end-card slam) · subdrop (pair with impactB) · impactS (title slams, beat hits) · glitch ·
//         whoosh {from:'left'|'right', dur, pre, fLo, fHi} (whip-in, peaks AT the cue) · swell {to} (whip-out that slams shut at `to`)
//         swish (light reel cuts) · riser {to} · reverse {to} (reverse cymbal into a hit) · shutter (photo strobe) ·
//         click (button press) · pop {pitch} (chips, thumbnails landing) · tick {pitch} (counters, rows) · rowtick {pitch} ·
//         typing {to, rate, exact} · chime {pitch, two} (success) · shimmer (glow sweep) · tickrain {to} (a cascade)
// options: gain (relative accent inside its kind — the mixer balances each kind against the music), pitch, pan
export const CUES = [
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ['01-cold-open', e(i), 'shutter', { gain: 0.42 + i * 0.03, pan: i % 2 ? 0.3 : -0.3 }]),
  ['01-cold-open', b(2), 'riser', { to: b(8), gain: 0.42 }],
  ['01-cold-open', b(7), 'reverse', { to: b(8), gain: 0.5 }],
  ['02-logo-drop', 0, 'impactB', { gain: 1 }],
  ['02-logo-drop', 0, 'subdrop', { gain: 0.75 }],
  ['02-logo-drop', 0.04, 'shimmer', { gain: 0.5 }],
  ['02-logo-drop', e(6), 'swell', { to: b(4), gain: 0.62 }],
  ['03-product', 0, 'whoosh', { gain: 0.55, from: 'right' }],
  ['03-product', b(1), 'click', {}],
  // …
];

// the music ducks under the two big slams (depth = gain multiplier at the hit, release in seconds)
export const DUCKS = [
  { frame: '02-logo-drop', t: 0, depth: 0.5, release: 0.5 },
];
// optional pre-hit dips (the last sixteenth before a slam). Skip them when the song already leaves a gap before its drop.
export const GAPS = [];
// optional: a song with no breakdown near the end card can still "release" — the music sweeps through a low-pass and dips
// export const MUSIC_OUTRO = { frame: '09-endcard', t: b(4), sweep: 1.6, fromHz: 16000, toHz: 380, dip: 0.6 };
