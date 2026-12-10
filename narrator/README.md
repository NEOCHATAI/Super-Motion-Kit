# Narrator: get a voice as good as ours

The kit's own narrator is a **male, middle-aged, warm American voice**, median pitch about 160 Hz, played at 1.1x with a conversational pace. It was *designed from a text description* in VoiceStudio and then *locked as a clone of that design*, so it sounds like the same person on every line. This folder gets you the same kind of voice on your own PC, for free, and lets you choose it by ear.

| File | What it is |
|---|---|
| `target-fingerprint.json` | numbers measured from our narrator (pitch, pace, brightness, loudness). No audio is shipped. |
| `candidates.json` | ten voice designs to try, each with engine, licence code and a fixed test paragraph |
| `shortlist.py` | designs, locks, speaks, scores and ranks them, writes `SHORTLIST.md` and sample files |
| `voice_metrics.py` | the measuring code (numpy, scipy, soundfile, faster-whisper) |
| `measure_fingerprint.py` | make a fingerprint of your own narrator later |
| `SHORTLIST.sample.md` | what the result looks like (our run, numbers only, no audio) |

## Rules (read first)
1. **Only voices designed from a text description and locked as a clone of your own design.** Never clone a real person, a stock/library voice, a celebrity or an ElevenLabs voice.
2. **You accept the licences, not Claude.** Claude never clicks "Accept" in VoiceStudio.
3. **Check the licence before you post** (table below). The default best-sounding engine is non-commercial.
4. Never commit generated voice audio to a public repository. The kit's `.gitignore` already blocks `*.wav` and `*.mp3`.

## The guided flow (Claude: do these in order, one at a time, wait for the user after each)

### 1. Install VoiceStudio (the user does it)
- Free, open source (AGPL-3.0). Releases: https://github.com/VoiceStudio-Labs/VoiceStudio/releases/latest . We tested **v0.5.10**, file `VoiceStudio-0.5.10-win-x64.exe`. The project says development continues at https://github.com/debpalash/VoiceStudio ; the kit has not been tested on newer versions, so say that.
- Tell the user to install it **on the drive where they keep big files** (the app is small, the models are 2 to 6 GB each) and to run it once.
- NVIDIA GPU needed for VoxCPM2 and CosyVoice 3 (the registry lists them as CUDA only). OmniVoice also runs on other hardware, slower. We ran everything on an 8 GB RTX 3070.

### 2. The licence screens the USER must accept
In VoiceStudio open **Settings, Models** (the Model Catalogue), install these three speech models, and read each licence screen. Accept only what you are happy with:

| Model | Engine id | Licence VoiceStudio shows | Screen to accept? | Use |
|---|---|---|---|---|
| `k2-fsa/OmniVoice` | `omnivoice` | CC BY-NC (version not stated) plus Higgs Audio 2 and Meta Llama 3 tokenizer terms | **Yes**, it blocks until you accept | **Organic posts only.** Not ads, not client work. |
| `openbmb/VoxCPM2` | `voxcpm2` | Apache-2.0 | No screen | Fine for ads. The model card forbids impersonation, fraud and disinformation and asks that AI audio be labelled. |
| `FunAudioLLM/Fun-CosyVoice3-0.5B-2512` | `cosyvoice` | Apache-2.0 | No screen | Fine for ads. |

Sources: the installed app's own `resources/backend/config/model_licenses.json` (checked 2026-12-09, registry `2026-10-09.draft1`), and the model cards: https://huggingface.co/k2-fsa/OmniVoice (code Apache-2.0, **weights CC-BY-NC**), https://huggingface.co/openbmb/VoxCPM2 , https://huggingface.co/FunAudioLLM/Fun-CosyVoice3-0.5B-2512 .

Be straight about what "Apache-2.0" means here: VoiceStudio itself marks VoxCPM2 and CosyVoice 3 as `unreviewed` and says the identifier "is upstream model-card metadata, not verified permission for this distribution". For OmniVoice it states commercial inference is `restricted` and the output terms `unknown`. If a licence matters to your business, read the model card yourself.

Claude can check the state without changing it: `voicestudio --json models list --installed` and look at `license_acceptance.state` (`accepted`, `not_accepted`, `not_required`). `shortlist.py` does this and **skips any engine whose licence is not accepted**, telling you where to click.

### 3. Point the kit at VoiceStudio
Copy `kit.config.example.json` to `kit.config.json` and set:

```json
{
  "VOICESTUDIO_CLI": "D:/path/to/VoiceStudio/resources/cli/voicestudio.exe",
  "OMNIVOICE_DATA_DIR": "D:/VoiceStudio-data/data",
  "OMNIVOICE_CACHE_DIR": "D:/VoiceStudio-data/models"
}
```
The last two are only needed if you moved VoiceStudio's data off `C:`. The CLI starts the engine in the background when needed and `shortlist.py` stops it again. Environment variables of the same names override the file.

### 4. Run the shortlist
```powershell
.venv\Scripts\python.exe narrator\shortlist.py --dry-run     # checks engines and licences, prints the plan
.venv\Scripts\python.exe narrator\shortlist.py                # the real run
```
- Output goes to `projects\narrator-shortlist\`: ranked `01-<id>.mp3` and `.wav`, `SHORTLIST.md`, `scores.json`.
- Time: the first call of each engine loads a 5 GB model (VoxCPM2 took 4.5 minutes cold on our PC); after that a 25 s paragraph takes about 1 minute. Plan on **about 45 to 60 minutes for all ten** on an 8 GB RTX 3070. It resumes if interrupted.
- The first run downloads the `small.en` speech-recognition model (about 250 MB) for the word-accuracy score. Set `KIT_WHISPER_DIR` to reuse a copy.
- If you share the GPU with renders, set `KIT_GPU_LOCK` to a folder path. The script `mkdir`s it before each GPU step and removes it after, waiting while someone else holds it.

### 5. Send the user the shortlist
Send the **MP3 files in rank order** and the table from `SHORTLIST.md` (rank, id, engine, licence, score, a one-line description). Say plainly:
- the scores are *measured closeness to our narrator*, not a judgement of how it sounds; nobody has listened until the user does;
- voices marked `NC` are for organic posts only;
- they can ask for changes (deeper, warmer, faster) and Claude edits `candidates.json` and reruns with `--only`.

### 6. Lock the pick
```powershell
.venv\Scripts\python.exe narrator\shortlist.py --pick us-mid-moderate-vox --write-config
```
This keeps that one locked clone, deletes the other `sl-` voices the shortlist made (only those; your own voices are never touched), copies its reference clip to `projects\narrator\reference.wav` and writes `VOICESTUDIO_VOICE_ID`, `VOICESTUDIO_REF` and `VOICESTUDIO_ENGINE` into `kit.config.json`. Then `tools/narrate.py <folder>` narrates in that voice (phrase by phrase, several takes, 1.1x, the take closest to the locked voice, every phrase levelled).

## What "close to ours" means (what is scored)
`shortlist.py` speaks the same test paragraph (80 words, about 25 s) with three seeds per candidate, applies the same trim and 1.1x as `narrate.py`, and scores each take 0 to 100 against `target-fingerprint.json`. A score is 100 when the number sits inside the range our own narrator shows across a reference clip and four finished films, and falls to 0 a fixed distance outside it.

| Part | Weight | Measured as |
|---|---|---|
| Pitch | 25 | median pitch against our band (about 158 to 175 Hz), in semitones |
| Timbre | 15 | cepstral distance to our narrator (the same recipe `narrate.py` uses to pick takes) |
| Pace | 10 | words per second, pauses capped |
| Brightness | 10 | spectral centroid, tilt (dB per octave) and high/low band ratio |
| Pitch range | 5 | p10 to p90 of pitch in semitones (flat reads score low) |
| Drift | 10 | slow pitch wandering inside the paragraph, and how much the voice changes between seeds |
| Loudness stability | 5 | spread of one-second loudness windows (K-weighted), before levelling |
| ASR accuracy | 20 | share of words `faster-whisper small.en` heard correctly; mis-reads cost points fast |

Our narrator's numbers (median over reference clip and four films, 1.1x): pitch **163 Hz** (158 to 175), range 8.9 semitones, pace **3.4 words/s**, centroid 1,030 Hz, tilt about -5.1 dB per octave, drift about 1.1 semitones. Pitch comes from an autocorrelation tracker in `voice_metrics.py`, so compare it only with numbers from the same tool.

**What is not measured:** warmth as a listener hears it, acting, breathing, how natural a pause feels. Those need ears.

## How a voice is made (and why it is locked)
VoiceStudio's design vocabulary is fixed: gender, age, pitch (low, moderate, high ...), English accent, whisper. Words like "warm" are dropped. A designed voice is re-imagined on every call, so three lines can come out as three different men. So `shortlist.py` speaks a reference passage with each design three times, keeps the take nearest the fingerprint, and **locks it as a clone of that design**. All later takes come from the clone. The reference clip is made by an engine from your own text description, not by recording a person.

Pitch notes from our testing: "low pitch" gave a median of about 106 Hz (too deep for our target), "moderate pitch" about 145 Hz on VoxCPM2.

## Licence limits at a glance
| Engine | Weights | Organic posts | Ads and client work |
|---|---|---|---|
| OmniVoice | CC BY-NC | yes | **no** |
| VoxCPM2 | Apache-2.0 | yes | yes (read the card: no impersonation, label AI audio) |
| CosyVoice 3 | Apache-2.0 | yes | yes |
| Voice designed on OmniVoice, spoken on VoxCPM2 (`NC-ref`) | reference clip is OmniVoice output | yes | treat as **no** until the terms are clear |

Your reference clip and everything you generate must come from a voice you designed. The kit never ships a voice.

## Alternative: ElevenLabs (paid plan)
Some users prefer ElevenLabs v4 for natural cadence. Be honest about the limits:
- Our TOFU films used the stock library voice **"Henry"** (`pVnrL6sighQX7hVz89cp`). It is a library voice that belongs to a real person: use it only through ElevenLabs, **never clone it**, never reuse its audio to train or clone anything.
- **Free-plan audio is not commercially usable, and upgrading later does not change that for takes already made.** Subscribe first, then generate the take you will publish. Read https://elevenlabs.io/terms-of-use .
- A paid plan costs money every month; Claude never signs in or buys it for you. Setup, v4 tags and the one-call-per-script rule are in [`ELEVENLABS.md`](../ELEVENLABS.md).
- ElevenLabs also has its own text-based voice design. If you go that way, design a voice from a description, keep that voice, and do not pick a library voice that sounds like a famous person.
- Whichever route you use, run the take through `tools/prep_voice.py` (1.1x and level every phrase) before mixing.

In our own tests the local voices were weaker than ElevenLabs on cadence. They are free, private and have no per-use cost.

## Tried and not chosen (do not propose again)
Three alternative designs made to sound deeper (a deep American, a deeper American, a deep British) were rejected by the maker ("stick with the original"). They are listed in `candidates.json` under `tried_not_chosen` and are not in the ranking. Never propose cloning a real person or a stock voice to get closer.

## Make a fingerprint of your own narrator
Once you have a narrator you like (a reference clip and a few levelled narrations):
```powershell
.venv\Scripts\python.exe narrator\measure_fingerprint.py --out narrator\my-fingerprint.json --name "My narrator" ^
  --clip reference=projects\narrator\reference.wav --clip film-1=projects\film-1\voice\voice.wav
.venv\Scripts\python.exe narrator\shortlist.py --fingerprint narrator\my-fingerprint.json
```
Clip labels are what you type before `=`; paths are not written to the file.

## Fixing a bad result
| Symptom | Do |
|---|---|
| `UNAVAILABLE` for an engine | the model is not installed, or its licence is not accepted. Do steps 1 and 2 yourself, then rerun. |
| Every candidate is far from 160 Hz | add a candidate with `high pitch` (moderate gave about 145 Hz on VoxCPM2) |
| Words wrong in every take | rerun with `--only`; very long paragraphs hurt some engines |
| Out of GPU memory | close other GPU apps; the script unloads models between engines |
| Voice changes line to line | you are using a design, not the locked clone: run `--pick` |

## Status of the shortlist tool (read this)
`shortlist.py` is **tested only partway**: on our PC it designed and scored the first candidates (scores of about 77 to 92 out of 100 against our narrator's fingerprint) and then we stopped the run to free the machine, so we have **not** seen all ten finish end to end. The scripts compile, the fingerprint and the ten candidate descriptions are in place, and the run resumes where it stopped. **Your Claude does the full run on your machine, and fixes anything that breaks on first use.** Treat scores as a ranking aid, not a verdict: nobody has listened to the ranked samples yet, so the final choice is yours, by ear.
