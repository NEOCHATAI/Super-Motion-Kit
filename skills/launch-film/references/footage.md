# Footage as the hero (a clip instead of, or alongside, screenshots)

Worked out on a short sizzle built around one 10 s AI-generated walkthrough clip.

## 1. Map the clip before you plan anything
Make contact strips at 8 fps (`ffmpeg -i clip.mp4 -vf "fps=8,scale=320:-1,tile=11x2" -frames:v 1 strip.jpg`) and write down the source time of every *moment*: the door handle press, the whip, the corridor, the exact frame it bursts into the room. The story is built on these moments, so find them first.

## 2. The clip's best moment IS the drop
Find the clip's natural build and release (a corridor rush into a reveal, a door into a room, a dolly into a product) and cut so the release lands on the music's drop. Everything before it is the cold open; everything after is the payoff.

## 3. Pre-cut one file per scene, speed-ramped onto beats
HyperFrames plays video at a constant rate, so ramps get baked in ffmpeg (`examples/clip-plan.example.mjs`):
- Write each scene as segments `[sourceStart, sourceEnd, filmBeats]`. The script `trim`s each segment, `setpts` scales it so it lasts exactly `filmBeats × beat`, concatenates, outputs 60 fps, then `tpad` + `trim` to the exact scene length.
- **Ramp up into the drop** (e.g. a corridor at 1.2× → 1.7× → 2.2× → 2.6×, one beat each) and **slow down right after it** (0.37× under the logo slam). Speed-ups just drop frames. Slow-downs below ~0.8× need motion interpolation: `minterpolate=fps=72:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1`, done on the source resolution and only over the slow part. Check the interpolated frames for warping (foreground objects, edges). On a slow camera move it was clean.
- `minterpolate` drops the last frames, so the interpolated master ends early. Check its duration and keep segments inside it. Verify its alignment to the source by PSNR at ±1 frame (it should peak at offset 0).
- Upscale small sources once (lanczos + a light `unsharp`) and keep wrapper zooms ≤ ~1.12, because upscaled footage goes soft fast. A gentle `eq=contrast=1.06:saturation=1.07` helps it hold up under bright type.
- Pull stills from the clip for graphic scenes (proof cards, end-card background).

## 4. Mounting it in a scene
```html
<div id="f03-x-clipwrap"><!-- non-timed wrappers: punch / zoom / shake / blur these -->
  <video id="f03-x-clip" class="clip" src="assets/clip/s03.mp4" muted playsinline
         data-start="0" data-duration="2.149" data-track-index="1"></video>
</div>
```
- Never animate the `<video>` itself, and never put `data-start` on its ancestors.
- Consecutive scenes from one continuous clip should cut seamlessly, so hand off the wrapper scale: if scene N's wrapper ends at 1.05, scene N+1's must start at 1.05.
- `seek-check.mjs` shows only the video's first frame. Verify motion with the real frames in `hyperframes snapshot`, after assembly.
- **Assembly:** product-launch-video's `assemble-index.mjs` refuses `<video>` inside scenes (a workflow convention; the renderer handles it). Use `scripts/write-index.mjs` instead: same output shape, and `transitions.mjs` and `finalize-audio.mjs` work on it.

## 5. Type over footage
- A left-column scrim (`#07090f` from ~0.85 at the edge to 0 by ~x 1500) behind slammed type.
- **Brand-blue type over mid-grey footage fails contrast** (1.8:1). It needs a near-black ground under it (about 2.8 → 3:1 needed the heavier scrim) or a lighter blue. `check` flags it; fix it, don't mark it.
- Footage that is a sample (AI-generated, or not the viewer's own) carries a small `SAMPLE · …` footnote while it's on screen.
