"""The painted day sky (doc 29 Part 4 recipe) as one equirectangular picture, models_src/blender/v20/sky_day.jpg.

Deep blue gradient falling to a pale horizon, 16 soft cartoon clouds in three tones (cream lit tops, beige-grey
middles, cool blue-grey bases), no outline, no two alike, smaller, flatter and paler toward the horizon. The sun is
not painted: the world shader adds the sun disc and glow where the beat's sun direction points (scene_look.py).

Run alone to repaint:  blender -b --factory-startup -P tools/blender/sky.py
"""
from __future__ import annotations

import math
import os
import random
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402

W, H = 4096, 2048
SEED = 20


def hexf(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


# elevation (deg) -> colour
GRADIENT = [(-90, '#9fb7c6'), (-2, '#a9c0cc'), (0, '#c7d5da'), (1.5, '#a9c8e2'), (6, '#8fb8dc'), (16, '#6e9bcb'),
            (30, '#4f77a6'), (48, '#3d6394'), (90, '#2f5383')]
LIT, MID, SHADE = hexf('#e8e0cc'), hexf('#c9c2b2'), hexf('#93a3b6')


def gradient(el):
    els = np.array([g[0] for g in GRADIENT], np.float32)
    cols = np.stack([hexf(g[1]) for g in GRADIENT])
    out = np.empty(el.shape + (3,), np.float32)
    for k in range(3):
        out[..., k] = np.interp(el, els, cols[:, k])
    return out


def box_blur(a, r):
    if r < 1:
        return a
    for axis in (0, 1):
        c = np.cumsum(np.pad(a, [(r + 1, r) if i == axis else (0, 0) for i in range(a.ndim)], mode='edge'),
                      axis=axis)
        n = a.shape[axis]
        hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
        lo = np.take(c, np.arange(0, n), axis=axis)
        a = (hi - lo) / (2 * r + 1)
    return a


def cloud(rng, w, h, sun_dx):
    """One cloud in its own w x h canvas: returns (rgb, alpha). sun_dx = -1 lit from the left, +1 from the right."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    base = h * 0.78
    circles = []
    k = rng.randint(4, 7)
    for i in range(k):
        cx = w * (0.18 + 0.64 * (i + rng.uniform(-0.3, 0.3)) / (k - 1))
        r = h * rng.uniform(0.22, 0.42) * (1.15 - abs(cx / w - 0.5))
        circles.append((cx, base - r * rng.uniform(0.35, 0.8), r))
    wisps = []
    for j in range(rng.randint(1, 2)):
        ex = w * (0.88 if sun_dx < 0 else 0.12) + rng.uniform(-0.05, 0.05) * w
        wisps.append((ex, base - h * 0.06 * (j + 1), w * rng.uniform(0.12, 0.2), h * 0.05))

    def mask(dx=0.0, dy=0.0, shrink=1.0):
        m = np.zeros((h, w), bool)
        for cx, cy, r in circles:
            m |= (xx - cx - dx * r) ** 2 + (yy - cy - dy * r) ** 2 < (r * shrink) ** 2
        for ex, ey, rx, ry in wisps:
            m |= ((xx - ex) / rx) ** 2 + ((yy - ey) / ry) ** 2 < 1
        return m & (yy < base + h * 0.03)
    sil = mask()
    mid = mask(sun_dx * 0.08, -0.08)
    lit = mask(sun_dx * 0.18, -0.2, 0.9)
    rgb = np.where(sil[..., None], SHADE, 0.0)
    rgb = np.where((sil & mid)[..., None], MID, rgb)
    rgb = np.where((sil & lit)[..., None], LIT, rgb)
    a = sil.astype(np.float32)
    rad = max(2, int(h * 0.02))
    rgb = box_blur(box_blur(rgb * a[..., None], rad), rad)
    a = box_blur(box_blur(a, rad), rad)
    rgb = np.where(a[..., None] > 1e-4, rgb / np.maximum(a[..., None], 1e-4), 0)
    return rgb, a


def paint(path, seed=SEED, sun_az=200.0):
    rng = random.Random(seed)
    v = (np.arange(H, dtype=np.float32) + 0.5) / H * 180 - 90           # row 0 = bottom
    el = np.repeat(v[:, None], W, axis=1)
    img = gradient(el)
    # three bands: big high clouds, medium, small flat rows near the horizon
    bands = [(3, (20, 34), (26, 40), (0.32, 0.42)), (8, (9, 18), (10, 16), (0.3, 0.36)),
             (14, (2.2, 6.5), (3, 7), (0.16, 0.24))]
    for count, (e0, e1), (wd0, wd1), (asp0, asp1) in bands:
        for i in range(count):
            az = (360 * (i + rng.uniform(-0.35, 0.35)) / count + rng.uniform(0, 30)) % 360
            e = rng.uniform(e0, e1)
            wdeg = rng.uniform(wd0, wd1) * (0.9 + 0.2 * rng.random())
            wpx = int(wdeg / 360 * W / max(0.4, math.cos(math.radians(e))))
            hpx = max(12, int(wpx * rng.uniform(asp0, asp1) * math.cos(math.radians(e))))
            d = ((az - sun_az + 180) % 360) - 180
            rgb, a = cloud(rng, wpx, hpx, -1.0 if d > 0 else 1.0)
            pale = min(1.0, max(0.0, (14 - e) / 14)) * 0.35
            rgb = rgb * (1 - pale) + np.array([0.80, 0.85, 0.88], np.float32) * pale
            x0 = int(az / 360 * W) - wpx // 2
            y_base = int((e + 90) / 180 * H)
            y0 = y_base - int(hpx * 0.22)
            rows = np.arange(hpx)[::-1] + y0          # canvas row 0 is the top of the cloud
            cols = (np.arange(wpx) + x0) % W
            ok = (rows >= 0) & (rows < H)
            rr, cc = np.meshgrid(rows[ok], cols, indexing='ij')
            aa = a[ok][..., None] * 0.97
            img[rr, cc] = rgb[ok] * aa + img[rr, cc] * (1 - aa)
    img = np.clip(img, 0, 1)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im = bpy.data.images.new(os.path.basename(path), W, H, alpha=False)
    im.pixels.foreach_set(np.concatenate([img, np.ones((H, W, 1), np.float32)], axis=2).ravel())
    im.filepath_raw = path
    im.file_format = 'JPEG'
    bpy.context.scene.render.image_settings.quality = 92
    im.save()
    return path


SKY_PATH = os.path.join(C.SRC_DIR, 'v20', 'sky_day.jpg')

if __name__ == '__main__':
    print(paint(SKY_PATH))
