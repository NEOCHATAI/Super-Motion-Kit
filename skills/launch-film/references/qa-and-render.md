# Assembly, QA and render

## Contents
1. Assembly order
2. `check` findings and their honest fixes
3. Looking at it (snapshots)
4. Draft render + the three measurements
5. Final render + delivery
6. CLI version hygiene

## 1. Assembly order (re-run the whole chain after any scene edit)

```bash
PLV=<the product-launch-video skill dir>; SK=<this skill dir>
node $PLV/scripts/assemble-index.mjs --storyboard STORYBOARD.md --hyperframes . --audio-meta audio_meta.json
node $PLV/scripts/transitions.mjs inject --storyboard ./STORYBOARD.md --hyperframes .
node $PLV/scripts/transitions.mjs verify --storyboard ./STORYBOARD.md --index ./index.html
node $SK/scripts/finalize-audio.mjs          # points the one <audio> at assets/bgm/mix.wav, tidies float starts
npx hyperframes lint
npx hyperframes check
```
The injector extends each outgoing scene by its transition length (a 5.468 s scene becomes 5.818 s). That's expected, not a bug. No `data-start` moves.

## 2. `check` findings, and the honest fixes

| finding | what it usually is here | fix |
|---|---|---|
| `content_overlap` on a slammed title / glitch copy / stamp over UI | intentional layering | `data-layout-allow-overlap=""` on the overlaying element **and** its text-bearing children (a `<span>`/`<i>` around a period counts) |
| `content_overlap` caught 0.1 s into a slam | a transient: the slam is still at scale 1.5 | look at the settled frame. If it reads, mark it as above; if it doesn't, fix the layout |
| `text_not_painted` on outline type | transparent fill + stroke, on purpose | `background: linear-gradient(transparent, transparent); -webkit-background-clip: text; background-clip: text;` (no visual change) |
| contrast fails | real | fix it; never mark it |
| `composition_file_too_large`, `studio_missing_editable_id`, `duplicate_media_discovery_risk` (warnings) | big hand-built scenes | fine for a render |

Don't silence a finding you haven't looked at. The goal is `check` passing honestly.

## 3. Looking at it

```bash
npx hyperframes snapshot . -o .hyperframes/review --no-end --describe false --at <t1,t2,…>
```
Take ~30–40 times: a settled moment in every scene, every big ★, every transition midpoint, and every time `check` flagged. Read the contact sheets it writes. Typical catches: a title cropped off-frame for a moment, two headlines on screen at once, a frame washed out by a flash (fine if brief), an empty half-frame during a push (fine if the outgoing scene whipped out), a blurred window held too long after a pull-back.

## 4. Draft render and the three measurements

```bash
npx hyperframes render --fps 60 --quality draft --skill product-launch-video -o renders/draft.mp4
node $SK/scripts/motion-analyze.mjs renders/draft.mp4
ffmpeg -hide_banner -nostats -i renders/draft.mp4 -vn -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:"
```
- **Motion:** "pops" must only be your intentional hard cuts (each within one frame of its eighth). There should be zero freezes, and energy should peak where the proof montage is.
- **Loudness:** ≈ −14 LUFS, true peak ≤ −1 dBTP.
- **Sync:** `node $SK/scripts/av-sync.mjs renders/draft.mp4 assets/bgm/mix.wav` → expect `0.0 ms ✓ in sync`.

## 5. Final render and delivery

`npx hyperframes render --fps 60 --quality looks -o renders/<name>-60fps.mp4` (CRF 16, about 100 MB for 49 s; ~3 min). Send the MP4 with a short report covering:
- what's in it, scene by scene;
- the numbers (check result, loudness, sync offset);
- what still needs the user: music rights, any claim you couldn't verify, anything you chose for them.

For a vertical cut (Reels/TikTok), rebuild the layouts at 1080×1920. Don't crop the 16:9 film: the slams and UI are composed for landscape.

## 6. CLI version hygiene

Projects pin `hyperframes@<version>` in `package.json`. Before rendering a resumed project, run `npx hyperframes@latest upgrade --project . --check`. If it's behind, apply the upgrade, then `npx hyperframes check`, and name the old and new versions in your report.
