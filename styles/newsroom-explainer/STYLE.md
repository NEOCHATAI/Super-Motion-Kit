# Newsroom explainer

![preview](preview.jpg)

The preview uses drawn placeholder pictures and a placeholder logo. Photo sources are in [CREDITS.md](CREDITS.md).

**When to use:** "3 mistakes and the fix" lessons for a niche audience (middle of the funnel). The example teaches people who post property listings; the layout suits any "what to do on social" lesson.

**How it works:** `hf/build.mjs` writes a HyperFrames composition from `hf/timeline.json`: broadsheet paper, headline slams, a phone with a sample post, highlighter, torn quote card. `voice/lines.json` is the phrase-by-phrase script for the local narrator.

## Make it
```powershell
$py = "..\..\.venv\Scripts\python.exe"
& $py prepare_assets.py                                      # or --placeholders
& $py ..\..\tools\narrate.py voice --voice <your voice id>   # writes voice\voice.wav + timeline.json
& $py ..\..\tools\word_timings.py voice\voice.wav voice\words.json
& $py ..\..\tools\make_timeline.py voice\words.json voice\timeline.json hf\timeline.json
cd hf; node build.mjs; node ..\..\..\tools\text_bounds.mjs .
npx --yes hyperframes@0.10.23 render -o ../renders/picture.mp4 --fps 60 --quality delivery
cd ..; & $py audio\build_audio.py audio\music\bed.wav
& $py ..\..\tools\finish.py renders\picture.mp4 audio\mix.wav FINAL\film.mp4
```
With an ElevenLabs narrator instead, use `prep_voice.py`, `word_timings.py` and `make_timeline.py` and rename the line ids in `build.mjs`.

**Sounds needed:** Kenney packs, two OpenGameArt packs and some Mixkit effects (see `sound/SOURCES.md`).

## Known weak spots
- The same paper layout all the way through; movement is modest.
- Mixkit sounds have their own licence (free to use in your films, not to redistribute).
- The quote card names a real person and date: verify any quote at its source before you publish.
