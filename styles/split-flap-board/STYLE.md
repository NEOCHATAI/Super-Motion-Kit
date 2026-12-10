# Split-flap board

![preview](preview.jpg)

![loop](preview.webp)

Everything in the preview is drawn in code: an airport departures board for a fictional airline ("COUCH AIR"), boarding passes, skylines and a little house. No photos, no real airline, airport or logo.

**When to use:** "same thing, different place" stories with 4 to 7 stops and one number each: "Every night your house wakes up in a different city. Same walls. DIFFERENT price." A ranking, a ladder of prices, a trip around the world. The board makes every number feel official, and the flip cascade is a built-in drumroll.

**How it works:** HyperFrames. `hf/build.mjs` writes one `index.html` where every frame is a pure function of time (`renderAt(t)`). The flap tiles are real: each has a lit top half, a shaded bottom half, a hinge, and two flaps that rotate in 3D. A display is a row of tiles with a schedule of text changes; each tile cycles a few random letters and lands.

| File | What | Reuse |
|---|---|---|
| `hf/ui.mjs` | palette and stylesheet (tiles, flaps, rules, boarding pass) | keep |
| `hf/board-core.js` | `mkGroup`, `mkDisplay` (the split-flap engine), label helpers, skyline helpers, beat pulse, camera push and shake, `window.__flipEvents()` | keep |
| `hf/build.mjs` | the cue data: `T` (one-off moments) and `N` (one entry per stop: words, city rows, price, comparison, source lines) | rewrite |
| `hf/film.js` | the scenes: header, night view, house flights, boarding passes, the turn, the twist, the lesson | rewrite |
| `hf/find_words.mjs` | word onsets from `voice/words.json` | keep |
| `qa/events.mjs` | writes `audio/flips.json`: the time of every single tile flip | keep |
| `audio/bed.py`, `audio/mix.py` | level-ride the bed; one real key clack per flip plus the named hits; master to -16 LUFS | cue list rewrite |
| `qa/measure.mjs`, `qa/shots.mjs` | bounding boxes of every board element over the film, and a contact sheet | keep |

## Look rules
- **Near-black board, amber numbers.** Board `#0A0B0E` with a faint top light, amber `#FFB81C` for numbers, cream `#F2EEE3` for words, dim grey `#7C7F8A` for labels. Three comparison colours, used with logic: green (cheap), amber (middle), coral (expensive). Never a fourth.
- **Fonts:** Barlow Condensed (tiles and headlines) and JetBrains Mono (labels, sources). Both SIL OFL, files and licences in `hf/assets/fonts`.
- **A tile is two halves.** Top `#2B2D35` to `#22242B` with a light edge, bottom darker with an inner shadow, a 4 px black hinge with two screws, a soft drop shadow. A blank tile still looks like a tile.
- **The lower half is never empty.** A 658 px "night view" band under the board always shows a skyline behind the same little house, and it changes with the story (apron, old town, mountains, harbour, tower blocks). The board never fills more than the top 1262 px.
- **Rows:** header (logo, name, a flipping clock, pip lights for the stops), a label line, big rows, an amber rule, three source lines. Sources are 26 to 30 px, the smallest type in the film; nothing is smaller.
- **Every number carries its label** (median or average, place, period, source) on the board itself, and a stop that is not a city says so ("REGION, NOT A CITY").
- **Fictional props:** airline name, flight number, barcode and "SEAT 1A THE COUCH" are invented. Boarding passes are cream paper with a perforation and a barcode.
- **Frame 0 is the thumbnail:** the claim on three flap rows plus the boarding pass, already landed.
- **Safe zone:** x 110 to 970, y 300 to 1250. `qa/measure.mjs` sweeps every element every 0.1 s and lists what leaves x 99 to 981, y 290 to 1262.

## Motion grammar
| Move | How it is built |
|---|---|
| A flip | 0.07 s per face: the top flap rotates `-90` degrees, the bottom flap rotates in from `90`, with brightness changes |
| A row changing | each tile starts `stag` s after the previous one (0.03 to 0.06) and cycles `cyc` random letters first (digits stay digits); tiles whose letter does not change do not flip |
| A price | like an odometer: more cycles for a bigger number, locking on the spoken word ("thousand", "million") |
| Clearing | `flipBlank(t)`: a quick flip-out to blank tiles |
| The house | flies in along an arc (rotation settling to 0), lands with a squash (y 0.84, x 1.12, decaying), kicks up dust, hops on a beat; flies out the other way before the next stop |
| A pass or stamp | slides in with an overshoot-and-settle (`snap()`), or lands from scale 2.4 to 2.6 down to 1 |
| The camera | on every board a slow push (1.8% scale, 8 px rise); a 10 to 14 px damped shake on a bang |
| The beat | the logo pulses on every beat of the music bed (`audio/beats.json`) |

Everything is `f(t)`; random letters come from a seeded hash, so any frame renders alone and the same frame is always the same.

## Sound plan
This style lives or dies on the clatter.
- **One real clack per tile flip.** `qa/events.mjs` lists every flip (1,893 in the example). `mix.py` places a 70 ms "key down" from a CC0 Cherry-switch keyboard recording (80% of them pitch-varied 0.92 to 1.22, 20% a 50 ms "key up"). In dense cascades the clacks are thinned: level = `-28.5 - 7 * log10(flips in this 40 ms / 2.5)` dB plus 2.5 dB of random spread, so a full row lands as a ripple, not a wall.
- **Landings** are Kenney impact sounds (CC0): soft thud plus light wood when the house lands, a plank for the stamp, a click for each pip light.
- **Travel:** Mixkit whooshes (house flying in and out, boarding passes sliding), one airport announcement chime for the "BOARDING" row.
- **Bangs: two at most**, each after a riser (1.65 s and 1 s of a recorded cinematic riser, ending on the cue) and a hold. In the example: the biggest price locking ("MILLION") and the +26.5% stamp, with a real half second of foley silence after the question that closes the turn.
- Voice untouched, bed 19 dB under it. **Bed** (ACE-Step, one generation): `instrumental late-night airport lounge, warm soft Rhodes electric piano chords, deep round sub bass, light brushed hi-hats and soft kick, gentle glassy synth pad, steady constant pulse from the first bar, calm nocturnal travel mood, clean studio recording, no vocals, no breakdown, no drum fills`, 64 s, 100 BPM.

## Beat formula
Seconds are the example film (57.6 s). Every stop is one event, repeated.

| Slot | Example | Board move |
|---|---|---|
| Hook, 0 to 6 s | "Every night, your house wakes up in a different city. Same walls. Same couch. DIFFERENT price." | claim on three rows, boarding pass; "SAME WALLS", "SAME COUCH" ink in on the spoken words; coral "DIFFERENT PRICE" stamp slams on "different" |
| Setting, to 8 s | "A hundred square meters." | `100 M2` and `1,076 SQ FT` flip in, a 10 m x 10 m plan draws itself |
| Stops 1 to 6, to 37 s | six nights, six cities, six prices | per stop: pip lights on "Night N", house lands on the end of the number word, city flip-cascades on the city word, price rolls and locks on its unit word, comparison row flips on the comparison word (7X, 8X, 78X). The first stop sets the baseline; the second is the first big contrast; the last is the biggest (**bang 1**) |
| The turn, to 41 s | "The house never changed. So... what were you paying for?" | all six prices as bars to scale, then a question, then half a second of silence |
| The twist, to 49 s | same city, two buyers, a quarter apart | "WHERE IT SITS / WHO'S LOOKING?", two boarding passes, +26.5% stamp (**bang 2**) |
| Luckily / unluckily, to 54 s | "Your house never moves. Unluckily, its price depends on who's looking." | green then coral words, three eyes open while the sky changes city behind a house that does not move |
| Callback, to the end | "Where did you wake up today?" | the board returns to its start state and holds about 2 s |

## Make it (from this folder, e.g. `projects\my-film`)
```powershell
node vendor.mjs                                    # once, after `npm install` in the kit root: GSAP into hf\assets\lib
$py = "..\..\.venv\Scripts\python.exe"
& $py ..\..\tools\prep_voice.py take.mp3 voice\voice.wav
& $py ..\..\tools\word_timings.py voice\voice.wav voice\words.json
node hf\find_words.mjs "night one" lisbon "square meters"          # onsets for T and N
# make audio\music\bed.wav with the ace-music skill, then:
& $py audio\bed.py --bpm 100 --fade 0.8                            # level ride, bed_cut.wav, beats.json
node hf\build.mjs                                                  # hf\index.html, audio\cues.json (reads beats.json for the pulse)
node qa\events.mjs                                                 # audio\flips.json: every tile flip
node qa\measure.mjs                                                # bounding boxes, whole film
node qa\shots.mjs sheet 0.2 8 12 17 26 35                          # contact sheet: qa\sheet.jpg
& $py audio\mix.py                                                 # voice + bed + clatter + hits -> audio\master.wav
cd hf; npx --yes hyperframes@0.10.25 render -o ../renders/picture.mp4 --fps 60 --quality delivery
cd ..; & $py ..\..\tools\finish.py renders\picture.mp4 audio\master.wav FINAL\film.mp4
```
Order matters once: `build.mjs`, then `events.mjs`, then `mix.py`. After any timing change run all three. `hyperframes render --start 32 --end 35` smoke-tests a few seconds. `hyperframes check` reports many "text occluded" lines: they come from the flap halves overlapping mid-flip and are expected.
**Sounds needed:** Kenney interface, impact and RPG audio, the OpenGameArt keyboard pack, Mixkit swoosh, riser, notification and impact files (`sound/SOURCES.md`).

## Adapt it to a new topic, step by step
1. **Pick a constant and a variable.** The constant is one imaginary thing (a house, a car, a salary, a meal); the variable is where or when. Get one figure per stop from an official source, in one currency and one unit, and write the arithmetic in your `SCRIPT.md`. Say which figures are medians and which are averages.
2. **Write the 45 to 60 s script** with the hook and story formulas. Stops are short: "Night three... Paris. Just over a million." Pause after each price.
3. **Narrate and time it**, then `find_words.mjs` for the onsets.
4. **Fill `N`** in `build.mjs`: one entry per stop with `in`, `nightW`, `land`, `cityT`, `priceT`, `cyc`, `remarkT`, `outT`, the city rows (`city`, `cityW`, `cityH`, `cityFs`: two short rows for long names), `price`, the comparison (`remark`, `remarkCol`) and three source lines. Set `T` for the hook, the turn, the twist, the lesson and the end.
5. **Rename the props** in `film.js`: airline, header text, flight line, boarding-pass fields, labels. Keep them invented.
6. **Draw the night views** (`CITY` in `film.js`) from `sky()` and `blocks()`: one per stop, same band, same horizon line. Add the ids to `T.sky`.
7. **Build, then `qa\events.mjs` and `qa\measure.mjs`.** Fix anything outside the safe zone; look at the sheet at phone size.
8. **Sound:** `mix.py` reads `cues.json`, so the named hits follow your data; check the few hard-coded lines (hits on the turn and the twist). Run bed, build, events, mix.
9. **Render, finish, check.**

## Change it for a different niche
| Niche | Constant | Variable | Board vocabulary |
|---|---|---|---|
| Real estate (the example) | one 100 m2 house | six cities | DEPARTURES, GATE, SEAT, price per m2, mortgage rate on the pass |
| Cars | one car, same trim | six countries' prices | "TO", "LANDED", import duty on the pass |
| Fitness | one gym membership | six cities | "CHECK-IN", "MONTHLY" |
| Restaurants | one burger | six cities | "TABLE", "NOW SERVING" |
| Any | swap the little house for your object (`houseSvg()` in `film.js`) and the skylines for your places | | |

## Known weak spots
- The numbers are official but not always the same measure (medians, averages, different periods). The board labels them; the viewer still sees a story, not a method. Keep stories where that is honest.
- Half a second to a second of empty board before each price (the tiles sit blank). That is the board look, but it can feel slow on a fast scroll. Start the row earlier or flip the city and price together if your hook needs speed.
- The smallest type (the source lines) is 26 to 30 px.
- A foreign place name can be mispronounced by the narrator ("Saint-Etienne" was checked by speech-to-text only). Listen to every place name once.
- Two cue sources: `build.mjs` data and the hard-coded hit list in `mix.py`.
- Check every sourced figure again before you reuse the example: the numbers belong to the original research and go out of date.
