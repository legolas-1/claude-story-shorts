#!/usr/bin/env python3
"""LIGHT gate (LIGHT v10, kit-docs 19): does a render or a set of stills have the reference Shorts' light?

    tools/check_light.py out/<video>_<label>.mp4          every 3rd frame of the render
    tools/check_light.py out/<video>_stills/f*.jpg        the stills (no colour-script check: too few pictures)

Measured on every frame of the reference Shorts' four most-viewed Shorts, the reference's five and our five (kit-docs 18). The
caption band (55-80 % of the height) is left out. Checks:

    BG     median brightness of the frame without the white heads (near-white, grey pixels left out). reference 0.30-0.53,
           ours 0.56-0.60 in 05/17/18: a white head on a light wall does not pop. FAIL above 0.53 (aim at 0.45 or under).
    DEPTH  sharpest / softest tiles of the frame (90th / 10th percentile of a Laplacian per tile). reference 4.8-10.3, ours
           3.0-5.0: everything equally sharp. FAIL under 4.5.
    COOL   share of dark pixels that are blue (B - R > 0.03): warm light, cool shadows. reference 0.18-0.76, ours 0.01-0.05
           in 12/17/18. FAIL under 0.12.
    BUSY   (2026-12-11, proposal 5: big colour fields) 90th percentile over the frames of the share of neighbouring
           coloured pixels whose hues differ by more than 50 degrees. reference 0.017-0.029; ours 0.029-0.059 (rainbow
           props, small framed pictures, patterned wallpaper). FAIL above 0.032.
    SCRIPT (renders only) a colour script: over 3 s windows sliding by 1 s, a cool stretch (10th percentile of the
           windows' average R - B at or under -0.10), a warm stretch (90th percentile at or over +0.07) and a mood range
           (90th - 10th percentile of the windows' brightness at least 0.15). reference: -0.57..-0.14 / +0.10..+0.39 /
           0.19-0.32; ours before LIGHT v10 never had a cool stretch (-0.05..+0.16) and 05/17 had no mood range (0.07,
           0.12). Sliding windows, not fixed blocks (2026-12-11): fixed 3 s blocks cut each short beat in two (18 v6light:
           -0.075 with blocks, -0.103 sliding, with three cool beats of 3.6-4.3 s each).

Prints one line per check and a JSON summary; exit 1 on a FAIL.
"""
import json
import subprocess
import re
import sys
from pathlib import Path

import numpy as np

W, H = 180, 320
CAP0, CAP1 = 0.55, 0.80
# depth_max (doc 28): DEPTH has an upper limit only where a story asks for one (LIGHT_LIMITS depth_max, proposed 12;
# the zebra Short 6.7, the reference Shorts 4.8-10.3, the video 20 sample 27.6 before BLUR v12). None = no upper limit.
LIMITS = {"depth_max": None, "bg": 0.53, "depth": 4.5, "cool": 0.12, "cool_stretch": -0.10, "warm_stretch": 0.07, "mood": 0.15, "busy": 0.032}
VIDEOS = Path(__file__).resolve().parents[1] / "src" / "videos"
# A video with a brighter, more colourful look (the user's choice for 20 on, 2026-12-13) loosens limits in its own
# look.ts: `export const LIGHT_LIMITS = {bg: 0.62, busy: 0.05};`. Only the named keys change; the rest stay as above.
LIMITS_LINE = re.compile(r"export\s+const\s+LIGHT_LIMITS[^=]*=\s*\{([^}]*)\}")


def video_limits(path: str) -> tuple[str, dict]:
    """The video a stills folder or render belongs to (out/<video>_stills/..., out/<video>_v3.mp4) and the limits its
    look.ts overrides; ("", {}) when there is none."""
    name = Path(path).parent.name if Path(path).suffix.lower() == ".jpg" else Path(path).stem
    videos = sorted((d.name for d in VIDEOS.iterdir() if d.is_dir() and name.startswith(d.name)), key=len) if VIDEOS.is_dir() else []
    if not videos:
        return "", {}
    look = VIDEOS / videos[-1] / "look.ts"
    found = LIMITS_LINE.search(look.read_text()) if look.is_file() else None
    if not found:
        return videos[-1], {}
    pairs = re.findall(r"(\w+)\s*:\s*(-?[\d.]+)", found.group(1))
    return videos[-1], {k: float(v) for k, v in pairs if k in LIMITS}
BLOCK_S = 3.0


def frame_rows(path: str, stride: int):
    """yield (time s, float RGB frame H x W x 3) from a video, every `stride` frames"""
    fps_out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate",
                              "-of", "csv=p=0", path], capture_output=True, text=True).stdout.strip() or "30/1"
    num, den = (fps_out.split("/") + ["1"])[:2]
    fps = float(num) / float(den or 1)
    vf = f"select=not(mod(n\\,{stride})),scale={W}:{H}:flags=area"
    proc = subprocess.Popen(["ffmpeg", "-v", "error", "-i", path, "-vf", vf, "-fps_mode", "passthrough", "-f", "rawvideo",
                             "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    size, i = W * H * 3, 0
    while True:
        buf = proc.stdout.read(size)
        if len(buf) < size:
            break
        yield i * stride / fps, np.frombuffer(buf, np.uint8).reshape(H, W, 3).astype(np.float32) / 255
        i += 1
    proc.wait()


def image_rows(paths):
    from PIL import Image
    for i, p in enumerate(paths):
        im = Image.open(p).convert("RGB").resize((W, H), Image.BOX)
        yield float(i), np.asarray(im, np.float32) / 255


def measure(f: np.ndarray) -> dict:
    keep = np.ones((H, W), bool)
    keep[int(CAP0 * H):int(CAP1 * H), :] = False
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    mx, mn = f.max(2), f.min(2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    rest = keep & ~((lum > 0.82) & (sat < 0.15))
    lo = (lum < 0.3) & keep
    lap = np.zeros_like(lum)
    lap[1:-1, 1:-1] = np.abs(4 * lum[1:-1, 1:-1] - lum[:-2, 1:-1] - lum[2:, 1:-1] - lum[1:-1, :-2] - lum[1:-1, 2:])
    th, tw = H // 8, W // 4
    tiles = [lap[y * th:(y + 1) * th, x * tw:(x + 1) * tw] for y in range(8) for x in range(4)
             if not (CAP0 * H <= y * th + th / 2 <= CAP1 * H)]
    ts = np.array([t.max() * 0.5 + t.mean() * 0.5 for t in tiles]) + 1e-4
    return {"bg": float(np.median(lum[rest])) if rest.any() else float(lum[keep].mean()),
            "depth": float(np.percentile(ts, 90) / np.percentile(ts, 10)),
            "cool": float(((b - r)[lo] > 0.03).mean()) if lo.sum() > 50 else float("nan"),
            "warm": float((r - b)[keep].mean()), "luma": float(lum[keep].mean()), "busy": busy(f, sat, keep)}


def busy(f: np.ndarray, sat: np.ndarray, keep: np.ndarray) -> float:
    """BUSY (2026-12-11, the reference Shorts study proposal 5): the share of neighbouring coloured pixels (3 px apart) whose hues
    differ by more than 50 degrees. Big colour fields score low; rainbow props and loud patterns score high"""
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    mx, mn = f.max(2), f.min(2)
    d = mx - mn + 1e-6
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    col = (sat > 0.32) & (mx > 0.22) & keep
    hits = pairs = 0
    for h1, h2, m in ((hue[:, 3:], hue[:, :-3], col[:, 3:] & col[:, :-3]), (hue[3:], hue[:-3], col[3:] & col[:-3])):
        dh = np.abs(h1 - h2)
        dh = np.minimum(dh, 360 - dh)
        hits += int(((dh > 50) & m).sum())
        pairs += int(m.sum())
    return hits / max(1, pairs)


def script_stats(rows) -> dict:
    """the colour script over BLOCK_S-second windows sliding by 1 s: coolest and warmest stretch (R - B), brightness range"""
    secs = {}
    for t, m in rows:
        secs.setdefault(int(t), []).append((m["warm"], m["luma"]))
    per_s = np.array([np.mean(secs[k], axis=0) for k in sorted(secs)])
    n = int(BLOCK_S)
    seq = per_s if len(per_s) < n else np.array([per_s[i:i + n].mean(axis=0) for i in range(len(per_s) - n + 1)])
    w, lum = seq[:, 0], seq[:, 1]
    return {"cool_stretch": round(float(np.percentile(w, 10)), 3), "warm_stretch": round(float(np.percentile(w, 90)), 3),
            "mood": round(float(np.percentile(lum, 90) - np.percentile(lum, 10)), 3)}


def main(argv) -> int:
    if not argv:
        print(__doc__)
        return 2
    video = len(argv) == 1 and argv[0].lower().endswith((".mp4", ".mov", ".webm"))
    owner, override = video_limits(argv[0])
    if override:
        LIMITS.update(override)
        print(f"LIMITS from {owner}/look.ts: " + ", ".join(f"{k} {v}" for k, v in override.items()))
    rows = list(frame_rows(argv[0], 3) if video else image_rows(argv))
    if not rows:
        print("LIGHT: no frames read")
        return 2
    ms = [m for _, m in ((t, measure(f)) for t, f in rows)]
    med = {k: float(np.nanmedian([m[k] for m in ms])) for k in ("bg", "depth", "cool")}
    res = {"frames": len(ms), **{k: round(v, 3) for k, v in med.items()}, "busy": round(float(np.percentile([m["busy"] for m in ms], 90)), 3)}
    fails = []
    if med["bg"] > LIMITS["bg"]:
        fails.append("BG")
    if med["depth"] < LIMITS["depth"] or (LIMITS["depth_max"] is not None and med["depth"] > LIMITS["depth_max"]):
        fails.append("DEPTH")
    if not med["cool"] >= LIMITS["cool"]:
        fails.append("COOL")
    if res["busy"] > LIMITS["busy"]:
        fails.append("BUSY")
    if video:
        res.update(script_stats([(t, m) for (t, _), m in zip(rows, ms)]))
        if (res["cool_stretch"] > LIMITS["cool_stretch"] or res["warm_stretch"] < LIMITS["warm_stretch"]
                or res["mood"] < LIMITS["mood"]):
            fails.append("SCRIPT")
    print(f"BG     {res['bg']:.3f}  (reference 0.30-0.53, fail > {LIMITS['bg']})  {'FAIL' if 'BG' in fails else 'ok'}")
    dmax = '' if LIMITS['depth_max'] is None else f" or > {LIMITS['depth_max']}"
    print(f"DEPTH  {res['depth']:.2f}   (reference 4.8-10.3, fail < {LIMITS['depth']}{dmax})  {'FAIL' if 'DEPTH' in fails else 'ok'}")
    print(f"COOL   {res['cool']:.3f}  (reference 0.18-0.76, fail < {LIMITS['cool']})  {'FAIL' if 'COOL' in fails else 'ok'}")
    print(f"BUSY   {res['busy']:.3f}  (reference 0.017-0.029, fail > {LIMITS['busy']})  {'FAIL' if 'BUSY' in fails else 'ok'}")
    if video:
        print(f"SCRIPT cool {res['cool_stretch']:+.2f} (<= {LIMITS['cool_stretch']}), warm {res['warm_stretch']:+.2f} "
              f"(>= +{LIMITS['warm_stretch']}), mood {res['mood']:.2f} (>= {LIMITS['mood']})  {'FAIL' if 'SCRIPT' in fails else 'ok'}")
    res["fail"] = fails
    print(json.dumps(res))
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
