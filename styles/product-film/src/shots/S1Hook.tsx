// S1 HOOK (beats 0-4, 2 s, pre-drop bar). Frame 0 = thumbnail: the pain question already landed.
// A dim file folder (recreated UI -> SAMPLE CONTENT) fills the lower half; thumbnails are
// crops of your own imagery. Slow push; on the last beat the photos lift
// (anticipation into the drop at film 2.0 s).
import React from 'react';
import { Img } from 'remotion';
import { C, Headline, MONO, SANS, Stage, Tag, clamp01, img, useLocal } from '../kit';
import { BRAND } from '../brand';

// crops of your art: [file, bg-size %, pos-x %, pos-y %]
const SP1 = 'art/spread-1.png';
const SP2 = 'art/spread-2.png';
const SP3 = 'art/spread-3.png';
// [file, natural W, natural H, region x, y, w, h] in source pixels
const DIR0 = 'shots/dir-0.png';
const THUMBS: [string, number, number, number, number, number, number][] = [
  [SP1, 1619, 971, 90, 324, 474, 312], [DIR0, 2480, 1395, 128, 330, 464, 330], [SP1, 1619, 971, 645, 150, 420, 300],
  [SP2, 1619, 971, 534, 495, 390, 300], [SP3, 1619, 971, 744, 585, 201, 200], [SP1, 1619, 971, 1044, 280, 420, 300],
  [DIR0, 2480, 1395, 128, 700, 464, 330], [SP3, 1619, 971, 975, 585, 201, 200], [SP1, 1619, 971, 645, 520, 420, 300],
  [SP3, 1619, 971, 1200, 585, 201, 200], [SP1, 1619, 971, 200, 330, 300, 220], [DIR0, 2480, 1395, 200, 500, 300, 260],
];
const TW = 282, TH = 196;
const NAMES = ['IMG_2041.JPG', 'IMG_2042.JPG', 'IMG_2043.JPG', 'IMG_2044.JPG', 'IMG_2045.JPG', 'IMG_2046.JPG', 'IMG_2047.JPG', 'IMG_2048.JPG', 'IMG_2049.JPG', 'IMG_2050.JPG', 'IMG_2051.JPG', 'IMG_2052.JPG'];

export const S1Hook: React.FC = () => {
  const { f } = useLocal();
  const push = 1 + 0.035 * clamp01(f / 60);
  const lift = clamp01((f - 45) / 15); // last beat: photos lift toward camera
  const liftE = lift * lift;
  return (
    <Stage glowY={0.62} glow={0.6}>
      {/* folder window */}
      <div style={{ position: 'absolute', left: 60, top: 760, width: 960, height: 1000, transform: `scale(${push.toFixed(4)})`, transformOrigin: '50% 0%' }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 28, background: 'linear-gradient(180deg,#151d30,#0f1626)', border: '1px solid rgba(160,180,230,0.16)', boxShadow: '0 40px 120px rgba(0,0,0,0.6)', overflow: 'hidden' }}>
          <div style={{ height: 84, display: 'flex', alignItems: 'center', gap: 14, padding: '0 30px', borderBottom: '1px solid rgba(160,180,230,0.12)' }}>
            {['#3a4256', '#3a4256', '#3a4256'].map((c, i) => <div key={i} style={{ width: 18, height: 18, borderRadius: 9, background: c }} />)}
            <svg width={34} height={28} viewBox="0 0 34 28" style={{ marginLeft: 22 }}><path d="M2 4h11l3 4h16v18H2z" fill="none" stroke="#7d879b" strokeWidth={2.4} strokeLinejoin="round" /></svg>
            <div style={{ font: `500 32px ${SANS}`, color: '#aab3c5', letterSpacing: '-0.01em' }}>{BRAND.folderName}</div>
            <div style={{ marginLeft: 'auto', font: `400 24px ${MONO}`, color: '#6b7489' }}>148 items</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 26, padding: 30 }}>
            {THUMBS.map(([src, nw, nh, rx, ry, rw, rh], i) => {
              const col = i % 3, row = Math.floor(i / 3);
              const k = Math.max(TW / rw, TH / rh);
              const d = clamp01(liftE * (1.2 - row * 0.15));
              return (
                <div key={i} style={{ transform: `translate(${((col - 1) * 30 * d).toFixed(1)}px, ${(-120 * d - row * 20 * d).toFixed(1)}px) scale(${(1 + 0.12 * d).toFixed(3)})`, opacity: 1 - d * 0.35 }}>
                  <div style={{
                    position: 'relative', overflow: 'hidden', height: TH, borderRadius: 14,
                    filter: `saturate(${(0.35 + d * 0.65).toFixed(2)}) brightness(${(0.62 + d * 0.38).toFixed(2)})`, border: '1px solid rgba(255,255,255,0.08)',
                  }}>
                    <Img maxRetries={6} src={img(src)} style={{ position: 'absolute', width: nw * k, height: nh * k, left: -(rx + rw / 2) * k + TW / 2, top: -(ry + rh / 2) * k + TH / 2 }} />
                  </div>
                  <div style={{ marginTop: 10, font: `400 21px ${MONO}`, color: '#6b7489', textAlign: 'center' }}>{NAMES[i]}</div>
                </div>
              );
            })}
          </div>
        </div>
        {/* dust film over the folder: these photos have been sitting a while */}
        <div style={{ position: 'absolute', inset: 0, borderRadius: 28, background: 'linear-gradient(180deg, rgba(11,17,32,0) 40%, rgba(11,17,32,0.85) 100%)' }} />
      </div>
      <Headline id="s1-h1" x={110} y={330} w={860} size={100} lines={[[BRAND.hook[0], 'w'], [BRAND.hook[1], 'w'], [BRAND.hook[2], 'b']]} />
      <Tag text="Sample content" x={970} y={700} align="right" />
    </Stage>
  );
};
