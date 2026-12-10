# Credits and licences (kinetic type + phone UI)

## Fonts (SIL Open Font License 1.1, licence files beside the fonts in `hf/assets/fonts/`)
- Anton: https://github.com/googlefonts/AntonFont (`OFL-Anton.txt`)
- Inter: https://github.com/rsms/inter (`OFL.txt`)
- JetBrains Mono: https://github.com/JetBrains/JetBrainsMono (`OFL-JetBrainsMono.txt`)

## Photos (fetched by `prepare_assets.py`, none are stored in this repository)
All ten are CC0 on Wikimedia Commons (licence read through the Commons API on 2026-12-09). Credit the authors in your caption anyway; it is polite and costs nothing.
| Files | Author | Source |
|---|---|---|
| door_qc, fire1, fire2, ext_charles, ext_brick, ext_white, ext_beauport, ext_blue | Wilfredo Rodriguez (Wilfredor), CC0 | Wikimedia Commons: Houses in Quebec City, Ile d'Orleans country house (exact titles in `want.json`) |
| kit_blue | NeONBRAND, CC0 | https://commons.wikimedia.org/wiki/File:Blue_white_kitchen_interior_(Unsplash).jpg |
| kit_berlin | SmashingIt99, CC0 | https://commons.wikimedia.org/wiki/File:Empty_apartment_in_Berlin_with_fitted_kitchen_and_chair.jpg |
Caption line: `Photos: Wilfredo Rodriguez (Wilfredor), NeONBRAND, SmashingIt99 (CC0, Wikimedia Commons).`
`python prepare_assets.py --placeholders` draws the photo slots with our own house art instead (no download).

## Code and tools
- This folder's code: MIT, same as the kit.
- GSAP: GreenSock "standard no charge" licence, copied from `node_modules` by `prepare_assets.py`, never committed: https://gsap.com/standard-license
- HyperFrames CLI (`npx hyperframes@0.10.25`): Apache-2.0.

## Brand
`hf/assets/img/brand-badge.png` is a drawn placeholder ("YOUR BRAND"). Use your own logo.

## Sound and music (you download or generate them)
Kenney interface, impact and RPG audio (CC0); the Owlish "clickety clips" pack from OpenGameArt (listed as CC0 on its page); Mixkit swoosh, riser, impact and notification effects (Mixkit Sound Effects Free License: use in your film, no redistribution). Music: your own, from `ace-music` (ACE-Step 1.5, MIT). No audio or voice is stored in this folder. See `sound/SOURCES.md`.

## Facts used in the example script
Sources and dates are in `STYLE.md` and `script-example.txt`; the example's screens are recreated samples with a fictional handle.
