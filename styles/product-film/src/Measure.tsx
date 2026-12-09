// QA only (inputProp measure=true): after fonts are ready, measure the ink box of every headline line,
// tag and role label against its container and the frame safe zones; print one MEASURE line per frame.
import React, { useEffect, useState } from 'react';
import { continueRender, delayRender, useCurrentFrame } from 'remotion';

export const Measure: React.FC = () => {
  const frame = useCurrentFrame();
  const [h] = useState(() => delayRender('measure'));
  useEffect(() => {
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      const scale = document.querySelector('#remotion-measure-root')?.getBoundingClientRect().width || 1080;
      const k = 1080 / scale;
      const root = document.querySelector('#remotion-measure-root')!.getBoundingClientRect();
      const box = (b: DOMRect) => ({ l: (b.left - root.left) * k, r: (b.right - root.left) * k, t: (b.top - root.top) * k, b: (b.bottom - root.top) * k });
      const ink = (el: Element) => { const r = document.createRange(); r.selectNodeContents(el); return box(r.getBoundingClientRect()); };
      const out: any[] = [];
      const items: [string, Element][] = [];
      document.querySelectorAll('.hl-line').forEach((e) => items.push(['headline', e]));
      document.querySelectorAll('.tag').forEach((e) => items.push(['label', e]));
      document.querySelectorAll('.role').forEach((e) => items.push(['role', e]));
      for (const [kind, el] of items) {
        const txt = (el.textContent || '').trim();
        const op = parseFloat(getComputedStyle(el).opacity);
        if (!txt) continue;
        let vis = 1; let n: Element | null = el; while (n) { vis *= parseFloat(getComputedStyle(n).opacity); n = n.parentElement; }
        if (vis < 0.5) continue; // only judge text that is actually on screen
        const i = ink(el);
        const cont = (el.closest('.hl') || el.parentElement)!;
        const c = box(cont.getBoundingClientRect());
        const probs: string[] = [];
        if (kind !== 'label' && (i.r > c.r + 1 || i.l < c.l - 1)) probs.push(`overflows container by ${Math.round(Math.max(i.r - c.r, c.l - i.l))}px`);
        if (kind === 'headline' && i.l < 109) probs.push(`left ${Math.round(i.l)} < 110`);
        if (i.r > 970) probs.push(`right ${Math.round(i.r)} > 970`);
        if (i.b > 800 && i.t < 1500 && i.r > 960) probs.push(`in TikTok action column (right ${Math.round(i.r)})`);
        if (kind === 'headline' && (i.t < 290 || i.b > 1260)) probs.push(`outside y 300-1250 (${Math.round(i.t)}-${Math.round(i.b)})`);
        out.push({ kind, txt: txt.slice(0, 40), ink: [i.l, i.r, i.t, i.b].map(Math.round), cont: [c.l, c.r].map(Math.round), probs, op });
      }
      console.log('MEASURE ' + JSON.stringify({ frame, out }));
      continueRender(h);
    })));
  }, [frame, h]);
  return null;
};
