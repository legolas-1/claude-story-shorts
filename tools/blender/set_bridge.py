"""Set (a): the Tabor bridge over the Danube and the far Vienna bank, for video 20.

World frame (metres, Z up): the bridge runs along +Y from the Austrian bank (y < -4, the camera end, set_bank.py) to the
Vienna bank (y > 176). Deck top at z = DECK_Z, deck x in -3.6..3.6. Water at z = 0.

Layers away from the camera (doc 29 Part 3): bundles and barrels on the deck, rails and piles, moored barges and posts at
30-140 m, the far bank sheds and poplars at 180 m, the town (plaster houses, red-brown roofs, two copper domes, a spire)
at 220-430 m, low hills at 800-1300 m. Everything fades into the HAZE group with distance.
"""
from __future__ import annotations

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import mats as M  # noqa: E402
import props as P  # noqa: E402
from mathutils import Vector  # noqa: E402

DECK_Z = 2.6
HALF_W = 2.8
Y0, Y1 = -5.0, 178.0
BENT_STEP = 9.0
POST_STEP = 2.25
SEED = 1805


def plank_mat():
    return M.wood('deck_planks', '#8c8170', '#5e554a', axis='X', scale=1.2, var=True, ao=0.55)


def beam_mat():
    return M.wood('bridge_beams', '#5f574c', '#3d3833', axis='Y', scale=0.8, var=True, ao=0.6)


def pile_mat():
    return M.wood('bridge_piles', '#5a5248', '#37322d', axis='Z', scale=0.8, var=True, ao=0.6)


def deck(c, rng):
    p = C.Part('bridge.deck')
    y = Y0
    while y < Y1:
        w = rng.uniform(0.26, 0.31)
        length = 2 * HALF_W + rng.uniform(-0.06, 0.06)
        p.box((rng.uniform(-0.03, 0.03), y + w / 2, DECK_Z - 0.035 + rng.uniform(-0.006, 0.006)),
              (length, w - 0.022, 0.07), C.mat_at((0, 0, 0), rz=rng.uniform(-0.006, 0.006),
                                                   rx=rng.uniform(-0.01, 0.01)),
              bevel_frac=0.12, var=rng.uniform(0.82, 1.12))
        y += w
    return C.finish_in(p, c, plank_mat())


def frame_parts(c, rng):
    beams, piles = C.Part('bridge.beams'), C.Part('bridge.piles')
    # stringers under the deck
    for x in (-2.5, -1.25, 0.0, 1.25, 2.5):
        beams.box((x, (Y0 + Y1) / 2, DECK_Z - 0.22), (0.24, Y1 - Y0, 0.3), bevel_frac=0.06,
                  var=rng.uniform(0.9, 1.1))
    # wheel guards (kerbs) along both edges
    for s in (-1, 1):
        beams.box((s * (HALF_W - 0.15), (Y0 + Y1) / 2, DECK_Z + 0.09), (0.2, Y1 - Y0, 0.18), bevel_frac=0.1,
                  var=rng.uniform(0.9, 1.05))
    # pile bents: four piles, a cap beam, cross braces
    y = 2.0
    while y < Y1 - 2:
        for x in (-2.4, -0.8, 0.8, 2.4):
            piles.add(*C.cylinder(0.17, -1.5, DECK_Z - 0.35, 10, 0.16),
                      C.mat_at((x + rng.uniform(-0.05, 0.05), y + rng.uniform(-0.05, 0.05), 0)),
                      var=rng.uniform(0.85, 1.1))
        beams.box((0, y, DECK_Z - 0.48), (6.2, 0.32, 0.26), bevel_frac=0.06, var=rng.uniform(0.9, 1.1))
        for s in (-1, 1):
            beams.box((s * 0.8, y + 0.2, 1.1), (2.0, 0.12, 0.14),
                      C.mat_at((0, 0, 0), ry=s * 0.55), bevel_frac=0.1)
        # ice breaker in front of the bent (upstream, -X)
        beams.box((-3.6, y, 0.6), (1.8, 0.35, 0.3), C.mat_at((0, 0, 0), ry=0.45), bevel_frac=0.1)
        y += BENT_STEP
    return (C.finish_in(beams, c, beam_mat()), C.finish_in(piles, c, pile_mat()))


def rails(c, rng):
    p = C.Part('bridge.rails')
    for s in (-1, 1):
        x = s * (HALF_W - 0.06)
        y = Y0 + 0.3
        posts = []
        while y < Y1:
            posts.append(y)
            p.box((x, y, DECK_Z + 0.55), (0.14, 0.14, 1.1), bevel_frac=0.12, var=rng.uniform(0.85, 1.1))
            p.box((x, y, DECK_Z + 1.12), (0.18, 0.18, 0.05), bevel_frac=0.2)
            y += POST_STEP
        for y0, y1 in zip(posts, posts[1:]):
            for z, h in ((DECK_Z + 1.02, 0.12), (DECK_Z + 0.55, 0.08)):
                p.box((x + s * 0.02, (y0 + y1) / 2, z), (0.1, y1 - y0 + 0.02, h), bevel_frac=0.15,
                      var=rng.uniform(0.85, 1.12))
    return C.finish_in(p, c, beam_mat())


def charges(c, rng, straws, barrel):
    """Straw bundles and tar barrels lashed along both edges of the deck, a fuse cord between them."""
    y = Y0 + 1.6
    k = 0
    fuse = {-1: [], 1: []}
    while y < Y1 - 2:
        for s in (-1, 1):
            x = s * (HALF_W - 0.62)
            if (k + (s > 0)) % 3 == 2:
                C.instance(barrel, f'charge.barrel.{k}.{s}', c, (x + rng.uniform(-0.05, 0.05), y, DECK_Z),
                           rot_z=rng.uniform(0, 6.28))
                fuse[s].append((x - s * 0.35, y, DECK_Z + 0.02))
            else:
                src = straws[rng.randrange(len(straws))]
                ob = C.instance(src, f'charge.straw.{k}.{s}', c, (x, y - 0.75, DECK_Z + 0.17),
                                rot=(-math.pi / 2, 0.0, rng.uniform(-0.04, 0.04)))
                ob.scale = (1.0, 1.0, rng.uniform(1.15, 1.4))
                if rng.random() < 0.55:
                    C.instance(src, f'charge.straw.{k}.{s}.top', c, (x - s * 0.05, y - 0.6, DECK_Z + 0.47),
                               rot=(-math.pi / 2, 0.0, rng.uniform(-0.08, 0.08)))
                fuse[s].append((x - s * 0.3, y, DECK_Z + 0.02))
        y += rng.uniform(1.9, 2.3)
        k += 1
    for s in (-1, 1):
        pts = [(fx, fy, fz) for fx, fy, fz in fuse[s] if fy < 120]
        P.fuse_cord(c, pts, f'bridge.fuse.{s}')
    litter(c, rng)


def litter(c, rng):
    """Loose straw on the planks (dropped while the bundles were lashed on): thin strands near the charges and a
    thinner scatter across the deck, so no stretch of deck is bare."""
    p = C.Part('bridge.straw_litter')
    for i in range(2600):
        y = Y0 + 0.5 + (Y1 - Y0 - 60) * (rng.random() ** 1.6)
        edge = rng.random() < 0.6
        x = (rng.choice((-1, 1)) * rng.uniform(HALF_W - 1.4, HALF_W - 0.25)) if edge else rng.uniform(-HALF_W + 0.3,
                                                                                                      HALF_W - 0.3)
        a = rng.uniform(0, math.tau)
        ln = rng.uniform(0.05, 0.16)
        q0 = Vector((x, y, DECK_Z + 0.004))
        d = Vector((math.cos(a), math.sin(a), rng.uniform(-0.02, 0.06)))
        p.add(*C.tube([q0, q0 + d * ln], 0.0035, 3))
    C.finish_in(p, c, M.straw())


def water(c):
    p = C.Part('river')
    p.add(*C.grid(1, 1, 3000.0, 1000.0), C.mat_at((0, 400.0, 0.0)))
    return C.finish_in(p, c, M.water())


def barge(name, c, rng, length=14.0):
    root = C.empty(name, c, (0, 0, 0), 1.0)
    hull = C.Part(name + '.hull')
    rings = []
    for i in range(9):
        t = i / 8
        y = (t - 0.5) * length
        k = 1 - (2 * t - 1) ** 6
        w = 1.7 * (0.35 + 0.65 * k)
        zb = -0.4 + 0.35 * (1 - k)
        rings.append([(-w, y, 0.9 + 0.3 * (1 - k)), (-w * 0.9, y, zb), (w * 0.9, y, zb), (w, y, 0.9 + 0.3 * (1 - k))])
    hull.add(*C.loft(rings))
    C.finish_in(hull, c, M.wood('barge_hull', '#5a4c3e', '#3a3129', axis='Y', scale=0.8)).parent = root
    cab = C.Part(name + '.cabin')
    cab.box((0, length * 0.15, 1.6), (2.4, 4.0, 1.3), bevel_frac=0.04)
    v = [(-1.35, length * 0.15 - 2.2, 2.25), (1.35, length * 0.15 - 2.2, 2.25), (1.35, length * 0.15 + 2.2, 2.25),
         (-1.35, length * 0.15 + 2.2, 2.25), (0, length * 0.15 - 2.2, 2.9), (0, length * 0.15 + 2.2, 2.9)]
    cab.add(v, [(0, 1, 4), (3, 5, 2), (1, 2, 5, 4), (0, 4, 5, 3)])
    C.finish_in(cab, c, M.wood('barge_cabin', '#6b6052', '#4a4238', axis='Z', scale=1.0)).parent = root
    mast = C.Part(name + '.mast')
    mast.add(*C.cylinder(0.09, 0.8, 7.5, 8, 0.06), C.mat_at((0, -length * 0.2, 0)))
    C.finish_in(mast, c, M.wood('pole_wood', '#6a5642', '#4a3c2f', axis='Z', scale=3.0)).parent = root
    cargo = C.Part(name + '.cargo')
    for k in range(rng.randint(2, 4)):
        cargo.box((rng.uniform(-0.6, 0.6), -length * 0.1 - k * 1.1, 1.2), (1.0, 0.9, 0.8), bevel_frac=0.05)
    C.finish_in(cargo, c, M.plain('cargo_sacking', '#9a8f78', rough=0.95, grain=0.1)).parent = root
    return root


def far_bank(c, rng):
    """The Vienna bank: a low quay, sheds, mooring posts and a line of poplars."""
    g = C.Part('farbank.ground')
    g.add(*C.grid(40, 10, 1600.0, 900.0, lambda x, y: 1.1 + (0 if y > -440 else -2.0)),
          C.mat_at((0, 176.0 + 450.0, 0)))
    C.finish_in(g, c, M.ground('far_ground', '#8a8068', '#7a8050', 0.08, 0.55))
    q = C.Part('farbank.quay')
    q.box((0, 176.5, 0.55), (1600.0, 1.2, 1.1), bevel_frac=0.02)
    C.finish_in(q, c, M.plain('quay_stone', '#8e897f', rough=0.9, grain=0.1, grain_scale=0.5, ao=0.5))
    sheds = C.Part('farbank.sheds')
    roofs = C.Part('farbank.shed_roofs')
    for i in range(16):
        x = rng.uniform(-150, 150)
        if abs(x) < 10:
            continue
        y = rng.uniform(182, 196)
        w, d, h = rng.uniform(4, 8), rng.uniform(3, 5), rng.uniform(2.4, 3.6)
        sheds.box((x, y, 1.1 + h / 2), (w, d, h), bevel_frac=0.02, var=rng.uniform(0.85, 1.1))
        v = [(x - w / 2 - 0.3, y - d / 2 - 0.3, 1.1 + h), (x + w / 2 + 0.3, y - d / 2 - 0.3, 1.1 + h),
             (x + w / 2 + 0.3, y + d / 2 + 0.3, 1.1 + h), (x - w / 2 - 0.3, y + d / 2 + 0.3, 1.1 + h),
             (x - w / 2 - 0.3, y, 1.1 + h + 1.3), (x + w / 2 + 0.3, y, 1.1 + h + 1.3)]
        roofs.add(v, [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)])
    C.finish_in(sheds, c, M.wood('shed_boards', '#7d7262', '#5a5246', axis='Z', scale=1.0, var=True))
    C.finish_in(roofs, c, P.roof_tiles('shed_roof', '#5f5850', '#4c4640'))
    posts = C.Part('farbank.posts')
    for i in range(40):
        x = -120 + i * 6 + rng.uniform(-1, 1)
        if abs(x) < 6:
            continue
        posts.add(*C.cylinder(0.14, -0.5, 1.9, 8), C.mat_at((x, 174.5, 0)))
    C.finish_in(posts, c, pile_mat())


def house_mat(name, wall):
    """Plaster house wall with a soft grid of windows (only 25 % darker than the wall: no black holes far away)."""
    def make():
        mat, nt = M.new_mat(name)
        x, y, z = M.sep(nt, M.coord(nt, 'Object'))
        wx = M.math_op(nt, 'FRACT', M.math_op(nt, 'MULTIPLY', M.math_op(nt, 'ADD', x, y), 0.42))
        wz = M.math_op(nt, 'FRACT', M.math_op(nt, 'MULTIPLY', z, 0.33))
        win = M.math_op(nt, 'MULTIPLY', M.math_op(nt, 'MULTIPLY', M.math_op(nt, 'GREATER_THAN', wx, 0.35),
                                                  M.math_op(nt, 'LESS_THAN', wx, 0.7)),
                        M.math_op(nt, 'MULTIPLY', M.math_op(nt, 'GREATER_THAN', wz, 0.35),
                                  M.math_op(nt, 'LESS_THAN', wz, 0.78)))
        low = M.math_op(nt, 'GREATER_THAN', z, 3.0)
        win = M.math_op(nt, 'MULTIPLY', win, low)
        a = M.attr(nt, 'var')
        base = M.mix_col(nt, 1.0, wall, M.N(nt, 'ShaderNodeCombineColor', {0: a, 1: a, 2: a}).outputs[0],
                         'MULTIPLY')
        c = M.mix_col(nt, M.math_op(nt, 'MULTIPLY', win, 0.75), base, '#3e4248')
        c = M.ao_darken(nt, c, 0.4, 2.0)
        return M.finish(mat, nt, M.bsdf(nt, c, 0.9, spec=0.25))
    return M.cached(name, make)


def town(c, rng):
    """Vienna across the river: rows of plaster houses with red-brown roofs, two copper domes and a spire."""
    walls = {k: C.Part(f'town.walls_{k}') for k in ('cream', 'ochre', 'grey')}
    roofs = C.Part('town.roofs')
    for row in range(6):
        y = 214 + row * 36 + rng.uniform(-4, 4)
        x = -420.0
        while x < 420:
            w = rng.uniform(10, 22)
            d = rng.uniform(10, 16)
            h = rng.uniform(9, 17) + (4 if row > 2 else 0)
            xc = x + w / 2
            k = rng.choice(('cream', 'cream', 'ochre', 'grey'))
            walls[k].box((xc, y, 1.1 + h / 2), (w - 0.6, d, h), bevel_frac=0.0, var=rng.uniform(0.88, 1.08))
            rh = rng.uniform(4, 7)
            v = [(xc - w / 2 + 0.1, y - d / 2 - 0.5, 1.1 + h), (xc + w / 2 - 0.1, y - d / 2 - 0.5, 1.1 + h),
                 (xc + w / 2 - 0.1, y + d / 2 + 0.5, 1.1 + h), (xc - w / 2 + 0.1, y + d / 2 + 0.5, 1.1 + h),
                 (xc - w / 2 + 0.1, y, 1.1 + h + rh), (xc + w / 2 - 0.1, y, 1.1 + h + rh)]
            roofs.add(v, [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], var=rng.uniform(0.85, 1.1))
            x += w + rng.uniform(0, 3)
    cols = {'cream': '#d9cdb2', 'ochre': '#cdb487', 'grey': '#b9b3a8'}
    for k, p in walls.items():
        C.finish_in(p, c, house_mat(f'town_wall_{k}', cols[k]))
    C.finish_in(roofs, c, P.roof_tiles('town_roof', '#86503e', '#6c4034'))
    # churches: drum + copper dome + lantern; a gothic spire
    church = C.Part('town.church_walls')
    domes = C.Part('town.domes')
    for x, y, s in ((-70.0, 300.0, 1.0), (120.0, 350.0, 0.8)):
        church.box((x, y, 1.1 + 13 * s), (36 * s, 26 * s, 26 * s), bevel_frac=0.0)
        church.add(*C.cylinder(9 * s, 27 * s, 40 * s, 24), C.mat_at((x, y, 0)))
        domes.add(*C.lathe([(40 * s, 0.0), (40 * s, 10 * s), (45 * s, 9.2 * s), (50 * s, 6.5 * s),
                            (53 * s, 3 * s), (54 * s, 0.0)], 24), C.mat_at((x, y, 0)))
        church.add(*C.cylinder(2.2 * s, 54 * s, 59 * s, 12), C.mat_at((x, y, 0)))
        domes.add(*C.lathe([(59 * s, 0.0), (59 * s, 2.8 * s), (61 * s, 1.5 * s), (63 * s, 0.0)], 12),
                  C.mat_at((x, y, 0)))
    church.box((30.0, 420.0, 1.1 + 30), (16, 16, 60), bevel_frac=0.0)
    domes.add(*C.lathe([(61.0, 0.0), (61.0, 7.5), (100.0, 0.0)], 8), C.mat_at((30.0, 420.0, 0)))
    C.finish_in(church, c, house_mat('town_church', '#d5cbb5'))
    C.finish_in(domes, c, M.metal('copper_green', '#6f9282', rough=0.6, metallic=0.2, patina='#5c7d70'))


def hills(c):
    p = C.Part('far.hills')
    rng = random.Random(7)
    for i in range(9):
        x = -900 + i * 230 + rng.uniform(-60, 60)
        v, f = C.sphere(1.0, 24, 10)
        sx, sy, sz = rng.uniform(220, 360), rng.uniform(140, 220), rng.uniform(60, 120)
        p.add([(a * sx + x, b * sy + 1100 + rng.uniform(-80, 80), cc * sz) for a, b, cc in v], f)
    C.finish_in(p, c, M.plain('hill_green', '#6f7a5a', rough=1.0, ao=0.0))


def poplar_row(c, src_list, x0, x1, y, step, rng, jitter=1.5, z=0.0, name='poplar'):
    x = x0
    k = 0
    while x < x1:
        C.instance(rng.choice(src_list), f'{name}.{k}', c, (x + rng.uniform(-1, 1), y + rng.uniform(-jitter, jitter),
                                                            z), rot_z=rng.uniform(0, 6.28),
                   scale=rng.uniform(0.85, 1.15))
        x += step * rng.uniform(0.8, 1.2)
        k += 1


def build(straws, barrel, poplars):
    rng = random.Random(SEED)
    c = C.coll('set.bridge')
    deck(c, rng)
    frame_parts(c, rng)
    rails(c, rng)
    charges(c, rng, straws, barrel)
    water(c)
    for i, (x, y, rz) in enumerate(((-24.0, 60.0, 0.1), (-30.0, 95.0, -0.05), (22.0, 75.0, 0.06),
                                     (34.0, 128.0, 0.0), (-46.0, 150.0, 0.1), (60.0, 160.0, -0.08))):
        b = barge(f'barge.{i}', c, rng, rng.uniform(12, 18))
        b.location = (x, y, 0.0)
        b.rotation_euler = (0, 0, rz)
    far_bank(c, rng)
    poplar_row(c, poplars, -160, -8, 186, 9.0, rng, name='poplar.far_l', z=1.1)
    poplar_row(c, poplars, 8, 160, 186, 9.0, rng, name='poplar.far_r', z=1.1)
    town(c, rng)
    hills(c)
    return c
