# Sound sources

No sound-effect packs are stored in this repository (the only audio in it is the demo film's own ACE-Step music and CC0 foley under `docs/demo/`, with no voice). Download packs yourself, read the licence that comes with each, and unzip into `sound/packs/` (or set `KIT_SFX_DIR`) so the paths look like this:

```
sound/packs/
  kenney-interface-sounds/Audio/*.ogg
  kenney-impact-sounds/Audio/*.ogg
  kenney-rpg-audio/Audio/*.ogg
  kenney-ui-audio/Audio/*.ogg
  kenney-digital-audio/Audio/*.ogg
  kenney-music-jingles/Audio/Hit jingles/*.ogg
  oga-owlish-sound-effects/Paper/*.wav  (also Human/, Impacts/, Ambience/ and the "clickety clips" pack)
  oga-unicae-keyboard/Single Keys/*.wav
  mixkit/swoosh/  mixkit/pop/  mixkit/notification/  mixkit/whoosh/  mixkit/impact/  mixkit/riser/  mixkit/transition/  mixkit/bubble/  mixkit/magic/
```

| Pack | Licence | Get it | Used by |
|---|---|---|---|
| Kenney Interface Sounds | CC0 | https://kenney.nl/assets/interface-sounds | most styles |
| Kenney Impact Sounds | CC0 | https://kenney.nl/assets/impact-sounds | most styles |
| Kenney RPG Audio | CC0 | https://kenney.nl/assets/rpg-audio | most styles |
| Kenney UI Audio | CC0 | https://kenney.nl/assets/ui-audio | globe |
| Kenney Digital Audio | CC0 | https://kenney.nl/assets/digital-audio | globe |
| Kenney Music Jingles | CC0 | https://kenney.nl/assets/music-jingles | globe, hand-drawn |
| Owlish sound effects pack | CC0 as listed when we got it | search https://opengameart.org | newsroom, phone styles |
| Keyboard sounds by unicae | CC0 as listed when we got it | search https://opengameart.org | newsroom |
| Mixkit sound effects | Mixkit free licence (use in your films, no redistribution) | https://mixkit.co/free-sound-effects/ and https://mixkit.co/license/#sfxFree | newsroom |

**Made in code, no download (placeholders only; replace with a recorded sound before delivery):** `tools/make_sfx.py` (whoosh, riser, swell, wobble, rattle, hit, sub, tick, pop, chime), the anime style's `audio/make_sfx.py`, and `skills/launch-film/scripts/make-sfx.mjs`.

**Recorded replacements for the product film** (all CC0 on Freesound when we used them; confirm on the page): whoosh [427823](https://freesound.org/s/427823/) by Kinoton, [425706](https://freesound.org/s/425706/) by moogy73, [812642](https://freesound.org/s/812642/) by AudioPapkin, [877976](https://freesound.org/s/877976/) by Qvantor; hits [736849](https://freesound.org/s/736849/) and [736850](https://freesound.org/s/736850/) by xkeril; sub [339437](https://freesound.org/s/339437/) by phluidbox; risers [685256](https://freesound.org/s/685256/) by syntheffects, [859482](https://freesound.org/s/859482/) by BeaconStudio; UI [876011](https://freesound.org/s/876011/) by SignatureSoundsOrg, [531512](https://freesound.org/s/531512/) by CogFireStudios, [676375](https://freesound.org/s/676375/) by drewtait, [202530](https://freesound.org/s/202530/) by kalisemorrison.

**Freesound rule:** CC0 is free to use; CC BY needs a credit in the caption; never use CC BY-NC in an ad. **BBC Sound Effects** are for personal, educational and research use only: never in a published post.

**Music:** generate your own bed with the `ace-music` skill. For any other track, you need the right to use it publicly.
