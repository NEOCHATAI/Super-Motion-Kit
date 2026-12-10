# Credits and licences (split-flap-board)

## Fonts, in `hf/assets/fonts/` (licence file beside each)
| Font | Licence | Files | Source |
|---|---|---|---|
| Barlow Condensed (Jeremy Tribby) | SIL Open Font License 1.1 | `BarlowCondensed-SemiBold.ttf`, `BarlowCondensed-Bold.ttf`, `OFL-BarlowCondensed.txt` | https://github.com/google/fonts/tree/main/ofl/barlowcondensed |
| JetBrains Mono (JetBrains) | SIL Open Font License 1.1 | `JetBrainsMono-VF.ttf`, `OFL-JetBrainsMono.txt` | https://github.com/google/fonts/tree/main/ofl/jetbrainsmono |

## Pictures
None are stored. The house, couch, skylines, boarding passes and the flap tiles are drawn in code. "COUCH AIR", the flight number, the gate and the barcode are invented: no real airline, airport or logo.

## Software
| What | Licence |
|---|---|
| HyperFrames (`npx hyperframes@0.10.25`) | Apache-2.0, https://github.com/heygen-com/hyperframes |
| GSAP (copied by `vendor.mjs`, not committed; used only as the render clock) | GreenSock "standard no charge" licence, https://gsap.com/standard-license |
| Playwright (QA scripts) | Apache-2.0 |

## Sounds (none are stored; see `sound/SOURCES.md`)
- Tile clacks: Cherry-switch keyboard key presses by unicae on OpenGameArt (listed as CC0 when we got them; confirm on the page).
- Landings and stamps: Kenney Impact Sounds, Interface Sounds and RPG Audio (CC0, https://kenney.nl).
- Whooshes, risers, the announcement chime and a heartbeat impact: Mixkit sound effects (Mixkit free licence, https://mixkit.co/license/#sfxFree: usable inside your video, not redistributable; credit them in the caption).
- Music: generate your own bed with ACE-Step (`ace-music` skill). No voice is stored: narrate with a voice you own.

## Data in the example script (re-verify before reuse)
One imaginary 100 m2 house at the recorded price per m2 of each place, converted to US dollars at the ECB reference rate of 8 December 2026.
- INE Portugal, local housing prices, Q1 2026 (released 17 July 2026): https://www.ine.pt
- French notaries (Conseil superieur du notariat), press conference of 8 December 2025: https://www.notaires.fr
- Hong Kong Rating and Valuation Department, property market statistics: https://www.rvd.gov.hk/doc/en/statistics/his_data_2.xls
- IMSEE Monaco, real estate observatory 2025: https://imsee.mc/en/our-events/monaco-statistic-releases-the-2025-edition-of-its-real-estate-observatory
- ECB euro foreign exchange reference rates: https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml

Caption line when posting: `Numbers: INE Portugal, French notaries (CSN), Hong Kong Rating and Valuation Department, IMSEE Monaco, ECB rates of 8 Dec 2026. Picture and script made with AI tools (drawn in code); voice is AI-generated.`
