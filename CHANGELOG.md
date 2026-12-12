# Changelog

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
