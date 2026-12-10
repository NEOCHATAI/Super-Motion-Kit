"""Measure a narrator voice and write its fingerprint (numbers only, never audio).

usage:  python measure_fingerprint.py --out target-fingerprint.json --name "My locked narrator"
            --speed 1.1 --clip reference=ref.wav --clip film-a=a/voice.wav --clip film-b=b/voice.wav

Use it on your own locked narrator (a reference clip plus a few levelled narrations) to make a fingerprint of
your own, then give that file to shortlist.py with --fingerprint. The kit ships the fingerprint of the maker's
narrator in target-fingerprint.json; measuring needs only numpy, scipy, soundfile and faster-whisper.
Clip labels are what you type before the '='; file paths are not written into the output.
"""
import argparse
import datetime
import json
import os
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tools"))
import voice_metrics as vm  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
ap.add_argument("--name", default="narrator")
ap.add_argument("--speed", type=float, default=1.1, help="playback speed the clips were sped up by")
ap.add_argument("--clip", action="append", required=True, metavar="LABEL=PATH")
ap.add_argument("--whisper-dir", default=os.environ.get("KIT_WHISPER_DIR"))
ap.add_argument("--whisper-model", default="small.en")
a = ap.parse_args()

per = []
for spec in a.clip:
    label, path = spec.split("=", 1)
    m, _ = vm.analyse(path, whisper_dir=a.whisper_dir, whisper_model=a.whisper_model)
    m["label"] = label
    per.append(m)
    print(label, json.dumps({k: m[k] for k in ("duration_s", "pitch", "spectrum", "loudness", "rate")}))


def stat(get):
    v = [get(m) for m in per]
    return dict(value=round(statistics.median(v), 3), min=round(min(v), 3), max=round(max(v), 3))


target = dict(
    median_pitch_hz=stat(lambda m: m["pitch"]["median_hz"]),
    pitch_range_p10_p90_st=stat(lambda m: m["pitch"]["range_st"]),
    pitch_drift_st=stat(lambda m: m["pitch"]["drift_st"]),
    rate_words_per_s=stat(lambda m: m["rate"]["words_per_s"]),
    spectral_centroid_hz=stat(lambda m: m["spectrum"]["centroid_hz"]),
    spectral_tilt_db_per_octave=stat(lambda m: m["spectrum"]["tilt_db_oct"]),
    high_vs_low_band_db=stat(lambda m: m["spectrum"]["hi_lo_db"]),
    loudness_lufs=stat(lambda m: m["loudness"]["lufs"]),
    loudness_spread_db=stat(lambda m: m["loudness"]["spread_db"]),
)
import numpy as np  # noqa: E402
timbre = [round(float(v), 4) for v in np.mean([m["timbre"] for m in per], axis=0)]
doc = dict(
    name=a.name,
    measured=datetime.date.today().isoformat(),
    playback_speed=a.speed,
    note=("Numbers measured from audio with narrator/voice_metrics.py. No audio is shipped. 'value' is the median over "
          "the clips, min/max show how much the narrator itself varies. Pitch is an autocorrelation tracker, so "
          "compare it only with numbers from the same tool."),
    clips=[dict(label=m["label"], duration_s=m["duration_s"], words=m["rate"]["n_words"], pitch=m["pitch"],
                spectrum=m["spectrum"], loudness=m["loudness"], rate=m["rate"]) for m in per],
    target=target,
    timbre_cepstrum_mean=timbre,
)
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
with open(a.out, "w", encoding="utf-8") as fh:
    json.dump(doc, fh, indent=1)
print("wrote", a.out)
