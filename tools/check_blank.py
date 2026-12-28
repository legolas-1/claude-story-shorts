"""BLANK (2026-12-19, video 22 v7): fail a frame with almost no detail, like the grey-blue frames of video 22's old Apple
shot (a camera inside an empty wall, only the caption on a flat colour).

    .venv/bin/python tools/check_blank.py <a.jpg|png ...> | <video.mp4> [--every 0.5] [--min 0.45]

Each frame is cut small and grey (180 x 320) into a 6 x 12 grid of tiles; a tile has detail when its own light varies
(std > TILE_STD) or it holds edges (mean gradient > TILE_EDGE). The share of tiles with detail is the frame's score; a
caption alone lights at most two rows (17 %), so a frame under --min (default 0.45) fails. Prints one line a frame and
`BLANK: PASS` or `BLANK: FAIL` (exit 1). Calibrated on video 22's finished v6 render (2026-12-19): the old Apple
frames 1420 and 1435 score 0.24 and 0.26, every story frame 0.90-0.97; the limit sits between with room on both sides.
Also `./ricks blank <video> [label]` (the stills, or out/<video>_<label>.mp4 every 0.5 s).
"""
from __future__ import annotations

import argparse
import subprocess
import sys

import numpy as np

W, H, COLS, ROWS = 180, 320, 6, 12
TILE_STD, TILE_EDGE = 5.0, 3.0
MIN_SHARE = 0.45


def score(grey: np.ndarray) -> float:
    """share of tiles with detail in a H x W grey picture (0..255)"""
    gx, gy = np.abs(np.diff(grey, axis=1))[:-1, :], np.abs(np.diff(grey, axis=0))[:, :-1]
    grad = np.pad(gx + gy, ((0, 1), (0, 1)))
    th, tw = H // ROWS, W // COLS
    lit = 0
    for r in range(ROWS):
        for c in range(COLS):
            t = grey[r * th:(r + 1) * th, c * tw:(c + 1) * tw]
            g = grad[r * th:(r + 1) * th, c * tw:(c + 1) * tw]
            lit += t.std() > TILE_STD or g.mean() > TILE_EDGE
    return lit / (ROWS * COLS)


def frames_of_video(path: str, every: float) -> list[tuple[str, np.ndarray]]:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"fps=1/{every},scale={W}:{H},format=gray", "-f", "rawvideo", "-"],
                         capture_output=True, check=True).stdout
    n = len(raw) // (W * H)
    a = np.frombuffer(raw[: n * W * H], np.uint8).reshape(n, H, W).astype(float)
    return [(f"{i * every:.1f}s", a[i]) for i in range(n)]


def frame_of_image(path: str) -> np.ndarray:
    from PIL import Image
    return np.asarray(Image.open(path).convert("L").resize((W, H), Image.BILINEAR)).astype(float)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("inputs", nargs="+")
    ap.add_argument("--every", type=float, default=0.5, help="seconds between frames of a video")
    ap.add_argument("--min", type=float, default=MIN_SHARE, help="the least share of tiles with detail")
    a = ap.parse_args()
    items: list[tuple[str, np.ndarray]] = []
    for p in a.inputs:
        if p.lower().endswith((".mp4", ".mov", ".mkv")):
            items += [(f"{p}@{k}", g) for k, g in frames_of_video(p, a.every)]
        else:
            items.append((p, frame_of_image(p)))
    bad = []
    for name, g in items:
        s = score(g)
        flag = "FAIL" if s < a.min else "ok"
        print(f"{s:.2f}  {flag:4s}  {name}")
        if s < a.min:
            bad.append(name)
    print(f"BLANK: {'FAIL' if bad else 'PASS'} ({len(bad)} of {len(items)} frames under {a.min:.2f})")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
