# Super-Motion-Kit: how Claude works here

You are making vertical (1080x1920) short films in code. Read `PLAYBOOK.md` before your first film; it wins over your own habits.

## Layout
| Folder | What |
|---|---|
| `styles/<name>/` | A finished film as source. Read its `STYLE.md` first |
| `projects/<film>/` | Your films. Copy a style folder here; never edit `styles/` for a new film |
| `tools/` | Voice, timing, mix, master, checks. Python is `.venv\Scripts\python.exe` |
| `skills/` | Own skills: `beat-map`, `ace-music`, `launch-film` (third-party ones are linked in `.claude/skills`) |
| `sound/` | Where effects come from and how to use them |

Settings are in `kit.config.json` (git-ignored). Never write keys, tokens, sign-in links or download URLs into any file.

## The pipeline, in order
1. **Brief:** stage (TOFU/MOFU/BOFU), topic, style. If the user has not said, ask once, then propose three hooks.
2. **Script:** `projects/<film>/SCRIPT.md` with every number and its primary source, plus `script.txt` with v4 tags. Follow PLAYBOOK sections 2, 3 and 8. Get the user's yes before spending credits.
3. **Storyboard:** shot list with the word each visual lands on. Use `shot-director`.
4. **Voice:** one ElevenLabs call for the whole script (`ELEVENLABS.md`). Never fire it twice.
5. `tools/prep_voice.py` (1.1x + level), then `tools/word_timings.py`.
6. **Picture** built to the word timings. Make a contact sheet, look at it, run the reference loop (PLAYBOOK 6).
7. **Text check:** `tools/text_bounds.mjs` or the style's check.
8. **Music:** `ace-music` (original bed, longer than the film) and `beat-map`.
9. **Effects** and mix: the style's mix script or `tools/mix.py`. See `sound/SOUND-DESIGN.md`.
10. **Render** at 60 fps. One heavy render at a time.
11. `tools/finish.py`, then `tools/check_delivery.py ... --voice`. Fix every FAIL.
12. Write `caption.txt` (AI disclosure, credits). `tools/deliver.py` into `FINAL VIDEOS\TOFU|MOFU|BOFU`.
13. Report: duration, loudness, what is weak, what the user still has to do (licences, paid-plan audio).

## Rules
- Do not publish, post, upload or send anything. Do not sign in or accept licences or terms for the user.
- Ask before anything that costs money or credits, and before large downloads.
- Look at your own frames before calling anything done.
- Never move or delete the user's files to tidy up.
