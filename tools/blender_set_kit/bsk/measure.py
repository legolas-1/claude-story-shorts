"""Picture measures for set frames (numpy + Pillow, no bpy): brightness, saturation, SSIM, and a side-by-side sheet.

  brightness  mean Rec. 709 luma, 0-1
  saturation  mean HSV saturation, 0-1 (bright colour fields score high, grey or muddy frames low)
  ssim        structural similarity of two frames (grey, 8 px windows), 1 = the same picture
LOOK limits (the user's bright-colour taste, B42-B44): a frame under BRIGHT_MIN or SAT_MIN reads grey or muddy.
"""
from __future__ import annotations

import numpy as np
from PIL import Image

BRIGHT_MIN, SAT_MIN = 0.38, 0.20


def load(path: str, size: tuple[int, int] | None = None) -> np.ndarray:
    im = Image.open(path).convert("RGB")
    if size is not None and im.size != size:
        im = im.resize(size, Image.LANCZOS)
    return np.asarray(im, np.float32) / 255.0


def brightness(a: np.ndarray) -> float:
    return float((a @ np.array([0.2126, 0.7152, 0.0722], np.float32)).mean())


def saturation(a: np.ndarray) -> float:
    mx, mn = a.max(axis=2), a.min(axis=2)
    return float(np.where(mx > 1e-4, (mx - mn) / np.maximum(mx, 1e-4), 0).mean())


def _box(x: np.ndarray, r: int) -> np.ndarray:
    """mean over (2r+1)^2 windows, valid part only (summed-area table)"""
    c = np.pad(x, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    k = 2 * r + 1
    s = c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]
    return s / (k * k)


def ssim(a: np.ndarray, b: np.ndarray, r: int = 4) -> float:
    g = np.array([0.299, 0.587, 0.114], np.float32)
    x, y = (a @ g).astype(np.float64), (b @ g).astype(np.float64)
    c1, c2 = 0.01 ** 2, 0.03 ** 2
    mx, my = _box(x, r), _box(y, r)
    vx, vy, cxy = _box(x * x, r) - mx * mx, _box(y * y, r) - my * my, _box(x * y, r) - mx * my
    m = ((2 * mx * my + c1) * (2 * cxy + c2)) / ((mx * mx + my * my + c1) * (vx + vy + c2))
    return float(m.mean())


def look_line(name: str, a: np.ndarray) -> str:
    b, s = brightness(a), saturation(a)
    ok = b >= BRIGHT_MIN and s >= SAT_MIN
    return f"LOOK {name}  brightness {b:.3f}  saturation {s:.3f}  {'ok' if ok else 'FAIL grey or dark'}"


def sheet(rows: list[list[str]], out: str, h: int = 640) -> None:
    """rows of picture paths side by side (one row per frame), each scaled to height h"""
    ims = [[Image.open(p).convert("RGB") for p in row] for row in rows]
    w = round(h * ims[0][0].size[0] / ims[0][0].size[1])
    cols = max(len(r) for r in ims)
    canvas = Image.new("RGB", (w * cols, h * len(ims)), (20, 20, 20))
    for j, row in enumerate(ims):
        for i, im in enumerate(row):
            canvas.paste(im.resize((w, h), Image.LANCZOS), (i * w, j * h))
    canvas.save(out, quality=88)
