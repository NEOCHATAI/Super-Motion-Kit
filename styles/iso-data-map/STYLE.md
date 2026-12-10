# Isometric data map

![preview](preview.jpg)

![loop](preview.webp)

Everything in the preview is drawn in code with three.js: a small fictional neighbourhood (street, houses, corner shop, park, lake), data towers, route lines and slide cards. No map tiles, no photos, no third-party logos. The preview leaves out the closing brand card; the card in the source is a placeholder.

**When to use:** one real statistic plus "three ways to use it", for any niche where place matters (real estate, restaurants, gyms, clinics, tourism): "59% of buyers named the neighbourhood. So post the street, not just the house." The map makes the number physical (towers you can see), and the camera moves from overview to street level to carousel, so a data lesson never sits on a static slide. Best at the middle of the funnel; it can open a TOFU film if the number is surprising.

**How it works:** three.js in a page (`film/index.html`) with an HTML overlay for the text. `window.setT(t)` draws one frame and nothing else: no clock, no randomness. `film/render.mjs` opens the page in Chromium (Playwright), steps `setT` frame by frame at 60 fps, and pipes screenshots to ffmpeg. HyperFrames is not used, so a real GPU is needed (WebGL and a 4096 px shadow map).

| File | What | Reuse |
|---|---|---|
| `film/world.js` | the neighbourhood (`buildWorld`), houses, shop, park, trees, lamps, cars, slide cards, data towers, clouds, dashed routes, the stage (renderer, sun, fill, hemisphere light, shadows) | keep, restyle |
| `film/engine.js` | easing, `createCues`, `createCamera` (keyframed `kIso` / `kPos`, blur-by-speed), `createOverlay` (text blocks, fade-slide-pop, pins with leader lines) | keep |
| `film/film.js` | the story: world pieces that animate (plaza, towers, route, walker, slides), the camera keys, every text block, the time-to-state function `setT` | rewrite |
| `film/render.mjs` | `stills`, `video` (any time range), `cues` modes | keep |
| `voice/lines.json`, `voice/timeline.json` | the example's phrases and their times (the film reads `timeline.json`) | replace |
| `audio/mix.py` | voice + level-flattened bed grid-aligned to the first hit + foley on every cue, mastered to -16 LUFS | cue handlers keep |

## Look rules
- **The map is the picture.** It fills the frame below the text: the bottom 40% is always map. A small tile under a big text block read as thin; a full-bleed diorama does not. After the lesson, the camera pulls out until the cutaway edge (grass, three soil strata, soft shadow) shows: the board is a toy.
- **Dark page, bright map on it.** Sky gradient `#081522` to `#12395A` with a faint dot lattice, a navy scrim over the top 960 px for text, a vignette, 10% film grain. At street level the background fades to a day sky and fog.
- **Colour zones read in one glance:** grass `#A9D18B` with a checker tint, tan sidewalks, dark grey roads with cream dashes, a blue lake with a sand shore, a green park with a pond. Houses are flat-shaded boxes with prism roofs in six wall and six roof colours; the hero house is peach with a coral roof and an amber door.
- **Palette for data:** amber `#FFB224` is the hero (number, hero house, route), teal `#25C2B0` the second, steel blue `#7FA6C8` the third. One hero per frame.
- **Fonts:** Manrope (headlines, numbers) and Space Mono Bold (labels, sources). Both SIL OFL, files and licences in `assets/fonts`.
- **Labels:** dark chips (`rgba(8,22,36,.9)`) with a leader line to a dot on the map. Dark on a busy map is on purpose: it reads at phone size. Chips are clamped into x 60 to 1020; the stat chip sits in y 300 to 1250, never over the hero.
- **Data towers = one slab per percentage point** (59 slabs for 59%), on a plaza that rises out of the street while the houses sink. A white cap, then the number riding on top. A legend card names the items with the source's own wording.
- **Source on screen:** a small source chip on the first frame and on the chart frame, naming the survey, the exhibit and the group ("recent U.S. buyers"). Drawn routes carry "An example route on a drawn map". Nothing invented is presented as real.
- **Safe zone:** key text inside x 110 to 970, y 300 to 1250. Frame 0 is the thumbnail: the number, the sentence and the pill, with the hero house already ringed.

## Motion grammar
| Move | How it is built |
|---|---|
| The path | one continuous camera through the whole film, keyed in `film.js` with `kIso(t, {view, az, el, tgt, sh, ease})` for the long-lens isometric view and `kPos(t, {pos, tgt, fov})` for a real perspective camera at street level |
| Leave and arrive | `eio5` (slow start, slow end) on the move that ends at a key; `(x) => x` for a drift; `eio` for a plain glide |
| Speed blur | the canvas is blurred 0 to 9 px by how fast the camera moves (`speedAt`), so moves read as motion |
| Street dolly | fov over 30: fog and a day sky fade in by fov, a small handheld sway, parked cars near the camera hidden, pins hidden |
| Towers | every slab is its own mesh and pops in with `easeOutBack`; slabs arrive faster and faster (a riser), then a 0.3 s freeze, then the cap bounces down (`easeOutBounce`) and the number lands on it |
| Houses sink, plaza rises | houses inside a band sink by seeded random delays; the plaza scales up from flat |
| Route | dashes appear in order along the path; a walker (dot, stem, shadow) follows it with a small bob |
| Cards | three slide cards flap up one by one, then swipe left; the middle one is larger; one stat chip per step |
| Dusk | at the close the sun and fill dim, and every window lights in a wave by distance from the hero |
| Tilt-shift | CSS blur strips on the top and bottom of the canvas for depth |

## Sound plan
All recorded, nothing synthesized; every cue comes from the film itself (`node film/render.mjs cues` writes `audio/cues.json`).
- **Slab ticks** (Kenney interface ticks): one per five slabs, pitch rising 0.9 to 1.45 and level rising, so the tower grows like a riser made of ticks, then 0.3 s of foley silence, then the cap.
- **Bangs: three at most.** The first small hit when the pill stamps; the cap of the biggest tower; the windows lighting at the close (impact plank, plate, bell, thud layered).
- **Whooshes** sized to the camera move: under 1.15 s a fast sweep, to 1.8 s an air whoosh, above that a long sweep (Mixkit swoosh files, credited in the caption), starting 50 ms before the move.
- **Pins** drop (Kenney interface drops); **chips** rise (open sound plus a book flip); **slide cards** flap (book flips); **swipes** are cloth plus a passing wind; **footsteps** along the route (Kenney impact footsteps, pitch varied); **windows** chime in a wave (Kenney glass).
- **Bed:** one ACE-Step generation, `instrumental bright minimal data explainer underscore, soft marimba and plucked guitar motif, light muted kick, gentle shaker, warm round bass, curious tidy city-planner mood, steady constant pulse from the first bar, clean studio recording, no vocals, no breakdown, no drum fills, no risers, no big drops`, 62 s, 100 BPM. Run the `beat-map` skill on it: `mix.py` reads `bed.beatmap.json`, offsets the bed so a bar line lands on the first hit, flattens its level, and puts it 19 dB under the voice with a 0.9 s tail.

## Beat formula
Seconds are the example film (56 s, 14 spoken phrases). The structure is the playbook's, with the number as the hook.

| Slot | Example | Map move |
|---|---|---|
| Hook, 0 to 8 s | the number, what it means, then the advice as a pill | the full-bleed map starts a slow glide; the hero house and the street get pins |
| The data, to 19 s | the top answer and the next two | houses sink, a plaza rises, three slab towers grow (59, then 46, then 36); legend card |
| The promise, to 23 s | "Here are three ways to show the street" | the plaza sinks back, camera rises, three numbered pins drop |
| Step 1, to 30 s | "post the walk" | camera glides to the hero door, dashed route to the corner shop, a walker, stat chip over the shop |
| Step 2, to 37 s | "a street-level reel" | camera drops to a perspective dolly up the street to the door, day sky and fog, stat chip |
| Step 3, to 46 s | "a carousel, one slide per place" | camera rises back to the map, three slide cards swing up and swipe, a teal route to the park, stat chip |
| The brand, to 50 s | one line on what you do, one promise | a card rises (placeholder in the source) |
| Close, to 56 s | the number again and an instruction | camera orbits out, dusk, every window lights, the cutaway edge shows; the last frame holds |

## Make it (from this folder, e.g. `projects\my-film`)
```powershell
node vendor.mjs                                    # once, after `npm install` in the kit root: three.js into assets\vendor
$py = "..\..\.venv\Scripts\python.exe"
# write voice\lines.json (one phrase per line: id, text, gap, takes), then narrate it:
& $py ..\..\tools\narrate.py voice --voice <your voice id>        # voice\voice.wav + voice\timeline.json
cd film
node render.mjs stills 0 6.3 10.6 25 33                           # look first: writes ..\qa\f-<t>.png
node render.mjs cues                                              # ..\audio\cues.json for the mix
# make audio\music\bed.wav with the ace-music skill; run the beat-map skill on it -> audio\music\bed.beatmap.json
cd ..; & $py audio\mix.py                                         # voice + bed + foley -> audio\master.wav
cd film; node render.mjs video ..\renders\picture.mp4             # silent 60 fps picture; add "10 12.5" to render only those seconds
cd ..; & $py ..\..\tools\finish.py renders\picture.mp4 audio\master.wav FINAL\film.mp4
```
A full render of 56 s is 3,360 screenshots: run it alone on the machine (the kit's render-lock rule) and render long films in parts with the `t0 t1` arguments, then join them with ffmpeg.
**Needs:** a GPU with WebGL, `ffmpeg` on PATH. On Windows the renderer asks Chromium for Direct3D 11. **Sounds needed:** Kenney interface, impact and RPG audio, Mixkit swoosh and whoosh files (`sound/SOURCES.md`).

## Adapt it to a new topic, step by step
1. **Find one real statistic** and its source: a survey exhibit, a census table, a public dataset. Write the exact wording of the item, who was asked, and the date. The film may say only what the exhibit says (a multi-select list is not "most people prefer").
2. **Choose the three actions** the number supports, each a thing the viewer can do this week with what they already have. Advice, not promises: no results, no "best".
3. **Write the script** (hook with the number, advice as a pill, data, three steps with one supporting figure each, one line about you, repeat the number). 45 to 60 s. Put it in `voice/lines.json`, narrate it, keep `voice/timeline.json`.
4. **Fit the world to your niche** in `world.js`: the hero building, the shop, the park. For a restaurant: a corner with the venue and its competitors; for a gym: the block with the gym and its walking radius. Keep the seed for a stable map (`buildWorld(scene, seed)`) and the "no lettering" rule on shop signs.
5. **Write the camera.** In `film.js` set one `kIso` or `kPos` key per beat, with times from `timeline.json` (`wt("p07", 0.05)` is a point inside a phrase). Start with the keys only; render `stills` at each key.
6. **Replace the towers' data** (`TOW`: value, colour, x, start, end, cap time) and the text blocks, legend rows and chips. Keep one hero per frame.
7. **Replace the brand card** (`brandCard`): your logo square, one offer line, one promise, your address. Never a competitor's mark.
8. **Run `render.mjs cues`, build the mix, render a 2 s test, then the film.** Look at a contact sheet at one frame per second.

## Change it for a different niche
| Niche | World | Towers | Steps |
|---|---|---|---|
| Real estate (the example) | street of houses, shop, park, lake | a survey's top three factors | post the walk, street-level reel, carousel of places |
| Restaurants | a high street, the venue ringed | share of diners who check reviews, photos, menus | post the menu board, a walk-in reel, a map carousel |
| Gyms and clinics | a block with the site and a walking radius | what people said mattered when choosing | show the route from the station, the entrance, the neighbours |
| Cities and travel | districts instead of houses | visitors per season | one step per district |

## Known weak spots
- Motion is not proven by stills. Always render a 2 to 3 s range and look at it.
- The street dolly ends very close to the hero house; the last 2 s are mostly roof, tree and fence. Stop it earlier or pull back.
- The tilt-shift blur strips are CSS, so the very bottom of the map is soft by design.
- Foley files were picked by name and length, not auditioned. Swap any that sound off in `mix.py`.
- Screenshots can differ by a few grey levels between GPUs and drivers; do not compare frames byte for byte.
- The data belong to the original research (recent U.S. home buyers, one survey edition). Re-verify before reusing the example.
