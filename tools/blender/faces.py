"""Face decals for the Blender cast: eyes, brows, mouth, moustache and glasses drawn as anti-aliased shapes (signed
distances in numpy) into an RGBA PNG per character and expression, models_src/blender/v20/faces/<who>_<expr>.png.

The head material projects the picture straight onto the front of the head (planar along -Y, see cast.py), so a
feature at (x, z) in -1..1 lands at (x R, z R) on the head. To change expression in an animation, swap the image of
the head material's 'face' node (all expressions of a character are made up front by make_all).

Expressions (EXPRESSIONS): smile, laugh, grin, shout, stern, pop, worried, pleased, cheer, neutral, gape, judge,
determined.
"""
from __future__ import annotations

import math
import os

import bpy
import numpy as np

SIZE = 1024
INK = (0.11, 0.075, 0.085)          # #1c1316-ish, in display values (the PNG is sRGB)
MOUTH = (0.33, 0.10, 0.12)
TONGUE = (0.80, 0.42, 0.45)
WHITE = (0.98, 0.97, 0.94)
EX, EZ = 0.27, 0.04                  # eye centre
BZ = 0.25                            # brow height
MZ = -0.33                           # mouth height


class Canvas:
    def __init__(self, size=SIZE):
        self.s = size
        self.px = 2.0 / size
        self.rgb = np.zeros((size, size, 3), np.float32)
        self.a = np.zeros((size, size), np.float32)
        c = (np.arange(size, dtype=np.float32) + 0.5) / size * 2 - 1
        self.X, self.Z = np.meshgrid(c, c)          # row 0 = bottom (Blender pixel order)

    def _box(self, lo_x, hi_x, lo_z, hi_z):
        f = lambda v: int(np.clip((v + 1) / 2 * self.s, 0, self.s))  # noqa: E731
        return slice(f(lo_z), f(hi_z) + 1), slice(f(lo_x), f(hi_x) + 1)

    def _put(self, sl, cov, color):
        if isinstance(color, str):
            h = color.lstrip('#')
            color = tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
        cov = np.clip(cov, 0, 1)
        col = np.array(color, np.float32)
        self.rgb[sl] = col * cov[..., None] + self.rgb[sl] * (1 - cov[..., None])
        self.a[sl] = cov + self.a[sl] * (1 - cov)

    def stroke(self, pts, width, color=INK):
        pts = np.array(pts, np.float32)
        m = width + 3 * self.px
        sl = self._box(pts[:, 0].min() - m, pts[:, 0].max() + m, pts[:, 1].min() - m, pts[:, 1].max() + m)
        X, Z = self.X[sl], self.Z[sl]
        d = np.full(X.shape, 1e9, np.float32)
        for (ax, az), (bx, bz) in zip(pts[:-1], pts[1:]):
            dx, dz = bx - ax, bz - az
            ll = dx * dx + dz * dz + 1e-12
            t = np.clip(((X - ax) * dx + (Z - az) * dz) / ll, 0, 1)
            d = np.minimum(d, np.hypot(X - ax - t * dx, Z - az - t * dz))
        self._put(sl, 0.5 - (d - width / 2) / self.px, color)

    def polygon(self, pts, color, outline=0.0, ocolor=INK):
        pts = np.array(pts, np.float32)
        m = 3 * self.px + outline
        sl = self._box(pts[:, 0].min() - m, pts[:, 0].max() + m, pts[:, 1].min() - m, pts[:, 1].max() + m)
        X, Z = self.X[sl], self.Z[sl]
        inside = np.zeros(X.shape, bool)
        d = np.full(X.shape, 1e9, np.float32)
        n = len(pts)
        for i in range(n):
            (ax, az), (bx, bz) = pts[i], pts[(i + 1) % n]
            cond = (az > Z) != (bz > Z)
            xc = ax + (Z - az) * (bx - ax) / (bz - az + 1e-12)
            inside ^= cond & (X < xc)
            dx, dz = bx - ax, bz - az
            t = np.clip(((X - ax) * dx + (Z - az) * dz) / (dx * dx + dz * dz + 1e-12), 0, 1)
            d = np.minimum(d, np.hypot(X - ax - t * dx, Z - az - t * dz))
        sd = np.where(inside, d, -d)
        self._put(sl, 0.5 + sd / self.px, color)
        if outline > 0:
            self._put(sl, 0.5 - (d - outline / 2) / self.px, ocolor)

    def ellipse(self, cx, cz, rx, rz, color=INK, outline=0.0, ocolor=INK):
        m = max(rx, rz) + outline + 3 * self.px
        sl = self._box(cx - m, cx + m, cz - m, cz + m)
        X, Z = self.X[sl], self.Z[sl]
        r = np.hypot((X - cx) / rx, (Z - cz) / rz)
        sd = (1 - r) * min(rx, rz)
        self._put(sl, 0.5 + sd / self.px, color)
        if outline > 0:
            self._put(sl, 0.5 - (np.abs(sd) - outline / 2) / self.px, ocolor)

    def save(self, path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        name = os.path.basename(path)
        img = bpy.data.images.get(name) or bpy.data.images.new(name, self.s, self.s, alpha=True)
        rgba = np.concatenate([self.rgb, self.a[..., None]], axis=2)
        # straight (not premultiplied) alpha for the PNG
        safe = np.maximum(self.a[..., None], 1e-6)
        rgba[..., :3] = np.where(self.a[..., None] > 0, self.rgb / safe, 0)
        img.pixels.foreach_set(rgba.ravel())
        img.filepath_raw = path
        img.file_format = 'PNG'
        img.save()
        return img


# ---------------------------------------------------------------- curve helpers (normalised face coords)
def arc(cx, cz, rx, rz, a0, a1, n=24):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
             cz + rz * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def quad(p0, p1, p2, n=20):
    out = []
    for i in range(n + 1):
        t = i / n
        out.append(((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
                    (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]))
    return out


# ---------------------------------------------------------------- features
def eyes_dots(c, size=1.0, dz=0.0, look=(0.0, 0.0)):
    for s in (-1, 1):
        c.ellipse(s * EX + look[0], EZ + dz + look[1], 0.052 * size, 0.072 * size)


def eyes_happy(c, dz=0.0):
    for s in (-1, 1):
        c.stroke(arc(s * EX, EZ - 0.03 + dz, 0.075, 0.07, 180, 0), 0.042)


def eyes_closed_calm(c):
    for s in (-1, 1):
        c.stroke(arc(s * EX, EZ + 0.03, 0.07, 0.045, 200, 340), 0.038)


def eyes_pop(c):
    for s in (-1, 1):
        c.ellipse(s * EX, EZ + 0.03, 0.12, 0.14, WHITE, outline=0.03)
        c.ellipse(s * (EX - 0.02), EZ + 0.02, 0.038, 0.048)


def brows(c, inner=0.0, outer=0.0, dz=0.0, width=0.046, length=0.13):
    """inner/outer raise the inner and outer ends (negative lowers them)."""
    for s in (-1, 1):
        x_in, x_out = s * (EX - length / 2 - 0.01), s * (EX + length / 2 + 0.01)
        p0 = (x_in, BZ + dz + inner)
        p2 = (x_out, BZ + dz + outer)
        mid = ((p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2 + 0.025)
        c.stroke(quad(p0, mid, p2, 10), width)


def mouth_curve(c, w=0.15, sag=0.07, dz=0.0, skew=0.0, width=0.042):
    c.stroke(quad((-w, MZ + dz + skew), (0, MZ + dz - sag), (w, MZ + dz - skew), 18), width)


def mouth_open_d(c, w=0.22, depth=0.22, dz=0.0, teeth=True, top_curve=0.03):
    top = quad((-w, MZ + 0.1 + dz), (0, MZ + 0.1 + dz - top_curve), (w, MZ + 0.1 + dz), 16)
    bot = arc(0, MZ + 0.1 + dz - top_curve / 2, w, depth, 0, -180, 28)
    poly = top + bot[1:-1]
    c.polygon(poly, MOUTH)
    c.ellipse(0, MZ + 0.1 + dz - depth * 0.72, w * 0.55, depth * 0.32, TONGUE)
    if teeth:
        tt = quad((-w * 0.82, MZ + 0.085 + dz), (0, MZ + 0.085 + dz - top_curve), (w * 0.82, MZ + 0.085 + dz), 12)
        c.stroke(tt, 0.05, WHITE)
    c.polygon(poly, MOUTH, outline=0.036)
    # redraw interior bits over the fill again (the outline pass refilled the mouth)
    c.ellipse(0, MZ + 0.1 + dz - depth * 0.72, w * 0.5, depth * 0.28, TONGUE)
    if teeth:
        c.stroke(tt, 0.045, WHITE)


def mouth_open_o(c, rx=0.1, rz=0.12, dz=0.0):
    c.ellipse(0, MZ + dz, rx, rz, MOUTH, outline=0.034)
    c.ellipse(0, MZ + dz - rz * 0.45, rx * 0.6, rz * 0.35, TONGUE)


def moustache(c, color, dz=0.0, big=1.0):
    for s in (-1, 1):
        pts = [(0.0, -0.13 + dz), (s * 0.06, -0.10 + dz), (s * 0.14 * big, -0.11 + dz), (s * 0.22 * big, -0.16 + dz),
               (s * 0.25 * big, -0.24 + dz), (s * 0.19 * big, -0.21 + dz), (s * 0.12 * big, -0.225 + dz),
               (s * 0.04, -0.205 + dz), (0.0, -0.19 + dz)]
        c.polygon(pts, color, outline=0.022)


def glasses(c):
    for s in (-1, 1):
        c.ellipse(s * EX, EZ, 0.105, 0.1, (1, 1, 1), outline=0.026)
        c.ellipse(s * EX, EZ, 0.045, 0.06)
    c.stroke([(-EX + 0.105, EZ + 0.02), (EX - 0.105, EZ + 0.02)], 0.026)


def draw(expr: str, look: dict) -> Canvas:
    c = Canvas()
    tache = look.get('mustache')
    tcol = look.get('tache_col', INK)
    if expr == 'smile':
        eyes_dots(c); brows(c, 0.0, -0.01); mouth_curve(c)
    elif expr == 'laugh':
        eyes_happy(c, 0.02); brows(c, 0.05, 0.02, 0.06); mouth_open_d(c)
    elif expr == 'grin':
        eyes_dots(c); brows(c, 0.04, -0.02, 0.02); mouth_curve(c, 0.17, 0.09, skew=-0.035)
    elif expr == 'shout':
        eyes_dots(c, 1.05, 0.02); brows(c, 0.06, 0.0, 0.07); mouth_open_o(c, 0.13, 0.15, -0.03)
    elif expr == 'stern':
        eyes_dots(c); brows(c, -0.06, 0.03, -0.01, 0.052); mouth_curve(c, 0.1, 0.0, width=0.04)
    elif expr == 'pop':
        eyes_pop(c); brows(c, 0.08, 0.06, 0.12); mouth_open_o(c, 0.06, 0.07)
    elif expr == 'worried':
        eyes_dots(c, 0.95); brows(c, 0.07, -0.04, 0.03)
        c.stroke([(-0.13 + 0.026 * i, MZ + (0.018 if i % 2 else -0.018)) for i in range(11)], 0.036)
    elif expr == 'pleased':
        eyes_closed_calm(c); brows(c, 0.03, 0.0, 0.03); mouth_curve(c, 0.13, 0.06)
    elif expr == 'cheer':
        eyes_happy(c); brows(c, 0.05, 0.02, 0.05); mouth_open_d(c, 0.17, 0.17, teeth=False)
    elif expr == 'neutral':
        eyes_dots(c); brows(c, 0.0, 0.0); mouth_curve(c, 0.08, 0.015, width=0.038)
    elif expr == 'gape':
        eyes_dots(c, 1.1, 0.03); brows(c, 0.08, 0.04, 0.09); mouth_open_o(c, 0.08, 0.15, -0.05)
    elif expr == 'judge':
        eyes_dots(c, 0.9); brows(c, -0.05, 0.02, -0.02, 0.055); mouth_curve(c, 0.1, -0.04, width=0.04)
    elif expr == 'determined':
        eyes_dots(c); brows(c, -0.03, 0.02); mouth_curve(c, 0.09, 0.03)
    else:
        raise ValueError(f'unknown expression {expr}')
    if tache:
        moustache(c, tcol, 0.0, look.get('tache_big', 1.0))
    if look.get('glasses'):
        glasses(c)
    return c


EXPRESSIONS = ('smile', 'laugh', 'grin', 'shout', 'stern', 'pop', 'worried', 'pleased', 'cheer', 'neutral', 'gape',
               'judge', 'determined')


def face_image(who: str, expr: str, look: dict, out_dir: str):
    """Load the face picture if it is on disk, else draw it."""
    path = os.path.join(out_dir, f'{who}_{expr}.png')
    name = os.path.basename(path)
    if name in bpy.data.images:
        return bpy.data.images[name]
    if os.path.isfile(path):
        img = bpy.data.images.load(path)
    else:
        img = draw(expr, look).save(path)
    img.colorspace_settings.name = 'sRGB'
    img.alpha_mode = 'STRAIGHT'
    return img
