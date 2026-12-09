// S2 DROP: slam-entrance-moves / A kanada-perspective-snap, adapted to 9:16.
// A real screenshot of your site's hero (public/shots/home-hero.png) flies in with
// fish-eye perspective; the snap (rotateY overshoot + 2f shake + focus lines) lands exactly on the drop.
// Sequence starts 18f before the drop so the card whips in over the hook. Params from the demo
// (T0 2->0, SNAP 20->18, 18f fly, persp 260->1800, rotate3d 62->0, scale 1.8->1, focus 48 lines 9f).
import React from 'react';
import { Img } from 'remotion';
import { EASE, SpeedBlur, bezier, mix, ramp } from '../fx/Polish';
import { springAt } from '../fx/spring';
import { C, MONO, Marquee, Stage, clamp01, img, useLocal } from '../kit';
import { BRAND } from '../brand';

const T0 = 0;
const SNAP = 18;
const CW = 960;
const CH = 680;
const CX = 60;
const CY = 500;
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const TWIST = bezier(0.62, 0, 0.3, 1);
const progAt = (f: number) => ramp(f, T0, SNAP - T0, EASE.snappy);
const twistAt = (f: number) => ramp(f, T0, SNAP - T0 - 2, TWIST);
const txAt = (f: number) => mix(-1350, 0, progAt(f));
const tyAt = (f: number) => 120 * Math.sin((1 - progAt(f)) * Math.PI * 0.5) * (1 - progAt(f));
const STREAKS = [-250, -170, -90, -20, 60, 140, 230].map((y, i) => ({ y, len: 0.7 + rnd(i + 3) * 0.6, w: 2 + rnd(i + 11) * 3 }));
const FOCUS = Array.from({ length: 48 }, (_, i) => ({ a: (i / 48) * Math.PI * 2 + (rnd(i * 3.3) - 0.5) * 0.09, w: 0.006 + rnd(i * 5.1) * 0.014, r0: 600 + rnd(i * 7.7) * 220 }));

export const S2_LEN = 108; // f30 (7.2 beats)

export const S2Hero: React.FC = () => {
  const { f } = useLocal();
  const p = progAt(f);
  const tw = twistAt(f);
  const persp = mix(260, 1800, tw);
  const angle3d = mix(62, 0, tw);
  const scale = mix(1.8, 1, mix(p, tw, 0.5));
  const tx = txAt(f);
  const ty = tyAt(f);
  const vx = f < SNAP + 2 ? txAt(f + 0.5) - txAt(f - 0.5) : 0;
  const rotY = f < SNAP ? 6 * ramp(f, SNAP - 5, 5, EASE.swift) : 6 * (1 - springAt(f, SNAP, { damping: 16, stiffness: 260 }));
  const shakeAmp = f >= SNAP && f < SNAP + 3 ? 8 * (1 - (f - SNAP) / 3) : 0;
  const fi = Math.floor(f);
  const shakeX = shakeAmp * (rnd(fi * 7 + 1) * 2 - 1);
  const shakeY = shakeAmp * (rnd(fi * 13 + 2) * 2 - 1);
  const air = 1 - ramp(f, T0, SNAP - T0 + 4, EASE.out);
  const cardShadow = `0 ${(2 + air * 8).toFixed(1)}px ${(6 + air * 14).toFixed(1)}px rgba(2,4,10,${(0.5 - air * 0.2).toFixed(2)}), ${(air * 90).toFixed(1)}px ${(40 + air * 50).toFixed(1)}px ${(90 + air * 40).toFixed(1)}px -20px rgba(2,4,10,0.75), 0 0 0 1px rgba(165,140,255,0.18), 0 0 90px rgba(123,77,255,0.25)`;
  const streakA = ramp(Math.abs(vx), 5, 40, EASE.linear);
  const fT = (f - SNAP) / 9;
  const focusOn = fT >= 0 && fT < 1;
  const push = 1 + 0.03 * ramp(f, SNAP, 90, EASE.swift);
  const bgOn = clamp01((f - (SNAP - 5)) / 5);
  // exit: whip left in the last 8f (into the next shot)
  const ex = ramp(f, S2_LEN - 8, 8, EASE.exit);
  const follow = ramp(f, SNAP + 3, 13, EASE.snappy);
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, opacity: bgOn }}>
        <Stage glowY={0.45}>
          <div style={{ opacity: follow }}>
            <Marquee y={1310} size={118} speed={140} opacity={0.92} />
          </div>
        </Stage>
      </div>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${(shakeX - ex * 1400).toFixed(2)}px, ${shakeY.toFixed(2)}px) scale(${push.toFixed(5)})` }}>
        {focusOn && (
          <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, opacity: (1 - fT) * 0.9 }}>
            {FOCUS.map((l, i) => {
              const r0 = l.r0 + EASE.out(fT) * 420, r1 = 1700, cx = 540, cy = CY + CH / 2;
              const pts = [[cx + Math.cos(l.a - l.w) * r1, cy + Math.sin(l.a - l.w) * r1], [cx + Math.cos(l.a) * r0, cy + Math.sin(l.a) * r0], [cx + Math.cos(l.a + l.w) * r1, cy + Math.sin(l.a + l.w) * r1]];
              return <polygon key={i} points={pts.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ')} fill={i % 4 === 0 ? C.accentHi : '#eef3ff'} opacity={i % 4 === 0 ? 0.75 : 0.45} />;
            })}
          </svg>
        )}
        {streakA > 0.001 && STREAKS.map((s, i) => {
          const len = Math.min(1400, Math.abs(vx) * 9 * s.len);
          const x1 = CX + tx + 120;
          const col = i % 3 === 0 ? '161,132,255' : '238,243,255';
          return <div key={i} style={{ position: 'absolute', left: x1 - len, top: CY + CH / 2 + ty + s.y * mix(1.5, 1, p) - s.w / 2, width: len, height: s.w, borderRadius: s.w, background: `linear-gradient(90deg, rgba(${col},0) 0%, rgba(${col},0.7) 100%)`, opacity: streakA }} />;
        })}
        <SpeedBlur vx={vx + (ex > 0 ? -60 * ex : 0)} amount={0.2} max={26}>
          <div style={{ position: 'absolute', left: CX, top: CY, width: CW, height: CH, perspective: `${persp.toFixed(1)}px`, perspectiveOrigin: '30% 50%' }}>
            <div style={{ position: 'absolute', inset: 0, transform: `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${scale.toFixed(4)}) rotate3d(0.5, 1, 0.1, ${angle3d.toFixed(3)}deg) rotateY(${rotY.toFixed(3)}deg)`, transformOrigin: '20% 50%' }}>
              <div style={{ position: 'absolute', inset: 0, borderRadius: 26, overflow: 'hidden', background: C.bg, boxShadow: cardShadow }}>
                <Img maxRetries={6} src={img("shots/home-hero.png")} style={{ position: "absolute", left: -37, top: -196, width: 1411, height: 882 }} />
                <div style={{ position: 'absolute', inset: 0, borderRadius: 26, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.14)' }} />
              </div>
            </div>
          </div>
        </SpeedBlur>
        <div className="tag" style={{ position: 'absolute', left: 110, top: CY - 70, font: `500 24px ${MONO}`, letterSpacing: '0.14em', color: C.accentHi, opacity: follow }}>{BRAND.name} · {BRAND.url.toUpperCase()}</div>
      </div>
    </div>
  );
};
