// Product film, 9:16. Timeline in beats on a 120 BPM bed (drop at film 2.0 s).
// SHOTS is the single source of truth; the effects are pinned relative to it.
import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useVideoConfig } from 'remotion';
import { BEAT, MUSIC_OFFSET, Preload, TOTAL_BEATS } from './kit';
import { S1Hook } from './shots/S1Hook';
import { S2Hero, S2_LEN } from './shots/S2Hero';
import { S3Upload } from './shots/S3Upload';
import { S4Director } from './shots/S4Director';
import { S5Pills } from './shots/S5Pills';
import { S6Team } from './shots/S6Team';
import { S7Check } from './shots/S7Check';
import { S8Cta } from './shots/S8Cta';
import { Measure } from './Measure';

export const SHOTS = {
  hook: { from: 0, to: 4, C: S1Hook },
  hero: { from: 2.8, to: 2.8 + S2_LEN / 15, C: S2Hero },
  upload: { from: 10, to: 18, C: S3Upload },
  director: { from: 18, to: 26, C: S4Director },
  pills: { from: 26, to: 40, C: S5Pills },
  team: { from: 40, to: 50, C: S6Team },
  check: { from: 50, to: 58, C: S7Check },
  cta: { from: 58, to: TOTAL_BEATS, C: S8Cta },
};

// [film seconds of the visual hit, file, volume, peak offset inside the file (s), optional trimStart (s)]
type Cue = { t: number; src: string; v: number; peak: number; trim?: number; note: string };
// Effects are public/audio/sfx/<name>.wav. make_assets.py writes synthesised ones; swap in recorded ones any time
// (then update `peak`, the position of the loudest moment inside the file).
const sfx = (name: string) => `audio/sfx/${name}.wav`;
export const SFX: Cue[] = [
  { t: 0.0, src: sfx('hit'), v: 0.45, peak: 0, note: 'frame 0 stab under the hook' },
  { t: 2.0, src: sfx('riser'), v: 0.42, peak: 0.9, note: 'riser into the drop' },
  { t: 1.7, src: sfx('whoosh'), v: 0.55, peak: 0.18, note: 'hero card whips in' },
  { t: 2.0, src: sfx('sub'), v: 0.75, peak: 0, note: 'BANG 1: drop (sub)' },
  { t: 2.0, src: sfx('hit'), v: 0.7, peak: 0, note: 'BANG 1: drop (hit)' },
  { t: 4.9, src: sfx('whoosh'), v: 0.55, peak: 0.18, note: 'hero whips out' },
  { t: 5.0, src: sfx('swell'), v: 0.4, peak: 0.4, note: 'roll: wall glides' },
  { t: 9.0, src: sfx('tick'), v: 0.5, peak: 0, note: 'cut to demo' },
  { t: 9.5, src: sfx('tick'), v: 0.3, peak: 0, note: 'state 1' },
  { t: 10.0, src: sfx('tick'), v: 0.26, peak: 0, note: 'state 2' },
  { t: 10.5, src: sfx('tick'), v: 0.22, peak: 0, note: 'state 3' },
  { t: 11.5, src: sfx('whoosh'), v: 0.4, peak: 0.18, note: 'state 4' },
  { t: 12.5, src: sfx('pop'), v: 0.35, peak: 0, note: 'state 5' },
  { t: 13.0, src: sfx('whoosh'), v: 0.45, peak: 0.18, note: 'cut to EVERY WEEK' },
  { t: 13.5, src: sfx('whoosh'), v: 0.4, peak: 0.18, note: 'pill 1' },
  { t: 14.5, src: sfx('tick'), v: 0.32, peak: 0, note: 'pill 2' },
  { t: 15.5, src: sfx('whoosh'), v: 0.36, peak: 0.18, note: 'pill 3' },
  { t: 16.5, src: sfx('tick'), v: 0.28, peak: 0, note: 'pill 4' },
  { t: 17.5, src: sfx('whoosh'), v: 0.32, peak: 0.18, note: 'pill 5' },
  { t: 18.5, src: sfx('riser'), v: 0.32, peak: 0.9, note: 'riser into DONE FOR YOU' },
  { t: 18.5, src: sfx('hit'), v: 0.6, peak: 0, note: 'BANG 2' },
  { t: 18.5, src: sfx('sub'), v: 0.55, peak: 0, note: 'BANG 2 sub' },
  { t: 20.0, src: sfx('whoosh'), v: 0.45, peak: 0.18, note: 'cut to team' },
  { t: 20.3, src: sfx('tick'), v: 0.3, peak: 0, note: 'bracket locks' },
  { t: 21.1, src: sfx('whoosh'), v: 0.3, peak: 0.18, note: 'switch 1' },
  { t: 22.1, src: sfx('whoosh'), v: 0.28, peak: 0.18, note: 'switch 2' },
  { t: 23.1, src: sfx('whoosh'), v: 0.26, peak: 0.18, note: 'switch 3' },
  { t: 24.1, src: sfx('whoosh'), v: 0.24, peak: 0.18, note: 'switch 4' },
  { t: 25.0, src: sfx('whoosh'), v: 0.45, peak: 0.18, note: 'cut to check' },
  { t: 25.5, src: sfx('chime'), v: 0.6, peak: 0, note: 'scan starts' },
  { t: 26.0, src: sfx('pop'), v: 0.4, peak: 0, note: 'check 1' },
  { t: 27.0, src: sfx('pop'), v: 0.36, peak: 0, note: 'check 2' },
  { t: 28.0, src: sfx('pop'), v: 0.32, peak: 0, note: 'check 3' },
  { t: 29.0, src: sfx('riser'), v: 0.3, peak: 0.9, note: 'riser into end card' },
  { t: 29.0, src: sfx('hit'), v: 0.62, peak: 0, note: 'BANG 3: logo' },
  { t: 29.0, src: sfx('sub'), v: 0.5, peak: 0, note: 'BANG 3 sub' },
  { t: 30.0, src: sfx('tick'), v: 0.35, peak: 0, note: 'CTA button' },
];

export const FILM_SECONDS = TOTAL_BEATS * BEAT; // 32 s
// Mix headroom: everything at -6 dB so the 16-bit render never clips (the drop stack hit full scale);
// tools/finish.py restores level to -16 LUFS with an oversampled limiter.
const MIX = 0.5;

export const Film: React.FC<{ bgm?: boolean; measure?: boolean }> = ({ bgm = true, measure = false }) => {
  const { fps } = useVideoConfig();
  const total = Math.round(FILM_SECONDS * fps);
  return (
    <AbsoluteFill id="remotion-measure-root" style={{ background: '#0B1120' }}>
      <Preload />
      {measure && <Measure />}
      {Object.entries(SHOTS).map(([k, s]) => {
        const from = Math.round(s.from * BEAT * fps);
        const dur = Math.round(s.to * BEAT * fps) - from;
        const Comp = s.C;
        return (
          <Sequence key={k} from={from} durationInFrames={dur} name={k}>
            <Comp />
          </Sequence>
        );
      })}
      {bgm && (
        <Audio src={staticFile('audio/music/bed.wav')} startFrom={Math.round(MUSIC_OFFSET * fps)}
          volume={(f) => MIX * 0.62 * interpolate(f, [total - fps * 0.6, total - 1], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })} />
      )}
      {SFX.map((c, i) => {
        const startS = c.t - (c.peak - (c.trim ?? 0));
        const neg = Math.max(0, -startS);
        return (
          <Sequence key={`sfx${i}`} from={Math.round(Math.max(0, startS) * fps)} durationInFrames={Math.round(3.5 * fps)} name={`sfx ${c.note}`}>
            <Audio src={staticFile(c.src)} volume={MIX * c.v} startFrom={Math.round(((c.trim ?? 0) + neg) * fps)} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
