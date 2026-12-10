# Cartoon 3D world

![preview](preview.jpg)

![loop](preview.webp)

**When to use:** "what if" and paradox stories where one number keeps multiplying: "every like sends one real person to your open house", a million of them, a street to the horizon. Flat bean-head cartoon people standing in a painted 3D world, so a crowd of 40,000 costs the same as a crowd of 4. Top of the funnel: it entertains first and the lesson is a quiet line near the end. Not for tips, screens or product shots.

**How it works:** three.js inside Remotion (React). The look (ink outlines, two-tone shading, lens blur, grade, the pen that draws the characters) comes from the third-party `cartoon-3d-short` skill ([mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts), MIT, pinned in `skills.lock.json`). **Nothing of that skill is stored here.** This folder holds only our own code, and `setup.mjs` fetches the rest from the installed skill.

| Ours (in this folder) | What it does |
|---|---|
| `src/videos/openhouse/crowd.ts` | The instanced crowd: every distinct person is drawn once into a texture atlas (two poses), then one `InstancedMesh` per crowd. Per person only position, scale and 4 numbers; the vertex shader does the yaw-to-camera, the pose swap (walk or cheer), hop, lean and squash. 2 triangles each, 1 draw call per crowd, `setCount(n)` makes it grow, `setHole` / `setBox` / `setCull` keep the crowd off props, off the stage and out of the lens |
| `src/videos/openhouse/scene.ts` | `OpenWorld`: sky, hills, street, houses, sign, stage, cars, gift table, cart, the cards drawn with the same light as the skill's world, and `hero()` for the few close characters |
| `src/videos/openhouse/particles.ts` | Hearts and confetti as point sprites |
| `src/videos/openhouse/Film.tsx` | The film: cue table, camera keys, the counts that ride the likes, hero characters, the post chain, the on-screen counter and icons |
| `src/videos/openhouse/Design.tsx` | "Phase 1" style frames and the crowd benchmark, one still per view |
| `setup.mjs` | Copies 12 modules from the skill into `src/videos/openhouse/skill/` (git-ignored) and adds two held props (a coffee cup, a house key, about 20 lines) to `toon.ts` |

| From the skill (fetched by `setup.mjs`) | Used for |
|---|---|
| `toon.ts` | The `Pen` canvas API and `bodyFront()`: bean head, stick limbs, plum ink, 14 faces |
| `ink.ts`, `lensblur.ts`, `grade.ts` | The post chain: world ink, depth of field, colour grade |
| `shade.ts`, `cardshade.ts`, `lights.ts` | Two-tone shading, cards lit by the scene sun, the `day` and `golden` presets |
| `paint.ts`, `build.ts` | Painted canvas textures (grass, cobbles, roofs), house builder, box and quad helpers |
| `cast.ts` | `Pool` and `Actor`: single hero cards |
| `story.ts`, `world.ts` | Only because other modules import them; the skill's own bridge film is not used |

The skill's own workflow (`SKILL.md`: facts, script, shot plan, look-match loop, sandboxes per owner) still applies; this style is a second film built on it, with crowds. **Never copy its `references/frames`**: they are another creator's videos, study only. The characters here are drawn by the skill's pen, they are not anyone else's characters.

## Make it
```powershell
$py = "..\..\.venv\Scripts\python.exe"
node setup.mjs                          # once: fetch the look from the installed skill (run install-skills.ps1 first)
npm install                             # pinned: Remotion 4.0.250, three 0.169
npm run check                           # tsc must be clean
node scripts\design-stills.mjs design hook:0,one:0,party:0,concert:0,jam:0,back:0 0.5    # style frames, look before anything else
& $py ..\..\tools\prep_voice.py take.mp3 voice\voice.wav
& $py ..\..\tools\word_timings.py voice\voice.wav voice\words.json
# copy the word times into CUE in src\videos\openhouse\Film.tsx, then:
node scripts\film-stills.mjs qa\stills 0,8,20,34,50 0.5                                   # shots at chosen seconds
node scripts\render.mjs renders\picture.mp4                                              # whole film, or: ... 0 74 for 2.5 s
# ace-music a bed, see audio\music\PROMPT.txt (a constant bed needs no beat map)
& $py audio\mix.py audio\music\bed.wav
& $py ..\..\tools\finish.py renders\picture.mp4 audio\master.wav FINAL\film.mp4
```
**Needs:** a real GPU (Chrome with ANGLE; the crowd and the lens blur do not run on software GL), Node 18+, Chrome (`KIT_CHROME`, or Remotion downloads its own). Bundles are big: set `KIT_REMOTION_TMP` to a folder on a large drive (default `.cache/remotion-tmp`); Remotion never deletes them. Remotion needs a licence above three people: https://www.remotion.dev/license . Sounds: Kenney impact, interface and RPG packs, the Owlish effects pack (folders `Human`, `Impacts`, `Ambience`) and Mixkit impacts, risers, whooshes, pops, bells (`sound/SOURCES.md`).
**Measured on the example:** 1080x1920, 30 fps, 53.6 s = 1,608 frames, 478 s to render on one GPU PC with concurrency 2. A 2.5 s smoke render (frames 0 to 74, the 15,000-person hook) took 16 s plus about 40 s to bundle. Crowd cost, same camera, 100 / 1,000 / 10,000 / 50,000 / 200,000 people: scene pass 1.0 to 1.7 ms, 47 draw calls at every count (the crowd is 2 of them), triangles 56k to 856k.

## Look rules
- **Flat people, painted world.** Characters are flat cards with a plum ink outline (#241726) on a camera-facing billboard; the world is lit 3D with black world ink (#030303, 3 to 5 px at 1080 wide). Never outline a card with world ink: cards live on the `NOINK` layer.
- **Bean head, stick limbs, ink-dot hands**, about 3.5 head-heights, no blush, no eye highlights. Variety comes from outfit x skin x hair x cap x face (`person(v)` in `crowd.ts`), not from new shapes.
- **One hero in yellow.** The only yellow jacket in the film is the character the story is about. He is in every escalation shot somewhere and is never lost in the twist. Pick one hero colour that nothing else uses.
- **Colour and light:** `day` preset for the whole story, `golden` (low backlit sun, violet shadows, peach fog) only for the quiet ending. Saturated sky, fog equals horizon colour, bloom only on HDR emissives (threshold 1.0).
- **Depth of field on about a third of the time:** close-ups 4 to 7 px (`cInf` per shot, focus on the face), wide and aerial shots 0. A near crowd is blurred at the foot of the frame so heads do not read as noise.
- **The counter is the clock.** A white pill with a heart and a tabular number sits at y 320 of 1920, rolls on a log scale between milestones, pops 14% on each milestone, and carries a one-line tag under it (the true comparison). Nothing else is on screen apart from three lesson icons.
- **Safe zone:** the pill, tags and icons stay in x 110 to 970, y 300 to 1250; the lower half is always full of picture.
- **No logos, no real stage, no real stadium drawn.** Real venues are named by the voice only.

## Motion grammar
- **Cuts on words, glides everywhere else.** Hard cuts on big jumps; inside a shot the camera moves between keys with a smootherstep (`sm`), and every hold creeps (position changes 1 to 3 m or fov 1 to 4 degrees over the hold). No static hold.
- **Impact kicks:** on each bang the field of view is punched by 2.4 degrees and decays as `exp(-14 t) cos(38 t)` (about 0.25 s), plus a white flash of 0.1 to 0.13 s.
- **The crowd is a count, not a cast.** Growth is `setCount(n)` over 0.9 to 1.8 s with `sm()`, people fill outwards from the house (the positions are sorted by distance, so the first n are the nearest). The rewind drains the same count with `(1 - easeOut)^2` while the crowd's own clock runs backwards at 5x (`animT`).
- **Freezes:** when the crowd should go still (the "Unluckily" snap), its clock is frozen (`FROZEN` table) and its pose set switches from `cheer` to `idle`.
- **Springs on landings:** `spring(u) = 1 - exp(-6u) cos(9.5u)` (about 12% overshoot) for the stage rising, the gift table, the pill for the one buyer, the lesson icons. Overshoot on scale and position only, never on opacity.
- **Every visual reaction lands 0 to 3 frames before its word.** All cue times are in one `CUE` table (seconds, from `voice/words.json`); the sound mix uses the same numbers.
- **Counts of what is on screen at the same time:** 15,000 (hook), 100 (party), 10,000 (concert), 40,000 (100,000 shot), 48,000 plus 1,000 cars (the million), 40,000 plus one hero (the twist). The numbers on screen are the story's numbers; the instance counts only have to look right.

## Sound plan
- **Voice:** narrator at 1.1x, levelled, never ridden down (`tools/prep_voice.py`). One take, one narrator.
- **Bed:** one ACE-Step instrumental, steady from the first bar, no breakdown, no stops, one static gain 19 dB under the voice from frame 0 to the last frame. Prompt and settings: `audio/music/PROMPT.txt`.
- **Foley, recorded only:** 114 cues in the example (`audio/mix.py`). Crowds are built from real clamour and clap recordings at random pitches (`crowd()`): a murmur under the hook, a cheer under each milestone, a gasp and crickets after "Unluckily". Pops and sparkles on counter beats, a reversed whoosh on the rewind, footsteps, a sip, a bell.
- **Roll, hold, snap, bang:** one riser rolling into the 100,000 shot; one hold (0.7 s with only the bed) before the first bang; small sounds for small things; three bangs at most (the million, the one buyer, a soft bell at the end), each earned by the hold or the riser.
- **Master** to -16 LUFS, true peak at or below -1 dBTP, 4x-oversampled limiter (built into `mix.py`). The example measured -16.1 LUFS, 2.3 LU range, -1.9 dBTP.
- Sound is cued to the same `CUE` numbers as the picture. If you retime the picture you must re-run `mix.py`.

## Beat formula (paradox, 50 to 55 s, about 130 spoken words)
| Beat | Time in the example | What it is |
|---|---|---|
| Hook | 0 to 5.8 s | The impossible rule plus the stakes in one sentence, and frame 0 already shows the end state (counter at its maximum, a packed street): "On this planet, every like on a house post sends one real person to the open house. Yours just hit a million." |
| Rewind | 6.6 to 7.7 s | "Let's rewind." The crowd drains backwards to one |
| Tiny start | 7.8 to 11.5 s | One like, one person, one prop (a coffee). A character you can love in three seconds |
| Escalation x4 | 11.6 to 34.9 s | 100, 10,000, 100,000, 1,000,000. Each milestone says what the number equals, each comparison sillier and each true: a wedding (115 guests), a sold-out amphitheatre (9,525 seats), nearly a full stadium (107,601), more than nine of them. The biggest laugh is last |
| Hold and bang | 28.25 to 28.94 s | Empty space, then the biggest number |
| Luckily / Unluckily | 34.9 to 40.4 s | "Luckily, a million people loved it. Unluckily... exactly ONE wanted to buy." The crowd freezes; every face turns to the one hero |
| Lesson | 40.4 to 47.3 s | Three short clauses, three icons: "A like takes a thumb. A visit takes an afternoon. A yes... takes a reason." An opinion, never a statistic |
| Callback twist | 47.3 to 53.6 s | The first man, way back there, coffee cold, still waiting. End on a hold, one soft bell, no bang |

Words per second: 2.59 (132 words at 1.1x). Hook formula: the rule + the stakes + frame 0 shows it.

## The example's numbers (re-check every one before you post)
| On screen / said | Value | Source |
|---|---|---|
| "about one wedding" | 115 guests, average US wedding 2023 | The Knot Real Weddings Study 2023, press release 14 Feb 2024 |
| "a sold-out Red Rocks" | 9,525 seats | Denver Arts & Venues, the operator |
| "nearly a full Michigan Stadium" | 107,601 seats (since Aug 2015) | University of Michigan announcement, reported by CBS Detroit; confirm on the university's own page |
| "more than nine stadiums" | 1,000,000 / 107,601 = 9.29 | arithmetic |
| The rule, the crowds, the jam, "exactly one wanted to buy" | none | invented; the voice says "on this planet" and the caption says it is made up |

## Pitfalls we hit
- The 100,000 and 1,000,000 shots are carpets of heads and read as noise at phone size. Fix: blur the near foot of the frame, add fog, keep one recognisable hero or prop in frame, and cut away quickly.
- No stadium-roar recording was available, so the crowd reads as a crowd, not as a stadium. Collect two real roar recordings before you plan a 100,000 shot.
- Cars are plain boxes; fine at 2 s, not at 6 s.
- Every Remotion bundle copies `public/` into the temp folder and never deletes it. Point `KIT_REMOTION_TMP` at a big drive and clear it when a film is finished.
- Ink must be its own pass before the lens blur (ink inside the blur pass gets overwritten). Pixel-sized post parameters scale with output height / 1920, so test stills at 0.5 look the same as the final.
- Remotion writes a silent audio track: mux with `-map 0:v:0 -map 1:a:0` (`tools/finish.py` does).
- Canvas text (the sign, the gift table) is drawn once. The font (Archivo Black, OFL, `public/fonts/`) is loaded before the scene is built (`useWorldFonts`); without that you get a fallback font and no error.
- No film grain: it quadrupled the file size and turns to mush on upload.
- The master is large (304 MB). Post the share encode (about 29 MB).
- Nobody has listened to the mix yet; check the crowd layers and the bed by ear.

## Adapting to a new topic, step by step
1. **Find one multiplying rule.** "Every X does Y to Z", where Y is physical and visible, the start is tiny and the end is absurd: "every share sends a car to your showroom", "every rep grows your bicep 1% per second". Write the hook sentence, then the four milestones and a true comparison for each (with a source, PLAYBOOK section 8).
2. **Script** (`script-example.txt` shows the shape): hook, rewind, tiny start, four escalations, Luckily / Unluckily, lesson, callback. 120 to 135 spoken words. Say "on this planet" or "what if" so it reads as fiction.
3. **Voice** (one take), `prep_voice.py`, `word_timings.py`.
4. **Style frames first.** Edit `VIEWS` in `Design.tsx` for your world and run `design-stills.mjs`. Look at them beside a reference before animating anything.
5. **World.** Replace the street in `OpenWorld` (`scene.ts`): the hero building, the sign, the stage, the props that get squashed or appear. Keep `crowdAt`, `cars`, `row`, `hero`, `rig` as they are.
6. **People.** Change the palettes in `crowd.ts` (`JACKETS`, `PANTS`, `HAIRS`) for your niche's look; add a held prop in `setup.mjs` if the hero needs one (it patches `toon.ts` for you).
7. **Cue table.** Put your word times into `CUE`, then rebuild the four tables that depend on it: `SHOTS` (camera keys), `mobCount` (how many people), `likesAt` (the counter) and `TAGS`.
8. **Hero shots.** Rewrite the `if (S.name === ...)` blocks in `FilmScene`: which hero card is on screen in which shot, with which face (`Expr`) and prop.
9. **Stills at 12 chosen seconds** (`film-stills.mjs ... 0.5`), a contact sheet, fix, repeat twice.
10. **Render, bed, mix** (`mix.py` cue list is the sound twin of `CUE`), `finish.py`, `check_delivery.py`.

## What to change for another niche
| Niche | Rule | Crowd | Milestones that are true and silly |
|---|---|---|---|
| Real estate (the example) | every like sends one person to the open house | neighbours, a hero in yellow with a coffee | wedding, amphitheatre, stadium |
| Cars | every share sends one car to the showroom | cars and drivers; cars become the instances (`cars()` already makes 1,000) | a parking lot, a mall, an airport apron |
| Fitness | your bicep grows 8 times a second | one character that scales; the crowd is cheering gym-goers | a door frame, a bus, a stadium screen |
| Food | every review sends one hungry person | queue to the horizon | a school canteen, a festival, a city |
Swap the world, the outfits and the props; keep the post chain, the crowd shader and the camera grammar.

## Known weak spots
- `Film.tsx` is one long file with the example's story in it. The cue table, `SHOTS`, `mobCount`, `likesAt` and the hero blocks are all film-specific.
- `setup.mjs` patches `toon.ts` by exact text; if the skill changes, it stops with a clear message and you adjust the four patterns.
- The three.js and Remotion versions are pinned to what the skill used. Do not bump them in the middle of a film.
