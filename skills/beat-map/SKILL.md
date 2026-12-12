---
name: beat-map
description: Read a song with librosa and get the cut grid for a motion graphic or edit - true tempo, beats, downbeats (bar starts), accent onsets, loudness per bar, drops, breaks and section changes - as JSON plus a short summary. Use before cutting any video to music, picking where a film should start (the drop) and end (a break), placing hits and sound effects on real transients, or checking a track's BPM, even when the user only says "cut it to the beat" or "where's the drop".
---

# beat-map (librosa)

One command, on any audio or video file:

```
<workspace>/.venv/Scripts/python.exe (macOS and Linux: .venv/bin/python) <this skill folder>/scripts/beatmap.py <song> [--bpm-hint 130] [--out x.beatmap.json]
```

`install.ps1` creates that `.venv` with librosa in it.

It writes `<song>.beatmap.json` next to the song (or `--out`) and prints tempo, bar length, the first downbeat, drops, quiet bars and section starts.

## How to use the result
- **Grid:** `bar` and `first_downbeat` give `b(n) = first_downbeat + n * bar`. Snap every cut to `downbeats`, every hit to `beats`, small accents to `onsets`.
- **Where to start the film:** 1–2 bars before a `drop` with `loud_bars_after` ≥ 6, so the hook lands on the drop inside the first 2 s. Never open on a long intro.
- **Where to end:** on a `breaks` bar or a `sections` boundary, so the end card sits on a natural change.
- **BPM sanity:** if the tracker halves or doubles the tempo, rerun with `--bpm-hint`. When the launch-film skill's `fit-tempo.mjs` is in play, compare: the two should agree within ~0.2 BPM; trust whichever lines up with the kick on a waveform.
- Sound effects go on `beats`/`onsets` that also carry a visual hit, never on their own.
