"""Duplicated and skipped frames in a rendered clip (video 22 phase 6, the user: "the motion is jerky").

    .venv/bin/python -I tools/check_cadence.py <video.mp4> [more.mp4 ...] [--crop-left 0.5]

Reads every frame (small, grey, the caption band left out) and the change d(i) between frame i-1 and i:
  - duplicated: d(i) is almost nothing (under DUP) while the frames around it move (both neighbours over MOVING): the
    same picture twice in a moving stretch, a stutter
  - skipped: d(i) is over SKIP_K x the median of the four changes around it and over SKIP_MIN: a frame missing from
    an even move (a jump). A hard cut is also a jump: it is listed with `cut?` when the next changes are calm again.
--crop-left/--crop-right reads only one half of a side-by-side clip (OLD | NEW samples).
Exit 1 when a duplicated or skipped frame is found (cuts are not counted).
"""
from __future__ import annotations

import subprocess
import sys

import numpy as np

W, H = 90, 160
CAPTION = (0.58, 0.76)
DUP, MOVING, SKIP_K, SKIP_MIN = 0.05, 1.0, 2.2, 6.0


def frames(video: str, half: str | None) -> np.ndarray:
    crop = {"left": "crop=iw/2:ih:0:0,", "right": "crop=iw/2:ih:iw/2:0,"}.get(half or "", "")
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf", f"{crop}scale={W}:{H}", "-fps_mode", "passthrough",
                          "-pix_fmt", "gray", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)


def cadence(fr: np.ndarray) -> dict:
    rows = np.ones(H, bool)
    rows[int(H * CAPTION[0]):int(H * CAPTION[1])] = False
    d = np.array([0.0] + [float(np.abs(fr[i][rows] - fr[i - 1][rows]).mean()) for i in range(1, len(fr))])
    dup, skip, cut = [], [], []
    for i in range(2, len(d) - 2):
        if d[i] < DUP and d[i - 1] > MOVING and d[i + 1] > MOVING:
            dup.append(i)
        nb = np.median([d[i - 2], d[i - 1], d[i + 1], d[i + 2]])
        if d[i] > SKIP_MIN and d[i] > SKIP_K * max(nb, 0.5):
            (cut if d[i] > 25 or (d[i + 1] < MOVING and d[i - 1] < MOVING) else skip).append(i)
    return {"frames": len(fr), "median": round(float(np.median(d[1:])), 2), "duplicated": dup, "skipped": skip, "cuts": cut}


def main(argv: list[str]) -> int:
    half = None
    for flag in ("--crop-left", "--crop-right"):
        if flag in argv:
            half = flag.split("-")[-1]
            argv = [a for a in argv if a != flag]
    bad = 0
    for v in argv:
        r = cadence(frames(v, half))
        bad += len(r["duplicated"]) + len(r["skipped"])
        print(f"{v}: {r['frames']} frames, median change {r['median']}, duplicated {len(r['duplicated'])} {r['duplicated'][:12]}, "
              f"skipped {len(r['skipped'])} {r['skipped'][:12]}, cuts {len(r['cuts'])}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
