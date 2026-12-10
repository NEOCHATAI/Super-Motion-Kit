# Retro web desktop

![preview](preview.jpg)

![loop](preview.webp)

Everything in the preview is drawn in code: a fictional "ONLINE AUCTION" site on an early-2000s desktop. No photos, no logos, no real site name.

**When to use:** a top-of-funnel story about something that was bought, bid on, listed or sold online, told through an interface everybody remembers: "In 2002, someone won a whole town on an auction site." The UI does the comedy for you: a bid counter that climbs, pop-up dialogs that say the quiet part, an error box for the twist. It also suits "what does X come with?" lists and anything with a ladder of numbers.

**How it works:** HyperFrames. `hf/build.mjs` writes one `index.html` in which every frame is a pure function of time (`renderAt(t)`). The parts are split so a new film only rewrites the story:

| File | What | Reuse |
|---|---|---|
| `hf/ui.mjs` | palette, stylesheet, window / dialog / LCD / badge / banner builders, clip-art town, icon set | keep |
| `hf/runtime-core.js` | page reveal like a dial-up image, loading bar and modem lights, dialogs (pop, shake, re-pop), cursor that glides and clicks, confetti and rings, window jolt on the bangs | keep |
| `hf/build.mjs` | the story: cue table `Q`, the fictional site (`SITE`), pages, dialogs, and the cue tables the engine reads (`ENGINE`) | rewrite |
| `hf/film.js` | the story's per-page animation (counters, bars, typed text, ticks) | rewrite |
| `hf/find_words.mjs` | prints word onsets from `voice/words.json` so you can fill `Q` | keep |
| `audio/bed.py`, `audio/mix.py` | level-ride the music, then place every sound on its cue and master to -16 LUFS | `mix.py` cue list rewrite |
| `qa/measure.mjs`, `qa/shots.mjs` | text-bounds check and a time-stamped contact sheet | keep |

## Look rules
- **One window that never leaves.** A grey bevelled browser window (960 x 1690) on a teal desktop with a taskbar and four desktop icons. The story changes the page inside it and pops dialogs over it. Nothing else is on screen.
- **Palette** (from `C` in `ui.mjs`): desktop `#0B7F85`, bevel grey `#C3C3C3` with a white top-left and dark bottom-right edge, navy title bars fading to `#3A78D8`, LCD digits red `#FF3B2F` on `#101410` and green `#3CFF6A`, link blue `#0000EE`, one yellow `#FFE94A` for highlights. Anything that must scream is red on white or white on red, never a new colour.
- **Fonts:** Liberation Sans (an Arial-metric clone) for UI text, Share Tech Mono for every LCD number. Both SIL OFL. `-webkit-font-smoothing:none` keeps the text crunchy. Always quote the family name in CSS and SVG (`font-family:'Lcd'`): an unquoted name silently fell back to a serif font once.
- **No real brand on screen.** The site is generic ("ONLINE AUCTION", "SEARCH THE WEB"), the address always ends in `.example`, the footer badges and the 56k-modem line are invented. If the story is about a real company, the narrator says the name and the picture never shows it. Everything drawn is generic clip art, never a map or a photo of the real place.
- **Frame 0 is the thumbnail:** the claim in 88 px bold ("A WHOLE TOWN. SOLD ONLINE."), a red LCD bid counter and a green countdown. Frame 0 must already look finished.
- **Safe zone:** key text inside x 110 to 970 and y 300 to 1250 of the 1080 x 1920 frame. The window's title bar, toolbar, taskbar, desktop icons and the footer badges are decorative furniture and may sit outside; text you want read may not. Page banners start below y 300 for that reason.
- **One hero at a time.** One dialog on screen at once; the old one is gone before the next pops. A page shares the window with at most one dialog.
- **Show the number, then the comparison.** Counters roll to the figure; a bracket, stamp or bar then says what it equals ("x2.3", "NOT EVEN HALF", a 39% pie).

## Motion grammar
| Move | How it is built | Where |
|---|---|---|
| Pop-in | scale 0.8 to 1 with one small overshoot, 0.16 s | dialogs, ticks, stamps, tenants (`pop()`) |
| New page | clip-path reveals top to bottom in 0.26 s with the loading bar and blinking modem lights | `chrome()` |
| Typed text | letters appear linearly between two cue times; every letter is also a key sound | `typed()` |
| Counter | `money(value * easeOutCubic(progress))` between two cues, so it can be scrubbed | `pageH`, `pageC`, `pageE` |
| Bang | the whole window jolts 16 px and decays in 0.4 s; an error box also shakes | `JOLTS`, `SHAKE` |
| Cursor | arrow glides in over 0.42 s, presses (scale 0.82) on the click time, stays put between two quick clicks | `cursor()` |
| Luckily | a confetti burst behind the dialog and rings spreading over the page | `fx()` |
| Checklist | a box ticks on the spoken word, its row flashes yellow, the matching part of the picture gets a dashed red outline | `pageD` |

Everything is `f(t)`. No `Date.now`, no `Math.random` (use `hash(i, k)`), no CSS transitions, so any frame can be rendered alone.

## Sound plan
Recorded foley only, on every movement (see `sound/SOUND-DESIGN.md`). The original had 377 cues.

| Picture | Sound | Pack |
|---|---|---|
| mouse click, dialog close | click and release | Kenney UI Audio (`mouseclick1`, `mouserelease1`) |
| dialog pops in | drop plus click | Kenney Interface Sounds (`drop_002`) |
| every typed letter | one key press, pitch varied 0.97 to 1.0 | OpenGameArt keyboard keys |
| counters and bars | a tick per step, pitch climbing | Kenney Interface (`tick_001/002`) |
| page loads | switch plus a short filtered-noise air | Kenney UI (`switch`), made in code |
| checklist ticks | click plus pluck, a little higher each time | Kenney Interface |
| the three bangs | sub thump (code) + wood, plate or soft impact | Kenney Impact Sounds |
| water pop | one bubble | Mixkit |

- **Three bangs at most, each earned:** a riser then a real hold before it (the voice's own pause is the best hold). In the example: "million" (riser, then 0.4 s of nothing), "even the street lights" and "never paid".
- The voice is never turned down; the bed sits 19 dB under it.
- **Music bed** (ACE-Step, `ace-music` skill), one generation, no cuts: `instrumental early-2000s chillout lounge, warm Rhodes electric piano chords, soft muted guitar, mellow downtempo drum loop with brushed hi-hats and a round bass, subtle vinyl-crackle warmth, steady constant groove from the first bar, nostalgic dial-up-era web feel, clean studio recording, no vocals, no breakdown, no drop`, 66 s, 96 BPM. `bed.py` rides its level by at most 3 dB.

## Beat formula
Seconds are the example film (54 s, 143 words). The slots are the playbook's story formula (`PLAYBOOK.md` section 3) mapped onto the interface.

| Slot | Example | Interface move |
|---|---|---|
| Hook, 0 to 3.4 s | "In 2002, someone won a whole town on [the site]." | listing page, headline, LCD counter running 7 to 0 |
| Setting, to 8.4 s | where, and the starting price | page reloads (modem lights), title types, bid rolls to $5,000 |
| Escalation 1, to 17 s | about 250 bids, then $1,777,877, double the ask | bid-history page, columns grow, asking line, bracket, "x2.3" stamp (**bang 1**) |
| Escalation 2, to 32 s | what the town comes with | checklist ticks on four spoken items, three pop-ups, "EVEN THE STREET LIGHTS" (**bang 2**), 24 tenants and a "landlord" box |
| Luckily, to 35 s | the whole world was watching | "Congratulations!" dialog, confetti, rings |
| Unluckily, to 37.5 s | the winner never paid | "Waiting for payment" bar stalls, red error box, Retry clicked twice (**bang 3**) |
| Twist, to 42.5 s | sold for real for 39% of the bid | two bars to scale, "SOLD" stamp, pie |
| Idea, to 49 s | fame is not funding | search page, FAME bar full, PAID $0 |
| Rule, to 50.5 s | "Bids aren't buyers." | Notepad types it |
| Callback, to the end | "what would YOU bid?" | the bid box opens, the story's detail ("street lights included") is ticked |

## Make it (from this folder, e.g. `projects\my-film`)
```powershell
node vendor.mjs                                    # once, after `npm install` in the kit root: copies GSAP into hf\assets\lib
$py = "..\..\.venv\Scripts\python.exe"
& $py ..\..\tools\prep_voice.py take.mp3 voice\voice.wav          # 1.1x and level (PLAYBOOK section 4)
& $py ..\..\tools\word_timings.py voice\voice.wav voice\words.json
node hf\find_words.mjs "whole town" ebay                           # onsets for the Q table
node hf\build.mjs                                                  # writes hf\index.html and hf\cues.json
node qa\measure.mjs 0 3.4 11.9 27.3 36.6 49.5                      # text bounds at the times you list
node qa\shots.mjs sheet 0 6 12 24 36 48                            # contact sheet: qa\sheet.jpg
# make audio\music\bed.wav with the ace-music skill, then:
& $py audio\bed.py --bpm 96                                        # level-ride the bed, writes bed_cut.wav
& $py audio\mix.py                                                 # voice + bed + foley -> audio\master.wav (-16 LUFS)
cd hf; npx --yes hyperframes@0.10.25 render -o ../renders/picture.mp4 --fps 60 --quality delivery
cd ..; & $py ..\..\tools\finish.py renders\picture.mp4 audio\master.wav FINAL\film.mp4
```
`hyperframes render --start 11 --end 14` renders a few seconds: use it to smoke-test before the full render.
**Sounds needed:** Kenney interface, impact, RPG and UI audio, OpenGameArt keyboard keys, one Mixkit bubble (`sound/SOURCES.md`). The voice is yours: `voice/words.json` and `voice/phrases.json` here are only the timings of the example take.

## Adapt it to a new topic, step by step
1. **Pick the story.** A true, slightly absurd thing that was bought, bid on, listed, rented or sold. Write the 45 to 60 s script with the playbook's hook and story formulas; every number needs a source in your `SCRIPT.md`. Wording must match the source ("won", not "bought", if the buyer never paid).
2. **Narrate and time it:** `prep_voice.py`, `word_timings.py`. Do not edit the take to fit the picture; the picture follows the voice.
3. **Fill the cue table.** `node hf\find_words.mjs "word one" "word two"` gives onsets. Replace `Q` in `build.mjs`. One name per beat (`almost`, `million`, `paid`), written in order.
4. **Name the fictional site** in `SITE` (brand, nav, `.example` address, taskbar text, window titles by time). Keep it generic.
5. **Lay out one page per scene** with `page(id, html)` and the builders in `ui.mjs`. Page content lives at x 40 to 896, y 116 to 1250 of the page. Put hero numbers in `lcdBox`, lists in rows, charts as divs whose size the runtime sets.
6. **Write the dialogs** with `win(id, x, y, w, h, title, body)`. List them in `ENGINE.DLG` with in and out times; add clicks to `ENGINE.CLICKS` (time, dialog id, selector of the thing clicked), shakes to `SHAKE`, re-pops to `REPOP`, bang times to `JOLTS`, the confetti and ring windows to `CONFETTI` and `PINGS`, and the modem-reload window to `RELOAD` (`[-1, -1]` switches it off).
7. **Animate in `film.js`:** one function per page, `f(t)` only, using `P`, `pop`, `typed`, `outCubic`, `money`. Add the function to `filmScenes`.
8. **Check:** `qa\measure.mjs` at every cue time (zero flags except furniture), `qa\shots.mjs` for a sheet. Look at it at phone size.
9. **Sound:** rewrite the cue list in `audio\mix.py` from your `Q` (one line per movement; three bangs with risers). Generate and level the bed. Run `mix.py`.
10. **Render, finish, check:** HyperFrames render, `finish.py`, `check_delivery.py`.

## Change it for a different niche
| Niche | Site and window | Hero LCD | Dialog gags | Twist |
|---|---|---|---|---|
| Real estate (the example's kin) | classified-ads site, "Entire Towns" breadcrumb | asking price, bid count | "Includes the street lights", mortgage calculator, "Virtual tour loading..." | the sale price is a fraction of the ask |
| Cars | classifieds with a photo that loads in 8 steps | odometer, bid | "Seller added: spare key", "Condition: runs" | "Sold as is" stamp, the buyer never collects it |
| Fitness | forum thread and a calorie-counter window | a streak counter | "Congratulations! 30 days", "Download complete" | the counter resets to 0 |
| Any | swap the town for your own clip-art scene (`town()` in `ui.mjs`, keep the dark outline rule) | | | |

## Known weak spots
- The middle of the example is mostly dialogs on one page. Vary the pages if your story allows it.
- The bottom third of two pages is quiet white space, and the footer badges are filler.
- The cue table `Q` and the sound list in `mix.py` are two hand-kept tables. Change one, change the other.
- Typed letters make a key sound each. Keep typed lines short or the sound list gets long.
- The OpenGameArt keyboard pack was listed as CC0 when we got it; its licence file is not in our pack folder. Swap those key sounds for Kenney ones if in doubt.
- Check every sourced claim again before you reuse the example: the facts belong to the original research.
