# Kinetic type + phone UI

![preview](preview.jpg)

![loop](preview.webp)

The preview uses CC0 house photos (see [CREDITS.md](CREDITS.md)); the photos themselves are fetched, not stored here.

**When to use:** middle of the funnel, "N steps to fix this" lessons for a niche audience, when the lesson can be shown as a measurable before and after: a crop, a size, a safe zone, a checklist. Loud, dark, fast, launch-film pacing with the narrator leading. The example teaches realtors that the profile grid crops a reel to 3:4 and shows three fixes. For a calm explainer use `newsroom-explainer`; when the phone itself must be the whole picture use `phone-screen-recording`.

**How it works:** `hf/build.mjs` writes one `hf/index.html` (HyperFrames) in which every frame is a pure function of time: `runtime.js` defines `renderAt(t)` and a single paused GSAP timeline only drives that clock. Cue times are the `T` table at the top of `build.mjs`, read from the narrator's word times (`voice/words.json`) and snapped to the real voice onsets (`voice/onsets.json`, within 90 ms) so a hit lands on the consonant. Scene boundaries are the eight whip points `T.B`; the screen-shake hits are the `T.hits` list `[time, shake px, flash]`. Nine scenes, `s1` to `s9` in `build.mjs`, are plain HTML.

## Make it
```powershell
$py = "..\..\.venv\Scripts\python.exe"
& $py prepare_assets.py                                      # photos, grain, placeholder badge, gsap; or --placeholders
& $py ..\..\tools\narrate.py voice --voice <your voice id>   # voice\lines.json -> voice\voice.wav + timeline.json
& $py ..\..\tools\word_timings.py voice\voice.wav voice\words.json
& $py scripts\voice_onsets.py voice\voice.wav voice\onsets.json
# make audio\music\bed_1.wav with ace-music (prompt in audio\music\PROMPT.txt), then run the beat-map skill on it
#   -> audio\music\bed_1.beatmap.json (build.mjs pulses the glow on its beats; mix.py splices the bed on its bars)
cd hf; node build.mjs
npx --yes hyperframes@0.10.25 render -o ../renders/picture.mp4 --fps 60 --quality delivery --workers 2
# 2.5 s smoke test:  ... render -o ../renders/smoke.mp4 -f 60 -q draft --start 2 --end 4.5 --workers 2
cd ..; & $py audio\mix.py
& $py ..\..\tools\finish.py renders\picture.mp4 audio\master.wav FINAL\film.mp4
& $py ..\..\tools\check_delivery.py FINAL\film.mp4 --voice voice\voice.wav
```
`voice/` already holds the example's `lines.json`, `timeline.json`, `words.json` and `onsets.json` (timings only, no audio), so `node build.mjs` and a silent render work before you have a voice. **Needs:** Chrome (HyperFrames downloads its own), a GPU helps but is not required, ffmpeg, Node 18+. `gsap.min.js` is copied from the kit's `node_modules` by `prepare_assets.py` (GreenSock licence, never committed). **Sounds needed:** Kenney interface, impact and RPG packs, the Owlish "clickety clips" pack, Mixkit swoosh, riser, impact and notification folders (`sound/SOURCES.md`).

## Look rules
- **Ground:** near-black `#07080C`, a lime glow top right, a coral glow bottom left, a faint 60 px measurement grid, 10% film grain (overlay), ruler ticks down both edges, a mono chrome strip on top that names the scene and always carries **SAMPLE CONTENT**.
- **One colour pair carries the meaning:** lime `#C8FF2E` = keep, safe, correct; coral `#FF3D5A` = cut, wrong, lost. Text is white (`#F4F5F7`), secondary text `#8A90A0`. Cyan and blue appear only in the glitch fringes and one brand scene. One accent per frame: when photos and type fought in round 2, the photos lost saturation, not the type.
- **Type:** Anton (all caps, 96 to 352 px) for slams; JetBrains Mono for labels, dimension lines, the strip; Inter only inside recreated phone UI. Step numerals ("01 02 03") are outlined lime with a glow, 270 px.
- **Recreated UI** is generic and marked SAMPLE: the profile grid of 3:4 tiles, the 9:16 reel with its 3:4 window, a source card, a "Select cover" sheet with filmstrip and scrubber, a thumb-size lens. Fictional handle only (`demo.listings`). No third-party logo, no real person's face. A source card shows text, never a portrait.
- **Photos** are graded to the ground: saturation x0.82, contrast 1.05, brightness 0.9, plus a top, bottom and vignette gradient on every image (tiles, reel, filmstrip, lens).
- **Depth:** panels have a perspective tilt (rotateY -9 degrees, rotateX 3 degrees on the reel; rotateX 14 on the tile grid), a lime rim-light border, two-layer shadows and a lime floor glow underneath.
- **Safe zone:** headlines inside x 110 to 970, y 300 to 1250. The bottom 40% is never blank: a grid, a panel, a lens or a row of tiles always sits there. One hero at a time; the old one leaves before the new one lands.

## Motion grammar and physics
- **A hit on every phrase start; something changes at least every 0.5 s;** nothing holds longer than one beat except the three planned holds.
- **Slam** (`slam()` in `runtime.js`): scale from 1.6 to 1 with `outBack` over 0.2 s, opacity in over 0.07 s, and a 2-frame red and cyan glitch fringe (12 px, decays in 0.2 s). Headlines stack on sixteenth notes ("YOUR GRID" / "CROPS" / "YOUR REELS").
- **Springs:** `spring()` for cards and panels (about 12% overshoot), `springPop()` for chips and pills (about 19%), the lens its own. Overshoot on transforms only, never on opacity.
- **Hits shake the world:** `amp * exp(-9 dt) * sin(46 dt)` px for 0.7 s plus a flash `fl * exp(-22 dt)`. Small hits 6 to 10 px, the big ones 16 to 26 px.
- **Camera is always alive:** a 100 to 103.5% dolly and 8 px drift per scene, plus a 5 px sine sway.
- **Whips between scenes:** each scene leaves with a 0.34 s cubic slide (1,500 px, blur up to 28 px) while the next one slides in from below with the same blur, both centred on the boundary time, so two scenes read as one move.
- **Cut-line gag:** in the hook a lime line physically slices the word CROPS and the halves slide apart; later the same line sweeps the reel as the CUT bands slam. A gag that is also the lesson.
- **Numbers roll:** "25%" counts 0 to 25 in about 0.8 s and locks with the biggest hit; "240 PX" counts up under a dimension line that draws itself.
- **The finger** is a translucent white disc with a ring; it moves on an arc (never a straight line), presses to 0.96 and ripples.
- **Everything is cued to a word.** Each visual hit has a name in `T` ("crops", "cut", "trimmed", "step1"...); change the voice and `build.mjs` finds the same words again.

## Sound plan
- **Voice** by the local narrator, 1.1x, every phrase levelled, never ridden down. One locked voice (`tools/narrate.py`). The voice model's licence decides where you can post: check it (PLAYBOOK section 9).
- **Bed:** one ACE-Step instrumental at about 120 BPM, dark and clean (soft bass, muted pulse, light hats, no breakdown, no stop), at one constant level 19 dB under the voice from the first frame to the last. The example's bed is steady for 22 bars, so `mix.py` splices it on a bar line (40 ms crossfade) and repeats the last section until the end. The only fade is the last 0.75 s.
- **Foley, recorded only:** a whoosh for every whip and rise, ticks and clicks for UI, stamp thuds for slams (plank and soft-impact layers), key presses for typing, a latch rattle for dimension lines, a soft chime for checks. About 200 cues, every moving thing audible.
- **Roll, hold, snap, bang:** rolls under the whips and the "25%" count, snaps for tiles and chips, three bangs at most (the CUT bands, "25%" locking, the final tap), each preceded by a 0.6 to 0.8 s riser. Cues are the same numbers as the picture: `build.mjs` writes `audio/cues.json` and `mix.py` reads it.
- **Master** -16 LUFS, true peak at or below -1.4 dBTP. The example measured -16.0 LUFS, 1.5 LU range, -2.1 dBTP, quietest phrase 0.7 dB under the median.

## Beat formula (MOFU lesson, 45 to 50 s, about 160 words)
| Beat | Time in the example | What it is |
|---|---|---|
| Hook, already landed on frame 0 | 0 to 3.4 s | Topic + diagnosis + a number: "YOUR GRID CROPS YOUR REELS" and a pill "3 STEPS SO IT CAN'T CUT YOUR HOOK". Frame 0 is the thumbnail |
| The promise | 3.7 to 5.4 s | "Here are three steps to fix that today." The pill pops, three pips fill |
| Credibility | 5.9 to 10.8 s | One real source, shown as text on a generic card with a SOURCE line. Only the words actually said are in quote marks |
| The problem, measured | 11.1 to 19.5 s | Two ratios, one picture of what is lost, one number that rolls and locks ("25%", "240 PX top and bottom"). The biggest hit of the film |
| Step 1, 2, 3 | 20.5 to 38 s | Each: numeral slam, two-line headline, one visual proof (hook slides into the lime window; a wide shot beats a detail shot in the cover picker; the lens shows the tile at thumb size), each with one tap or drag. About 6 s each |
| The brand, softly | 38.8 to 43.1 s | One scene: badge, one claim, the url. No price, no promise. Named once |
| The line to remember | 43.5 to 48.6 s | "Treat your first frame like a thumbnail, and make it worth a tap." The hero tile settles in a lime frame, last frame readable at phone size |

Hook formula: topic + number + diagnosis + outcome (PLAYBOOK section 2). A timeframe layer is added only if it is true.

## Truth rules this style depends on
- Every number on screen is either sourced (written into your `SCRIPT.md`) or plain arithmetic from a measurement you made and say you made. The example measured the tile ratio on a public profile page and shows only the arithmetic (1920 to 1440 = 480 px, 240 px each side).
- Steps are advice and are worded as advice. The film never says the better version earns more taps or views.
- Every recreated screen carries SAMPLE CONTENT and a fictional account name. A real person is shown only as a quoted text line with the source and date, never as a face.
- The example names a real social platform and a real quote with its date: those facts were read on 2026-12-09 and platforms change. Re-read the source before you reuse the script.

## Pitfalls we hit
- Flat panels looked amateur beside a launch film. Perspective, rim light and a floor glow fixed it (round 1 of the reference loop).
- Headlines overflowed the safe box (to x 1088, x 1107) and numerals crowded titles. Measure ink boxes before rendering; shrink to 126 px in step frames.
- A 690 px lens buried the grid; 520 px in a corner worked, with the question pill moved off the hero tile.
- Saturated photos fought the lime and coral. Grade the photos, not the palette.
- White logo card: a dark logo on a dark film needs a light variant or a card. The placeholder badge here is light on dark.
- Whisper can mishear names; listen to any phrase with a proper noun once.
- About 0.5 s of near-empty picture at 25.5 s and 32.4 s, headline edges and stats below y 1250 outside the text box by a few pixels, and mono labels of 13 to 24 px that are texture, not reading text. Fix the first two on your own film; the third is intentional.
- Hand-set times: the eight scene boundaries `T.B`, the hit list `T.hits` and the cue list in `mix.py` do not move by themselves when the voice changes. Re-check them after every new take.
- Nobody has listened to the example's mix; check it by ear.

## Adapting to a new topic, step by step
1. **Pick a fix you can measure.** "Your X gets cut / too small / too slow" with a number you can show (a ratio, a pixel count, a size) and exactly three steps. Write it as a MOFU lesson for your niche.
2. **Script and sources** (`script-example.txt`): 14 phrases of 8 to 15 words, numbers spelled as spoken, `Step one:` with a colon and a 0.25 s gap, one source phrase, one brand phrase. Put each number's source in `SCRIPT.md`.
3. **Voice:** write `voice/lines.json`, run `narrate.py`, `word_timings.py`, `voice_onsets.py`.
4. **Cue table:** in `build.mjs` keep the `W(phrase, word)` lookups but point them at your words (`W("p07", "hook")` = the word "hook" in phrase p07). Set the eight `T.B` boundaries on phrase edges and list `T.hits`.
5. **Scenes:** rewrite the nine blocks `s1` to `s9` (copy, numerals, the proof visual), and the matching branches in `runtime.js`. Keep the helpers (`slam`, `popIn`, `spring`, `hit`, `type`, `applyScenes`).
6. **Photos:** replace `want.json` with your own (CC0, public domain or CC BY, credited) or run `--placeholders`. Replace `hf/assets/img/brand-badge.png` with your logo.
7. **Look at six frames** (`render --start 1 --end 1.1` per scene), fix, repeat twice; then render, bed, mix, finish.

## What to change for another niche
Keep the ground, the keep/cut pair, the slam, the whips and the finger. Change:
- the **proof object**: a profile grid (social), a price tag and a range bar (money), a plan view and a door (property), a dashboard tile (software), a timer (fitness);
- the **photos** (tiles, cover, lens) and the strip labels;
- the **hook words** and the **three step headlines** (two lines, 8 to 12 characters each);
- the accent pair only if your brand colours demand it; lime and coral are not sacred, but one pair only and fixed meanings.

## Known weak spots
- Written for one story: nine scenes, 200 cue lines and a hand-set time table. Treat it as a kit of tricks to copy, not a template that fills itself in.
- `T.B`, `T.hits` and the Mosseri-style source card are the example's own; reuse the card layout, not its words.
- Rendering at 60 fps and `delivery` quality is slow; test at `-q draft` and a 2.5 s window.
