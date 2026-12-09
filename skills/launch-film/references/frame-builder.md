# Building scenes (frame builders)

## Contents
1. Dispatch — one builder per scene, all at once
2. The prompt template
3. The contract (what every scene file must be)
4. The motion kit (`assets/mx.js`) API
5. Hard technical rules (lint / check / render)
6. Verifying a scene with seek-check
7. Running builders without hurting each other

## 1. Dispatch

Launch every scene builder in the same turn, in the background, one scene each (a Sonnet-class model is plenty). Each one gets: the project dir, its output path, the read-list, the contract, its cue list, and a verification step. Give each its own scratch folder and say so — parallel builders that share a folder or a port clobber each other.

While they work, do the sound design and the assembly prep. When each finishes, read its report: accept deviations that keep the intent (e.g. a headline stacked to 4 lines to clear a phone), push back on anything that moves a ★ off its time or adds text.

## 2. The prompt template

```
You are a HyperFrames frame builder for exactly ONE scene of <BRAND>'s launch film: **<NN-id>** (nominal <D> s).

PROJECT_DIR = <abs path>
OUTPUT = PROJECT_DIR/compositions/frames/<NN-id>.html — one bare `<template>…</template>` fragment.
READ FIRST, in order: (1) PROJECT_DIR/MOTION-SPEC.md (2) PROJECT_DIR/assets/mx.js — the tested, seek-safe motion kit; use it
(3) PROJECT_DIR/FRAME-BRIEFS.md — the shared component specs and ONLY the `<NN-id>` section
(4) <skill>/references/frame-builder.md §3–§5 (contract + hard rules). <Optional: a reference file for a look, a real screenshot of the component.>

CONTRACT: composition id `<NN-id>`; `window.__timelines["<NN-id>"]`; every authored id/class prefixed `f<NN-id>-`;
@font-face for <fonts> from assets/fonts/*.woff2 (the only families); inside the template, in order:
<script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js">, <script src="assets/grid.js">, <script src="assets/mx.js">,
then your inline script; ONE paused timeline built synchronously; root data-duration="<D>" data-width="1920" data-height="1080";
full-bleed ground as class="clip" (data-start 0, data-duration <D>, data-track-index 0); structure ground → shaker → camera → content,
flash overlay on top. Never animate one property of one element from two helpers. No left/top tweens; no repeat/yoyo/Math.random/
Date.now/CSS transitions/@keyframes; no <audio>. Visible text = exactly the quoted COPY strings.

★ CUES: every ★ in your brief is a sound-effect cue — the visual hit must START exactly at that time. Write times as constants
with MX.beat()/MX.e()/MX.s16() and name them (T_SLAM = MX.beat(4) …) — the sound designer reads your constants.

QUALITY BAR: <one or two lines on what this scene must feel like — e.g. "the biggest moment of the film: white flash, the logo
slamming with a shockwave, shake, glitch, then the words ticking in, then a violent whip out">. Springs on every landing.
Meaningful text readable ≥ 0.5 s.

VERIFY: node <skill>/scripts/seek-check.mjs --project PROJECT_DIR --frame compositions/frames/<NN-id>.html
  --times <≥14 times incl. settled moments> --cues <every ★> --shots <your scratch folder>/<NN-id>
Fix until it exits 0 (reverse/shuffled/fresh-load identical, every cue starts something), then LOOK at contact-sheet.jpg.
Stop only processes you started, by PID — never kill by image name (never `taskkill /IM node.exe` / `pkill node`). Close any
browser tabs you open. Touch no other file. Final reply: the file path + ≤ 3 short bullets (deviations, verification numbers).
```

## 3. The contract

HyperFrames' own frame-worker contract applies (it ships as `.hyperframes/frame-packets/_role.md` in a product-launch project). This recipe **overrides** it in these places:

- **No captions / voice-over.** Ignore the 83% caption keep-out; use a **56 px safe inset** for anything important instead.
- **Exits are allowed** in the last half-beat (a whip-out into a hard cut), because the transitions here are cuts and short pushes.
- **Copy** comes from the brief's `COPY:` strings, not from narration.

Kept from it (these break renders if violated): one bare `<template>` per file with every `<style>` and `<script>` inside it; root carries `data-composition-id` and is styled via `#root` (never a class on the root); the full-bleed ground is a `class="clip"` layer, never a background on `#root`; every `.clip` has `data-start`/`data-duration`/`data-track-index`; one paused timeline registered at `window.__timelines[id]`, built synchronously; no CSS `transform` on an element GSAP also transforms (center with margins/inset or `xPercent`); only fonts that ship as files; asset paths project-root relative (`assets/…`).

## 4. The motion kit (`assets/mx.js`)

Every helper takes the timeline first and the start time `t` (use the grid helpers). All are seek-safe in any order (tested forward, reverse and shuffled).

| helper | what it does | key options |
|---|---|---|
| `MX.bar/beat/e/s16(n)` | grid times from `window.MX_BAR` | — |
| `MX.S.pop / card / window / soft` | underdamped spring eases, ~19 / 12 / 8 / 0 % overshoot | — |
| `MX.E.out / io / ioX / silk / cruise` | power4.out, power3.inOut, expo.inOut, expo.out, constant-speed camera ease | — |
| `rise(tl, els, t, o)` | masked line rise + blur clear | from, blur, dur, stagger |
| `pop(tl, els, t, o)` | spring pop (scale + lift), fast opacity | from, y, dur, spring, stagger |
| `windowIn(tl, el, t, o)` | 3D panel entrance on a spring | rx, ry, y, from, dur, blur |
| `swap(tl, out, in, t, o)` | focus-dissolve between stacked states | dur, lead, blur |
| `flow(tl, el, fromRect, toRect, t, o)` | ring/highlight flows between rects with velocity blur | dur, ease, blur |
| `fly(tl, el, from, to, t, o)` | arc flight with spring landing + tilt settle | dur, lift, rot, s0, s1 |
| `ripple(tl, el, t, o)` | landing ring expands + fades | to, dur, a |
| `dolly(tl, el, t, dur, to, o)` / `drift(...)` | the always-alive camera / glow drift | origin, x, y |
| `press(tl, el, t, o)` | button compress + spring release | down |
| `draw(tl, path, t, dur)` | SVG stroke self-draw | ease |
| `roll(tl, old, new, t, o)` | word swap in a masked slot | dur |
| `shake(tl, el, t, o)` | decaying deterministic camera shake — on the **shaker** wrapper only | amp, dur, n, seed, rot |
| `flash(tl, el, t, o)` | flash frame on the full-bleed overlay | a, dur |
| `punch(tl, el, t, o)` | scale spike that springs back — on a dedicated punch wrapper | to, dur |
| `whipIn(tl, el, t, o)` | whip-pan entrance with directional blur | x, y, dur, blur |
| `glitch(tl, redEl, cyanEl, t, o)` | RGB-split copies jitter and vanish | amp, dur, seed |
| `slam(tl, el, t, o)` | heavy type/logo slam from big, blur clears | from, dur, spring, blur |
| `rnd(i)` | deterministic pseudo-random in [−1, 1] (use instead of Math.random) | — |

## 5. Hard technical rules

- Never animate `left`/`top` (lint error, pixel snapping) — position at `left:0;top:0` and move with `x`/`y`.
- Entrances are `fromTo`. A second tween on the same property of the same element needs `immediateRender:false` and must not overlap the first in time (overlapping same-property tweens are seek-order dependent — seek-check catches it).
- **No GSAP keyframe arrays for shakes/glitches** — scrubbing backwards leaves their first value behind. Chain explicit `fromTo` segments (that is what `MX.shake`/`MX.glitch` do).
- Springs only on transforms. Opacity and blur get clean tails (a spring on blur overshoots to a negative blur and the filter stalls).
- `filter` is tweened as a full string (`"blur(10px)"` → `"blur(0px)"`). Never tween `display`/`visibility` on a `.clip`.
- No `repeat`, `yoyo`, `Math.random`, `Date.now`, `requestAnimationFrame`, CSS transitions or `@keyframes`. Shimmer (grain) = a `steps(12)` tween.
- Typing = pre-split per-character spans revealed with an opacity stagger; never mutate `textContent` in `onUpdate`.
- Pin the timeline length: `tl.to({}, { duration: D }, 0)` so it equals the root `data-duration` exactly.
- Glitch copies and slammed titles that sit over other text: add `data-layout-allow-overlap=""` on the overlay element **and** on any child element holding text (e.g. the `<i>` around a period). Outline-only text (transparent fill + stroke): add `background: linear-gradient(transparent, transparent); -webkit-background-clip: text; background-clip: text;` so `check` knows it is intentional.
- Scenes with footage: `<video class="clip" muted playsinline data-start="0" data-duration="D" data-track-index="1">` inside NON-timed wrappers you animate. Never animate the video itself or give its ancestors `data-start` (details: `footage.md`).
- `MX.flash` / `MX.punch` / `MX.ripple` set their element's t=0 pre-state once per timeline (older kits repeated it and clobbered a hit at t=0). Still never point two helpers at the same property of one element.
- Screenshots ≤ 1.2× upscale; use `object-fit: cover` for photos; don't duplicate the same `<img src>` twice in a scene (use a CSS background for a second copy).

## 6. Verifying a scene

`node <skill>/scripts/seek-check.mjs --project . --frame compositions/frames/NN-x.html --times 0.2,1.0,… --cues 0,0.682,… --shots out/NN`

- `✓ reverse / shuffled / fresh-load` — the state at every time is identical however you got there. A ✗ names the element and both values; usual causes: overlapping same-property tweens, keyframe arrays, a `set()` that only runs going forward.
- `✓ cue t  N elements start moving` — something visibly starts exactly on the ★. `NOTHING starts on this cue` = the hit is early/late.
- `⚠ text outside the inset` — fine during slams/whips; anything settled must sit inside (or carry `data-layout-allow-overflow` if it is a deliberate crop).
- Then open `contact-sheet.jpg` and actually look. Numbers don't catch "ugly".

## 7. Running builders without hurting each other

- Each builder serves the project on its own port and launches its own headless Chrome; it stops **only its own PIDs**. One builder running `taskkill /IM node.exe` killed every other builder's server and the user's dev server in an earlier run.
- Builders must not edit any file but their own scene.
- Rate limits: if builders die mid-run, their files are often half-written. Resume each with its context ("you were cut off; your file exists, finish and verify it") instead of re-dispatching from scratch.
- A builder that stalls for a long time is cheaper to stop and finish yourself than to wait on.
