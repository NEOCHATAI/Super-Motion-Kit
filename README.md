<div align="center">

![Super-Motion-Kit: viral films made with Claude Code, 150+ styles](docs/banner.jpg)

# Super-Motion-Kit

**The open-source mega kit for viral, Claude-made short films: 3D worlds, paradox stories, explainers and brand films.**
Hook, script, narrator, picture, camera, sound and checks in one repository. Send Claude the link, say *install this repo*, and it sets up the whole studio.

[![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f)](LICENSE)
[![Built with Claude Code](https://img.shields.io/badge/built%20with-Claude%20Code-8a5cff)](https://claude.com/claude-code)
[![Styles](https://img.shields.io/badge/styles-150%2B-ff4f8a)](docs/STYLES.md)
[![Output](https://img.shields.io/badge/output-1080p%20%C2%B7%2060%20fps-27e3ff)](#how-a-film-is-made)
[![Platform](https://img.shields.io/badge/platform-Windows%20%C2%B7%20macOS%20(experimental)-555)](#requirements)

<img src="docs/demo/clay-demo.webp" width="300" alt="A clay stop-motion house film made with this kit"><br>
<sub>Made with the kit: <b>"A house that grows 1 percent a day"</b> (clay). Silent loop; the <a href="docs/demo/clay-demo-share.mp4">full captioned cut</a> has its narration removed for licence reasons, <a href="docs/demo/README.md">see why</a>.</sub>

</div>

---

## Install: send the link, say three words

Open Claude Code in any folder and send:

```text
https://github.com/NEOCHATAI/Super-Motion-Kit  install this repo
```

That is the whole instruction. The repository is a **pre-prompted skill pack**: Claude reads [`START-HERE.md`](START-HERE.md), [`CLAUDE.md`](CLAUDE.md) and the skills, then runs a guided setup:

1. **Tells you what it is downloading**: the renderer, animation and 3D libraries, camera direction, music and beat tools, pixel effects, style libraries, a video-watching skill. [`skills.lock.json`](skills.lock.json) pins every repository to an exact commit, so nothing is hidden.
2. **Walks you through the one step that needs you**: installing the free local narrator (VoiceStudio) and approving its model licences yourself. Claude never signs in, accepts a licence or spends money for you.
3. **Sends you the top 10 narrator voices** closest to the one we use ([`narrator/`](narrator/README.md)), ranked, so you pick yours.
4. **Explains the three funnel stages with your business as the example**, then proposes ideas in your niche.
5. **Optionally hunts trending references** on Instagram and TikTok in *your own signed-in browser* (read-only, [`skills/trend-hunt`](skills/trend-hunt/SKILL.md)).
6. **Makes your first film.**

Not sure which look? Type **`/videostyles`** in Claude Code: it sends a page that shows every main style with a preview, a search box and a copy-able request for each. The same page is in [`skills/videostyles/videostyles.html`](skills/videostyles/videostyles.html) and works offline.

Prefer a classic install? On Windows, `powershell -ExecutionPolicy Bypass -File .\install.ps1 -Dir D:\super-motion` does the machine setup without the conversation; on a Mac (experimental), `bash install.sh --dir ~/super-motion`. [`install.ps1`](install.ps1) is short; read it first.

---

## Made with this kit

Every film below is a top-of-funnel story we made for a real-estate agency, one different look each. Silent loops from the finished 1080p films (60 fps; the 3D cartoon world runs at 30 fps). Nine of these looks have their source in [`styles/`](styles); the others were built by Claude from the playbook and the libraries below.

<table>
<tr><td align="center" width="14%"><img src="docs/gallery/clay.webp" width="118" alt="Clay stop-motion 3D: A house that grows 1% a day"><br><sub><b>Clay stop-motion 3D</b></sub></td><td align="center" width="14%"><img src="docs/gallery/vox-collage.webp" width="118" alt="Vox paper collage: In Japan, your house is worth zero"><br><sub><b>Vox paper collage</b></sub></td><td align="center" width="14%"><img src="docs/gallery/hand-drawn.webp" width="118" alt="Hand-drawn 2D: What if every house told the truth"><br><sub><b>Hand-drawn 2D</b></sub></td><td align="center" width="14%"><img src="docs/gallery/cartoon-3d.webp" width="118" alt="3D cartoon world: A million likes, a million guests"><br><sub><b>3D cartoon world</b></sub></td><td align="center" width="14%"><img src="docs/gallery/anime-90s.webp" width="118" alt="90s anime: What if nobody could see your house"><br><sub><b>90s anime</b></sub></td><td align="center" width="14%"><img src="docs/gallery/flat-globe.webp" width="118" alt="Flat 2D globe: 8 billion people in one city"><br><sub><b>Flat 2D globe</b></sub></td><td align="center" width="14%"><img src="docs/gallery/swiss-poster.webp" width="118" alt="Swiss poster: A Swiss village pays you to move in"><br><sub><b>Swiss poster</b></sub></td></tr>
<tr><td align="center" width="14%"><img src="docs/gallery/retro-web.webp" width="118" alt="Early-2000s web: A whole town sold online"><br><sub><b>Early-2000s web</b></sub></td><td align="center" width="14%"><img src="docs/gallery/split-flap.webp" width="118" alt="Airport split-flap: Your house moves city every night"><br><sub><b>Airport split-flap</b></sub></td><td align="center" width="14%"><img src="docs/gallery/pixel-art.webp" width="118" alt="Pixel art: What if your house levelled up daily"><br><sub><b>Pixel art</b></sub></td><td align="center" width="14%"><img src="docs/gallery/travel-poster.webp" width="118" alt="Travel-poster print: The seller outlived the buyer"><br><sub><b>Travel-poster print</b></sub></td><td align="center" width="14%"><img src="docs/gallery/tilt-shift.webp" width="118" alt="Tilt-shift 3D miniature: A house that doubles every second"><br><sub><b>Tilt-shift 3D miniature</b></sub></td><td align="center" width="14%"><img src="docs/gallery/pop-art.webp" width="118" alt="Pop-art halftone: A house costs $1 per square inch"><br><sub><b>Pop-art halftone</b></sub></td><td align="center" width="14%"><img src="docs/gallery/toy-blocks.webp" width="118" alt="Toy-block 3D world: A room for every complaint"><br><sub><b>Toy-block 3D world</b></sub></td></tr>
<tr><td align="center" width="14%"><img src="docs/gallery/isometric-build.webp" width="118" alt="Isometric build: A house, one brick a day"><br><sub><b>Isometric build</b></sub></td><td align="center" width="14%"><img src="docs/gallery/topographic.webp" width="118" alt="Topographic map: A whole city is being moved"><br><sub><b>Topographic map</b></sub></td><td align="center" width="14%"><img src="docs/gallery/voxel.webp" width="118" alt="Voxel street: Sell, then buy next door"><br><sub><b>Voxel street</b></sub></td><td align="center" width="14%"><img src="docs/gallery/blueprint.webp" width="118" alt="Blueprint line draw: The narrowest house in the world"><br><sub><b>Blueprint line draw</b></sub></td><td align="center" width="14%"><img src="docs/gallery/watercolor.webp" width="118" alt="Watercolor and ink: What if your house remembered"><br><sub><b>Watercolor and ink</b></sub></td><td align="center" width="14%"><img src="docs/gallery/felt-theatre.webp" width="118" alt="Felt puppet theatre: What if rent was paid in compliments"><br><sub><b>Felt puppet theatre</b></sub></td></tr>
<tr><td align="center" width="14%"><img src="docs/gallery/phone-lcd.webp" width="118" alt="Old-phone LCD: Your listing texted you"><br><sub><b>Old-phone LCD</b></sub></td><td align="center" width="14%"><img src="docs/gallery/more.png" width="118" alt="and many more styles"><br><sub><b>And many more</b></sub></td></tr>
</table>

<sub>Photo credits for the two loops that use photographs: [`docs/gallery/CREDITS.md`](docs/gallery/CREDITS.md). Each film has its own sourced script.</sub>

---

## 150+ styles, and counting

| Where they come from | Styles |
|---|---|
| This kit's own, as editable source | **17** |
| [claude-drawing-skill](https://github.com/cloveric/claude-drawing-skill): paintings drawn in code, offline | **83** |
| [huashu-art-motion](https://github.com/alchaincyf/huashu-art-motion): art styles and explainer grammars (Kurzgesagt, Vox, whiteboard, 3Blue1Brown...) | **44** |
| [bang-motion](https://github.com/bangtutorial/bang-motion): motion-designer styles | **10** |
| [explainer-video](https://github.com/doorlessai/explainer-video) through our `explainer-studio` skill: 3D maps, science cutaways, data posters, product reveals, drawn in code | **132** templates (not de-duplicated against the rows above) |
| **Distinct looks** | **150+** (154 counted) |
| **Counting variations** (bang-motion's 10 styles x 19 concepts and more) | **300+** |

How we counted, what we checked ourselves and what is only a library's own claim: [`docs/STYLES.md`](docs/STYLES.md). Pixel effects, shot cards and HyperFrames blocks are building blocks and are not in the count.

<details>
<summary><b>The 17 styles that ship as source code</b> (look rules, motion grammar, sound plan, pitfalls, how to adapt)</summary>

| | |
|---|---|
| **[3D cartoon world](styles/cartoon-3d-world/STYLE.md)**<br>crowds that scale up, paradoxes at stadium size<br><img src="styles/cartoon-3d-world/preview.webp" width="260" alt="3D cartoon world"> | **[Clay stop-motion 3D](styles/clay-3d/STYLE.md)**<br>runaway growth<br><img src="styles/clay-3d/preview.webp" width="260" alt="Clay"> |
| **[Isometric data map](styles/iso-data-map/STYLE.md)**<br>one sourced number as the hero<br><img src="styles/iso-data-map/preview.webp" width="260" alt="Isometric data map"> | **[Split-flap board](styles/split-flap-board/STYLE.md)**<br>what-ifs as departures<br><img src="styles/split-flap-board/preview.webp" width="260" alt="Split-flap board"> |
| **[Phone screen recording](styles/phone-screen-recording/STYLE.md)**<br>feed, DMs, keyboard, quiz<br><img src="styles/phone-screen-recording/preview.webp" width="260" alt="Phone screen recording"> | **[Kinetic type + phone UI](styles/kinetic-type-phone/STYLE.md)**<br>launch-film pacing for how-tos<br><img src="styles/kinetic-type-phone/preview.webp" width="260" alt="Kinetic type"> |
| **[Retro web desktop](styles/retro-web-desktop/STYLE.md)**<br>early-2000s info shock<br><img src="styles/retro-web-desktop/preview.webp" width="260" alt="Retro web"> | **[90s anime](styles/anime-90s/STYLE.md)**<br>a story with one lead<br><img src="styles/anime-90s/preview.webp" width="260" alt="Anime"> |
| **[Hand-drawn 2D](styles/hand-drawn-2d/STYLE.md)**<br>what-if comedy with characters<br><img src="styles/hand-drawn-2d/preview.webp" width="260" alt="Hand-drawn"> | **[Flat 2D globe](styles/flat-2d-globe/STYLE.md)**<br>scale and geography<br><img src="styles/flat-2d-globe/preview.webp" width="260" alt="Flat globe"> |
| **[Swiss poster](styles/swiss-poster/STYLE.md)**<br>an offer and its catches<br><img src="styles/swiss-poster/preview.webp" width="260" alt="Swiss poster"> | **[Paper collage](styles/paper-collage/STYLE.md)**<br>true stories with photo evidence<br><img src="styles/paper-collage/preview.jpg" width="260" alt="Paper collage"> |
| **[Retro story rig](styles/retro-story-rig/STYLE.md)**<br>staged history and how-it-began stories<br><img src="styles/retro-story-rig/preview.webp" width="260" alt="Retro story rig"> | **[Brick stop-motion 3D](styles/brick-stop-motion/STYLE.md)**<br>paradoxes and explainers you can build<br><img src="styles/brick-stop-motion/preview.webp" width="260" alt="Brick stop-motion 3D"> |
| **[Newsroom explainer](styles/newsroom-explainer/STYLE.md)**<br>mistakes and the fix<br><img src="styles/newsroom-explainer/preview.jpg" width="260" alt="Newsroom"> | **[Product film](styles/product-film/STYLE.md)**<br>show the product<br><img src="styles/product-film/preview.jpg" width="260" alt="Product film"> |
| **[Old-phone LCD](styles/phone-lcd/STYLE.md)**<br>stories told as text messages<br><img src="styles/phone-lcd/preview.webp" width="260" alt="Old-phone LCD"> | |

</details>

Every film gets a different look. Repeating a style is the fastest way to look like a template, so the kit's `niche-adapter` assigns one style per idea.

---

## How a film is made

```mermaid
flowchart LR
  A["Idea + hook<br/>niche-adapter"] --> B["Script<br/>every number sourced"]
  B --> C["Narration<br/>local or paid"]
  C --> D["1.1x, level every<br/>phrase, word timings"]
  D --> E["Picture built<br/>to the words"]
  E --> F["One music bed<br/>+ real foley"]
  F --> G["Master -16 LUFS<br/>measured checks"]
```

This is the method behind the top-of-funnel films above and the middle-of-funnel films that explain a business to its niche. Claude follows it because the repository tells it to.

| Step | What happens | Where |
|---|---|---|
| **1. Find the idea** | Claude learns your niche, then proposes story ideas that stay in it: absurd what-ifs, paradoxes, "true story that sounds false", info shocks. One look per idea | [`skills/niche-adapter`](skills/niche-adapter/SKILL.md), [`docs/FUNNEL.md`](docs/FUNNEL.md) |
| **2. Write the hook and story** | One plain sentence said and shown in the first 1 to 2 seconds. Setting, escalation, snap, deadpan line, one idea, callback twist. Every number needs a primary source, written down | [`docs/HOOKS-AND-STORY.md`](docs/HOOKS-AND-STORY.md) |
| **3. Voice** | A locally designed narrator, phrase by phrase, several takes, the best picked automatically, every phrase levelled so it never goes quiet | [`narrator/`](narrator/README.md), [`tools/narrate.py`](tools/narrate.py) |
| **4. Timings** | 1.1x speed-up, then exact start and end of every word | [`tools/word_timings.py`](tools/word_timings.py) |
| **5. Picture** | Built to those word timings, one hero element at a time, springs with overshoot, a camera that never stops. 60 fps | [`styles/`](styles), [`docs/CAMERA-LIGHT-RENDER.md`](docs/CAMERA-LIGHT-RENDER.md) |
| **6. Sound** | One constant music bed generated locally, real recorded effects on every hit, at most three bangs, each earned by a riser or a hold | [`sound/`](sound/SOUND-DESIGN.md), [`skills/ace-music`](skills/ace-music/SKILL.md) |
| **7. Checks** | Text inside the safe zone, -16 LUFS, no phrase quieter than the rest, frame contact sheets looked at by Claude and by you; for launch and brand films also cut-to-sound sync and motion level | [`tools/check_delivery.py`](tools/check_delivery.py), [`skills/launch-craft`](skills/launch-craft/SKILL.md) |
| **8. Learn** | The maker's feedback is kept as append-only rules, so the next film starts better | [`docs/TASTE.md`](docs/TASTE.md) |

**It is not a one-click generator.** A new film means Claude rewriting scene code and *you* reviewing frames. That review loop is the quality. The advice comes from the maker reviewing their own films; there is **no audience or performance data** behind it, and we say so.

---

## The funnel: three kinds of video

```mermaid
flowchart TB
  T["TOP: story, paradox, what-if<br/>entertainment for the masses<br/>stays in your niche, never sells"] --> M["MIDDLE: tips, tricks, how-tos<br/>gets people involved with your brand<br/>names it once"]
  M --> B["BOTTOM: clean, on-brand<br/>your company and your offer<br/>a clear next step"]
```

| Stage | Job | Looks like | Voice |
|---|---|---|---|
| **Top** | Reach people who have never heard of you | Story-driven and in your niche. Cars: car stories. Fitness: *what if your bicep grew 8 times a second?* Real estate: *what if your house doubled every second?* | Narrated |
| **Middle** | Teach, and get people involved with your brand | Tips, tricks, breakdowns, "what we would do with this" | Narrated, brand named once |
| **Bottom** | Convert | Very clean. Your company, your offer, your proof. Launch and brand films live here | Usually none |

Top-of-funnel never sells and never needs the viewer to be your customer. Guide: [`docs/FUNNEL.md`](docs/FUNNEL.md).

---

## The narrator, and the one outside API

Most AI voiceovers sound like AI. Ours is a locally designed voice, locked as a clone of *our own design* (never a real person, never a stock voice), generated phrase by phrase so it never drifts or goes quiet. On install the kit ranks ten candidate voices against the fingerprint of ours and sends you the top ones. It runs free on your GPU through [VoiceStudio](https://github.com/VoiceStudio-Labs/VoiceStudio); **read the licence table in [`narrator/README.md`](narrator/README.md): some engines are non-commercial.**

**The only outside API that makes the result better is ElevenLabs, and only for narration. It is optional: the free local narrator works fine.** Have a paid ElevenLabs plan? See [`ELEVENLABS.md`](ELEVENLABS.md). Nothing else in the kit needs a paid or cloud generation service.

---

## More looks, and a craft layer for launch and brand films

`install.ps1` also fetches optional libraries (about 600 MB, read-only clones at pinned commits; skip them with `-SkipExtras`). Licences and notes: [`docs/REFERENCES.md`](docs/REFERENCES.md#13-style-and-craft-libraries-added-2026-12-11).

| For | Library | What it adds |
|---|---|---|
| Top and middle of funnel | **claude-drawing-skill** | 83 painting styles drawn in code only (offline, same seed gives the same picture, every stage can be saved for a draw-on reveal) |
| | **bang-motion** | a motion-designer skill: a style brief, 19 concepts, 10 styles, one HTML page rendered to video |
| | **huashu-art-motion** | 35 art-style recipes and 9 explainer styles, reference-film breakdown and QA scripts |
| | **explainer-studio** (our skill) over doorlessai/explainer-video | 132 code-drawn explainer templates (maps, cutaways, data posters, reveals) in 16:9 or 9:16, with an automatic text-overlap check. We use its picture and render and replace its sound, voice and promotions with this kit's rules |
| | motion-graphics-skills, gsap-skills, motion-design-skill | brand and taste interview (`brand-intake`, writes a `MOTION.md`), turning a reference reel into a scene plan (`reference-to-motion`), GSAP timeline and plugin guidance, a motion-design skill from LottieFiles |
| | vox-director (read only) | the Vox paper-collage look; its own pipeline needs a paid cloud API, which this kit does not use |
| Launch, brand and bottom of funnel | **launch-craft** (our skill) | exact word timing with WhisperX, a measured check of the finished film (cut-to-sound sync, motion, empty frames, end hold, loudness), brand capture from a site, a reading list |
| | motionmaxxing, cinetic, reanimate (read only) | the craft laws and measured motion data behind launch-craft; ideas for a Remotion motion library and for recreating a reference animation |

---

## Requirements

| Need | Notes |
|---|---|
| Windows 10 or 11 | built and tried on Windows 11. **macOS (Apple Silicon or Intel) is experimental and untested**: run `bash install.sh --dir ~/super-motion` instead of `install.ps1`; the installer and path fixes are written for it, but nobody has run the whole kit on a Mac yet. Linux: same script, unsupported |
| PC | 16 GB RAM recommended; 30 GB of disk, 60 GB or more with the local music model |
| [Claude Code](https://claude.com/claude-code) | your own account and plan. Building a film uses a lot of it |
| Git, Node.js 22+, ffmpeg, Python 3.10 to 3.13 | the installer checks and offers `winget` |
| GPU | the clay and 3D styles want a real one; local music (ACE-Step) was run on an NVIDIA 8 GB card |

## What costs money

| Thing | Cost |
|---|---|
| Claude Code | your plan or API usage |
| Narrator | **free** with VoiceStudio (works fine). ElevenLabs, the only outside API that improves quality, is optional and needs a **paid** plan for anything you publish: free-plan audio is not for commercial use |
| HyperFrames | the renderer is open source; its `reverse-any-video` and `style-sampling` skills need a paid HyperFrames plan |
| Remotion (3D cartoon and product film only) | free for individuals and companies up to three people, otherwise paid |
| Effects, maps, fonts, local music | free sources, each with its own licence |

## Licences, honestly
Our own code, docs and art are [MIT](LICENSE). Third-party skills, models, fonts, sounds and photos **keep their own licences, some of them non-commercial**: [`LICENSES.md`](LICENSES.md). The kit never signs in, accepts a licence or spends money for you.

## Layout
```text
START-HERE.md  CLAUDE.md  AGENTS.md   instructions for Claude: first run, then daily work
styles/        17 film styles as source (STYLE.md, preview); 150+ looks in total, see docs/STYLES.md
narrator/      the local narrator: licence steps, target fingerprint, top-10 shortlist tool
docs/          funnel, hooks and story, taste, references, styles, camera/light/render, viral formats, gallery, demo
tools/         voice, timing, mix, master, text and delivery checks
skills/        our own skills: beat-map, ace-music, launch-film, launch-craft, trend-hunt, niche-adapter, explainer-studio, videostyles
sound/         where effects come from, sound rules, cue vocabulary
PLAYBOOK.md  ELEVENLABS.md  LICENSES.md  CHANGELOG.md  install.ps1  install-skills.ps1  install.sh  skills.lock.json
```

---

## Built by NeoChat Agency
Made by [NeoChat Agency](https://neochatagency.com), a Montréal social-media agency whose niche is **real estate**. Every film above was made for that niche (houses, listings, buyers), which is why the examples are houses. The method does not care: swap the niche and the same pipeline makes car stories, fitness what-ifs or anything else.

<div align="center">
<sub>Not affiliated with Anthropic, ElevenLabs, HyperFrames or any other project named here.</sub>
</div>
