# Product film

![preview](preview.jpg)

The preview is the template with its placeholder brand and drawn stand-in screens.

**When to use:** bottom of the funnel: show the real product to people ready to buy. Music, type and real screens, no narrator.

**How it works:** Remotion (React). Eight shots on a 120 BPM beat grid (`src/Film.tsx`). Everything you would change first is in `src/brand.ts`; pictures live in `public/`.

## Before you start
- **Remotion has its own licence.** Free for individuals and small companies; larger companies need a paid licence. Read https://www.remotion.dev/license.
- `install.ps1 -WithProductFilm` installs the packages. `src/fx/Motion.tsx` and `Polish.tsx` are copied by the installer from the `video-shotcraft` skill (Apache-2.0); see [NOTICE.md](NOTICE.md).

## Make it
```powershell
$py = "..\..\.venv\Scripts\python.exe"
& $py make_assets.py              # placeholders + synthesised effects, never overwrites yours
npm run dev                       # live preview
npm run check-text                # text-bounds check, fails on overflow
npm run render
& $py ..\..\tools\finish.py out\render.mp4 out\render.mp4 FINAL\film.mp4
```

## Your pictures (same names, in `public/`)
| File | Size | What |
|---|---|---|
| `shots/home-hero.png` | about 1411x882 | your site's hero |
| `shots/home-upload.png` | about 2640x1335 | a long 2x capture of the product page |
| `shots/dir-0.png` ... `dir-7.png` | 2480x1395 | eight states of the product demo |
| `art/spread-1.png` ... `spread-3.png` | about 1619x971 | art under the service names (also cropped in shot 1: adjust the crops in `S1Hook.tsx`) |
| `art/role-1.png` ... `role-7.png` | 256x256 | team or feature avatars |
| `brand/logo.png`, `brand/founder.png` | square | your real logo, a face |
| `audio/music/bed.wav` | 40 s+ | 120 BPM bed; set `MUSIC_OFFSET` in `src/kit.tsx` so the drop lands at 2.0 s |

## Known weak spots
- It is only as good as your screenshots; capture at 2x.
- Crop positions are tuned to the original pictures and need adjusting.
- Remotion does not wait for plain `<img>` or CSS backgrounds: add every new image to `ALL_IMAGES` in `src/kit.tsx`.
- Recreated interfaces must keep their "Sample content" tag.
