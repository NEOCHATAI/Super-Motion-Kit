// S8 CTA end card (3 s). Your real logo slams on the beat (bang #3), the closing line in a
// two-tone style, the CTA button with one sheen pass, then a founder line and photo.
// Calm hold >= 1 s at the end.
import React from 'react';
import { Img } from 'remotion';
import { EASE } from '../fx/Polish';
import { C, Headline, MONO, Marquee, SANS, Stage, clamp01, img, useLocal } from '../kit';
import { BRAND } from '../brand';

export const S8Cta: React.FC = () => {
  const { f } = useLocal();
  const logo = EASE.overshoot(clamp01(f / 10));
  const flash = Math.max(0, 1 - f / 6) * 0.35;
  const btn = EASE.overshoot(clamp01((f - 28) / 12));
  const sheen = clamp01((f - 38) / 16);
  const person = EASE.out(clamp01((f - 44) / 12));
  const band = EASE.out(clamp01((f - 6) / 20));
  return (
    <Stage glowY={0.3} glow={1.3}>
      <div style={{ opacity: band * 0.35 }}>
        <Marquee y={1450} size={130} speed={70} />
      </div>
      <Img maxRetries={6} src={img('brand/logo.png')} style={{ position: 'absolute', left: 340, top: 190, width: 400, height: 400, transform: `scale(${(0.6 + 0.4 * logo).toFixed(4)})`, opacity: clamp01(f / 3), filter: 'drop-shadow(0 0 40px rgba(123,77,255,0.55))' }} />
      <Headline id="s8-h1" y={560} size={92} inAt={3} lines={[[BRAND.closing[0], 'w'], [BRAND.closing[1], 'w'], [BRAND.closing[2], 'd'], [BRAND.closing[3], 'd']]} />
      <div id="s8-cta" className="hl" style={{ position: 'absolute', left: 110, top: 970, width: 860, height: 104, borderRadius: 52, background: C.accent, boxShadow: '0 20px 60px rgba(123,77,255,0.5), inset 0 1px 0 rgba(255,255,255,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', transform: `scale(${btn.toFixed(4)})`, opacity: clamp01((f - 28) / 4) }}>
        <div className="hl-line" style={{ font: `600 46px ${SANS}`, letterSpacing: '-0.02em', color: '#fff', whiteSpace: 'nowrap' }}>{BRAND.cta} · {BRAND.url}</div>
        {sheen > 0 && sheen < 1 && <div style={{ position: 'absolute', top: 0, bottom: 0, width: 160, left: `${-20 + sheen * 120}%`, background: 'linear-gradient(100deg, rgba(255,255,255,0), rgba(255,255,255,0.35), rgba(255,255,255,0))', transform: 'skewX(-18deg)' }} />}
      </div>
      <div style={{ position: 'absolute', left: 110, top: 1110, display: 'flex', alignItems: 'center', gap: 26, opacity: person, transform: `translateY(${((1 - person) * 24).toFixed(1)}px)` }}>
        <div style={{ width: 120, height: 120, borderRadius: 60, backgroundImage: `url(${img('brand/founder.png')})`, backgroundSize: 'cover', backgroundPosition: 'center', border: '3px solid rgba(161,132,255,0.6)', flex: 'none' }} />
        <div id="s8-founder" className="hl" style={{ width: 600 }}>
          <div className="hl-line" style={{ font: `500 36px ${SANS}`, color: C.ink, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>{BRAND.founderLine}</div>
          <div className="tag" style={{ marginTop: 8, font: `500 22px ${MONO}`, letterSpacing: '0.14em', color: C.dim }}>{BRAND.founderName}</div>
        </div>
      </div>
      <div style={{ position: 'absolute', inset: 0, background: '#e2d8ff', opacity: flash, mixBlendMode: 'screen' }} />
    </Stage>
  );
};
