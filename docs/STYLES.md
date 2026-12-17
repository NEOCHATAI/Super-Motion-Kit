# Styles: how many there really are

**150+ styles, 300+ counting variations.** This page shows the count, where every number comes from, and what each library adds. Nothing here is rounded up: when we could only check a number in a library's own README, it says so.

| Source | Styles | How we counted | Checked by us |
|---|---|---|---|
| **This kit** ([`styles/`](../styles)) | **17** | one folder each, with source, `STYLE.md` and a preview | yes, folders counted |
| **[claude-drawing-skill](https://github.com/cloveric/claude-drawing-skill)** | **83** painting styles (ink wash, oil, watercolour, anime, comic, linocut, stained glass, VHS...) | its README and `docs/STYLES.md` list 83; 88 example scripts ship with it | yes: 83 rows read, one example rendered |
| **[huashu-art-motion](https://github.com/alchaincyf/huashu-art-motion)** | **35 art styles + 9 explainer grammars** (Kurzgesagt, Vox, whiteboard, 3Blue1Brown, storytime, kinetic type, keynote, finance chart...) | its README says "35 art styles" and, once, "36"; we use the lower number | README only |
| **[bang-motion](https://github.com/bangtutorial/bang-motion)** | **10 styles** (grainy gradient, poster colour-block, product tour, flat vector, flat pop with photos, continuous action, visual journalism, white catalogue, vintage sketch, cartoon collage...) | its README | README only |
| **[explainer-video](https://github.com/doorlessai/explainer-video)** (through our `explainer-studio` skill) | **132** deterministic templates in 8 categories | `styles/*/style.json` counted: 132 files | yes, folders and `style.json` counted; one rendered and QA-checked |
| **Total distinct looks** | **17 + 83 + 44 + 10 = 154** (without the row above) | | |
| **With variations** | **17 + 83 + 44 + 190 = 334** | bang-motion pairs its 10 styles with 19 concepts (10 x 19 = 190 style and concept pairings, its README); the other three are counted once | |

With the 132 explainer templates the list has **286** entries, but we did **not** de-duplicate them: several imitate the same kinds of channel look as huashu-art-motion's explainer grammars, so the headline stays "150+" distinct looks.

So the headline is "150+" for styles and "300+" with variations. Pixel effects (244 in pixelfx), shot cards (124 in video-shotcraft) and the 450 HyperFrames blocks are building blocks, not styles, and are **not** in the count.

## What is source code here and what is not
- The **17 kit styles** ship as editable source with a `STYLE.md` (look rules, motion grammar, sound plan, pitfalls). They are the ones we know best.
- The **other libraries** are fetched read-only at pinned commits (see [`skills.lock.json`](../skills.lock.json), group "extras") and linked as skills, so Claude can use their styles, recipes and code. Their licences are in [`REFERENCES.md`](REFERENCES.md#13-style-and-craft-libraries-added-2026-12-11) and [`LICENSES.md`](../LICENSES.md).
- Several looks in the gallery on the front page (travel poster, tilt-shift miniature, pop-art halftone, toy blocks, isometric build, topographic map, voxel street, blueprint, watercolour, felt theatre, pixel art) were built by Claude from the playbook, HyperFrames, three.js and these libraries. They are not shipped as `styles/` folders yet; the method that made them is.

## Frame rate and size
Output is **1080p at 60 fps**, vertical 9:16 for shorts. The one exception we ship is the 3D cartoon world style, whose crowd scenes can drop to 30 fps ([`CAMERA-LIGHT-RENDER.md`](CAMERA-LIGHT-RENDER.md) says when, and the film's report must say so).
