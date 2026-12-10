# Phone screen recording

![preview](preview.jpg)

![loop](preview.webp)

The preview uses CC0 photos of one house (see [CREDITS.md](CREDITS.md)); the photos themselves are fetched, not stored here. Every screen is a recreated sample with fictional names.

**When to use:** middle of the funnel, "which one would you pick, and here is why" breakdowns and how-tos that are done with a thumb: choosing a cover, rewriting a caption, tagging a friend, sending a post. The phone UI is the whole picture, full bleed, like a native screen recording: feed, editor, keyboard, DM thread, notification. No device frame, no bezel, no REC overlay. Not for stories with characters or for big type; use `kinetic-type-phone` when the type has to be the hero.

**How it works:** `hf/build.mjs` writes one `hf/index.html` (HyperFrames). `hf/runtime.js` builds every screen once as DOM boxes and then `renderAt(t)` poses them as a pure function of time, so scrubbing and rendering agree. The cue table `T` in `build.mjs` holds the taps, flicks and typing times; word cues come from the narrator's `voice/words.json` through `WW("p12", "sends")` (= the word "sends" in phrase p12; never a word index). Finger gestures are keyframe lists (`G` in `runtime.js`), typing is a schedule of characters over time (`sched()` in `build.mjs`). `design/kit.mjs` holds the shared look: palette, icons, the feed card, the SAMPLE chip.

## Make it
```powershell
$py = "..\..\.venv\Scripts\python.exe"
& $py prepare_assets.py                                      # six photos, glows, placeholder badge, gsap; or --placeholders
& $py ..\..\tools\narrate.py voice --voice <your voice id>   # voice\lines.json -> voice\voice.wav + timeline.json
& $py ..\..\tools\word_timings.py voice\voice.wav voice\words.json
# make audio\music\bed.wav with ace-music (prompt in audio\music\PROMPT.txt), then run the beat-map skill on it
cd hf; node build.mjs
npx --yes hyperframes@0.10.25 render -o ../renders/picture.mp4 --fps 60 --quality delivery --workers 2
# 2.5 s smoke test:  ... render -o ../renders/smoke.mp4 -f 60 -q draft --start 14 --end 16.5 --workers 2
cd ..; & $py audio\mix.py
& $py ..\..\tools\finish.py renders\picture.mp4 audio\master.wav FINAL\film.mp4
& $py ..\..\tools\check_delivery.py FINAL\film.mp4 --voice voice\voice.wav
```
`voice/` already holds the example's `lines.json`, `timeline.json` and `words.json` (timings only, no audio), so `node build.mjs` and a silent render work before you have a voice. **Needs:** Chrome (HyperFrames downloads its own), ffmpeg, Node 18+; no GPU needed. `gsap.min.js` is copied from the kit's `node_modules` by `prepare_assets.py` (GreenSock licence, never committed). **Sounds needed:** Kenney interface, impact and RPG packs, the Unicae keyboard "Single Keys" pack, Mixkit pop, swoosh, riser, impact and notification folders (`sound/SOURCES.md`).

## Look rules
- **Native screen-recording look, dark mode.** Status bar (12:04, signal, wifi, battery), navigation bars, tab bar, home indicator, keyboard, all recreated. No device frame, no bezel, no cursor, no REC pill. Generic: no third-party app logo is drawn, and every screen carries a **SAMPLE** chip (top right) and fictional names (`harbour.homes`, `Dana`).
- **Palette:** ground `#07070A`, card gradient `#1C1D24` to `#121318`, text `#F5F5F7`, secondary `#9A9BA6`. **Two quiz colours carry the story: A periwinkle `#9AA4FF`, B orange `#FF8A3D`** (B is also the warm light of the photos). System blue `#4C8DFF` for links and tags only, green `#35D07F` only on the one claim, the brand colour only on the notification. The proof sheet is light (`#F8F8FB`) so the one proof moment flips the contrast.
- **Type:** Inter variable (SIL OFL, licence file beside it), the native system look. Weight 900 only for hero statements (128 to 140 px), 500 to 700 for UI. Text under 28 px is texture, not reading text.
- **Depth is the quality bar.** Every screen sits on a lit ground (the blurred listing photo at 30 to 60% opacity, warm bloom), cards float with rim light and long soft shadows, trays are glass (blur 34 px, saturate 1.5), a scroll-edge fade runs under the status bar and above the tab bar. Photos are full bleed inside cards.
- **The bottom 40% is always filled:** the next card peeking, a tray, the keyboard, a sheet. Nothing small floats in empty space.
- **One hero at a time.** The old element leaves before the new one lands; scenes change by shared-element morphs and flicks, never cross-dissolves or wipes.
- **Safe zone:** hero text inside x 110 to 970, y 300 to 1250. Nav chrome, tab labels and tray micro-labels are the exceptions.
- **Forbidden here:** glitch, grain, paper, red pens, pixel, clay, camcorder looks, device bezels.

## Motion grammar and physics
- **Everything lands on a spring.** `snap(p) = 1 - exp(-8.5 p)(cos 8p + 0.7 sin 8p)` for cards, pills, sheets and notifications (visible overshoot), `soft(p)` with a lighter overshoot for text and photos. Landings: 0.45 to 0.65 s.
- **The camera never stops:** the whole screen "breathes" 0 to 2.2% over a 9 s cycle, and each bang punches it (3% scale and a 16 px jolt on the reveal, 2.5% and 11 px on SENDS, both decaying as `exp(-6 t)`).
- **Finger:** a translucent white disc with a bright core and a contact shadow. It moves on an arc (about 34 px sideways bulge, never a straight line), presses to 0.82 scale, an expanding ripple (0.42 s, scale 0.4 to 1.9, opacity 0.8 to 0) marks the touch, and the UI answers on the next frame. A faint streak follows it when it moves faster than 900 px/s.
- **Scroll = momentum.** While the finger is down the feed follows it with an in-out ease; on release the release velocity carries on as a damped spring (`w = 15 rad/s`, `zeta = 0.74`), so the feed overshoots the stop and settles back like a rubber band. Photos move at 0.85x of the card for parallax.
- **Shared-element morph:** tap A, A's photo grows rect to rect into the full post in 0.45 to 0.65 s; the other card sinks and blurs. Back is the reverse.
- **Drag (reorder):** long press 0.25 s, the thumbnail lifts (scale 1.15, rotate -4 degrees, shadow 3x), follows the finger, neighbours part on staggered springs 30 ms apart, the drop overshoots and settles.
- **Typing:** a key-pop bubble on every character at about 11 keys per second with tiny jitter, the suggestion bar updates, the caret blinks at 1 Hz only while idle, selection handles drag for a long press selection, backspace collapses it.
- **Countdown:** the digits sit on a strip that steps 450 px per digit, once per second, with a `back` overshoot and a vertical motion blur (SVG `feGaussianBlur` up to 34 px at the fastest point); the tick ring rotates -6 degrees per step; the arc drains linearly; the finger hovers, drifts left, drifts right and pauses.
- **Notification:** drops from -520 px with a spring, a stack edge fans behind it, then flicks up on dismiss.
- **A paper plane** is the exit: it flies off the top along an arc with a 9-dot trail while the lockup lands.

## Sound plan
- **Voice** by the local narrator, 1.1x, every phrase levelled, never ridden down; a 3 s gap after the "you have three seconds" phrase is the hold. The voice model's licence decides where you can post (PLAYBOOK section 9).
- **Bed:** one ACE-Step instrumental, clean and light (soft electric piano and marimba, tight soft kick, finger snaps, no breakdown, no stops), one constant gain 19 dB under the voice from the first frame to the last. The example's bed is steady for 16 bars, so `mix.py` extends it with a bar-aligned loop (0.7 s crossfade near 35.6 s): listen to that join. The only fade is the last 0.8 s.
- **Foley, recorded only, every touch audible:** a click for each tap, a swoosh for each flick and morph, real single-key samples for every typed letter (a different one each time), a clock tick per second in the countdown, a paper or cloth slide for the drag, pops for bubbles and messages, a soft notification pop. About 75 listed cues plus one key sample for every typed letter.
- **Roll, hold, snap, bang:** one long **hold** (3.0 s of voice silence, ticks only, picture alive), one **roll** (a riser under the phrase before the proof), **snaps** for taps, clicks and pops, and **two bangs**: the reveal on the zero of the countdown, and the word SENDS after the riser. No third bang: the brand notification is a soft pop on purpose.
- **Master** -16 LUFS, true peak at or below -1.5 dBTP. The example measured -16.1 LUFS, 1.9 LU range, -2.1 dBTP, no phrase more than 3 dB under the median.
- Cues are the same numbers as the picture: `build.mjs` writes `audio/cues.json`, `mix.py` reads it.

## Beat formula (MOFU quiz and breakdown, about 50 s, about 150 words)
| Beat | Time in the example | What it is |
|---|---|---|
| Question, landed on frame 0 | 0.1 to 2.3 s | "Same house, two posts. Which one gets sent?" Big title, the two posts as cards, an A / B tray. Frame 0 is the thumbnail; the question glows once on the key word |
| Show A, show B | 2.8 to 8.1 s | Tap A at 3.0 s: its photo morphs to a full post with a spec-sheet caption. Flick up at 5.4 s with momentum: Post B opens on one detail and its caption types like a person |
| The 3-second quiz | 8.6 to 14.3 s | Back to the quiz, background blurs, "pick the one you'd send, you have three seconds". The voice is silent for 3.0 s (11.3 to 14.3 s); a 3-2-1 wheel; the finger hesitates between A and B. This is the hold |
| Reveal | 14.3 to 16.9 s | Bang 1 on the zero. B locks solid with a check; "My pick is B" (an opinion, labelled as one); three step pills spring in |
| Step 1: the cover | 17.3 to 22.4 s | Tap the editor, long press and drag the detail photo to slot 1 (lift 19.6 s, drop 21.0 s), COVER pops |
| Step 2: the caption | 23.0 to 27.7 s | Select the spec-sheet caption, delete it, retype it like a text to a friend |
| Step 3: one reader | 28.3 to 32.2 s | A second line, a friend tagged, tap the plane (31.7 s), the post lands in the DM thread. A riser runs through it |
| The proof | 32.8 to 40.5 s | A light source sheet springs up, one word is slammed (SENDS at 34.7 s, bang 2), then the paraphrase with its source row; the sheet leaves at 40.9 s |
| The brand, softly | 41.0 to 46.2 s | A notification drops with a stack, one claim, one url pill. Named once, no price, a soft pop and no bang |
| The exit | 46.3 to 50.0 s | Tap the plane (47.9 s), it flies off, "A post worth sending." |
Hook formula: basic topic + number + diagnosis + outcome. The example has no timeframe layer because any timeframe would be an unsourced promise. The film is a teaching comparison: it never says or shows that B earns more reach, sends or any result.

## Truth rules this style depends on
- Recreated screens carry SAMPLE and fictional names; a real person appears only as a quoted fragment with its source row, never as a face or a fake post.
- The proof uses an exact, short, verbatim fragment in quote marks; the rest is an unquoted paraphrase beside a SOURCE row.
- The example names a real platform and quotes a real post from 2024 (read on 2026-12-09). Platforms change: re-read the source before you reuse the script.

## Pitfalls we hit
- Flat dark screens look like a mock-up. Add the lit ground, rim light, floating cards and glass trays before anything moves.
- The narrator drifted in pitch on two phrases; seven takes on `p01` and `p09` (`takes` in `lines.json`) fixed it. Very short phrases are the risk.
- Word pops can sit about 0.1 s off because speech-to-text timing is approximate. Snap hits to the voice onsets where it matters (see `kinetic-type-phone/scripts/voice_onsets.py`).
- Cueing by word index (`W[38]`) broke every time a take changed; use `WW("p04", "three")`, which finds the word by phrase and text.
- Hand-set times: the finger keyframes `G`, the typing schedule and the `T` entries without a `WW()` do not move with the voice. Re-check them after every new take.
- The ring has no digit between 8.9 and 10.6 s, and the proof sheet has a 2.5 s gap near 35 s in the example. Fill gaps with the next screen's first move.
- Tiny UI text (under 28 px) is texture; do not put a message the viewer must read into it.
- Nobody has listened to the example's mix; check the bed join and the foley balance by ear.

## Adapting to a new topic, step by step
1. **Find a pick between two.** Two versions of the same thing (two posts, two prices, two thumbnails, two subject lines) and three edits that turn the weaker into the stronger. Say "my pick" so it is an opinion.
2. **Script** (`script-example.txt`): question, show A, show B, "pick one, you have three seconds", pick + three steps, one line per step, the proof line with one source, one brand line, a closing line. About 15 phrases; the 3 s pause is `gap: 3.0` after the quiz phrase.
3. **Voice** with `narrate.py`; `word_timings.py`.
4. **Cue table:** change the `WW()` lookups in `T` to your words; set the taps and gesture times (`tapA`, `flick`, `press`, `lift`, `drop`, `type1`...) by hand against the voice, and the `G` finger keyframes to match.
5. **Screens:** the quiz, post, countdown, editor, caption and thread are blocks in `runtime.js` built with `box()`. Rewrite the copy and swap the photos (`want.json`); keep the helpers (`snap`, `soft`, `sp`, `win`, `tx`, `op`) and the finger.
6. **The proof sheet:** one slammed word, one quote fragment with its source row, two small rows. Use a source you have read yourself.
7. **Look at six frames** (`render --start t --end t+0.1`), then the whole film with the sound off, then at phone size. Fix, repeat twice; then mix and finish.

## What to change for another niche
Keep the dark native look, the finger, the springs, the hold, the two bangs. Change:
- the **object** that is chosen between (a listing post, a menu, a profile bio, a thumbnail, an ad);
- the **photos** and the fictional account and friend names;
- the **three steps** (the gesture of each step should be different: drag, type, tap-and-send);
- the **two quiz colours**, if your brand needs it (keep two, fixed meanings).

## Known weak spots
- Written for one story: eleven shots and a cue sheet with hand-set times. Treat it as a kit of phone-UI tricks.
- The recreated UI imitates a popular app's layout without using its logo or exact design; do not push it closer, and keep SAMPLE visible.
- Rendering at 60 fps and `delivery` quality is slow (HyperFrames captures each frame in Chrome); test at `-q draft` over a 2.5 s window.
