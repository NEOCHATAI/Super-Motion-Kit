#!/usr/bin/env python3
"""wx_words.py <audio> <out words.json>  ->  [{"w": "word", "s": start_s, "e": end_s}, ...]

Word-level forced alignment with WhisperX (wav2vec2). Runs on CPU, about 2 minutes for a 55 s voice.
Looks for WhisperX in this order: env KIT_WHISPERX (path to the whisperx executable), <workspace>/.venv-whisperx, `whisperx` on PATH.
Models are cached by WhisperX/Hugging Face in their normal cache folders; set HF_HOME and TORCH_HOME to a roomy drive first.
Spoken numbers come back as digits: match words by position and time, the script text is the truth.
"""
import json, os, shutil, subprocess, sys, tempfile
from pathlib import Path

def find_whisperx():
    env = os.environ.get("KIT_WHISPERX")
    if env and Path(env).exists():
        return env
    root = Path(__file__).resolve().parents[3]  # <workspace>/skills/launch-craft/scripts -> <workspace>
    for rel in (".venv-whisperx/Scripts/whisperx.exe", ".venv-whisperx/bin/whisperx"):
        p = root / rel
        if p.exists():
            return str(p)
    return shutil.which("whisperx")

def main():
    if len(sys.argv) != 3 or not Path(sys.argv[1]).is_file():
        sys.exit(__doc__)
    exe = find_whisperx()
    if not exe:
        sys.exit("WhisperX not found. Install it (see skills/launch-craft/SKILL.md) or set KIT_WHISPERX.")
    audio, out = sys.argv[1], sys.argv[2]
    with tempfile.TemporaryDirectory() as tmp:
        cmd = [exe, audio, "--model", "small.en", "--compute_type", "int8", "--device", "cpu",
               "--language", "en", "--output_format", "json", "--output_dir", tmp]
        r = subprocess.run(cmd, capture_output=True, text=True)
        files = list(Path(tmp).glob("*.json"))
        if r.returncode != 0 or not files:
            sys.exit("WhisperX failed:\n" + (r.stderr or "")[-1500:])
        data = json.loads(files[0].read_text(encoding="utf-8"))
    words = [{"w": w["word"].strip(), "s": round(w["start"], 3), "e": round(w["end"], 3)}
             for seg in data["segments"] for w in seg["words"] if "start" in w]
    Path(out).write_text(json.dumps(words, indent=1), encoding="utf-8")
    print(len(words), "words, last end", words[-1]["e"] if words else "n/a")

if __name__ == "__main__":
    main()
