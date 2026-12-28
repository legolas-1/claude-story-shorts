"""Colour numbers of a set of frames, for comparing our look with reference videos.

Usage: python -I colour_stats.py OUT.json NAME=FOLDER [NAME=FOLDER ...]
Each folder holds downscaled frames (jpg/png, any size; 270x480 is plenty). Prints a table and writes all numbers
to OUT.json: OKLab lightness and chroma percentiles, HSV saturation, chroma-weighted hue shares, near-black and
near-white shares, the colour of the darkest and brightest 15 % of pixels, sky / snow colour, vignette, and an
8-colour k-means palette. Classes per frame: "out" (sky or snow in view) or "in", from simple pixel rules.
Only numpy and PIL are needed.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HUE_BINS = 12           # 30 degrees each, OKLCh hue
CHROMA_MIN = 0.03       # pixels below this chroma are greys and do not count in the hue shares
TAIL = 0.15             # darkest / brightest share for shadow and highlight colour
K = 8                   # palette size
NEAR_BLACK, NEAR_WHITE = 0.20, 0.95   # OKLab L thresholds


def srgb_to_oklab(rgb: np.ndarray) -> np.ndarray:
    """rgb in 0..1, shape (..., 3) -> OKLab (L, a, b)"""
    lin = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    m1 = np.array([[0.4122214708, 0.5363325363, 0.0514459929],
                   [0.2119034982, 0.6806675834, 0.1073969566],
                   [0.0883024619, 0.2817188376, 0.6299787005]])
    m2 = np.array([[0.2104542553, 0.7936177850, -0.0040720468],
                   [1.9779984951, -2.4285922050, 0.4505937099],
                   [0.0259040371, 0.7827717662, -0.8086757660]])
    lms = np.cbrt(lin @ m1.T)
    return lms @ m2.T


def oklab_to_srgb(lab: np.ndarray) -> np.ndarray:
    m2i = np.linalg.inv(np.array([[0.2104542553, 0.7936177850, -0.0040720468],
                                  [1.9779984951, -2.4285922050, 0.4505937099],
                                  [0.0259040371, 0.7827717662, -0.8086757660]]))
    m1i = np.linalg.inv(np.array([[0.4122214708, 0.5363325363, 0.0514459929],
                                  [0.2119034982, 0.6806675834, 0.1073969566],
                                  [0.0883024619, 0.2817188376, 0.6299787005]]))
    lin = np.clip((lab @ m2i.T) ** 3 @ m1i.T, 0, 1)
    return np.where(lin <= 0.0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - 0.055)


def hsv_sat_val(rgb: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    mx, mn = rgb.max(-1), rgb.min(-1)
    return np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0.0), mx


def tail_colour(lab: np.ndarray, L: np.ndarray, low: bool) -> dict:
    q = np.quantile(L, TAIL if low else 1 - TAIL)
    sel = lab[L <= q] if low else lab[L >= q]
    a, b = sel[:, 1].mean(), sel[:, 2].mean()
    return {"L": round(float(sel[:, 0].mean()), 3), "a": round(float(a), 4), "b": round(float(b), 4),
            "C": round(float(np.hypot(a, b)), 4), "h": round(float(np.degrees(np.arctan2(b, a)) % 360), 0)}


def frame_class(lab: np.ndarray) -> str:
    """'out' when the top third has sky (light blue) or the frame has a lot of snow (light, near-grey)"""
    h, w, _ = lab.shape
    top = lab[: h // 3].reshape(-1, 3)
    ht = np.degrees(np.arctan2(top[:, 2], top[:, 1])) % 360
    sky = ((ht > 200) & (ht < 275) & (top[:, 0] > 0.6) & (np.hypot(top[:, 1], top[:, 2]) > 0.025)).mean()
    allp = lab.reshape(-1, 3)
    snow = ((allp[:, 0] > 0.8) & (np.hypot(allp[:, 1], allp[:, 2]) < 0.035)).mean()
    return "out" if sky > 0.12 or snow > 0.18 else "in"


def kmeans(x: np.ndarray, k: int, iters: int = 25, seed: int = 0) -> tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(seed)
    c = x[rng.choice(len(x), 1)]
    for _ in range(1, k):                         # k-means++ start
        d = ((x[:, None, :] - c[None]) ** 2).sum(-1).min(1)
        c = np.vstack([c, x[rng.choice(len(x), 1, p=d / d.sum())]])
    for _ in range(iters):
        lab = ((x[:, None, :] - c[None]) ** 2).sum(-1).argmin(1)
        c = np.array([x[lab == i].mean(0) if (lab == i).any() else c[i] for i in range(k)])
    share = np.bincount(lab, minlength=k) / len(x)
    order = np.argsort(-share)
    return c[order], share[order]


def stats(frames: list[np.ndarray]) -> dict:
    labs = [srgb_to_oklab(f) for f in frames]
    allp = np.concatenate([l.reshape(-1, 3) for l in labs])
    rgb = np.concatenate([f.reshape(-1, 3) for f in frames])
    L, C = allp[:, 0], np.hypot(allp[:, 1], allp[:, 2])
    H = np.degrees(np.arctan2(allp[:, 2], allp[:, 1])) % 360
    s, v = hsv_sat_val(rgb)
    chrom = C > CHROMA_MIN
    hist = np.bincount((H[chrom] // (360 / HUE_BINS)).astype(int), weights=C[chrom], minlength=HUE_BINS)
    hist = hist / max(hist.sum(), 1e-9)
    # vignette: corner 15 % boxes vs centre box, per frame
    vig = []
    for l in labs:
        h, w = l.shape[:2]; ch, cw = int(h * 0.15), int(w * 0.15)
        corners = np.concatenate([l[:ch, :cw, 0].ravel(), l[:ch, -cw:, 0].ravel(), l[-ch:, :cw, 0].ravel(), l[-ch:, -cw:, 0].ravel()])
        vig.append(corners.mean() / max(l[h // 3: 2 * h // 3, w // 3: 2 * w // 3, 0].mean(), 1e-6))
    # sky: light blue in the top third; snow: light near-grey in the bottom half
    sky_px, snow_px = [], []
    for l in labs:
        h = l.shape[0]
        t = l[: h // 3].reshape(-1, 3); th = np.degrees(np.arctan2(t[:, 2], t[:, 1])) % 360
        sky_px.append(t[(th > 200) & (th < 275) & (t[:, 0] > 0.55) & (np.hypot(t[:, 1], t[:, 2]) > 0.02)])
        btm = l[h // 2:].reshape(-1, 3)
        snow_px.append(btm[(btm[:, 0] > 0.75) & (np.hypot(btm[:, 1], btm[:, 2]) < 0.05)])
    sky_px, snow_px = np.concatenate(sky_px), np.concatenate(snow_px)

    def mean_lch(p: np.ndarray) -> dict | None:
        if len(p) < 50:
            return None
        a, b = p[:, 1].mean(), p[:, 2].mean()
        return {"L": round(float(p[:, 0].mean()), 3), "C": round(float(np.hypot(a, b)), 4),
                "h": round(float(np.degrees(np.arctan2(b, a)) % 360), 0),
                "hex": "#%02x%02x%02x" % tuple((oklab_to_srgb(p.mean(0)) * 255).round().astype(int)),
                "share": round(len(p) / len(allp), 3)}

    rng = np.random.default_rng(1)
    pal, share = kmeans(allp[rng.choice(len(allp), min(20000, len(allp)), replace=False)], K)
    pct = lambda x, q: round(float(np.quantile(x, q)), 3)
    return {
        "n": len(frames),
        "L": {"p1": pct(L, .01), "p5": pct(L, .05), "p50": pct(L, .5), "p95": pct(L, .95), "mean": round(float(L.mean()), 3),
              "std": round(float(L.std()), 3)},
        "C": {"mean": round(float(C.mean()), 4), "p50": pct(C, .5), "p90": pct(C, .9), "p99": pct(C, .99)},
        "hsvS": {"mean": round(float(s.mean()), 3), "p50": pct(s, .5), "p90": pct(s, .9)},
        "hsvV": {"mean": round(float(v.mean()), 3), "p50": pct(v, .5)},
        "nearBlack": round(float((L < NEAR_BLACK).mean()), 3), "nearWhite": round(float((L > NEAR_WHITE).mean()), 3),
        "greyShare": round(float((~chrom).mean()), 3),
        "hue": {f"{int(i * 30)}": round(float(x), 3) for i, x in enumerate(hist)},
        "shadow": tail_colour(allp, L, True), "highlight": tail_colour(allp, L, False),
        "midC": round(float(C[(L > 0.4) & (L < 0.75)].mean()), 4),
        "vignette": round(float(np.mean(vig)), 3),
        "sky": mean_lch(sky_px), "snow": mean_lch(snow_px),
        "palette": [{"hex": "#%02x%02x%02x" % tuple((oklab_to_srgb(c) * 255).round().astype(int)), "share": round(float(sh), 3)}
                    for c, sh in zip(pal, share)],
    }


def load(folder: Path) -> list[tuple[str, np.ndarray]]:
    out = []
    for p in sorted(folder.iterdir()):
        if p.suffix.lower() in (".jpg", ".jpeg", ".png"):
            im = Image.open(p).convert("RGB")
            if im.width > 270:
                im = im.resize((270, round(270 * im.height / im.width)), Image.BOX)
            out.append((p.name, np.asarray(im, dtype=np.float64) / 255.0))
    return out


def main() -> None:
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    result = {}
    for arg in sys.argv[2:]:
        name, folder = arg.split("=", 1)
        frames = load(Path(folder))
        if not frames:
            sys.exit(f"no frames in {folder}")
        cls = {n: frame_class(srgb_to_oklab(f)) for n, f in frames}
        entry = {"all": stats([f for _, f in frames]), "classes": cls}
        for c in ("out", "in"):
            sub = [f for n, f in frames if cls[n] == c]
            if len(sub) >= 3:
                entry[c] = stats(sub)
        result[name] = entry
    Path(sys.argv[1]).write_text(json.dumps(result, indent=1))
    keys = ["n", "L.p5", "L.p50", "L.p95", "L.std", "C.mean", "C.p90", "midC", "hsvS.mean", "nearBlack", "nearWhite",
            "shadow.h", "shadow.C", "shadow.L", "highlight.h", "highlight.C", "vignette", "sky.L", "sky.C", "sky.h", "snow.L", "snow.h", "snow.C"]
    for sub in ("all", "out", "in"):
        print(f"\n[{sub}]  " + "  ".join(n[:10] for n in result))
        for k in keys:
            row = []
            for n in result:
                d = result[n].get(sub)
                for part in k.split("."):
                    d = d.get(part) if isinstance(d, dict) else None
                row.append("-" if d is None else str(d))
            print(f"{k:12s} " + "  ".join(f"{x:>10s}" for x in row))
    for n in result:
        hue = result[n]["all"]["hue"]
        top = sorted(hue.items(), key=lambda kv: -kv[1])[:4]
        print(n, "hues:", ", ".join(f"{h}deg {s:.0%}" for h, s in top), "| palette:",
              " ".join(f"{p['hex']}({p['share']:.0%})" for p in result[n]["all"]["palette"]))


if __name__ == "__main__":
    main()
