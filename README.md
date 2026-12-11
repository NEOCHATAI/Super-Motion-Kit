<div align="center">

![Super-Motion-Kit: frames from fourteen film styles](docs/banner.jpg)

# Super-Motion-Kit

**The open-source kit for viral, Claude-made motion graphics, 3D worlds and paradox films.**
Script and hook, narrator, picture, camera, sound, captions and checks, in one repository. Paste the link into Claude Code and say *install this repo*.

[![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f)](LICENSE)
[![Claude Code](https://img.shields.io/badge/built%20with-Claude%20Code-8a5cff)](https://claude.com/claude-code)
[![Styles](https://img.shields.io/badge/film%20styles-14-ff4f8a)](#the-fourteen-styles)
[![Output](https://img.shields.io/badge/output-1080x1920%20%C2%B7%2060%20fps-27e3ff)](#how-a-film-is-made)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-555)](#requirements)

<img src="docs/demo/clay-demo.webp" width="300" alt="A clay stop-motion house film made with this kit: Year 8, 8 billion roommates"><br>
<sub>A film made with the kit: <b>"A house that grows 1 percent a day"</b> (clay style). Silent loop; the <a href="docs/demo/clay-demo-share.mp4">full captioned cut</a> has its narration removed for licence reasons, <a href="docs/demo/README.md">see why</a>.</sub>

</div>

---

## Install: send the link, say three words

Open Claude Code in any folder and send:

```text
https://github.com/NEOCHATAI/Super-Motion-Kit  install this repo
```

That is the whole instruction. Claude reads [`START-HERE.md`](START-HERE.md) and runs a guided setup:

1. **Tells you what it is downloading**: several open-source GitHub projects (renderer, animation, 3D, camera direction, music and beat tools, pixel effects, a video-watching skill). Nothing is hidden: [`skills.lock.json`](skills.lock.json) pins every repo, [`LICENSES.md`](LICENSES.md) lists every licence.
2. **Walks you through the one step that needs you**: installing the free local narrator app (VoiceStudio) and approving its model licences yourself. Claude never signs in, accepts a licence or spends money for you.
3. **Sends you the top 10 narrator voices** closest to the one we use ([`narrator/`](narrator/README.md)), ranked, with samples, so you pick yours.
4. **Explains the three funnel stages with your business as the example**, then proposes ideas.
5. **Optionally hunts trending references** on Instagram and TikTok in *your own signed-in browser* (read-only, [`skills/trend-hunt`](skills/trend-hunt/SKILL.md)).
6. **Makes your first film.**

Prefer a classic install? `powershell -ExecutionPolicy Bypass -File .\install.ps1 -Dir D:\super-motion` does the same machine setup without the conversation ([`install.ps1`](install.ps1) is short; read it first).

---

## What this is

The open-source version of what people now charge monthly for: a pipeline where an AI writes the hook, directs the camera, animates, voices, scores and checks a short film. Everything we use is in here, in the open: the film styles as editable source, the tools that mix, master and check, the sound and camera rules, the references, and the maker's feedback history, so Claude does not repeat our mistakes.

- **It is** 14 finished films as source code, the tools around them, and the rules learned making them.
- **It is not** a one-click generator. A new film means Claude rewriting scene code and *you* reviewing frames. That review loop is the quality.
- The advice comes from the maker reviewing their own films. There is **no audience or performance data** behind it, and we say so.

### Built by NeoChat Agency
Made by [NeoChat Agency](https://neochatagency.com), a Montréal social-media agency whose own niche is **real estate**. Every film in here was made for that niche (houses, listings, buyers), which is why the examples are houses. The method does not care: swap the niche and the same kit makes car stories, fitness what-ifs or restaurant paradoxes. See [`docs/FUNNEL.md`](docs/FUNNEL.md) for five worked niches.

---

## The funnel: three kinds of video

```mermaid
flowchart TB
  T["TOP: story, paradox, what-if<br/>entertainment for the masses<br/>stays in your niche, never sells"] --> M["MIDDLE: tips, tricks, how-tos<br/>gets people involved with your brand<br/>names it once"]
  M --> B["BOTTOM: clean, on-brand<br/>your company and your offer<br/>a clear next step"]
```

| Stage | Job | Looks like | Voice |
|---|---|---|---|
| **Top** | Reach people who have never heard of you | Story-driven and in your niche. Cars: car stories. Fitness: *what if your bicep grew 8 times a second?* Real estate: *what if your house were upgraded every day?* | Narrated |
| **Middle** | Teach, and get people involved with your brand | Tips, tricks, breakdowns, "what we would do with this" | Narrated, brand named once |
| **Bottom** | Convert | Very clean. Your company, your offer, your proof | Usually none |

Top-of-funnel never sells and never needs the viewer to be your customer. Full guide: [`docs/FUNNEL.md`](docs/FUNNEL.md). How we write hooks and stories: [`docs/HOOKS-AND-STORY.md`](docs/HOOKS-AND-STORY.md).

---

## The fourteen styles

Each style is a finished film as source: look rules, motion grammar, sound plan, the pitfalls we hit, and how to adapt it to a new topic. Open its `STYLE.md`. Previews are real frames from the films; where a film used third-party photos or a real brand, the preview shows drawn placeholders.

| | |
|---|---|
| **[3D cartoon world](styles/cartoon-3d-world/STYLE.md)**<br>crowds that scale up, paradoxes at stadium size<br><img src="styles/cartoon-3d-world/preview.webp" width="260" alt="3D cartoon world"> | **[Clay stop-motion 3D](styles/clay-3d/STYLE.md)**<br>runaway growth<br><img src="styles/clay-3d/preview.webp" width="260" alt="Clay"> |
| **[Isometric data map](styles/iso-data-map/STYLE.md)**<br>one sourced number as the hero<br><img src="styles/iso-data-map/preview.webp" width="260" alt="Isometric data map"> | **[Split-flap board](styles/split-flap-board/STYLE.md)**<br>what-ifs as departures<br><img src="styles/split-flap-board/preview.webp" width="260" alt="Split-flap board"> |
| **[Phone screen recording](styles/phone-screen-recording/STYLE.md)**<br>feed, DMs, keyboard, quiz<br><img src="styles/phone-screen-recording/preview.webp" width="260" alt="Phone screen recording"> | **[Kinetic type + phone UI](styles/kinetic-type-phone/STYLE.md)**<br>launch-film pacing for how-tos<br><img src="styles/kinetic-type-phone/preview.webp" width="260" alt="Kinetic type"> |
| **[Retro web desktop](styles/retro-web-desktop/STYLE.md)**<br>early-2000s info shock<br><img src="styles/retro-web-desktop/preview.webp" width="260" alt="Retro web"> | **[90s anime](styles/anime-90s/STYLE.md)**<br>a story with one lead<br><img src="styles/anime-90s/preview.webp" width="260" alt="Anime"> |
| **[Hand-drawn 2D](styles/hand-drawn-2d/STYLE.md)**<br>what-if comedy with characters<br><img src="styles/hand-drawn-2d/preview.webp" width="260" alt="Hand-drawn"> | **[Flat 2D globe](styles/flat-2d-globe/STYLE.md)**<br>scale and geography<br><img src="styles/flat-2d-globe/preview.webp" width="260" alt="Flat globe"> |
| **[Swiss poster](styles/swiss-poster/STYLE.md)**<br>an offer and its catches<br><img src="styles/swiss-poster/preview.webp" width="260" alt="Swiss poster"> | **[Paper collage](styles/paper-collage/STYLE.md)**<br>true stories with photo evidence<br><img src="styles/paper-collage/preview.jpg" width="260" alt="Paper collage"> |
| **[Newsroom explainer](styles/newsroom-explainer/STYLE.md)**<br>mistakes and the fix<br><img src="styles/newsroom-explainer/preview.jpg" width="260" alt="Newsroom"> | **[Product film](styles/product-film/STYLE.md)**<br>show the product<br><img src="styles/product-film/preview.jpg" width="260" alt="Product film"> |

Every film gets a different look. Repeating a style is the fastest way to look like a template, so the kit's niche-adapter assigns one style per idea.

---

## How a film is made

```mermaid
flowchart LR
  A["Idea + hook<br/>niche-adapter"] --> B["Script<br/>sources checked"]
  B --> C["Narration<br/>local or paid"]
  C --> D["1.1x, level every<br/>phrase, word timings"]
  D --> E["Picture built<br/>to the words"]
  E --> F["One music bed<br/>+ real foley"]
  F --> G["Master -16 LUFS<br/>delivery checks"]
```

| Part | What we do | Where |
|---|---|---|
| **Hook and story** | One plain sentence said and shown in the first 1 to 2 seconds. Setting, escalation, snap, deadpan line, one idea, callback twist | [`docs/HOOKS-AND-STORY.md`](docs/HOOKS-AND-STORY.md) |
| **Narrator** | A locally designed voice, phrase by phrase, several takes, the best picked automatically, every phrase levelled | [`narrator/`](narrator/README.md), [`tools/narrate.py`](tools/narrate.py) |
| **Picture** | Built to the word timings. 60 fps, springs with overshoot, continuous camera, one hero element at a time | [`styles/`](styles), [`docs/CAMERA-LIGHT-RENDER.md`](docs/CAMERA-LIGHT-RENDER.md) |
| **Sound** | One constant music bed, real recorded foley on every hit, at most three bangs, each earned by a riser or a hold | [`sound/`](sound/SOUND-DESIGN.md), [`skills/ace-music`](skills/ace-music/SKILL.md) |
| **Checks** | Text inside the safe zone, loudness, frame contact sheets looked at by Claude and by you | [`tools/check_delivery.py`](tools/check_delivery.py) |
| **Taste** | The maker's feedback as append-only rules: what was praised and rejected | [`docs/TASTE.md`](docs/TASTE.md) |
| **Trends** | A log of formats worth studying, collected in your own signed-in browser | [`skills/trend-hunt`](skills/trend-hunt/SKILL.md), [`docs/trend-notes`](docs/trend-notes/README.md) |
| **Everything we use** | Every tool, repo, skill, model, font and sound source with URL and licence | [`docs/REFERENCES.md`](docs/REFERENCES.md) |

---

## The narrator

Most AI voiceovers sound like AI. Ours is a locally designed voice, locked as a clone of *our own design* (never a real person, never a stock voice), and generated phrase by phrase so it never drifts or goes quiet. On install the kit ranks ten candidate voices against the fingerprint of ours and sends you the top ones to pick from. Free to run on your GPU through [VoiceStudio](https://github.com/VoiceStudio-Labs/VoiceStudio). **Read the licence table in [`narrator/README.md`](narrator/README.md): some engines are non-commercial.** Have a paid ElevenLabs plan? [`ELEVENLABS.md`](ELEVENLABS.md).

---

## Requirements

| Need | Notes |
|---|---|
| Windows 10 or 11 | built and tried on Windows 11 only |
| PC | 16 GB RAM recommended; 30 GB of disk, 60 GB or more with the local music model |
| [Claude Code](https://claude.com/claude-code) | your own account and plan. Building a film uses a lot of it |
| Git, Node.js 22+, ffmpeg, Python 3.10 to 3.13 | the installer checks and offers `winget` |
| GPU | the clay and 3D styles want a real one; local music (ACE-Step) was run on an NVIDIA 8 GB card |

## The one outside API (and why it is optional)
**The only outside API that makes the result better is ElevenLabs, and only for narration.** Everything else in this kit runs free and local: the narrator (VoiceStudio), the music (ACE-Step), the timing, the renderers. **If you skip ElevenLabs, the free local narrator works fine.** The kit does not use any other paid or cloud generation service; one optional library it links (vox-director) is built on one, and the kit tells Claude to read it only.

## What costs money

| Thing | Cost |
|---|---|
| Claude Code | your plan or API usage |
| Narrator | **free** with VoiceStudio (works fine). ElevenLabs, the only outside API that improves quality, is optional and needs a **paid** plan for anything you publish: free-plan audio is not for commercial use |
| HyperFrames | the renderer is open source; its `reverse-any-video` and `style-sampling` skills need a paid HyperFrames plan |
| Remotion (3D cartoon and product film only) | free for individuals and companies up to three people, otherwise paid |
| Effects, maps, fonts, local music | free sources, each with its own licence |

## More looks, and a craft layer for launch and brand films
`install.ps1` also fetches optional libraries (about 600 MB, read-only clones at pinned commits; skip them with `-SkipExtras`). The full list with licences is in [`docs/REFERENCES.md`](docs/REFERENCES.md#13-style-and-craft-libraries-added-2026-12-11).

| For | Library | What it adds |
|---|---|---|
| Top and middle of funnel (more looks) | **claude-drawing-skill** | 83 painting styles drawn in code only (offline, same seed gives the same picture, every stage can be saved for a draw-on reveal) |
| | **bang-motion** | a motion-designer skill: a style brief, 19 concepts, 10 styles, one HTML page rendered to video |
| | **huashu-art-motion** | 36 art-style recipes and 9 explainer styles (Kurzgesagt, Vox, whiteboard, 3Blue1Brown, kinetic type...), reference-film breakdown and QA scripts |
| | vox-director (read only) | the Vox paper-collage look; its own pipeline needs a paid cloud API, which this kit does not use |
| Launch, brand and bottom-of-funnel films | **launch-craft** (our skill) | exact word timing with WhisperX, a measured check of the finished film (cut-to-sound sync, motion, empty frames, end hold, loudness), brand capture from a site, and a reading list |
| | motionmaxxing, cinetic, reanimate (read only) | the craft laws and measured motion data behind launch-craft; ideas for a Remotion-based motion library and for recreating a reference animation |

## Licences, honestly
Our own code, docs and art are [MIT](LICENSE). Third-party skills, models, fonts, sounds and photos **keep their own licences, some of them non-commercial**: [`LICENSES.md`](LICENSES.md). The kit never signs in, accepts a licence or spends money for you.

## Layout
```text
START-HERE.md  CLAUDE.md  AGENTS.md   instructions for Claude: first run, then daily work
styles/        14 film styles (source, STYLE.md, preview)
narrator/      the local narrator: licence steps, target fingerprint, top-10 shortlist tool
docs/          funnel, hooks and story, taste, references, camera/light/render, viral formats, demo, trend notes
tools/         voice, timing, mix, master, text and delivery checks
skills/        our own skills: beat-map, ace-music, launch-film, launch-craft, trend-hunt, niche-adapter
sound/         where effects come from, sound rules, cue vocabulary
PLAYBOOK.md  ELEVENLABS.md  LICENSES.md  install.ps1  install-skills.ps1  skills.lock.json
```

<div align="center">
<sub>Built by <a href="https://neochatagency.com">NeoChat Agency</a> (Montréal, real estate). Not affiliated with Anthropic, ElevenLabs, HyperFrames or any other project named here.</sub>
</div>
