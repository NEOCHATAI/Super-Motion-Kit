# Brick stop-motion 3D

![preview](preview.jpg)

**When to use:** explainers and paradoxes you can *build*: "replace every brick, is it the same house?", "grow one block a day", cause-and-effect chains, small-thing-becomes-big stories. Nostalgic toy-brick stop-motion: glossy studded plastic, hand-moved poses, a tabletop that looks like a miniature.

**How it works:** three.js, rendered offline. `engine/bricks.js` makes the bricks (rounded plastic bodies with real studs, one cached geometry per size), a `BrickSet` that drops bricks in on twos and flies them between places, a block character with four faces, and **stud-mosaic lettering** (a 5 x 7 pixel font, one stud per pixel, any text). `engine/props.js` has a house, tree, flowers and road. `engine/studio.js` (shared with the clay style) averages many exposures per frame for real depth of field with a tiltable focus plane, so the set reads as a tabletop miniature, plus soft shadows. `engine/film.js` is the shot list; the demo tells the ship-of-Theseus paradox in 18.8 s.

## Make it
```powershell
node tools\vendor_libs.mjs                                  # once, after npm install: copies three.js into engine\vendor
cd styles\brick-stop-motion
node engine\render.mjs --stills 2,5,9,13,18 --samples 24     # look first (fast)
node engine\render.mjs --sheet 1.0 --name v1                 # contact sheet of the whole film
node engine\render.mjs --video qa\picture.mp4 --samples 28   # 60 fps, about 75 s for 19 s of film on a mid GPU
```
Then narration and sound as in every style: `tools\prep_voice.py` and `tools\word_timings.py` for the voice, `tools\make_sfx.py` / `tools\mix.py` for the mix, `tools\finish.py` for the last pass. `voice/words.json` is demo timing for the example script, not a recording.

**Needs:** a GPU (Chromium is asked for Direct3D 11 on Windows). Set `KIT_CHROME` if you want a specific Chrome.

## The look rules
1. **Bricks, always.** Everything on screen is made of bricks, or sits on a baseplate. Titles are stud mosaics (plates turned so the studs face the camera), never flat text.
2. **Hands, not curves.** Bricks and the person move on twos (12 poses a second). The camera is smooth.
3. **Build in, build out.** Things arrive by dropping in over five poses (high and tilted, two falling, a small bounce, seated) and leave by flying away. Replacing a thing is a leave plus an arrival.
4. **Miniature feel.** Shallow, tilted depth of field, soft shadows, a warm table and a pale blue backdrop. Keep the camera low and close for character moments, high and wide for the whole set.
5. **Few colours.** Primary red, blue, yellow, green, white, with grey for roads and roofs. One accent change tells the story (red house turns blue).
6. **One idea per shot,** each shot matching one line of the script. The block person reacts (think, smile, wow, worry) but never talks.

## Words and trademarks
This is **our own** brick system and a blocky character of our own design, not a copy of any toy company's figure. Do not use a toy company's name, logo, real figure designs or sets in titles, thumbnails or captions, and do not call the film by its brand name: say "brick stop-motion". The kit is not affiliated with or endorsed by any toy maker.

## Sound plan
Plastic is the sound: soft clicks and snaps on every brick seat, a clatter for a pile, a short whoosh when bricks fly, a tick per letter while a mosaic builds, a low thud for the big reveal. Music: a light, bouncy bed. Voice: friendly and clear.

## Adapting
Keep `bricks.js`, `studio.js`, `anim.js`; write a new shot list in `film.js` and new sets in `props.js` (a car, a bridge, a tower, a staircase are each a short list of bricks). Use `BrickSet.put(w, d, h, color, x, y, z, t0, { legs })` for everything; a `legs` entry moves a brick to a new place with an arc and a spin. `houseWalls()` returns plain specs so a film can swap, recolour or move each brick.

## Known weak spots
- Only one set (a house) and one character so far; new sets are hand-built brick lists.
- The character is stiff: arms and legs swing from joints, no bending.
- Hundreds of bricks at 28 exposures per frame is fine, thousands needs instancing.
- Shot times are tied to the demo script; when the voice changes, move the times.
- Windows glass is a flat translucent block.
