# Swiss poster

![preview](preview.jpg)

The preview uses drawn placeholder pictures in the photo slots. The original used licensed photos (see [CREDITS.md](CREDITS.md)).

**When to use:** "too good to be true, here are the catches": rules, numbers and conditions, laid out clearly.

**How it works:** `hf/build.mjs` writes one `index.html` where every frame is a pure function of time (`runtime.js`, `renderAt(t)`). A grid, flat colour, big Inter type, duotone photos. Cue times are the `Q` table at the top of `build.mjs`; wipes follow the beats in `audio/beats.json`.

## Make it
```powershell
$py = "..\..\.venv\Scripts\python.exe"
& $py prepare_assets.py                                      # or --placeholders
& $py ..\..\tools\prep_voice.py take.mp3 voice\voice.wav
& $py ..\..\tools\word_timings.py voice\voice.wav voice\words.json
# make audio\music\bed.wav (ace-music), then run the beat-map skill on it
cd hf; node build.mjs; npx --yes hyperframes@0.10.25 render -o ../renders/picture.mp4 --fps 60 --quality delivery
cd ..; node qa\measure.mjs                                   # true ink boxes of every text
& $py audio\bed.py; & $py audio\mix.py
& $py ..\..\tools\finish.py renders\picture.mp4 audio\master.wav FINAL\film.mp4
```
**Sounds needed:** Kenney interface, impact and RPG packs.

**Adapting:** replace the `Q` cue table from your `words.json`, then rewrite the scene blocks.

## Known weak spots
- Two hand-set time tables (`Q` and the cues in `mix.py`).
- `qa/measure.mjs` has its own list of times to check; update it with your film.
- Rules and figures belong to the original research and go out of date. Re-verify.
