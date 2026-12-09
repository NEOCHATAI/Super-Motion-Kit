# The grammar — what makes it look like a launch film

Two layers, both required. Layer A (spring smoothness) came first and is the floor: without it the film looks cheap. Layer B (intensity) came second and is what got the film approved: without it the film looks polite.

## Contents
1. The grid
2. Layer A — smooth, springy, directed
3. Layer B — fast, intense, hit-driven
4. The hit vocabulary (visual ↔ sound)
5. Palette, type, depth
6. Scene structure (every scene)
7. Transitions
8. Truth rules

## 1. The grid

Everything is placed on the song's grid (from `fit-tempo.mjs` → `assets/grid.js` → `MX`): `MX.bar(n)`, `MX.beat(n)`, `MX.e(n)` (eighths), `MX.s16(n)` (sixteenths). Write every landmark as a multiple of these — never a raw second — so the film can be re-timed by changing one number. Scenes start and end on bar lines.

| unit | use |
|---|---|
| bar | scene lengths, big section changes |
| beat | the hits (slams, punches, flashes, state changes) |
| eighth | cuts, row reveals, secondary changes |
| sixteenth | micro-staggers, chips, word-by-word slams inside a beat |

## 2. Layer A — smooth, springy, directed

1. **Nothing teleports.** Every change of state is a motion: screenshots focus-dissolve between states (outgoing softens/recedes, incoming resolves from slightly larger + blurred — `MX.swap`), highlights flow between targets with velocity blur (`MX.flow`), objects fly on arcs (`MX.fly`) and land on a spring with a ripple (`MX.ripple`). Hard cuts are a deliberate effect, not a default.
2. **Springs on every landing.** `MX.S.window` (~8% overshoot) for big panels, `MX.S.card` (~12%) for cards/phones/photos, `MX.S.pop` (~19%) for chips/badges/dots, `MX.S.soft` for type that must not wobble. Overshoot only on transforms (scale, x/y, rotation) — **never put a spring on opacity or blur** (it overshoots past 0 and renders negative blur).
3. **Overlap and follow-through.** Neighbours trail the lead by a sixteenth–eighth; never two big movers starting on the same instant; cascades stagger 0.04–0.12 s.
4. **Camera always alive.** Every scene has a camera wrapper with a slow dolly (scale 1 → 1.03–1.05) or drift across the whole scene, so nothing ever freezes dead.
5. **Weight and depth.** 2-layer soft shadows + 1 px hairlines on panels; windows can enter in 3D (`MX.windowIn`); large soft radial glows that drift; parallax between ground, panel and callouts.
6. **Motion blur on fast travel** (> 300 px): a blur that peaks mid-move. Keep blur ≤ ~30 px and short — big blurred areas are expensive to render.
7. **Restraint.** Each beat has one hero. If it's busy, delete something.

Measured: these rules took a film from 8 single-frame "pops" and 9 freezes to 0 pops and 1 freeze, with p95 jerk 2.55 → 0.55 (`motion-analyze.mjs`).

## 3. Layer B — fast, intense, hit-driven

1. **Something changes on every eighth; a HIT lands on every beat.** No shot holds still longer than one beat except the end card's final bar. Fewer words, more cuts.
2. **Hits are physical** — see §4. Big hits get flash + shake + punch + glitch; medium get punch + whip/zoom; small get a spring pop.
3. **Type is a weapon.** Section titles: heavy ALL-CAPS (a bold grotesk, e.g. DM Sans 700), letter-spacing −0.02em, 150–260 px, slammed in from scale 1.5–1.8 (`MX.slam`). Each slammed title has red + cyan copies (`mix-blend-mode: screen`, opacity 0) that `MX.glitch` fires on the hit. Chrome/labels stay small mono uppercase, tracking 0.14em.
4. **The camera is aggressive but motivated.** Whip-pans (`MX.whipIn`, x ±1400–1900, blur 26–34 px), punch-ins toward the thing that just changed, snap-zooms (scale 1 → 1.12 in ~0.12 s, spring back), and the constant drift from Layer A.
5. **Depth and energy.** A deep, nearly black ground; one electric brand colour for glows (18–30%, 900–1400 px) that pulse ONCE per hit (up, then decay — never a loop); a film-grain overlay (`assets/fx/grain.png`, tiled, 6–8% opacity, offset with a `steps(12)` tween so it shimmers deterministically); thin hairline/scanline accents.
6. **Rapid-fire proof.** One short claim per beat, each its own full-frame typographic card with its own layout (centered, left stack, giant cropped word, outline echo), colour inversions (black / white / brand colour). Words can stack on sixteenths ("EVERY. SINGLE. DAY.") — keep earlier words on screen so the phrase reads as one.
7. **The release.** After the final logo slam on the last loud bar, let the music break down and go calm: slow drift, crisp logo, CTA types in. The contrast is what makes the intensity land.

## 4. The hit vocabulary (visual ↔ sound)

| moment | visual (MX) | sound (make-sfx) |
|---|---|---|
| the drop / end-card logo | white flash 0.9 → 0, `slam` from 1.8, shockwave ring, `shake` amp ~22, `glitch`, glow burst | `impactB` + `subdrop` + `glitch` + `shimmer`, music ducked |
| title slam | `slam` + `glitch` + small `shake` | `impactS` (+ `glitch`) |
| beat hit / state change | `punch` 1.04–1.08 + flash 0.3–0.5 | `impactS` |
| whip in / whip out | `whipIn` x ±1900 + blur / expo.in out | `whoosh` (peaks at the cue) / `swell` (slams shut at the cut) |
| button press | `press` + ring | `click` |
| chip / thumbnail lands | `pop` with `S.pop` | `pop` (rising pitch per item) |
| counter / row / word tick | small staccato reveal | `tick` / `rowtick` (rising) |
| typing | per-character opacity stagger | `typing` (`exact` for one key per char) |
| success | toast pop, green flip | `chime` (two-note) |
| photo strobe | hard cut + 4% snap-zoom | `shutter` |
| cascade (calendar fill) | micro-pops by index | `tickrain` |
| build into a hit | camera push + blur + white ramp | `riser` + `reverse` |

## 5. Palette, type, depth

Build it from the brand, in this shape: ground (near-black, e.g. `#07090f`), panel, app paper, hairline, text (off-white), muted text, **one electric brand colour** (hero accents, flashes, glows, inverted cards), plus the product's own UI colours for recreations (success green, warning amber…). Fonts: one heavy grotesk for slams + its regular/medium for UI, one mono for chrome — shipped as local `.woff2` files (the render machine has no system fonts).

## 6. Scene structure (every scene)

`#root` → full-bleed ground as a `class="clip"` layer (glows + grain; never a background on `#root`) → `shaker` wrapper (only `MX.shake` touches it) → `camera` wrapper (dolly / snap-zooms) → content. A full-bleed `flash` div (white, opacity 0) sits above everything. **Never animate the same property of one element from two helpers** — give each effect its own wrapper (that is why the nesting exists).

## 7. Transitions

Hard `cut` at the drop and into the end card (the hit is inside the scene). Between product scenes: `push-slide LEFT|UP 0.35s`, `zoom-through 0.35s`. The outgoing scene may whip itself out in its last half-beat (with a `swell` sound) so the cut feels like one continuous move. The HyperFrames injector only extends the outgoing scene; no start time moves — so cues keyed to a scene's t=0 stay on its boundary.

## 8. Truth rules

- The product's real flow uses the **real screenshots**. Scale them ≤ ~1.2× (snap-zooms included) so they stay sharp.
- Things you can't screenshot (the background work, outputs, schedules) are **native recreations of the real components**, filled with sample content, each scene carrying a small mono footnote `SAMPLE CONTENT`.
- Never a fake metric, price, like/view count, testimonial or logo wall. Every claim on a proof card must be something the product really does — check it, don't assume it. Flag-gated or beta features stay out unless the user confirms they're live.
- Visible text = exactly the quoted `COPY:` strings in the brief.
