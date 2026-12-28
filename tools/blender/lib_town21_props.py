"""Video 21 town props for the Blender library (kit-docs 30): the clock tower, street trees, carriage and wagon,
market stall, bench and window flower box. Merged into lib_town21.REGISTRY. Frames as in lib_town21_kit.py."""
from __future__ import annotations

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import mats as M  # noqa: E402
from lib_town21_kit import *  # noqa: E402,F401,F403
from lib_town21_kit import TAU, Kit  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

HERE = 'tools/blender/lib_town21_props.py'


# ================================================================ 4. clock tower
def clocktower21():
    k = Kit()
    st = k('stone', m_brick('tower21_stone', '#b9ad98', course=0.45, length=0.8, mortar_mix=0.14, mortar='#d9d1c2'))
    tr = k('trim', m_flat('tower21_trim', '#d9d0c0'))
    span(tr, -2.9, 2.9, -2.9, 2.9, 0.0, 0.8)
    span(st, -2.5, 2.5, -2.5, 2.5, 0.8, 14.5)
    span(tr, -2.62, 2.62, -2.62, 2.62, 7.0, 7.25)
    span(tr, -2.7, 2.7, -2.7, 2.7, 14.3, 14.7)
    span(st, -2.4, 2.4, -2.4, 2.4, 14.7, 18.6)
    span(tr, -2.72, 2.72, -2.72, 2.72, 18.6, 19.05)
    for sx in (-1, 1):            # corner pilasters on the clock stage
        for sy in (-1, 1):
            span(tr, sx * 2.4 - 0.22, sx * 2.4 + 0.22, sy * 2.4 - 0.22, sy * 2.4 + 0.22, 14.7, 18.6)
    sp = k('spire', M.stripes('spire21_slate', '#46505e', '#3e4755', period=0.22, axis='Z', rough=0.7))
    sp.add(*C.lathe([(19.0, 0.0), (19.0, 3.0), (19.5, 2.45), (20.3, 1.5), (25.4, 0.0)], 8, a0=math.pi / 8))
    gd = k('ball', m_flat('tower21_ball', '#b08a3a'))
    ball(gd, (0, 0, 25.45), 0.2, 10, 6)
    ir = k('iron', m_iron())
    tube(ir, [(0, 0, 25.3), (0, 0, 26.2)], 0.03, 5)
    span(ir, -0.35, 0.35, -0.02, 0.02, 25.9, 25.98)
    prism(ir, [(0.35, 25.82), (0.55, 25.94), (0.35, 26.06)], -0.02, 0.02)
    face, dark = k('clock', m_flat('clock21_face', '#f2eee4', ao=0.15)), k('hands', m_flat('clock21_hands', '#1f2228'))
    zc = 16.65
    for i in range(4):
        rz = C.mat_rz(i * math.pi / 2)
        face.add(*C.cylinder(1.25, 0.0, 0.08, 32), rz @ C.frame((0, -2.4, zc), 'Y', -1))
        dark.add(*C.lathe([(0.0, 1.22), (0.0, 1.36), (0.14, 1.36), (0.14, 1.22)], 32, closed=True),
                 rz @ C.frame((0, -2.4, zc), 'Y', -1))
        for h in range(12):
            a = TAU * h / 12
            big = h % 3 == 0
            addbox(dark, (0.07 if big else 0.04, 0.03, 0.22 if big else 0.14),
                   rz @ Matrix.Translation(Vector((1.0 * math.sin(a), -2.49, zc + 1.0 * math.cos(a))))
                   @ Matrix.Rotation(a, 4, 'Y'))
        for a, ln, w in ((-1.05, 0.62, 0.09), (1.05, 0.98, 0.06)):     # 10:10
            addbox(dark, (w, 0.03, ln), rz @ Matrix.Translation(Vector((0, -2.51, zc))) @ Matrix.Rotation(a, 4, 'Y')
                   @ Matrix.Translation(Vector((0, 0, ln / 2 - 0.1))))
        dark.add(*C.cylinder(0.08, 0.0, 0.06, 10), rz @ C.frame((0, -2.5, zc), 'Y', -1))
    # arched door and slit windows (front), windows on every side of the shaft
    wd = k('door', m_paint('#4a3426'))
    ins = k('insets', m_inset())

    def arch(w, h, n=8):
        return ([(-w / 2, 0.0), (w / 2, 0.0)] + [(w / 2 * math.cos(math.pi * i / n), h + w / 2 * math.sin(math.pi * i / n))
                                                  for i in range(n + 1)])
    facade_slab(tr, [(x, z + 0.8) for x, z in arch(2.1, 2.3)], -2.56, -2.45)
    facade_slab(wd, [(x, z + 0.8) for x, z in arch(1.6, 2.2)], -2.6, -2.5)
    for i in range(4):
        rz = C.mat_rz(i * math.pi / 2)
        for z0 in ((4.6, 9.6) if i else (9.6,)):
            ins.slab([(x, z + z0) for x, z in arch(0.7, 1.4, 6)], 2.45, 2.53, rz @ C.xz_slab_matrix())
    return dict(objs=k.objs(), size=2048, wear=0.12, tags=['set', 'tower', 'clock', 'landmark', 'town', 'v21'],
                frame='stone clock tower, origin at the base centre, door toward +z: plinth 5.8 m square to y 0.8, '
                      'shaft 5.0 m square to y 14.5, clock stage 4.8 m (corner pilasters) to y 18.6, cornice to y 19.05; '
                      'white clock faces (r 1.25, dark rim, ticks, hands at 10:10) on all 4 sides centred at y 16.65, '
                      'standing 0.1 m proud; dark blue-grey 8-sided slate spire y 19.0-25.4, gilt ball, iron rod and '
                      'vane to y 26.2')


# ================================================================ 5. trees
def tree(seed, height, crown_r, sz=1.0, young=False):
    def build():
        k = Kit()
        rng = random.Random(seed)
        bark = k('bark', M.wood('bark21', '#7a5a3e', '#5e4430', axis='Z', scale=1.0, rough=0.9, ao=0.4))
        cz = height - crown_r * sz
        r0 = 0.09 if young else 0.25
        bark.add(*C.tube([(0, 0, -0.1), (0.03, 0.02, cz * 0.5), (0.0, 0.0, cz + 0.3)], r0, 7,
                         radii=[r0 * 1.15, r0 * 0.9, r0 * 0.6]))
        for i in range(3 if not young else 2):
            a = TAU * i / 3 + rng.uniform(-0.3, 0.3)
            z0 = cz * rng.uniform(0.62, 0.8)
            bark.add(*C.tube([(0, 0, z0), (crown_r * 0.45 * math.cos(a), crown_r * 0.45 * math.sin(a), z0 + crown_r * 0.5)],
                             r0 * 0.5, 5, radii=[r0 * 0.55, r0 * 0.3]))
        lv = k('leaves', m_leaves())
        n = 16 if young else 44
        golden = math.pi * (3 - math.sqrt(5))
        for i in range(n):
            t = (i + 0.5) / n
            zz = 1 - 2 * t * 0.92
            rr = math.sqrt(max(0.0, 1 - zz * zz))
            a = golden * i + rng.uniform(-0.2, 0.2)
            d = crown_r * rng.uniform(0.6, 0.78)
            px, py, pz = d * rr * math.cos(a), d * rr * math.sin(a), d * zz * sz
            cr = crown_r * rng.uniform(0.36, 0.48)
            var = min(1.0, max(0.0, 0.4 + 0.6 * zz + rng.uniform(-0.12, 0.12)))
            lv.add(*C.sphere(cr, 9, 6), C.mat_at((px, py, cz + pz), rz=rng.uniform(0, TAU)), var=var)
        lv.add(*C.sphere(crown_r * 0.8, 10, 7, 1, 1, sz), C.mat_at((0, 0, cz)), var=0.3)
        size = 1024
        if young:     # a little square guard of white posts and rails
            gd = k('guard', m_flat('guard21_white', '#ece6da'))
            g = 0.42
            for sx in (-1, 1):
                for sy in (-1, 1):
                    span(gd, sx * g - 0.03, sx * g + 0.03, sy * g - 0.03, sy * g + 0.03, 0.0, 1.15)
            for z in (0.45, 1.05):
                for s in (-1, 1):
                    span(gd, -g, g, s * g - 0.02, s * g + 0.02, z, z + 0.06)
                    span(gd, s * g - 0.02, s * g + 0.02, -g, g, z, z + 0.06)
        name = f'tree21_{"abc"[[11, 23, 5].index(seed)]}'
        return dict(objs=k.objs(sharp=80), size=size, wear=0.0, tags=['set', 'tree', 'street', 'town', 'v21'],
                    frame=f'{"young " if young else ""}round-crowned street tree {height:g} m, crown r {crown_r:g} '
                          f'centred at y {cz:.1f}, bright green lumpy crown, brown trunk'
                          f'{", white square guard 0.9 m, 1.15 m high" if young else ""}; origin on the ground at the '
                          f'trunk centre')
    build.__name__ = ['tree21_a', 'tree21_b', 'tree21_c'][[11, 23, 5].index(seed)]
    return build


# ================================================================ 6. carriage and wagon
def wheel(k, x, y, r, spokes=10, w=0.08):
    wh, ir = k('wheels', m_paint(YELLOW)), k('iron', m_iron())
    m = C.frame((x, y, r + 0.025), 'Y', 1)
    wh.add(*C.lathe([(-w / 2, r - 0.07), (w / 2, r - 0.07), (w / 2, r), (-w / 2, r)], 20, closed=True), m)
    ir.add(*C.lathe([(-w / 2 - 0.005, r), (w / 2 + 0.005, r), (w / 2 + 0.005, r + 0.025),
                     (-w / 2 - 0.005, r + 0.025)], 20, closed=True), m)
    wh.add(*C.cylinder(0.09, -0.1, 0.1, 10), m)
    for i in range(spokes):
        a = TAU * i / spokes
        addbox(wh, (r - 0.12, 0.035, 0.03), m @ C.mat_rz(a) @ Matrix.Translation(Vector((r / 2 + 0.02, 0, 0))))


def shafts(k, x0, z0, y=0.55, mat=None):
    p = k('shafts', mat or m_paint('#8a6440', axis='X'))
    for s in (-1, 1):
        tube(p, [(x0, s * y, z0), (x0 + 1.0, s * y, z0 + 0.12), (x0 + 2.0, s * (y - 0.05), z0 + 0.15),
                 (x0 + 2.7, s * (y - 0.08), z0 + 0.1)], 0.035, 6)
    span(p, x0 - 0.03, x0 + 0.05, -y, y, z0 - 0.04, z0 + 0.04)


def carriage21():
    k = Kit()
    for x, r in ((-0.85, 0.62), (0.95, 0.45)):
        for s in (-1, 1):
            wheel(k, x, s * 0.78, r, 12 if r > 0.5 else 10)
        span(k('iron', m_iron()), x - 0.04, x + 0.04, -0.86, 0.86, r - 0.02, r + 0.07)
    red, green = k('trim', m_paint(RED, axis='X')), k('body', m_paint('#1f5a3e', axis='X'))
    span(red, -1.0, 1.1, -0.07, 0.07, 0.55, 0.68)
    for x in (-0.85, 0.95):
        span(red, x - 0.12, x + 0.12, -0.5, 0.5, 0.62, 0.74)
    facade_slab(green, [(-1.05, 1.0), (-0.92, 0.78), (0.32, 0.78), (0.45, 1.0), (0.45, 1.85), (-1.05, 1.85)],
                -0.62, 0.62)
    k('roof', m_flat('carriage21_roof', '#24262b')).box((-0.3, 0, 1.92), (1.68, 1.4, 0.16), bevel_frac=0.4, segs=2)
    gl = k('glass', m_glass())
    for s in (-1, 1):
        span(gl, -0.85, -0.25, s * 0.61, s * 0.635, 1.25, 1.7)
        ring(red, -0.92, -0.18, 0.9, 1.76, 0.035, s * 0.615, s * 0.645)
        span(red, -1.05, 0.45, s * 0.615, s * 0.64, 1.0, 1.06)
        span(k('iron', m_iron()), -0.66, -0.42, s * 0.62, s * 0.82, 0.45, 0.48)       # the step
    span(gl, 0.44, 0.47, -0.42, 0.42, 1.3, 1.7)
    # driver's box, cushion, footboard and two lamps
    span(green, 0.45, 1.0, -0.55, 0.55, 1.1, 1.55)
    span(red, 0.5, 0.98, -0.52, 0.52, 1.55, 1.66)
    addbox(green, (0.5, 1.0, 0.04), Matrix.Translation(Vector((1.18, 0, 1.05))) @ Matrix.Rotation(0.5, 4, 'Y'))
    lamp = k('lamp', m_flat('lamp21_glass', '#e9cf7a', ao=0.1))
    for s in (-1, 1):
        span(k('iron', m_iron()), 0.4, 0.56, s * 0.72 - 0.08, s * 0.72 + 0.08, 1.45, 1.75)
        span(lamp, 0.395, 0.565, s * 0.72 - 0.06, s * 0.72 + 0.06, 1.5, 1.68)
    span(k('iron', m_iron()), -1.3, -1.05, -0.5, 0.5, 1.2, 1.25)                     # luggage rack
    shafts(k, 1.05, 0.85, mat=m_paint(RED, axis='X'))
    return dict(objs=k.objs(), size=1024, wear=0.15, tags=['prop', 'vehicle', 'carriage', 'horse', 'town', 'v21'],
                frame='small horse-drawn carriage (no horse): deep green cab (x -1.05..0.45, y 0.78-1.85), black '
                      'rounded roof to y 2.0, red trim, glass windows, driver\'s box with red cushion at the front, '
                      'mustard-yellow spoked wheels (rear r 0.62 at x -0.85, front r 0.45 at x 0.95, track 1.56), red '
                      'shafts toward +x to x 3.75 at y ~0.95; origin on the ground between the axles, width along z')


def wagon21():
    k = Kit()
    for x, r in ((-0.85, 0.52), (0.85, 0.42)):
        for s in (-1, 1):
            wheel(k, x, s * 0.74, r, 10)
        span(k('iron', m_iron()), x - 0.04, x + 0.04, -0.82, 0.82, r - 0.02, r + 0.07)
    red, green = k('bed', m_paint('#a83a2c', axis='X')), k('trim', m_paint(GREEN, axis='Z'))
    span(red, -1.4, 1.25, -0.64, 0.64, 0.78, 0.86)
    for i in range(3):
        z0 = 0.88 + i * 0.16
        for s in (-1, 1):
            span(red, -1.4, 1.25, s * 0.64 - 0.03, s * 0.64 + 0.03, z0, z0 + 0.14)
        for x in (-1.4, 1.25):
            span(red, x - 0.03, x + 0.03, -0.61, 0.61, z0, z0 + 0.14)
    for s in (-1, 1):
        for x in (-1.35, -0.7, 0.0, 0.6, 1.2):
            span(green, x - 0.04, x + 0.04, s * 0.68 - 0.03, s * 0.68 + 0.03, 0.74, 1.4)
        span(green, -1.43, 1.28, s * 0.66 - 0.04, s * 0.66 + 0.04, 1.36, 1.42)
    span(green, -1.0, 1.0, -0.06, 0.06, 0.56, 0.68)
    span(k('seat', m_paint('#8a6440', axis='X')), 0.85, 1.15, -0.6, 0.6, 1.5, 1.56)
    for s in (-1, 1):
        span(green, 0.96, 1.04, s * 0.5 - 0.03, s * 0.5 + 0.03, 1.38, 1.5)
    shafts(k, 1.25, 0.8)
    return dict(objs=k.objs(), size=1024, wear=0.2, tags=['prop', 'vehicle', 'wagon', 'cart', 'horse', 'town', 'v21'],
                frame='open goods wagon (no horse, empty bed): red plank bed x -1.4..1.25, floor at y 0.86, sides to '
                      'y 1.36, green stakes and top rail to y 1.42, plank seat at the front (y 1.56), mustard-yellow '
                      'spoked wheels (rear r 0.52 at x -0.85, front r 0.42 at x 0.85, track 1.48), wooden shafts '
                      'toward +x to x 3.95; origin on the ground between the axles, width along z')


# ================================================================ 7. stall, bench, flower box
def stall21():
    k = Kit()
    rng = random.Random(9)
    wd = k('wood', M.wood('stall21_wood', '#a57a4c', '#8a6340', axis='X', scale=1.5, rough=0.8))
    span(wd, -1.2, 1.2, -0.6, 0.6, 0.85, 0.92)
    span(wd, -1.2, 1.2, -0.62, -0.58, 0.25, 0.85)
    for sx in (-1, 1):
        for sy, h in ((-1, 2.15), (1, 2.5)):
            span(wd, sx * 1.15 - 0.04, sx * 1.15 + 0.04, sy * 0.55 - 0.04, sy * 0.55 + 0.04, 0.0, h)
    cv = k('canopy', M.stripes('awning21_c8402f', '#c8402f', CREAM, period=0.5, axis='X', rough=0.85))
    ln, ang = math.hypot(1.75, 0.4), math.atan2(0.4, 1.75)
    addbox(cv, (2.6, ln, 0.04), Matrix.Translation(Vector((0, -0.12, 2.36))) @ Matrix.Rotation(ang, 4, 'X'))
    span(cv, -1.3, 1.3, -1.03, -0.99, 1.92, 2.18)
    for s in (-1, 1):
        span(cv, s * 1.3 - 0.02, s * 1.3 + 0.02, -1.0, 0.75, 1.92, 2.18)
    for x, kind in ((-0.75, 'apple'), (0.0, 'cabbage'), (0.75, 'pear')):
        top = basket(k, x, -0.15, r=0.26, h=0.18, z=0.92)
        if kind == 'apple':
            heap(k, 'apples', m_flat('apple21', '#c23a30'), x, -0.15, top, 9, 0.07, rng, spread=0.15, segs=8)
        elif kind == 'cabbage':
            heap(k, 'cabbage', m_flat('cabbage21', '#7fae4a'), x, -0.15, top, 5, 0.11, rng, spread=0.13, segs=9)
        else:
            heap(k, 'pears', m_flat('pear21', '#c3b54a'), x, -0.15, top, 8, 0.065, rng, s=(1, 1, 1.25), spread=0.15)
    h = crate(k, 1.55, -0.2, 0.6, 0.45, 0.4)
    heap(k, 'carrots', m_flat('carrot21', '#e0782e'), 1.55, -0.2, h, 6, 0.05, rng, s=(1, 1, 2.6), spread=0.16, segs=6)
    sk = k('sack', m_flat('sack21', '#d8c9a8'))
    ball(sk, (-1.55, -0.1, 0.32), 1.0, 10, 7, (0.24, 0.2, 0.34))
    return dict(objs=k.objs(), size=1024, wear=0.2, tags=['prop', 'market', 'stall', 'shop', 'town', 'v21'],
                frame='market stall 2.4 x 1.2 m: wooden counter (top y 0.92) facing +z, red-and-cream striped canopy '
                      'sloping from y 2.55 at the back to y 2.15 at the front (out to z 1.0, valance to y 1.92), baskets '
                      'of apples, cabbages and pears on the counter, a crate of carrots (x +1.55) and a sack (x -1.55) '
                      'beside it; origin on the ground at the counter centre')


def bench21():
    k = Kit()
    wd = k('slats', M.wood('bench21_wood', '#a0703f', '#855a32', axis='X', scale=2.0, rough=0.8))
    for i, y in enumerate((-0.2, -0.06, 0.08)):
        span(wd, -0.9, 0.9, y - 0.055, y + 0.055, 0.43, 0.47)
    for z in (0.62, 0.82):
        addbox(wd, (1.8, 0.03, 0.12), Matrix.Translation(Vector((0, 0.22 + (z - 0.45) * 0.22, z)))
               @ Matrix.Rotation(-0.22, 4, 'X'))
    ir = k('iron', m_flat('bench21_iron', '#2f4a3a'))
    for x in (-0.75, 0.0, 0.75):
        tube(ir, [(x, -0.24, 0.0), (x, -0.22, 0.43), (x, 0.17, 0.43), (x, 0.26, 0.0)], 0.022, 5)
        tube(ir, [(x, 0.15, 0.43), (x, 0.24, 0.62), (x, 0.3, 0.92)], 0.022, 5)
    for x in (-0.75, 0.75):
        tube(ir, [(x, -0.18, 0.43), (x, -0.22, 0.6), (x, 0.08, 0.62), (x, 0.17, 0.62)], 0.02, 5)
    return dict(objs=k.objs(), size=512, wear=0.25, tags=['prop', 'bench', 'street', 'town', 'v21'],
                frame='wooden slat bench 1.8 m long with dark green iron ends and arms: seat y 0.47, back to y 0.95, '
                      'sitting side facing +z; origin on the ground at its centre')


def flowerbox21():
    k = Kit()
    rng = random.Random(12)
    bx = k('box', m_paint(GREEN, axis='X'))
    span(bx, -0.6, 0.6, -0.26, 0.0, 0.0, 0.22)
    span(bx, -0.63, 0.63, -0.28, 0.0, 0.2, 0.24)
    span(k('soil', m_flat('soil21', '#4a3426')), -0.56, 0.56, -0.22, -0.03, 0.2, 0.245)
    lv = k('leaves', m_leaves())
    for i in range(10):
        x = -0.5 + i * 0.111 + rng.uniform(-0.03, 0.03)
        lv.add(*C.sphere(rng.uniform(0.08, 0.11), 7, 5, 1, 1, 0.8),
               C.mat_at((x, -0.13 + rng.uniform(-0.04, 0.04), 0.3)), var=rng.uniform(0.2, 0.7))
    cols = [('#d23a3a', 'flower21_red'), ('#e46a8a', 'flower21_pink'), ('#f2eee4', 'flower21_white')]
    for i in range(16):
        col, nm = cols[0] if i % 4 else cols[1 + (i // 4) % 2]
        x = -0.52 + i * 0.07 + rng.uniform(-0.02, 0.02)
        ball(k(nm, m_flat(nm, col, ao=0.15)), (x, -0.13 + rng.uniform(-0.07, 0.07), 0.38 + rng.uniform(-0.03, 0.05)),
             rng.uniform(0.035, 0.05), 6, 4)
    return dict(objs=k.objs(sharp=80), size=512, wear=0.15, tags=['prop', 'flowers', 'window', 'town', 'v21'],
                frame='window flower box 1.2 m (x -0.6..0.6): dark green painted box 0.26 deep, 0.24 high, green leaves '
                      'and red, pink and white flowers to y ~0.45; origin at the BACK-bottom-centre (the wall plane), '
                      'box reaching toward +z (0..0.28): set it on a sill against the facade')

REGISTRY = {
    'clocktower21': clocktower21,
    'tree21_a': tree(11, 9.0, 2.7, 1.1), 'tree21_b': tree(23, 7.5, 3.0, 0.82),
    'tree21_c': tree(5, 4.2, 1.3, 1.0, young=True),
    'carriage21': carriage21, 'wagon21': wagon21,
    'stall21': stall21, 'bench21': bench21, 'flowerbox21': flowerbox21,
}
