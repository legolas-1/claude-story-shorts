"""The reference Shorts study's picture measures (kit-docs/references/45_SZ_LOOK_SWITCH.md), rebuilt from
the definitions in the study's compare_look.md (its own scripts were deleted). Reports numbers and PASS / FAIL against
the study's targets; exit 1 when a target fails (render.sh only reports it).

    check_sz.py frame   <image|mp4> [--frames 15,57]            black point, edge ring, grain floor, clipped share
    check_sz.py caption <image|mp4> [--frames 146] [--x 120-960] [--rows 1240-1459]
                                                                 caption white flat across the width (251-255, bands within 1.5)
    check_sz.py shade   <image|mp4> [--frames 15] --lit x0,x1,y0,y1 --shade x0,x1,y0,y1
                                                                 shade over lit per channel (deep blue shade)
    check_sz.py sun     <image|mp4> [--frames 290] [--at x,y]   the sun's fall-off: back at sky level in 100-130 px
    check_sz.py box     <image|mp4> [--frames 57] --box x0,x1,y0,y1 [--level 250] [--max 2.0]
                                                                 share of a box at or over a level (sea glare)
    check_sz.py halo    <image|mp4> [--frames 57] --at x,y      a white effect's glow: back at the background in 20-45 px

An mp4 is read through ffmpeg (PNG, frame numbers count from 0 in the file); `frame` on an mp4 without --frames takes
5 frames spread over it. Measures: luma = 0.299 R + 0.587 G + 0.114 B. Scene = rows 0-1239 and 1460-1919 (the caption
band left out). flat12 = the median of the 12 smallest high-pass std (luma minus its 5 x 5 box mean) over 32 x 32
tiles. ring = edges on every second row whose plateaus 4-7 px away are flat (std < 2.5) and differ by 80 levels or
more; overshoot = the peak past the bright plateau within 4 px of the edge, as a share of the step.
"""
from __future__ import annotations

import argparse
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageFilter

CAPTION_ROWS = (1240, 1460)          # at 1920 rows; scaled for other heights
TARGETS = {
    "p1": (8.0, 17.0),               # darkest 1 % of a set frame (look change 6)
    "under12": (0.6, 1.3),           # % of the frame under luma 12 (the references: 0.6-1.3 %)
    "ring_median": (8.0, 14.0),      # hard-edge overshoot, % of the step (look change 1)
    "ring_p90": (18.0, 27.0),
    "flat12": (0.0, 0.2),            # grain floor
    # light change 7: the vignette lies under the captions, so their white is the same from edge to edge. The
    # references' white is 252; our caption's fill is pure white (255), which the study allows for captions only
    "caption_white": (251.0, 255.0),
    "caption_spread": (0.0, 1.5),    # brightest band minus darkest band, luma
    "sun_back": (0.0, 130.0),        # px from the sun's centre to sky level (light change 5: 100-130)
    "sun_ring": (0.0, 215.0),        # luma at r 40-60
    "shade_r": (0.17, 0.31), "shade_g": (0.27, 0.55), "shade_b": (0.71, 0.99), "lit_over_shade": (1.9, 3.9),
    "halo_back": (0.0, 45.0),        # px (the references' glows: 9-45 px; effects check: 20-24 px)
}


def luma(rgb: np.ndarray) -> np.ndarray:
    return rgb[..., 0] * 0.299 + rgb[..., 1] * 0.587 + rgb[..., 2] * 0.114


def scene_rows(lum: np.ndarray) -> np.ndarray:
    """the picture without the caption band"""
    h = lum.shape[0]
    a, b = round(CAPTION_ROWS[0] * h / 1920), round(CAPTION_ROWS[1] * h / 1920)
    return np.concatenate([lum[:a], lum[b:]], axis=0)


def percentiles(lum: np.ndarray, ps: tuple[float, ...] = (1, 5, 50, 95, 99)) -> dict[str, float]:
    s = scene_rows(lum)
    return {f"p{int(p)}": float(np.percentile(s, p)) for p in ps}


def share_under(lum: np.ndarray, level: float = 12.0) -> float:
    """% of the picture (captions' rows left out, as the percentiles) darker than `level`"""
    return float((scene_rows(lum) < level).mean() * 100)


def box_mean5(lum: np.ndarray) -> np.ndarray:
    """the 5 x 5 box mean, edges repeated"""
    out = np.pad(lum.astype(np.float64), 2, mode="edge")
    for axis in (0, 1):
        c = np.cumsum(out, axis=axis)
        c = np.concatenate([np.zeros_like(np.take(c, [0], axis=axis)), c], axis=axis)
        n = c.shape[axis] - 5
        out = (np.take(c, np.arange(5, 5 + n), axis=axis) - np.take(c, np.arange(0, n), axis=axis)) / 5.0
    return out.astype(np.float32)


def flat12(lum: np.ndarray, tile: int = 32) -> float:
    hp = lum - box_mean5(lum)
    h, w = hp.shape
    t = hp[:h // tile * tile, :w // tile * tile].reshape(h // tile, tile, w // tile, tile)
    stds = np.sort(t.std(axis=(1, 3)).ravel())
    return float(np.median(stds[:12]))


def ring(lum: np.ndarray, step_min: float = 80.0, flat_std: float = 2.5) -> dict[str, float]:
    """overshoot and undershoot of hard edges along rows, as % of the step: median and 90th percentile"""
    rows = lum[::2].astype(np.float32)
    w = rows.shape[1]
    win = np.lib.stride_tricks.sliding_window_view(rows, 4, axis=1)       # win[:, i] = px i..i+3
    mean4, std4 = win.mean(axis=2), win.std(axis=2)
    xs = np.arange(8, w - 8)
    # left plateau px x-7..x-4, right plateau px x+4..x+7 (4-7 px from the edge, which sits between x and x+1)
    lm, ls = mean4[:, xs - 7], std4[:, xs - 7]
    rm, rs = mean4[:, xs + 4], std4[:, xs + 4]
    step = rm - lm
    grad = np.abs(rows[:, 1:] - rows[:, :-1])                              # grad[:, i] between px i and i+1
    gwin = np.lib.stride_tricks.sliding_window_view(grad, 7, axis=1)       # gwin[:, i] = grad i..i+6
    is_peak = grad[:, xs] >= gwin[:, xs - 3].max(axis=2)                   # the steepest pair within +-3 px
    ok = (ls < flat_std) & (rs < flat_std) & (np.abs(step) >= step_min) & is_peak
    yy, xi = np.nonzero(ok)
    if len(yy) == 0:
        return {"edges": 0, "over_median": 0.0, "over_p90": 0.0, "under_median": 0.0, "under_p90": 0.0}
    x = xs[xi]
    near_l = np.stack([rows[yy, x - k] for k in range(0, 4)], axis=1)      # px x-3..x: the edge's left side
    near_r = np.stack([rows[yy, x + k] for k in range(1, 5)], axis=1)      # px x+1..x+4: its right side
    st, lo, hi = step[yy, xi], lm[yy, xi], rm[yy, xi]
    rising = st > 0
    bright_near, dark_near = np.where(rising[:, None], near_r, near_l), np.where(rising[:, None], near_l, near_r)
    bright, dark = np.where(rising, hi, lo), np.where(rising, lo, hi)
    over = np.maximum(0.0, bright_near.max(axis=1) - bright) / np.abs(st) * 100
    under = np.maximum(0.0, dark - dark_near.min(axis=1)) / np.abs(st) * 100
    return {"edges": int(len(yy)), "over_median": float(np.median(over)), "over_p90": float(np.percentile(over, 90)),
            "under_median": float(np.median(under)), "under_p90": float(np.percentile(under, 90))}


def share_at(rgb: np.ndarray, box: tuple[int, int, int, int] | None, level: float) -> float:
    """% of the box (x0, x1, y0, y1; None = the scene rows) at luma >= level"""
    lum = luma(rgb)
    part = scene_rows(lum) if box is None else lum[box[2]:box[3], box[0]:box[1]]
    return float((part >= level).mean() * 100)


def caption_white(rgb: np.ndarray, x: tuple[int, int], rows: tuple[int, int]) -> dict[str, float]:
    """the caption's white fill across the width: the letters' white (every channel >= 245, so the soft rim of a
    letter does not count) in 8 bands of columns; flat = the bands' median lumas within 1.5 of each other"""
    lum, band = luma(rgb), rgb[rows[0]:rows[1], x[0]:x[1]]
    white = band.min(axis=2) >= 245
    lb = lum[rows[0]:rows[1], x[0]:x[1]]
    meds = []
    for cols in np.array_split(np.arange(band.shape[1]), 8):
        m = white[:, cols]
        if m.sum() >= 300:                      # fewer = a pale pebble or a letter's sliver, not the caption's fill
            meds.append(float(np.median(lb[:, cols][m])))
    if not meds:
        return {"bands": 0, "low": 0.0, "high": 0.0}
    return {"bands": len(meds), "low": min(meds), "high": max(meds)}


def box_mean(rgb: np.ndarray, box: tuple[int, int, int, int]) -> np.ndarray:
    return rgb[box[2]:box[3], box[0]:box[1]].reshape(-1, 3).mean(axis=0)


def shade_over_lit(rgb: np.ndarray, lit: tuple[int, int, int, int], shade: tuple[int, int, int, int]) -> dict[str, float]:
    a, b = box_mean(rgb, lit), box_mean(rgb, shade)
    la, lb = float(luma(a)), float(luma(b))
    return {"r": float(b[0] / max(a[0], 1e-6)), "g": float(b[1] / max(a[1], 1e-6)), "b": float(b[2] / max(a[2], 1e-6)),
            "lit_over_shade": la / max(lb, 1e-6), "lit_luma": la, "shade_luma": lb}


def brightest_blob(lum: np.ndarray) -> tuple[int, int]:
    """the centre of the brightest area: the centroid of the pixels at the top level of a 9 px blurred copy"""
    soft = np.asarray(Image.fromarray(np.clip(lum, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9)), np.float32)
    yy, xx = np.nonzero(soft >= soft.max() - 0.5)
    return int(round(xx.mean())), int(round(yy.mean()))


def radial(lum: np.ndarray, at: tuple[int, int], r_max: int = 260, step: int = 10) -> list[tuple[int, float]]:
    """the median luma in rings of `step` px round a point"""
    h, w = lum.shape
    y, x = np.mgrid[0:h, 0:w]
    d = np.hypot(x - at[0], y - at[1])
    out = []
    for r in range(0, r_max, step):
        m = (d >= r) & (d < r + step)
        if m.any():
            out.append((r + step // 2, float(np.median(lum[m]))))
    return out


def back_at(profile: list[tuple[int, float]], base: float, within: float = 5.0) -> int:
    """the first radius from which every ring stays within `within` levels of the base level"""
    last_out = -1
    for i, (_, v) in enumerate(profile):
        if abs(v - base) > within:
            last_out = i
    return profile[min(last_out + 1, len(profile) - 1)][0]


def sun_fall_off(rgb: np.ndarray, at: tuple[int, int] | None) -> dict[str, float]:
    lum = luma(rgb)
    at = at or brightest_blob(lum)
    prof = radial(lum, at)
    sky = float(np.median([v for r, v in prof if 180 <= r <= 260]))
    ring_l = float(np.median([v for r, v in prof if 40 <= r <= 60]))
    core = rgb[max(0, at[1] - 4):at[1] + 5, max(0, at[0] - 4):at[0] + 5].reshape(-1, 3).mean(axis=0)
    return {"x": at[0], "y": at[1], "sky": sky, "ring_40_60": ring_l, "back": back_at(prof, sky), "core_r_minus_b": float(core[0] - core[2])}


def halo(rgb: np.ndarray, at: tuple[int, int]) -> dict[str, float]:
    """a white effect at `at`: how far from its white edge the glow is back at the background (within 5 levels)"""
    lum = luma(rgb)
    prof = radial(lum, at, r_max=200, step=4)
    base = float(np.median([v for r, v in prof if r >= 150]))
    edge = next((r for r, v in prof if v < 250), 0)          # where the white core ends
    return {"core_r": edge, "background": base, "back": max(0, back_at(prof, base) - edge)}


# ---------------------------------------------------------------- command line
def verdict(name: str, value: float) -> str:
    lo, hi = TARGETS[name]
    return "PASS" if lo <= value <= hi else "FAIL"


def load(path: str) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGB"), np.float32)


# ffmpeg's plain way from a video's YUV to a PNG reads 1 to 2 levels low over the whole range (grey 14 comes back as
# 12, 128 as 126; ffmpeg 9, 2026-12-23), which is the size of the black-point target itself. This way is exact.
EXACT_RGB = "scale=in_range=auto:out_range=pc:flags=accurate_rnd+full_chroma_int,format=rgb24"


def pictures(src: str, frames: list[int], tmp: str) -> list[tuple[str, np.ndarray]]:
    """(label, rgb) per picture: an image file itself, or the named frames of an mp4 through ffmpeg"""
    if not os.path.isfile(src):
        raise SystemExit(f"check_sz: no file {src}")
    if not src.lower().endswith((".mp4", ".mov", ".mkv", ".webm")):
        return [(os.path.basename(src), load(src))]
    if not frames:
        n = subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries", "stream=nb_read_packets",
                            "-of", "csv=p=0", src], capture_output=True, text=True).stdout.strip()
        total = int(n) if n.isdigit() else 0
        if total < 1:
            raise SystemExit(f"check_sz: could not count the frames of {src}")
        frames = sorted({min(total - 1, round((k + 0.5) * total / 5)) for k in range(5)})
    out = []
    for f in frames:
        dst = os.path.join(tmp, f"f{f:05d}.png")
        r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-vf", f"select=eq(n\\,{f}),{EXACT_RGB}", "-frames:v", "1", "-update", "1", dst],
                           capture_output=True, text=True)
        if r.returncode != 0 or not os.path.isfile(dst):
            raise SystemExit(f"check_sz: ffmpeg gave no frame {f} of {src}: {r.stderr[-200:]}")
        out.append((f"f{f:05d}", load(dst)))
    return out


def four(text: str) -> tuple[int, int, int, int]:
    v = [int(x) for x in text.split(",")]
    if len(v) != 4 or v[0] >= v[1] or v[2] >= v[3]:
        raise argparse.ArgumentTypeError("a box is x0,x1,y0,y1")
    return v[0], v[1], v[2], v[3]


def two(text: str) -> tuple[int, int]:
    v = [int(x) for x in text.replace("-", ",").split(",")]
    if len(v) != 2:
        raise argparse.ArgumentTypeError("two numbers: a,b")
    return v[0], v[1]


def cmd_frame(label: str, rgb: np.ndarray, a: argparse.Namespace) -> list[str]:
    lum = luma(rgb)
    p, r, f12, u12 = percentiles(lum), ring(lum), flat12(lum), share_under(lum)
    lines = [f"{label}  p1 {p['p1']:.1f} {verdict('p1', p['p1'])} (8-17)  under 12: {u12:.2f} % {verdict('under12', u12)} (0.6-1.3)"
             f"  p5 {p['p5']:.1f}  p95 {p['p95']:.1f}  p99 {p['p99']:.1f}  >=250 {share_at(rgb, None, 250):.2f} %",
             f"{label}  ring over {r['over_median']:.1f} / {r['over_p90']:.1f} % {verdict('ring_median', r['over_median'])} "
             f"{verdict('ring_p90', r['over_p90'])} (median 8-14, p90 18-27)  under {r['under_median']:.1f} / {r['under_p90']:.1f} %"
             f"  edges {r['edges']}",
             f"{label}  flat12 {f12:.2f} {verdict('flat12', f12)} (<= 0.2)"]
    if r["edges"] < 50:
        lines.append(f"{label}  note: only {r['edges']} hard edges; the ring numbers of this frame mean little")
    return lines


def cmd_caption(label: str, rgb: np.ndarray, a: argparse.Namespace) -> list[str]:
    c = caption_white(rgb, a.x, a.rows)
    if not c["bands"]:
        return [f"{label}  caption: no white letters in x {a.x} rows {a.rows} FAIL"]
    ok = (verdict("caption_white", c["low"]) == "PASS" and verdict("caption_white", c["high"]) == "PASS"
          and verdict("caption_spread", c["high"] - c["low"]) == "PASS")
    return [f"{label}  caption white {c['low']:.1f} to {c['high']:.1f} over {c['bands']} bands {'PASS' if ok else 'FAIL'}"
            f" (251-255, bands within 1.5 of each other)"]


def cmd_shade(label: str, rgb: np.ndarray, a: argparse.Namespace) -> list[str]:
    s = shade_over_lit(rgb, a.lit, a.shade)
    return [f"{label}  shade/lit R {s['r']:.2f} {verdict('shade_r', s['r'])} (0.17-0.31)  G {s['g']:.2f} {verdict('shade_g', s['g'])} (0.27-0.55)"
            f"  B {s['b']:.2f} {verdict('shade_b', s['b'])} (0.71-0.99)  lit/shade luma {s['lit_over_shade']:.2f} "
            f"{verdict('lit_over_shade', s['lit_over_shade'])} (1.9-3.9)  [lit {s['lit_luma']:.0f}, shade {s['shade_luma']:.0f}]"]


def cmd_sun(label: str, rgb: np.ndarray, a: argparse.Namespace) -> list[str]:
    s = sun_fall_off(rgb, a.at)
    return [f"{label}  sun at {s['x']},{s['y']}  sky {s['sky']:.0f}  ring r40-60 {s['ring_40_60']:.0f} {verdict('sun_ring', s['ring_40_60'])} (<= 215)"
            f"  back at sky level by {s['back']} px {verdict('sun_back', s['back'])} (100-130 or less)  core R-B {s['core_r_minus_b']:+.0f} (+10 to +25)"]


def cmd_box(label: str, rgb: np.ndarray, a: argparse.Namespace) -> list[str]:
    v = share_at(rgb, a.box, a.level)
    return [f"{label}  box {a.box} at >= {a.level:.0f}: {v:.2f} % {'PASS' if v <= a.max else 'FAIL'} (<= {a.max} %)"]


def cmd_halo(label: str, rgb: np.ndarray, a: argparse.Namespace) -> list[str]:
    s = halo(rgb, a.at)
    return [f"{label}  halo at {a.at}: white core to r {s['core_r']} px, glow back at the background ({s['background']:.0f}) "
            f"{s['back']} px past it {verdict('halo_back', s['back'])} (a small halo: 1-45 px; 0 = no glow)"]


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    cmds = {"frame": cmd_frame, "caption": cmd_caption, "shade": cmd_shade, "sun": cmd_sun, "box": cmd_box, "halo": cmd_halo}
    for name in cmds:
        p = sub.add_parser(name)
        p.add_argument("src")
        p.add_argument("--frames", default="", help="frame numbers of an mp4, e.g. 15,57")
    sub.choices["caption"].add_argument("--x", type=two, default=(120, 960))
    sub.choices["caption"].add_argument("--rows", type=two, default=CAPTION_ROWS)
    sub.choices["shade"].add_argument("--lit", type=four, required=True)
    sub.choices["shade"].add_argument("--shade", type=four, required=True)
    sub.choices["sun"].add_argument("--at", type=two, default=None)
    sub.choices["box"].add_argument("--box", type=four, required=True)
    sub.choices["box"].add_argument("--level", type=float, default=250.0)
    sub.choices["box"].add_argument("--max", type=float, default=2.0)
    sub.choices["halo"].add_argument("--at", type=two, required=True)
    a = ap.parse_args(argv)
    frames = [int(x) for x in a.frames.split(",") if x.strip()]
    lines: list[str] = []
    with tempfile.TemporaryDirectory() as tmp:
        for label, rgb in pictures(a.src, frames, tmp):
            lines += cmds[a.cmd](label, rgb, a)
    print("\n".join(f"SZ {ln}" for ln in lines))
    bad = sum(" FAIL" in ln for ln in lines)
    print(f"SZ {a.cmd}: {'PASS' if not bad else f'FAIL {bad} line(s)'}")
    if bad:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
