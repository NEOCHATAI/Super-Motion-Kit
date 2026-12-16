# Changelog

## v3.4.0 (2026-12-16)
- **New style: [`phone-lcd`](styles/phone-lcd/STYLE.md).** A two-colour old-phone screen: stories told as text messages, drawn in code with its own 5 x 7 bitmap font (no font files), plus `lcd.py`, which runs any clip through the same look and keeps its audio. The demo ("Your plant texted you") writes its own cue list for `tools/mix.py`.
- `docs/REFERENCES.md`: where to get free display fonts and collage textures, with the licence limits that matter (nothing from those sites is stored in this repository).

## v3.3.2 (2026-12-15)
- **Brick stop-motion sound is all recorded now.** `audio/prep_sfx.py` cuts the snaps, a plastic rattle and the one-shots out of the recorded packs (no code-made effects); the music guidance changed from toy-box to grown-up (lo-fi jazz or a simple intriguing groove). The sound rules in `sound/SOUND-DESIGN.md` and `CLAUDE.md` now say the same for every style: recorded sounds in a finished film, code-made ones only as placeholders; music is a style, not a mood.

## v3.3.1 (2026-12-15)
- **Brick stop-motion now has sound design.** The engine exports every brick seat, lift and landing (`node engine/render.mjs --events`), `audio/build_cues.py` turns them into plastic clicks, knocks, a pile clatter, ticks per mosaic letter, whooshes, a thud and a chime, and `tools/mix.py` + `tools/finish.py` master it. No narrator needed.

## v3.3.0 (2026-12-15)
- **New style: [`brick-stop-motion`](styles/brick-stop-motion/STYLE.md).** Nostalgic toy-brick stop-motion for explainers and paradoxes: glossy studded bricks that drop in and fly between places on twos, a block character with four faces, stud-mosaic lettering (a 5 x 7 pixel font, any text), reusable props, and a depth-of-field studio that makes the set read as a tabletop miniature. The demo tells the ship-of-Theseus paradox in bricks (a red house is swapped brick by brick for blue, then rebuilt from the old bricks). Everything is our own geometry; the style page explains why not to use a toy company's name or designs. `tools/vendor_libs.mjs` now also vendors three.js for this style.

## v3.2.0 (2026-12-15)
- **New style: [`retro-story-rig`](styles/retro-story-rig/STYLE.md).** A small 2.5D engine for staged, vertical story films: camera keyframes with depth parallax, focus pulls, directional shutter blur, six caption systems (one-word serif, ribbon, neon, staircase, eroding dates, red 3D letters) and object-driven transitions (slit, slats, whip, fly-through). The five rules that keep every shot tied to its sentence are in `STYLE.md`. The demo draws everything in code, so it needs no pictures; `reference/story.plague.js` is a real 23-shot film for reference (its public-domain pictures are not included).

## v3.1.0 (2026-12-11)
- **macOS support, experimental and untested on a Mac.** New `install.sh` and `tools/install.mjs` (the installer ported to Node: copy the kit, fetch pinned skills, link them, Python environment, Node packages, headless browser). The music tool now finds the right Python on macOS and Linux. START-HERE picks the installer by operating system. VoiceStudio ships Mac builds; ACE-Step on a Mac is untested.

## v3.0.0 (2026-12-11)
- README rewritten: the real style count (150+ styles, 300+ with variations, method in `docs/STYLES.md`), a gallery of 20 of our own top-of-funnel films with their styles, how a film is made, and the pre-prompted skill pack.
- Optional style and craft libraries fetched read-only at pinned commits: claude-drawing-skill (83 painting styles), bang-motion, huashu-art-motion, vox-director (read only), motionmaxxing, cinetic, reanimate. `-SkipExtras` leaves them out.
- New skill `launch-craft` for launch, brand and bottom-of-funnel films: WhisperX word timing, a measured check of the finished film, brand capture.
- Stated plainly: ElevenLabs is the only outside API that improves quality, and it is optional; the free local narrator works fine.
- Fixed from a fresh-clone test: word timings crashed on a clean install (newest `av` package vs faster-whisper), the demo film was never uploaded (`.gitignore`), the skills installer crashed when run before `install.ps1`.
- Social preview image: `docs/social-preview.png`.

## v2.0.0 (2026-12-09)
Link-only guided install, 14 styles, narrator shortlist, funnel, hooks and taste docs, trend-hunt and niche-adapter skills, demo film.

## v1.0.0
Eight film styles, tools, playbook and a one-command installer.
