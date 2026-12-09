# Look: "Pebble Planet" (flat 2D vector + globe/map). Original, not Kurzgesagt assets.

## Palette (bold, limited; 7 colours + 4 skin tones)
| Role | Hex | Notes |
|---|---|---|
| Space / night ground | `#0E1636` | Full-bleed background, never pure black |
| Ocean | `#1B2E6B` | Globe sea; inner rim light `#2A4596` |
| Empty land | `#2F8F83` | Teal-green; long shadow `#1F6A61` |
| THE CITY (hero) | `#FF6B4A` | Coral blob + roofs; shadow `#C4432B`; glow `#FFB199` |
| Accent / labels / sun | `#FFD23F` | Chips, counters, Delaware pin |
| Cyan pop | `#4CC9F0` | Shirts, legend icons, water details |
| Cream text | `#F6F1E7` | All slam text |
| Mono label | `#9DB2E0` | Small legend text |
| Skins | `#FFC49B` `#E8956A` `#A86B4C` `#6B4330` | Mixed evenly across every crowd |

## Shapes and light
- Everything is a flat vector shape with rounded corners (r ≥ 8 px at 1080 w). No outlines; separation by value.
- **Soft long shadows:** 45° down-right, same hue 25 % darker, fading to 0 over ~3× the object height.
- One rim light on the globe (upper-left, `#2A4596`), one soft vignette. No gradients on characters.
- Subtle paper grain at 4 % so flat fields don't band.

## Characters: "Pebbles" (original)
- Capsule body (w:h 1:1.5), round head the same width, two dot eyes, no mouth unless reacting, stub arms.
- Shirt colours from coral / yellow / cyan / cream; skins mixed.
- They always move: idle bob (2 Hz, 4 px), little hops, squash on landing (scale-y 0.85 → 1.05 → 1). At crowd scale they become dots that still bob.
- Never birds, never anything resembling another channel's mascots.

## Type
- Slams: **Archivo Black** (SIL OFL), all caps, cream on navy, tight tracking (-1 %).
- Labels/counters: **Space Mono** Bold (SIL OFL), yellow chips with navy text.
- Licence files sit next to the fonts.

## Maps
- Natural Earth (public domain) admin-0 1:50m + admin-1 states for Texas / California / Washington / Delaware outlines.
- d3-geo: orthographic for the globe, geoAlbersUsa for the flat map; interpolate projections for the "globe flattens into map" morph; flubber for state-outline morphs.

## Renderer
- HyperFrames (HTML → video) at 60 fps, GSAP timeline cued to word timings. SVG + canvas for crowds (thousands of pebbles drawn on canvas).
