"""Video 23: the shore's dressing that is modelled in code: deck chairs, windbreaks, lobster pots, a net
drying on poles, an anchor, a lifebuoy on its stand, a sandcastle with bucket and spade, a picnic hamper on a rug, a
pair of oars, the tide mark's seaweed and driftwood, bunting between the promenade lamps.

Where each piece stands: shore23.json (one line per piece: id, kind, x, z, yaw). set.py builds the library and Meshy
pieces of that list; this file the kinds in BUILDERS. Each piece is built in its own frame (origin on the sand, y up,
+z its front) under a group named by its id, one object per material. No image maps (stripes are cloth strips).
FOOT gives every kind's footprint radius and height (m) for the lane check and the note.
"""
from __future__ import annotations

import math
from collections import defaultdict

from mathutils import Matrix

from bsk import mats, th

from geo23 import Part, ground_y, scallop, xf

TAU = math.tau
STRIPE = [("red", "cream"), ("blue", "cream"), ("yellow", "cream"), ("teal", "cream")]
BEVEL = {"beech": 0.005, "dark": 0.006, "drift": 0.006, "post": 0.01, "wicker": 0.015, "buoy_board": 0.008, "sand": 0.0}
# kind -> (footprint radius, height), metres
FOOT = {"deck_chair": (0.65, 0.98), "windbreak": (1.4, 1.25), "lobster_pot": (0.4, 0.36), "net_rack": (1.7, 2.0),
        "anchor": (0.6, 0.48), "lifebuoy": (0.45, 1.8), "sandcastle": (0.95, 0.5), "hamper": (0.95, 0.42), "oars": (1.4, 0.08), "towel": (1.05, 0.15), "net": (1.3, 0.11)}


def materials() -> dict:
    p, m = mats.plain, mats.metal
    return {
        "red": p("cloth_shore_red", "#9c2c2c", rough=0.85, vary=0.1, scale=14.0),
        "cream": p("cloth_shore_cream", "#efe3c6", rough=0.85, vary=0.08, scale=14.0),
        "blue": p("cloth_shore_blue", "#3f6f9a", rough=0.85, vary=0.1, scale=14.0),
        "yellow": p("cloth_shore_yellow", "#e2b93a", rough=0.85, vary=0.1, scale=14.0),
        "teal": p("cloth_shore_teal", "#2fa7a0", rough=0.85, vary=0.1, scale=14.0),
        "beech": p("wood_shore_beech", "#b48a56", rough=0.6, vary=0.14, scale=8.0),
        "dark": p("wood_shore_dark", "#5a3d28", rough=0.7, vary=0.16, scale=8.0),
        "drift": p("wood_shore_driftwood", "#b9ae9c", rough=0.85, vary=0.18, scale=9.0),
        "post": p("paint_shore_white_post", "#efe9da", rough=0.55, vary=0.08, scale=8.0),
        "iron": m("iron_shore_anchor", "#474c55", rough=0.4),
        "net": p("rope_shore_net", "#70553a", rough=0.9, vary=0.15, scale=20.0),
        "cork": p("cork_shore_float", "#c98f52", rough=0.8, vary=0.12, scale=20.0),
        "buoy_white": p("paint_shore_buoy_white", "#f4f0e4", rough=0.45, vary=0.05, scale=10.0),
        "buoy_red": p("paint_shore_buoy_red", "#b9302c", rough=0.45, vary=0.06, scale=10.0),
        "buoy_board": p("paint_shore_buoy_board", "#2f6f8a", rough=0.5, vary=0.08, scale=8.0),
        "sand": p("stone_shore_castle_sand", "#c9a970", rough=0.9, vary=0.14, scale=30.0),
        "wicker": p("wicker_shore_hamper", "#b58a4c", rough=0.75, vary=0.2, scale=40.0),
        "weed": p("plant_shore_seaweed", "#4c5a2c", rough=0.5, vary=0.25, scale=25.0),
        "kelp": p("plant_shore_kelp", "#6a4628", rough=0.45, vary=0.25, scale=25.0),
        "shell": p("stone_shore_shell", "#efe2cf", rough=0.5, vary=0.1, scale=30.0),
        "glass": p("glass_shore_bottle", "#2f5a3c", rough=0.15, vary=0.05, scale=10.0),
    }


class Bag:
    """the parts of one piece, one per material"""

    def __init__(self) -> None:
        self.parts: dict[str, Part] = defaultdict(Part)

    def __getitem__(self, key: str) -> Part:
        return self.parts[key]

    def finish(self, name: str, parent, M: dict) -> list:
        return [part.finish(f"{name}_{key}", parent, M[key], bevel=BEVEL.get(key, 0.0)) for key, part in self.parts.items()]


# ---------------------------------------------------------------- the pieces
def deck_chair(B: Bag, v: int = 0) -> None:
    """a folding deck chair, its striped sling sagging between the top bar and the front bar; it faces +z"""
    a, b = STRIPE[v % len(STRIPE)]
    w = B["beech"]
    for sx in (-1, 1):
        w.beam((sx * 0.29, 0.02, 0.56), (sx * 0.29, 0.97, -0.50), 0.03, 0.045)     # the long frame, front foot to top
        w.beam((sx * 0.25, 0.02, -0.44), (sx * 0.25, 0.45, 0.50), 0.03, 0.045)     # the seat frame, back foot to front bar
        w.beam((sx * 0.325, 0.02, -0.66), (sx * 0.325, 0.70, -0.20), 0.025, 0.04)  # the prop
    for y, z, hw in ((0.97, -0.50, 0.31), (0.45, 0.50, 0.27), (0.03, 0.56, 0.31), (0.03, -0.44, 0.27), (0.03, -0.66, 0.34)):
        w.rod((-hw, y, z), (hw, y, z), 0.016, segs=8)
    line = [(-0.49, 0.955), (-0.33, 0.67), (-0.12, 0.38), (0.10, 0.26), (0.31, 0.31), (0.49, 0.44)]   # the sling (z, y)
    n, sw = 5, 0.46 / 5
    for i in range(n):
        x = -0.23 + (i + 0.5) * sw
        for (z0, y0), (z1, y1) in zip(line, line[1:]):
            B[a if i % 2 == 0 else b].beam((x, y0, z0), (x, y1, z1), sw, 0.012)


def windbreak(B: Bag, v: int = 0) -> None:
    """a striped canvas windbreak on four poles, standing in a shallow zigzag along x"""
    a, b = STRIPE[v % len(STRIPE)]
    xs = [-1.29, -0.43, 0.43, 1.29]
    zs = [0.10, -0.10, 0.10, -0.10]
    for x, z in zip(xs, zs):
        B["beech"].rod((x, -0.02, z), (x, 1.2, z), 0.022, segs=8)
        B["beech"].rod((x, 1.2, z), (x, 1.26, z), 0.022, 0.004, segs=8)
    k = 0
    for (x0, z0), (x1, z1) in zip(zip(xs, zs), zip(xs[1:], zs[1:])):
        for j in range(4):
            p0 = (x0 + (x1 - x0) * j / 4, 0.60, z0 + (z1 - z0) * j / 4)
            p1 = (x0 + (x1 - x0) * (j + 1) / 4, 0.60, z0 + (z1 - z0) * (j + 1) / 4)
            B[a if k % 2 == 0 else b].beam(p0, p1, 0.014, 0.94)
            k += 1


def lobster_pot(B: Bag, v: int = 0) -> None:
    """a D-shaped lobster pot: a slatted base, four bent hoops, laths along them, a cork float on its line"""
    d, t = B["drift"], B["dark"]
    for z in (-0.2, -0.1, 0.0, 0.1, 0.2):
        d.box((0, 0.012, z), (0.62, 0.016, 0.055))
    for x in (-0.3, -0.1, 0.1, 0.3):
        t.arc(0.23, 0.011, 0.0, math.pi, xf((x, 0.02, 0), (0, math.pi / 2, 0)), n=8, segs=5)
        d.box((x, 0.026, 0), (0.03, 0.014, 0.47))
    for k in range(7):
        ang = math.pi * (k + 0.5) / 7
        d.box((0, 0.02 + 0.238 * math.sin(ang), 0.238 * math.cos(ang)), (0.64, 0.008, 0.034), (-(ang - math.pi / 2), 0, 0))
    B["cork"].ball((0.42, 0.045, 0.16), 0.045, (1.3, 0.9, 1.0), segs=10)
    B["net"].rod((0.31, 0.12, 0.12), (0.41, 0.05, 0.16), 0.007, segs=5)


def net_rack(B: Bag, v: int = 0) -> None:
    """a fishing net hung to dry on a rail between three poles (3.2 m along x, 2 m high), cork floats on its head
    rope, lead weights along its foot"""
    for x, lean in ((-1.5, -0.03), (0.0, 0.02), (1.5, 0.03)):
        B["drift"].rod((x - lean, -0.2, 0.0), (x + lean, 2.0, 0.0), 0.04, 0.032, segs=8)
    B["drift"].rod((-1.68, 1.9, 0.045), (1.68, 1.9, 0.045), 0.03, segs=8)
    x0, x1, y0, y1, step, z = -1.42, 1.42, 0.34, 1.87, 0.22, 0.07
    c = x0 + y0 - (x1 - x0)
    while c < x1 + y1:                       # the net's two sets of diagonals, clipped to its rectangle
        for sgn in (1, -1):
            pts = []
            for x in (x0, x1):
                y = (c - x) if sgn > 0 else (c - (x0 + x1 - x))
                if y0 <= y <= y1:
                    pts.append((x, y))
            for y in (y0, y1):
                x = (c - y) if sgn > 0 else (x0 + x1 - (c - y))
                if x0 < x < x1:
                    pts.append((x, y))
            if len(pts) >= 2:
                (xa, ya), (xb, yb) = pts[0], pts[-1]
                if math.hypot(xb - xa, yb - ya) > 0.05:
                    B["net"].beam((xa, ya, z + 0.004 * sgn), (xb, yb, z + 0.004 * sgn), 0.009, 0.009)
        c += step
    B["net"].rod((x0, y1, z), (x1, y1, z), 0.012, segs=6)
    for k in range(14):                      # lead weights along its free foot
        B["iron"].ball((x0 + 0.1 + k * 0.205, y0 - 0.02, z), 0.022, (1.0, 1.5, 1.0), segs=6)
    for k in range(10):
        B["cork"].ball((x0 + 0.14 + k * 0.29, y1, z + 0.012), 0.04, (1.25, 0.85, 0.85), segs=8)


def anchor(B: Bag, v: int = 0) -> None:
    """an old iron anchor lying on the sand, at rest on one fluke and one end of its stock (shank along x)"""
    s, phi = 0.85, math.radians(48.7)
    low = 0.375 * math.cos(phi) + 0.04
    at = xf((0, low * s, 0), (phi, 0, 0)) @ Matrix.Diagonal((s, s, s, 1.0))
    i = B["iron"]
    i.at = at
    i.rod((-0.55, 0, 0), (0.55, 0, 0), 0.04, 0.03, segs=10)
    i.arc(0.07, 0.014, 0, TAU, xf((0.62, 0, 0)), n=12, segs=6)
    i.rod((0.40, 0, -0.375), (0.40, 0, 0.375), 0.026, segs=8)                    # the stock, square to the arms
    for sz in (-1, 1):
        i.ball((0.40, 0, sz * 0.375), 0.04, segs=8)
    i.arc(0.36, 0.036, math.radians(112), math.radians(248), xf((-0.19, 0, 0)), n=10, segs=8)   # the arms (in the xy plane)
    for sy in (-1, 1):
        ang = math.radians(180 - sy * 68)
        tip = (-0.19 + 0.36 * math.cos(ang), 0.36 * math.sin(ang), 0.0)
        i.prism([(0.16, 0.0), (-0.05, 0.075), (-0.05, -0.075)], 0.02, xf(tip, (0, 0, ang - sy * math.pi / 2)) @ xf((0, 0, 0), (math.pi / 2, 0, 0)))
    i.at = Matrix.Identity(4)


def lifebuoy(B: Bag, v: int = 0) -> None:
    """a lifebuoy on its stand: a white post with a pointed cap, a painted back board, the red-and-white ring on a
    peg, a coil of line under it. It faces +z"""
    B["post"].box((0, 0.86, 0), (0.1, 1.72, 0.1))
    B["post"].box((0, 0.05, 0), (0.2, 0.1, 0.2))
    B["post"].lathe([(0.0, 0.085), (0.03, 0.085), (0.11, 0.0)], (0, 1.72, 0), 4, (0, math.pi / 4, 0))
    B["buoy_board"].box((0, 1.25, 0.065), (0.78, 0.78, 0.03))
    ring = xf((0, 1.25, 0.14))
    B["buoy_white"].arc(0.27, 0.058, 0, TAU, ring, n=28, segs=10)
    for k in range(4):
        a0 = math.pi / 4 + k * math.pi / 2
        B["buoy_red"].arc(0.27, 0.062, a0 - 0.26, a0 + 0.26, ring, n=5, segs=10)
    B["net"].arc(0.11, 0.014, 0, TAU, xf((0, 0.74, 0.085)), n=14, segs=5)
    B["net"].arc(0.09, 0.014, 0, TAU, xf((0.01, 0.735, 0.105)), n=14, segs=5)
    B["dark"].rod((0, 0.83, 0.05), (0, 0.85, 0.13), 0.012, segs=6)
    B["dark"].rod((0, 1.50, 0.08), (0, 1.52, 0.20), 0.012, segs=6)


def sandcastle(B: Bag, v: int = 0) -> None:
    """a sandcastle (a keep, four bucket towers, walls, a paper flag) with a tin bucket, a wooden spade stuck in the
    sand and two sand pies"""
    s = B["sand"]
    s.lathe([(0.0, 0.62), (0.05, 0.56), (0.10, 0.5), (0.10, 0.0)], segs=20)
    s.lathe([(0.10, 0.21), (0.30, 0.18), (0.30, 0.2), (0.34, 0.2), (0.34, 0.0)], segs=14)
    for k in range(6):
        ang = TAU * k / 6
        s.box((0.17 * math.cos(ang), 0.36, 0.17 * math.sin(ang)), (0.07, 0.05, 0.07), (0, -ang, 0))
    for k in range(4):
        ang = TAU * (k + 0.5) / 4
        c = (0.4 * math.cos(ang), 0.0, 0.4 * math.sin(ang))
        s.lathe([(0.10, 0.125), (0.33, 0.1), (0.33, 0.0)], c, 12)
        nxt = TAU * (k + 1.5) / 4
        s.beam((c[0], 0.18, c[2]), (0.4 * math.cos(nxt), 0.18, 0.4 * math.sin(nxt)), 0.08, 0.17)
    for c in ((0.95, 0.0, -0.35), (0.72, 0.0, -0.62)):
        s.lathe([(0.0, 0.13), (0.17, 0.1), (0.17, 0.0)], c, 12)
    B["dark"].rod((0, 0.34, 0), (0, 0.5, 0), 0.006, segs=5)
    B["red"].prism([(0.0, 0.0), (0.15, -0.045), (0.0, -0.09)], 0.004, xf((0.004, 0.5, 0)))
    # the tin bucket (red, a wire handle laid back) and the spade
    B["buoy_red"].lathe([(0.0, 0.0), (0.0, 0.085), (0.2, 0.12), (0.2, 0.108), (0.012, 0.075), (0.012, 0.0)], (0.78, 0.0, 0.3), 16)
    B["sand"].lathe([(0.15, 0.0), (0.15, 0.1)], (0.78, 0.0, 0.3), 12)
    B["iron"].arc(0.115, 0.005, 0.25, math.pi - 0.25, xf((0.78, 0.19, 0.3), (-0.9, 0.5, 0)), n=8, segs=4)
    B["beech"].rod((-0.62, 0.1, 0.3), (-0.5, 0.52, 0.2), 0.014, segs=6)
    B["beech"].rod((-0.56, 0.52, 0.2), (-0.44, 0.52, 0.2), 0.013, segs=6)
    B["iron"].beam((-0.655, -0.02, 0.33), (-0.615, 0.12, 0.296), 0.11, 0.008)


def hamper(B: Bag, v: int = 0) -> None:
    """a wicker picnic hamper on a striped rug, a bottle and two tin mugs beside it"""
    a, b = STRIPE[(v + 1) % len(STRIPE)]
    for i in range(8):
        B[a if i % 2 == 0 else b].box((-0.7 + (i + 0.5) * 0.175, 0.008 + 0.002 * (i % 2), 0), (0.175, 0.012, 1.1))
    w = B["wicker"]
    w.at = xf((-0.2, 0.014, -0.1), (0, 0.3, 0))
    w.box((0, 0.14, 0), (0.52, 0.28, 0.32))
    w.box((0, 0.30, 0), (0.55, 0.04, 0.35))
    w.at = Matrix.Identity(4)
    d = B["dark"]
    d.at = xf((-0.2, 0.014, -0.1), (0, 0.3, 0))
    for x in (-0.14, 0.14):
        d.box((x, 0.2, 0.163), (0.03, 0.2, 0.008))
    d.arc(0.1, 0.01, 0, math.pi, xf((0, 0.32, 0)), n=8, segs=5)
    d.at = Matrix.Identity(4)
    B["glass"].lathe([(0.0, 0.0), (0.0, 0.038), (0.15, 0.038), (0.19, 0.016), (0.25, 0.014), (0.25, 0.0)], (0.32, 0.02, 0.18), 12)
    for c in ((0.42, 0.02, -0.05), (0.25, 0.02, -0.2)):
        B["iron"].lathe([(0.0, 0.0), (0.0, 0.035), (0.075, 0.04), (0.075, 0.034), (0.008, 0.03), (0.008, 0.0)], c, 12)


def oars(B: Bag, v: int = 0) -> None:
    """a pair of oars laid on the sand, crossed a little (along z)"""
    for x, turn in ((-0.14, 0.07), (0.16, -0.05)):
        p = B["beech"]
        p.at = xf((x, 0.03, 0), (0, turn, 0))
        p.rod((0, 0, 1.25), (0, 0, -0.75), 0.024, 0.02, segs=8)
        p.rod((0, 0, 1.25), (0, 0, 1.4), 0.018, segs=8)
        p.box((0, -0.004, -1.05), (0.13, 0.018, 0.62))
        p.at = Matrix.Identity(4)
        B["dark"].at = xf((x, 0.03, 0), (0, turn, 0))
        B["dark"].rod((0, 0, 0.5), (0, 0, 0.62), 0.03, segs=8)        # the leather collar
        B["dark"].at = Matrix.Identity(4)


def towel(B: Bag, v: int = 0) -> None:
    """a striped beach towel laid on the sand (along z), a rolled towel at its head and a straw sun hat on it
    (fix round 3: flat colour for the sand in front of the lenses, nothing taller than 0.14 m)"""
    a, b = STRIPE[v % len(STRIPE)]
    for i in range(6):
        B[a if i % 2 == 0 else b].box((-0.45 + (i + 0.5) * 0.15, 0.008 + 0.002 * (i % 2), 0), (0.15, 0.012, 1.9))
    B[b].rod((-0.36, 0.075, -0.82), (0.36, 0.075, -0.82), 0.07, segs=12)
    B[a].rod((-0.37, 0.075, -0.82), (-0.30, 0.075, -0.82), 0.072, segs=12)
    B[a].rod((0.30, 0.075, -0.82), (0.37, 0.075, -0.82), 0.072, segs=12)
    B["cream"].lathe([(0.0, 0.0), (0.0, 0.19), (0.012, 0.19), (0.016, 0.09), (0.09, 0.078), (0.1, 0.0)], (0.12, 0.016, 0.35), 16)
    B["red"].lathe([(0.02, 0.092), (0.045, 0.088)], (0.12, 0.016, 0.35), 16)


def net(B: Bag, v: int = 0) -> None:
    """a fishing net spread flat on the sand to dry, cork floats along its seaward edge (fix round 3)"""
    n = B["net"]
    for i in range(12):
        x = -1.1 + i * 0.2
        n.rod((x, 0.02, -0.7), (x + 0.05 * math.sin(i * 1.7), 0.02, 0.7), 0.008, segs=5)
    for j in range(8):
        z = -0.7 + j * 0.2
        n.rod((-1.1, 0.024, z), (1.1, 0.024, z + 0.04 * math.cos(j * 1.3)), 0.008, segs=5)
    for k in range(7):
        B["cork"].ball((-1.08 + k * 0.36, 0.05, 0.74), 0.055, (1, 0.7, 1), segs=10)


BUILDERS = {"deck_chair": deck_chair, "windbreak": windbreak, "lobster_pot": lobster_pot, "net_rack": net_rack, "anchor": anchor,
            "lifebuoy": lifebuoy, "sandcastle": sandcastle, "hamper": hamper, "oars": oars, "towel": towel, "net": net}


# ---------------------------------------------------------------- the lines that follow the place
def wrack(T, M: dict, spec: dict) -> list:
    """the tide mark: clumps of seaweed, kelp, shells and bleached driftwood along z = spec.z (a slow wave), from
    spec.x0 to spec.x1, nothing within spec.skip [[x0, x1], ...]. Everything under 0.15 m."""
    B, rnd = Bag(), th.js_rnd
    x, i = float(spec["x0"]), 0
    skip = [tuple(s) for s in spec.get("skip", [])]
    while x < float(spec["x1"]):
        i += 1
        step = 0.75 + 0.9 * rnd(i)
        x += step
        if any(a <= x <= b for a, b in skip):
            continue
        z = float(spec["z"]) + 0.28 * math.sin(x * 0.37) + 0.22 * (rnd(i + 50) - 0.5)
        gy = ground_y                                          # every point lies on the sand at its own place (the bank slopes)
        if i % 5 == 0:                                         # a piece of driftwood, a stub on it
            ln, r, yaw = 0.6 + 0.9 * rnd(i + 7), 0.035 + 0.03 * rnd(i + 9), TAU * rnd(i + 11)
            d = (math.cos(yaw) * ln / 2, math.sin(yaw) * ln / 2)
            B["drift"].rod((x - d[0], gy(z - d[1]) + r * 0.8, z - d[1]), (x + d[0], gy(z + d[1]) + r * 0.8, z + d[1]), r, r * 0.7, segs=7)
            B["drift"].rod((x, gy(z) + r * 0.8, z), (x - d[1] * 0.3, gy(z) + r * 2.2, z + d[0] * 0.3), r * 0.55, r * 0.35, segs=6)
            continue
        key = "kelp" if i % 3 == 0 else "weed"
        for k in range(3 + i % 2):                            # a clump: a few flat lobes, then fronds trailing from it
            r = 0.09 + 0.09 * rnd(i * 13 + k)
            cx, cz = x + 0.2 * (rnd(i * 23 + k) - 0.5), z + 0.2 * (rnd(i * 29 + k) - 0.5)
            B[key].ball((cx, gy(cz) + 0.004 + 0.004 * k, cz), r, (1.0 + 0.6 * rnd(i * 7 + k), 0.2, 0.7 + 0.4 * rnd(i * 11 + k)), segs=8)
        for k in range(5):                                    # fronds: three short bends each, thin
            yaw, w = TAU * rnd(i * 17 + k), 0.018 + 0.02 * rnd(i * 19 + k)
            px, pz = x, z
            for j in range(3):
                ln = 0.11 + 0.1 * rnd(i * 37 + k * 5 + j)
                yaw += 0.9 * (rnd(i * 41 + k * 5 + j) - 0.5)
                qx, qz = px + ln * math.cos(yaw), pz + ln * math.sin(yaw)
                B[key].beam((px, gy(pz) + 0.01 + 0.002 * k, pz), (qx, gy(qz) + 0.01 + 0.002 * k, qz), w * (1 - 0.22 * j), 0.006)
                px, pz = qx, qz
        if key == "kelp":
            B["kelp"].ball((x + 0.1, gy(z - 0.05) + 0.025, z - 0.05), 0.045, (1.2, 0.6, 1.0), segs=8)
        if i % 2 == 0:
            sx, sz = x + 0.3 * (rnd(i + 3) - 0.5), z + 0.36 * (rnd(i + 5) - 0.5)
            B["shell"].ball((sx, gy(sz) + 0.01, sz), 0.035, (1.0, 0.4, 0.8), segs=8)
    g = th.group(spec.get("id", "wrack_line"), T)
    return B.finish(spec.get("id", "wrack_line"), g, M)


def bunting(T, M: dict, spec: dict) -> list:
    """strings of little flags between the promenade lamps: spec.posts [[x, y, z], ...], one string per pair, each
    sagging spec.sag"""
    B = Bag()
    cols = ["red", "cream", "yellow", "teal", "blue"]
    posts, sag, k = spec["posts"], float(spec.get("sag", 0.55)), 0
    for a, b in zip(posts, posts[1:]):
        n = max(8, int(math.dist(a, b) / 0.42))
        pts = [(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u) for u in (j / n for j in range(n + 1))]
        for p, q in zip(pts, pts[1:]):
            B["net"].rod(p, q, 0.008, segs=5)
            mid = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.006, (p[2] + q[2]) / 2)
            yaw = math.atan2(-(q[2] - p[2]), q[0] - p[0])
            B[cols[k % len(cols)]].prism([(-0.13, 0.0), (0.0, -0.34), (0.13, 0.0)], 0.008, xf(mid, (0, yaw, 0)))
            k += 1
    g = th.group(spec.get("id", "bunting"), T)
    return B.finish(spec.get("id", "bunting"), g, M)


LINES = {"wrack": wrack, "bunting": bunting}


BANK_Z0, BANK_TILT = 2.0, math.atan(0.15)        # the bank: seaward of z 2 the sand falls 0.15 a metre (geo23.ground_y)
LYING = {"lobster_pot", "anchor", "oars", "deck_chair", "sandcastle", "hamper", "towel", "net"}   # pieces that lie on the sand (posts stand upright)


def build(T, items: list[dict]) -> dict:
    """every code-built piece of shore23.json under T; returns {id: group}. Pieces of other kinds (lib, meshy) are
    left to set.py"""
    M = materials()
    out = {}
    for it in items:
        kind = it["kind"]
        if kind in LINES:
            LINES[kind](T, M, it)
            continue
        if kind not in BUILDERS:
            continue
        x, z, yaw = float(it["x"]), float(it["z"]), float(it.get("yaw", 0.0))
        g = th.group(it["id"], T, (x, ground_y(z) + float(it.get("y", 0.0)), z), (0.0, yaw, 0.0), float(it.get("s", 1.0)))
        if kind in LYING and z < BANK_Z0:              # on the bank a lying piece lies along its slope
            g = th.group(it["id"] + "_slope", g, (0, 0, 0), (-BANK_TILT * math.cos(yaw), 0.0, -BANK_TILT * math.sin(yaw)))
        B = Bag()
        BUILDERS[kind](B, int(it.get("v", 0)))
        for o in B.finish(it["id"], g, M):
            o["bsk_item"] = it["id"]
        out[it["id"]] = g
    return out


def test(T, what: str, stand_in) -> list:
    """the harness's row of every kind (tools test only)"""
    kinds = list(BUILDERS)
    items = [{"id": f"t_{k}", "kind": k, "x": 3.2 * i, "z": 4.0, "yaw": 0.5, "v": i} for i, k in enumerate(kinds)]
    items.append({"id": "t_wrack", "kind": "wrack", "x0": -2, "x1": 30, "z": 6.2})
    items.append({"id": "t_bunt", "kind": "bunting", "posts": [[-2, 3.2, 1.5], [10, 3.2, 1.5], [22, 3.2, 1.5]], "sag": 0.5})
    build(T, items)
    stand_in((1.3, 0, 4.4))
    stand_in((14.2, 0, 4.0))
    return [(k, (3.2 * i + 0.9, 1.25, 7.6), (3.2 * i, 0.45, 4.0), 44) for i, k in enumerate(kinds)]
