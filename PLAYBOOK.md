# Playbook (v3)

The rules that still stood after the films in `styles/` were made. They come from one maker's reviews of their own films, not from audience data: a good starting taste, not proof of what performs. This file is the short law; the detail is in `docs/`.

| Need | Read |
|---|---|
| What a top, middle or bottom film is, formats, what each may claim, ideas for five niches, idea tests | [docs/FUNNEL.md](docs/FUNNEL.md) |
| Hook layers, beat formula, what-if and paradox rules, pacing numbers, captions, 8 rewrites | [docs/HOOKS-AND-STORY.md](docs/HOOKS-AND-STORY.md) |
| The maker's dated praise and rejections, the quality bar, the reference-match loop | [docs/TASTE.md](docs/TASTE.md) |
| Smooth motion, camera, lighting, depth, render settings, performance, the failure list | [docs/CAMERA-LIGHT-RENDER.md](docs/CAMERA-LIGHT-RENDER.md) |
| How large pages make these videos (with the evidence and its limits) | [docs/VIRAL-FORMATS.md](docs/VIRAL-FORMATS.md) |
| Every tool, repo, model, font and sound source with licences | [docs/REFERENCES.md](docs/REFERENCES.md) |
| Sound rules | [sound/SOUND-DESIGN.md](sound/SOUND-DESIGN.md) |
| Find new references in your own browser; map the funnel to your niche | skills `trend-hunt`, `niche-adapter` |

## 1. Funnel in one table
| Stage | Audience | Job | Voice | Names the brand |
|---|---|---|---|---|
| **TOP** | Anyone | Story entertainment that reaches the masses, stays in your niche's world and quietly carries your offer's idea | One locked narrator + music + effects | Never |
| **MIDDLE** | Your niche | Tips, tricks, ways to get involved; one useful thing, shown and proved | Narrator or music only | Once, softly, near the end |
| **BOTTOM** | Ready to act | A clean, on-brand film of the real product and offer | **No narrator** | Yes |

A top topic is modern and general. The hook must not need the viewer to be a customer. Never a skit, never bland, never a history lesson.
Slate rule: one info shock, one paradox, one wacky what-if, each in a different style.

## 2. Hook and story (full detail in docs/HOOKS-AND-STORY.md)
- **One sentence, said and shown in the first 1 to 2 seconds.** Frame 0 is the thumbnail and already shows it.
- Say the payoff in plain words. Stack layers (topic, number, diagnosis, outcome, timeframe) only while every layer stays true.
- What-if hook: the impossible rule, a tiny start, the stakes.
- Beat formula: hook, setting, 3 or 4 escalations (each bigger), the snap, a deadpan "Luckily... / Unluckily...", the one idea through an everyday analogy, the consequence, a callback twist.
- Paradox rules: one exact rule, a tiny start, runaway escalation, **a true, sourced comparison at every milestone**, the last the biggest laugh. Compute every number in a script.
- Length: **60 s maximum, aim 45 to 60**, a full minute only if every second earns it. Never describe what the viewer can already see.
- Rotate styles. Never repeat the last film's look.

## 3. The locked pipeline (narrated film)
```
script -> voice -> 1.1x -> level every phrase -> word timings -> picture -> one constant music bed -> effects -> master -16 LUFS
```
1. **Script** as conversational speech with performance marks; `SCRIPT.md` holds every number and its primary source.
2. **Voice:** one locked narrator, one take or phrase-by-phrase takes of one voice. A designed voice is re-imagined on every line and drifts. The narrator tool is `tools/narrate.py`; see `ELEVENLABS.md` for the cloud option and the licence limits in section 7.
3. **Speed 1.1x** (pitch kept) and **level every phrase**: `tools/prep_voice.py`.
4. **Word timings** from the finished take: `tools/word_timings.py`.
5. **Picture follows voice.** Every visual is cued to the word that says it. If the take runs long, stretch the film; never trim or speed up the narration.
6. **Music:** one continuous bed about 19 LU under the voice, one level from first frame to last. No cutting out, pumping, restarts. Pick a style that fits the film (documentary jazz for a collage explainer, not synth chimes). Generate it with `ace-music`.
7. **Effects** on every moving element, recorded not synthesised (`sound/SOUND-DESIGN.md`): a roll under travels, a hold before a payoff, snaps for small things, **at most three bangs**, each earned.
8. **Master** to about -16 LUFS, true peak at or below -1 dBTP: `tools/finish.py`.

Music-led films (launch, product): fit the song's real tempo first (`beat-map`), drop within the first 2 to 6 s, cut on the grid.

## 4. Picture rules
- **Smooth is the floor, pace is the point.** Springs on landings, a camera that never stops, a change on most beats. "Slow and drags" and "one smooth shot" were both rejected.
- **Characters move** (walk, arms, squash, reactions). Sliding cut-outs are not animation. 60 fps.
- **One hero card at a time.** The old card leaves before the new one lands. Never stack cards or bury text.
- Full-bleed, layered frames with depth, light and texture. Nothing small floating in empty space; the lower 40% is never blank.
- **Match the style to the subject.** Instruction-manual and teardown looks suit physical objects, not social posts. Calm documentary looks do not work as reels.
- Collage styles use real photos with cut-out sticker borders (CC0 or public domain, credited), not drawn stand-ins.
- Show, don't caption. Text is the punch line on top of real action.
- **Safe zone** for key text: x 110 to 970, y 300 to 1250 of 1080x1920. A title fits when font size times characters is about 1,500 or less.
- Fonts: OFL or an explicit free-commercial licence only, licence file beside the font.
- No fake REC overlays, date stamps or other hook gimmicks. No movie-impact explosions.
- Real assets beat recreations: the real logo file, real screens. Recreated UI is marked "SAMPLE CONTENT" with fictional names.

## 5. Quality loop (before anyone else sees it)
1. Pick **real references** in the same style or format.
2. Put your frame **beside the reference**.
3. **List every gap** in numbers, fix, repeat **at least twice**.
4. Plan shots with `shot-director` and check the failure list in `docs/CAMERA-LIGHT-RENDER.md`.
5. Look at your own contact sheet. "QA passed" has passed broken films.

## 6. Delivery checklist
1. Frame 0 reads as a thumbnail.
2. Watch at full speed, then muted, then at phone size.
3. No text outside the safe zone, clipped or overlapping: `tools/text_bounds.mjs` or the style's own check.
4. A human looked at the contact sheet.
5. `tools/check_delivery.py`: 1080x1920, 60 s or less, about -16 LUFS, true peak at or below -1, no phrase more than 3 dB under the median.
6. Claims checked against section 7.
7. Caption has the AI disclosure, sources, photo and sound credits, no promise, and a few relevant hashtags.
8. Narration was made on a plan that allows commercial use (section 7, rule 9).
9. Listen once: levels are measured, not heard, until a person listens.

## 7. Truth rules
1. No "best", "#1", "fastest" or "only". A bold claim is framed as an opinion, a demo or a dare.
2. **No number on screen without a primary source written into the film's `SCRIPT.md`** (URL, date read). If the central claim cannot be verified, stop and do not script it.
3. Never promise views, leads or sales.
4. Results only if real, sourced and with written permission. No mock-up presented as a result.
5. Recreated screens carry a small "SAMPLE CONTENT" label.
6. AI use is disclosed. An AI double of a real person is labelled and made with their consent.
7. Attack ideas, never named people or companies.
8. Borrow a trending **format**, never someone's footage, likeness, voice, characters or trademark. Famous people never appear or speak, not even as a cartoon.
9. **Voice licences:** never clone a voice you do not own. Free-plan cloud audio has no commercial rights, and upgrading later does not fix old takes: regenerate. A non-commercial local model (for example OmniVoice) is for organic posts at most, never ads: use a permissive engine for commercial work.
10. Before outreach, auto-messages, keyword-triggered replies or calls, check the law and platform rules where you operate. This kit gives no legal advice.
11. The scope of a fact is part of the fact (a "house" versus the building, "won" versus "bought").
12. No price on a visual unless it is yours and current. No legal, medical or financial advice.

## 8. Mistakes we made, and the fixes
| What went wrong | Cause | Fix |
|---|---|---|
| The narrator randomly went quiet | A minimum loudness range was requested, so the voice was turned down by scene; stitched takes were uneven | Never ride the voice. No loudness-range target on narrated films. Level every take |
| Music cut out and came back | Ducking and stops added for drama | One bed, one level, start to end |
| Text ran off the frame or out of its card | Sizes guessed, never measured | Measure ink boxes before rendering |
| Cards stacked on top of each other | Old elements never left | One hero card at a time |
| Narration sounded like three people | A *designed* voice is re-imagined on every line | One locked voice; one call for the whole script on a cloud voice |
| Pitch wandered on tiny lines | Two or three word phrases give a cloned voice nothing to hold | Reword, or make more takes and pick |
| Flat, robotic delivery | One flat sentence per call | Performance marks, phrase direction, conversational script |
| Audio unusable commercially | Free-plan cloud audio, or an NC local model | Regenerate on a paid plan, or use a permissive engine |
| Final render silently missing pictures | Remotion does not wait for plain `<img>` or CSS `url()` | Preload and decode every image behind `delayRender`, fail loudly |
| Picture drifted off the music | A tagged BPM was slightly wrong and the error grew | Fit the true tempo first (`beat-map`) |
| Characters clipped through furniture, hats, each other | No contact check | Check every contact shot before rendering |
| Beginner-looking film | Style picked for cleverness | Choose for scroll-stopping, run the reference loop |
| A comparison that read as a skit or bland | No rule, no escalation, no number | The idea tests in `docs/FUNNEL.md` before any script |
| Agent killed everyone's renders | `taskkill` by image name | One heavy render at a time; stop only processes you started, by PID |
| Scrubbing gave different frames | Overlapping tweens, springs on blur or opacity | One owner per property; springs on transforms only |
| A number nobody could source | A comparison written as fact before it was looked up | Write "needs: sourced X" until a primary source is fetched |

## 9. Maker
The kit comes from [NeoChat Agency](https://neochatagency.com), an agency whose own niche is real estate; the worked funnel in `docs/FUNNEL.md` is its real-estate channel. Taste and rules are the maker's and are append-only in `docs/TASTE.md`.

## Launch, brand and bottom-of-funnel films: launch-craft (added 2026-12-11)
For launch, brand and BOFU films use `launch-film` and `hyperframes` as before, plus the `launch-craft` skill: exact word timing (WhisperX), a measured check of the finished MP4 (`look.py`: cut-to-sound sync, motion level, empty frames, end hold, loudness) and brand capture from a site. Not for top or middle of funnel. The only outside API that improves quality in this kit is ElevenLabs (narration), and it is optional; the free local narrator works fine.
