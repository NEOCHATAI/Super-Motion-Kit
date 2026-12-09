---
name: launch-film
description: Make a fast, hit-driven motion-graphic launch film for a brand or product from its screenshots or photos, its real logo and a song - a cut on every eighth note, a hit on every beat, slammed all-caps type with glitch/flash/shake, spring landings, a dense sound-design layer locked to every visual hit, and a calm logo end card. Renders 1080p60 MP4 with HyperFrames (HTML to video). Use for a promo, launch, hype, sizzle or brand video, motion graphics for a product, an app or feature reveal, "cut it to my song", "add sound effects on top of the music", "make it faster", even if nobody says "launch film". Also use it to re-time, re-cut or re-sound a film made this way.
compatibility: Claude Code (a subagent tool for parallel scene builders is strongly recommended). Needs Node 22+, ffmpeg + ffprobe, Chrome/Edge/Chromium, and the HyperFrames skills (npx hyperframes skills). Not for plain chat — it renders locally.
---

# Launch film

A 30–60 s film in the style of a startup launch video: fast, intense, hit-driven, perfectly on the beat, with sound design on top of the music, and still smooth and bouncy where things land. It came out of three feedback rounds on one real product film; `references/lessons.md` lists what was rejected and why — read it once, it is the taste.

It runs on **HyperFrames** (each scene is an HTML sub-composition with one paused GSAP timeline; the CLI renders it). This skill is a creative + audio layer on top of HyperFrames' `product-launch-video` workflow: use HyperFrames for scaffolding, assembly, lint/check, snapshots and rendering, and this skill for everything that makes it look and sound like this.

## What you need before starting

- HyperFrames skills installed (`npx hyperframes skills`), Node 22+, ffmpeg + ffprobe on PATH, Chrome (or Edge/Chromium).
- A subagent tool for building scenes in parallel (one builder per scene). Without one, build the scenes yourself one after another — same contract.
- Budget honestly: a 9-scene, 49 s film took ~3M tokens across builders and ~1–2 h wall time, renders take 2–3 min. Tell the user up front.

## Inputs — collect in ONE message, only what's missing

1. **The product in one line**, and the **story beats in order** — what matters, and what to cut. (The most useful direction is usually a deletion.)
2. **Real assets**: screenshots of the real product for every product beat (capture them yourself if you have browser access to the product), photos if relevant, and the **real logo file** (PNG/SVG — never redraw a logo).
3. **The song** (mp3/wav). Remind them once: they need the rights to use it publicly; you can't check that.
4. **The CTA** (a URL / "book a call" / "DM us") and **truth limits**: which claims are safe, what must never appear (fake metrics, prices, view counts, testimonials).
5. Format and length if not 16:9 / ~45–55 s. A reference vibe if they have one.

## The pipeline

Work in this order; each step's output is the next step's input. `<skill>` = this skill's directory.

### 1. Scaffold
`npx hyperframes init "videos/<name>" --non-interactive --example=blank --skill=product-launch-video`, then stage assets under `assets/` (screenshots, photos, `assets/logo/`, `assets/fonts/*.woff2`, `assets/bgm/<song>`). Copy `<skill>/scripts/mx.js` → `assets/mx.js` and `<skill>/assets/grain.png` → `assets/fx/grain.png`. Run `node <skill>/scripts/logo-cutout.mjs <logo> assets/logo` for clean cropped variants (dark-ground, white, ink, mark-only) — keep the logo's aspect ratio everywhere. **Footage as the hero** (a product clip, an AI tour, a demo recording): map its moments first, then pre-cut one speed-ramped file per scene so its release lands on the drop. See `references/footage.md` and `examples/clip-plan.example.mjs`.

### 2. The song FIRST — fit its real grid
`node <skill>/scripts/fit-tempo.mjs assets/bgm/<song> --project . [--drop N|seconds] [--cold-bars 2]`

It fits the true BPM and beat phase to the kick, lists the drops (with how long each stays loud) and breakdowns, and writes `song.json` + `assets/grid.js` (the film's bar length, which `mx.js` reads). **Why first:** a tagged or estimated BPM is usually slightly wrong, and the error accumulates — 87.78 vs a true 87.965 BPM drifted 85 ms off the picture by the film's end. Pick a drop that stays loud for about the film's length; ideally its breakdown arrives near the end card so the outro can breathe. A drop time given by ear (`--drop 146`) is snapped to the nearest beat. Check the printed energy: the drop is where the loud section starts, and a bass stab before it is a great place to open the film. `--cold-bars 2` opens the film 2 bars before the drop (≈4–5 s); never open on a long intro.

### 3. Story + timing table → `STORYBOARD.md`
Every scene is a whole number of bars (1–3); the film is ~16–22 bars. Default arc (adapt it, don't copy it): **cold open (inputs strobe, riser) → DROP: logo slam → the product flow on real screenshots → "the engine" (the invisible work, recreated as UI) → the output → where it goes (schedule / result) → the interaction/feedback loop → rapid-fire proof (one claim per beat) → logo end card (slam on the last loud bar, calm CTA on the breakdown)**. Transitions: hard `cut` at the drop and at the end card; `push-slide LEFT/UP 0.35s` and `zoom-through 0.35s` between product scenes. Format and full guidance: `references/story-and-briefs.md`.

### 4. Direction docs → `MOTION-SPEC.md` + `FRAME-BRIEFS.md`
The spec is the film's law (grid, grammar, palette from the brand, logo files, truth rules, scene structure); the briefs give each scene its beat-by-beat build with **★ cues** (`b(n)`/`e(n)`/`s(n)` = beats/eighths/sixteenths from the scene's t=0) — every ★ is also a sound-effect cue. Write them from `references/grammar.md` + `references/story-and-briefs.md`. Visible text = only the quoted `COPY:` strings.

### 5. Build scenes in parallel
One builder per scene, all launched at once (Sonnet-class is plenty). Prompt template, contract, motion-kit API and hard technical rules: `references/frame-builder.md`. Each builder proves its scene with
`node <skill>/scripts/seek-check.mjs --project . --frame compositions/frames/NN-x.html --times … --cues … --shots <dir>`
(seek-order safety, every cue starts on time, timeline length, inset, screenshots). Read every builder's report; reject anything that says a cue drifted. If builders die on a rate limit, **resume them with their context** (SendMessage) instead of starting over — their files are usually half-written on disk.

### 6. Sound design → `assets/bgm/mix.wav`
Copy `<skill>/scripts/sfx-cues.template.mjs` → `sfx-cues.mjs` and write one cue per visual hit, **timed from the built scenes' constants, not the briefs** (builders legitimately move things). Then `SFX_REPORT=1 node <skill>/scripts/make-sfx.mjs . ` — it synthesises the effects, auto-balances each kind against the music at that moment, ducks the music under the big slams, limits, and writes one pre-mixed WAV. Targets: ≈ −12 LUFS / ≤ −1 dBTP on the WAV (the render lands ≈ −14 LUFS). Method + palette: `references/sound-design.md`. **No music** (the editor scores it in post): write `song.json` by hand with `"file": null` and a round grid (e.g. 128 BPM → `"gridBar": 1.875`, `assets/grid.js` → `window.MX_BAR = 1.875`). The mixer then balances the effects against a virtual −18 dBFS bed and caps peaks at −3 dBTP, leaving headroom. Any track at that BPM dropped at 0:00 lands on every hit. Deliver the SFX WAV as a stem too. Vertical (9:16) works the same way: frames declare 1080×1920, and seek-check reads the size from the frame.

### 7. Assemble + gate
With `audio_meta.json` = `{"bgm":{"path":"assets/bgm/mix.wav","volume":1},"voices":[],"sfx":[]}` and `music: none` in the storyboard frontmatter:
`node <plv>/scripts/assemble-index.mjs --storyboard STORYBOARD.md --hyperframes . --audio-meta audio_meta.json` → `node <plv>/scripts/transitions.mjs inject …` → `… verify …` → `node <skill>/scripts/finalize-audio.mjs` → `npx hyperframes lint` → `npx hyperframes check` (`<plv>` = the product-launch-video skill dir). Re-run finalize-audio after every re-assembly. If scenes carry their own `<video>`, `assemble-index.mjs` refuses them by convention: write the index with `node <skill>/scripts/write-index.mjs` (same shape) and continue the chain from `transitions.mjs`. Known check findings and their honest fixes: `references/qa-and-render.md`.

### 8. LOOK at it
`npx hyperframes snapshot . --at <every cue + transition midpoints + settled moments> --no-end` and read the contact sheets yourself. A frame 0.1 s into a slam looks broken — judge settled states, then decide. "QA passed" is not "good": a perfect check score has shipped broken films before.

### 9. Render, measure, deliver
Draft: `npx hyperframes render --fps 60 --quality draft -o renders/draft.mp4`, then `node <skill>/scripts/motion-analyze.mjs renders/draft.mp4` (pops should only be your intentional cuts; zero freezes), loudness via ffmpeg `ebur128=peak=true`, and an audio/picture offset check (`references/qa-and-render.md`). Final: `--quality looks`. Deliver the MP4 with a short report: what's in it, the numbers, and what still needs the user (music rights, any claim you couldn't verify).

## The taste in eight lines (details: `references/grammar.md`, `references/lessons.md`)

1. Something changes on every eighth; a physical hit lands on every beat. No shot holds longer than a beat except the final bar.
2. Hits are physical: flash + shake + punch + glitch on big ones, punch + whip on medium, spring pops on small.
3. Type is a weapon: heavy ALL-CAPS 150–260 px slams with red/cyan glitch copies; chrome in small mono.
4. Fast still means readable: meaningful text holds ≥ 0.5 s at full opacity, body ≥ 26 px, UI recreated ~2× app size.
5. Bounce stays: every landing on an underdamped spring — the hits are hard, the settles are iOS-smooth. Nothing teleports.
6. The camera is aggressive but motivated: whip-pans, snap-zooms toward what just changed, constant drift so nothing is dead.
7. The music opens near the drop, and every sound effect is locked to a visual hit (and vice versa).
8. Truth: real screenshots for the real flow; recreated UI carries a small `SAMPLE CONTENT` footnote; never a fake metric, price, like or view count.
