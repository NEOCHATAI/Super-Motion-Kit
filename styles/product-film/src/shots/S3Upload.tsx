// S3 steep-tilt-glide: a real long screenshot of your product page (2x capture,
// public/shots/home-upload.png) stands as a 60deg wall; the camera is locked, only the page slides along its own X axis.
// Card law kept: rotateY -60 constant, perspective constant, glide bezier(0.3,0.12,0.72,0.9) whose tail
// never stops, 3 ghost layers f-1.6/-3.2/-4.8 with opacity ~ speed, dark-to-lit reveal in ~1.4 s.
// Adapted: wall is the real long screenshot (card allows), placed for 9:16; float-drop layer skipped.
import React from 'react';
import { Img } from 'remotion';
import { AbsoluteFill, Easing, interpolate } from 'remotion';
import { Grain } from '../fx/Polish';
import { C, Headline, Tag, img, useLocal } from '../kit';
import { BRAND } from '../brand';

const PW = 2640;
const PH = 1135;
const CAM = { persp: 1100, origin: '30% 62%', rotY: -60, rotZ: -2, left: 300, top: 800, scale: 0.95 };

const Panel: React.FC<{ shade: number }> = ({ shade }) => (
  <div style={{ width: PW, height: PH, borderRadius: 40, position: 'relative', overflow: 'hidden', background: C.bg, boxShadow: '0 0 220px rgba(123,77,255,0.35)' }}>
    <Img maxRetries={6} src={img('shots/home-upload.png')} style={{ position: 'absolute', top: -200, left: 0, width: PW, height: 1335 }} />
    <div style={{ position: 'absolute', inset: 0, background: '#03050b', opacity: shade }} />
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(3,5,11,0.9), rgba(3,5,11,0) 42%)', opacity: Math.min(1, shade * 1.6) }} />
  </div>
);

const PanelLayer: React.FC<{ lx: number; shade: number; opacity: number }> = ({ lx, shade, opacity }) => (
  <AbsoluteFill style={{ opacity }}>
    <AbsoluteFill style={{ perspective: CAM.persp, perspectiveOrigin: CAM.origin }}>
      <div style={{ position: 'absolute', left: CAM.left, top: CAM.top, transform: `rotateY(${CAM.rotY}deg) rotateZ(${CAM.rotZ}deg)`, transformOrigin: 'left top' }}>
        <div style={{ transform: `scale(${CAM.scale}) translateX(${lx}px)`, transformOrigin: 'left top' }}>
          <Panel shade={shade} />
        </div>
      </div>
    </AbsoluteFill>
  </AbsoluteFill>
);

const glide = Easing.bezier(0.3, 0.12, 0.72, 0.9);
const lxAt = (f: number) => interpolate(interpolate(f, [0, 120], [0, 1], { easing: glide, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), [0, 1], [700, -1650]);

export const S3Upload: React.FC = () => {
  const { f } = useLocal();
  const lx = lxAt(f);
  const shade = interpolate(f, [0, 18, 44], [0.7, 0.4, 0], { extrapolateRight: 'clamp' });
  const speed = Math.abs(lxAt(f - 1) - lxAt(f + 1)) / 2;
  const g1 = Math.min(0.3, speed * 0.021), g2 = Math.min(0.2, speed * 0.014), g3 = Math.min(0.11, speed * 0.008);
  const glow = interpolate(f, [14, 70], [0.15, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ background: '#05080F', overflow: 'hidden' }}>
      <AbsoluteFill style={{ opacity: glow, background: 'radial-gradient(ellipse 60% 40% at 30% 62%, rgba(123,77,255,0.30), transparent 70%)' }} />
      {g3 > 0.02 && <PanelLayer lx={lxAt(f - 4.8)} shade={shade} opacity={g3} />}
      {g2 > 0.02 && <PanelLayer lx={lxAt(f - 3.2)} shade={shade} opacity={g2} />}
      {g1 > 0.02 && <PanelLayer lx={lxAt(f - 1.6)} shade={shade} opacity={g1} />}
      <PanelLayer lx={lx} shade={shade} opacity={1} />
      <AbsoluteFill style={{ background: 'linear-gradient(100deg, rgba(5,8,15,0.62) 0%, rgba(5,8,15,0.28) 18%, rgba(5,8,15,0) 40%)' }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(5,8,15,0.97) 0%, rgba(5,8,15,0.9) 30%, rgba(5,8,15,0) 42%)' }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 105% 95% at 55% 50%, transparent 60%, rgba(2,3,8,0.3) 85%, rgba(2,3,8,0.55) 100%)' }} />
      <Headline id="s3-h1" y={330} size={100} inAt={0} lines={[[BRAND.upload[0], 'w'], [BRAND.upload[1], 'd'], [BRAND.upload[2], 'd']]} />
      <Tag text={BRAND.url} x={110} y={1660} />
      <Grain opacity={0.07} blend="soft-light" />
    </AbsoluteFill>
  );
};
