![Super-Motion-Kit: frames from the example styles](docs/banner.jpg)

# Super-Motion-Kit

A kit for making vertical short films (1080x1920) in code with [Claude Code](https://claude.com/claude-code) on Windows: eight film styles as editable source, the audio and checking tools, a playbook, and an installer for the skills it relies on.

## Install: one command
Download or clone this repository, open PowerShell in it, and run:

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1 -Dir D:\super-motion
```

Change `D:\super-motion` to any folder you like. It is safe to run again. It never signs in or accepts a licence for you, and it ends with a checklist of what is left. [`install.ps1`](install.ps1) is short; read it first if you like to know what you run.

## Or give this to your Claude
Paste into Claude Code ([same text](GIVE-TO-CLAUDE.md)):

```text
Set up Super-Motion-Kit for me on this Windows PC.

1. Ask me which folder to install into (it needs several GB of free space) and wait for my answer.
2. Clone https://github.com/NEOCHATAI/Super-Motion-Kit.git into a new folder named Super-Motion-Kit, outside that install folder.
3. Read CLAUDE.md, README.md, install.ps1 and install-skills.ps1 from the clone and tell me in a few lines
   what the installer will do. Wait for my go-ahead.
4. Run it from the clone:
   powershell -ExecutionPolicy Bypass -File .\install.ps1 -Dir "<my folder>"
5. Show me the checklist it prints, then walk me through the manual steps ONE at a time, waiting for me after each.
   Never sign in, create an account, type a password or key, accept a licence or terms, or spend money for me.
   Tell me what to open and click; I do it. If a tool is missing, show me the command and ask before running it.
6. When setup is done, read CLAUDE.md and PLAYBOOK.md in my install folder, then ask me what video I want to make.
```

## What this is, and is not
- **It is** the source of eight films, the tools that mix, master and check them, and the rules learned while making them.
- **It is not** a one-click video generator. Each style was built for one film. A new film means Claude rewriting scene code and you reviewing frames.
- The advice comes from the maker reviewing their own films. There is **no audience or performance data** behind it.

## Styles
| | |
|---|---|
| **[Paper collage](styles/paper-collage/STYLE.md)**<br>true stories with photo evidence<br><img src="styles/paper-collage/preview.jpg" width="420" alt="Paper collage frames"> | **[Flat 2D globe](styles/flat-2d-globe/STYLE.md)**<br>scale and geography<br><img src="styles/flat-2d-globe/preview.jpg" width="420" alt="Flat 2D globe frames"> |
| **[Hand-drawn 2D](styles/hand-drawn-2d/STYLE.md)**<br>What-If comedy with characters<br><img src="styles/hand-drawn-2d/preview.jpg" width="420" alt="Hand-drawn frames"> | **[Clay stop-motion 3D](styles/clay-3d/STYLE.md)**<br>runaway growth<br><img src="styles/clay-3d/preview.jpg" width="420" alt="Clay frames"> |
| **[90s anime](styles/anime-90s/STYLE.md)**<br>a story with one lead<br><img src="styles/anime-90s/preview.jpg" width="420" alt="Anime frames"> | **[Swiss poster](styles/swiss-poster/STYLE.md)**<br>an offer and its catches<br><img src="styles/swiss-poster/preview.jpg" width="420" alt="Swiss poster frames"> |
| **[Newsroom explainer](styles/newsroom-explainer/STYLE.md)**<br>mistakes and the fix<br><img src="styles/newsroom-explainer/preview.jpg" width="420" alt="Newsroom frames"> | **[Product film](styles/product-film/STYLE.md)**<br>show the product<br><img src="styles/product-film/preview.jpg" width="420" alt="Product film frames"> |

Where a film used third-party photos or a real brand, its preview shows drawn placeholders instead.

## How it works
```mermaid
flowchart LR
  A["Script<br/>hook and sources"] --> B["Narration<br/>ElevenLabs v4"]
  B --> C["1.1x and level<br/>every phrase"]
  C --> D["Word timings"]
  D --> E["Picture built<br/>to the words"]
  E --> F["One constant<br/>music bed"]
  F --> G["Effects on<br/>every hit"]
  G --> H["Master -16 LUFS<br/>and checks"]
```
The rules are in [PLAYBOOK.md](PLAYBOOK.md); Claude's working instructions are in [CLAUDE.md](CLAUDE.md).

## Requirements
| Need | Notes |
|---|---|
| Windows 10 or 11 | built and tried on Windows 11 only |
| PC | 16 GB RAM recommended; several GB of disk, plus 15 GB or more for the optional music model |
| [Claude Code](https://claude.com/claude-code) | your own account and plan |
| Git, Node.js 22+, ffmpeg, Python 3.10 to 3.13 | the installer checks and offers `winget` |
| GPU | the clay style needs a real one; local music (ACE-Step) was run on an NVIDIA 8 GB card |
| [ElevenLabs](https://elevenlabs.io) account | for the narrator we used; a paid plan before publishing |

## What costs money
| Thing | Cost |
|---|---|
| Claude Code | your Claude plan or API usage. Building a film uses a lot of it |
| ElevenLabs | a **paid plan** for anything you publish: free-plan audio is not for commercial use |
| HyperFrames | the renderer is open source; its `reverse-any-video` and `style-sampling` skills need a paid HyperFrames plan |
| Remotion (product film only) | free for individuals and small companies; larger companies pay |
| Effects, maps, fonts, local music used here | free sources, each with its own licence |

## Make your first video
1. Run the installer and work through its checklist.
2. Open Claude Code in your install folder.
3. Say:
   > Make a 45 second TOFU short: "What if your chair got taller every time you checked your phone?" Use the hand-drawn style. Show me the script before spending any credits.
4. Claude writes the script. Approve it. It makes one ElevenLabs take, then speeds and levels it.
5. It copies the style into `projects\`, rebuilds the picture around your words and shows you a contact sheet. Give concrete notes ("faster", "the card covers the text").
6. It mixes, renders, masters, runs the delivery checks and puts the film in `FINAL VIDEOS\`.
7. Watch it at full speed, muted, and on a phone before you post.

## Layout
```text
styles/      eight film styles (source, guide, preview)
tools/       voice, timing, mix, master, text and delivery checks, photo and texture helpers
skills/      our own skills: beat-map, ace-music, launch-film
sound/       where effects come from, sound rules, cue vocabulary
PLAYBOOK.md  CLAUDE.md  ELEVENLABS.md  LICENSES.md
install.ps1  install-skills.ps1  skills.lock.json
```

## Music (optional)
After the installer has fetched ACE-Step (needs [uv](https://docs.astral.sh/uv/) and an NVIDIA GPU):
```powershell
cd third_party\ACE-Step-1.5
uv sync
uv run acestep-download
uv run acestep-download --model acestep-5Hz-lm-0.6B --skip-main
```

## Licence
Our own code and docs: [MIT](LICENSE). Third-party skills, libraries, models, fonts, data and photos **keep their own licences**, some of them non-commercial: see [LICENSES.md](LICENSES.md).
