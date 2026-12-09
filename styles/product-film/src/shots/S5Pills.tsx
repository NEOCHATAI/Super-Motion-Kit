// S5 pill-slot-cycle: "EVERY WEEK," + slot. Words are your five services; then the finale line. Card law kept: stem never moves,
// hidden placeholder sizes the slot, in = +120 / blur<=14 / rotateX -38->0 (snappy 8f), out = -130 /
// rotateX 0->34 (exit), finale is the only overshoot (back 1.4, 14f) and holds >=45f.
// Adapted for 9:16 + 120 BPM: two-line layout (stem above slot), one word per 2 beats (30f) on the grid.
// The art for each word swaps underneath on the same beat.
import React from 'react';
import { Easing, interpolate } from 'remotion';
import { EASE, mix, ramp, softShadow, innerHighlight } from '../fx/Polish';
import { C, MONO, SANS, Stage, clamp01, img, useLocal } from '../kit';
import { BRAND } from '../brand';

type IconKey = 'reel' | 'stack' | 'text' | 'send' | 'bars';
const PILLS: { label: string; icon: IconKey; art: string; zoom: number; px: number; py: number }[] = [
  { label: BRAND.services[0], icon: 'reel', art: 'art/spread-1.png', zoom: 1.7, px: 45, py: 48 },
  { label: BRAND.services[1], icon: 'stack', art: 'art/spread-1.png', zoom: 1.6, px: 80, py: 50 },
  { label: BRAND.services[2], icon: 'text', art: 'art/spread-1.png', zoom: 1.15, px: 50, py: 50 },
  { label: BRAND.services[3], icon: 'send', art: 'art/spread-2.png', zoom: 1.2, px: 50, py: 50 },
  { label: BRAND.services[4], icon: 'bars', art: 'art/spread-3.png', zoom: 1.2, px: 50, py: 45 },
];
const BEAT = 30, INTRO = 15, SWAP = 8, FIN = 14;
const N = PILLS.length;
const CYCLE_END = INTRO + N * BEAT; // 165
const STEM_SIZE = 104;

const Icon: React.FC<{ k: IconKey }> = ({ k }) => {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg width={44} height={44} viewBox="0 0 24 24">
      {k === 'reel' && (<><rect x="4" y="3" width="16" height="18" rx="3" {...p} /><path d="M10 9v6l5-3z" {...p} /></>)}
      {k === 'stack' && (<><rect x="3" y="7" width="13" height="13" rx="2.5" {...p} /><path d="M7 4h11.5A2.5 2.5 0 0 1 21 6.5V17" {...p} /></>)}
      {k === 'text' && <path d="M4 6h16M4 10.5h16M4 15h11M4 19.5h7" {...p} />}
      {k === 'send' && <path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" {...p} />}
      {k === 'bars' && <path d="M5 20v-6M10 20V9M15 20v-4M20 20V5" {...p} />}
    </svg>
  );
};

const Pill: React.FC<{ i: number; lift?: number; style?: React.CSSProperties }> = ({ i, lift = 0, style }) => (
  <div style={{
    display: 'inline-flex', alignItems: 'center', gap: 22, padding: '16px 44px 16px 18px', borderRadius: 999,
    background: 'linear-gradient(180deg,#ffffff,#f3f6fc)', border: '1px solid rgba(20,30,60,0.1)',
    boxShadow: `${innerHighlight(0.95)}, ${softShadow(6 + lift * 30, { color: '#02040a', strength: 2 })}`,
    font: `600 84px ${SANS}`, letterSpacing: '-0.04em', color: C.bg, whiteSpace: 'nowrap', lineHeight: 1, ...style,
  }}>
    <span style={{ width: 84, height: 84, borderRadius: 24, background: 'rgba(123,77,255,0.12)', boxShadow: 'inset 0 0 0 1px rgba(123,77,255,0.2)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: C.accent }}>
      <Icon k={PILLS[i].icon} />
    </span>
    {PILLS[i].label}
  </div>
);

const VBlur: React.FC<{ id: string; std: number }> = ({ id, std }) => (
  <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden>
    <filter id={id} x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation={`0 ${std.toFixed(2)}`} /></filter>
  </svg>
);
const inYAt = (bf: number) => mix(120, 0, ramp(bf, 0, SWAP, EASE.snappy));
const outYAt = (bf: number) => mix(0, -130, ramp(bf, 0, SWAP - 1, EASE.exit));

export const S5Pills: React.FC = () => {
  const { f } = useLocal();
  const stemT = ramp(f, 0, 12, EASE.out);
  const rel = f - INTRO;
  const idx = Math.max(0, Math.min(Math.floor(rel / BEAT), N - 1));
  const bf = rel - idx * BEAT;
  const isFin = f >= CYCLE_END;
  const finEase = Easing.out(Easing.back(1.4));
  const finAt = (x: number) => interpolate(x, [CYCLE_END, CYCLE_END + FIN], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: finEase });
  const finT = finAt(f);

  let slot: React.ReactNode = null;
  if (!isFin && rel >= 0) {
    const inT = ramp(bf, 0, SWAP, EASE.snappy);
    const inBlur = Math.min(14, Math.abs(inYAt(bf + 0.5) - inYAt(bf - 0.5)) * 0.55);
    const outT = ramp(bf, 0, SWAP - 1, EASE.exit);
    const outBlur = Math.min(12, Math.abs(outYAt(bf + 0.5) - outYAt(bf - 0.5)) * 0.45);
    slot = (
      <div style={{ position: 'relative', display: 'inline-block', perspective: 1400 }}>
        <VBlur id="s5-in" std={inBlur} />
        <VBlur id="s5-out" std={outBlur} />
        <Pill i={idx} style={{ visibility: 'hidden' }} />
        {idx > 0 && outT < 1 && (
          <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '50% 100%', transform: `translateY(${outYAt(bf).toFixed(2)}px) rotateX(${(34 * outT).toFixed(2)}deg) scale(${mix(1, 0.94, outT).toFixed(4)})`, opacity: 1 - outT, filter: outBlur > 0.3 ? 'url(#s5-out)' : undefined }}>
            <Pill i={idx - 1} lift={outT} />
          </div>
        )}
        <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '50% 0%', transform: `translateY(${inYAt(bf).toFixed(2)}px) rotateX(${(-38 * (1 - inT)).toFixed(2)}deg) scale(${mix(0.94, 1, inT).toFixed(4)})`, opacity: idx === 0 ? inT : Math.min(1, inT * 1.6), filter: inBlur > 0.3 ? 'url(#s5-in)' : undefined }}>
          <Pill i={idx} lift={1 - inT} />
        </div>
      </div>
    );
  } else if (isFin) {
    const lastOut = ramp(f, CYCLE_END, 7, EASE.exit);
    const fv = Math.abs(finAt(f + 0.5) - finAt(f - 0.5)) * 90;
    slot = (
      <div style={{ position: 'relative', display: 'inline-block', perspective: 1400 }}>
        <VBlur id="s5-fin" std={Math.min(10, fv * 0.5)} />
        <span className="hl-line" style={{ display: 'inline-block', font: `600 ${STEM_SIZE}px ${SANS}`, letterSpacing: '-0.045em', color: C.accentHi, lineHeight: 1, whiteSpace: 'nowrap', opacity: Math.min(1, finT * 1.4), transform: `translateY(${((1 - finT) * 90).toFixed(2)}px)`, filter: fv * 0.5 > 0.3 ? 'url(#s5-fin)' : undefined }}>{BRAND.weeklyDone}</span>
        {lastOut < 1 && (
          <div style={{ position: 'absolute', left: 0, top: -8, transformOrigin: '50% 100%', transform: `translateY(${(-130 * lastOut).toFixed(2)}px) rotateX(${(34 * lastOut).toFixed(2)}deg)`, opacity: 1 - lastOut }}>
            <Pill i={N - 1} lift={lastOut} />
          </div>
        )}
      </div>
    );
  }

  // art under the sentence: swaps on the same beat as the pill (fast 4f dissolve + slow push)
  const artIdx = isFin ? N - 1 : idx;
  const artIn = isFin ? 1 : clamp01(bf / 4);
  const artPush = (k: number) => 1 + 0.04 * clamp01((rel - k * BEAT) / 60);
  const pillLayer = (k: number, op: number) => {
    const a = PILLS[k];
    const z = a.zoom * artPush(k) * (isFin && k === N - 1 ? mix(1, 1 / a.zoom, ramp(f, CYCLE_END, 30, EASE.smooth)) : 1);
    return <div key={k} style={{ position: 'absolute', inset: 0, opacity: op, backgroundImage: `url(${img(a.art)})`, backgroundSize: `${(100 * z).toFixed(2)}% auto`, backgroundPosition: `${a.px}% ${a.py}%`, backgroundRepeat: 'no-repeat', backgroundColor: C.bg }} />;
  };
  const artOn = ramp(f, 4, 14, EASE.out);

  return (
    <Stage glowY={0.55}>
      <div style={{ position: 'absolute', left: 0, top: 690, width: 1080, height: 648, opacity: artOn, transform: `translateY(${((1 - artOn) * 60).toFixed(1)}px)` }}>
        {artIdx > 0 && artIn < 1 && pillLayer(artIdx - 1, 1)}
        {pillLayer(artIdx, artIn)}
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${C.bg} 0%, rgba(11,17,32,0) 16%, rgba(11,17,32,0) 80%, ${C.bg} 100%)` }} />
      </div>
      <div id="s5-auto" className="tag" style={{ position: 'absolute', left: 110, top: 1360, width: 860, font: `500 24px ${MONO}`, letterSpacing: '0.14em', color: 'rgba(245,247,250,0.6)', opacity: artOn }}>
        {BRAND.weeklyNote}
      </div>
      <div id="s5-h1" className="hl" style={{ position: 'absolute', left: 110, top: 330, width: 860, opacity: stemT, transform: `translateY(${((1 - stemT) * 50).toFixed(1)}px)`, filter: stemT < 0.98 ? `blur(${((1 - stemT) * 6).toFixed(1)}px)` : undefined }}>
        <div className="hl-line" style={{ font: `600 ${STEM_SIZE}px ${SANS}`, letterSpacing: '-0.045em', color: C.ink, lineHeight: 1, whiteSpace: 'nowrap' }}>{BRAND.weekly}</div>
      </div>
      <div id="s5-slot" style={{ position: 'absolute', left: 110, top: 470, width: 860 }}>{slot}</div>
    </Stage>
  );
};
