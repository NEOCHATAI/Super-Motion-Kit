// Shared kit: colours, type and a timing grid locked to a 120 BPM music bed.
// MUSIC_OFFSET is the music time at film frame 0: pick it with the beat-map skill so your drop lands at 2.0 s.
import React from 'react';
import { AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont as loadSans } from '@remotion/google-fonts/InstrumentSans';
import { loadFont as loadMono } from '@remotion/google-fonts/DMMono';
import { Grain } from './fx/Polish';
import { BRAND } from './brand';

export const SANS = loadSans('normal', { weights: ['500', '600', '700'], subsets: ['latin'] }).fontFamily;
export const MONO = loadMono('normal', { weights: ['400', '500'], subsets: ['latin'] }).fontFamily;

export const C = {
  bg: '#0B1120',
  bg2: '#0E1628',
  ink: '#F5F7FA',
  dim: '#7D879B',
  accent: BRAND.accent,
  accentHi: BRAND.accentHi,
  line: 'rgba(120,150,210,0.18)',
};

export const FPS = 60;
export const BEAT = 0.5; // s
export const MUSIC_OFFSET = 0; // music time at film frame 0 (set from the beat map)
export const TOTAL_BEATS = 64;
export const b2f = (beats: number) => Math.round(beats * BEAT * FPS);

// local time inside a Sequence, in seconds / beats / 30fps-frames (demo params are tuned @30fps)
export const useLocal = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  return { s, b: s / BEAT, f: s * 30 };
};

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

// Dark navy stage with an accent glow, grain and vignette
export const Stage: React.FC<{ glowX?: number; glowY?: number; glow?: number; children?: React.ReactNode }> = ({ glowX = 0.5, glowY = 0.35, glow = 1, children }) => (
  <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.bg2} 0%, ${C.bg} 55%, #070B16 100%)`, overflow: 'hidden' }}>
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 45% at ${glowX * 100}% ${glowY * 100}%, rgba(123,77,255,${(0.22 * glow).toFixed(3)}) 0%, rgba(123,77,255,0) 70%)` }} />
    {children}
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 95% 80% at 50% 45%, rgba(0,0,0,0) 55%, rgba(2,4,10,0.55) 100%)', pointerEvents: 'none' }} />
    <Grain opacity={0.07} blend="soft-light" />
  </AbsoluteFill>
);

// Small mono tag, e.g. "SAMPLE CONTENT"
export const Tag: React.FC<{ text: string; x?: number; y: number; opacity?: number; align?: 'left' | 'right' }> = ({ text, x = 110, y, opacity = 1, align = 'left' }) => (
  <div
    className="tag"
    style={{
      position: 'absolute', top: y, ...(align === 'left' ? { left: x } : { right: 1080 - x }),
      font: `500 22px ${MONO}`, letterSpacing: '0.12em', color: 'rgba(245,247,250,0.78)', textTransform: 'uppercase',
      padding: '7px 12px', borderRadius: 8, background: 'rgba(11,17,32,0.72)', border: '1px solid rgba(245,247,250,0.16)', opacity, whiteSpace: 'nowrap',
    }}
  >
    {text}
  </div>
);

// The service names as a moving band (decorative ticker)
export const Marquee: React.FC<{ y: number; speed?: number; size?: number; opacity?: number }> = ({ y, speed = 90, size = 120, opacity = 0.9 }) => {
  const { s } = useLocal();
  const words = BRAND.services;
  const row = [...words, ...words, ...words];
  return (
    <div style={{ position: 'absolute', left: 0, top: y, whiteSpace: 'nowrap', transform: `translateX(${(-s * speed - 200).toFixed(1)}px)`, opacity }}>
      {row.map((w, i) => (
        <span key={i} style={{ font: `600 ${size}px ${SANS}`, letterSpacing: '-0.04em', color: C.ink, marginRight: size * 0.35 }}>
          {w}
          <span style={{ color: C.accent, marginLeft: size * 0.35, fontSize: size * 0.4, verticalAlign: 'middle' }}>●</span>
        </span>
      ))}
    </div>
  );
};

export const img = (p: string) => staticFile(p);

// Headline: heavy caps (Instrument Sans 600, tight tracking), per-line blur-slide entrance.
// Each line is [text, tone]; tone 'w' white, 'd' grey, 'b' accent.
// The container has an explicit width so qa/measure-text can check ink vs container.
export type Line = [string, 'w' | 'd' | 'b'];
export const Headline: React.FC<{
  id: string; lines: Line[]; x?: number; y: number; w?: number; size: number; inAt?: number; outAt?: number; align?: 'left' | 'center';
}> = ({ id, lines, x = 110, y, w = 850, size, inAt = -99, outAt = 999, align = 'left' }) => {
  const { f } = useLocal();
  const tone = { w: C.ink, d: C.dim, b: C.accentHi };
  const outT = clamp01((f - outAt) / 6);
  return (
    <div id={id} className="hl" style={{ position: 'absolute', left: x, top: y, width: w, textAlign: align, opacity: 1 - outT, transform: `translateY(${(-outT * 30).toFixed(1)}px)` }}>
      {lines.map(([t, k], i) => {
        const p = clamp01((f - inAt - i * 2) / 9);
        const e = 1 - Math.pow(1 - p, 3);
        return (
          <div key={i} className="hl-line" style={{
            font: `600 ${size}px ${SANS}`, letterSpacing: '-0.045em', lineHeight: 0.95, color: tone[k], whiteSpace: 'nowrap',
            opacity: e, transform: `translateY(${((1 - e) * 0.38 * size).toFixed(1)}px)`, filter: e < 0.99 ? `blur(${((1 - e) * 14).toFixed(1)}px)` : undefined,
          }}>{t}</div>
        );
      })}
    </div>
  );
};

// Image gate. Remotion does not wait for plain <img> or CSS url() backgrounds, and its static server can
// reset connections under load (our first 60 fps master silently lost three pictures that way).
// Every film image is loaded + decoded (with retries) before the first frame of each render tab; decoded
// images are kept referenced so they stay in memory. A file that never loads fails the render loudly.
export const ALL_IMAGES = [
  'shots/home-hero.png', 'shots/home-upload.png',
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `shots/dir-${i}.png`),
  'brand/logo.png', 'brand/founder.png',
  'art/spread-1.png', 'art/spread-2.png', 'art/spread-3.png',
  ...[1, 2, 3, 4, 5, 6, 7].map((i) => `art/role-${i}.png`),
];
const kept: HTMLImageElement[] = [];
let allReady: Promise<void> | null = null;
const loadOne = (src: string) => new Promise<void>((resolve, reject) => {
  const attempt = (left: number) => {
    const im = new Image();
    im.onload = () => { im.decode().catch(() => undefined).then(() => { kept.push(im); resolve(); }); };
    im.onerror = () => (left > 0 ? setTimeout(() => attempt(left - 1), 300 * (8 - left)) : reject(new Error(`image failed to load: ${src}`)));
    im.src = src;
  };
  attempt(7);
});
export const Preload: React.FC = () => {
  const [handle] = React.useState(() => delayRender('preload film images', { timeoutInMilliseconds: 90000 }));
  React.useEffect(() => {
    if (!allReady) allReady = Promise.all(ALL_IMAGES.map((p) => loadOne(staticFile(p)))).then(() => undefined);
    allReady.then(() => continueRender(handle)).catch((e) => cancelRender(e));
  }, [handle]);
  return null;
};
