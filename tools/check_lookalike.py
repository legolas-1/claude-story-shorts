"""LOOKALIKE (kit-docs 32, rule 14): one frame a second, side by side; two in a row that look alike fail,
and that stretch gets rebuilt.

    .venv/bin/python tools/check_lookalike.py <video.mp4> [--max 0.70] [--run 2]

Takes one frame a second (small and grey, the caption band left out), compares every second with the next by SSIM
(structure, 1 = the same picture) and fails when SSIM is above the limit for `run` pairs in a row (default 1: any
pair). Prints every pair's SSIM, the look-alike stretches with their seconds, and `LOOKALIKE: PASS` or `FAIL`.
Thresholds were calibrated on our renders and the reference Shorts (kit-docs 32, "Calibration").
"""
from __future__ import annotations

import argparse
import subprocess
import sys

import numpy as np

W, H = 72, 128
CAPTION = (0.58, 0.76)          # the caption band (as check_motion.py): words change while the picture does not
MAX_SSIM = 0.70                 # calibrated 2026-12-14 (kit-docs 32): ours 0.51-0.72, best refs <= 0.57
WIN = 7                         # SSIM window, pixels at 72 x 128
C1, C2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2


def frames(video: str) -> np.ndarray:
    """One grey frame a second (the frame at 0.5 s, 1.5 s ...), shape (n, H, W)."""
    pick = r"select='gte(t\,0.5)*(isnan(prev_selected_t)+gte(t-prev_selected_t\,0.999))'"
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf", f"{pick},scale={W}:{H}:flags=area",
                          "-fps_mode", "vfr", "-pix_fmt", "gray", "-f", "rawvideo", "-"],
                         capture_output=True, check=True).stdout
    data = np.frombuffer(raw, dtype=np.uint8).astype(np.float64)
    n = data.size // (W * H)
    return data[: n * W * H].reshape(n, H, W)


def _box(a: np.ndarray, k: int = WIN) -> np.ndarray:
    """Mean over k x k windows (valid part only), by summed-area table."""
    s = np.pad(a.cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    return (s[k:, k:] - s[:-k, k:] - s[k:, :-k] + s[:-k, :-k]) / (k * k)


def keep_rows(h: int = H) -> np.ndarray:
    rows = np.ones(h, dtype=bool)
    rows[int(CAPTION[0] * h): int(CAPTION[1] * h)] = False
    return rows


def ssim(a: np.ndarray, b: np.ndarray) -> float:
    """Mean SSIM of two grey pictures (0-255), the caption band left out."""
    rows = keep_rows(a.shape[0])
    top, bottom = a[rows[: a.shape[0]]], b[rows[: b.shape[0]]]
    ma, mb = _box(top), _box(bottom)
    va, vb = _box(top * top) - ma * ma, _box(bottom * bottom) - mb * mb
    cov = _box(top * bottom) - ma * mb
    s = ((2 * ma * mb + C1) * (2 * cov + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2))
    return float(s.mean())


def pairs(stack: np.ndarray) -> list[float]:
    return [ssim(stack[i], stack[i + 1]) for i in range(len(stack) - 1)]


def stretches(values: list[float], limit: float, run: int = 1) -> list[tuple[int, int]]:
    """[(first second, last second)] where `run` or more pairs in a row are above the limit. Pair i compares the
    frames of seconds i and i + 1."""
    out, start = [], None
    for i, v in enumerate([*values, -1.0]):
        if v > limit and start is None:
            start = i
        elif v <= limit and start is not None:
            if i - start >= run:
                out.append((start, i))
            start = None
    return out


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video")
    ap.add_argument("--max", type=float, default=MAX_SSIM, help="SSIM above this is a look-alike pair")
    ap.add_argument("--run", type=int, default=1, help="pairs in a row that fail")
    a = ap.parse_args(argv)
    stack = frames(a.video)
    if len(stack) < 2:
        print(f"LOOKALIKE: FAIL could not read two seconds of {a.video}")
        return 1
    values = pairs(stack)
    print("SSIM   " + " ".join(f"{i}:{v:.2f}" for i, v in enumerate(values)))
    bad = stretches(values, a.max, a.run)
    for s, e in bad:
        print(f"FAIL   {s}-{e} s look alike (SSIM {max(values[s:e]):.2f} > {a.max}): rebuild that stretch "
              f"(a new shot, a new act, a move to a new thing)")
    arr = np.array(values)
    print(f"LOOKALIKE: {'PASS' if not bad else 'FAIL'}  {len(stack)} s, median SSIM {np.median(arr):.2f}, "
          f"max {arr.max():.2f}, pairs over {a.max}: {int((arr > a.max).sum())}")
    return 0 if not bad else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
