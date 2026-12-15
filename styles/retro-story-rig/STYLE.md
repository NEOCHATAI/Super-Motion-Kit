# Retro story rig

![preview](preview.jpg)

**When to use:** a spoken story told in short vertical shots, where every sentence gets its own staged picture: history, "how X was invented", paradoxes, explainers. The look is warm paper and archive photos, colour subjects over grayscale scenes, a camera that never stops, and a different caption style in every scene.

**What it is:** a small 2.5D engine (`film/rig.js`, plain canvas, deterministic, 1080x1920) plus a shot list (`film/story.js`). It is original code written after studying how retro story reels are built; no footage, art or code from any reel or template pack is in it. The demo uses no pictures at all, so it renders on a fresh install.

## The five rules (they are what makes it read as one story)

1. **Each shot stages its sentence literally.** "He used a small bone" is a hand holding a small bone. If a layer does not show a word of the sentence, it is not there.
2. **One hero, two to four elements per shot.** A background, the hero (or a pair), one caption system. No arrows, badges or extra cards "for energy".
3. **The camera never stops.** Slow push, pull, pan or roll in every shot. Open tight and soft, then pull back to reveal (0 to 1.2 s). New objects enter from outside the frame.
4. **Transitions come from something in the picture.** A slit that widens into the next shot, planks that shut and open, a whip pan, a fly-through. Do not fade.
5. **Cuts sit in the pauses between clauses**, never mid-phrase, and the caption system changes with the scene.

## Make it
```powershell
# 1. narration: your take, levelled, with word times (same tools as every style)
..\..\.venv\Scripts\python.exe ..\..\tools\prep_voice.py take.mp3 voice\voice.wav
..\..\.venv\Scripts\python.exe ..\..\tools\word_timings.py voice\voice.wav voice\words.json
# 2. write film\story.js (copy the demo), look at stills, then render
node render.mjs stills renders\look 0.5 2 3.6 5 8        # a few instants as JPG
..\..\.venv\Scripts\python.exe scripts\sheet.py renders\look 5 288   # contact sheet
node render.mjs video renders\picture.mp4                # 60 fps, motion blur included
# 3. sound: tools\mix.py or your own mix; see "Sound" below. Then tools\finish.py
```
`render.mjs` finds Chrome, Edge or Chromium (set `CHROME_PATH` to choose). It writes `audio/hits.json` with every cut time and kind so a mixer can place sounds.

## The rig (`film/rig.js`)

| Piece | What it does |
|---|---|
| **Shots** `{t0, t1, bg, cam, draw, credit}` | `cam` is keyframes `{t, z, x, y, r, e}`: zoom, pan, roll, with the easing used to arrive at each key. |
| `L(depth, fn)` | draw at a depth. 1 is on the glass, 0.5 far. Parallax comes from depth times the camera move. |
| `plate()`, `el()` | full-bleed picture / cut-out. `blur`, `gray`, `bright`, `sat` per call. `pull(t0, d, px)` gives a focus pull (soft to sharp). |
| `paperBg`, `grid`, `streaks`, `lightRays`, `fog` | paper, graph paper, drifting light, rays through a window, drifting bad air |
| **Captions** | `type` (blur-in word), `serifWords` (the narration, one phrase at a time), `ribbon` (red tape, the sentence scrolls), `neon` (typed glowing lines), `stair` (words step down a diagonal), `dateText` (a date that arrives chewed up and cleans up), `extrude` (red 3D letters that pop in one by one), `polaroid`, `stamp`, `strokeLine` |
| **Transitions** `TRANS` | `slit`, `slats`, `whip`, `zoom`, `flash` |
| **Shutter** `blurPlan(t)` | on fast moves several instants are averaged, so blur follows the motion direction. Whips use 12 samples over 45 ms. |

Captions are drawn on a layer a little behind the camera (`cap()` in the demo) so a hard push does not blow them up.

## Pictures
- **Backgrounds:** archive plates, full-bleed, kept covering the frame. Turn the scene gray (`gray: 1`, `bright: .5`) and let the hero stay in colour.
- **Heroes:** clean cut-outs. `scripts/clean.py out raw --box x0 y0 x1 y1` cuts a subject out of `assets/raw/raw.png` with rembg into `assets/clean/out.png` (a model downloads on first run).
- **Only free-to-use pictures** (public domain, CC0, CC BY with a credit). Every shot has a `credit` string drawn small at the bottom; record each file in a CREDITS.md.

## Sound (measured off retro story reels)
A whoosh on nearly every transition; a sub boom on heavy landings (stamps, dates, planks); ticks while type builds; nothing silent during a transition; music dips before the one or two big payoffs; no more than three bangs. Voice about -15 dB rms, music about 15 dB under it.

## Known weak spots
- The look depends on pictures. The original reels use generated plates with several layers per scene; with archive art you get fewer depth layers.
- Shot times are tied to your narration take: when the voice changes, move `t0/t1` to the new pauses (`reference/story.plague.js` computes them from the gaps).
- `reference/story.plague.js` is a real 23-shot film (public-domain art, cut-outs). It is a reference for how shots are written; its pictures are not included (credits in the file).
- Fonts: Playfair Display (OFL), Anton (OFL), Special Elite (Apache-2.0); see `assets/fonts/NOTICE.md`.
