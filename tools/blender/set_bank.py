"""Set (b): the Austrian end of the Tabor bridge (y < -4): an earth bank at deck height with the gun battery, the
guardhouse, a sentry box in black and yellow, Habsburg flags, poplars, a small camp and the gunners' kit.

The guns are real (gun.py hierarchies) so they can be swung and elevated; dressing is instanced from props.py assets.
"""
from __future__ import annotations

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import gun as G  # noqa: E402
import mats as M  # noqa: E402
import props as P  # noqa: E402
import set_bridge as B  # noqa: E402

GUNS = {  # name: (x, y), the battery in a shallow arc facing down the bridge (+Y)
    'gun.1': (-11.5, -15.0), 'gun.2': (-6.6, -13.2), 'gun.3': (6.6, -13.2), 'gun.4': (11.5, -15.0),
}
AU_FLAG = ('#1d1a1b', '#c4a24a')


def bank_height(x, y):
    """Ground height: the bank top at deck height, falling to the water from y = -5 to y = 1; a sunken road
    in line with the bridge so the deck meets the ground."""
    top = B.DECK_Z - 0.02
    if y > 1.0:
        return -0.6
    if y > -5.0:
        t = (y + 5.0) / 6.0
        h = top * (1 - t) - 0.6 * t
        return h if abs(x) > B.HALF_W + 0.3 else min(h, top)
    return top + 0.15 * math.sin(x * 0.05) * math.sin(y * 0.07) * (abs(x) > 6)


def ground(c):
    p = C.Part('bank.ground')
    nx, ny = 160, 70
    sx, sy = 640.0, 280.0
    verts, faces = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / ny
            x = -sx / 2 + sx * u
            y = 2.0 - sy * (v ** 1.6)
            verts.append((x, y, bank_height(x, y)))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append([a, a + nx + 1, a + nx + 2, a + 1])
    p.add(verts, faces)
    C.finish_in(p, c, M.ground('bank_earth', '#7f705c', '#6c7446', 0.22, 0.45))
    road = C.Part('bank.road')
    road.add(*C.grid(4, 40, 7.4, 60.0, lambda x, y: 0.0), C.mat_at((0, -35.0, B.DECK_Z - 0.005)))
    C.finish_in(road, c, M.ground('bank_road', '#8a7d69', '#7d7458', 0.6, 0.05))
    # a low earth berm in front of the battery, with gaps for the guns
    berm = C.Part('bank.berm')
    for x0, x1 in ((-15.5, -13.0), (-9.8, -8.4), (-4.8, -3.9), (3.9, 4.8), (8.4, 9.8), (13.0, 15.5)):
        rings = []
        for t in (0.0, 1.0):
            x = x0 + (x1 - x0) * t
            rings.append([(x, -9.6, B.DECK_Z - 0.2), (x, -9.9, B.DECK_Z + 0.75), (x, -10.6, B.DECK_Z + 0.8),
                          (x, -11.6, B.DECK_Z - 0.2)])
        berm.add(*C.loft(rings))
    C.finish_in(berm, c, M.ground('berm_earth', '#75654f', '#6a6c44', 0.5, 0.25))


def battery(c, kit):
    rng = random.Random(41)
    guns = {}
    for name, (x, y) in GUNS.items():
        ang = math.atan2(60.0 - y, 0.0 - x)            # aim at the bridge 60 m out
        guns[name] = G.build(name, c, (x, y, B.DECK_Z), rot_z=ang, elev=0.03)
        side = 1 if x > 0 else -1
        C.instance(kit['shot_pile'], f'{name}.shot', c, (x + side * 1.6, y - 1.2, B.DECK_Z), rot_z=0.3)
        C.instance(kit['bucket'], f'{name}.bucket', c, (x - side * 1.2, y - 0.9, B.DECK_Z), rot_z=1.0)
        C.instance(kit['rammer'], f'{name}.rammer', c, (x + side * 1.1, y - 2.4, B.DECK_Z + 0.06),
                   rot=(math.pi / 2 - 0.03, 0.0, 0.2 + side * 0.4))
        C.instance(kit['ammo_box'], f'{name}.ammo', c, (x + side * 0.2, y - 3.6, B.DECK_Z),
                   rot_z=rng.uniform(-0.3, 0.3))
        C.instance(kit['tar_barrel'], f'{name}.barrel', c, (x + side * 2.3, y - 3.2, B.DECK_Z),
                   rot_z=rng.uniform(0, 6))
    C.instance(kit['rope_coil'], 'bank.rope1', c, (-4.3, -10.4, B.DECK_Z), rot_z=0.4)
    C.instance(kit['rope_coil'], 'bank.rope2', c, (14.6, -18.5, B.DECK_Z), rot_z=1.4)
    C.instance(kit['handcart'], 'bank.cart', c, (-15.8, -19.5, B.DECK_Z), rot_z=0.9)
    C.instance(kit['shot_pile'], 'bank.shot_spare', c, (4.6, -17.0, B.DECK_Z), rot_z=0.1)
    for i, (x, y) in enumerate(((4.8, -8.6), (5.6, -8.3), (-5.3, -8.8))):
        C.instance(kit['tar_barrel'], f'bank.barrel{i}', c, (x, y, B.DECK_Z), rot_z=i * 1.7)
    return guns


def camp(c, kit):
    """The guardhouse, the sentry box, flags and a few bell tents behind the battery."""
    C.instance(kit['guardhouse'], 'bank.guardhouse', c, (-14.0, -29.0, B.DECK_Z), rot_z=-0.35)
    C.instance(kit['sentry_box'], 'bank.sentry', c, (4.3, -6.4, B.DECK_Z), rot_z=math.pi + 0.25)
    for i, (x, y) in enumerate(((-8.6, -24.0), (5.2, -5.6), (17.0, -30.0))):
        f = P.flag(f'bank.flag{i}', c, AU_FLAG, pole_h=6.5 if i != 1 else 4.5)
        f.location = (x, y, B.DECK_Z)
        f.rotation_euler = (0, 0, 2.6 + 0.2 * i)
    tents = C.Part('bank.tents')
    for x, y in ((10.0, -36.0), (15.5, -40.0), (21.0, -35.0), (-24.0, -44.0), (26.0, -46.0)):
        tents.add(*C.lathe([(0.0, 2.1), (2.4, 0.18), (2.55, 0.0)], 18), C.mat_at((x, y, B.DECK_Z - 0.02)))
        tents.add(*C.cylinder(2.1, 0.0, 0.12, 18), C.mat_at((x, y, B.DECK_Z - 0.05)))
    C.finish_in(tents, c, M.cloth('tent_canvas', '#d3ccbb', band=0.2, sheen=0.3))
    fence = C.Part('bank.fence')
    for s in (-1, 1):
        x = s * 4.6
        for k in range(11):
            y = -9.0 - k * 2.4
            fence.box((x, y, B.DECK_Z + 0.5), (0.1, 0.1, 1.0), bevel_frac=0.15)
            if k < 10:
                fence.box((x, y - 1.2, B.DECK_Z + 0.82), (0.07, 2.4, 0.08), bevel_frac=0.2)
                fence.box((x, y - 1.2, B.DECK_Z + 0.42), (0.07, 2.4, 0.08), bevel_frac=0.2)
    C.finish_in(fence, c, B.beam_mat())


def trees(c, poplars):
    rng = random.Random(77)
    B.poplar_row(c, poplars, -170, -18, -7.5, 8.0, rng, name='poplar.near_l', z=B.DECK_Z - 0.4)
    B.poplar_row(c, poplars, 18, 170, -7.5, 8.0, rng, name='poplar.near_r', z=B.DECK_Z - 0.4)
    B.poplar_row(c, poplars, -200, -30, -60, 11.0, rng, name='poplar.back_l', z=B.DECK_Z)
    B.poplar_row(c, poplars, 30, 200, -60, 11.0, rng, name='poplar.back_r', z=B.DECK_Z)
    B.poplar_row(c, poplars, -36, 36, -75, 9.0, rng, name='poplar.back_c', z=B.DECK_Z)


def build(kit, poplars):
    c = C.coll('set.bank')
    ground(c)
    guns = battery(c, kit)
    camp(c, kit)
    trees(c, poplars)
    return c, guns
