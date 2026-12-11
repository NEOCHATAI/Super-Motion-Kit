# ElevenLabs narration

> **ElevenLabs is the only outside API in this kit that improves the result, and it is optional.** The free local narrator (VoiceStudio, see `narrator/README.md`) works fine. Use ElevenLabs only if you have a paid plan and prefer its voice.

## Setup
1. Create your own ElevenLabs account at https://elevenlabs.io.
2. In Claude Code, run `/plugin`, add the **ElevenLabs** plugin, and sign in when it asks. You do the sign-in; Claude never does.
3. Ask Claude to list voices to confirm the connection.

An API key is only needed if you write your own scripts against the API. If you do, keep it in the `ELEVENLABS_API_KEY` environment variable, never in a file here.

## The voice we used
The stock library voice **"Henry - Deep, Professional, and Soothing"**, voice id `pVnrL6sighQX7hVz89cp`, model **v4**, stability 50, similarity 75. Library voices can change or be withdrawn; any clear narrator works.

## Writing for v4
- Tags in square brackets steer delivery: `[curious]`, `[deadpan]`, `[amused]`, `[excited]`, `[softly]`, `[whispers]`, `[thoughtful]`, `[shouting]`.
- `...` is a beat. CAPS stresses one word. A blank line is a breath.
- Write numbers as words. Write the way you would talk to one friend.
- One tag per paragraph at most. Too many tags and it performs instead of telling.

Example:
```
[curious] What if your chair got one centimetre taller... every time you checked your phone?

[amused] Day one. Lovely. You finally reach the top shelf.

[deadpan] By lunch... you can see the roof.

So you stop checking. [softly] For almost a WHOLE minute.

[building] Friday, you're taller than the building next door. Pigeons are filing complaints.

[deadpan] Luckily... the signal up here is excellent.

[thoughtful] Turns out the chair was never the problem.

[whispers] You just checked again... didn't you?
```

## Credits and cost
- **One call for the whole script.** Every generation spends credits, so never send a second call to "retry" because a result is slow: it starts and charges another one.
- Leave the number of generations at its default. Fix the script before generating, not after.
- Our scripts were about 900 to 1,000 characters with tags for a film of about 55 s. Check current prices and your remaining credits yourself.

## Licence
- Audio made on the **free plan** may not be used commercially, and upgrading later does not change that for takes already made. Subscribe first, then generate the take you will publish.
- Read the current terms: https://elevenlabs.io/terms-of-use. Library voices belong to real people: use them through ElevenLabs only and never clone them.
- Results can carry sign-in or signed download links. Never paste a flow link or download URL into a file in this project or share one.

## Then
```powershell
.venv\Scripts\python.exe tools\prep_voice.py take.mp3 projects\my-film\voice\voice.wav
.venv\Scripts\python.exe tools\word_timings.py projects\my-film\voice\voice.wav projects\my-film\voice\words.json
```

## Free local option
`tools/narrate.py` drives a locally installed VoiceStudio. Design your own voice (never clone a real person), and check the engine's **model** licence: the OmniVoice model is CC BY-NC (non-commercial); VoxCPM2 is Apache-2.0. Local voices were weaker than ElevenLabs in our tests.
