# Demo film: "A house that grows 1% a day"

![loop](clay-demo.webp)

A 55-second vertical film in the [clay stop-motion style](../../styles/clay-3d/STYLE.md). A house grows one percent a day and the film pulls back through a football field, the Pentagon, Central Park, Delaware, the United States and the whole planet. Every frame is rendered in code (three.js, no photos, no stock footage). It is the "top of funnel" kind of film: a story first, the offer sneaked in later.

Made by [NeoChat Agency](https://neochatagency.com) with this kit.

## Files

| File | What | Size |
|---|---|---|
| `clay-demo-share.mp4` | Same film for chat apps and e-mail, 720x1280, 30 fps | 10 MB |
| `clay-demo.webp` | 6 s silent loop (planet scene), 480x854, 24 fps, for the README | 2.1 MB |
| `poster.jpg` | Still of the opening frame, 720x1280 | 91 KB |

## The narration was removed, on purpose

The original film has an AI-voice narration made on a free text-to-speech plan. Free-plan audio cannot be used commercially, so **it is not shipped here**. In its place:

- **Burned-in captions** that follow the narrator's word timings (`styles/clay-3d/voice/words.json`, words and times only, no audio). Style: Archivo Black, white, dark outline, lower third, kept clear of the bottom 400 px and the side rails that TikTok and Instagram cover. The film's own clay titles sit higher, so the two never collide.
- **A rebuilt sound track** from the film's own stems: the music bed and the sound-effect layer, with the voice never mixed in. The bed was lifted about 13 dB relative to the effects, because it no longer has to sit under a voice, and the result is mastered to about -16 LUFS integrated, true peak -1.4 dBTP.

The picture is the original render, unchanged. Everything in it is generated in code from original clay characters, so no third-party artwork appears.

## Credits

| What | Source | Licence |
|---|---|---|
| Music bed | Generated for this film with [ACE-Step 1.5](https://github.com/ACE-Music/ACE-Step-1.5) (instrumental, no vocals) | ACE-Step is MIT; the output is ours |
| Sound effects (clicks, thuds, page flips, door, plate clatter) | Kenney [Interface Sounds](https://kenney.nl/assets/interface-sounds), [Impact Sounds](https://kenney.nl/assets/impact-sounds), [RPG Audio](https://kenney.nl/assets/rpg-audio) | CC0 |
| Pops, whooshes, risers, splash, stretches, a closed-mouth "hmm" hum | Synthesized in code (`styles/clay-3d/audio/build_audio.py`). The "hmm" is a sine-harmonic synth, not a recording of a person | ours |
| Map shapes (states, coastlines) | [Natural Earth](https://www.naturalearthdata.com/) | public domain |
| Fonts | Archivo Black (titles and captions), Space Mono (small tags) | SIL OFL 1.1, text beside the fonts in `styles/clay-3d/assets/fonts/` |
| Rendering | [three.js](https://threejs.org/) r170 | MIT |

No Mixkit sounds are used in this film.

## How the audio and captions were made

1. `styles/clay-3d/audio/build_audio.py` writes the stems (music and effects) next to the mix; use the two stems, not the full mix.
2. Mix the stems without the voice: bed +13 dB, sum with the effects, then +6 dB with a limiter (`alimiter=limit=0.85` at 192 kHz, back to 48 kHz).
3. Captions: group `words.json` into clauses, split any clause longer than 24 characters into balanced pieces, write an ASS file (Archivo Black 84 px, 10 px outline, bottom margin 400 px on a 1080x1920 canvas) and burn it in with ffmpeg's `subtitles` filter and `fontsdir`.
4. Encode: x264 `-preset slow -crf 20` for the full film; two-pass 1.4 Mbit/s at 720x1280, 30 fps for the share copy.

To make your own, swap in your narrator's word timings and your own stems, and keep the same caption style so films from the kit look related.
