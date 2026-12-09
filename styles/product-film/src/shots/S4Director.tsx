// S4 the demo: your real product demo captured at 2x in
// 8 of its states and stepped one state per beat (hard cuts only on beats, 3f dissolve + micro bump).
// The card floats in a lit stage with a floor reflection; continuous slow push so the camera never stops.
import React from 'react';
import { Img } from 'remotion';
import { C, Headline, MONO, Stage, Tag, clamp01, img, useLocal } from '../kit';
import { BRAND } from '../brand';

const CW = 1000;
const CH = Math.round((CW * 1395) / 2480); // 562
const CX = 40;
const CY = 600;
const STATES = 8;

const Card: React.FC<{ b: number }> = ({ b }) => {
  const k = Math.min(STATES - 1, Math.floor(b));
  const into = b - Math.floor(b); // 0..1 within the beat
  const xf = clamp01(into / 0.2); // 3f dissolve at 30fps (0.1 s of 0.5 s)
  return (
    <div style={{ position: 'absolute', inset: 0, borderRadius: 22, overflow: 'hidden', background: '#0b0f1a' }}>
      {k > 0 && <Img maxRetries={6} src={img(`shots/dir-${k - 1}.png`)} style={{ position: 'absolute', width: CW, height: CH }} />}
      <Img maxRetries={6} src={img(`shots/dir-${k}.png`)} style={{ position: 'absolute', width: CW, height: CH, opacity: k === 0 ? 1 : xf }} />
    </div>
  );
};

export const S4Director: React.FC = () => {
  const { f, b } = useLocal();
  const enter = clamp01(f / 10);
  const e = 1 - Math.pow(1 - enter, 3);
  const into = b - Math.floor(b);
  const bump = b < STATES ? 1 + 0.012 * Math.exp(-into * 9) * (b >= 1 ? 1 : 0) : 1;
  const push = 1 + 0.05 * clamp01(f / 120);
  const tilt = (1 - e) * 14;
  const lit = clamp01((f - 4) / 30);
  return (
    <Stage glowY={0.5} glow={1.2}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${push.toFixed(4)})`, transformOrigin: '50% 45%' }}>
        <div style={{ position: 'absolute', left: CX, top: CY + 330, width: CW, height: CH, transform: 'scale(1.35, 1.7)', filter: 'blur(70px) saturate(1.6)', opacity: 0.5 * e }}>
          <Card b={b} />
        </div>
        <div style={{ position: 'absolute', left: CX, top: CY, width: CW, height: CH, perspective: 1600 }}>
          <div style={{ position: 'absolute', inset: 0, transform: `translateY(${((1 - e) * 120).toFixed(1)}px) rotateX(${tilt.toFixed(2)}deg) scale(${(bump * (0.94 + 0.06 * e)).toFixed(4)})`, opacity: e, boxShadow: `0 30px 90px rgba(0,0,0,0.65), 0 0 0 1px rgba(165,140,255,0.22), 0 0 ${(60 + 60 * lit).toFixed(0)}px rgba(123,77,255,${(0.18 + 0.2 * lit).toFixed(2)})`, borderRadius: 22 }}>
            <Card b={b} />
          </div>
        </div>
        {/* floor reflection: fills the lower frame with the same picture, fading out */}
        <div style={{ position: 'absolute', left: CX, top: CY + CH + 14, width: CW, height: CH, transform: 'scaleY(-1)', opacity: 0.42 * e, WebkitMaskImage: 'linear-gradient(0deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 40%, rgba(0,0,0,0) 92%)', maskImage: 'linear-gradient(0deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 40%, rgba(0,0,0,0) 92%)', filter: 'blur(2px)' }}>
          <Card b={b} />
        </div>
      </div>
      <Headline id="s4-h1" y={330} size={104} inAt={0} lines={[[BRAND.demo[0], 'w'], [BRAND.demo[1], 'b']]} />
      <Tag text="Sample content" x={110} y={CY - 58} opacity={e} />
      <div id="s4-steps" style={{ position: 'absolute', left: 110, top: 1215, width: 860, display: 'flex', flexWrap: 'wrap', gap: '10px 26px', font: `500 22px ${MONO}`, letterSpacing: '0.1em', textShadow: '0 2px 12px rgba(5,8,16,0.95), 0 0 2px rgba(5,8,16,0.9)' }}>
        {BRAND.demoSteps.map((s, i) => {
          const on = clamp01((f - 6 - i * 4) / 8);
          return <span key={s} className="tag" style={{ color: i === 0 ? C.accentHi : 'rgba(245,247,250,0.66)', opacity: on }}>{s}</span>;
        })}
      </div>
    </Stage>
  );
};
