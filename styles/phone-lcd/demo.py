"""Demo for the phone LCD style: "Your plant texted you". Everything on screen is drawn here.

  python demo.py                  -> renders/picture.mp4 and audio/cues.txt
  then, from this folder:
  python ../../tools/mix.py --bed <your bed.wav> --cues audio/cues.txt --seconds 13 --out audio/mix.wav
"""
import math, os
import numpy as np

import lcd

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, CELL = 1080, 1920, 6
w, h = W // CELL, H // CELL
FPS = lcd.FPS_IN
SECONDS = 13.0
CUES = {}                                   # time -> (file in your sound packs, gain dB)


def cue(t, name, gain=-10):
    CUES.setdefault(round(t, 2), (name, gain))


def message(a, lines, t, t0, rate=26.0):
    """A bubble that types itself, with a key click every third letter."""
    if t < t0:
        return
    lcd.box(a, 12, 70, 168, 70 + len(lines) * 19 + 11)
    for i in range(8):
        lcd.rect(a, 50 + i, 70 + len(lines) * 19 + 10 + i, 66 - i, 71 + len(lines) * 19 + 10 + i)
    shown = int((t - t0) * rate)
    for k in range(1, sum(map(len, lines)), 3):
        cue(t0 + k / rate, "click_00%d.ogg" % (k % 5 + 1), -14)
    for i, s in enumerate(lines):
        part = s[:max(shown, 0)]
        shown -= len(s)
        if part:
            x = w // 2 - (len(s) * 12 - 2) // 2
            lcd.text(a, part, x + (len(part) * 12 - 2) / 2, 78 + i * 19, scale=2)


def plant(a, t, mood):
    cx, g = 90, 262
    droop = {"ok": 0, "dry": 18, "happy": -6}[mood]
    for side in (-1, 1):
        for k, (y, reach) in enumerate(((g - 62, 30), (g - 82, 22))):
            tip = (cx + side * reach, y + droop * (1 + k * 0.4))
            lcd.line(a, cx, g - 46 - k * 16, *tip, t=3)
            lcd.disc(a, tip[0], tip[1], 7)
    lcd.line(a, cx, g - 90 + droop // 2, cx, g - 40, t=3)
    for i in range(40):                                        # the pot
        half = 30 - i // 5
        lcd.rect(a, cx - half, g - 40 + i, cx + half, g - 39 + i)
    blink = (t % 2.7) > 2.55
    for ex in (cx - 11, cx + 11):                              # the face, knocked out of the pot
        if blink:
            lcd.rect(a, ex - 4, g - 26, ex + 4, g - 24, False)
        else:
            lcd.disc(a, ex, g - 25, 4, False)
    for dx in range(-8, 9):
        bend = (dx * dx) // 14
        y = g - 10 - bend if mood == "happy" else (g - 14 + bend if mood == "dry" else g - 12)
        lcd.rect(a, cx + dx, y, cx + dx + 1, y + 2, False)
    lcd.rect(a, 0, g, w, g + 2)


def picture(t):
    a = np.zeros((h, w), bool)
    lcd.status_bar(a, battery=1 if 6.0 <= t < 9.0 else 4, signal=4)
    if t < 2.2:
        cue(0.05, "confirmation_001.ogg", -8)
        shake = 3 if int(t * 12) % 2 and t < 0.8 else 0
        lcd.text(a, "YOUR PLANT", w / 2 + shake, 70, scale=2)
        lcd.text(a, "TEXTED", w / 2, 96, scale=4, box=True)
        lcd.text(a, "YOU", w / 2, 140, scale=4)
        plant(a, t, "ok")
        lcd.softkey(a, "READ")
    elif t < 5.6:
        message(a, ["HI! IT'S", "BEEN NINE", "DAYS."], t, 2.3)
        plant(a, t, "ok")
        lcd.softkey(a, "REPLY")
    elif t < 9.0:
        message(a, ["THE CACTUS", "SAYS THIS", "IS NORMAL."], t, 5.7)
        plant(a, t, "dry")
        lcd.softkey(a, "REPLY")
        cue(5.62, "drop_001.ogg", -8)
    else:
        message(a, ["OH. WATER.", "THANK YOU."], t, 9.1)
        plant(a, t, "happy")
        for i in range(16):
            y = 150 + ((t - 9) * 90 + i * 23) % 100
            x = 20 + (i * 47) % 140
            lcd.disc(a, x + 2 * math.sin(t * 3 + i), y, 2)
        cue(9.02, "confirmation_002.ogg", -8)
        lcd.softkey(a, "OK")
    return a


def main():
    os.makedirs(os.path.join(HERE, "renders"), exist_ok=True)
    os.makedirs(os.path.join(HERE, "audio"), exist_ok=True)
    screen = lcd.Screen(W, H, CELL)
    enc = lcd.writer(os.path.join(HERE, "renders", "picture.mp4"), W, H)
    for f in range(int(SECONDS * FPS)):
        enc.stdin.write(screen.frame(picture(f / FPS)).tobytes())
    enc.stdin.close()
    enc.wait()
    with open(os.path.join(HERE, "audio", "cues.txt"), "w", encoding="utf-8") as out:
        out.write("".join(f"{t:.2f}  {name}  {gain}\n" for t, (name, gain) in sorted(CUES.items())))


if __name__ == "__main__":
    main()
