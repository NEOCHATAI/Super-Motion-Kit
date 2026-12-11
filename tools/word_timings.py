"""Word-level timings of the finished voice track (faster-whisper, runs on the CPU).

usage:  python word_timings.py voice/voice.wav voice/words.json [--model small.en]
Writes [{"w": word, "s": start, "e": end}, ...]. The picture is built to these numbers.
The model downloads once into the kit cache.
"""
import argparse
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kitconfig  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("audio")
ap.add_argument("out")
ap.add_argument("--model", default="small.en")
ap.add_argument("--language", default="en")
a = ap.parse_args()

import subprocess  # noqa: E402

import numpy as np  # noqa: E402
from faster_whisper import WhisperModel  # noqa: E402


def load_audio(path):
    """Decode with ffmpeg (a kit requirement) instead of letting faster-whisper open the file through the `av`
    package: the newest `av` release broke that call on a fresh install (TypeError: metadata_errors)."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


model = WhisperModel(a.model, device="cpu", compute_type="int8",
                     download_root=os.path.join(kitconfig.CACHE_DIR, "whisper"))
segments, _ = model.transcribe(load_audio(a.audio), word_timestamps=True, language=a.language, beam_size=5)
words = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for s in segments for w in s.words]
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
with open(a.out, "w", encoding="utf-8") as fh:
    json.dump(words, fh, indent=1)
print(len(words), "words; last ends at", words[-1]["e"] if words else 0)
print(" ".join(f"{w['w']}@{w['s']}" for w in words))
