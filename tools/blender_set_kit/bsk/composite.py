"""Lays the people layer over the three.js set frames (from video 22's composite.py, 2026-12-22; Pillow, no bpy).

    python -I <set>/composite.py <set frames dir> <layer dir> <out dir> [--layer-name element-%03d.png] [--frames 0,20]

The set folder's composite.py is a shim that calls main(<set folder>). Per frame: the set picture gets the set's grade
(saturation and contrast: bright saturated colour fields by default), a soft bloom on what is nearly white-hot, the
engine's whip blur of that frame (the take's cam.blur), then the layer (people, marks, captions), then the near snow
(sNNNNN.png) where the layer has something, then the vignette. A frame whose place is "diagram" has no set picture:
plain paper behind the layer. set.json "composite": bloom, bloom_from, vignette, sat, contrast.

With the SZ switch on (config.SZ_ON; the reference Shorts study, kit-docs 43 section 22) the order is another one:

    set picture -> black point v' = (v - black) x 255 / (255 - black) -> saturation -> contrast about a fixed pivot
    that leaves the darks alone -> [bloom, "set"] -> the vignette 1 - k x max(0, r - from), r in half-diagonals ->
    the people: the premultiplied-alpha mean of the --sub K sub-frame pictures of the frame (files fr x K ..
    fr x K + K - 1; true motion blur, so the take's cam.blur is ignored), their black raised by people_lift ->
    the near snow -> [bloom, "all"] ->
    the lift v' = lift + v x (255 - lift) / 255 -> UnsharpMask, its darkening held back in the darks ->
    the captions picture (--captions), unsharpened.

The values are set.json "composite" with "composite_sz" over it (config.SET_DEFAULTS): black, sat, contrast,
contrast_pivot, contrast_toe [luma, luma], bloom, bloom_from, bloom_radii (px at 1080 wide), bloom_at, vignette,
vignette_from, people_lift, lift, sharpen [radius, percent, threshold], sharpen_keep [luma, luma].
The darks (video 23, 2026-12-23): the set page already puts the darkest 1 % of a frame at luma 13-17 and the people's
ink sits near 10, so the composite must not take levels away. Pillow's contrast (about the frame's mean grey) took
5 levels off the darks and the sharpen's undershoot 3-6 more. So the contrast is v + (c - 1) x (v - pivot) x w, w
going 0 to 1 between the two lumas of contrast_toe (no change under the first); the sharpen's negative part is
weighted the same way between the two lumas of sharpen_keep (a dark pixel is never pushed further down, its bright
side still rings). What is still too dark in a finished frame is the people's own ink (64-89 % of the pixels under
luma 12 on a frame with people): `people_lift` raises the people's black alone (5: ink from luma 10-11 to 15-16;
the set keeps its own level), `lift` (0) would raise the whole picture's. Measured on 13 frames of video 23:
people_lift 5 puts 11 inside both of the study's dark targets (darkest 1 % 8-17, 0.6-1.3 % under 12), with the set
alone at 12.3-16.9; lift 3 instead: 10 frames, the set alone at 15.0-19.7.
bloom_at "set" = the glow of the set picture alone, screened on before the vignette; "all" = the glow of set and people
together (read before the vignette, screened on after the people), so a pure white effect of the people layer gets its
small halo. --sub 0 takes one people picture per frame (stills, tests); no --captions = no captions picture.
"""
from __future__ import annotations

import argparse
import os
from functools import lru_cache

from PIL import Image, ImageChops, ImageEnhance, ImageFilter

from .config import LAYER_ONLY_PLACE, frame_places, load_places, load_set, load_take

PAPER = (239, 228, 200)


def bloom(im: Image.Image, k: float, start: int) -> Image.Image:
    hot = im.point(lambda v: 0 if v < start else int((v - start) * 255 / max(1, 255 - start)))
    w = im.size[0]
    glow = ImageChops.add(hot.filter(ImageFilter.GaussianBlur(w * 0.012)), hot.filter(ImageFilter.GaussianBlur(w * 0.05)))
    return ImageChops.screen(im, glow.point(lambda v: int(v * k)))


def vignette(im: Image.Image, k: float) -> Image.Image:
    w, h = im.size
    sw, sh = 64, 114
    ramp = Image.new("L", (sw, sh))
    px = ramp.load()
    for y in range(sh):
        for x in range(sw):
            r = (((x + 0.5) / sw - 0.5) ** 2 + ((y + 0.5) / sh - 0.5) ** 2) ** 0.5 / 0.7071
            t = max(0.0, (r - 0.45) / 0.55)
            px[x, y] = round(255 * (1 - k * t * t))
    mask = ramp.resize((w, h), Image.BILINEAR)
    return ImageChops.multiply(im, Image.merge("RGB", (mask, mask, mask)))


def whip(im: Image.Image, wb: float) -> Image.Image:
    w, h = im.size
    s = 1 + wb * 0.004
    big = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
    ox, oy = (big.size[0] - w) // 2, (big.size[1] - h) // 2
    return big.crop((ox, oy, ox + w, oy + h)).filter(ImageFilter.GaussianBlur(wb * w / 1080))


def snow_over(out: Image.Image, snow: Image.Image, layer_a: Image.Image, wb: float) -> Image.Image:
    rgb, a = snow.convert("RGB"), snow.getchannel("A")
    pm = ImageChops.multiply(rgb, Image.merge("RGB", (a, a, a)))
    if wb > 0.5:
        pm, a = whip(pm, wb), whip(a, wb)
    a = ImageChops.multiply(a, layer_a)
    pm = ImageChops.multiply(pm, Image.merge("RGB", (layer_a, layer_a, layer_a)))
    inv = ImageChops.invert(a)
    return ImageChops.add(ImageChops.multiply(out, Image.merge("RGB", (inv, inv, inv))), pm)


def grade(im: Image.Image, sat: float, contrast: float) -> Image.Image:
    if abs(sat - 1) > 1e-3:
        im = ImageEnhance.Color(im).enhance(sat)
    if abs(contrast - 1) > 1e-3:
        im = ImageEnhance.Contrast(im).enhance(contrast)
    return im


# ---------------------------------------------------------------- the SZ switch's composite (numpy, float pictures)
def black_point(rgb, lift: float):
    """v' = (v - lift) x 255 / (255 - lift) per channel, clamped: the set's lifted blacks go down to the references'"""
    import numpy as np
    return np.clip((rgb - lift) * (255.0 / (255.0 - lift)), 0.0, 255.0)


LUMA = (0.299, 0.587, 0.114)


def _ramp(px, lo: float, hi: float):
    """0 at luma lo and under, 1 at hi and over, smooth in between; shape (h, w, 1)"""
    import numpy as np
    t = np.clip((px @ np.asarray(LUMA, np.float32) - lo) / max(1e-3, hi - lo), 0.0, 1.0)
    return (t * t * (3.0 - 2.0 * t))[..., None]


def contrast_sz(px, c: float, pivot: float, toe: tuple[float, float]):
    """contrast about a fixed pivot (not the frame's mean: no change from frame to frame) that leaves the darks alone"""
    import numpy as np
    if abs(c - 1) < 1e-3:
        return px
    return np.clip(px + (c - 1.0) * (px - pivot) * _ramp(px, toe[0], toe[1]), 0.0, 255.0)


def lift_sz(px, lift: float):
    """v' = lift + v x (255 - lift) / 255: black rises by `lift` levels, white stays"""
    return px if abs(lift) < 1e-3 else lift + px * ((255.0 - lift) / 255.0)


def sharpen_sz(im: Image.Image, sh: list[float], keep: tuple[float, float] | None) -> Image.Image:
    """UnsharpMask(radius, percent, threshold); with `keep`, what the mask takes away is weighted 0 to 1 between the
    two lumas, so the darks keep their level (the bright side of an edge rings as before)"""
    import numpy as np
    sharp = im.filter(ImageFilter.UnsharpMask(radius=sh[0], percent=int(sh[1]), threshold=int(sh[2])))
    if not keep:
        return sharp
    base = np.asarray(im, np.float32)
    d = np.asarray(sharp, np.float32) - base
    return _u8(base + np.where(d < 0, d * _ramp(base, keep[0], keep[1]), d))


def glow_of(im: Image.Image, k: float, start: int, radii: list[float]) -> Image.Image | None:
    """the glow picture of what is at or over `start` in a channel: the sum of Gaussians of `radii` px (at 1080 wide),
    times k; None when nothing is that bright"""
    hot = im.point(lambda v: 0 if v < start else int((v - start) * 255 / max(1, 255 - start)))
    if not hot.getbbox():
        return None
    s = im.size[0] / 1080
    glow = None
    for r in radii:
        g = hot.filter(ImageFilter.GaussianBlur(r * s))
        glow = g if glow is None else ImageChops.add(glow, g)
    return glow.point(lambda v: int(v * k))


def bloom_sz(im: Image.Image, k: float, start: int, radii: list[float]) -> Image.Image:
    """a small glow screened on what is nearly white-hot"""
    glow = glow_of(im, k, start, radii)
    return im if glow is None else ImageChops.screen(im, glow)


@lru_cache(maxsize=4)
def vignette_mask(w: int, h: int, k: float, start: float):
    """1 - k x max(0, r - start), r = the distance from the centre in half-diagonals (1 at the corners)"""
    import numpy as np
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.hypot(x + 0.5 - w / 2, y + 0.5 - h / 2) / (0.5 * (w * w + h * h) ** 0.5)
    return (1.0 - k * np.maximum(0.0, r - start))[..., None].astype(np.float32)


@lru_cache(maxsize=8)
def _numbered(folder: str, head: str, tail: str) -> dict[int, str]:
    """the folder's pictures <head><digits><tail> by their number, whatever the zero padding"""
    out: dict[int, str] = {}
    for name in os.listdir(folder) if os.path.isdir(folder) else []:
        mid = name[len(head):len(name) - len(tail)] if name.startswith(head) and name.endswith(tail) else ""
        if mid.isdigit():
            out[int(mid)] = os.path.join(folder, name)
    return out


def picture_path(folder: str, pattern: str, index: int) -> str:
    """the picture `index` of a Remotion sequence: the pattern's own name, else the same name with another zero
    padding (Remotion pads to the digits of the range it rendered, which differs from chunk to chunk)"""
    path = os.path.join(folder, pattern % index)
    if os.path.exists(path) or "%" not in pattern:
        return path
    head, _, rest = pattern.partition("%")
    return _numbered(folder, head, rest[rest.index("d") + 1:] if "d" in rest else "").get(index, path)


def people_mean(paths: list[str], size: tuple[int, int]):
    """(premultiplied rgb 0-255, alpha 0-1): the mean of the pictures in premultiplied alpha (one picture = itself)"""
    import numpy as np
    acc = np.zeros((size[1], size[0], 4), np.float32)
    for p in paths:
        if not os.path.exists(p):   # a missing layer frame once dropped every person and caption (video 22)
            raise SystemExit(f"missing layer frame {p}")
        im = Image.open(p).convert("RGBA")
        if im.size != size:
            im = im.resize(size, Image.LANCZOS)
        px = np.asarray(im, np.float32)
        al = px[..., 3:4] / 255.0
        acc[..., :3] += px[..., :3] * al
        acc[..., 3:4] += al
    acc /= len(paths)
    return acc[..., :3], acc[..., 3:4]


def _u8(px) -> Image.Image:
    import numpy as np
    return Image.fromarray(np.rint(np.clip(px, 0, 255)).astype(np.uint8))


def picture_sz(fr: int, a: argparse.Namespace, k: dict, layer_only: bool) -> Image.Image:
    """the finished picture of frame fr in the SZ order (the module's docstring)"""
    import numpy as np
    bp = os.path.join(a.set_dir, f"f{fr:05d}.jpg")
    if not os.path.exists(bp) and not layer_only:
        raise SystemExit(f"missing {bp}")
    bloom_k, at_all = float(k["bloom"]), k.get("bloom_at", "all") == "all"
    if k.get("bloom_at", "all") not in ("all", "set"):
        raise SystemExit(f"composite bloom_at must be 'all' or 'set', not {k['bloom_at']!r}")
    if os.path.exists(bp):
        px = black_point(np.asarray(Image.open(bp).convert("RGB"), np.float32), float(k.get("black", 0)))
        px = np.asarray(grade(_u8(px), k["sat"], 1.0), np.float32)
        bg = _u8(contrast_sz(px, float(k["contrast"]), float(k.get("contrast_pivot", 128)), tuple(k.get("contrast_toe", (12, 60)))))
        if bg.size != a.size:
            bg = bg.resize(a.size, Image.LANCZOS)
        if bloom_k > 0 and not at_all:
            bg = bloom_sz(bg, bloom_k, k["bloom_from"], k["bloom_radii"])
    else:
        bg = Image.new("RGB", a.size, PAPER)
    flat = np.asarray(bg, np.float32)                       # the set picture before the vignette
    out = flat
    if k["vignette"] > 0:
        out = flat * vignette_mask(a.size[0], a.size[1], float(k["vignette"]), float(k.get("vignette_from", 0.5)))
    pm = alpha = None
    if a.layer_dir:
        idx = [fr * a.sub + j for j in range(a.sub)] if a.sub > 0 else [fr]
        pm, alpha = people_mean([picture_path(a.layer_dir, a.layer_name, i) for i in idx], a.size)
        ink = float(k.get("people_lift", 0))
        if ink:   # the people's own black rises by `ink` levels (premultiplied: colour x (255 - ink) / 255 + ink x alpha)
            pm = pm * ((255.0 - ink) / 255.0) + ink * alpha
        out = pm + out * (1.0 - alpha)
    im = _u8(out)
    sp = os.path.join(a.set_dir, f"s{fr:05d}.png")
    if alpha is not None and os.path.exists(sp):
        snow = Image.open(sp).convert("RGBA")
        snow = snow.resize(im.size, Image.LANCZOS) if snow.size != im.size else snow
        im = snow_over(im, snow, _u8(alpha[..., 0] * 255), 0.0)
    if bloom_k > 0 and at_all:
        # what glows is read before the vignette (a sun near a corner still glows), from set and people together
        src = _u8(flat if pm is None else pm + flat * (1.0 - alpha))
        glow = glow_of(src, bloom_k, k["bloom_from"], k["bloom_radii"])
        if glow is not None:
            im = ImageChops.screen(im, glow)
    if float(k.get("lift", 0)):
        im = _u8(lift_sz(np.asarray(im, np.float32), float(k["lift"])))
    sh = k.get("sharpen")
    if sh and sh[1] > 0:
        im = sharpen_sz(im, sh, tuple(k["sharpen_keep"]) if k.get("sharpen_keep") else None)
    if a.captions:
        cp = picture_path(a.captions, a.captions_name, fr)
        if not os.path.exists(cp):
            raise SystemExit(f"missing captions frame {cp}")
        cap = Image.open(cp).convert("RGBA")
        cap = cap.resize(im.size, Image.LANCZOS) if cap.size != im.size else cap
        rgba = im.convert("RGBA")
        rgba.alpha_composite(cap)
        im = rgba.convert("RGB")
    return im


def one_sz(fr: int, a: argparse.Namespace, k: dict, layer_only: bool) -> None:
    picture_sz(fr, a, k, layer_only).save(os.path.join(a.out_dir, f"f{fr:05d}.jpg"), quality=93, subsampling=0)


def _job(job: tuple) -> int:
    fr, a, k, cam, layer_only, sz = job
    if sz:
        one_sz(fr, a, k, layer_only)
    else:
        one(fr, a, k, cam, layer_only)
    return fr


def one(fr: int, a: argparse.Namespace, k: dict, cam: dict, layer_only: bool) -> None:
    bp = os.path.join(a.set_dir, f"f{fr:05d}.jpg")
    if not os.path.exists(bp) and not layer_only:
        raise SystemExit(f"missing {bp}")
    bg = Image.open(bp).convert("RGB") if os.path.exists(bp) else Image.new("RGB", a.size, PAPER)
    bg = grade(bg, k["sat"], k["contrast"])
    if k["bloom"] > 0:
        bg = bloom(bg, k["bloom"], k["bloom_from"])
    wb = cam.get("blur", 0.0)
    if wb > 0.5:
        bg = whip(bg, wb)
    out = bg.convert("RGBA")
    layer = None
    if a.layer_dir:
        lp = os.path.join(a.layer_dir, a.layer_name % fr)
        if not os.path.exists(lp):   # a missing layer frame once dropped every person and caption (video 22)
            raise SystemExit(f"missing layer frame {lp}")
        layer = Image.open(lp).convert("RGBA")
        if layer.size != out.size:
            layer = layer.resize(out.size, Image.LANCZOS)
        out.alpha_composite(layer)
    out = out.convert("RGB")
    sp = os.path.join(a.set_dir, f"s{fr:05d}.png")
    if layer is not None and os.path.exists(sp):
        snow = Image.open(sp).convert("RGBA")
        snow = snow.resize(out.size, Image.LANCZOS) if snow.size != out.size else snow
        out = snow_over(out, snow, layer.getchannel("A"), wb)
    if k["vignette"] > 0:
        out = vignette(out, k["vignette"])
    out.save(os.path.join(a.out_dir, f"f{fr:05d}.jpg"), quality=93, subsampling=0)


def main(folder: str, argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("set_dir")
    ap.add_argument("layer_dir", help="the people layer's frames; '' = the set alone")
    ap.add_argument("out_dir")
    ap.add_argument("--layer-name", default="element-%03d.png")
    ap.add_argument("--frames", default="")
    ap.add_argument("--size", default="1080x1920")
    ap.add_argument("--sub", type=int, default=0, help="SZ: the layer dir holds K sub-frame pictures per frame (file index "
                    "frame x K + j, no captions); 0 = one picture per frame")
    ap.add_argument("--captions", default="", help="SZ: the folder of the captions-only pictures, laid on last, unsharpened")
    ap.add_argument("--captions-name", default="", help="the captions' file pattern (default: --layer-name)")
    ap.add_argument("--jobs", type=int, default=0, help="SZ: frames worked on at the same time (default: up to 4)")
    a = ap.parse_args(argv)
    a.size = tuple(int(v) for v in a.size.split("x"))
    a.captions_name = a.captions_name or a.layer_name
    cfg, take = load_set(folder), load_take(folder)
    k = cfg["composite"]
    if not cfg["sz"] and (a.sub or a.captions):
        raise SystemExit("--sub and --captions belong to the SZ switch's composite (SZ is 0)")
    if a.sub < 0:
        raise SystemExit("--sub must be 0 or more")
    places = frame_places(take, load_places(folder), cfg["place_key"])
    frames = [int(x) for x in a.frames.split(",")] if a.frames else list(range(take["total"]))
    os.makedirs(a.out_dir, exist_ok=True)
    if not cfg["sz"]:
        for fr in frames:
            one(fr, a, k, take["frames"][fr]["cam"], places[fr] == LAYER_ONLY_PLACE)
        print(f"composited {len(frames)} frames -> {a.out_dir}")
        return
    jobs = [(fr, a, k, None, places[fr] == LAYER_ONLY_PLACE, True) for fr in frames]
    n = a.jobs or min(4, os.cpu_count() or 1, len(jobs))
    if n > 1:
        # threads, not processes: Pillow and numpy let go of the lock while they work, and the set folder's shim
        # (composite.py runs main() at import) must not be imported again by a spawned worker
        from concurrent.futures import ThreadPoolExecutor
        with ThreadPoolExecutor(n) as pool:
            for _ in pool.map(_job, jobs):
                pass
    else:
        for job in jobs:
            _job(job)
    what = f"{a.sub} sub-frames" if a.sub else "1 picture"
    print(f"composited {len(frames)} frames (sz: {what} a frame, captions {'on top' if a.captions else 'none'}) -> {a.out_dir}")
