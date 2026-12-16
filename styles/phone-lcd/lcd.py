"""Old-phone LCD look: threshold -> two colours -> pixel blocks -> grid -> slight ghosting.

  python lcd.py IN.mp4 OUT.mp4 [--cell 6] [--dither 0.0]    run any clip or footage through the look

Import it to draw your own screens (see demo.py): a film is a 1-bit array of 180 x 320 pixels, True = ink,
and Screen.frame() turns each one into a finished 1080 x 1920 frame. Needs numpy and ffmpeg."""
import argparse, subprocess
import numpy as np

DARK = np.array([0x17, 0x28, 0x3A], np.float32)
LIGHT = np.array([0x5E, 0x9C, 0x82], np.float32)
FPS_IN, FPS_OUT = 12, 30          # the screen updates 12x a second, the file plays at 30
BAYER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + 0.5) / 16 - 0.5

GLYPHS = {  # 5x7, one string per row, rows split by spaces
    "A": "01110 10001 10001 11111 10001 10001 10001", "B": "11110 10001 11110 10001 10001 10001 11110",
    "C": "01110 10001 10000 10000 10000 10001 01110", "D": "11110 10001 10001 10001 10001 10001 11110",
    "E": "11111 10000 11110 10000 10000 10000 11111", "F": "11111 10000 11110 10000 10000 10000 10000",
    "G": "01110 10001 10000 10111 10001 10001 01111", "H": "10001 10001 11111 10001 10001 10001 10001",
    "I": "01110 00100 00100 00100 00100 00100 01110", "J": "00111 00010 00010 00010 00010 10010 01100",
    "K": "10001 10010 10100 11000 10100 10010 10001", "L": "10000 10000 10000 10000 10000 10000 11111",
    "M": "10001 11011 10101 10101 10001 10001 10001", "N": "10001 11001 10101 10011 10001 10001 10001",
    "O": "01110 10001 10001 10001 10001 10001 01110", "P": "11110 10001 10001 11110 10000 10000 10000",
    "Q": "01110 10001 10001 10001 10101 10010 01101", "R": "11110 10001 10001 11110 10100 10010 10001",
    "S": "01111 10000 10000 01110 00001 00001 11110", "T": "11111 00100 00100 00100 00100 00100 00100",
    "U": "10001 10001 10001 10001 10001 10001 01110", "V": "10001 10001 10001 10001 10001 01010 00100",
    "W": "10001 10001 10001 10101 10101 10101 01010", "X": "10001 10001 01010 00100 01010 10001 10001",
    "Y": "10001 10001 01010 00100 00100 00100 00100", "Z": "11111 00001 00010 00100 01000 10000 11111",
    "0": "01110 10011 10101 10101 11001 10001 01110", "1": "00100 01100 00100 00100 00100 00100 01110",
    "2": "01110 10001 00001 00110 01000 10000 11111", "3": "11110 00001 00001 01110 00001 00001 11110",
    "4": "00010 00110 01010 10010 11111 00010 00010", "5": "11111 10000 11110 00001 00001 10001 01110",
    "6": "00110 01000 10000 11110 10001 10001 01110", "7": "11111 00001 00010 00100 01000 01000 01000",
    "8": "01110 10001 10001 01110 10001 10001 01110", "9": "01110 10001 10001 01111 00001 00010 01100",
    ".": "00000 00000 00000 00000 00000 01100 01100", "!": "00100 00100 00100 00100 00100 00000 00100",
    "'": "00100 00100 00000 00000 00000 00000 00000", ",": "00000 00000 00000 00000 00000 00100 01000",
    "=": "00000 00000 11111 00000 11111 00000 00000", "/": "00001 00001 00010 00100 01000 10000 10000",
    "?": "01110 10001 00001 00110 00100 00000 00100", ":": "00000 01100 01100 00000 01100 01100 00000",
    "-": "00000 00000 00000 11111 00000 00000 00000", " ": "00000 00000 00000 00000 00000 00000 00000",
}


def probe(path):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                                   "stream=width,height", "-of", "csv=p=0", path], text=True)
    w, h = out.strip().split(",")[:2]
    return int(w), int(h)


def read_gray(path, w, h, fps=None, extra=()):
    """Decode any image or video to grey frames of exactly w x h (cover crop). Transparency becomes white."""
    vf = f"scale={w}:{h}:force_original_aspect_ratio=increase:flags=area,crop={w}:{h}"
    if fps:
        vf = f"fps={fps}," + vf
    cmd = ["ffmpeg", "-v", "error", *extra, "-i", path, "-vf", vf, "-pix_fmt", "rgba", "-f", "rawvideo", "-"]
    raw = subprocess.check_output(cmd)
    a = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 4).astype(np.float32) / 255
    lum = a[..., :3] @ np.array([.299, .587, .114], np.float32)
    return lum * a[..., 3] + (1 - a[..., 3])


def otsu(g):
    hist, _ = np.histogram(g, bins=128, range=(0, 1))
    p = hist / max(hist.sum(), 1)
    w = np.cumsum(p)
    m = np.cumsum(p * np.arange(128))
    var = (m[-1] * w - m) ** 2 / np.maximum(w * (1 - w), 1e-9)
    return float((np.argmax(var) + 1) / 128)


def binarise(g, thr, dither=0.0):
    """True = dark ink."""
    if dither:
        h, w = g.shape
        g = g + np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w] * dither
    return g < thr


def text(ink, s, cx, y, scale=2, invert=False, box=False):
    wpx = (len(s) * 6 - 1) * scale
    x = int(cx - wpx / 2)
    if box:
        ink[max(y - 2 * scale, 0):y + 9 * scale, max(x - 3 * scale, 0):x + wpx + 3 * scale] = not invert
    for i, ch in enumerate(s.upper()):
        rows = GLYPHS.get(ch, GLYPHS["?"]).split()
        for r, row in enumerate(rows):
            for c, bit in enumerate(row):
                if bit == "1":
                    px, py = x + (i * 6 + c) * scale, y + r * scale
                    if 0 <= px <= ink.shape[1] - scale and 0 <= py <= ink.shape[0] - scale:
                        ink[py:py + scale, px:px + scale] = not (box or invert)


def status_bar(ink, battery=4, signal=4):
    h, w = ink.shape
    ink[:16, :] = False
    for i in range(signal):
        ink[12 - (i + 1) * 2:12, 5 + i * 4:8 + i * 4] = True
    ink[4:12, w - 26:w - 7] = True
    ink[6:10, w - 7:w - 5] = True
    ink[6:10, w - 24:w - 9] = False
    for i in range(battery):
        ink[7:9, w - 23 + i * 4:w - 20 + i * 4] = True
    ink[15, :] = True


def softkey(ink, label):
    h, w = ink.shape
    ink[h - 22:, :] = False
    ink[h - 22, :] = True
    text(ink, label, w / 2, h - 17, scale=2)


class Screen:
    """Turns a 1-bit low-res picture into the finished full-size frame."""

    def __init__(self, W, H, cell):
        self.W, self.H, self.cell = W, H, cell
        yy, xx = np.mgrid[0:H, 0:W]
        gap = ((xx % cell) == cell - 1) | ((yy % cell) == cell - 1)
        vign = 1 - 0.10 * (((xx / W - .5) ** 2 + (yy / H - .5) ** 2) * 2)
        self.mask = (np.where(gap, 0.90, 1.0) * vign).astype(np.float32)[..., None]
        self.prev = None

    def frame(self, ink, ghost=0.28):
        lvl = ink.astype(np.float32)
        if self.prev is not None:          # pixels fade out more slowly than they switch on
            lvl = np.maximum(lvl, self.prev * ghost)
        self.prev = lvl
        big = np.repeat(np.repeat(lvl, self.cell, 0), self.cell, 1)[: self.H, : self.W]
        rgb = LIGHT + (DARK - LIGHT) * big[..., None]
        return np.clip(rgb * self.mask, 0, 255).astype(np.uint8)


def writer(out, W, H, audio_from=None):
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(FPS_IN), "-i", "-"]
    if audio_from:
        cmd += ["-i", audio_from, "-map", "0:v", "-map", "1:a?", "-c:a", "aac", "-b:a", "192k", "-shortest"]
    cmd += ["-r", str(FPS_OUT), "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out]
    return subprocess.Popen(cmd, stdin=subprocess.PIPE)


def run_filter(src, out, cell, dither):
    W, H = probe(src)
    W, H = W - W % 2, H - H % 2
    w, h = -(-W // cell), -(-H // cell)
    frames = read_gray(src, w, h, fps=FPS_IN)
    invert = frames.mean() < 0.35          # very dark footage: flip once so it stays a light screen
    if invert:
        frames = 1 - frames
    screen, enc, thr = Screen(W, H, cell), writer(out, W, H, audio_from=src), None
    for g in frames:
        t = otsu(g)
        thr = t if thr is None else thr * 0.8 + t * 0.2
        enc.stdin.write(screen.frame(binarise(g, thr, dither)).tobytes())
    enc.stdin.close()
    enc.wait()


def rect(a, x0, y0, x1, y1, v=True):
    a[max(int(y0), 0):max(int(y1), 0), max(int(x0), 0):max(int(x1), 0)] = v


def box(a, x0, y0, x1, y1, t=2):
    rect(a, x0, y0, x1, y1)
    rect(a, x0 + t, y0 + t, x1 - t, y1 - t, False)


def line(a, x0, y0, x1, y1, t=1):
    n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
    for i in range(n + 1):
        x, y = round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)
        rect(a, x, y, x + t, y + t)


def disc(a, cx, cy, r, v=True):
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    a[(xx - cx) ** 2 + (yy - cy) ** 2 <= r * r] = v


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Run a video through the old-phone LCD look (keeps its audio).")
    ap.add_argument("source")
    ap.add_argument("out")
    ap.add_argument("--cell", type=int, default=6, help="size of one screen pixel, in output pixels")
    ap.add_argument("--dither", type=float, default=0.0, help="0 to 0.3: ordered dither for soft gradients")
    a = ap.parse_args()
    run_filter(a.source, a.out, a.cell, a.dither)
