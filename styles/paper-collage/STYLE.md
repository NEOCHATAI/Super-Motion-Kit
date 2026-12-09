# Paper collage explainer

![preview](preview.jpg)

The preview uses drawn placeholder houses. The original film used licensed photos (see [CREDITS.md](CREDITS.md)).

**When to use:** a surprising true story told with evidence: "In this country your house is worth zero". Works when real photos exist for every beat.

**How it works:** `hf/build.mjs` writes a HyperFrames composition (one HTML file per scene) from `hf/timeline.json`. Every visual is cued to a spoken word with `W(line, word)`. Each scene also logs its hits to `hf/hits.json`, and the audio script puts a sound on every one. Paper, cardboard and grain textures are drawn in code.

## Make it (from your copy of this folder, e.g. `projects\my-film`)
```powershell
$py = "..\..\.venv\Scripts\python.exe"
& $py prepare_assets.py                 # or --placeholders while you design
& $py ..\..\tools\prep_voice.py take.mp3 voice\voice.wav
& $py ..\..\tools\word_timings.py voice\voice.wav voice\words.json
& $py ..\..\tools\make_timeline.py voice\words.json script-example.txt hf\timeline.json
cd hf; node build.mjs; node ..\..\..\tools\text_bounds.mjs .
npx --yes hyperframes@0.10.23 render -o ../renders/picture.mp4 --fps 60 --quality delivery
cd ..; & $py audio\build_audio.py audio\music\bed.wav
& $py ..\..\tools\finish.py renders\picture.mp4 audio\mix.wav FINAL\film.mp4
& $py ..\..\tools\check_delivery.py FINAL\film.mp4 --voice voice\voice.wav
```
**Sounds needed:** Kenney interface, impact and RPG packs (see `sound/SOURCES.md`).

**Adapting:** the scenes are hand-laid out in `build.mjs`. For a new topic, have Claude rewrite the scene blocks and keep the helpers (stickers, torn paper, starbursts, highlighter, arrows, camera push).

## Known weak spots
- It lives or dies on the photos. Automatic cut-outs of buildings are often ragged: tune them with `tools/cutout.py --rect/--points` and look at every one.
- Scene code is long and specific to its script; there is no template layer.
- A couple of beats are quite empty (one card alone on paper). Fill them when you adapt.
