"""Where the voice actually starts a sound: onset times (seconds) of voice/voice.wav, written to voice/onsets.json.
build.mjs snaps each word cue to the nearest onset within 90 ms, so a hit lands on the consonant, not on the
speech-to-text guess.   usage: python scripts/voice_onsets.py voice/voice.wav voice/onsets.json   (needs librosa)
"""
import json
import sys

import librosa

y, sr = librosa.load(sys.argv[1], sr=None, mono=True)
t = librosa.onset.onset_detect(y=y, sr=sr, units="time", hop_length=128, backtrack=True)
json.dump([round(float(x), 3) for x in t], open(sys.argv[2], "w"))
print(len(t), "onsets ->", sys.argv[2])
