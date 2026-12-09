---
name: ace-music
description: Generate an original instrumental music bed for a film from a text prompt with ACE-Step 1.5 running locally on the GPU (2B turbo model, MIT licence), with the duration matched to the cut. Use whenever a video, explainer, reel or motion graphic needs its own music (documentary jazz, playful classical, café jazz, cinematic underscore, lo-fi, etc.), when stock or synthesized music sounds wrong for the style, or when someone says "score it", "new music", "make a bed for this" or "re-score".
---

# ace-music

Local text-to-music with ACE-Step 1.5. Instrumental only, original output, free for commercial use
(code MIT; checkpoints `ACE-Step/Ace-Step1.5` and `ACE-Step/acestep-5Hz-lm-0.6B` are MIT and ungated, checked 2026-12-08).

## Run

```
python <this skill folder>/gen.py "<prompt>" --duration <seconds> --seed <int> --out <file.wav>
```

- `--duration`: length of the cut plus 4-6 s of spare tail, so the edit can land the music's own ending on the last frame.
- `--seed`: fixed seed = reproducible. Try 3 seeds or 3 prompts and pick by ear.
- `--bpm 96`, `--key "D minor"`: optional; otherwise the 5 Hz LM plans them.
- `--no-lm`: DiT only (faster, less musical structure). `--batch 3` writes `out_1.wav..out_3.wav` from consecutive seeds.
- The script re-launches itself inside the ACE-Step venv (`KIT_ACE_STEP_DIR`) and keeps caches inside the workspace. ACE-Step must be set up once (see the kit README).

Speed measured on an RTX 3070 (8 GB): model load 105-160 s per call (DiT + 0.6B LM, CPU offload), then about 60-80 s to generate 70-90 s of audio. Use `--batch` to pay the load once for several seeds.

## Prompts that work

Write it like a tag list: genre, instruments, mood, tempo feel, use. Always say "instrumental".
- Documentary jazz: "instrumental documentary explainer jazz, curious walking upright bass, brushed drums, muted trumpet, light piano, witty, clean studio recording"
- Playful classical: "instrumental playful chamber music, pizzicato strings, piano, clarinet melody, curious and mischievous documentary underscore"
- Café jazz: "instrumental Italian cafe jazz, swing acoustic guitar, upright bass, brushed drums, light accordion and mandolin accents, warm, tasteful"

## After generating

1. Measure: integrated loudness, spectral centroid, onset density (busy beds fight the voice), and check there is no vocal.
2. Map the beats with the `beat-map` skill, then place hits and cuts on downbeats. Trim or loop on a downbeat with a short crossfade.
3. For narrated films keep ONE continuous bed at a constant level about 19 LU under the voice: no ducking, no cuts (see the PLAYBOOK).

## Limits

- 8 GB VRAM: use the 2B turbo DiT and the 0.6B LM (pt backend, CPU offload). Never the XL models.
- Long durations (> 3 min) need more VRAM and time; generate sections instead.
- Generated music can drift from the prompt; always listen, keep all candidates.
