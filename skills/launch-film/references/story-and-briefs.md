# Story, timing and briefs

## Contents
1. The arc (adapt, don't copy)
2. Timing table — bars, starts, transitions
3. STORYBOARD.md format
4. MOTION-SPEC.md — what goes in it
5. FRAME-BRIEFS.md — the ★-cue format
6. Copy rules

## 1. The arc

A launch film answers "what do I give it, what does it do, what do I get, why trust it" — fast, in that order. The default 9-scene arc (49 s at ~88 BPM; at faster tempos you get more bars for the same seconds):

| # | scene | bars | what happens | why |
|---|---|---|---|---|
| 01 | cold open | 2 | the user's INPUTS strobe on every eighth (photos, files, data), collapse into a grid, 3 words slam beat by beat ("YOUR PHOTOS. IN."), riser into the drop | opens near the drop; shows the raw material |
| 02 | the drop: logo | 1 | white flash, real logo slams with shockwave + shake + glitch, a 3–5 word tagline ticks in on eighths, whip out | the biggest hit of the film is the brand |
| 03 | the product flow | 2–3 | the real screenshots of the one action the user takes, at speed: a state change per beat, snap-zooms toward what changed, a slammed title ("ADD A FILE." → "FILE ADDED.") | proves it's real and simple |
| 04 | the engine | 2 | the invisible work, recreated as the product's own UI (a live log / workboard filling with its real stage names, progress racing, "READY." stamp) | makes the magic visible |
| 05 | the output | 2 | what it makes (a phone playing the output on fast cuts, cards flying in) | the payoff |
| 06 | where it goes | 2 | schedule / results / delivery (an upcoming list → snap zoom-out → a month calendar filling in a cascade, "EVERY DAY.") | scale and consistency |
| 07 | the loop | 2 | the human touch: edit, feedback, approve (typing, a button press, chips springing out, "IT LEARNS.") | control and trust |
| 08 | proof, rapid-fire | 2 | one true claim per beat, full-frame type cards with colour inversions, ending on the one-word promise ("AUTOMATIC.") into white | peak intensity |
| 09 | end card | 2 | the logo slams on the last loud bar, two short lines, then the music breaks down: calm, CTA types in | the release |

Cut anything that isn't the core story. Nine tight scenes beat eleven loose ones.

## 2. Timing table

Film starts: sum of scene lengths in order (scene 02 starts at 2 bars, 03 at 3 bars, …). The drop lands at film `coldOpenBars × bar` (from `song.json`). Put the end card's slam on the **last loud bar** — `song.json.breakdownAfterDropFilm` tells you where the breakdown falls; size the scenes so the end card's second bar sits on it.

Transitions (written on the INCOMING scene's `transition_in`): `cut` into 02 (the flash is inside 02) and into 09 (the slam is inside 09) and wherever the outgoing scene whips out; `push-slide LEFT 0.35s` / `push-slide UP 0.35s` / `zoom-through 0.35s` between product scenes. Keep transitions short (0.35 s): long crossfades kill the pace.

## 3. STORYBOARD.md format (what the HyperFrames scripts read)

```markdown
---
format: 1920x1080
duration: 49.2s
message: "<the one-sentence promise>"
arc: Cold open → DROP: logo → Product flow → Engine → Output → Schedule → Loop → Proof → End card
audience: <who>
mode: autonomous
music: none          # the mix is ours (assets/bgm/mix.wav via audio_meta.json), so HyperFrames fetches no BGM
---

## Frame 1 — Cold open: inputs in
- scene: <one-line contact-sheet caption — design intent, never rendered>
- voiceover:
- duration: 5.457s          # whole bars from song.json gridBar
- transition_in: cut
- status: outline           # → animated once built
- src: compositions/frames/01-cold-open.html
- type: hook
```
Frame ids = the file names (`01-cold-open`); ids become composition ids, timeline keys and the `f<id>-` prefix for every element.

## 4. MOTION-SPEC.md — the film's law

Short (≈60 lines). Sections: (1) the grid + the scene table (bars, nominal seconds, film start, transition); (2) the grammar — paste/adapt `grammar.md` §2–§3 in a few lines; (3) palette & type (hex values, font files); (4) the logo files and how they may be used (never redrawn, recoloured or stretched; tinted glitch COPIES are fine); (5) truth rules; (6) scene structure. Every builder reads it first.

## 5. FRAME-BRIEFS.md — the ★-cue format

Header: the time helpers (`b(n)` beats, `e(n)` eighths, `s(n)` sixteenths, all from the scene's t=0) and the rule "★ = a sound cue is mixed at exactly this time — the visual hit must START on it". Then shared component specs for anything recreated (card, chip, row, status pill — with real sizes ×2), then one section per scene:

```markdown
## 04-engine — 5.457 s (bars 6–7) · "the engine starts" (recreated workboard, SAMPLE CONTENT)
- ★0.00 — `COPY: "THE ENGINE"` slams (top-left, 150 px) · ★e(1)=0.341 `COPY: "STARTS."` (accent). [sfx: small impact ×2]
- A workboard card (900 wide, right side) builds six rows, one per EIGHTH from ★e(2)=0.682 … each springs in (S.card, from y 40), its bar races to 100%, its status flips green: `"Run queued"` · `"Run started"` · … [sfx: rising tick on each row]
- ★b(5)=3.411 — a big green `COPY: "READY."` stamp slams over the last row (S.pop, flash 0.4). [sfx: small impact]
- ★b(6)=4.093 — card punch + snap-zoom into the last row; the frame whips left at 4.95. [sfx: whoosh]
```
Rules: every hit is a ★ with its exact time written both ways (`b(5)=3.411`); every ★ names the sound in `[sfx: …]` so the builder can sell it (a whoosh wants a whip, an impact wants flash/punch/shake, a click wants a press, a pop wants a spring pop); state the layout (positions, sizes) so parallel builders don't collide; give the real app labels for recreations.

## 6. Copy rules

- Visible text = exactly the quoted `COPY:` strings. Builders render nothing else (wordless chrome — ticks, rulers, progress bars — is fine).
- Slams: 1–3 words, ALL CAPS, end on a period ("FILE ADDED.", "EVERY DAY.", "IT LEARNS."). A tiny mono line may sit under a slam to make a claim precise ("CHECKED FEEDBACK STEERS THE NEXT PLAN.").
- Proof cards: 2–5 words each, all true. Prefer specific mechanisms over adjectives ("A CRITIC WATCHES EVERY REEL." beats "HIGH QUALITY.").
- The CTA is an action, typed in calm mono: "BOOK A CALL · YOURSITE.COM".
