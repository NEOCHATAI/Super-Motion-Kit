# Flat 2D globe and maps

![preview](preview.jpg)

**When to use:** scale thought experiments and geography: "What if all 8 billion people lived in one city?"

**How it works:** `hf/assets/lib/world.js` draws the globe, maps, crowds and towers on a canvas as a pure function of time (d3-geo projections over Natural Earth data). `hf/compositions/type.html` holds the headlines. HyperFrames renders it. The look is described in [design/PALETTE.md](design/PALETTE.md).

## Make it
```powershell
$py = "..\..\.venv\Scripts\python.exe"
& $py ..\..\tools\fetch_geo.py; node build\mkgeo.mjs        # map data, once
& $py ..\..\tools\prep_voice.py take.mp3 voice\voice.wav
& $py ..\..\tools\word_timings.py voice\voice.wav voice\words.json
cd hf; npx --yes hyperframes@0.10.23 render -o ../renders/picture.mp4 --fps 60 --quality delivery
cd ..; & $py audio\build_audio.py                            # needs audio\music\bed.wav
& $py ..\..\tools\finish.py renders\picture.mp4 audio\mix.wav FINAL\film.mp4
```
**Sounds needed:** Kenney interface, impact, UI, digital and jingle packs.

**Adapting:** all times in `world.js`, `type.html` and `build_audio.py` are seconds on the original voice take. For a new script, give Claude your `words.json` and have it re-cue all three. The map states picked out are in `build/mkgeo.mjs`.

## Known weak spots
- Timing is hard-coded, so a new voice take means a re-cue.
- The small source lines are hard to read on a phone.
- A big slammed place name can run past the frame edges for a moment.
- Numbers on screen come from the original research: re-verify before publishing.
