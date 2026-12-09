# Clay stop-motion 3D

![preview](preview.jpg)

**When to use:** runaway growth and "tiny thing gets huge" stories: "Your house grows 1% a day". The warmest and most premium look here, and the slowest to render.

**How it works:** three.js. `engine/clay.js` sculpts clay materials, `sets.js` and `props.js` build the worlds, `anim.js` animates on twos like stop motion, and `studio.js` averages many exposures per frame for real depth of field and soft shadows.

## Make it
```powershell
$py = "..\..\.venv\Scripts\python.exe"
& $py ..\..\tools\fetch_geo.py; node scripts\mkgeo.mjs       # map data, once
& $py ..\..\tools\prep_voice.py take.mp3 voice\voice.wav
node engine\render.mjs --sheet 1.0 --name v1                 # look first
node engine\render.mjs --check                               # title layout
node engine\render.mjs --video renders\picture.mp4 --samples 36
& $py audio\build_audio.py audio\music\bed.wav
& $py ..\..\tools\finish.py renders\picture.mp4 audio\mix.wav FINAL\film.mp4
```
**Needs:** a real GPU (the renderer asks Chromium for Direct3D 11). Render long films in parts with `--from` / `--to` and join them with ffmpeg.

**Adapting:** keep `clay.js`, `studio.js`, `titles.js`, `anim.js`; write new sets and a new shot list in `film.js`. `scripts/math.mjs` is the habit to copy: every number on screen is computed and printed.

## Known weak spots
- Slow renders, and GPU driver differences can change the look slightly.
- Titles build letter by letter, so some stills catch half a word.
- Shot times are hard-coded to the original take.
