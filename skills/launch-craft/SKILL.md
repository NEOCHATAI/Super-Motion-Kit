---
name: launch-craft
description: Craft and QA layer for LAUNCH films, clean brand films, product and feature reveals and BOFU films (not TOFU or MOFU). Adds exact word timing (WhisperX), a measured quality check on the finished MP4 (cut-to-sound sync, motion level, empty frames, end hold, loudness) and a brand capture of a site, using the motionmaxxing repo as a reference library. Use next to launch-film and hyperframes whenever the film is a launch, brand, product or BOFU piece, or when asked to check or grade a finished film.
---

# launch-craft

A layer on top of `launch-film` and `hyperframes`; it does not replace them. Rendering stays HyperFrames. Taste stays `launch-film` (slammed type, hits on beats, bounce) and the funnel rules in `PLAYBOOK.md`. It adds three tools and a reading list. Not for TOFU or MOFU films.

Third-party code lives read-only in `third_party/` (fetched by `install.ps1`, pinned in `skills.lock.json`, group "extras"): `motionmaxxing` (Apache-2.0, bundles GSAP under the GreenSock no-charge licence), `cinetic` (MIT), `reanimate` (MIT). Read code before running it. Never run their installers; this skill uses only the scripts named below. Use the kit's Python (`.venv`), which is enough because the gate scripts use only the standard library and ffmpeg. The node tools need Chrome: set `CHROME_PATH` to your Chrome (`KIT_CHROME` in `kit.config.json`).

## 1. Exact word timing
```bash
python skills/launch-craft/scripts/wx_words.py <voice.wav> <out/words.json>
```
Needs WhisperX once: `uv venv .venv-whisperx --python 3.12` then `uv pip install --python .venv-whisperx/Scripts/python.exe whisperx` (about 3 GB with PyTorch, CPU is enough). Use it for every cue that must land on a spoken word. In our own check it caught a bang that sat half a second before its word because the older word timings were wrong.

## 2. Measured check of the finished MP4 (always, before delivering)
```bash
python third_party/motionmaxxing/scripts/look.py <film.mp4> --out <dir>/look --expect <planned seconds> --expect-audio
```
It writes a contact sheet and reports cuts, frozen stretches, end hold, loudness, how many cuts land on a sound onset (and which are 80 to 300 ms off, which reads late or early), gates G0 render exists, G2 no empty frame, G3 end hold under 1.4 s and final shot under 25 % of the film, and motion level (human-made films: median 6.8, IQR 4.4 to 9.8 on a 0 to 255 scale). Read the sheet yourself for "is the proof readable" and "one hero per frame". Quote the numbers in the film's report.
Its `lint.mjs` (page-chrome check) reads a page's own DOM and does not see HyperFrames sub-compositions, so a pass on a HyperFrames film means nothing. Skip it for them.

## 3. Capture a brand's look from its site (clean brand films, BOFU for a client)
```bash
node third_party/motionmaxxing/scripts/brand.mjs <url> <outDir>          # BRAND.md, board.png, colours with roles, fonts, logo, screenshots
node third_party/motionmaxxing/scripts/fetch_logo.mjs "<brand name>" <domain> --out <outDir>/logo
```
Look at `board.png` before trusting the colour roles. Only capture sites you have the right to use for the film; keep a client's logos and photos out of any public repository.

## 4. Reading list before writing the direction
In `third_party/motionmaxxing/`: `references/judgment.md`, `idea.md`, `slop.md`, `motion.md` with `library/moments.jsonl` (timing measured from 53 professional moments), `sound-sync.md`, `ui-demo.md`, and the "Never ship" and "Craft laws" parts of `SKILL.md`. Where it disagrees with the film's owner or with `launch-film` taste, the owner wins: treat it as a checklist of questions ("what would a competitor's version of this film be?"), not law. Strongest ideas: every beat buys one belief; show it, then say it; cut on motion, not rest; entries decelerate from oversize and exits accelerate; no dead frame; one world per film; end once and smaller.
Also in `third_party/`, for ideas only: `cinetic` (a motion library built on Remotion) and `reanimate` (recreate a reference animation and diff it).
