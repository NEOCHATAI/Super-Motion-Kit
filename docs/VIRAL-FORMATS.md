# How big Instagram and TikTok pages make trending motion-graphics, 3D and paradox videos

A research note, written 2026-12-09, from public web pages read that day. It describes **formats in general terms**. It does not name any page or creator, does not reproduce anyone's scripts or footage, and does not contain performance claims we cannot source.

> **Read this first: the evidence is thin.** Almost every source on how these videos are made is a tutorial, a vendor blog or a skill-marketplace page selling something (a scheduling tool, a course, a kit). Their view counts are self-reported or taken from third-party trackers, and we found no independent verification of any of them. We found no official platform statement that any of these formats performs better than another. Treat this file as a map of what is being made and how, not as proof of what works. The maker's own taste is in [TASTE.md](TASTE.md); it is also not audience data.

How each source is graded below: **Primary** (the platform or tool's own page), **Press** (a news outlet reporting a platform statement), **Vendor** (a blog by a company that sells related tools), **Tutorial** (a how-to, often promotional).

## 1. Sources read (all read on 2026-12-09)

| # | Source | Published | Grade | What it supports |
|---|---|---|---|---|
| 1 | Postiz blog, "Claude Animation: How to Make Faceless Videos" https://postiz.com/blog/claude-animation-faceless-videos | 2026-11-21 | Vendor | The silent stick-figure contrast format (about 11 s, 1080x1920, 30 fps) drawn by a script (Python, Pillow, FFmpeg); batch rendering; scheduling through the vendor's tool. Its headline view figure is a page's total across 42 reels, taken from a third-party tracker and profile screenshots dated 2026-11-16; **not independently verified** |
| 2 | Postiz blog, a second animation tutorial https://postiz.com/blog/gemini-4-neon-animation | 2026-12-04 | Vendor | A recurring original character, 7 to 15 s reels, hook in the first 1 to 2 s, synthetic narration, a caption template with a question hook, one line of value, a "save this" call and 3 to 5 niche hashtags. The view figures are from the author's own insight screenshots; self-reported |
| 3 | Promptslove, "I Made Viral Instagram Animations With One Claude Skill" https://promptslove.com/blog/i-made-viral-instagram-animations-with-one-claude-skill/ | 2026-10-08 (updated 2026-12-01) | Vendor / tutorial | Stick-figure contrast visuals, 6 to 60 s with 15 s recommended; a skill that asks questions, shows a storyboard and renders an MP4 from code. The article itself says it cannot verify what pages earn |
| 4 | AIFire, "how to make 3D animated AI YouTube Shorts with Claude Code" https://www.aifire.co/p/how-to-make-3d-animated-ai-youtube-shorts-with-claude-code | 2026-11-19 | Tutorial (paywalled after step 1) | A "3D animation studio" workflow: analyse a viral channel's visual style, write a reusable style guide, build a character library; a script formula "Paradox, Tension, Pivot, Twist". No performance data in the readable part |
| 5 | AutoAE, "Claude Motion Graphics: 10 Best Designer-Made Examples" https://autoae.online/blog/best-claude-motion-graphics-examples | 2026-11-25 | Vendor | A catalogue of ten Claude-made formats: 3D promo, 3D voice-over short, documentary video essay, lo-fi collage explainer, launch teaser, tech product explainer, 3D typography explainer, 3D travel story, wordless fable; three.js and Remotion named. **No audience data** |
| 6 | MindStudio, "AI video generation workflow: Claude Code + HyperFrames" https://mindstudio.ai/blog/ai-video-generation-workflow-claude-code-hyperframes | 2026-05-14 | Vendor | A pipeline: script as timed JSON, ElevenLabs voice, HyperFrames scenes, FFmpeg assembly, subtitles; a 55 s short in 2 to 4 minutes. No performance claims |
| 7 | Remotion docs, "Claude Code" https://remotion.dev/docs/ai/claude-code | n/a | Primary | How a coding agent drives Remotion (`npx remotion skills add`, a best-practices skill) |
| 8 | HyperFrames site https://hyperframes.heygen.com | n/a | Primary | HTML scenes rendered to video by an agent; Apache-2.0; renders carry no watermark |
| 9 | Social Media Today, Instagram head on ranking https://www.socialmediatoday.com/news/instagram-shares-algorithm-insights-2025/738034/ | 2025-01-22 | Press | He named watch time, likes and sends as the three most important ranking signals, and said sends matter somewhat more for people who do not follow you |
| 10 | Social Media Today, Instagram hashtag limit https://www.socialmediatoday.com/news/instagrams-implementing-new-limits-on-hashtag-use/808309/ | 2025-12-18 | Press | Hashtags in a caption are being gradually limited to five; "fewer, more targeted" is advised |
| 11 | TikTok, recommendation system https://www.tiktok.com/transparency/recommendation-system/ | n/a | Primary | Signals: videos you view, like, share, finish or skip; follows; video information including soundtrack, length, hashtags, region and posting time. It gives **no weights** |
| 12 | Instagram, Original content guidelines https://creators.instagram.com/original-content-guidelines/ | undated | Primary | Accounts that mainly post unoriginal content may not be recommended to new people; material edits (new narration, a storyline, creative graphics) can count as original; borders, watermarks, speed changes and credit alone do not. Press reports date the expansion to photos and carousels to 2026-04-30 (e.g. https://petapixel.com/2026/04/30/new-instagram-policies-target-reposted-content/) |
| 13 | TikTok, AI-generated content https://support.tiktok.com/en/using-tiktok/creating-videos/ai-generated-content | n/a | Primary | Creators are asked to label realistic AI-generated content; some labels are applied automatically and cannot be removed |
| 14 | Hook-writing vendor blogs (search results, several) | 2026 | Vendor | Consensus that the first 2 to 3 seconds decide most drop-off, that a verbal hook plus a visual hook work together, and that a slow setup after a good hook loses people. The numbers they quote (68% retention, 70% decide in 2 s) are unsourced or one creator's small sample: **not used here** |
| 15 | The maker's own notes on eight public posts by tool makers (2026-11-17) | n/a | Internal | A recurring pattern in how tool pages market: one striking result, then one keyword to comment for a free thing. Observed, not measured here; no numbers reproduced |

## 2. What the formats look like

### Common production facts across the sources
| Fact | What we saw | Source |
|---|---|---|
| Output | 1080x1920 vertical, 30 fps for the simple ones; our own films are 60 fps | 1, 2 |
| Length | From about 7 to 15 s for silent or voiced micro-animations, up to 60 s; one tutorial recommends starting at 15 s | 1, 2, 3 |
| Visuals | Stick figures or a recurring original character on a plain ground; 3D characters; kinetic type; collage | 1 to 5 |
| Toolchain | Claude writes Python (Pillow, FFmpeg) or HTML or React that draws every frame; renders locally; Remotion or HyperFrames for scene structure; three.js for 3D | 1, 4 to 8 |
| Voice | Silent, or a synthetic narrator (ElevenLabs, Fish Audio) timed to the animation | 2, 6 |
| Batching | One prompt makes dozens of scenes; a new video is one more row in a JSON file | 1, 2 |
| Scheduling | A third-party scheduler connected to the agent (Postiz is named in two sources); posts as drafts | 1, 2 |
| Business model around it | Selling a course or kit, ad revenue, client work, promoting an app, a personal brand | 1, 3 |

### Format catalogue

| Format | What it is | Typical length and pace | Hook style | Why it should travel (hypothesis, not evidence) | How we do it |
|---|---|---|---|---|---|
| **What-If** | One impossible rule applied to something ordinary: "What if X?" | 45 to 60 s, a new escalation every 5 to 8 s | The rule plus the stakes in one sentence | The question makes the viewer finish the thought; the payoff is a number or an image | [FUNNEL.md](FUNNEL.md), styles: hand-drawn, anime, clay |
| **Paradox / absurd escalation** | A tiny start, compounding, a comparison at every milestone, a twist | 45 to 60 s | A rule with a number ("every like sends a person") | Each comparison is a small surprise; sends are likely when the final comparison is the biggest laugh | [HOOKS-AND-STORY.md](HOOKS-AND-STORY.md), styles: clay, globe, cartoon 3D |
| **Info shock** | A true fact that sounds false | 45 to 60 s | The shock in plain words ("In one country your house is worth zero") | A fact someone repeats to a friend | Every number sourced; paper collage, retro web desktop |
| **Myth-bust / mistakes and the fix** | A common belief or mistake, shown, then corrected | 30 to 60 s | A problem named with a number | Immediate usefulness; people save these | Newsroom explainer, kinetic type and phone UI |
| **3D explainer** | A concept shown as a 3D object or world with a camera that moves | 30 to 60 s | A "how big, how many" question | Depth and motion read as production value; an AIFire-style workflow builds a reusable character and style library first | Clay 3D, cartoon 3D, isometric map; see [CAMERA-LIGHT-RENDER.md](CAMERA-LIGHT-RENDER.md) |
| **Character story** | One lead, one flaw, a snap, a small true detail, a callback | 45 to 60 s | The rule with a name ("Meet Hollis") | A character carries emotion a diagram cannot | Anime 90s, hand-drawn |
| **Contrast micro-animation** | Two stick figures, a prop, a payoff, a one-line lesson in the caption | about 7 to 15 s, silent or lightly voiced | The contrast itself, no words | Short enough to loop; cheap to batch | Not a kit style; the kit's films are longer and narrated |
| **Product film (bottom)** | Real screens, type and music, no narrator | 15 to 35 s | The viewer's pain as a question | Clear next step | [`styles/product-film`](../styles/product-film/STYLE.md) |

### Hooks seen across sources
- **Open with the action or the result**, headline top of frame, within 1 to 2 seconds (source 2).
- **Pair a verbal hook with a visual one** (source 14, vendor consensus).
- **Curiosity gap:** a question or rule whose answer arrives later (several vendors).
- **Pattern interrupt:** a sudden zoom, sound or odd setting in the first seconds (source 14).
- **Layered hooks:** topic, number, diagnosis, outcome, timeframe ([HOOKS-AND-STORY.md](HOOKS-AND-STORY.md)).
- **Avoid:** fake overlays, "wait for it", and a slow setup after the hook.

### Caption and hashtag habits
- A caption pattern that appears in one tutorial: the hook as a question, one line of value, a "save this" call, 3 to 5 niche hashtags (source 2). It is a template, not a result.
- Instagram has said hashtags in a caption are being limited to five and that fewer, targeted ones are better (source 10). TikTok lists hashtags among video signals but gives no weight (source 11).
- **Comment-a-keyword for a free thing** is a widespread call to action among tool makers (source 15). Automated replies or messages triggered by a keyword raise platform-policy and local-law questions (for example anti-spam rules where you operate). We have not cleared them. Do not automate until you have.
- **Disclose AI.** Say so in the caption and use the platform label where one exists (source 13).

## 3. What platforms say matters (and what they don't say)

| Question | What the platform pages say | What they do not say |
|---|---|---|
| What does Instagram rank on? | Watch time, likes and sends are the top three signals; likes slightly more for followers, sends slightly more for people who do not follow you (source 9) | The weights, and anything format-specific |
| What does TikTok rank on? | Interactions, video information (soundtrack, length, hashtags) and account signals (source 11) | The weights |
| Will unoriginal content hurt? | Accounts that mostly post unoriginal content may not be recommended to new people; new narration, a storyline or creative graphics can make third-party material original (source 12) | How "mostly" is measured beyond a rolling 30-day window |
| Is AI-made content penalised? | TikTok asks creators to label realistic AI content; some labels are automatic (source 13). No source we read says unlabelled or labelled AI videos are down-ranked | Any reach effect of a label |

**What this means for the kit.** The platform statements are consistent with the maker's design: make something worth **sending** (sends), hold attention to the end (watch time), make the film yours (original, narrated, designed), and disclose AI. None of these is evidence that a given format wins.

## 4. The toolchain around these videos

```
idea and hook -> script (Claude) -> voice (a TTS service or local engine) -> picture drawn by code
   (Python + Pillow + FFmpeg | HTML + HyperFrames | React + Remotion | three.js)
   -> sound and music -> master and checks -> scheduler -> post
```
- The **kit** covers the middle of this chain (script to master) and leaves posting to you.
- **Skills and kits for sale:** several pages sell a "skill", a "kit" or a course for a format. Compare before paying; this repository is MIT and free.
- **Scheduling tools** can post as drafts so a human approves. Keep a human in the loop.

## 5. Where the evidence is thin, plainly

- **View counts** in our sources are self-reported or from third-party trackers, and some are for a whole page, not a single video. We repeat none of them as proof.
- **"X format outperforms Y"** appears in vendor pages without method. We found no study.
- **Length and pace**: the sources disagree (7 s to 60 s). The kit's 45 to 60 s is the maker's choice for narrated story films, not a measured optimum.
- **Hook retention figures** (percent retained at 3 s) are quoted by vendors and not sourced; we do not use them.
- **Claude-specific claims** ("made with Claude") cannot be checked from outside; we found no independent attribution for any specific viral page.
- **Instagram's terms page** could not be read by our fetch tool, so its rules on automated access are **not verified** here.

## 6. Method, limits and what we did not do

- Searches were run on the open web on 2026-12-09, then each page cited above was opened and read for the facts attributed to it. One page (source 3) ended with text addressed to a reader asking for a particular output format; we treated it as page content and ignored it.
- We did not log in to any platform, scroll feeds, or download any video for this note. For hands-on trend research in your own browser, see the [`trend-hunt`](../skills/trend-hunt/SKILL.md) skill and keep notes in [`docs/trend-notes/`](trend-notes/README.md).
- Formats are described generally. No script, caption, character or footage from any page is reproduced.
