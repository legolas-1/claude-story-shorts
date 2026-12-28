"""Bare-wall check (2026-12-11, 18_chandigarh v2 review: "again the walls are empty, designs are not there, add designs
and more things to make it look realistic").

A wall with things on it (frames, posters, shelves, signs, clocks, pipes, plants) is full of ink lines; a bare wall -
plain paint, mottled plaster or wallpaper stripes with nothing hung on them - has almost none. The check cuts each
picture into cells, marks a cell bare when it has hardly any ink edges, and fails a picture whose largest rectangle of
bare cells covers more than BARE_MAX of the frame. Left out: the sky (light blue), faces and clouds (near white), and
the bottom of the frame (floor, captions). A dark or saturated blue (a ship's hull, glass) counts like any wall.

    check_walls.py <picture> ...                    stills (ricks stills runs it on its stills)
    check_walls.py --video <mp4> [--every 0.5]      frames of a render, one every 0.5 s

Prints one line per failing picture (BAREWALL) and a summary line; exits 1 when any picture fails.
"""
from __future__ import annotations

import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

SCALE_W, SCALE_H = 216, 384      # pictures are 1080x1920 (9:16); work at 1/5
CELL = 12                        # cell side at 1/5 scale (60 px in the picture)
EDGE = 28                        # (before LIGHT v10) luminance step (0-255) between neighbours that counted as an ink edge
# LIGHT v10 (2026-12-11): an ink edge is a step of at least EDGE_REL of the brighter neighbour (and at least EDGE_FLOOR).
# The fixed 28 step read the darker v10 rooms as bare (dark red damask, a lamp-lit wood wall: 18 v5light 8 of 51 frames
# failed against 0 for v3 with the same dressing). Relative steps keep the same verdict across light levels: 17's two
# bare stills still fail, 18 v3 passes 50 of 51, 18 v5light fails 3 of 51.
EDGE_REL = 0.18
EDGE_FLOOR = 10
EDGE_MIN = 0.03                  # a cell with fewer edge pixels than this share is bare
TOP_ROWS = 0.62                  # only cells above this share of the height (the floor and captions are below)
# BIG FIELDS (2026-12-11, the reference Shorts study proposal 5): walls are dressed with light, material and one or two big pieces,
# not many small ones, so the open wall between pieces may be larger; an empty wall behind a medium shot still covers
# 18-40 % of the frame. Was 0.10. Measured light spread across the bare area did not tell Ricks' walls from ours.
BARE_MAX = 0.15                  # fail when the largest bare rectangle covers more than this share of the frame
SKY_LUM = 120                    # a blue cell is sky only when this light (the sky ~140-200, the dock's hull ~80)


def _cells(img: Image.Image) -> np.ndarray:
    """bool grid [rows, cols]: True = a bare wall cell"""
    a = np.asarray(img.convert("RGB").resize((SCALE_W, SCALE_H), Image.BOX), dtype=np.float32)
    lum = a @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    edge = np.zeros_like(lum, dtype=bool)
    edge[:, 1:] |= np.abs(np.diff(lum, axis=1)) > np.maximum(EDGE_FLOOR, EDGE_REL * np.maximum(lum[:, 1:], lum[:, :-1]))
    edge[1:, :] |= np.abs(np.diff(lum, axis=0)) > np.maximum(EDGE_FLOOR, EDGE_REL * np.maximum(lum[1:, :], lum[:-1, :]))
    rows, cols = SCALE_H // CELL, SCALE_W // CELL
    bare = np.zeros((rows, cols), dtype=bool)
    for r in range(int(rows * TOP_ROWS)):
        for c in range(cols):
            ys, xs = slice(r * CELL, (r + 1) * CELL), slice(c * CELL, (c + 1) * CELL)
            red, green, blue = (float(v) for v in a[ys, xs].reshape(-1, 3).mean(axis=0))
            # sky is LIGHT blue; a flat saturated blue (a ship's hull, a painted wall) is a bare wall (2026-12-11: the
            # dock still was half flat blue hull and passed, as every blue cell counted as sky)
            sky = blue > red + 20 and blue > green + 5 and 0.299 * red + 0.587 * green + 0.114 * blue > SKY_LUM
            white = min(red, green, blue) > 228
            bare[r, c] = not sky and not white and edge[ys, xs].mean() < EDGE_MIN
    return bare


def _largest_rect(grid: np.ndarray) -> tuple[int, tuple[int, int, int, int]]:
    """area in cells and (row, col, rows, cols) of the largest all-True rectangle (histogram method)"""
    best, box = 0, (0, 0, 0, 0)
    heights = np.zeros(grid.shape[1], dtype=int)
    for r in range(grid.shape[0]):
        heights = np.where(grid[r], heights + 1, 0)
        stack: list[int] = []
        for c in range(len(heights) + 1):
            h = heights[c] if c < len(heights) else 0
            while stack and heights[stack[-1]] >= h:
                top = stack.pop()
                left = stack[-1] + 1 if stack else 0
                area = int(heights[top]) * (c - left)
                if area > best:
                    best, box = area, (r - int(heights[top]) + 1, left, int(heights[top]), c - left)
            stack.append(c)
    return best, box


def check(path: Path) -> tuple[float, tuple[int, int, int, int]]:
    """share of the frame covered by the largest bare rectangle, and that rectangle in picture pixels (x, y, w, h)"""
    with Image.open(path) as img:
        w, h = img.size
        grid = _cells(img)
    area, (r, c, nr, nc) = _largest_rect(grid)
    total = (SCALE_H // CELL) * (SCALE_W // CELL)
    k = w / SCALE_W
    return area / total, (round(c * CELL * k), round(r * CELL * k), round(nc * CELL * k), round(nr * CELL * k))


def _video_frames(video: Path, every: float, out: Path) -> list[Path]:
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-vf", f"fps=1/{every}", str(out / "t%05d.jpg")], check=True)
    return sorted(out.glob("t*.jpg"))


def main(argv: list[str]) -> int:
    if not argv:
        print(__doc__)
        return 2
    every, video, pics = 0.5, None, []
    i = 0
    while i < len(argv):
        if argv[i] == "--video":
            video = Path(argv[i + 1]); i += 2
        elif argv[i] == "--every":
            every = float(argv[i + 1]); i += 2
        else:
            pics.append(Path(argv[i])); i += 1
    with tempfile.TemporaryDirectory() as tmp:
        names: dict[Path, str] = {p: p.name for p in pics}
        if video is not None:
            if not video.exists():
                print(f"check_walls: no such video {video}", file=sys.stderr)
                return 2
            for n, p in enumerate(_video_frames(video, every, Path(tmp))):
                names[p] = f"{(n + 0.5) * every:.1f}s"
                pics.append(p)
        bad = 0
        for p in pics:
            share, (x, y, w, h) = check(p)
            if share > BARE_MAX:
                bad += 1
                print(f"FAIL   BAREWALL {names[p]:>14}  {share * 100:4.1f} % of the frame is bare wall (x {x} y {y}, {w}x{h} px): hang frames, posters, shelves, signs there")
        print(f"WALLS: {'FAIL' if bad else 'PASS'}  {bad} of {len(pics)} pictures with a bare wall over {BARE_MAX * 100:.0f} % of the frame")
        return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
