#!/usr/bin/env python3
"""Flicker check for a rendered video (or a PNG sequence).

Flicker here means a pixel that goes back and forth (dark, light, dark) while the picture around it simply moves: a line
that steps, a stair step crawling along an edge, a line or shadow edge that switches on and off, shimmering texture.

How it works, for every frame t:
  1. the picture is cut into 40 px tiles; each tile's motion to frame t+1 is found by block matching (coarse at 1/4 size,
     then +-2 px at full size, then a parabola for the sub-pixel part);
  2. frames t-1 and t+1 are moved onto frame t with those motions;
  3. d1 = I(t) - I(t-1 moved), d2 = I(t+1 moved) - I(t). Motion the tiles did not model (parallax inside a tile,
     zoom) gives d1 and d2 the SAME sign, so it does not count. Flicker gives them OPPOSITE signs:
     osc = min(|d1|, |d2|) where d1 * d2 < 0 and both exceed the film-grain level;
  4. a tile's score is the summed osc of its pixels (grey levels x px / 1000). A tile is flagged when its score stays high
     for a sustained run (mouths and blinks reverse for a frame or two; stepping lines do it frame after frame).

Content moves too (mouths, arms, blinks), so on its own a video's list is "where to look", not a verdict. With --ref the
same frames rendered as a converged reference (ink at 2x with 16 shifted renders: exp inkss=2+inkjit=16) are scored too,
and only flicker the reference does not have is flagged: that is the aliasing the render adds.

Usage:
  check_flicker.py VIDEO.mp4 [--from S] [--to S] [--report out.json]
  check_flicker.py --seq DIR --first N --last M [--ref REFDIR]   (PNG sequences named element-N.png, as Remotion
                                                                   --sequence writes)
  tools/check_flicker.sh VIDEO [frames...]   renders 20-frame windows both ways and runs the --ref check (the gate)
Exit code 1 when a spot is flagged, 0 when clean.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from numpy.lib.stride_tricks import sliding_window_view
from PIL import Image

TILE = 40            # px
COARSE = 4           # coarse search on a 1/COARSE size picture
COARSE_R = 4         # coarse search radius (coarse px) -> +-16 full px
FINE_R = 2           # fine search radius (full px)
GRAIN = 10.0         # grey levels: reversals smaller than this are film grain / encoder noise
CUT = 28.0           # mean abs difference after motion that marks a cut or a dissolve: skip that frame
SCORE_HIGH = 3.0     # tile score (grey x px / 1000) that counts as a flickering frame for the tile
RUN = 8              # ... for at least this many frames out of a window of WINDOW frames
WINDOW = 12
FPS_DEFAULT = 30.0


def read_video(path: str, start: float | None, end: float | None):
    """Yield (frame index, grey frame) from a video through ffmpeg."""
    probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                            "stream=width,height,r_frame_rate", "-of", "json", path], capture_output=True, text=True, check=True)
    st = json.loads(probe.stdout)["streams"][0]
    w, h = int(st["width"]), int(st["height"])
    num, den = (int(v) for v in st["r_frame_rate"].split("/"))
    fps = num / den
    cmd = ["ffmpeg", "-v", "error"]
    if start is not None:
        cmd += ["-ss", str(start)]
    cmd += ["-i", path]
    if end is not None:
        cmd += ["-t", str(end - (start or 0.0))]
    cmd += ["-f", "rawvideo", "-pix_fmt", "gray", "-"]
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    first = int(round((start or 0.0) * fps))
    n = 0
    assert proc.stdout is not None
    while True:
        buf = proc.stdout.read(w * h)
        if len(buf) < w * h:
            break
        yield first + n, np.frombuffer(buf, np.uint8).reshape(h, w).astype(np.float32)
        n += 1
    proc.wait()
    read_video.fps = fps  # type: ignore[attr-defined]


def read_seq(d: str, first: int, last: int):
    # Remotion pads the frame number (element-085.png when the window ends at 104), so match on the number itself
    files = {int(p.stem.split("-")[-1]): p for p in Path(d).glob("element-*.png") if p.stem.split("-")[-1].isdigit()}
    missing = [f for f in range(first, last + 1) if f not in files]
    if missing:
        raise FileNotFoundError(f"{d}: no frame {missing[0]} (frames {first}-{last} expected)")
    for f in range(first, last + 1):
        yield f, np.asarray(Image.open(files[f]).convert("L")).astype(np.float32)


def tiles_sum(a: np.ndarray, t: int) -> np.ndarray:
    ty, tx = a.shape[0] // t, a.shape[1] // t
    return a[: ty * t, : tx * t].reshape(ty, t, tx, t).sum(axis=(1, 3))


def shift_img(a: np.ndarray, dy: int, dx: int) -> np.ndarray:
    """b[y, x] = a[y + dy, x + dx] (edges repeated)."""
    h, w = a.shape
    ys = np.clip(np.arange(h) + dy, 0, h - 1)
    xs = np.clip(np.arange(w) + dx, 0, w - 1)
    return a[ys][:, xs]


def motion(a: np.ndarray, b: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Per tile (dy, dx), float, such that b[y + dy, x + dx] ~ a[y, x]."""
    h, w = a.shape
    ty, tx = h // TILE, w // TILE
    # coarse
    ca = a[: ty * TILE, : tx * TILE].reshape(ty * TILE // COARSE, COARSE, tx * TILE // COARSE, COARSE).mean(axis=(1, 3))
    cb = b[: ty * TILE, : tx * TILE].reshape(ty * TILE // COARSE, COARSE, tx * TILE // COARSE, COARSE).mean(axis=(1, 3))
    ct = TILE // COARSE
    best = np.full((ty, tx), np.inf, np.float32)
    cdy = np.zeros((ty, tx), np.int32)
    cdx = np.zeros((ty, tx), np.int32)
    for dy in range(-COARSE_R, COARSE_R + 1):
        for dx in range(-COARSE_R, COARSE_R + 1):
            s = tiles_sum(np.abs(shift_img(cb, dy, dx) - ca), ct)
            m = s < best
            best[m], cdy[m], cdx[m] = s[m], dy, dx
    cdy *= COARSE
    cdx *= COARSE
    # fine: +-FINE_R around the coarse motion, per tile (one gather of all tiles per offset); SAD table for the parabola
    R = FINE_R
    P = COARSE * COARSE_R + R + 1
    win = sliding_window_view(np.pad(b, P, mode="edge"), (TILE, TILE))
    at = a[: ty * TILE, : tx * TILE].reshape(ty, TILE, tx, TILE).transpose(0, 2, 1, 3)
    y0 = (np.arange(ty) * TILE)[:, None] + cdy + P
    x0 = (np.arange(tx) * TILE)[None, :] + cdx + P
    sad = np.empty((2 * R + 1, 2 * R + 1, ty, tx), np.float32)
    for i, dy in enumerate(range(-R, R + 1)):
        for j, dx in enumerate(range(-R, R + 1)):
            sad[i, j] = np.abs(win[y0 + dy, x0 + dx] - at).sum(axis=(2, 3))
    flat = sad.reshape((2 * R + 1) ** 2, ty, tx)
    k = flat.argmin(axis=0)
    bi, bj = k // (2 * R + 1), k % (2 * R + 1)
    bi = np.clip(bi, 1, 2 * R - 1)
    bj = np.clip(bj, 1, 2 * R - 1)
    yy, xx = np.mgrid[0:ty, 0:tx]

    def para(m1: np.ndarray, c: np.ndarray, p1: np.ndarray) -> np.ndarray:
        den = m1 - 2 * c + p1
        return np.where(den > 1e-6, 0.5 * (m1 - p1) / np.maximum(den, 1e-6), 0.0).clip(-0.5, 0.5)

    c0 = sad[bi, bj, yy, xx]
    fy = para(sad[bi - 1, bj, yy, xx], c0, sad[bi + 1, bj, yy, xx])
    fx = para(sad[bi, bj - 1, yy, xx], c0, sad[bi, bj + 1, yy, xx])
    return cdy + (bi - R) + fy, cdx + (bj - R) + fx


def warp(b: np.ndarray, dy: np.ndarray, dx: np.ndarray) -> np.ndarray:
    """out[y, x] = b[y + dy(tile), x + dx(tile)], bilinear."""
    h, w = b.shape
    ty, tx = dy.shape
    py = np.repeat(np.repeat(dy, TILE, 0), TILE, 1)
    px = np.repeat(np.repeat(dx, TILE, 0), TILE, 1)
    py = np.pad(py, ((0, h - py.shape[0]), (0, w - px.shape[1])), mode="edge")
    px = np.pad(px, ((0, h - px.shape[0]), (0, w - px.shape[1])), mode="edge")
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    sy, sx = np.clip(yy + py, 0, h - 1.001), np.clip(xx + px, 0, w - 1.001)
    y0, x0 = sy.astype(np.int32), sx.astype(np.int32)
    wy, wx = sy - y0, sx - x0
    return ((b[y0, x0] * (1 - wx) + b[y0, x0 + 1] * wx) * (1 - wy) + (b[y0 + 1, x0] * (1 - wx) + b[y0 + 1, x0 + 1] * wx) * wy)


def analyse(frames, fps: float, step_log: bool = False):
    """Returns (frame numbers, scores[frames, ty, tx]) for every middle frame of a triple."""
    prev = cur = None
    m_prev = None   # motion prev -> cur
    idx, scores = [], []
    last_f = None
    for f, img in frames:
        if cur is not None:
            m_next = motion(cur, img)   # cur -> img
            if prev is not None and m_prev is not None:
                wp = warp(prev, -m_prev[0], -m_prev[1])   # prev moved onto cur (inverse of prev -> cur)
                wn = warp(img, m_next[0], m_next[1])      # next moved onto cur
                d1, d2 = cur - wp, wn - cur
                if np.abs(d1).mean() < CUT and np.abs(d2).mean() < CUT:
                    osc = np.where((d1 * d2 < 0) & (np.abs(d1) > GRAIN) & (np.abs(d2) > GRAIN), np.minimum(np.abs(d1), np.abs(d2)), 0.0)
                    idx.append(last_f)
                    scores.append(tiles_sum(osc, TILE) / 1000.0)
                    if step_log and len(idx) % 150 == 0:
                        print(f"  ... frame {last_f}", file=sys.stderr)
            m_prev = m_next
        prev, cur, last_f = cur, img, f
    return np.array(idx), np.array(scores)


def spots(idx: np.ndarray, sc: np.ndarray, fps: float):
    """Sustained flicker: a tile over SCORE_HIGH in >= RUN of WINDOW consecutive analysed frames."""
    if len(idx) == 0:
        return []
    hi = sc > SCORE_HIGH
    found = []
    n = len(idx)
    ty, tx = sc.shape[1:]
    for y in range(ty):
        for x in range(tx):
            col = hi[:, y, x].astype(np.int32)
            run = np.convolve(col, np.ones(WINDOW, np.int32), mode="valid") if n >= WINDOW else np.array([col.sum()])
            bad = np.nonzero(run >= RUN)[0]
            if len(bad) == 0:
                continue
            # merge consecutive windows into one spot
            start = bad[0]
            for k in range(1, len(bad) + 1):
                if k == len(bad) or bad[k] != bad[k - 1] + 1:
                    s, e = start, bad[k - 1] + WINDOW - 1
                    e = min(e, n - 1)
                    found.append({"tile": [int(x), int(y)], "box": [x * TILE, y * TILE, (x + 1) * TILE, (y + 1) * TILE],
                                  "from_frame": int(idx[s]), "to_frame": int(idx[e]),
                                  "from_s": round(idx[s] / fps, 2), "to_s": round(idx[e] / fps, 2),
                                  "peak": round(float(sc[s:e + 1, y, x].max()), 1), "mean": round(float(sc[s:e + 1, y, x].mean()), 1)})
                    if k < len(bad):
                        start = bad[k]
    # one entry per time span: merge tiles that overlap in time and touch
    found.sort(key=lambda d: (d["from_frame"], d["tile"][1], d["tile"][0]))
    return found


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video", nargs="?")
    ap.add_argument("--seq")
    ap.add_argument("--ref", help="reference PNG sequence of the same frames (with --seq)")
    ap.add_argument("--first", type=int)
    ap.add_argument("--last", type=int)
    ap.add_argument("--fps", type=float, default=FPS_DEFAULT)
    ap.add_argument("--from", dest="start", type=float)
    ap.add_argument("--to", dest="end", type=float)
    ap.add_argument("--report")
    ap.add_argument("--quiet", action="store_true")
    a = ap.parse_args()
    if a.seq:
        if a.first is None or a.last is None:
            ap.error("--seq needs --first and --last")
        frames, fps = read_seq(a.seq, a.first, a.last), a.fps
    elif a.video:
        if not Path(a.video).exists():
            ap.error(f"no such video: {a.video}")
        frames = read_video(a.video, a.start, a.end)
        fps = a.fps
    else:
        ap.error("give a video or --seq")
    idx, sc = analyse(frames, fps, step_log=not a.quiet)
    if len(idx) == 0:
        print("no frames analysed")
        return 2
    if a.ref:
        if not a.seq:
            ap.error("--ref works with --seq")
        ridx, rsc = analyse(read_seq(a.ref, a.first, a.last), fps)
        if not np.array_equal(idx, ridx):
            # a frame near the cut threshold can be kept in one render and skipped in the other (the shadow-free
            # reference differs more at a cut): compare only the frames both kept
            both = np.intersect1d(idx, ridx)
            if len(both) < 0.75 * max(len(idx), 1):
                print("reference frames do not line up with the checked frames")
                return 2
            sc, rsc, idx = sc[np.isin(idx, both)], rsc[np.isin(ridx, both)], both
        print(f"flicker score {sc.sum():.0f}, reference {rsc.sum():.0f} (excess {100 * (sc.sum() / max(rsc.sum(), 1e-6) - 1):+.0f} %)")
        sc = np.maximum(sc - rsc, 0.0)
    sp = spots(idx, sc, fps)
    per_frame = sc.reshape(len(idx), -1)
    summary = {"frames": int(len(idx)), "tile_score_p99": round(float(np.percentile(per_frame, 99)), 2),
               "tile_score_max": round(float(per_frame.max()), 1), "spots": sp}
    if a.report:
        Path(a.report).write_text(json.dumps(summary, indent=1))
    print(f"frames {summary['frames']}  tile score p99 {summary['tile_score_p99']}  max {summary['tile_score_max']}  "
          f"flicker spots {len(sp)}")
    for s in sp[:40]:
        print(f"  {s['from_s']:6.2f}-{s['to_s']:6.2f}s  box {s['box']}  peak {s['peak']}  mean {s['mean']}")
    return 1 if sp else 0


if __name__ == "__main__":
    sys.exit(main())
