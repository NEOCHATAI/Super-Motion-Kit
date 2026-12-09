// S6 avatar-bracket-carousel: "YOUR [ ]" with the four-corner focus bracket locked in place and the
// team (your avatars, public/art/role-1..7.png) springing through it, one switch every 2 beats.
// Card law kept: pos = sum of springs E.spring(k,0.25) over 0.14-long windows; scale max(0.5,1-d*.38),
// opacity max(0,1-d*.62), blur min(3,d*2.4)*k, label opacity 1-d*2.2, bracket breath sin*0.07,
// accent only on the bracket. Adapted: 5 avatars / 4 switches on the beat grid, scaled for 9:16.
import React from 'react';
import { Img } from 'remotion';
import { E, seg } from '../fx/Motion';
import { EASE } from '../fx/Polish';
import { C, Headline, MONO, SANS, Stage, clamp01, img, useLocal } from '../kit';
import { BRAND } from '../brand';

const LEN = 150;
const TEAM = [1, 2, 4, 5, 6].map((n, i) => ({ src: `art/role-${n}.png`, name: '', role: BRAND.roles[i] }));
const BENCH = [1, 2, 3, 4, 5, 6, 7].map((n) => `role-${n}`);
const BENCH_OF = [0, 1, 3, 4, 5]; // TEAM index -> bench index
const SW = [30, 60, 90, 120].map((f) => f / LEN); // switches on beats 2,4,6,8
const BOX = 340;
const STEP = 260;
const AV = 250;
const BX = 650; // bracket centre
const BY = 830;
const CORNERS = ['M4,26 L4,4 L26,4', 'M66,4 L88,4 L88,26', 'M88,66 L88,88 L66,88', 'M26,88 L4,88 L4,66'];
const DIR = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

export const S6Team: React.FC = () => {
  const { f } = useLocal();
  const t = clamp01(f / LEN);
  const posAt = (tt: number) => SW.reduce((p, s0) => p + seg(tt, s0, s0 + 0.14, (k) => E.spring(k, 0.25)), 0);
  const pos = posAt(t);
  const vel = posAt(t + 0.5 / LEN) - posAt(t - 0.5 / LEN);
  const breath = Math.min(1, SW.reduce((a, s0) => a + Math.sin(seg(t, s0, s0 + 0.1) * Math.PI), 0));
  const lock = seg(t, 0.03, 0.17, EASE.snappy);
  const lockOp = seg(t, 0.03, 0.09, EASE.out);
  const wl = seg(t, 0, 0.13, EASE.snappy);
  const cur = Math.round(pos);
  return (
    <Stage glowX={0.6} glowY={0.43} glow={1.1}>
      <Headline id="s6-h1" y={316} size={92} inAt={0} lines={[[BRAND.team[0], 'w'], [BRAND.team[1], 'd']]} />
      <div id="s6-your" className="hl" style={{ position: 'absolute', left: 110, top: BY - 55, width: 330 }}>
        <div className="hl-line" style={{ font: `600 110px ${SANS}`, letterSpacing: '-0.045em', color: C.ink, lineHeight: 1, opacity: wl, transform: `translateY(${((1 - wl) * 22).toFixed(1)}px)`, filter: `blur(${((1 - wl) * 4).toFixed(1)}px)` }}>YOUR</div>
      </div>
      {/* bracket + queue */}
      <div style={{ position: 'absolute', left: BX - BOX / 2, top: BY - BOX / 2, width: BOX, height: BOX }}>
        <div style={{ position: 'absolute', inset: -70, borderRadius: '50%', background: 'radial-gradient(circle, rgba(123,77,255,0.28) 0%, rgba(123,77,255,0) 62%)', opacity: lockOp }} />
        <div style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 }}>
          {TEAM.map((a, k) => {
            const d = Math.abs(k - pos);
            const sc = Math.max(0.5, 1 - d * 0.38);
            const op = Math.max(0, 1 - d * 0.62);
            const enter = seg(t, 0.02 + k * 0.03, 0.12 + k * 0.03, EASE.out);
            const smear = Math.min(0.08, Math.abs(vel) * 0.24);
            return (
              <Img maxRetries={6} key={k} src={img(a.src)} style={{
                position: 'absolute', left: -AV / 2, top: -AV / 2, width: AV, height: AV, imageRendering: 'pixelated',
                transform: `translateY(${((k - pos) * STEP + (1 - enter) * 40).toFixed(1)}px) scale(${(sc * (1 - smear * 0.5)).toFixed(4)}, ${(sc * (1 + smear)).toFixed(4)})`,
                opacity: op * enter, filter: `blur(${Math.min(3, d * 2.4) * 2.2}px) drop-shadow(0 18px 30px rgba(0,0,0,0.5))`,
              }} />
            );
          })}
        </div>
        <div style={{ position: 'absolute', inset: 0, zIndex: 3, opacity: lockOp, transform: `scale(${(1 + breath * 0.07).toFixed(4)})` }}>
          <svg width={BOX} height={BOX} viewBox="0 0 92 92" style={{ overflow: 'visible' }}>
            {CORNERS.map((d, i) => (
              <path key={i} d={d} fill="none" stroke={C.accentHi} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"
                transform={`translate(${DIR[i][0] * (1 - lock) * 14} ${DIR[i][1] * (1 - lock) * 14})`} style={{ filter: 'drop-shadow(0 0 3px rgba(161,132,255,0.6))' }} />
            ))}
          </svg>
        </div>
        {/* role chip (sits over the next avatar, text rolls with pos) */}
        <div style={{ position: 'absolute', left: '50%', top: BOX + 28, zIndex: 4, width: 420, height: 112, transform: `translateX(-50%) translateY(${((1 - lockOp) * 12).toFixed(1)}px)`, opacity: lockOp, borderRadius: 26, background: 'linear-gradient(180deg, rgba(22,30,50,0.97), rgba(13,19,34,0.97))', border: '1px solid rgba(255,255,255,0.10)', boxShadow: '0 14px 40px rgba(0,0,0,0.6)', overflow: 'hidden' }}>
          {TEAM.map((a, k) => (
            <div key={k} className="role" style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `translateY(${((k - pos) * 60).toFixed(1)}px)`, opacity: Math.max(0, 1 - Math.abs(k - pos) * 2.2) }}>
              <div style={{ font: `600 54px ${SANS}`, letterSpacing: '-0.03em', color: C.ink, lineHeight: 1, display: 'flex', alignItems: 'center', gap: 14 }}>
                <span style={{ width: 12, height: 12, borderRadius: 6, background: C.accentHi }} />{a.role}
              </div>
              <div style={{ marginTop: 8, font: `500 22px ${MONO}`, letterSpacing: '0.16em', color: 'rgba(245,247,250,0.55)' }}>{a.name}</div>
            </div>
          ))}
        </div>
      </div>
      {/* the bench: all seven avatars, current one lit */}
      <div style={{ position: 'absolute', left: 70, top: 1420, width: 940, display: 'flex', justifyContent: 'space-between', opacity: lockOp }}>
        {BENCH.map((b, i) => {
          const on = BENCH_OF[cur] === i;
          return <Img maxRetries={6} key={b} src={img(`art/${b}.png`)} style={{ width: 120, height: 120, imageRendering: 'pixelated', opacity: on ? 1 : 0.28, transform: `translateY(${on ? -14 : 0}px) scale(${on ? 1.12 : 1})`, filter: on ? 'drop-shadow(0 0 18px rgba(161,132,255,0.7))' : 'saturate(0.6)' }} />;
        })}
      </div>
    </Stage>
  );
};
