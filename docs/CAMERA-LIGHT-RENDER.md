# Camera, light and render: making 3D and animation look smooth and expensive

Cheap-looking 3D is rarely a modelling problem. It is a short list of fixable things: a camera that stops, flat light, no depth, easing that is linear or twitchy, a frame rate that stutters, and a render that was never looked at. This file is that list, with the values we used.

Where a number comes from another project's notes, it is marked and linked. Treat every value as a **starting point you then match against a reference** (the loop in [TASTE.md](TASTE.md)), not a law.

Contents: [1 Motion that reads as smooth](#1-motion-that-reads-as-smooth) · [2 Camera vocabulary](#2-camera-vocabulary) · [3 Lighting by style](#3-lighting-by-style) · [4 Depth cues](#4-depth-cues) · [5 Render settings](#5-render-settings) · [6 Performance](#6-performance) · [7 The failure list](#7-the-failure-list)

---

## 1. Motion that reads as smooth

**Smooth is the floor, pace is the point.** A film that only glides was rejected as "slow and drags". Smooth landings are what separate a film from a slideshow; a change on most beats is what makes it watchable.

### Frame rate
- **Render at 60 fps** for pure-HTML and canvas styles (HyperFrames). 60 fps was called clean.
- A heavy 3D render may drop to 30 fps (the cartoon 3D film did, at 304 MB for 54 s because of crowd detail). Say so in the report. The 30 fps film still feels smooth only if the camera always moves; if you must choose, cut samples or resolution before cutting frame rate.
- **A frame is a pure function of time.** Never accumulate state frame to frame. A render that can be sought to any time gives the same picture, so a re-render or a scrub never changes the result.
- Hand-animated looks may change drawings on twos (12 drawings a second) while camera, cuts and text move every frame. The line boil is a choice; the camera is not allowed to boil.

### Easing and springs
| Use | Ease | Why |
|---|---|---|
| Landing of a card, panel or phone | spring with ~8 to 12% overshoot (damping ratio about 0.63 to 0.56) | Weight: it arrives, overshoots a little, settles |
| Landing of a chip, pill or badge | spring with ~19% overshoot (damping ratio about 0.47) | Small things bounce more |
| Large type that must not wobble | critically damped (0% overshoot) | Overshoot on big type looks like a bug |
| Camera glide between framings | smootherstep or `power3.inOut`, 18 to 40 frames at 30 fps (0.6 to 1.3 s) | It starts and stops without a visible jerk |
| Whip pan, speed-ramped cut | exit with `power4.in` over about 0.18 s (travel about 1,400 px, blur about 28 px); the next scene resolves from 1.06 scale and a 12 px blur | Fast exit, soft entry, cut hidden in the blur (kinetic-type film) |
| Arrival on a map or board | ease-out-back, **6 to 8% overshoot, 0.45 to 0.7 s** (isometric map film) | Enough overshoot to feel physical |
| Settling text or a number | `expo.out` ~0.55 s | Finishes before the next element enters its zone |

(Overshoot to damping ratio: overshoot = e^(-pi z / sqrt(1 - z^2)). 8% gives z of about 0.63, 12% about 0.56, 19% about 0.47. Spring presets used by the `launch-film` skill: window about 8%, card about 12%, pop about 19%, soft 0%.)

**Rules that stop it breaking**
1. **Springs on transforms only** (x, y, scale, rotation). A spring on opacity or blur overshoots below zero, a negative blur stalls the filter.
2. **One owner per property.** Overlapping tweens on one property render differently depending on the seek order.
3. **Never tween `left`/`top` for camera moves.** Browsers snap those to whole pixels. Use transforms.
4. **Overlap and follow-through.** Neighbours trail the lead by a sixteenth to an eighth of a beat; never start two big movers at the same instant; cascades stagger 0.04 to 0.12 s.
5. **Motion blur on fast travel** (over about 300 px): peak it mid-move, keep it under about 30 px and short. Big blurred areas are expensive.
6. **Nothing teleports.** Every state change is a motion. A hard cut is a deliberate effect.
7. **No dead hold longer than a beat.** If an element must hold, let the camera creep: 0.15 to 0.35% scale per frame (30 fps), up to about 0.6% on a punch word. The cartoon 3D notes record "no static hold of 4 frames or more".
8. **Shakes** chain explicit `fromTo` segments. Keyframe arrays leave their first value behind when scrubbed backwards. Impact shakes flip sign every frame and decay over about 7 frames.
9. **Characters move.** Walk bob 3 to 7% of body height, lean 1 to 7 degrees, planted feet, blinks every 0.5 to 2.3 s lasting 4 frames (cartoon 3D notes). Sliding cut-outs are not animation.

## 2. Camera vocabulary

Name every move precisely (the `shot-director` skill has all 22 with example prompts and a failure checklist). The pairs people confuse:

| Move | Camera does | Use it for | Don't confuse with |
|---|---|---|---|
| Static / locked-off | nothing | a sudden event landing harder; dense information | a tripod pan |
| Pan / tilt | turns in place | surveying a space; reveals; height | truck / pedestal (those move the camera) |
| Whip pan | a fast pan smeared by blur | hiding a cut; snapping to a reaction | "moves fast" |
| Push in / pull out | travels toward or away | a realisation; intimacy; widening a reveal | zoom (changes the lens) |
| Zoom / crash zoom | changes focal length | a deliberate flat, punchy emphasis | push in |
| Rack focus | focus moves between depths | connecting two things in one shot | a cut |
| Truck | slides sideways | parallax, a side reveal past a wall | pan |
| Pedestal | rises or sinks with a level lens | clearing an obstacle | tilt, crane |
| Orbit | circles the subject | showing 3D form; the end card | a slow rotation of the subject |
| Crane / aerial | rises on an arc, changes angle | establishing scale; revealing a crowd | pedestal |
| Dolly zoom | camera one way, lens the other | vertigo, a shock | plain zoom |
| Combined move | two moves at once | a signature shot, once | several moves stacked in a short shot |

**Camera rules**
- **One main move per shot.** Stacking "push, orbit, climb, pull out" in a few seconds loses space and subject.
- **Direction needs a start and an end.** "Pan right" runs forever. Write "start on the doorway, pan right to the window, stop at medium".
- **Every shot moving removes the viewer's reference.** One static shot makes the next move hit harder.
- **Keep screen direction** across a sequence unless the story turns.
- **Show scale.** A huge thing with nothing of known size in it reads small. Add a figure, a car, a window.
- **Place one still moment** (a hold and near silence) before the biggest beat.
- **Frame 0 is the cover.** Do not open on black, an empty frame or half-typed text.
- **Hard cuts** on big jumps only; otherwise glide. Rolls of 4 to 5 degrees (cartoon notes). No hand-held float in a stylised film; give handheld a controlled strength if you use it.
- **Keep the camera out of geometry.** Props nearer than about 2 m to a lens become huge cut-off blobs at the frame edge; re-check every prop near a camera's new position. Add sight-line culling so nothing blocks a camera ray.
- **Do not let the camera fight the subject.** Decide whether it meets them, waits, or backs away.

## 3. Lighting by style

Light is what makes a cheap model look expensive. In each style the recipe is **one key, one fill, one rim, soft shadows, and a colour difference between light and shade**.

### Clay stop-motion 3D (three.js, GPU)
Warm, premium, slow to render. From the clay style's studio code:
- **Key:** a directional light, warm white (`0xfff0dc`), casting soft shadows from a 2048 px shadow map with a small normal bias. Shadows are softened by **moving the key across its softbox** over many sub-frames.
- **Fill:** a hemisphere light (sky warm white, ground a warm brown) at about 0.55 intensity.
- **Rim:** a second directional light (`0xffc89a`, about 0.7) from behind-left, so edges separate from the ground.
- **Sky light:** contact darkening (ambient occlusion by hand) from a cosine-weighted hemisphere of lights, slightly lifted off the horizon.
- **Camera lens:** a real aperture and a tiltable focus plane, so out-of-focus areas bloom the way a macro lens does.
- **Finish:** exposure about 1.2, vignette about 0.3, grain about 0.02, a soft drop shadow under the clay lettering. Clay materials need subtle surface noise and bump, never a flat colour.
- **Animate on twos** (hold each pose two frames) for the stop-motion feel.

### Cartoon characters in a 3D world (three.js inside Remotion)
Values from the [claude-animated-shorts notes](https://github.com/mromidev/claude-animated-shorts) (MIT), measured against a reference:
- **Day:** sun azimuth 75, elevation 48; lit colour about (1.58, 1.5, 1.33), shade colour about (0.30, 0.29, 0.36) with a **cool tint only in shade**; sky top `#3e7fd2` to horizon `#b8d0ec`; **fog = horizon colour**, 25 to 300 m; saturation 1.08.
- **Golden hour:** a low, backlit sun (azimuth 6, elevation 7), key warm toward `#FFB36B`, **violet-blue shade (never brown)**, peach fog from 50 m, sun disc plus bloom, contact blobs under characters. Inner rim light on heads and torsos only: an offset outer copy turns every hat into a picture frame.
- **Ink lines:** near-black `#030303` to `#0b0a0c`, about 5 px near to 3 px far at 1080 wide, on silhouettes, depth jumps and creases only. No line at wall/floor joins or the horizon. Characters carry their own plum ink and are never outlined by the world ink.
- **Cards lit by the scene light**, not emissive, so characters sit in the world. Eyes about 0.26 head widths apart; no blush; faces at brightness about 0.93.
- **Colour:** median luma about 0.57 by day; blacks not crushed (5th percentile about 0.23). Albedos: muted brick, cream, ochre, terracotta; saturation about 35% below "storybook". Never lemon yellow or lavender on lit faces.
- **Post order:** ink pass, then lens blur, then bloom (threshold 1.0 so only HDR emissives glow), then neutral tone map, then grade, with MSAA. Ink in the same merged pass as the blur gets overwritten: keep it its own pass **before** the blur.

### Isometric data map (three.js or SVG-3D)
- **Orthographic** camera at an elevation of about 36 to 42 degrees for the map; a short **perspective drop** (field of view about 60) for the street-level step. Ground a deep ink navy with a faint isometric dot lattice, 10% grain and a vignette.
- **Flat-shaded pastel houses** with slate and terracotta roofs; one hero object in a warm accent with a glow ring; sun upper left, **fill from the right so no face goes black**.
- **Camera glides on every scene** (0.3 to 0.6 world units a second) and arrives on springs: ease-out-back, 6 to 8% overshoot, 0.45 to 0.7 s.
- **Charts as objects:** towers grow slab by slab (one slab per percentage point, 14 ms apart) with a small squash on landing, a tick per five slabs as a continuous roll.
- **Depth cues** here: tilt-shift blur strips at top and bottom, fog on the street dolly, speed-based motion blur on camera moves.

### Flat 2D and poster styles
No lighting, so depth comes from **layers**: ground, mid panels with 2-layer soft shadows and 1 px hairlines, foreground callouts, parallax between them, a large soft drifting glow behind the subject, and a grain or paper texture. Colour in few, saturated blocks.

## 4. Depth cues

A flat frame has none of these. Add at least three.

| Cue | How | Values we used |
|---|---|---|
| **Depth of field** | Blur what is not the subject; focus on the eyes or the hero object | Cartoon notes: on about a third of screen time (close-ups and mediums), circle of confusion about 10 to 16 px at 1080; wides and aerials stay sharp. Clay: true lens blur from many sub-frames |
| **Fog / haze** | Fog colour equals the horizon colour; far objects fade to it | 25 to 300 m by day (cartoon). In flat styles: a gradient and lower contrast far back |
| **Rim light** | A bright edge that separates subject from ground | Warm, from behind and above, inner only |
| **Contact shadows** | A dark soft blob under every object that touches the ground | About 0.5 opacity tight under the feet plus a longer tail in the sun direction |
| **Soft shadows** | Shadow map plus softening (many light positions, or PCF) | 2048 px map, small normal bias; in clay, average many key positions |
| **Ambient occlusion** | Darken creases and contact | A sky-light hemisphere pass, or a screen-space pass |
| **Parallax** | Layers move at different speeds | Foreground props in about a third of shots |
| **Scale references** | Something of known size in frame | A person, a car, a door |
| **Atmospheric colour** | Cool in shade, warm in light | Shade tint blue-violet, never brown |
| **Bloom** | Glow on emissives only | Threshold 1.0, intensity about 0.5 |
| **Vignette and grain** | Edges slightly darker; a faint texture | Vignette 0.28 to 0.34, grain about 0.02 (drop grain if it quadruples the file) |

## 5. Render settings

| Setting | Value | Why |
|---|---|---|
| Resolution | 1080x1920, 9:16 | Reels, Shorts, TikTok. Lower than 1080 wide looks soft at phone size |
| Frame rate | 60 fps (30 fps only for a heavy 3D scene) | Smooth is the floor |
| Colour | sRGB output, neutral tone mapping; keep highlights out of clipping | Filmic curves can wash out flat styles |
| Anti-aliasing | MSAA 4 for 3D, or render at 2x and downsample for thin lines | Ink lines shimmer without it |
| Shadow map | 2048 | Bigger is slower and rarely visible at phone size |
| Samples (accumulated exposures) | 36 to 40 per frame for clay look-development stills; fewer for drafts | Quality scales with samples; use `--sheet` stills first |
| Codec | H.264, high bitrate master; a smaller `-share.mp4` under 30 MB for messaging apps | A heavy master can be 300 MB |
| Safe zone | key text between x 110 to 970 and y 300 to 1250 | Platform UI covers the rest |
| Looks first | render a contact sheet of **settled** moments and look before a full render | A frame caught mid-slam looks broken; a perfect QA score has passed broken films |
| Render order | stills, one short clip, then full | A full render is minutes to an hour |
| Parallelism | **one heavy render at a time**; concurrency 2 for Remotion; stop only processes you started, by PID | Parallel builders have killed each other's renders |
| Preload | Preload and decode every image behind a "delay render" call and fail loudly | Remotion does not wait for plain `<img>`; a render silently missing pictures looks fine until you look |
| GPU | Real GPU needed for the clay style (Direct3D 11). 2K renders can be about 4 fps for heavy scenes | Plan the machine time |

## 6. Performance

**Draw calls decide whether a heavy scene renders at all.** Each visible mesh is a draw call. Watch `renderer.info.render.calls`.

| Technique | Use |
|---|---|
| **Instancing** (`InstancedMesh`) | Crowds, trees, windows, tiles. The cartoon crowd film ran about 50 draw calls a frame with up to 200,000 instances; escalation was just a bigger instance count in the same scene, no new draw calls |
| **Batching** (`BatchedMesh`) | Many different small geometries that share a material |
| **Merged geometry** | Static scenery |
| **Texture atlas, two resolutions** | A crowd of cards: a 0.64-scale atlas near, a 0.32-scale atlas far |
| **Level of detail** | Hero cards at full resolution, the crowd on the atlas |
| **Cull what is not seen** | Frustum culling per instance; sight-line culling for cameras |
| **Avoid** `transparent` + `DoubleSide` on many meshes (drawn twice) and transmission materials (every opaque object drawn again) | |
| **Dispose** | `geometry.dispose()`, `texture.dispose()`, `material.dispose()` after a shot that you will not revisit |
| **Fog and blur on the foreground** | Foot-of-frame blur and ground fog keep a near crowd from reading as noise |
| **Cap pixel ratio** | Do not render at a device pixel ratio above what the output needs |
| **Render in parts** (`--from` / `--to`) and join with ffmpeg | Long clay films |

Dense crowds at 100,000 and a million become carpets of heads that are noisy at phone size. Use fog, foot-of-frame blur, a stadium bowl outline or one coloured hero to give the eye a place to rest.

## 7. The failure list

Check every film against it before you show it.

**Motion**
- The camera stops, or a hold lasts more than a beat. Add a creep.
- Springs on opacity or blur; overlapping tweens on one property; `left/top` camera moves.
- Everything moves at once, with no hold anywhere. Place one still moment before a bang.
- Settles still moving when the next element lands.
- One smooth glide with no pace; or a fast cut film with no smooth landings.
- Characters slide as cut-outs; sitting characters sink into the sofa; hair passes through hats; bodies phase into each other. Run a contact check.

**Camera**
- Too many moves in one short shot; a move with no start or end; screen direction flips.
- Cameras inside houses or behind props; props too close to a lens.
- No scale reference; nothing to give a wide shot size.
- Frame 0 is not a thumbnail.

**Light and depth**
- Flat light: no key, no rim, no colour difference between light and shade.
- Brown shadows instead of cool ones (or the reverse for golden hour).
- Pure black faces on one side of an isometric block.
- No depth cues at all: no blur, no fog, no parallax, no contact shadows.
- Offset outer rim copies that turn objects into picture frames.
- Ink lines on every join, or lines of constant thickness at all distances.
- Heavy bloom washing out bright backgrounds; bloom on non-emissives.
- Banding in gradients: add 1 to 2% grain or dither.

**Layout**
- Text outside the safe zone; cards stacked; text bleeding out of its card. Measure ink boxes before rendering.
- Small objects floating in empty space; a blank bottom third.
- A style chosen for cleverness rather than for scroll-stopping.

**Render**
- A scene that is not a pure function of time, so a re-render differs.
- Missing pictures in a final render because images were not preloaded.
- A render that was never looked at; "QA passed" in place of a human looking.
- A picture that drifted off the music because a tagged BPM was slightly wrong (fit the real tempo first with `beat-map`).
- Two heavy renders at once on one GPU.

See [TASTE.md](TASTE.md) for the maker's own verdicts and [HOOKS-AND-STORY.md](HOOKS-AND-STORY.md) for pacing. Tools: `shot-director`, `threejs-lighting`, `threejs-postprocessing`, `threejs-performance`, `hyperframes-animation` (see [REFERENCES.md](REFERENCES.md)).
