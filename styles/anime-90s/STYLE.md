# 90s cel anime

![preview](preview.jpg)

**When to use:** an emotional or comic story with one lead character: "What if nobody could see your house unless someone shared it?"

**How it works:** canvas drawing in code. `style-lab/cel.js` is the cel-shading kit, `bg.js` paints skies and streets, `hollis.js` and `cast.js` are characters, `fx.js` has speed lines, glints, impact frames and film weave, `film.js` is the shot list.

## Make it
```powershell
$py = "..\..\.venv\Scripts\python.exe"
& $py ..\..\tools\prep_voice.py take.mp3 voice\voice.wav
& $py ..\..\tools\word_timings.py voice\voice.wav audio\words.json
cd style-lab; node render-film.mjs --sheet 1.0
node render-film.mjs --video ../renders/picture.mp4
cd ..\audio; & "..\..\..\.venv\Scripts\python.exe" make_sfx.py; & "..\..\..\.venv\Scripts\python.exe" mix.py   # needs music\bed.wav
cd ..; & $py ..\..\tools\finish.py renders\picture.mp4 audio\mix.wav FINAL\film.mp4
```
`audio/loop_steady.py` turns a bed with a thin intro or dips into a steady loop.

## Known weak spots
- Characters move stiffly compared with real anime; check hands, hair and seated poses for clipping.
- `mix.py` has cue times and one voice-echo effect cut at fixed seconds of the original take.
- The biggest amount of hand-written drawing code of any style here.
