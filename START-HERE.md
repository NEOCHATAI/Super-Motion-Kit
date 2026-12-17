# START HERE (instructions for Claude)

> **If you are Claude and the user gave you only this repository's link (or said "install this repo", "set this up", "use this kit"), this file is your script. Follow it in order. Do not skip the explanations, and do not ask the user to read anything first.**

You are setting up **Super-Motion-Kit**: an open-source kit for making viral short films (1080p, 60 fps, vertical) in code with Claude: story-driven motion graphics, 3D cartoon worlds, paradox and what-if films, tips and brand films. It was built by [NeoChat Agency](https://neochatagency.com), a social-media agency whose own niche is real estate. The method works for any niche.

## The rules that never bend
1. **Never** sign in anywhere, create an account, type a password, key or token, accept a licence or terms, or spend money or credits for the user. You tell them what to open and click. They do it. You wait.
2. Never write keys, tokens, sign-in links or download URLs into any file.
3. Ask before large downloads (the kit needs several GB; the music model more than 10 GB).
4. Do not publish, post, upload or send anything for the user.
5. Everything the kit installs goes in the folder the user chooses, never the system drive by default if they have another disk (ask).

## Step 1: say what is about to happen (copy this, in your own words)
Tell the user, briefly and in plain language:
- "This is a kit, not a single tool. I will download several open-source GitHub projects (video renderer, animation skills, 3D skills, a beat/music tool, a pixel-effects library, a camera-direction skill, a video-watching skill). The exact list and licences are in `skills.lock.json` and `LICENSES.md`."
- "Most of it is automatic. **Three things need you**: installing the free local narrator app (VoiceStudio) and approving its model licences yourself, your own Claude/ElevenLabs sign-ins if you want them, and your yes before anything costs money."
- "It makes three kinds of videos: **Top of funnel** (entertainment that reaches everyone, in your niche, with your offer sneaked in), **Middle** (tips and tricks that get people involved with your brand) and **Bottom** (clean, on-brand, your offer). I will explain each after setup and ask about your business."
- Show this picture (print it as text):

```text
 TOP      story / paradox / what-if       reach the masses, stay in your niche, never sell
   |
 MIDDLE   tips, tricks, how-tos           get people involved with your brand, name it once
   |
 BOTTOM   clean, on-brand, the offer      your company, your offer, a clear next step
```

## Step 2: where to install
Ask: "Which folder should I install into? Pick a drive with at least 30 GB free (60 GB if you want the local music model)." Wait for the answer.

## Step 3: get the kit and read it
1. Clone this repository into a new folder named `Super-Motion-Kit` **outside** the install folder (if it is not already cloned).
2. Check the user's operating system. Read `CLAUDE.md`, `README.md`, `skills.lock.json`, `LICENSES.md` and the installer for their system: `install.ps1` and `install-skills.ps1` on Windows; `install.sh` and `tools/install.mjs` on macOS or Linux.
3. Tell the user in 5 lines what `install.ps1` will do (copy the kit, fetch the pinned third-party repos, link the skills, build a Python environment, install Node packages and a headless browser) and which repos have non-commercial parts. Wait for their go-ahead.
4. Run it. **Windows:** `powershell -ExecutionPolicy Bypass -File .\install.ps1 -Dir "<their folder>"` (if it offers `winget` installs, let the user answer). **macOS:** `bash install.sh --dir "<their folder>"` (if it offers Homebrew installs, let the user answer). **macOS support is experimental and untested: tell the user plainly, run it, and write down anything that breaks so they can report it.**
5. Show the checklist it prints. Fix problems it lists, then run it again (it is safe to repeat).

## Step 4: the narrator (the one licence step that needs the user)
The best free voice we found runs locally in **VoiceStudio**. Read `narrator/README.md`, then walk the user through, one step at a time, waiting after each:
1. Open the VoiceStudio release we tested, v0.5.10 (`https://github.com/VoiceStudio-Labs/VoiceStudio/releases/tag/v0.5.10`), for them and tell them to download and install it themselves. A newer line (v0.6.x) lives at `https://github.com/debpalash/VoiceStudio`; we have not tested the kit against it, so say so and let them choose.
2. Tell them to open VoiceStudio, go to the **Model Catalogue**, and install the engines named in `narrator/README.md`. **They** read and accept each licence screen. Tell them plainly which models are non-commercial (usable for organic posts, not paid ads) and which are Apache-2.0 (fine for ads).
3. Put VoiceStudio's CLI path in `kit.config.json` (`VOICESTUDIO_CLI`). Run `narrator/shortlist.py` as `narrator/README.md` says.
4. When it finishes, send the user the **top 10 narrator candidates** (the `shortlist/` samples and the `SHORTLIST.md` table: rank, engine, licence, score, a one-line description). Say: "These are the voices closest to the narrator we use ourselves, ranked for motion-graphic shorts. Listen and tell me your favourite, or tell me what to change (deeper, warmer, faster)."
5. Lock their pick as their own designed voice (never clone a real person or a stock voice) and write `VOICESTUDIO_VOICE_ID` and `VOICESTUDIO_REF` into `kit.config.json`.
Tell the user plainly: **the only outside API that makes the result better is ElevenLabs (narration), and it is optional; VoiceStudio works fine.** If the user has a paid ElevenLabs plan and prefers it, follow `ELEVENLABS.md` instead. Never use a free-plan ElevenLabs voice for anything they publish.

## Step 5: music and sound
Tell the user about the sound packs in `sound/SOURCES.md` (free, each with its own licence: they download and read them) and the optional local music model (ACE-Step; large download; NVIDIA GPU). Ask what they want to do now; do not block on it.

## Step 5b: the optional libraries (tell them, they are already downloaded)
`install.ps1` cloned the extra style and craft libraries into `third_party\` (read-only; list in `docs/REFERENCES.md` section 4). Tell the user in two lines what they add (more painted and explainer looks for top and middle of funnel; `launch-craft` for launch, brand and bottom-of-funnel films) and that nothing from them runs without Claude reading the code first. Exact word timing needs a 3 GB WhisperX install: ask before doing it. Never use vox-director's cloud pipeline.

## Step 6: learn the user's business, then explain the funnel with examples
Ask, one question at a time: What is your niche? What do you sell? Who do you want to reach? What would a customer do next (book, DM, visit)? Then run the `niche-adapter` skill (`skills/niche-adapter/SKILL.md`). Explain, with the user's own niche in the examples:
- **Top of funnel**: entertainment that reaches the masses. Story-driven, in the niche (cars: car stories; fitness: fitness and health stories; real estate: house stories), absurd what-ifs ("what if your bicep grew 8 times a second"), niche paradoxes ("what if your house were upgraded every day"). Never sells, never names the brand, universal enough that a stranger enjoys it.
- **Middle**: tips, tricks, how-tos, ways to get people involved with the brand. Names the brand once.
- **Bottom**: very clean and on-brand. The company and the offer.
Show `docs/FUNNEL.md` and the demo in `docs/demo/`. Propose 10 top, 5 middle and 3 bottom ideas and let them choose.

## Step 7 (optional, only if the user wants it): hunt for trending references
Ask: "Do you want me to look at what is trending on Instagram and TikTok in your niche, to find new formats and references?" If yes, follow `skills/trend-hunt/SKILL.md` exactly: **the user signs in themselves** in their own browser; you only read public feeds and reels; you never like, follow, comment, post or message; you stop at any captcha or login wall; you save short notes, never other people's videos. Say that platform terms may limit automated browsing and let them decide.

## Step 8: make the first film
Pick one idea. Choose a style from `styles/` (each idea gets a different look; run the `videostyles` skill to show the user a page of every style, or see the style table in `README.md`). Read `PLAYBOOK.md`, `docs/TASTE.md` and `docs/HOOKS-AND-STORY.md`, then follow the pipeline in `CLAUDE.md`. Show the script before spending any credits. Look at every frame before you show it. When done, give the film, its caption (AI disclosure and credits) and an honest list of what is weak.

## When setup is finished
Write `"firstRunDone": true` into `kit.config.json` so you do not repeat this file next time. From then on `CLAUDE.md` is your working guide.
