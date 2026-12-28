"""Powder barrel prop -> public/models/blender/powder_barrel.glb (see common.py for the bake).

Frame: origin at the ground centre under the barrel, Blender Z up (glTF Y up after export), metres.
Belly radius 0.24 at mid height, height 0.62, ends 0.81 of the belly radius. 18 bulged staves with grooves between
them, stave ends 1.5 cm proud of the heads (chime), a 3-plank head sunk into each end, 4 iron hoops fitted to the stave
surface at their height, 7 rivet domes per hoop.
Objects: wood_staves, wood_heads, iron_hoops, iron_rivets.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402

H, R = 0.62, 0.24
RE = 0.81 * R
N_STAVES = 18
STAVE_T = 0.016
GROOVE = 0.0026          # groove width between staves at the surface
CHIME = 0.015            # stave ends stand this far proud of each head
HEAD_T = 0.022
HOOPS = [(0.045, 0.077), (0.135, 0.167), (0.453, 0.485), (0.543, 0.575)]
HOOP_T = 0.0045
RIVETS = 7
COLS = 2                 # outer facets per stave
RINGS = 8                # height intervals per stave
SEED = 7


def rad(z: float) -> float:
    u = 2 * z / H - 1
    return RE + (R - RE) * (1 - u * u)


def drad(z: float) -> float:
    u = 2 * z / H - 1
    return (R - RE) * (-2 * u) * (2 / H)


def staves(rng: random.Random) -> C.Part:
    p = C.Part('wood_staves')
    step = C.TAU / N_STAVES
    for s in range(N_STAVES):
        a0, a1 = s * step, (s + 1) * step
        verts, faces = [], []
        for i in range(RINGS + 1):
            z = H * i / RINGS
            r = rad(z)
            g = (GROOVE / 2) / r
            for k in range(COLS + 1):  # outer: COLS + 1 verts
                a = a0 + g + (a1 - a0 - 2 * g) * k / COLS
                verts.append((r * math.cos(a), r * math.sin(a), z))
            ri = r - STAVE_T
            for a in (a0 + g, a1 - g):  # inner: 2 verts
                verts.append((ri * math.cos(a), ri * math.sin(a), z))
        w = COLS + 3
        for i in range(RINGS):
            b, t = i * w, (i + 1) * w
            for k in range(COLS):
                faces.append([b + k, b + k + 1, t + k + 1, t + k])
            o0, o1 = COLS + 1, COLS + 2
            faces.append([b + o1, b + o0, t + o0, t + o1])            # inner face
            faces.append([b + o0, b + 0, t + 0, t + o0])               # side at a0
            faces.append([b + COLS, b + o1, t + o1, t + COLS])         # side at a1
        for base in (0, RINGS * w):                                    # end caps
            faces.append([base + k for k in range(COLS + 1)] + [base + COLS + 2, base + COLS + 1])
        p.add(verts, faces, var=1.0 + rng.uniform(-0.06, 0.06))
    return p


def head_planks(p: C.Part, z0: float, z1: float, r: float) -> None:
    """Three planks across x making a round head of radius r between z0 and z1."""
    edges = [-r, -r / 3, r / 3, r]
    gap = 0.001
    for i in range(3):
        x0, x1 = edges[i] + (gap if i else 0), edges[i + 1] - (gap if i < 2 else 0)
        poly = []
        n = 24
        for j in range(n):
            a = C.TAU * j / n
            x, y = r * math.cos(a), r * math.sin(a)
            if x0 <= x <= x1:
                poly.append((x, y))
        # close against the strip edges (x0, x1), keeping the outline in angle order
        pts = []
        for x in (x0, x1):
            if abs(x) < r:
                h = math.sqrt(r * r - x * x)
                pts += [(x, h), (x, -h)]
        poly = sorted(set(poly + pts), key=lambda q: math.atan2(q[1], q[0] - (x0 + x1) / 2))
        p.slab(poly, z0, z1, C.Matrix.Identity(4), bevel=0.0018, segs=1, var=1.0 + 0.04 * (i - 1))


def heads() -> C.Part:
    p = C.Part('wood_heads')
    top = H - CHIME
    r_top = (rad(top) - STAVE_T) * math.cos(math.pi / N_STAVES) + 0.003
    head_planks(p, top - HEAD_T, top, r_top)
    bot = CHIME
    r_bot = (rad(bot) - STAVE_T) * math.cos(math.pi / N_STAVES) + 0.003
    head_planks(p, bot, bot + HEAD_T, r_bot)
    return p


def hoop_r_in(z: float) -> float:
    """Just inside the lowest point of the faceted stave surface, so a hoop always bites the staves."""
    facet = (C.TAU / N_STAVES) / COLS
    return rad(z) * math.cos(facet / 2) - 0.0003


def hoops() -> tuple[C.Part, C.Part]:
    hp, rp = C.Part('iron_hoops'), C.Part('iron_rivets')
    segs = 36
    b = 0.0025
    for k, (z0, z1) in enumerate(HOOPS):
        r0, r1 = hoop_r_in(z0), hoop_r_in(z1)
        prof = [(z0, r0), (z0 + b, r0 + HOOP_T), (z1 - b, r1 + HOOP_T), (z1, r1)]
        v, f = C.lathe(prof, segs)
        hp.add(v, f)
        zc = (z0 + z1) / 2
        rc = hoop_r_in(zc) + HOOP_T
        rc *= math.cos(math.pi / segs)  # the hoop's own facet sag
        for j in range(RIVETS):
            a = C.TAU * (j + 0.5 * (k % 2)) / RIVETS + 0.2
            n = (math.cos(a), math.sin(a), -drad(zc))
            v, f = C.dome(0.0045, 0.0032)
            rp.add(v, f, C.normal_frame((rc * math.cos(a), rc * math.sin(a), zc), n))
    return hp, rp


def main() -> None:
    C.reset_scene()
    rng = random.Random(SEED)
    parts = [staves(rng).finish(sharp_deg=40), heads().finish(), *[p.finish(sharp_deg=40) for p in hoops()]]
    ground = C.add_ground()
    opts = {
        'wood_staves': dict(color='#7a5a3c', grain=0.08, grain_scale=(70, 70, 3), ao_dist=0.06, bevel_r=0.004,
                            wear=0.35, var=True),
        'wood_heads': dict(color='#7a5a3c', grain=0.08, grain_scale=(3, 70, 70), ao_dist=0.05, bevel_r=0.004,
                           wear=0.35, var=True),
        'iron_hoops': dict(color='#3a3a3e', grain=0.03, grain_scale=(30, 30, 30), ao_dist=0.03, bevel_r=0.002,
                           wear=0.45),
        'iron_rivets': dict(color='#3a3a3e', grain=0.0, ao_dist=0.02, bevel_r=0.0015, wear=0.3),
    }
    for ob in parts:
        C.uv_unwrap(ob)
    for ob in parts:
        C.bake(ob, opts[ob.name], 'powder_barrel')
    C.report(parts)
    C.check_render(os.path.join(C.SRC_DIR, 'powder_barrel_check.png'), (0, 0, 0.3), (0.95, -1.05, 0.95), lens=50)
    C.check_render(os.path.join(C.SRC_DIR, 'powder_barrel_check_close.png'), (0.12, -0.12, 0.52),
                   (0.5, -0.55, 0.78), lens=50)
    C.save_and_export('powder_barrel.blend', 'powder_barrel.glb', parts)
    print('DONE powder_barrel')


if __name__ == '__main__':
    main()
