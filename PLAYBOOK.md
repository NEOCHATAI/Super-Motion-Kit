# Playbook

The rules that were still standing after the films in `styles/` were made. They come from one maker's review of their own films, not from audience data: treat them as a good starting taste, not as proof of what performs.

## 1. Funnel
| Stage | Audience | Job | Sound | Formats |
|---|---|---|---|---|
| **TOFU** (top) | Anyone | Reach. Value even if they never hear of you | One narrator + music + effects | What-If, paradox, absurd true story |
| **MOFU** (middle) | Your niche | Teach the why. Name your product once, softly | Narrator or music only | "3 mistakes and the fix", breakdowns |
| **BOFU** (bottom) | Ready to buy | Show the real product and sell | Music and effects, no narrator | Product film, real screens, real results |

TOFU never sells. At most "follow for more". A TOFU topic is modern and general (homes, money, attention, how the world works). Its lesson may quietly match what you sell, but the hook must not require the viewer to be a customer.

## 2. Hooks
- **One sentence, said and shown in the first 1 to 2 seconds.** Frame 0 already shows it: frame 0 is the thumbnail.
- State the payoff in plain words ("You can buy a home for $1. There are four catches.").
- Build it in layers when it is weak: topic, then a number, then the problem, then the outcome, then a timeframe. Each layer must stay true.
- What-If form: the impossible rule + the tiny starting point + the stakes, in one sentence.

## 3. Formats that worked
- **Paradox / What-If:** one impossible rule, a tiny start, runaway escalation, a twist. At each milestone say what the number *buys or equals* ("more floor than a football field"). Comparisons get more absurd as it climbs; the last is the biggest laugh. Every comparison must be true.
- **The catches:** an offer that sounds too good, then N numbered catches, then the twist.
- **A true story that sounds false:** "In one country your house is worth zero."
- **Scale experiment:** "All 8 billion people in one city. How big?"
- **N mistakes and the fix** (MOFU).

Beat formula for story shorts: hook, setting (who, where, stakes), 3 or 4 escalations each bigger, the snap, a deadpan double line ("Luckily... / Unluckily..."), the one idea through an everyday analogy, the rule, a callback ending.

**Length:** 60 s is the maximum, 45 to 60 s the aim, and a full minute only if every second earns it. Never describe what the viewer can already see. Rotate styles; do not make every film look the same.

## 4. The locked pipeline (narrated film)
```
script -> ElevenLabs v4 -> 1.1x -> level_voice -> word timings -> picture -> one constant music bed -> effects -> -16 LUFS
```
1. **Script** as conversational speech: questions, asides, stress in CAPS, v4 tags, a blank line for a breath.
2. **Voice:** one take, one narrator (see `ELEVENLABS.md`).
3. **Speed 1.1x** (pitch kept) and **level** every phrase: `tools/prep_voice.py`.
4. **Word timings** from the finished take: `tools/word_timings.py`.
5. **Picture follows voice.** Every visual is cued to the word that says it. If the take runs long, stretch the film; never trim or speed the narration to fit.
6. **Music:** continuous and clean, one level from first frame to last, about 19 LU under the voice. No cutting out, no pumping, no restarts. Pick a style that fits the film (documentary jazz for a collage explainer, not synth chimes).
7. **Effects** on every moving element (see `sound/SOUND-DESIGN.md`).
8. **Master** to about -16 LUFS, true peak at or below -1 dBTP: `tools/finish.py`.

Music-led films (launch, product): fit the song's real tempo first, drop within the first 2 to 6 s, cut on the grid.

## 5. Picture rules
- Smooth is the floor, pace is the point: springs on landings, a camera that never stops, a change on most beats. Both "slow" and "one smooth shot" were rejected.
- **One hero card at a time.** The old card leaves before the new one lands. Never stack cards or bury text.
- Full-bleed, layered frames with depth and texture. Nothing small floating in empty space; do not leave the lower part blank.
- Characters actually move (walk, arms, squash, reactions). Sliding cut-outs are not animation.
- Match the style to the subject. Instruction-manual or teardown looks suit physical objects, not social posts. Calm documentary styles do not work as reels.
- Collage styles use real photos with cut-out sticker borders, not drawn stand-ins.
- Show, don't caption. Text is the punch line on top of real action.
- **Safe zone:** key text between x 110 to 970 and y 300 to 1250 (of 1080x1920). Titles fit when font size x characters is about 1500 or less.
- Fonts: only licences that allow commercial video (SIL OFL or explicit). Keep the licence file next to the font.

## 6. Quality loop (before anyone else sees it)
1. Pick real references.
2. Put your frame beside the reference.
3. List every gap, fix, repeat at least twice.
4. Plan shots with the `shot-director` skill.

## 7. Delivery checks
1. Frame 0 reads as a thumbnail.
2. Watch at full speed, then muted, then at phone size.
3. No text outside the safe zone, clipped or overlapping: `tools/text_bounds.mjs` or the style's own check.
4. Contact sheet looked at by a human. "QA passed" does not mean good.
5. `tools/check_delivery.py`: 1080x1920, 60 s or less, about -16 LUFS, true peak at or below -1, no phrase more than 3 dB under the median.
6. Claims checked against section 8.
7. Caption has the AI disclosure and photo or sound credits.
8. Narration was generated on a plan that allows commercial use.

## 8. Truth rules
1. No "best", "#1", "fastest" or "only". A bold claim is framed as an opinion, a demo or a dare.
2. No number on screen without a primary source written into the film's `SCRIPT.md`.
3. Never promise views, leads or sales.
4. Results only if real, sourced and with written permission. No mock-up presented as a result.
5. Recreated screens carry a small "SAMPLE CONTENT" label.
6. AI use is disclosed. An AI double of a real person is labelled and made with their consent.
7. Attack ideas, never named people or companies.
8. Borrow a trending *format*, never someone's footage, likeness, voice, characters or trademark.
9. Never clone a voice you do not own.
10. Before outreach, auto-messages or calls, check the law where you operate. This kit gives no legal advice.

## 9. Mistakes we made, and the fixes
| What went wrong | Cause | Fix |
|---|---|---|
| The narrator randomly went quiet | We asked builders for a minimum loudness range, so they turned the voice down by scene; stitched takes were uneven | Never ride the voice. No loudness-range target on narrated films. `level_voice.py` on every take |
| Music cut out and came back | Ducking and stops added for drama | One bed, one level, start to end |
| Text ran off the frame or out of its card | Sizes guessed, never measured | Measure ink boxes before rendering |
| Cards stacked on top of each other | Old elements never left | One hero card at a time |
| Narration sounded like three people | A *designed* voice is re-imagined on every line | Narrate with one locked voice; one call for the whole script on ElevenLabs |
| Pitch wandered on tiny lines | Two or three word phrases give a cloned voice nothing to hold | Reword, or make more takes and pick |
| Flat, robotic delivery | One flat sentence per call | Performance marks, phrase direction, conversational script |
| Audio unusable commercially | ElevenLabs **free-plan** audio has no commercial rights, and upgrading later does not fix old takes | Regenerate on a paid plan before posting |
| A local voice we could not use for business | The OmniVoice **model** is CC BY-NC even though the app is free | Read the model licence; use a permissive engine |
| Final render silently missing pictures | Remotion does not wait for plain `<img>` or CSS `url()` | Preload and decode every image behind `delayRender`, fail loudly |
| Picture drifted off the music | A tagged BPM was slightly wrong and the error grew | Fit the true tempo first (`beat-map`) |
| Characters clipped through furniture, hats, each other | No contact check | Check every contact shot before rendering |
| Beginner-looking film | Style picked for cleverness | Choose for scroll-stopping, run the reference loop |
| Agent killed everyone's renders | `taskkill` by image name | Only one heavy render at a time; stop only processes you started, by PID |
| Scrubbing gave different frames | Overlapping tweens, springs on blur or opacity | One owner per property; springs on transforms only |
