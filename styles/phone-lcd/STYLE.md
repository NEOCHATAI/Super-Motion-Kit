# Old-phone LCD

![preview](preview.jpg)

![loop](preview.webp)

A two-colour phone screen from the early 2000s: chunky pixels, a visible grid, slow pixels that leave a faint trail. The whole frame is the screen. Everything in the preview is drawn in code.

**When to use:** stories told as text messages ("your listing texted you", "your inbox from 10 years ago"), countdowns over days, anything where an object or a place gets a voice. It also works as a **filter** over footage for a short nostalgic cutaway. Not for small print, faces that must be recognised, or photo detail: the screen destroys it.

## Make it
```powershell
$py = "..\..\.venv\Scripts\python.exe"
& $py demo.py                                   # renders\picture.mp4 (silent) + audio\cues.txt
# make a bed with ace-music (lo-fi or a simple beat), then:
& $py ..\..\tools\mix.py --bed audio\bed.wav --cues audio\cues.txt --seconds 13 --out audio\mix.wav
& $py ..\..\tools\finish.py renders\picture.mp4 audio\mix.wav FINAL\film.mp4
```
The filter on any clip (keeps its audio):
```powershell
& $py lcd.py clip.mp4 clip-lcd.mp4 --cell 6 --dither 0.1
```
**Needs:** numpy and ffmpeg. No GPU, no browser, no font files. **Sounds needed:** the Kenney interface pack (`sound/SOURCES.md`).

## Look rules
- **Two colours only:** ink `#17283A`, screen `#5E9C82`. No greys: shade with checkerboards or ordered dither.
- **Grid:** draw on 180 x 320; each pixel becomes a 6 px block with a 1 px darker gap and a light vignette.
- **Screen rate 12 fps**, file at 30. Pixels fade more slowly than they light (ghost 0.28).
- **Type:** the 5 x 7 bitmap font in `lcd.py`. Scale 2 is reading text (12 letters a line at most), 3 to 5 for hooks and punchlines. Add glyphs to `GLYPHS` as needed.
- **Phone furniture:** status bar on top, one soft key at the bottom (READ, REPLY, SEND). Signal bars and battery can carry meaning (who can hear you, how much hope is left).
- **Picture and text together:** a character or a scene in the lower half while the message types above it. A screen of text alone is a slideshow.
- **Safe zone:** reading text between grid rows 50 and 208 (y 300 to 1250).

## Motion grammar
- Messages type themselves (about 26 to 30 letters a second) with a block cursor; hold at least a second after the last letter.
- Characters never sit still: blink, look around, bob on the beat, clouds drift, people walk by.
- Changes of scene are a 3-frame line wipe; a hard cut for calls and punchlines.
- One or two special screens break the rhythm: a snake game, an incoming call that shakes the whole screen, a warning popup, a scrolling menu.
- Cut scene starts to the beat of the bed.

## Sound plan
Recorded sounds only: a vibrate or ring for a new message, one key click every third letter, small pops and ticks for popups and menu rows, one real hit at most, and one hold (bed almost silent) before the biggest moment. One steady bed: lo-fi or a plain beat, not chiptune bleeps. Master at -16 LUFS.

## Rules
- Draw your own phone. **Do not use a phone maker's name, logo, ringtone or model design** in the film, title or caption; call it an old phone or phone LCD.
- Made-up addresses, names and scores only. A story is a story: say so in the caption.
- Footage run through the filter keeps its own rights: credit and licence it as you would unfiltered.

## Known weak spots
- The demo is a 13 s taste; a 45 s story needs its own scenes and character.
- The filter picks one threshold per frame, so busy or low-contrast footage turns to mud. Use big subjects on plain grounds, or `--dither`.
- Built and checked on Windows; nothing in it is Windows-specific, but it has not been run on a Mac.
