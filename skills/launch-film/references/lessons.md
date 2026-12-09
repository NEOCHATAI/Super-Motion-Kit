# Lessons — what was rejected, what was approved, what broke

The recipe came out of three feedback rounds on one real 49 s product launch film.

## 1. Rejected vs approved

| rejected | approved |
|---|---|
| calm, explanatory pacing | a change every eighth, a hit every beat |
| states that switch | every change is a motion; springs on landings |
| music as a bed | music + a sound-effect layer locked to every hit |
| a long build before the drop | the drop at ~5 s, 2 bars into the song cut |
| a recreated / approximate logo | the real logo file, cut out cleanly, never redrawn |
| every feature, including side ones | only the core loop |
| long crossfades | hard cuts at the drop and end card, 0.35 s pushes elsewhere |
| claims about unreleased features | only verified claims; "SAMPLE CONTENT" on recreated UI |

## 2. How to prompt for this

- **Put the real assets in the first message:** screenshots (or app access), the logo file, the song.
- **Name a reference.** One named reference beats a paragraph of adjectives.
- **Tell the story in order, and say what to delete.**
- **React with concrete deltas.** "Faster", "more SFX on top of the music", "drop earlier": each maps to a knob.
- **Watch the actual MP4** before giving feedback, and give all your notes in one message.

A starter prompt:
> Make a 45–55 s launch film for **[brand]** ([one line on what it does]). Story, in order: [beat 1] → [beat 2] → … → [CTA]. Cut everything else. Attached: screenshots of [the real flow], our real logo, and the song [file]. The drop should hit about 5 s in. Fast, a hit on every beat, slammed all-caps type, sound effects on top of the music, smooth springy landings, a calm logo end card with "[CTA]". Never show fake numbers, prices or testimonials. These claims are safe: [list].

## 3. What broke, and the fix

1. **Tempo drift.** The song was treated as 87.78 BPM but really runs at 87.965. By the end of 49 s the picture was 85 ms off the music. Fix: `fit-tempo.mjs` before anything else (and a 0.2% stretch for a film already built).
2. **The drop on the wrong beat.** The song leaves a one-beat gap and drops on the next downbeat. The old grid's bar lines were one beat late, so the logo slam landed on beat 2 of the drop bar. It still felt right (it's on a beat), but `fit-tempo.mjs` now snaps drops to where the energy actually jumps.
3. **A builder killed everyone.** One parallel builder ran `taskkill /IM node.exe` and took down every other builder's server and the user's dev server. Fix: kill by PID only, own processes only.
4. **Rate limit mid-run.** All nine builders hit a session limit at once. Five had already written files. Fix: resume each builder with its context instead of restarting.
5. **Seek-unsafe shakes.** GSAP keyframe arrays leave their first value behind when scrubbed backwards. Fix: explicit `fromTo` chains (`MX.shake`, `MX.glitch`), proven forward, reverse and shuffled.
6. **Negative blur.** A spring ease on `filter: blur()` overshoots below 0 and the filter stalls. Fix: springs on transforms only.
7. **Overlapping tweens on one property** give a different result depending on seek order. `seek-check.mjs` catches it.
8. **Shell edits ate backslashes.** Heredocs and inline regex replacements lost `\d` / `\3` and corrupted a scene. Fix: edit files with an editor tool, not shell heredocs.
9. **`check` overlap / outline findings.** These were intentional slams and outline type. Fix: look first, then mark them honestly (`data-layout-allow-overlap`, `background-clip: text`).
10. **A score is not a look.** A frame caught mid-slam looks broken, and a perfect QA score has passed broken films. Fix: contact sheets at settled moments, judged by eye.
11. **A stalled builder** (40 min, no output). It was cheaper to stop it and finish the scene directly.
12. **A drop time given by ear.** It fell between two beats (2:25.83 / 2:26.37). Using it raw would have set the whole grid 172 ms off. `fit-tempo.mjs` now snaps it and prints the energy, so you can confirm where the loud section really starts.
13. **A quiet master.** A "slowed + reverb" upload measured −13.5 LUFS where the first song was −4.9, so the old music level gave a −20.7 LUFS mix. Measure the cut section and set `level` from it.
14. **Inter-sample peaks.** A hot master passed a sample-peak limiter at −0.1 dBTP. The limiter now detects true peaks with 4× oversampling.
15. **A constant 14 ms offset.** mp3 seeking put the kick a steady 14 ms early against the grid. When every window shows the same offset, shift `mediaStart` by it.
16. **The assembler refuses scene video.** `assemble-index.mjs` rejects `<video>` inside scenes by convention; the renderer is fine with it. `write-index.mjs` writes the same index.
17. **Brand colour on footage.** It read at 1.8:1 over grey footage. A heavier scrim fixed it; marking it intentional would have shipped unreadable type.
18. **Settle collision.** On the end card, two lines settling over 1.1 s crossed the CTA as it started typing. Settles should finish (or nearly) before the next element enters its zone: an expo.out glide of ~0.55 s.
19. **Repeated t=0 sets.** Calling `MX.flash`/`MX.punch` more than once on an element stacked t=0 resets that clobbered a t=0 hit. Three builders independently worked around it, so it was fixed in the kit.
20. **Capturing the product.** Upload inputs are often hidden. Expose the file input to attach test images, but never press the product's real "Send/Submit" unless the user asked for it.
21. **"Not blobby or cut up."** For a character film that should feel like ONE move: one shared world kit that every scene loads (rail, task token in screen space, HUD). Every scene join sits at the peak of a standard whip (content travels ±2000 px, expo.in / expo.out, blur 22), so the screen at a seam holds only the shared elements, the same on both sides. The kit also owns the repeated choreography.
22. **Bursts must park fast.** Twelve cards on an inOut arc (0.5 s) were still clumped when they had to drop. A burst uses expo.out (~0.3 s) and holds for a beat.
