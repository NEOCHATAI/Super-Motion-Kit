---
name: videostyles
description: Show the user every main video style this kit can make, as one visual page they can browse and pick from. Use when the user types /videostyles, or asks "what styles do you have", "show me the looks", "which styles can you make", "what can I choose from", or wants to pick a look before a film. Sends videostyles.html (17 styles that ship as source with previews, 11 more looks, 132 code-drawn explainer templates, 3 libraries), then helps them choose one.
---

# /videostyles

One self-contained page, [`videostyles.html`](videostyles.html), shows the kit's styles with a preview, what each is best for, the funnel stage it suits, a search box, filters and a **Copy request** button on every card. It has no external files (the thumbnails are inside it), so it opens offline and can be forwarded as it is.

## What to do when the user asks

1. **Send the page.**
   - In the Claude desktop app, send the file with the file-sending tool and open it as a rendered page.
   - In a terminal, open it in the default browser (`start`, `open` or `xdg-open` on the file) and say the full path.
   - Never upload it anywhere, and never put it in a repository or message on your own. The user decides who gets it.
   - If the file is missing, rebuild it: `python skills/videostyles/build.py` (needs Pillow; it reads `styles/*/preview.jpg`, `docs/gallery/` and `skills/explainer-studio/catalog.json`).
2. **Say in a few lines what is in it**, in plain words, so a user who cannot open the page still gets the answer:
   - 17 styles ship as editable source: old-phone LCD (new), 3D cartoon world, clay, brick stop-motion, isometric data map, split-flap board, retro web desktop, 90s anime, hand-drawn 2D, flat 2D globe, paper collage, retro story rig, Swiss poster, phone screen recording, kinetic type + phone UI, newsroom explainer, product film.
   - 11 more looks Claude has made without a source folder yet (pixel art, travel poster, tilt-shift miniature, pop-art halftone, toy blocks, isometric build, topographic map, voxel street, blueprint, watercolour and ink, felt theatre).
   - 132 code-drawn explainer templates through [`explainer-studio`](../explainer-studio/SKILL.md), and 137 more styles in three read-only libraries.
3. **Help them choose.** Ask what the film is for (top, middle or bottom of the funnel, [`docs/FUNNEL.md`](../../docs/FUNNEL.md)) and their niche if you do not know it. Recommend **two or three** looks that fit and say why in one line each. Never recommend the look they used last time.
4. **Hand over.** When they pick, follow the pipeline in `CLAUDE.md`: `niche-adapter` for the idea, the style's `STYLE.md` for the look, `explainer-studio` for the 132 templates. Show the script before spending anything.

## Keep the page honest

- The counts come from [`docs/STYLES.md`](../../docs/STYLES.md): 17 + 83 + 44 + 10 = 154 distinct looks, plus the 132 explainer templates, which were not de-duplicated against the others. Say "154 distinct, up to 286 listed", never a rounder number.
- Previews are stills from our own films. There is no audience or performance data behind any style.
- After a style is added to `styles/` or the catalog is regenerated, re-run `build.py` and check the page in a browser (search, a filter, a copy button) before you commit it.
