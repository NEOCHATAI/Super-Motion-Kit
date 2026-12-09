"""Master the mix to -16 LUFS (true peak <= -1 dBTP) and mux it onto the picture.

usage:  python finish.py picture.mp4 mix.wav FINAL/my-film.mp4 [--share-mb 30]
Writes the full-quality file (video stream copied) and my-film-share.mp4 (re-encoded to stay under --share-mb).
"""
import argparse
import os
import re
import subprocess
import tempfile

ap = argparse.ArgumentParser()
ap.add_argument("picture")
ap.add_argument("mix")
ap.add_argument("out")
ap.add_argument("--share-mb", type=float, default=30)
ap.add_argument("--lufs", type=float, default=-16.0)
a = ap.parse_args()


def ff(args, check=True):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-y", *args], capture_output=True, text=True)
    if check and r.returncode:
        raise SystemExit(r.stderr[-800:])
    return r


def measure(p):
    s = ff(["-nostats", "-i", p, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr
    s = s[s.rfind("Summary:"):]
    g = lambda k: float(re.search(k + r":\s+(-?[\d.]+)", s).group(1))
    return g("I"), g("Peak"), g("LRA")


def duration(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    master = os.path.join(tmp, "master.wav")
    gain = a.lufs - measure(a.mix)[0]
    for _ in range(4):  # gain, then a 4x-oversampled limiter; repeat until the loudness lands
        ff(["-i", a.mix, "-af", f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.80:attack=1:release=60:level=false,aresample=48000",
            "-c:a", "pcm_s24le", master])
        i, tp, _ = measure(master)
        if abs(i - a.lufs) <= 0.1 and tp <= -1.0:
            break
        gain += a.lufs - i

    dur = duration(a.picture)
    ff(["-i", a.picture, "-i", master, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k",
        "-t", f"{dur:.3f}", "-movflags", "+faststart", a.out])
    share = os.path.splitext(a.out)[0] + "-share.mp4"
    kbps = int((a.share_mb * 0.9 * 8000) / dur - 160)
    kbps = min(kbps, 8000)
    log = os.path.join(tmp, "x264")
    base = ["-c:v", "libx264", "-preset", "slow", "-b:v", f"{kbps}k", "-passlogfile", log]
    ff(["-i", a.picture, "-map", "0:v:0", *base, "-pass", "1", "-an", "-f", "null", os.devnull])
    ff(["-i", a.picture, "-i", master, "-map", "0:v:0", "-map", "1:a:0", *base, "-maxrate", f"{int(kbps * 1.5)}k",
        "-bufsize", f"{kbps * 2}k", "-pass", "2", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
        "-t", f"{dur:.3f}", "-movflags", "+faststart", share])

for p in (a.out, share):
    i, tp, lra = measure(p)
    print(f"{p}: {os.path.getsize(p) / 1e6:.1f} MB, {i} LUFS, true peak {tp} dBTP, LRA {lra}")
