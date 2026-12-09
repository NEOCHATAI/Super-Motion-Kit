// S7 the quality check. Two cards:
//  - scan-bracket-sweep: a sample post (SAMPLE CONTENT) pops to place (scale .86->1 snappy), four
//    L-brackets land with stagger + ~8% overshoot, a scan band (1.2px core, soft glow, speed-scaled
//    multiply tail that flips with direction, clipped to the post's radius) reads it; the post never moves.
//    Adapted: 6 passes, one per beat, so the scan breathes with the kick.
//  - row-embed: your three checks land into dashed slots on beats 2/4/6 (rotateX 16deg air,
//    translateY -120, bezier(.5,0,.8,.75) 12f, scale 1.06->.995 then press, 2px accent seam 5f + 8f fade).
import React from 'react';
import { Img } from 'remotion';
import { E, seg } from '../fx/Motion';
import { EASE, bezier, mix } from '../fx/Polish';
import { C, Headline, MONO, SANS, Stage, Tag, clamp01, img, useLocal } from '../kit';
import { BRAND } from '../brand';

const DX = 110, DY = 580, DW = 400, DH = 520;
const SCAN = '161,132,255';
const PASSES = 6, W0 = 15, W1 = 105; // scan window (f30): one pass per beat
const scanAt = (f: number) => {
  const sp = clamp01((f - W0) / (W1 - W0));
  const raw = sp * PASSES;
  const pi = Math.min(PASSES - 1, Math.floor(raw));
  const local = clamp01((raw - pi) / 0.88);
  const dir = pi % 2 === 0 ? 1 : -1;
  const prog = 0.5 - Math.cos(Math.PI * local) / 2;
  return { y: dir > 0 ? prog * DH : DH - prog * DH, dir };
};
const CS = 60;
const CORN = [
  { left: -14, top: -14, d: 'M2 58V2h56', dx: 1, dy: 1 },
  { left: DW + 14 - CS, top: -14, d: 'M2 2h56v56', dx: -1, dy: 1 },
  { left: DW + 14 - CS, top: DH + 14 - CS, d: 'M58 2v56H2', dx: -1, dy: -1 },
  { left: -14, top: DH + 14 - CS, d: 'M58 58H2V2', dx: 1, dy: -1 },
];
const CUE = [30, 60, 90];
const RX = 530, RW = 440, RH = 150, RY0 = 590, RGAP = 22;
const FLY = 12;
const flyE = bezier(0.5, 0, 0.8, 0.75);

const Row: React.FC<{ r: { l1: string; l2: string; cue: number }; i: number; f: number }> = ({ r, i, f }) => {
  const st = r.cue - FLY;
  const p = clamp01((f - st) / FLY);
  const air = 1 - flyE(p);
  const landed = f >= r.cue;
  const press = landed ? 1 - 0.012 * Math.sin(clamp01((f - r.cue) / 4) * Math.PI) : mix(1.06, 0.995, p);
  const seamGrow = E.outCubic(clamp01((f - r.cue) / 5));
  const seamOp = 1 - clamp01((f - r.cue - 5) / 8);
  const top = RY0 + i * (RH + RGAP);
  return (
    <div style={{ position: 'absolute', left: RX, top, width: RW, height: RH }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 20, border: '2px dashed rgba(120,150,210,0.22)', opacity: landed ? 0 : 1 }} />
      {p > 0 && (
        <div style={{ position: 'absolute', inset: 0, transform: `perspective(900px) translateY(${(-120 * air).toFixed(1)}px) rotateX(${(16 * air).toFixed(2)}deg) scale(${press.toFixed(4)})`, opacity: Math.min(1, p * 3), filter: !landed && p > 0.6 ? `blur(${((p - 0.6) * 4).toFixed(1)}px)` : undefined }}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: 20, background: 'linear-gradient(180deg,#17223a,#111a2d)', border: '1px solid rgba(165,140,255,0.2)', boxShadow: '0 16px 40px rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', gap: 16, padding: "0 20px", overflow: 'hidden' }}>
            <div style={{ width: 52, height: 52, borderRadius: 26, background: C.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', boxShadow: '0 0 24px rgba(123,77,255,0.6)' }}>
              <svg width={30} height={30} viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
            <div className="hl" id={`s7-row${i}`} style={{ width: 332 }}>
              <div className="hl-line" style={{ font: `600 34px ${SANS}`, letterSpacing: '-0.03em', color: C.ink, lineHeight: 1.05, whiteSpace: 'nowrap' }}>{r.l1}</div>
              <div className="hl-line" style={{ font: `600 34px ${SANS}`, letterSpacing: '-0.03em', color: C.accentHi, lineHeight: 1.05, whiteSpace: 'nowrap' }}>{r.l2}</div>
            </div>
            {landed && seamOp > 0 && (
              <div style={{ position: 'absolute', left: `${50 - 50 * seamGrow}%`, width: `${100 * seamGrow}%`, bottom: 0, height: 2, background: `linear-gradient(90deg, rgba(${SCAN},0), rgb(${SCAN}) 20%, rgb(${SCAN}) 80%, rgba(${SCAN},0))`, boxShadow: `0 0 7px rgb(${SCAN})`, opacity: seamOp }} />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const S7Check: React.FC = () => {
  const { f } = useLocal();
  const dp = EASE.snappy(clamp01(f / 13));
  const { y, dir } = scanAt(f);
  const speed = Math.abs(scanAt(f + 0.5).y - scanAt(f - 0.5).y);
  const PEAK = (DH * Math.PI) / 2 / (((W1 - W0) / PASSES) * 0.88);
  const tail = 140 * Math.pow(clamp01(speed / PEAK), 0.75);
  const clipOp = clamp01((f - 13) / 4) * (1 - clamp01((f - 108) / 8));
  const markIn = EASE.overshoot(clamp01((f - 4) / 12));
  return (
    <Stage glowX={0.3} glowY={0.55}>
      {/* lower frame: the demo picture, dim, under the scan */}
      <div style={{ position: 'absolute', left: 0, top: 1200, width: 1080, height: 720, backgroundImage: `url(${img('shots/dir-0.png')})`, backgroundSize: '5776px auto', backgroundPosition: '-298px -1050px', opacity: 0.32, filter: 'saturate(0.7) blur(2px)', WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,1) 35%)', maskImage: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,1) 35%)' }} />
      <Headline id="s7-h1" y={330} size={100} inAt={0} lines={[[BRAND.checkTitle[0], 'w'], [BRAND.checkTitle[1], 'b']]} />
      <Img maxRetries={6} src={img('art/role-5.png')} style={{ position: 'absolute', left: 800, top: 335, width: 160, height: 160, imageRendering: 'pixelated', transform: `scale(${markIn.toFixed(3)})`, filter: 'drop-shadow(0 0 20px rgba(161,132,255,0.5))' }} />
      {/* the post */}
      <div style={{ position: 'absolute', left: DX, top: DY, width: DW, height: DH }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 22, overflow: 'hidden', background: '#f7f8fb', transform: `scale(${mix(0.86, 1, dp).toFixed(4)})`, opacity: clamp01(dp * 3), boxShadow: '0 30px 80px rgba(0,0,0,0.55)' }}>
          <div style={{ height: 64, display: 'flex', alignItems: 'center', gap: 12, padding: '0 18px' }}>
            <div style={{ width: 36, height: 36, borderRadius: 18, background: 'linear-gradient(135deg,#7B4DFF,#a184ff)' }} />
            <div style={{ font: `500 20px ${MONO}`, color: '#2a3245' }}>{BRAND.handle}</div>
          </div>
          <div style={{ height: 300, backgroundImage: `url(${img('shots/dir-0.png')})`, backgroundSize: '1924px auto', backgroundPosition: '-99px -330px' }} />
          <div style={{ padding: '18px 18px 0' }}>
            {[0.92, 0.75, 0.5].map((w, i) => <div key={i} style={{ height: 14, width: `${w * 100}%`, borderRadius: 7, background: '#dfe3ec', marginBottom: 12 }} />)}
            <div style={{ display: 'inline-block', marginTop: 2, padding: '4px 10px', borderRadius: 6, background: '#efeaff', font: `500 17px ${MONO}`, color: C.accent }}>Made with AI</div>
          </div>
        </div>
        {/* scan band */}
        <div style={{ position: 'absolute', inset: 0, borderRadius: 22, overflow: 'hidden', opacity: clipOp }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 0, transform: `translateY(${y.toFixed(2)}px)` }}>
            <div style={{ position: 'absolute', left: 0, right: 0, height: tail, top: dir > 0 ? -tail : 0, mixBlendMode: 'multiply', background: dir > 0 ? `linear-gradient(180deg, rgba(${SCAN},0) 0%, rgba(${SCAN},0.08) 55%, rgba(${SCAN},0.28) 100%)` : `linear-gradient(0deg, rgba(${SCAN},0) 0%, rgba(${SCAN},0.08) 55%, rgba(${SCAN},0.28) 100%)` }} />
            <div style={{ position: 'absolute', left: 0, right: 0, top: -11, height: 22, background: `linear-gradient(180deg, rgba(${SCAN},0) 0%, rgba(${SCAN},0.3) 50%, rgba(${SCAN},0) 100%)` }} />
            <div style={{ position: 'absolute', left: 0, right: 0, top: -1.5, height: 3, background: `linear-gradient(90deg, rgba(${SCAN},0.55), rgb(${SCAN}) 18%, #e2d8ff 50%, rgb(${SCAN}) 82%, rgba(${SCAN},0.55))`, boxShadow: `0 0 8px rgba(${SCAN},0.9)` }} />
          </div>
        </div>
        {CORN.map((c, i) => {
          const t0 = 6 + i * 2.6;
          const a = clamp01((f - t0) / 3.6);
          const p = EASE.overshoot(clamp01((f - t0) / 6.6));
          const off = (1 - p) * 18;
          return (
            <svg key={i} width={CS} height={CS} viewBox={`0 0 ${CS} ${CS}`} style={{ position: 'absolute', left: c.left, top: c.top, overflow: 'visible', opacity: a, transform: `translate(${(-off * c.dx).toFixed(2)}px,${(-off * c.dy).toFixed(2)}px)` }}>
              <path d={c.d} fill="none" stroke={C.ink} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          );
        })}
      </div>
      <Tag text="Sample content" x={110} y={DY + DH + 26} opacity={dp} />
      {BRAND.checks.map(([l1, l2], i) => <Row key={i} r={{ l1, l2, cue: CUE[i] }} i={i} f={f} />)}
    </Stage>
  );
};
