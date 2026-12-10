# Credits and licences (iso-data-map)

## Fonts, in `assets/fonts/` (licence file beside each)
| Font | Licence | Files | Source |
|---|---|---|---|
| Manrope (The Manrope Project Authors) | SIL Open Font License 1.1 | `Manrope-VF.ttf`, `OFL-Manrope.txt` | https://github.com/googlefonts/manrope |
| Space Mono Bold (Colophon Foundry) | SIL Open Font License 1.1 | `SpaceMono-Bold.ttf`, `OFL-SpaceMono.txt` | https://github.com/googlefonts/spacemono |

## Pictures
None are stored and none are used. Every pixel is drawn in code: three.js flat-shaded boxes, prisms and cones, and canvas-drawn slide art. No map tiles, no photos, no third-party logos or trademarks. The map, the shop, the houses, the cars and the routes are fictional. The brand card in the source is a placeholder ("LOGO", "yourbrand.example").

## Software
| What | Licence |
|---|---|
| three.js 0.170 (copied by `vendor.mjs` into `assets/vendor`, not committed) | MIT, https://github.com/mrdoob/three.js |
| Playwright / Chromium (frame capture) | Apache-2.0 / BSD-style |
| ffmpeg (encoding) | LGPL or GPL depending on the build |

## Sounds (none are stored; see `sound/SOURCES.md`)
- Ticks, drops, chips, thuds, bells, glass chimes, footsteps, book flips, cloth: Kenney Interface Sounds, Impact Sounds and RPG Audio (CC0, https://kenney.nl).
- Camera whooshes and the swipe: Mixkit swoosh and whoosh files (Mixkit free licence, https://mixkit.co/license/#sfxFree: usable inside your video, not redistributable; credit them in the caption).
- Music: generate your own bed with ACE-Step (`ace-music` skill). No voice is stored: narrate with a voice you own.

## Data in the example script (re-verify before reuse)
National Association of Realtors, 2026 Profile of Home Buyers and Sellers (published November 2026), Chapter 2, Exhibit 2-7 "Factors Influencing Neighborhood Choice": quality of the neighborhood 59%, convenient to friends/family 46%, overall affordability of homes 36%, convenient to shopping 30%, design of neighborhood 28%, convenient to parks/recreational facilities 22%. Recent U.S. buyers, multi-select question.
- NAR, edition page: https://www.nar.realtor/topics/profile-of-home-buyers-and-sellers
- NAR, takeaways: https://www.nar.realtor/news/economists-outlook/top-10-takeaways-from-nars-2026-profile-of-home-buyers-and-sellers
- Full report: https://store.realtor/2026-nar-profile-of-home-buyers-and-sellers-digital-download/

The film claims only what the exhibit says: buyers named the quality of the neighbourhood as a factor. It does not claim they weigh the street more than the house.

Caption line when posting: `Numbers: National Association of Realtors, 2026 Profile of Home Buyers and Sellers, Exhibit 2-7. Picture and script made with AI tools (drawn in code); voice is AI-generated. Whoosh sounds: Mixkit.`
