# Licences

A summary, not legal advice. Licences change: read the original before you rely on it.

## This repository
Our own code, docs, drawn art and preview images: **MIT** ([LICENSE](LICENSE)). The MIT grant does **not** cover anything listed below.

## Included files that carry another licence
| What | Licence | Where |
|---|---|---|
| Archivo Black, Caveat, Space Mono, Inter, Anton, JetBrains Mono, Playfair Display fonts | SIL OFL 1.1 | `styles/*/**/fonts/`, licence text beside them |
| Special Elite font | Apache-2.0 | `styles/retro-story-rig/assets/fonts/`, see `NOTICE.md` there |
| Demo film (picture, ACE-Step music bed, CC0 Kenney foley; **no voice**) and the `preview.webp` loops | MIT for our picture and music; foley is CC0 (see `docs/demo/README.md`) | `docs/demo/`, `styles/*/preview.webp` |
| Product-film shots adapted from video-shotcraft | Apache-2.0 | `styles/product-film/NOTICE.md` |

## Third-party skills (fetched by the installer, not included)
| Repository | Licence | Watch out |
|---|---|---|
| [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) | Apache-2.0 | uses Remotion |
| [claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) | MIT | its reference frames are other creators' videos: study only |
| [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) | code MIT; **guides and prompts CC BY-NC 4.0** | **NON-COMMERCIAL guides.** Its licence says films you make are yours, commercial ones included. `-SkipNonCommercial` leaves it out |
| [pixelfx](https://github.com/patch-gg/pixelfx) | MIT | its gallery font is not covered |
| [cinematic-skills](https://github.com/AustinZ21/cinematic-skills) | MIT | |
| [claude-video](https://github.com/bradautomates/claude-video) | MIT | the cloud engine uploads your video to a third party; use local |
| [rea-video](https://github.com/JuneYaooo/rea-video) | Apache-2.0 | only study videos you may study |
| [threejs-skills](https://github.com/CloudAI-X/threejs-skills) | MIT | |
| [hyperframes](https://github.com/heygen-com/hyperframes) | Apache-2.0 | two skills need a paid plan; the CLI has its own telemetry |
| [ACE-Step 1.5](https://github.com/ACE-Music/ACE-Step-1.5) | MIT code and the checkpoints we used | large download |
| [claude-drawing-skill](https://github.com/cloveric/claude-drawing-skill) | MIT | optional extra |
| [bang-motion](https://github.com/bangtutorial/bang-motion) | MIT | optional extra |
| [huashu-art-motion](https://github.com/alchaincyf/huashu-art-motion) | MIT | optional extra; its showcase uses real paintings: study only |
| [vox-director](https://github.com/alisa0808/vox-director) | MIT | read only: its pipeline needs a paid cloud API the kit never uses |
| [motionmaxxing](https://github.com/Tejashmakwana/motionmaxxing) | Apache-2.0; **bundles GSAP (GreenSock no-charge licence, not open source)** | read only; used by launch-craft |
| [cinetic](https://github.com/Leonxlnx/cinetic) | MIT | read only; builds on Remotion |
| [reanimate](https://github.com/NiazMorshed2007/reanimate) | MIT | read only |
| [explainer-video](https://github.com/doorlessai/explainer-video) | MIT (code only) | engine for `explainer-studio`: picture, QA and render. Its own skill is not linked (it promotes paid services); its sound and voice are not used |
| [motion-graphics-skills](https://github.com/charlie947/motion-graphics-skills) | MIT | only `brand-intake` and `reference-to-motion` are linked |
| [gsap-skills](https://github.com/greensock/gsap-skills) | MIT; **GSAP the library has the GreenSock no-charge licence (not open source)** | optional extra |
| [motion-design-skill](https://github.com/LottieFiles/motion-design-skill) | MIT | optional extra |
| [WhisperX](https://github.com/m-bain/whisperX) | BSD-2-Clause | installed separately with pip |

## Libraries and apps
| What | Licence |
|---|---|
| GSAP | GreenSock "standard no charge" licence (not open source): https://gsap.com/standard-license |
| three.js | MIT |
| d3-geo, d3-array | ISC |
| Playwright / Chromium | Apache-2.0 / BSD-style |
| Remotion | **Remotion licence**: free for individuals and companies of up to 3 people, otherwise paid: https://www.remotion.dev/license |
| ffmpeg | LGPL or GPL depending on the build |
| NumPy, SciPy | BSD |
| librosa | ISC |
| soundfile / libsndfile | BSD / LGPL |
| Pillow | MIT-CMU |
| requests | Apache-2.0 |
| faster-whisper and Whisper models | MIT |
| rembg | MIT; each cut-out model has its own licence |

## Voices and models
| What | Terms |
|---|---|
| ElevenLabs | its terms; **free plan has no commercial rights** |
| [VoiceStudio](https://github.com/VoiceStudio-Labs/VoiceStudio) (local narrator app, v0.5.10 tested; newer line at https://github.com/debpalash/VoiceStudio is untested) | app and CLI **AGPL-3.0**; every model inside has its own licence, listed in the app's `resources/backend/config/model_licenses.json`, and non-commercial models need **your** acceptance in the app |
| [VoxCPM2](https://github.com/OpenBMB/VoxCPM) / [CosyVoice 3](https://github.com/FunAudioLLM/CosyVoice) | Apache-2.0: the engines to use for paid ads |
| OmniVoice model weights | **CC BY-NC: non-commercial** (its tokenizer adds Higgs Audio 2 and Meta Llama 3 terms); code Apache-2.0 |
| VoxCPM2, CosyVoice 3 | Apache-2.0 |
| MMAudio (not installed) | code MIT, **checkpoints CC BY-NC** |
| RobustVideoMatting (not installed) | **GPL-3.0** |

## Data, photos, sound
| What | Terms |
|---|---|
| Natural Earth map data (downloaded, used by the globe and clay styles) | public domain |
| Photos (downloaded by each style's `prepare_assets.py`, never included) | CC0, public domain, CC BY: see each style's `CREDITS.md`; CC BY needs a credit. The kinetic-type and phone styles use CC0 house photos by Wilfredo Rodriguez, NeONBRAND and SmashingIt99 |
| Sound effects (downloaded, never included) | see `sound/SOURCES.md` |

## Names and quotes
Product and company names (Claude, ElevenLabs, Instagram, TikTok and others) belong to their owners; no endorsement is implied. The newsroom example contains a short attributed quotation.
