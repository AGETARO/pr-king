#!/usr/bin/env python3
"""Turn the navigator photo into manga / anime-style images (same pose, so mouth & gesture maps still fit).

Usage: python3 manga.py 犬.jpg <out_dir>
Writes: manga_anime.png (cel-shaded colour), manga_pop.png (bold outline, flat pop colour),
        manga_mono.png (black-and-white manga with screentone), all at the photo's original size.
"""
import os
import sys

import cv2
import numpy as np


def xdog(gray, sigma=0.9, k=1.6, p=19.0, eps=0.012, phi=25.0):
    """Extended difference-of-Gaussians: clean, ink-like lines."""
    g = gray.astype(np.float32) / 255.0
    g1 = cv2.GaussianBlur(g, (0, 0), sigma)
    g2 = cv2.GaussianBlur(g, (0, 0), sigma * k)
    d = (1 + p) * g1 - p * g2
    out = np.where(d >= eps, 1.0, 1.0 + np.tanh(phi * (d - eps)))
    return np.clip(out, 0, 1)


def quantize(img, k):
    z = img.reshape(-1, 3).astype(np.float32)
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 0.5)
    _, lab, cen = cv2.kmeans(z, k, None, crit, 3, cv2.KMEANS_PP_CENTERS)
    return cen[lab.flatten()].reshape(img.shape).astype(np.uint8)


def smooth_colour(img, passes=6):
    out = img
    for _ in range(passes):
        out = cv2.bilateralFilter(out, 9, 40, 9)
    return out


def boost(img, sat=1.25, val=1.05):
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[..., 1] = np.clip(hsv[..., 1] * sat, 0, 255)
    hsv[..., 2] = np.clip(hsv[..., 2] * val, 0, 255)
    return cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)


def lines(img, thick=1, **kw):
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    gray = cv2.bilateralFilter(gray, 7, 30, 7)
    ln = xdog(gray, **kw)
    if thick > 1:
        ln = cv2.erode(ln, np.ones((thick, thick), np.uint8))
    return ln


def anime(img):
    """Soft cel shading + thin ink lines."""
    big = cv2.resize(img, None, fx=2, fy=2, interpolation=cv2.INTER_LANCZOS4)
    col = quantize(smooth_colour(big, 6), 12)
    col = cv2.medianBlur(col, 5)
    col = boost(col, 1.3, 1.06)
    ln = lines(big, 1, sigma=1.1, p=18, eps=0.015, phi=20)
    out = (col.astype(np.float32) * ln[..., None]).astype(np.uint8)
    return cv2.resize(out, (img.shape[1], img.shape[0]), interpolation=cv2.INTER_AREA)


def pop(img):
    """Bold outlines and flat, bright colours (comic / sticker look)."""
    big = cv2.resize(img, None, fx=2, fy=2, interpolation=cv2.INTER_LANCZOS4)
    col = quantize(smooth_colour(big, 8), 7)
    col = cv2.medianBlur(col, 7)
    col = boost(col, 1.6, 1.12)
    ln = lines(big, 3, sigma=1.4, p=22, eps=0.02, phi=30)
    out = (col.astype(np.float32) * ln[..., None]).astype(np.uint8)
    return cv2.resize(out, (img.shape[1], img.shape[0]), interpolation=cv2.INTER_AREA)


def mono(img):
    """Black-and-white manga: ink lines, 3 tones, dot screentone for the mid tone."""
    big = cv2.resize(img, None, fx=2, fy=2, interpolation=cv2.INTER_LANCZOS4)
    gray = cv2.cvtColor(smooth_colour(big, 6), cv2.COLOR_BGR2GRAY).astype(np.float32)
    h, w = gray.shape
    yy, xx = np.mgrid[0:h, 0:w]
    period = 7
    # 45-degree dot screen
    u = ((xx + yy) % period) - period / 2
    v = ((xx - yy) % period) - period / 2
    dot = (u * u + v * v) < (period * 0.32) ** 2
    tone = np.full_like(gray, 255.0)
    tone[gray < 150] = np.where(dot[gray < 150], 40, 255)
    tone[gray < 70] = 25
    ln = lines(big, 1, sigma=1.0, p=20, eps=0.015, phi=24)
    out = np.clip(tone * ln, 0, 255).astype(np.uint8)
    out = cv2.cvtColor(out, cv2.COLOR_GRAY2BGR)
    return cv2.resize(out, (img.shape[1], img.shape[0]), interpolation=cv2.INTER_AREA)


if __name__ == "__main__":
    src = cv2.imread(sys.argv[1])
    out_dir = sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    for name, fn in (("anime", anime), ("pop", pop), ("mono", mono)):
        cv2.imwrite(os.path.join(out_dir, f"manga_{name}.png"), fn(src))
    print("ok")
