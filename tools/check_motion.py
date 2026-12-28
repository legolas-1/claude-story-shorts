"""How much the picture changes from frame to frame (kit-docs 23: contact effects and a riding camera).

    .venv/bin/python tools/check_motion.py <video.mp4> [more.mp4 ...]

Reads every frame at 30 a second, small and grey, with the caption band left out, and prints the change between
neighbouring frames. Targets for a render: median change at least 8 grey levels, calm frames (under 2.5) at most 12 %.
The reference Short measures 15.5 and 6 %; our 19 v1 measured 4.9 and 27 %. A measure, not a gate: a slow sad beat
may be calm on purpose.
"""
from __future__ import annotations

import subprocess
import sys

import numpy as np

W, H = 90, 160
CAPTION = (0.58, 0.76)          # the caption band, as a share of the height
CALM, FAST, JUMP, PIXEL = 2.5, 10.0, 28.0, 12   # grey levels
TARGET = {"median": 8.0, "calm": 12.0}


def measure(video: str) -> dict:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf", f"fps=30,scale={W}:{H}", "-pix_fmt", "gray",
                          "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    frames = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
    if len(frames) < 2:
        raise ValueError(f"{video}: fewer than two frames")
    rows = np.ones(H, bool)
    rows[int(H * CAPTION[0]):int(H * CAPTION[1])] = False
    diff = np.abs(frames[1:] - frames[:-1])[:, rows, :]
    change = diff.mean(axis=(1, 2))
    return {"frames": len(frames), "median": float(np.median(change)), "calm": float(100 * (change < CALM).mean()),
            "fast": float(100 * (change > FAST).mean()), "jumps": int((change > JUMP).sum()),
            "pixels": float(100 * np.median((diff > PIXEL).mean(axis=(1, 2))))}


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    for video in sys.argv[1:]:
        try:
            m = measure(video)
        except (subprocess.CalledProcessError, ValueError) as err:
            sys.exit(f"check_motion: could not read {video}: {err}")
        ok = m["median"] >= TARGET["median"] and m["calm"] <= TARGET["calm"]
        print(f"MOTION {video.split('/')[-1]}: change per frame median {m['median']:.1f} (>= {TARGET['median']:.0f}), "
              f"calm frames {m['calm']:.0f} % (<= {TARGET['calm']:.0f}), fast {m['fast']:.0f} %, changed pixels "
              f"{m['pixels']:.0f} %, hard jumps {m['jumps']}  {'ok' if ok else 'low (a measure, not a gate)'}")


if __name__ == "__main__":
    main()
