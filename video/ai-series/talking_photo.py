"""Make a still photo of a dog 'talk': lower the jaw below the mouth line and paint the mouth interior.

make_frames(photo, mouth, levels) -> list of RGB PIL images, index 0 = closed, last = widest open.
mouth = dict(cx, y, half, open_px, curve) in the photo's own pixel coordinates.
"""
import cv2
import numpy as np
from PIL import Image


def _smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def make_frames(path, mouth, levels=8):
    src = np.asarray(Image.open(path).convert("RGB")).astype(np.float32)
    h, w = src.shape[:2]
    cx, my, half = mouth["cx"], mouth["y"], mouth["half"]
    curve = mouth.get("curve", 0.004)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    line = my + curve * (xx - cx) ** 2                      # mouth line (corners slightly lower)
    q = (1 - _smooth(np.abs(xx - cx) / half)) ** 1.1       # how much each column opens
    jaw = 1 - _smooth((yy - line - 18) / 60)                # jaw moves fully near the lip, fades toward the chest
    below = (yy >= line).astype(np.float32)

    # mouth interior colour: dark throat at the top, pink tongue toward the bottom
    frames = []
    for k in range(levels):
        d = mouth["open_px"] * k / (levels - 1)
        if d == 0:
            frames.append(Image.fromarray(src.astype(np.uint8)))
            continue
        dy = d * q * jaw * below
        # the upper lip lifts a little too (fades out toward the nose)
        lift = mouth.get("lift", 0.18) * d * q * (1 - _smooth((line - yy) / 14)) * (1 - below)
        map_x = xx
        map_y = yy - dy + lift
        warped = cv2.remap(src, map_x, map_y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        top = line - mouth.get("lift", 0.18) * d * q
        gap = d * q * (1 + mouth.get("lift", 0.18))                                  # gap height per column
        inside = (yy >= top) & (yy < top + gap)
        rel = np.where(gap > 0, (yy - top) / np.maximum(gap, 1e-3), 0)  # 0 at upper lip, 1 at lower lip
        throat = np.array([24, 12, 14], np.float32)
        tongue = np.array([150, 66, 74], np.float32)
        tmix = 0.85 * _smooth((rel - 0.55) / 0.4)[..., None] * _smooth((gap - 4) / 6)[..., None] * \
            (1 - _smooth(np.abs(xx - cx) / (half * 0.75)))[..., None]
        interior = throat * (1 - tmix) + tongue * tmix
        # soft shading near the lips
        shade = 0.7 + 0.3 * np.sin(np.clip(rel, 0, 1) * np.pi)[..., None]
        interior = interior * shade
        mask = cv2.GaussianBlur(inside.astype(np.float32), (0, 0), 1.1)[..., None]
        out = warped * (1 - mask) + interior * mask
        frames.append(Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)))
    return frames


if __name__ == "__main__":
    import sys
    from series import MOUTH
    fr = make_frames(sys.argv[1], MOUTH, 8)
    cx, my = MOUTH["cx"], MOUTH["y"]
    tiles = [f.crop((cx - 90, my - 80, cx + 90, my + 70)).resize((360, 300), Image.LANCZOS) for f in fr]
    sheet = Image.new("RGB", (360 * 4, 300 * 2))
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % 4) * 360, (i // 4) * 300))
    sheet.save(sys.argv[2])


# ---------------------------------------------------------------- nods, head tilts and paw gestures
import math
import random


def _head_paw_maps(h, w, g):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    head = 1 - _smooth((yy - g["head_full"]) / (g["head_none"] - g["head_full"]))
    p = g["paw"]
    r = np.sqrt(((xx - p["cx"]) / p["rx"]) ** 2 + ((yy - p["cy"]) / p["ry"]) ** 2)
    paw = 1 - _smooth((r - 0.85) / 0.7)
    return xx, yy, head.astype(np.float32), paw.astype(np.float32)


class Avatar:
    """Talking photo with mouth (0..levels-1), nod (0..1), tilt (-1..1) and paw (lift 0..1, sway -1..1)."""

    def __init__(self, path, mouth, gesture, card_fn, levels=8):
        self.mouths = [np.asarray(f).astype(np.float32) for f in make_frames(path, mouth, levels)]
        self.g = gesture
        h, w = self.mouths[0].shape[:2]
        self.xx, self.yy, self.head, self.paw = _head_paw_maps(h, w, gesture)
        self.card_fn = card_fn
        self.cache = {}

    def frame(self, m, nod=0.0, tilt=0.0, lift=0.0, sway=0.0):
        key = (int(m), round(nod, 1), round(tilt, 1), round(lift, 1), round(sway, 1))
        if key in self.cache:
            return self.cache[key]
        img = self.mouths[key[0]]
        nod, tilt, lift, sway = key[1:]
        if nod or tilt or lift or sway:
            g, p = self.g, self.g["paw"]
            px, py = g["pivot"]
            th = math.radians(g["tilt_deg"] * tilt) * self.head
            c, s = np.cos(th), np.sin(th)
            dx, dy = self.xx - px, self.yy - py
            sx = px + c * dx + s * dy
            sy = py - s * dx + c * dy
            sy = sy - g["nod_px"] * nod * self.head
            sy = sy + p["lift_px"] * lift * self.paw
            sx = sx - p["sway_px"] * sway * self.paw
            img = cv2.remap(img, sx.astype(np.float32), sy.astype(np.float32), cv2.INTER_LINEAR,
                            borderMode=cv2.BORDER_REFLECT)
        card = self.card_fn(Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)))
        if len(self.cache) > 400:
            self.cache.clear()
        self.cache[key] = card
        return card


WAVE_WORDS = ("こんにちは", "またね", "ありがとう", "お会いしましょう", "またどこかで")
POINT_WORDS = ("一つ目", "二つ目", "三つ目", "四つ目", "五つ目", "まず", "次に", "最後に", "ポイント", "コツ")
QUESTION_MARKS = ("？", "でしょうか", "ませんか", "ますか")
NOD_ENDINGS = ("ね。", "よ。", "です。", "ます。", "ましょう。", "大丈夫")


def plan_gestures(lines, total, fps, seed=1):
    """lines: [(start, end, text)] → per-frame arrays nod, tilt, lift, sway."""
    n = int(math.ceil(total * fps))
    t = np.arange(n) / fps
    nod, tilt, lift, sway = (np.zeros(n) for _ in range(4))
    rnd = random.Random(seed)
    side = 1

    def window(a, b, ease=0.35):
        return np.clip(np.minimum((t - a) / ease, (b - t) / ease), 0, 1) ** 1.0

    last_nod = -10
    for k, (a, b, text) in enumerate(lines):
        if any(w in text for w in WAVE_WORDS):
            env = window(a + 0.1, min(b, a + 2.2), 0.3)
            lift = np.maximum(lift, 0.9 * env)
            sway = sway + env * np.sin(2 * np.pi * 2.2 * (t - a))
        elif any(text.lstrip("「").startswith(w) or w in text[:8] for w in POINT_WORDS):
            env = window(a + 0.05, min(b, a + 1.5), 0.3)
            lift = np.maximum(lift, 0.75 * env)
        if any(q in text for q in QUESTION_MARKS):
            tilt = tilt + side * window(a + 0.2, b + 0.2, 0.4)
            side = -side
        # nods: on agreeing / explaining endings, not too often
        if text.endswith(NOD_ENDINGS) and (b - last_nod) > 4 and rnd.random() < 0.55:
            u = (t - (b - 0.35)) / 0.8
            m = (u >= 0) & (u <= 1)
            nod[m] = np.maximum(nod[m], 0.5 * (1 - np.cos(2 * np.pi * 2 * u[m])) * (1 - u[m] * 0.4))
            last_nod = b
        elif ("大切" in text or "おすすめ" in text) and (a - last_nod) > 3:
            mid = (a + b) / 2
            u = (t - mid) / 0.6
            m = (u >= 0) & (u <= 1)
            nod[m] = np.maximum(nod[m], 0.5 * (1 - np.cos(2 * np.pi * u[m])))
            last_nod = mid
    return nod, np.clip(tilt, -1, 1), np.clip(lift, 0, 1), np.clip(sway, -1, 1)
