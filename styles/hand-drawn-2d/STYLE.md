# Hand-drawn 2D

![preview](preview.jpg)

**When to use:** a What-If with characters: "What if every house had to tell the truth?" Comedy that needs faces and reactions.

**How it works:** everything is drawn on a canvas in code. `style-lab/ink.js` makes wobbling "boiling" ink lines, `characters*.js` are the cast, `film.js` is the shot list and `frame(ctx, t)` draws any moment. `render-film.mjs` grabs frames with a headless browser and pipes them to ffmpeg.

## Make it
```powershell
$py = "..\..\.venv\Scripts\python.exe"
& $py ..\..\tools\prep_voice.py take.mp3 voice\voice.wav
& $py ..\..\tools\word_timings.py voice\voice.wav audio\words.json
cd style-lab; node render-film.mjs --sheet 1.0               # look first
node render-film.mjs --scan                                  # text overlap scan
node render-film.mjs --video ../renders/picture.mp4
cd ..\audio; & "..\..\..\.venv\Scripts\python.exe" ..\..\..\tools\make_sfx.py sfx; node mix.mjs   # needs music\bed.wav
cd ..; & $py ..\..\tools\finish.py renders\picture.mp4 audio\mix.wav FINAL\film.mp4
```
**Sounds needed:** Kenney packs (names are listed in `audio/cues.txt`).

**Adapting:** reuse `ink.js` and the character helpers; write a new `film.js` shot list.

## Known weak spots
- Shot times in `film.js` and `cues.txt` are tied to the original voice take.
- Interior shots are plain compared with the street shots.
- Every new character is new drawing code.
