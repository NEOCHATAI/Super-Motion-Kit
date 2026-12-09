"""beat-map: read a song with librosa and write the cut grid a motion graphic needs.

usage: python beatmap.py <audio> [--out beatmap.json] [--bpm-hint 130] [--sections 8]

Writes JSON with: tempo, beat and downbeat times, bar length, onsets (sharp hits worth a visual
accent), a per-bar loudness curve, sections (where the song changes character), drops (the bars
where energy jumps most) and quiet bars (breaks). Prints a short readable summary too.
"""
import argparse, json, sys
import numpy as np
import librosa

ap = argparse.ArgumentParser()
ap.add_argument("audio")
ap.add_argument("--out", default=None)
ap.add_argument("--bpm-hint", type=float, default=None, help="expected BPM, steers the tracker")
ap.add_argument("--sections", type=int, default=8)
ap.add_argument("--beats-per-bar", type=int, default=4)
a = ap.parse_args()

y, sr = librosa.load(a.audio, sr=44100, mono=True)
dur = len(y) / sr
hop = 256
onset_env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
kw = {"start_bpm": a.bpm_hint} if a.bpm_hint else {}
tempo, beats = librosa.beat.beat_track(onset_envelope=onset_env, sr=sr, hop_length=hop, units="frames", **kw)
tempo = float(np.atleast_1d(tempo)[0])
beat_t = librosa.frames_to_time(beats, sr=sr, hop_length=hop)

# The tracker's tempo is quantised to the hop (~23 ms), which drifts ~0.2 s over 30 s. Fit a rigid grid instead:
# search period and phase so grid points sit on the strongest onsets (sub-frame, interpolated), then rebuild
# the beats from that grid over the whole song, intro included.
def grid_score(p, ph):
    ts = np.arange(ph, dur, p)
    fr = ts * sr / hop
    return float(np.mean(np.interp(fr, np.arange(len(onset_env)), onset_env)))

if len(beat_t) > 8:
    idx = np.round((beat_t - beat_t[0]) / np.median(np.diff(beat_t)))
    p0 = float(np.polyfit(idx, beat_t, 1)[0])
    best = (-1, p0, 0.0)
    for p in np.linspace(p0 * 0.99, p0 * 1.01, 161):
        for ph in np.linspace(0, p, 48, endpoint=False):
            s = grid_score(p, ph)
            if s > best[0]:
                best = (s, p, ph)
    _, p, ph = best
    for p2 in np.linspace(p - 0.0005, p + 0.0005, 41):  # fine pass
        for ph2 in np.linspace(ph - 0.006, ph + 0.006, 25):
            s = grid_score(p2, ph2 % p2)
            if s > best[0]:
                best = (s, p2, ph2 % p2)
    _, p, ph = best
    # Spectral-flux peaks sit a little off the true attack. Pull the phase onto the kick: in the low band
    # (< 150 Hz), find each beat's steepest envelope rise within +/-60 ms and shift by the median offset.
    from scipy.signal import butter, sosfiltfilt
    lowy = np.abs(sosfiltfilt(butter(4, 150, "lowpass", fs=sr, output="sos"), y))
    k = int(sr * 0.002)
    env = np.convolve(lowy, np.ones(k) / k, mode="same")
    d = np.diff(env)
    loud = np.percentile(env, 70)
    offs = []
    for t in np.arange(ph, dur, p):
        i0, i1 = int((t - 0.06) * sr), int((t + 0.06) * sr)
        if i0 < 0 or i1 >= len(d) or env[i0:i1].max() < loud:
            continue
        offs.append((i0 + int(np.argmax(d[i0:i1]))) / sr - t)
    if len(offs) >= 8:
        ph = (ph + float(np.median(offs))) % p
    tempo = 60.0 / p
    beat_t = np.arange(ph, dur, p)
    beats = np.clip(np.round(beat_t * sr / hop).astype(int), 0, len(onset_env) - 1)

# Downbeat phase. Songs change section on a bar line, so the beats where loudness jumps most (the drop, the
# re-entry after a break) are downbeats: vote with the biggest jumps. Fall back to the strongest low-end beat.
bpb = a.beats_per_bar
rms_b = librosa.feature.rms(y=y, hop_length=hop)[0]
bdb = np.array([20 * np.log10(np.mean(rms_b[beats[i]:beats[i + 1]]) + 1e-9) for i in range(len(beats) - 1)])
jump = np.array([bdb[i] - np.mean(bdb[max(0, i - 4):i]) if i >= 2 else 0 for i in range(len(bdb))])
votes = np.zeros(bpb)
for i in np.argsort(-jump)[:6]:
    if jump[i] > 3:
        votes[i % bpb] += jump[i]
if votes.max() > 0:
    phase = int(np.argmax(votes))
else:
    S = np.abs(librosa.stft(y, hop_length=hop))
    freqs = librosa.fft_frequencies(sr=sr)
    low = librosa.onset.onset_strength(S=librosa.amplitude_to_db(S[freqs < 150]), sr=sr, hop_length=hop)
    phase = int(np.argmax([float(np.mean(low[beats[q::bpb]])) if len(beats[q::bpb]) else 0 for q in range(bpb)]))
down_t = beat_t[phase::bpb]
bar = bpb * 60.0 / tempo

# Onsets: sharp transients, for accents between beats.
on_f = librosa.onset.onset_detect(onset_envelope=onset_env, sr=sr, hop_length=hop, backtrack=False)
on_t = librosa.frames_to_time(on_f, sr=sr, hop_length=hop)
on_s = onset_env[on_f]
keep = on_s >= np.percentile(on_s, 60) if len(on_s) else []
onsets = [round(float(t), 3) for t in on_t[keep]]

# Loudness per bar (RMS in dB), then drops (biggest rises) and breaks (quietest bars).
rms = librosa.feature.rms(y=y, hop_length=hop)[0]
rms_t = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=hop)
bars = []
edges = list(down_t) + [dur]
for i in range(len(edges) - 1):
    m = (rms_t >= edges[i]) & (rms_t < edges[i + 1])
    db = float(20 * np.log10(np.mean(rms[m]) + 1e-9)) if m.any() else -80.0
    bars.append({"bar": i, "t": round(float(edges[i]), 3), "db": round(db, 1)})
dbs = np.array([b["db"] for b in bars]) if bars else np.array([])
drops = []
if len(dbs) > 4:
    rise = np.array([dbs[i] - np.mean(dbs[max(0, i - 2):i]) if i > 0 else 0 for i in range(len(dbs))])
    for i in np.argsort(-rise)[:4]:
        if rise[i] > 2.5:
            after = dbs[i:i + 8]
            drops.append({"bar": int(i), "t": bars[i]["t"], "rise_db": round(float(rise[i]), 1),
                          "loud_bars_after": int(np.sum(after > np.median(dbs)))})
    drops.sort(key=lambda d: d["t"])
breaks = [b for b in bars if len(dbs) and b["db"] < np.percentile(dbs, 15)]

# Sections: agglomerative segmentation on beat-synced chroma + MFCC.
sections = []
try:
    chroma = librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=hop)
    mfcc = librosa.feature.mfcc(y=y, sr=sr, hop_length=hop, n_mfcc=13)
    feat = librosa.util.sync(np.vstack([librosa.util.normalize(chroma), librosa.util.normalize(mfcc)]), beats)
    k = max(2, min(a.sections, feat.shape[1] // 4))
    bnd = librosa.segment.agglomerative(feat, k)
    bnd_t = sorted(set(float(beat_t[min(i, len(beat_t) - 1)]) for i in bnd))
    # snap to the nearest downbeat
    sections = sorted(set(round(float(down_t[np.argmin(np.abs(down_t - t))]), 3) for t in bnd_t)) if len(down_t) else []
except Exception as e:  # segmentation is a nice-to-have
    print("sections skipped:", e, file=sys.stderr)

out = {
    "file": a.audio, "duration": round(dur, 3), "tempo": round(tempo, 3), "beats_per_bar": bpb,
    "bar": round(bar, 5), "beat": round(60.0 / tempo, 5), "first_downbeat": round(float(down_t[0]), 4) if len(down_t) else 0,
    "beats": [round(float(t), 3) for t in beat_t], "downbeats": [round(float(t), 3) for t in down_t],
    "onsets": onsets, "bars": bars, "drops": drops, "breaks": [b["bar"] for b in breaks], "sections": sections,
}
path = a.out or (a.audio.rsplit(".", 1)[0] + ".beatmap.json")
with open(path, "w", encoding="utf-8") as f:
    json.dump(out, f, indent=1)
print(f"tempo {out['tempo']} BPM  bar {out['bar']} s  first downbeat {out['first_downbeat']} s  duration {out['duration']} s")
print(f"{len(out['beats'])} beats, {len(out['downbeats'])} bars, {len(onsets)} accent onsets")
for d in drops:
    print(f"drop  bar {d['bar']:>3} @ {d['t']:>7.2f}s  +{d['rise_db']} dB, loud for {d['loud_bars_after']}/8 bars after")
print("breaks (quiet bars):", out["breaks"][:20])
print("section starts (s):", sections)
print("->", path)
