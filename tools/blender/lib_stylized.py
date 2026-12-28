"""Stylized pilot objects (kit-docs 35): the reference-reference cannon, landing-gear wheel and crate, modelled in
Blender from the ChatGPT turnaround sheets (models_src/chatgpt/stylized_pilot 01, 03, 10) and the reference frames
(since removed), baked and exported like every library object. Registered in lib_objects.REGISTRY:

    ./ricks blender sty_cannon sty_wheel sty_crate

Blender frame: Z up, X forward; the glTF export turns it into three.js Y up (Blender -Y becomes three +Z).
Colours are the reference's: mid-grey iron, flat orange-red carriage paint, dark brown trucks, a fat dark-grey tyre,
a warm light-silver hub, dark steel legs, honey crate boards with dark iron corners.
"""
from __future__ import annotations

import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bake_glb as B  # noqa: E402
import common as C  # noqa: E402
import mats as M  # noqa: E402
from mathutils import Matrix  # noqa: E402

HERE = 'tools/blender/lib_stylized.py'
TAU = math.tau
LIE_X = Matrix.Rotation(math.pi / 2, 4, 'Y')   # built along +Z, laid along +X
AXIS_Y = Matrix.Rotation(-math.pi / 2, 4, 'X')  # built along +Z, turned to lie along +Y (a wheel axle)


def lib() -> bpy.types.Collection:
    return C.coll('LIB')


def objs_of(*roots):
    return B.mesh_objects(roots)


def _arc(cz: float, cr: float, rad: float, a0: float, a1: float, n: int) -> list[tuple[float, float]]:
    """(z, r) points on a circle round (cz, cr), angles in degrees (0 = +z)."""
    return [(cz + rad * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cr + rad * math.sin(math.radians(a0 + (a1 - a0) * i / n)))
            for i in range(n + 1)]


def _disc(r: float, w: float, e: float, segs: int = 48) -> tuple[list, list]:
    """a disc of radius r and width w along Z, centred, with rounded rims of radius e (a lathe)"""
    p = [(-w / 2, 0.0)] + _arc(-w / 2 + e, r - e, e, 180, 90, 6) + _arc(w / 2 - e, r - e, e, 90, 0, 6) + [(w / 2, 0.0)]
    return C.lathe(p, segs)


# ================================================================ the naval cannon (sheet 01, ref 25, 27)
BARREL = [  # (z, r) from the cascabel neck to the muzzle, then into the bore; z along the barrel, metres
    (-0.10, 0.0), (-0.10, 0.04), (-0.08, 0.045), (-0.07, 0.06), (-0.055, 0.11), (-0.02, 0.16), (0.03, 0.19),
    (0.07, 0.205), (0.10, 0.216), (0.16, 0.212), (0.18, 0.192),          # the base ring
    (0.50, 0.19), (0.53, 0.20), (0.58, 0.195), (0.60, 0.178),             # the first reinforce ring
    (0.95, 0.17), (0.98, 0.176), (1.03, 0.172), (1.05, 0.158),            # the second reinforce ring
    (1.48, 0.152), (1.52, 0.162), (1.56, 0.16), (1.60, 0.152),            # the chase astragal
    (1.74, 0.16), (1.80, 0.185), (1.85, 0.2), (1.885, 0.19), (1.90, 0.155),  # the flared muzzle
    (1.86, 0.085), (1.62, 0.085), (1.62, 0.0),                            # the bore
]
TRUN_X, BARREL_Z, BARREL_LEN = -0.10, 0.62, 0.88


def sty_cannon():
    c = lib()
    iron = M.plain('sty_iron', '#5a5c63', rough=0.38, metal=0.3, spec=0.5, ao=0.45)
    red = M.plain('sty_red', '#d4502f', rough=0.55, ao=0.45, grain=0.05, grain_scale=14.0)
    brown = M.plain('sty_truck', '#5c3a26', rough=0.5, ao=0.4, grain=0.06)
    dark = M.plain('sty_fit', '#3a3a3e', rough=0.45, metal=0.5, ao=0.35)
    bore = M.plain('sty_bore', '#0e0d10', rough=0.9, ao=0.0)

    # barrel: lathe along +Z scaled in length, laid along +X, trunnions at TRUN_X, axis at BARREL_Z
    b = C.Part('barrel')
    prof = [(z * BARREL_LEN, r) for z, r in BARREL]
    v, f = C.lathe(prof, 64)
    x0 = TRUN_X - 0.85 * BARREL_LEN
    b.add(v, f, Matrix.Translation((x0, 0, BARREL_Z)) @ LIE_X)
    knob = C.sphere(0.075, 32, 16)
    b.add(*knob, Matrix.Translation((x0 - 0.16 * BARREL_LEN, 0, BARREL_Z)))
    b.add(*C.cylinder(0.06, -0.25, 0.25, 32), Matrix.Translation((TRUN_X, 0, BARREL_Z)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    C.finish_in(b, c, iron, sharp_deg=40)
    bc = C.Part('bore')
    bc.add(*C.cylinder(0.084, -0.001, 0.0, 32), Matrix.Translation((x0 + 1.625 * BARREL_LEN, 0, BARREL_Z)) @ LIE_X)
    C.finish_in(bc, c, bore)

    # carriage: per cheek three stacked bevelled boards stepping up toward the breech; axletrees, bed, quoin
    cr = C.Part('carriage')
    steps = [(-0.62, 0.55, 0.12, 0.27), (-0.62, 0.22, 0.27, 0.41), (-0.62, -0.06, 0.41, 0.53)]
    for y in (-0.21, 0.21):
        for x0s, x1s, z0, z1 in steps:
            cr.box(((x0s + x1s) / 2, y, (z0 + z1) / 2), (x1s - x0s, 0.11, z1 - z0 - 0.008), bevel_frac=0.18, segs=3)
    for x in (0.36, -0.46):
        cr.box((x, 0, 0.17), (0.3, 0.62, 0.1), bevel_frac=0.2, segs=3)
    cr.box((-0.04, 0, 0.2), (1.0, 0.36, 0.06), bevel_frac=0.25, segs=2)
    cr.box((-0.5, 0, 0.47), (0.22, 0.34, 0.12), bevel_frac=0.2, segs=3)
    C.finish_in(cr, c, red)

    # trucks: four turned wooden wheels with an iron axle cap
    tr = C.Part('trucks')
    ft = C.Part('fittings')
    for x in (0.36, -0.46):
        for s in (-1, 1):
            tr.add(*_disc(0.15, 0.09, 0.025), Matrix.Translation((x, s * 0.36, 0.15)) @ AXIS_Y)
            ft.add(*_disc(0.04, 0.05, 0.012, 24), Matrix.Translation((x, s * 0.42, 0.15)) @ AXIS_Y)
    C.finish_in(tr, c, brown)
    # cap-squares over the trunnions with a bolt, ring bolts on the cheeks
    for s in (-1, 1):
        ft.box((TRUN_X, s * 0.21, 0.6), (0.16, 0.12, 0.1), bevel_frac=0.25, segs=2)
        ft.add(*C.cylinder(0.03, 0.0, 0.04, 6), Matrix.Translation((TRUN_X, s * 0.27, 0.6)) @ AXIS_Y)
        for x in (0.45, -0.5):
            ring = [(x + 0.035 * math.cos(TAU * k / 16), s * 0.275, 0.32 + 0.035 * math.sin(TAU * k / 16)) for k in range(16)]
            ft.add(*C.tube(ring, 0.009, 8, closed=True))
    C.finish_in(ft, c, dark)
    return dict(objs=objs_of(c), size=1024, wear=0.25, tags=['prop', 'cannon', 'naval', 'stylized', 'carriage'],
                frame='naval gun on a red four-truck carriage, muzzle along +x (muzzle face x 0.82), barrel axis y 0.62, '
                      'trunnions at x -0.10; carriage x -0.62..0.55, width z -0.47..0.47; origin on the deck at '
                      'the carriage centre')


# ================================================================ the landing-gear wheel (sheet 03, ref 23)
TYRE_R, TYRE_T = 0.36, 0.2


def sty_wheel():
    c = lib()
    rub = M.plain('sty_rubber', '#3a3a3f', rough=0.62, spec=0.35, ao=0.5, sheen=0.3)
    hub = M.plain('sty_hub', '#b3ab9c', rough=0.3, metal=0.6, spec=0.5, ao=0.6)
    cap = M.plain('sty_cap', '#807a6b', rough=0.34, metal=0.6, spec=0.5, ao=0.4)
    bolt = M.plain('sty_bolt', '#55555b', rough=0.4, metal=0.6, ao=0.3)
    leg = M.plain('sty_leg', '#4a4b51', rough=0.42, metal=0.45, ao=0.35)
    hz = TYRE_R + TYRE_T  # hub height above the ground

    # the tyre: a closed rounded section swept round the axle (a fat balloon tyre), axis along Y
    # the section: bead at r 0.3 (round the big hub), crown at r 0.56, sidewalls bulging to +-0.2
    sec = []
    for i in range(48):
        a = TAU * i / 48
        sec.append((0.2 * math.sin(a), 0.43 + 0.13 * math.cos(a)))
    ty = C.Part('tyre')
    ty.add(*C.lathe(sec, 96, closed=True), Matrix.Translation((0, 0, hz)) @ AXIS_Y)
    # shallow chevron tread blocks on the crown only (they rise 1.2 cm, so the outline stays round)
    n = 30
    for i in range(n):
        a = TAU * i / n
        for s in (-1, 1):
            rr = 0.556
            m = (Matrix.Translation((0, 0, hz)) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Translation((0, s * 0.06, rr))
                 @ Matrix.Rotation(s * 0.5, 4, 'Z'))
            ty.box((0, 0, 0), (0.05, 0.12, 0.024), m, bevel_frac=0.3, segs=2)
    C.finish_in(ty, c, rub, sharp_deg=50)

    # the dished hub: rim ring at the bead, recessed face, a big dome and six hex bolts, both sides
    hb = C.Part('hub')
    cp = C.Part('cap')
    bt = C.Part('bolts')
    for s in (-1, 1):
        ring = [(0.3 * math.cos(TAU * k / 96), s * 0.15, hz + 0.3 * math.sin(TAU * k / 96)) for k in range(96)]
        hb.add(*C.tube(ring, 0.03, 16, closed=True))
        dome = C.sphere(0.115, 64, 24, sz=0.9)
        cp.add(*dome, Matrix.Translation((0, s * 0.13, hz)) @ AXIS_Y)
        for k in range(6):
            a = TAU * k / 6 + math.pi / 6
            bt.add(*C.cylinder(0.038, -0.025, 0.025, 6), Matrix.Translation((0.2 * math.cos(a), s * 0.145, hz + 0.2 * math.sin(a)))
                   @ AXIS_Y @ Matrix.Rotation(a, 4, 'Z'))
    face = [(-0.135, 0.0), (-0.15, 0.12), (-0.14, 0.24), (-0.12, 0.31), (0.12, 0.31), (0.14, 0.24), (0.15, 0.12), (0.135, 0.0)]
    hb.add(*C.lathe(face, 128), Matrix.Translation((0, 0, hz)) @ AXIS_Y)
    C.finish_in(hb, c, hub, sharp_deg=60)
    C.finish_in(cp, c, cap, sharp_deg=60)
    C.finish_in(bt, c, bolt)

    # the leg behind the wheel: axle, an oleo strut, a raked brace, a collar
    lg = C.Part('leg')
    lg.add(*C.cylinder(0.05, -0.33, 0.33, 24), Matrix.Translation((0, 0.0, hz)) @ AXIS_Y)
    lg.add(*C.tube([(0.05, 0.33, hz), (0.2, 0.33, 2.3)], 0.065, 24))
    lg.add(*C.tube([(0.05, 0.33, hz), (0.75, 0.33, 2.2)], 0.05, 24))
    lg.add(*C.cylinder(0.085, -0.06, 0.06, 24), Matrix.Translation((0.11, 0.33, 1.35)))
    lg.add(*C.sphere(0.07, 24, 12), Matrix.Translation((0.05, 0.33, hz)))
    C.finish_in(lg, c, leg)
    return dict(objs=objs_of(c), size=1024, wear=0.15, tags=['prop', 'wheel', 'tyre', 'plane', 'stylized'],
                frame='biplane landing-gear wheel: tyre r 0.56 (centre y 0.56), axle along z, legs behind it at '
                      'z -0.3 rising to y 2.3; origin on the ground under the tyre')


# ================================================================ the cargo crate (sheet 10, ref 26)
def sty_crate():
    c = lib()
    wood = M.wood('sty_crate_wood', '#e0a15a', '#b5713a', axis='X', scale=2.2, rough=0.6, ao=0.5, var=True)
    post_w = M.wood('sty_crate_post', '#c98848', '#9c5f30', axis='Z', scale=2.2, rough=0.6, ao=0.5, var=True)
    iron = M.plain('sty_crate_iron', '#3a3a3e', rough=0.45, metal=0.5, ao=0.35)
    S, t = 0.8, 0.04
    bd = C.Part('boards')
    ps = C.Part('posts')
    for k, (nx, ny) in enumerate(((0, 1), (0, -1), (1, 0), (-1, 0))):
        rz = C.mat_rz(math.atan2(nx, -ny) if (nx or ny) else 0)
        for i in range(4):
            cx, cy = nx * (S / 2 - t / 2), ny * (S / 2 - t / 2)
            size = (S - 0.1, t, S / 4 - 0.012) if ny else (t, S - 0.1, S / 4 - 0.012)
            bd.box((cx, cy, S * (i + 0.5) / 4), size, bevel_frac=0.3, segs=2, var=0.9 + 0.05 * ((i + k) % 3))
        ln = math.hypot(S - 0.16, S - 0.16)
        ang = math.atan2(S - 0.16, S - 0.16)
        off = S / 2 + 0.005
        if ny:
            ps.box((0, ny * off, S / 2), (ln, 0.03, 0.09), Matrix.Rotation(ang * ny, 4, 'Y'), bevel_frac=0.3, segs=2)
        else:
            ps.box((nx * off, 0, S / 2), (0.03, ln, 0.09), Matrix.Rotation(ang * nx, 4, 'X'), bevel_frac=0.3, segs=2)
        del rz
    for i in range(4):
        bd.box((0, -S / 2 + S * (i + 0.5) / 4, S + 0.025), (S + 0.02, S / 4 - 0.012, 0.05), bevel_frac=0.3, segs=2)
    ir = C.Part('iron')
    for sx in (-1, 1):
        for sy in (-1, 1):
            ps.box((sx * (S / 2 - 0.035), sy * (S / 2 - 0.035), S / 2), (0.09, 0.09, S), bevel_frac=0.22, segs=2)
            for z in (0.05, S - 0.05):
                ir.box((sx * (S / 2 - 0.03), sy * (S / 2 - 0.03), z), (0.13, 0.13, 0.13), bevel_frac=0.18, segs=2)
                for dx, dy in ((0.035, -0.08), (-0.08, 0.035)):
                    ir.add(*C.sphere(0.016, 12, 6), Matrix.Translation((sx * (S / 2 + dx), sy * (S / 2 + dy), z)))
    for x in (-0.22, 0.22):
        ir.box((x * S, 0, S + 0.055), (0.07, S + 0.05, 0.02), bevel_frac=0.3, segs=2)
    C.finish_in(bd, c, wood)
    C.finish_in(ps, c, post_w)
    C.finish_in(ir, c, iron)
    return dict(objs=objs_of(c), size=1024, wear=0.3, tags=['prop', 'crate', 'cargo', 'ship', 'stylized'],
                frame='0.8 m cargo crate: boards, braces, corner posts, iron corners and lid straps; origin on the ground '
                      'at its centre, lid top y 0.87')


REGISTRY = {'sty_cannon': sty_cannon, 'sty_wheel': sty_wheel, 'sty_crate': sty_crate}
