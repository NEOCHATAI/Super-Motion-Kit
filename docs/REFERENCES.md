# References: every tool, repo, model, source and style we used

Every row has the real URL, the licence as we read it, what we used it for, and what to watch for. Licences change: **open the linked page before you rely on a row.** This is not legal advice.

**How it was checked.** URLs were opened on 2026-12-09. "GitHub API" in a licence cell means the repository's declared licence was read from `api.github.com` that day. Anything we could not open or confirm is marked **(not verified)** and listed at the end of this file. Pinned commits for the third-party skills are in [`skills.lock.json`](../skills.lock.json); the summary of licences is [`LICENSES.md`](../LICENSES.md).

**House rule on other people's work.** Study formats and techniques; never copy another creator's footage, characters, script, voice or look, and never name another creator's video in your own captions. Where a source below is a creator's reference material, it is for private study only.

Contents: [1 Render and build](#1-render-and-build) · [2 Skills](#2-claude-skills) · [3 3D and camera](#3-3d-camera-and-lighting-knowledge) · [4 Voice](#4-voice-and-narration) · [5 Music](#5-music) · [6 Sound effects](#6-sound-effects) · [7 Fonts](#7-fonts) · [8 Photos and data](#8-photos-maps-and-data) · [9 Style and learning sources](#9-style-and-learning-sources) · [10 Platform sources](#10-platform-sources) · [11 Do not use](#11-do-not-use-or-use-only-with-care) · [12 Not verified](#12-could-not-verify) · [13 Style and craft libraries](#13-style-and-craft-libraries-added-2026-12-11)

---

## 1. Render and build

| Name | URL | Licence | What we used it for | Watch out |
|---|---|---|---|---|
| Claude Code | https://claude.com/claude-code | Anthropic terms | The agent that writes the scripts, scene code and QA | Your own account and plan; building a film uses a lot of usage |
| HyperFrames | https://github.com/heygen-com/hyperframes · docs https://hyperframes.heygen.com | Apache-2.0 (GitHub API); docs say renders have no watermark | Most styles: an HTML composition rendered to MP4, every frame a pure function of time | Needs Node.js 22.19+ and ffmpeg. Two of its skills (`reverse-any-video`, `style-sampling`) need a paid HyperFrames plan. The CLI has its own telemetry setting. Pin the version used by the style |
| Remotion | https://www.remotion.dev · licence https://www.remotion.dev/license · AI docs https://remotion.dev/docs/ai/claude-code | Remotion licence (source-available; GitHub API shows NOASSERTION). Free for individuals and companies of up to three people; larger companies need a company licence (read 2026-12-09) | Used by the cartoon-3D and product-film styles | Not MIT. Check the licence for your team size |
| three.js | https://threejs.org · https://github.com/mrdoob/three.js | MIT (GitHub API) | Clay 3D, cartoon 3D world and isometric map styles | Version-pin; examples change between releases |
| GSAP | https://gsap.com · licence https://gsap.com/standard-license | GreenSock "standard no charge" licence, **not open source** | Timelines and eases in HyperFrames films | Read the licence for your use; do not redistribute GSAP files in a competing animation tool |
| d3-geo / d3-array | https://github.com/d3/d3-geo | ISC | Globe and map projections for the flat 2D globe | |
| Playwright / Chromium | https://github.com/microsoft/playwright | Apache-2.0 (GitHub API) | Headless frames for the canvas styles; page capture | Set `PLAYWRIGHT_BROWSERS_PATH` to a roomy drive |
| ffmpeg | https://ffmpeg.org · https://ffmpeg.org/legal.html | LGPL or GPL, depending on the build | Encode, speed-up (`atempo`), mix, loudness | Build matters if you redistribute it |
| Node.js, Python | https://nodejs.org · https://www.python.org | their own | Build scripts, tools | Python 3.10 to 3.13 for the kit's tools |
| uv | https://docs.astral.sh/uv/ | MIT or Apache-2.0 | Python environments for ACE-Step | |
| NumPy, SciPy, Pillow, requests, soundfile | https://numpy.org · https://scipy.org · https://python-pillow.org · https://requests.readthedocs.io · https://github.com/bastibe/python-soundfile | BSD / MIT-CMU / Apache-2.0 / BSD | Audio and image tools | soundfile uses libsndfile (LGPL) |
| librosa | https://librosa.org · https://github.com/librosa/librosa | ISC (GitHub API) | `beat-map`: tempo, beats, drops | |
| faster-whisper | https://github.com/SYSTRAN/faster-whisper | MIT (GitHub API) | Word timings from the finished voice | Spoken rare names come out misspelt: correct from the script |
| rembg | https://github.com/danielgatis/rembg | MIT (GitHub API); **each cut-out model has its own licence** | Cutting out photo subjects for sticker borders | Check the model you pick (for example [RMBG-1.4](https://huggingface.co/briaai/RMBG-1.4), whose licence differs) |
| yt-dlp | https://github.com/yt-dlp/yt-dlp | Unlicense (GitHub API) | Used by the `watch` skill to fetch a reference clip to a temp folder for frame study | Download only what you may study, delete it afterwards, never re-upload it, mind each platform's terms. The `trend-hunt` skill does not download anything |
| Mermaid | https://mermaid.js.org | MIT | Diagrams in these docs | |

## 2. Claude skills

Installed by `install-skills.ps1` from `skills.lock.json` (never copied into the repo, except the kit's own).

| Skill | URL | Licence | What we used it for | Watch out |
|---|---|---|---|---|
| hyperframes (+ cli, core, creative, animation, audio, keyframes, registry, media-use, general-video, product-launch-video) | https://github.com/heygen-com/hyperframes | Apache-2.0 | The renderer contract, motion rules, about 450 ready-made blocks, media sourcing | Two versions are pinned (see the lock). `reverse-any-video` and `style-sampling` need a paid plan |
| video-shotcraft | https://github.com/Vincentwei1021/video-shotcraft · gallery https://vincentwei1021.github.io/video-shotcraft | Apache-2.0 (GitHub API) | Product promos from real pages; 124 shot cards, source for the product film shots | Uses Remotion. Freesound search inside it: check each sound's licence |
| claude-animated-shorts → `cartoon-3d-short` | https://github.com/mromidev/claude-animated-shorts | MIT code and docs | 55 to 70 s cartoon-in-3D story shorts (the cartoon 3D style); its notes hold camera, lens, light and ink numbers | Its `references/frames` are **another creator's frames, licensed for style study only**: never copy or republish them |
| lemo-opuscar | https://github.com/lemomo-ai/lemo-opuscar | Code MIT; **guides and style prompts CC BY-NC 4.0** (GitHub API shows NOASSERTION because the licence is per file; mapping in its `LICENSE`/`REUSE.toml`) | Code-rendered named styles; its Technique guide for voice checks | Non-commercial guides: use them as your own instructions and do not republish them. `install-skills.ps1 -SkipNonCommercial` leaves it out |
| pixelfx | https://github.com/patch-gg/pixelfx | MIT (GitHub API) | 244 pixel-art effects, game-style juice | Its gallery font is not covered |
| cinematic-skills → `shot-director`, `still-to-film` | https://github.com/AustinZ21/cinematic-skills | MIT (GitHub API) | Shot lists, the 22 camera moves, failure checklist | Written for AI video prompts; we use it to plan shots in code |
| claude-video → `watch` | https://github.com/bradautomates/claude-video | MIT (GitHub API) | Watch a reference video (frames plus transcript) to study it | Use the **local** engine only: the cloud engine uploads the video to a third party |
| rea-video | https://github.com/JuneYaooo/rea-video | Apache-2.0 (GitHub API) | Reverse-engineer how a reference was made, shot by shot | Only study videos you may study |
| threejs-skills (13 skills) | https://github.com/CloudAI-X/threejs-skills | MIT (GitHub API) | Lighting, materials, post-processing, shaders, animation, performance for the 3D styles | |
| ACE-Step 1.5 (used by the `ace-music` skill) | https://github.com/ACE-Music/ACE-Step-1.5 · weights https://huggingface.co/ACE-Step/Ace-Step1.5 | MIT code (GitHub API); weights MIT per the kit's earlier check | Original instrumental music beds | ~15 GB of weights, an NVIDIA GPU; the older `ACE-Step/ACE-Step-1.5` GitHub path redirects here. Always listen: output can drift from the prompt |
| `beat-map`, `ace-music`, `launch-film`, `trend-hunt`, `niche-adapter` | this repo, `skills/` | MIT | Kit's own | |

## 3. 3D, camera and lighting knowledge

| Source | URL | Licence | Used for |
|---|---|---|---|
| three.js docs and examples | https://threejs.org/docs | MIT | Lights, shadows, tone mapping, post-processing |
| Remotion + three.js (`@remotion/three`) | https://www.remotion.dev/docs/three | Remotion licence | Rendering three.js inside Remotion (cartoon 3D) |
| Kenney asset kits (3D) | https://kenney.nl/assets | CC0 | Props for the cartoon 3D world, recoloured |
| The 22 camera moves | `shot-director` skill (above) | MIT | Naming moves precisely |
| Measured look numbers (ink width, fog distances, lens blur) | `claude-animated-shorts` `SKILL.md` | MIT | Starting values in [CAMERA-LIGHT-RENDER.md](CAMERA-LIGHT-RENDER.md) |

## 4. Voice and narration

| Name | URL | Licence | What we used it for | Watch out |
|---|---|---|---|---|
| ElevenLabs (v4 voices) | https://elevenlabs.io · terms https://elevenlabs.io/terms-of-use · pricing https://elevenlabs.io/pricing | Its terms. Pricing page: the Free plan does not list commercial use; the commercial licence starts on a paid plan (read 2026-12-09) | The narrator for top films: one call for the whole script, then speed-up and level | **Free-plan audio is not for commercial posts, and upgrading later does not make old takes commercial: regenerate on a paid plan.** Never fire a generation twice to "retry". Never clone a voice you do not own. API keys go in an environment variable, never in a file |
| VoiceStudio | https://github.com/VoiceStudio-Labs/VoiceStudio · the README says development has moved to https://github.com/debpalash/VoiceStudio | **AGPL-3.0** (GitHub API; its bundled CLI carries AGPL-3.0 notices). Model weights, voices and generated output have **their own licences**, shown in its Model Manager and recorded in `resources/backend/config/model_licenses.json` in its install folder | A local narrator app with a CLI (`voicestudio speak ...`), used for middle films and the locked-voice narrator tool | **The one licence step you approve yourself:** the default OmniVoice engine needs a local licence acknowledgement, and the Higgs tokenizer terms can only be accepted in the app's Model Catalogue (the CLI cannot). Claude never accepts a licence for you. Keep its data and models on a roomy drive; its Python runtime must stay in its own folder |
| OmniVoice | https://huggingface.co/k2-fsa/OmniVoice · https://github.com/k2-fsa/OmniVoice | Code Apache-2.0 (GitHub API). **Weights CC BY-NC** ("due to constraints from its training data", model card read 2026-12-09); the audio tokenizer adds Higgs Audio 2 and Meta Llama 3 terms (per VoiceStudio's licence file) | The default VoiceStudio engine; it won a blind A/B/C by ear | **Non-commercial.** Free to run is not cleared for business marketing. Do not use for ads. Use VoxCPM2 or CosyVoice 3 for paid or commercial work |
| VoxCPM2 | https://huggingface.co/openbmb/VoxCPM2 · https://github.com/OpenBMB/VoxCPM | Apache-2.0 (model card and GitHub API) | A permissive local engine (30 languages, 48 kHz) | Short phrases drift in pitch on cloned voices |
| CosyVoice 3 | https://huggingface.co/FunAudioLLM/Fun-CosyVoice3-0.5B-2512 · https://github.com/FunAudioLLM/CosyVoice | Apache-2.0 (model card; GitHub API reports the repo now at `QwenAudio/CosyVoice`, same licence) | Another permissive engine | |
| `narrate.py`, `prep_voice.py`, `level_voice.py` | this repo, `tools/` | MIT | Phrase-by-phrase takes, 1.1x, level every phrase | Voice reference clips must come from a voice you own or designed |
| Windows system voices (SAPI) | n/a | n/a | **Never used for finished work**: judged "robotic" | |

## 5. Music

| Name | URL | Licence | Used for | Watch out |
|---|---|---|---|---|
| ACE-Step 1.5 | see section 2 | MIT | One original bed per film, 19 LU under the voice | Your own generated music is yours; never ship a track you did not make or license |
| Kenney Music Jingles | https://kenney.nl/assets/music-jingles | CC0 | Short jingles | |
| beat-map (librosa) | section 1 | ISC | Fit the true tempo of any song you have the right to use | A tagged BPM can be slightly wrong; the picture drifts |
| MMAudio (not installed) | https://github.com/hkchengrex/MMAudio | Code MIT; **checkpoints CC BY-NC 4.0** (README read 2026-12-09) | Considered for audio-from-video | Non-commercial checkpoints: organic posts only, never ads |

## 6. Sound effects

No audio file is stored in this repository. Download packs yourself and read each licence. Layout and cues: [`sound/SOURCES.md`](../sound/SOURCES.md), [`sound/SOUND-DESIGN.md`](../sound/SOUND-DESIGN.md).

| Pack | URL | Licence | Used for | Watch out |
|---|---|---|---|---|
| Kenney Interface Sounds | https://kenney.nl/assets/interface-sounds | CC0 | Ticks, taps, UI | |
| Kenney Impact Sounds | https://kenney.nl/assets/impact-sounds | CC0 | Landings, thuds, bangs | |
| Kenney RPG Audio | https://kenney.nl/assets/rpg-audio | CC0 | Cloth, book flips, footsteps | |
| Kenney UI Audio | https://kenney.nl/assets/ui-audio | CC0 | Clicks | |
| Kenney Digital Audio | https://kenney.nl/assets/digital-audio | CC0 | Digital blips | |
| Mixkit free sound effects | https://mixkit.co/free-sound-effects/ · licence https://mixkit.co/license/ | Mixkit "Sound Effects Free" licence: use in your films, **do not redistribute the files** | Whooshes, swooshes, notifications | Credit as the licence asks; confirm terms on the licence page (the summary page did not show the text when read) |
| Keyboard Soundpack #1 (unicaegames) | https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes | CC0 as listed on the page | Every typed letter and key click | Our local pack folder had no licence file: confirm on the page. The match between the page and our local folder name is **(not verified)** |
| Owlish Media packs | search https://opengameart.org for "Owlish Media" | CC0 as listed when downloaded | Paper, UI, clips | The pack page did not load for us (HTTP 403): **(not verified)**; keep the licence file with the pack |
| OpenGameArt in general | https://opengameart.org | per file: CC0, CC BY, CC BY-SA, GPL | More foley | Read each file's licence. CC BY needs credit; CC BY-SA and GPL can force licence terms on your film: avoid |
| Freesound | https://freesound.org | per file | Specific recorded sounds (see `sound/SOURCES.md` for the ids used) | CC0 is free; CC BY needs a credit in the caption; **never CC BY-NC in an ad** |
| Sonniss GDC game audio bundles | https://sonniss.com/gameaudiogdc/ | Royalty-free licence per bundle (read the page) | Considered for foley | The download is behind a bot check: the user must download it themselves |
| BBC Sound Effects | https://sound-effects.bbcrewind.co.uk | **Personal, educational and research use only** | **Never used in our posts** | See section 11 |
| Made in code | `tools/make_sfx.py`, `skills/launch-film/scripts/make-sfx.mjs` | MIT | Roll textures and risers only | **Not for hits you want to sound real**: synth beeps were rejected |

## 7. Fonts

Rule: use a font only if its licence allows commercial use in video (**SIL OFL**, or an explicit free-commercial licence). Save the licence file beside the font and list it in the film's credits. "Free for personal use" fonts are never used. Display faces are for styled films (collage, editorial), not for caption text, which stays native-looking.

| Source | URL | What it is | Watch out |
|---|---|---|---|
| uncut.wtf | https://uncut.wtf | A catalogue of 163 contemporary typefaces; its page says they are free for commercial use | The page does not name one licence for all: check each font's own licence text |
| Use & Modify | https://usemodify.com | A curated collection of open-source typefaces (OFL, Apache-2.0, MIT, GPL, public domain, each listed on the font's page) | Each font has its own licence: read it. GPL fonts can have embedding terms |
| Free Faces Gallery | https://www.freefaces.gallery | A curated gallery of free typefaces, "available under a variety of free licences" | It points to each font's source. Licence is the source's, not the gallery's |
| Google Fonts | https://fonts.google.com · https://github.com/google/fonts | Mostly OFL | We used Archivo Black, Caveat, Inter, Space Mono, JetBrains Mono, Share Tech Mono, Anton, Barlow Condensed, Manrope, Space Grotesk; check the licence file in each family folder |
| Liberation Sans | https://github.com/liberationfonts/liberation-fonts | SIL OFL 1.1 | A metric-compatible web-UI face for the retro desktop style | |

Faces we looked at in a style reference: Redaction, La Colère, Space Grotesk, Haskoy. Check each licence before using.

## 8. Photos, maps and data

| Name | URL | Licence | Used for | Watch out |
|---|---|---|---|---|
| Wikimedia Commons | https://commons.wikimedia.org | **Per file** (CC0, public domain, CC BY, CC BY-SA...) | Real photos for collage films | Read the licence on every file page. CC BY-SA needs share-alike on the adaptation. Record author and licence in `CREDITS.md` |
| Openverse | https://openverse.org | Aggregator of openly licensed media, per item | Searching CC0 and public-domain photos with no key | Site returned 403 to our automated fetch: **(not verified)**. Open each item's source page for the real licence |
| Pexels | https://www.pexels.com/license/ | Pexels licence: free for commercial use, attribution optional (read 2026-12-09) | Stock photos and video | Do not imply that a person or brand endorses you; do not resell unaltered |
| Pixabay | https://pixabay.com/service/license-summary/ | Pixabay content licence: free to use, no credit required (read 2026-12-09) | Stock photos | Recognisable trademarks or people have extra limits; you are responsible for third-party rights |
| Unsplash | https://unsplash.com/license | Unsplash licence | Stock photos | Page blocked our automated fetch: **(not verified)** |
| Natural Earth | https://www.naturalearthdata.com · https://github.com/nvkelso/natural-earth-vector | Public domain | World and state shapes for globe films | |
| US Census, state areas | https://www.census.gov/geographies/reference-files/2010/geo/state-area.html | US government data | Area comparisons | Use the total, not land only, and say which |
| Our World in Data, land use | https://ourworldindata.org/land-use | CC BY | Land-use shares | Credit it |
| ECB euro reference rates | https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml | ECB reuse policy | Dated currency conversion | Cite the day you used |
| NAR Profile of Home Buyers and Sellers | https://www.nar.realtor/research-and-statistics/research-reports/highlights-from-the-profile-of-home-buyers-and-sellers | NAR copyright | One sourced survey statistic in a middle film | Quote the exhibit exactly and say what it measures |

Third-party photos in a **preview** become drawn placeholders (`tools/placeholder.py`). Real faces and likenesses are never used.

## 9. Style and learning sources

| Source | Where | Used for | Note |
|---|---|---|---|
| **Collage explainer look** (cream paper or cardboard ground, cut-out photos with white sticker borders, halftone, a big yellow circle behind the subject, starbursts, hand-drawn arrows and scribbles, torn paper, grunge and glitch overlays, chromatic aberration on moves, heavy grotesk type, yellow highlighter on key words) | the `style-sampling` skill's "Collage Explainer" style; the maker's `styles/paper-collage` | The paper-collage style | The look is the established explainer-journalism look; we describe it generally and link no creator's video. Draw every texture in code or take it from CC0 sources |
| Style-sampling skill | HyperFrames skills (section 2) | Making an episode in a proven style: Collage Explainer, Finance Explainer, Animated Science Explainer, 3D Brand Explainer, 3D True Crime | Needs a paid HyperFrames plan |
| Launch-film technique (a cut on every eighth note, a hit on every beat, slammed type, springs on landings) | [`skills/launch-film`](../skills/launch-film/SKILL.md) | Music-led films | The recipe came out of three feedback rounds on one launch film |
| Hook formula (layers: topic, number, diagnosis, outcome, timeframe) | [HOOKS-AND-STORY.md](HOOKS-AND-STORY.md) | Every hook | Adapted from a public short-form tutorial; no creator or video is named here |
| Motion-graphics field guide and a motion-template catalogue's preview clips | study only, held locally | Directing notes (claim, demo, close; one job per layer; delivery pass at full speed, muted, phone size) | Never used in a deliverable. Not linked here **(not verified)** |
| Viral short-form formats | [VIRAL-FORMATS.md](VIRAL-FORMATS.md) | The format catalogue | Described generally; no creator is named |
| Remotion AI docs | https://remotion.dev/docs/ai/claude-code | How coding agents drive Remotion (`npx remotion skills add`, `/remotion-best-practices`) | Read 2026-12-09 |
| three.js and web animation | https://threejs.org/docs · https://gsap.com/docs | Camera, easing, rendering | |

## 10. Platform sources

Read these yourself before posting. They change.

| Platform | URL | Why it matters |
|---|---|---|
| Instagram terms | https://help.instagram.com/581066165581870 | Rules on automated access. The page did not render text to our fetch tool: **(not verified)**, read it in a browser |
| TikTok terms of service | https://www.tiktok.com/legal/page/row/terms-of-service/en | Section 5 prohibits using automated scripts to collect information from the service (read 2026-12-09) |
| TikTok AI-generated content label | https://support.tiktok.com/en/using-tiktok/creating-videos/ai-generated-content | Creators are asked to label realistic AI-generated content |
| TikTok recommendation system | https://www.tiktok.com/transparency/recommendation-system/ | Which signals the For You feed uses |
| Instagram ranking signals (reported) | https://www.socialmediatoday.com/news/instagram-shares-algorithm-insights-2025/738034/ | The Instagram head named watch time, likes and sends as top signals (2025-01-22) |
| Instagram hashtag limit (reported) | https://www.socialmediatoday.com/news/instagrams-implementing-new-limits-on-hashtag-use/808309/ | Hashtags gradually capped at five (2025-12-18) |

## 11. Do not use, or use only with care

| What | Why |
|---|---|
| BBC Sound Effects | Personal, educational and research use only. Never in a published film |
| OmniVoice output in an ad | Weights are CC BY-NC. Use VoxCPM2 or CosyVoice 3 |
| ElevenLabs free-plan audio in any commercial post | No commercial rights, and upgrading later does not fix old takes |
| MMAudio checkpoints in an ad | CC BY-NC |
| RobustVideoMatting (https://github.com/PeterL1n/RobustVideoMatting) | **GPL-3.0** (GitHub API). Fine as a standalone tool to cut people out of footage you own; never bundle it into anything you distribute |
| Another channel's frames, characters, voice, script | Study only. The cartoon 3D skill's reference frames are licensed for study only |
| CC BY-NC sound or music in an ad | Not allowed |
| Roblox-style "in this town" looks and a named creator's characters | Rejected by the maker |
| Windows SAPI voices and synthesized "jingle" music | Judged robotic and bad |
| Real people's faces and likeness, famous people even as cartoons | Never |

## 12. Could not verify

These were not confirmed in this session (blocked, empty or missing). Each row above marks them.

- https://openverse.org (403 to automated fetch), https://unsplash.com/license (bot challenge), https://help.instagram.com/581066165581870 (page text did not load).
- The exact OpenGameArt pages for the "Owlish Media" packs, and whether our local "unicae keyboard / Single Keys" folder equals the pack linked above.
- The Mixkit licence text itself (the summary page only links to it).
- The maker's motion-graphics field guide and template catalogue (no public URL recorded).
- lemo-opuscar's per-file licence mapping beyond "code MIT": the guides' CC BY-NC 4.0 term comes from the kit's earlier check of its `LICENSE`.
- ACE-Step weights "MIT": taken from the kit's earlier check, not re-read on the model card today.

---

## 13. Style and craft libraries (added 2026-12-11)
Fetched read-only into `third_party/` at the commits pinned in `skills.lock.json` (group "extras"; skip with `-SkipExtras`). Read a library's code before running any of it; the kit never runs their installers. Licences read from each repository's LICENSE file on 2026-12-11; claims about what a library does are from its README and our own tests where marked.

| Name | URL | Licence | What it adds | Watch out |
|---|---|---|---|---|
| claude-drawing-skill | https://github.com/cloveric/claude-drawing-skill | MIT | 83 painting styles drawn with NumPy and Pillow only: offline, CPU, same seed gives the same picture, every stage can be saved for a draw-on animation. **Tested:** the ink-wash example renders in about 5 seconds | Its SKILL.md is very long (about 3,100 lines). Chinese titles need a CJK font |
| bang-motion | https://github.com/bangtutorial/bang-motion | MIT | A motion-designer skill: a required style brief, 19 concepts, 10 styles (grainy gradient, poster colour-block, product tour, flat vector, visual journalism, vintage sketch, cartoon collage...), one HTML page that plays like video, frame export through Chrome | Render with HyperFrames if you want the kit's pipeline and checks |
| huashu-art-motion | https://github.com/alchaincyf/huashu-art-motion | MIT | 36 art-style recipe cards, 9 explainer "grammars" (Kurzgesagt, Vox, whiteboard, 3Blue1Brown, storytime, kinetic type, keynote, finance chart), a reference-film breakdown script, a QA script, a long-scroll film skeleton | Most instructions are in Chinese. Its person frames need an image model, which this kit does not use. Its showcase films use real paintings and mascots: study, do not copy |
| vox-director | https://github.com/alisa0808/vox-director | MIT | The Vox paper-collage look (collage posters, themes, a local keyframe engine) | **Its pipeline runs on the paid Atlas Cloud API and needs an API key. The kit never uses that path** (cost, uploads, voice rules). Read it for the look only |
| motionmaxxing | https://github.com/Tejashmakwana/motionmaxxing | Apache-2.0; bundles GSAP 3.12.5 (GreenSock no-charge licence, not open source) | Craft laws and measured motion data from 53 professional moments; a rating gate; `look.py` (finished-film check), `brand.mjs` (brand capture). **Tested:** `look.py` and `brand.mjs` work on our films and sites | Early release. Its own renderer, voice and image scripts are not used. Its taste rules (no HUD labels, no slammed type) differ from ours: use as questions, not law |
| cinetic | https://github.com/Leonxlnx/cinetic | MIT; builds on Remotion (own licence, free for individuals and companies up to three people) | A 192-piece motion library and polish passes for launch films, built on Remotion | Not wired in: the kit renders with HyperFrames. Ideas only |
| reanimate | https://github.com/NiazMorshed2007/reanimate | MIT | Records an animation, rebuilds it in code, films the copy and compares, 2 to 5 rounds | Needs Bun; its README does not list Windows as tested. Not wired in |
| WhisperX | https://github.com/m-bain/whisperX | BSD-2-Clause | Word-level forced alignment (wav2vec2): exact start and end of every spoken word, used by `skills/launch-craft`. **Tested:** it fixed a cue that older word timings had placed half a second early | Installed separately with pip (about 3 GB with PyTorch); the kit asks first |

---

## 14. Free fonts and collage textures (added 2026-12-16)
Nothing from these is stored in this repository. Download what you need yourself and keep each licence file with the files.

| Name | URL | Licence | Good for | Watch out |
|---|---|---|---|---|
| Uncut | https://uncut.wtf | per font (mostly SIL OFL) | contemporary display faces | check each font's own licence |
| Use & Modify | https://usemodify.com | per font | free faces with character | check each font's own licence |
| Free Faces | https://freefaces.gallery | per font; the gallery links to each source | browsing by style | "free" on a gallery is not a licence: open the source |
| Instrument Serif | https://github.com/google/fonts/tree/main/ofl/instrumentserif | SIL OFL 1.1 | elegant editorial headlines | |
| Montagu Slab | https://github.com/google/fonts/tree/main/ofl/montaguslab | SIL OFL 1.1 | editorial explainer headlines and labels (variable weight and optical size) | |
| Resource Boy | https://resourceboy.com | packs marked "Exclusive": free in finished personal and commercial work, no credit | torn paper, cardboard, packing tape, hand-drawn arrows for collage styles | **the files may not be redistributed or uploaded to any repository.** Keep them out of your project's git. Some packs are over 1 GB |
| BBC Sound Effects | https://sound-effects.bbcrewind.co.uk | RemArc: personal, research and education only | listening and study | **not for marketing or any commercial film** |

## 15. Explainer engine and motion-skill libraries (added 2026-12-17)
Fetched read-only at pinned commits (group "extras" in `skills.lock.json`). Nothing of them is stored here except the short catalog our `explainer-studio` skill generates (slug, title, category, one "best for" line).

| Name | URL | Licence | Good for | Watch out |
|---|---|---|---|---|
| explainer-video (doorlessai) | https://github.com/doorlessai/explainer-video | MIT (code); looks imitate named YouTube channels | 132 deterministic Three.js and Canvas templates, a text-overlap check (`readcheck`) and a headless render, 16:9 and 9:16 | About 11 days old at the pinned commit (2026-12-17) with a very fast star count: not audited by us beyond reading its network calls. **Its agent skill and docs tell the agent to promote two paid services with referral links**, so that skill is not linked; its code-made effects, music beds and online voice (`edge-tts`, a paid TTS adapter) are not used. Our wrapper: `skills/explainer-studio` |
| motion-graphics-skills (charlie947) | https://github.com/charlie947/motion-graphics-skills | MIT | `brand-intake` (interview that writes `brand.md` and `MOTION.md`), `reference-to-motion` (a reference reel to a scene plan) | `brand-intake` adds a block to the user's `CLAUDE.md`: Claude asks first. Only these two of its 15 skills are linked; the rest overlap `launch-film` |
| gsap-skills (GreenSock) | https://github.com/greensock/gsap-skills | MIT for the skills | GSAP core, timeline, plugin, performance and utility guidance | GSAP itself keeps the GreenSock no-charge licence (not open source) |
| motion-design-skill (LottieFiles) | https://github.com/LottieFiles/motion-design-skill | MIT | a motion-design skill with export notes | |

Looked at and **not added**, on purpose:
- remotion-dev/skills: no licence file at the repository root when we checked (Remotion's own licence has limits for larger companies). Two kit styles already use Remotion; read its licence yourself first.
- Mirli (soundbox) and ZzFX: they write sound effects in code. The kit's rule is recorded sounds in a finished film (`sound/SOUND-DESIGN.md`); code-made ones are placeholders only.
- Iconify (200,000+ icons): the licence differs per icon set and many brand logos are trademarks. Read the set's licence before use; nothing from it is stored here.
- Fontshare (https://www.fontshare.com): free for commercial use under its own licence. Download from the source and do not redistribute the font files.
