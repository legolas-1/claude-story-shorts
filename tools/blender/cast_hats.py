"""Hats and head-wear for the Blender cast (cast.py): bicorne with lace and plume, Austrian crested helmet, French
bearskin, gunner's felt hat, powdered hair rolls. Each builder returns a list of (Part, material) pairs in the hat's own
frame: origin = the seat line where the hat rests on the head (SEAT x R above the head centre), front = -Y, metres.
cast.py parents them to the head.
"""
from __future__ import annotations

import math

import common as C
import mats as M
from mathutils import Matrix, Vector

SEAT = 0.55


def bicorne(look: dict, R: float):
    """A bicorne worn crosswise (points left and right), black felt, gold lace along the top edge, a cockade."""
    W = 0.50 * look.get('hat_w', 1.0)
    n = 24
    top, bot = [], []
    for i in range(n + 1):
        t = -1 + 2 * i / n
        top.append((t * W, -0.04 + 0.27 * (1 - t * t) ** 0.75 + 0.02 * (1 - abs(t))))
        bot.append((t * W, -0.06 + 0.02 * (1 - t * t)))
    poly = top + bot[::-1][1:-1]
    felt = C.Part('hat')
    th = 0.15

    def bend(v):
        x, y, z = v
        t = x / W
        return (x, y * (1 - 0.55 * t * t) + 0.10 * t * t, z)
    v, f = slab_xz(poly, th)
    felt.add([bend(p) for p in v], f)
    lace = C.Part('hat_lace')
    for side in (-1, 1):
        pts = [bend((x, side * th / 2, z)) for x, z in top[1:-1]]
        lace.add(*C.tube(pts, 0.013, 6))
    out = [(felt, M.plain('hat_felt', '#17141a', rough=0.55, ao=0.3, haze=False, sheen=0.5)),
           (lace, M.metal('gold_lace', '#a8894e', rough=0.42))]
    if look.get('cockade', False):
        ck = C.Part('cockade')
        y0 = bend((-0.15, -th / 2, 0))[1] - 0.004
        for r, col in ((0.062, 'blue'), (0.044, 'white'), (0.024, 'red')):
            ck.add(*C.cylinder(r, 0, 0.006 + (0.062 - r) * 0.08, 20),
                   C.mat_at((-0.15, y0 - (0.062 - r) * 0.05, 0.13), rx=math.pi / 2), var={'blue': 0.0, 'white': 0.5,
                                                                                         'red': 1.0}[col])
        out.append((ck, cockade_mat()))
        strap = C.Part('cockade_loop')
        strap.box((-0.15, y0 + 0.002, 0.18), (0.022, 0.012, 0.10), bevel_frac=0.2)
        out.append((strap, M.metal('gold_lace', '#a8894e', rough=0.42)))
    if look.get('plume'):
        out.append(plume(look, (0.06, 0.0, 0.17)))
    return out


def slab_xz(poly, th):
    """Polygon drawn in (x, z), thickness th centred on y = 0."""
    n = len(poly)
    v = [(x, -th / 2, z) for x, z in poly] + [(x, th / 2, z) for x, z in poly]
    f = [list(range(n)), [n + i for i in range(n)][::-1]]
    f += [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
    return v, f


def cockade_mat():
    def make():
        mat, nt = M.new_mat('cockade')
        a = M.attr(nt, 'var')
        c1 = M.mix_col(nt, M.math_op(nt, 'GREATER_THAN', a, 0.25), '#1d2c6a', '#efebe0')
        c2 = M.mix_col(nt, M.math_op(nt, 'GREATER_THAN', a, 0.75), c1, '#a3242b')
        return M.finish(mat, nt, M.bsdf(nt, c2, 0.5), False)
    return M.cached('cockade', make)


def plume(look: dict, base):
    """A fan of soft feathers; white body and coloured tips (attribute 'var' = 0 at the root, 1 at the tip)."""
    p = C.Part('plume')
    h = look.get('plumeH', 0.2) * 1.6
    k = look.get('plume_n', 7)
    for i in range(k):
        t = (i - (k - 1) / 2) / max(1, (k - 1) / 2)
        v, f = C.sphere(1.0, 10, 8)
        sx, sy, sz = 0.045, 0.028, h * (0.95 - 0.2 * abs(t))
        verts = [(x * sx, y * sy, (z + 1) * sz) for x, y, z in v]
        m = C.mat_at(base, ry=t * 0.55, rx=-0.15 + 0.08 * abs(t))
        p.add(verts, f, m, var_fn=lambda q, sz=sz: q[2] / (2 * sz))
    c1, c2 = look.get('plume', '#f4f0e6'), look.get('plume2', look.get('plume', '#f4f0e6'))
    key = f'plume_{c1}_{c2}'

    def make():
        mat, nt = M.new_mat(key)
        a = M.attr(nt, 'var')
        c = M.mix_col(nt, M.smooth(nt, a, 0.55, 0.8), c1, c2)
        return M.finish(mat, nt, M.bsdf(nt, c, 0.8, sheen=1.0, sheen_tint=M.rgba('#ffffff')), False)
    return p, M.cached(key, make)


def helmet(look: dict, R: float):
    """Austrian 1798 leather helmet (Kaskett): black cap, short peak, brass front plate, black and yellow crest."""
    cap = C.Part('hat')
    prof = [(-0.07, 0.0), (-0.07, R * 1.02), (0.0, R * 1.02), (0.08, R * 0.95), (0.15, R * 0.78), (0.2, R * 0.52),
            (0.225, R * 0.25), (0.232, 0.0)]
    v, f = C.lathe(prof, 28)
    cap.add([(x, y * 0.95, z) for x, y, z in v], f)
    peak = [(R * 0.9 * math.cos(a), -R * 0.95 * math.sin(a), 0) for a in [math.radians(20 + 140 * i / 12) for i in
                                                                          range(13)]]
    pv = peak + [(x * 1.25, y * 1.35, -0.02) for x, y, _ in peak]
    pf = [[i, i + 1, 14 + i, 13 + i] for i in range(12)]
    cap.add(pv, pf, C.mat_at((0, 0, -0.05)))
    cap_out = [(cap, M.plain('helmet_leather', '#161416', rough=0.48, ao=0.25, haze=False, spec=0.45))]
    plate = C.Part('helmet_plate')
    shield = [(0.0, 0.0)] + [(0.11 * math.cos(a), 0.06 + 0.07 * math.sin(a)) for a in
                             [math.radians(-10 + 200 * i / 16) for i in range(17)]]
    v, f = slab_xz(shield, 0.012)
    plate.add(v, f, C.mat_at((0, -R * 0.97, 0.0), rx=-0.35))
    cap_out.append((plate, M.metal('brass', '#9c8252', rough=0.35)))
    crest_b, crest_y = C.Part('crest_black'), C.Part('crest_yellow')
    comb = [(R * 0.95 * math.cos(a) - 0.03, 0.10 + 0.27 * math.sin(a)) for a in
            [math.radians(180 * i / 18) for i in range(19)]]
    v, f = slab_xz(comb, 0.09)
    crest_b.add(v, f, Matrix.Rotation(math.pi / 2, 4, 'Z'), bevel=0.02, bevel_segs=2)
    comb2 = [(x * 0.94, z + 0.02) for x, z in comb]
    v, f = slab_xz(comb2, 0.05)
    crest_y.add(v, f, Matrix.Rotation(math.pi / 2, 4, 'Z'), bevel=0.012, bevel_segs=2)
    cap_out += [(crest_b, M.plain('crest_black', '#1a1718', rough=0.9, ao=0.2, haze=False, sheen=0.6)),
                (crest_y, M.plain('crest_yellow', '#c7a548', rough=0.9, ao=0.2, haze=False, sheen=0.6))]
    return cap_out


def bearskin(look: dict, R: float):
    """French grenadier bearskin: tall black fur with a red top patch, brass plate, red cords and a red plume."""
    fur = C.Part('hat')
    prof = [(-0.06, 0.0), (-0.06, R * 0.99), (0.10, R * 1.04), (0.30, R * 1.10), (0.46, R * 1.06), (0.55, R * 0.9),
            (0.60, R * 0.62), (0.62, 0.0)]
    v, f = C.lathe(prof, 32)
    fur.add([(x, y * 0.92, z) for x, y, z in v], f)
    out = [(fur, fur_mat())]
    plate = C.Part('bearskin_plate')
    pl = [(-0.13, 0.0), (0.13, 0.0), (0.11, 0.07), (0.0, 0.10), (-0.11, 0.07)]
    v, f = slab_xz(pl, 0.012)
    plate.add(v, f, C.mat_at((0, -R * 0.995, -0.055), rx=-0.05))
    out.append((plate, M.metal('brass', '#9c8252', rough=0.35)))
    cords = C.Part('cords')
    pts = [(-R * 1.02, -0.06, 0.40), (-R * 0.75, -R * 0.84, 0.30), (-R * 0.2, -R * 1.1, 0.22),
           (R * 0.45, -R * 1.02, 0.26), (R * 0.95, -0.15, 0.34)]
    cords.add(*C.tube(smooth_path(pts, 6), 0.014, 6))
    out.append((cords, M.cloth('red_cord', '#8f2228', band=0.0)))
    pl2 = plume({'plumeH': 0.17, 'plume_n': 1, 'plume': '#8f2228', 'plume2': '#a3282f'}, (R * 0.9, -0.05, 0.25))
    out.append(pl2)
    return out


def fur_mat():
    def make():
        mat, nt = M.new_mat('bearskin_fur')
        n = M.noise(nt, M.coord(nt, 'Object', (30, 30, 8)), 3.0, 6.0, 0.7, 0.5)
        c = M.mix_col(nt, M.smooth(nt, n, 0.4, 0.7), '#0b0a0b', '#211d1e')
        return M.finish(mat, nt, M.bsdf(nt, c, 0.8, sheen=0.6, sheen_rough=0.5, sheen_tint=M.rgba('#8c847c'),
                                        normal=M.bump(nt, n, 0.6, 0.01)), False)
    return M.cached('bearskin_fur', make)


def smooth_path(pts, k=6):
    """Catmull-Rom through pts, k samples per span."""
    P = [Vector(p) for p in pts]
    P = [P[0]] + P + [P[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for j in range(k):
            t = j / k
            out.append(tuple(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                                    + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t)))
    out.append(tuple(P[-2]))
    return out


def felt_hat(look: dict, R: float):
    """Gunner's round felt hat with the left brim turned up."""
    hat = C.Part('hat')
    v, f = C.lathe([(-0.05, 0.0), (-0.05, R * 0.98), (0.12, R * 0.92), (0.17, R * 0.7), (0.19, 0.0)], 24)
    hat.add(v, f)
    brim = []
    seg = 32
    inner, outer = R * 0.9, R * 1.55
    bv, bf = [], []
    for i in range(seg):
        a = C.TAU * i / seg
        for r in (inner, outer):
            x, y = r * math.cos(a), r * math.sin(a)
            up = max(0.0, x / outer) ** 2 * 0.28 if r == outer else 0.0
            bv.append((x, y, -0.04 + up))
    for i in range(seg):
        a, b = 2 * i, 2 * ((i + 1) % seg)
        bf.append([a, b, b + 1, a + 1])
    brim_part = C.Part('hat_brim')
    brim_part.add(bv, bf, recalc=False)
    m = M.plain('hat_felt', '#17141a', rough=0.55, ao=0.3, haze=False, sheen=0.5)
    del brim
    return [(hat, m), (brim_part, m)]


def hair_rolls(look: dict, R: float):
    """Powdered side rolls over the ears (judges, clerk)."""
    p = C.Part('hair_rolls')
    for s in (-1, 1):
        for dz in (0.12, -0.12):
            v, f = C.cylinder(0.05, -0.06, 0.06, 14)
            p.add(v, f, C.mat_at((s * R * 0.96, 0.08, (dz - SEAT) * R), ry=math.pi / 2))
    return [(p, M.plain(f'hair_{look["hair"]}', look['hair'], rough=0.85, ao=0.3, haze=False, sheen=0.4))]
