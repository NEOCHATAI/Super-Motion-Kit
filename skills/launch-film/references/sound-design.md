# Sound design — the layer that makes it feel expensive

Adding a sound-design layer on top of the music is what moved the film from acceptable to approved. This is the method.

## Contents
1. The idea
2. Picking the cut of the song
3. Writing the cue sheet
4. The sound palette
5. Balance, ducks, limiter
6. Checking it

## 1. The idea

- **Every visual hit gets a sound, and every sound has a visual hit.** A whoosh with no whip, or a slam with no impact, is what makes motion graphics feel cheap.
- **Pre-mix offline into ONE file.** The music cut, 100+ synthesised effects, ducking and a look-ahead limiter go into `assets/bgm/mix.wav`; the film has one `<audio>`. You can measure exactly what ships (loudness, true peak, sync) before rendering, and nothing fights inside the renderer.
- **Procedural effects** (`make-sfx.mjs`): deterministic synthesis, so there are no licences and no downloads. Every run is bit-identical, and you can tune by numbers.

## 2. Picking the cut of the song

`fit-tempo.mjs` gives the true tempo, the drops (with how long each stays loud) and the breakdowns. Rules that came from feedback:

- **Open 2 bars before the drop** (≈ 4–6 s). A long intro wastes the hook.
- **The drop hit is the logo.** Put the drop's first beat at the start of the logo scene. A song often leaves a gap on the beat before its drop: the cut should honour it, not paper over it.
- **No breakdown in reach?** Export `MUSIC_OUTRO` from the cue sheet: from the end card's calm bar the music sweeps through a low-pass (≈16 kHz → 380 Hz over ~1.6 s) and dips to ~0.6, an underwater "release" that lets the CTA breathe.
- **End on the breakdown.** If a breakdown follows the drop by about the film's length, place the end card so its slam is the last loud bar and its calm half sits on the breakdown.
- If the frames were already built on a slightly different bar length, set `gridBar` in `song.json` to the film's bar. `make-sfx` then time-stretches the music to fit (a 0.2% change is ≈ 3.5 cents, inaudible).

## 3. Writing the cue sheet (`sfx-cues.mjs`)

Start from `scripts/sfx-cues.template.mjs`. One cue per hit: `[sceneId, localTime, sound, options]`.

- **Time cues from the BUILT scene**, not the brief. Builders move things for good reasons: five chips that can't fit four sixteenths go on 32nds, a caption finishes typing at 1.24 s instead of 1.37 s, a calendar cascade runs 2.80 → 4.06 s. Read each scene's `T_*` constants and stagger maths, and match them.
- Whip-ins get a `whoosh` (it swells for ~0.12 s, peaks AT the cue, then decays). Whip-outs into a cut get a `swell` from the whip's start to the cut (`to` = the scene's end), which slams shut on the boundary. Together they read as one move across the cut.
- Typing with a known per-character interval: `typing` with `exact: true` and `rate` = that interval, `to` = start + chars × rate.
- Accents inside a kind go in `gain` (e.g. three title slams escalating 0.75 → 0.8 → 0.9); the mixer balances the kind as a whole.
- Big slams: add `DUCKS` (music × 0.5 at the hit, ~0.5 s release). `GAPS` (a dip in the last sixteenth before a slam) is only for songs that don't already breathe before their drop.

## 4. The sound palette (`make-sfx.mjs`)

| sound | built from | use |
|---|---|---|
| `impactB` | sub sine sweep + body + filtered noise crack + long tail, saturated | the drop, the end-card logo |
| `subdrop` | 75 → 27 Hz sine, ~2 s | under `impactB` (felt more than heard) |
| `impactS` | pitched thump + crack, 0.5 s | title slams, beat hits (`pitch` to vary) |
| `glitch` | sample-and-hold bit noise + square bleeps in stutters | RGB-split moments |
| `whoosh` / `swish` | band-swept stereo noise, Doppler-like fall | whip-ins / light reel cuts |
| `swell` | rising band noise that cuts dead at `to` | whip-outs into a cut |
| `riser` / `reverse` | rising noise + detuned tone / exponential hiss | builds into the drop / into the end card |
| `shutter` | double mechanical click | photo strobes |
| `click` / `pop` / `tick` / `rowtick` | UI transients (pop pitch rises 360 → 900 Hz) | presses, chips, counters, list rows |
| `typing` / `tickrain` | key clicks / a rain of ticks | typing, cascades |
| `chime` / `shimmer` | bell partials (two-note option) / high sine cluster | success, glow sweeps |

A small plate reverb sits on a send. Impacts, chimes and shimmer get the most; UI ticks get the least.

## 5. Balance, ducks, limiter

- **Auto-balance:** each cue is rendered alone, and its loudest 80 ms is compared with the music ±200 ms around it. Each kind is then pulled to a target (dB relative to the music). Approved targets: impactB +8, subdrop +3, impactS +1, reverse 0, riser −2, whoosh/swell −3, chime −4, glitch/pop −6, shutter −7, rowtick −8, shimmer −8, click −10, swish −11, tick −12, typing −14, tickrain −16. Outliers are clamped to −6/+4 dB around the target, so a hit over a quiet passage can't blow out. `SFX_REPORT=1` prints the table.
- **Set the music level from the song's loudness, not a habit.** Measure the cut section first (`ffmpeg -ss <mediaStart> -t <film> -i song -af ebur128 -f null -`). A brick-walled master at −5 LUFS wants `level` ≈ 0.4; a −13.5 LUFS "slowed + reverb" upload wants ≈ 1.0. Aim for the music alone at ≈ −13 LUFS, then the SFX bus at ≈ 0.85 lands the mix at ≈ −12/−13 LUFS with the limiter only touching the big slams.
- **Limiter:** a true-peak look-ahead limiter. Peaks are estimated with 4× windowed-sinc oversampling (hot masters carry inter-sample peaks ~2 dB above their sample peaks; a sample-peak limiter once let one through at −0.1 dBTP). Then a symmetric minimum filter + box smoothing (it can never exceed the ceiling) and an 80 ms release. Ceiling −1.5 dBTP, measured ≈ −1.4 dBTP.

## 6. Checking it

- `ffmpeg -i assets/bgm/mix.wav -af ebur128=peak=true -f null -` → target ≈ −12 LUFS integrated, true peak ≤ −1.0 dBTP. The HyperFrames render lands about 1.7 dB lower (≈ −14 LUFS, right for social).
- **Beat lock:** check the cut music's kick against the film grid with a fixed bar (best local offset per 5 s window). Every window should read within ~6 ms. If every window shows the same offset (e.g. −14 ms, which comes from mp3 seek/decoder offsets), shift `mediaStart` by it and re-check. Don't re-run the BPM fit on a 20 s excerpt; it's too short to fit reliably.
- **Picture/sound sync after render:** cross-correlate the rendered audio with `mix.wav` (energy envelopes, ±100 ms). The offset should be 0 ms. A snippet is in `qa-and-render.md`.
