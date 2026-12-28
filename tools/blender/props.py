"""Props for video 20, built as asset collections (asset.<name>) that the sets place as collection instances, or as real
objects where a prop is held or animated (torch, handkerchief, flag). Real colours, bevelled edges, separate parts.

Every builder makes its parts at the asset's own origin (on the ground, or at the grip for hand props) and returns the
collection (or the root object for real props). Assets live under the excluded ASSETS collection, so only their
instances render.
"""
from __future__ import annotations

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import mats as M  # noqa: E402
import powder_barrel as PB  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

TAU = math.tau


def assets_root():
    return C.coll('ASSETS')


def asset(name):
    """A fresh asset collection under ASSETS (excluded from the view layer by exclude_assets)."""
    return C.coll('asset.' + name, assets_root())


def exclude_assets():
    import bpy
    for lc in bpy.context.view_layer.layer_collection.children:
        if lc.name == 'ASSETS':
            lc.exclude = True


def put(part, c, mat, origin=None):
    return C.finish_in(part, c, mat, origin)


# ---------------------------------------------------------------- materials used here
def hemp():
    return M.wood('hemp_rope', '#9a8a68', '#6e6048', axis='Z', scale=6.0, rough=0.9, ao=0.4)


def tarred():
    return M.plain('tarred_cord', '#2b251f', rough=0.6, ao=0.3)


def iron():
    return M.metal('iron_black', '#262627', rough=0.55, metallic=0.75)


def tar_barrel_mat():
    """Dark oak staves smeared with tar from the top down (glossy black runs)."""
    def make():
        mat, nt = M.new_mat('tar_barrel_wood')
        co = M.coord(nt, 'Object')
        x, y, z = M.sep(nt, co)
        grain = M.noise(nt, M.coord(nt, 'Object', (30, 30, 1.5)), 2.0, 5.0, 0.6)
        wood = M.mix_col(nt, M.smooth(nt, grain, 0.35, 0.65), '#3f3127', '#6a5444')
        a = M.attr(nt, 'var')
        wood = M.mix_col(nt, 1.0, wood, M.N(nt, 'ShaderNodeCombineColor', {0: a, 1: a, 2: a}).outputs[0],
                         'MULTIPLY')
        runs = M.noise(nt, M.coord(nt, 'Object', (14, 14, 1.0)), 1.5, 3.0, 0.5)
        drip = M.math_op(nt, 'ADD', M.smooth(nt, z, 0.30, 0.58), M.math_op(nt, 'MULTIPLY', runs, 0.6))
        tar = M.smooth(nt, drip, 0.75, 0.85)
        c = M.mix_col(nt, tar, wood, '#141112')
        c = M.ao_darken(nt, c, 0.5, 0.15)
        rough = M.N(nt, 'ShaderNodeMapRange', {'Value': tar, 'To Min': 0.75, 'To Max': 0.22}).outputs[0]
        return M.finish(mat, nt, M.bsdf(nt, c, rough, spec=0.5))
    return M.cached('tar_barrel_wood', make)


# ---------------------------------------------------------------- barrels, straw, fuse
def tar_barrel():
    c = asset('tar_barrel')
    rng = random.Random(PB.SEED)
    put(PB.staves(rng), c, tar_barrel_mat())
    put(PB.heads(), c, tar_barrel_mat())
    hp, rp = PB.hoops()
    put(hp, c, iron())
    put(rp, c, iron())
    return c


def straw_bundle(seed=1, length=1.1, radius=0.17):
    """A bundle of straw (fascine) standing along local Z: rough body, ragged ends, two hemp lashings.
    Lay it down with the instance's rotation (the straw streaks follow the object's own Z)."""
    c = asset(f'straw_{seed}')
    rng = random.Random(seed)
    body = C.Part(f'straw_{seed}.body')
    segs, rings = 28, 14
    verts, faces = [], []
    for i in range(rings + 1):
        z = length * i / rings
        bulge = 1.0 + 0.08 * math.sin(math.pi * i / rings)
        for j in range(segs):
            a = TAU * j / segs
            r = radius * bulge * (1 + rng.uniform(-0.05, 0.05))
            verts.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(rings):
        for j in range(segs):
            j2 = (j + 1) % segs
            faces.append([i * segs + j, i * segs + j2, (i + 1) * segs + j2, (i + 1) * segs + j])
    # ragged ends: a star of tufts
    for end, z in ((0, 0.0), (rings, length)):
        sgn = -1 if end == 0 else 1
        ci = len(verts)
        verts.append((0, 0, z + sgn * 0.03))
        for j in range(segs):
            jj = end * segs + j
            j2 = end * segs + (j + 1) % segs
            faces.append([jj, j2, ci] if sgn > 0 else [j2, jj, ci])
    body.add(verts, faces)
    tufts = C.Part(f'straw_{seed}.tufts')
    for end, z in ((0, 0.0), (1, length)):
        sgn = -1 if end == 0 else 1
        for k in range(26):
            a = rng.uniform(0, TAU)
            rr = radius * math.sqrt(rng.uniform(0.0, 0.9))
            ln = rng.uniform(0.04, 0.11)
            p0 = Vector((rr * math.cos(a), rr * math.sin(a), z - sgn * 0.02))
            dirv = Vector((math.cos(a) * 0.5 * rr / radius + rng.uniform(-0.2, 0.2), math.sin(a) * 0.5 * rr / radius
                           + rng.uniform(-0.2, 0.2), sgn)).normalized()
            tufts.add(*C.tube([p0, p0 + dirv * ln], 0.007, 4))
    for k in range(30):
        a = rng.uniform(0, TAU)
        z = rng.uniform(0.1, length - 0.1)
        p0 = Vector((radius * 1.02 * math.cos(a), radius * 1.02 * math.sin(a), z))
        d = Vector((rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), rng.choice((-1, 1)))).normalized()
        tufts.add(*C.tube([p0, p0 + d * rng.uniform(0.05, 0.1)], 0.004, 3))
    put(body, c, M.straw())
    put(tufts, c, M.straw())
    rope = C.Part(f'straw_{seed}.lashing')
    for zf in (0.22, 0.78):
        z = length * zf
        pts = [(radius * 1.1 * math.cos(TAU * j / 24), radius * 1.1 * math.sin(TAU * j / 24), z) for j in range(24)]
        rope.add(*C.tube(pts, 0.014, 6, closed=True))
    put(rope, c, hemp())
    return c


def fuse_cord(c, points, name='fuse'):
    p = C.Part(name)
    p.add(*C.tube(points, 0.008, 5))
    return put(p, c, tarred())


# ---------------------------------------------------------------- hand props (real objects, origin at the grip)
def torch(name, c, lit=True):
    """Pitch torch: dark wooden handle, tarred rag head, a flame and an orange point light. Origin at the grip."""
    import bpy
    root = C.empty(name, c, (0, 0, 0), 0.15)
    h = C.Part(name + '.handle')
    h.add(*C.cylinder(0.02, -0.25, 0.32, 10, 0.024))
    ho = put(h, c, M.wood('torch_wood', '#5d4a38', '#3c3026', axis='Z', scale=4.0))
    ho.parent = root
    hd = C.Part(name + '.head')
    hd.add(*C.lathe([(0.30, 0.0), (0.30, 0.032), (0.34, 0.05), (0.42, 0.052), (0.46, 0.04), (0.47, 0.0)], 14))
    hdo = put(hd, c, M.plain('torch_rag', '#2a221d', rough=0.9, grain=0.2, grain_scale=40))
    hdo.parent = root
    if lit:
        fl = C.Part(name + '.flame')
        for k, (dx, dy, s) in enumerate(((0, 0, 1.0), (0.025, 0.01, 0.7), (-0.02, -0.015, 0.75))):
            prof = [(0.0, 0.0), (0.03 * s, 0.05 * s), (0.09 * s, 0.055 * s), (0.17 * s, 0.035 * s),
                    (0.26 * s, 0.0)]
            v, f = C.lathe(prof, 12)
            fl.add(v, f, C.mat_at((dx, dy, 0.42)))
        flo = put(fl, c, M.flame())
        C.set_origin(flo, (0, 0, 0.42))
        flo.parent = root
        flo.location = (0, 0, 0.42)
        flo.visible_shadow = False
        ld = bpy.data.lights.new(name + '.light', 'POINT')
        ld.energy = 60.0
        ld.color = (1.0, 0.55, 0.25)
        ld.shadow_soft_size = 0.08
        lo = bpy.data.objects.new(name + '.light', ld)
        c.objects.link(lo)
        lo.parent = root
        lo.location = (0, 0, 0.55)
    return root


def handkerchief(name, c, size=0.32):
    """A white handkerchief hanging from the grip (origin), rippled."""
    p = C.Part(name)
    n = 10
    verts, faces = [], []
    for j in range(n + 1):
        for i in range(n + 1):
            u, v = i / n, j / n
            x = (u - 0.5) * size * (1 - 0.25 * v)
            z = -v * size
            y = 0.035 * math.sin(u * 7 + v * 3) + 0.03 * v * math.sin(v * 9)
            verts.append((x + 0.06 * v * v, y, z))
    for j in range(n):
        for i in range(n):
            a = j * (n + 1) + i
            faces.append([a, a + 1, a + n + 2, a + n + 1])
    p.add(verts, faces, recalc=False)
    ob = put(p, c, M.cloth('linen_white', '#efece4', band=0.3, sheen=0.5))
    m = ob.modifiers.new('thick', 'SOLIDIFY')
    m.thickness = 0.004
    return ob


def white_flag(name, c, pole_h=2.6, w=1.1, h=0.75, wave=0.12):
    """A white flag on a pole: the pole's origin at its foot, the cloth a separate rippled sheet."""
    root = C.empty(name, c, (0, 0, 0), 0.2)
    pole = C.Part(name + '.pole')
    pole.add(*C.cylinder(0.022, 0.0, pole_h, 10))
    pole.add(*C.sphere(0.035, 10, 6), C.mat_at((0, 0, pole_h + 0.02)))
    po = put(pole, c, M.wood('pole_wood', '#6a5642', '#4a3c2f', axis='Z', scale=3.0))
    po.parent = root
    cloth = C.Part(name + '.cloth')
    nx, nz = 16, 10
    verts, faces = [], []
    for j in range(nz + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / nz
            x = u * w
            y = wave * math.sin(u * 7.5 - v * 1.5) * u
            z = pole_h - 0.05 - v * h - 0.12 * u * u
            verts.append((x + 0.02, y, z))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append([a, a + 1, a + nx + 2, a + nx + 1])
    cloth.add(verts, faces, recalc=False)
    co = put(cloth, c, M.cloth('flag_white', '#f0ede5', band=0.25, sheen=0.4))
    co.modifiers.new('thick', 'SOLIDIFY').thickness = 0.006
    co.parent = root
    return root


def flag(name, c, colours, pole_h=5.0, w=1.6, h=1.0, wave=0.16):
    """A flag in horizontal bands of colours (top first) on a pole; origin at the pole's foot."""
    root = C.empty(name, c, (0, 0, 0), 0.2)
    pole = C.Part(name + '.pole')
    pole.add(*C.cylinder(0.04, 0.0, pole_h, 12, 0.03))
    pole.add(*C.sphere(0.06, 10, 6), C.mat_at((0, 0, pole_h + 0.03)))
    put(pole, c, M.wood('flagpole_wood', '#5c4a3a', '#3f342a', axis='Z', scale=2.0)).parent = root
    nb = len(colours)
    for k, col in enumerate(colours):
        cl = C.Part(f'{name}.band{k}')
        nx, nz = 16, 4
        verts, faces = [], []
        for j in range(nz + 1):
            for i in range(nx + 1):
                u, v = i / nx, (k + j / nz) / nb
                y = wave * math.sin(u * 6.5 - v * 1.2) * u
                verts.append((u * w + 0.04, y, pole_h - 0.08 - v * h - 0.10 * u * u))
        for j in range(nz):
            for i in range(nx):
                a = j * (nx + 1) + i
                faces.append([a, a + 1, a + nx + 2, a + nx + 1])
        cl.add(verts, faces, recalc=False)
        o = put(cl, c, M.cloth(f'flag_{col}', col, band=0.25, sheen=0.4))
        o.modifiers.new('thick', 'SOLIDIFY').thickness = 0.008
        o.parent = root
    return root


# ---------------------------------------------------------------- gun-side props (assets)
def shot_pile():
    c = asset('shot_pile')
    p = C.Part('shot_pile.balls')
    r = 0.062
    for layer, n in enumerate((4, 3, 2, 1)):
        for i in range(n):
            for j in range(n):
                x = (i - (n - 1) / 2) * 2 * r
                y = (j - (n - 1) / 2) * 2 * r
                z = r + layer * r * 1.414
                p.add(*C.sphere(r, 14, 9), C.mat_at((x, y, z)))
    put(p, c, M.metal('shot_iron', '#2c2b2c', rough=0.5, metallic=0.7, patina='#4a3a30', patina_amt=0.3))
    return c


def bucket():
    c = asset('bucket')
    b = C.Part('bucket.wood')
    b.add(*C.lathe([(0.0, 0.0), (0.0, 0.15), (0.03, 0.152), (0.32, 0.175), (0.32, 0.16), (0.04, 0.138),
                    (0.04, 0.0)], 24))
    put(b, c, M.wood('bucket_wood', '#6b5644', '#4a3a2d', axis='Z', scale=3.0))
    h = C.Part('bucket.hoops')
    for z in (0.07, 0.25):
        rr = 0.153 + 0.022 * z / 0.32
        h.add(*C.lathe([(z - 0.018, rr), (z + 0.018, rr + 0.003), (z + 0.018, rr + 0.008), (z - 0.018, rr + 0.006)],
                       28, closed=True))
    put(h, c, iron())
    w = C.Part('bucket.water')
    w.add(*C.cylinder(0.165, 0.26, 0.262, 20))
    put(w, c, M.plain('bucket_water', '#2e3c40', rough=0.1, spec=0.6, ao=0.0))
    hd = C.Part('bucket.handle')
    pts = [(0.17 * math.cos(a), 0.0, 0.31 + 0.12 * math.sin(a)) for a in [math.pi * i / 12 for i in range(13)]]
    hd.add(*C.tube(pts, 0.009, 6))
    put(hd, c, hemp())
    return c


def rope_coil():
    c = asset('rope_coil')
    p = C.Part('rope_coil.rope')
    pts = []
    turns = 3.6
    for i in range(int(turns * 32)):
        a = TAU * i / 32
        r = 0.20 + 0.02 * math.sin(i * 0.7)
        pts.append((r * math.cos(a), r * math.sin(a), 0.022 + 0.036 * (i / 32)))
    p.add(*C.tube(pts, 0.021, 7))
    put(p, c, hemp())
    return c


def rammer():
    c = asset('rammer')
    p = C.Part('rammer.pole')
    p.add(*C.cylinder(0.018, 0.0, 2.2, 8))
    put(p, c, M.wood('rammer_wood', '#6d5a46', '#4c3e31', axis='Z', scale=2.0))
    hd = C.Part('rammer.head')
    hd.add(*C.cylinder(0.055, 2.2, 2.34, 16))
    put(hd, c, M.wood('rammer_head', '#4a3b2e', '#2f2620', axis='Z', scale=4.0))
    sp = C.Part('rammer.sponge')
    sp.add(*C.sphere(0.06, 14, 8, sz=1.5), C.mat_at((0, 0, -0.06)))
    put(sp, c, M.plain('sponge_fleece', '#8c8476', rough=0.95, grain=0.25, grain_scale=60))
    return c


def ammo_box():
    c = asset('ammo_box')
    p = C.Part('ammo_box.body')
    p.box((0, 0, 0.21), (0.75, 0.45, 0.38), bevel_frac=0.04, segs=2)
    p.box((0, 0, 0.42), (0.79, 0.49, 0.05), bevel_frac=0.2, segs=2)
    put(p, c, M.wood('ammo_box_wood', '#4c4236', '#363029', axis='X', scale=2.0))
    f = C.Part('ammo_box.iron')
    for s in (-1, 1):
        f.box((s * 0.3, -0.226, 0.21), (0.04, 0.008, 0.38), bevel_frac=0.2)
        f.box((s * 0.3, 0.226, 0.21), (0.04, 0.008, 0.38), bevel_frac=0.2)
        f.add(*C.tube([(s * 0.39, -0.06, 0.26), (s * 0.41, -0.06, 0.2), (s * 0.41, 0.06, 0.2), (s * 0.39, 0.06, 0.26)],
                      0.009, 6))
    put(f, c, iron())
    return c


def musket():
    """Infantry musket with bayonet, along local +Z from the butt (origin at the butt plate)."""
    c = asset('musket')
    st = C.Part('musket.stock')
    prof = [(-0.05, 0.0), (0.0, 0.0), (0.05, 0.065), (0.34, 0.04), (0.36, 0.03), (1.05, 0.024), (1.12, 0.022),
            (1.12, -0.012), (0.36, -0.012), (0.30, -0.02), (0.0, -0.06), (-0.05, -0.06)]
    poly = [(y, z) for z, y in prof]
    v = [(0.022 * s, y, z) for s in (-1, 1) for y, z in poly]
    n = len(poly)
    faces = [list(range(n)), [n + i for i in range(n)][::-1]] + [[i, (i + 1) % n, n + (i + 1) % n, n + i]
                                                                 for i in range(n)]
    st.add(v, faces, bevel=0.006)
    put(st, c, M.wood('musket_wood', '#5e4430', '#3e2d22', axis='Z', scale=2.5))
    br = C.Part('musket.barrel')
    br.add(*C.cylinder(0.012, 0.3, 1.38, 10), C.mat_at((0, 0.005, 0)))
    for z in (0.55, 0.85, 1.1):
        br.add(*C.cylinder(0.02, z, z + 0.02, 10), C.mat_at((0, 0.0, 0)))
    br.add(*C.lathe([(1.36, 0.0), (1.36, 0.014), (1.44, 0.008), (1.70, 0.0)], 4), C.mat_at((0, 0.03, 0)))
    put(br, c, M.metal('musket_steel', '#5d5f62', rough=0.35))
    sl = C.Part('musket.sling')
    sl.add(*C.tube([(0, 0.03, 0.25), (0, 0.075, 0.6), (0, 0.04, 0.95)], 0.008, 4))
    put(sl, c, M.cloth('sling_white', '#e8e4da', band=0.0))
    return c


# ---------------------------------------------------------------- trees and the guardhouse
def poplar(seed=1, height=13.0):
    """Lombardy poplar in mid-November: a narrow column of soft leaf clumps, muted gold and olive (one species, one
    colour family, doc 29), a grey-brown trunk. Origin on the ground."""
    c = asset(f'poplar_{seed}')
    rng = random.Random(seed)
    tr = C.Part(f'poplar_{seed}.trunk')
    tr.add(*C.cylinder(0.22, -0.2, height * 0.55, 10, 0.1))
    put(tr, c, M.wood('bark', '#5f5a50', '#3e3a33', axis='Z', scale=1.0, rough=0.95))
    fo = C.Part(f'poplar_{seed}.leaves')
    k = 14
    for i in range(k):
        t = i / (k - 1)
        z = height * (0.2 + 0.72 * t)
        w = 1.25 * math.sin(math.pi * (0.12 + 0.82 * t)) ** 0.8 + 0.25
        v, f = C.sphere(1.0, 12, 8)
        sx = w * rng.uniform(0.8, 1.1)
        sz = height * 0.13 * rng.uniform(0.85, 1.2)
        ox, oy = rng.uniform(-0.25, 0.25) * w, rng.uniform(-0.25, 0.25) * w
        verts = []
        for x, y, zz in v:
            j = 1 + 0.12 * math.sin(3 * x + 5 * y + 7 * zz + i)
            verts.append((x * sx * j + ox, y * sx * j + oy, zz * sz * j + z))
        fo.add(verts, f, var=rng.uniform(0.85, 1.12))
    put(fo, c, foliage())
    return c


def foliage():
    def make():
        mat, nt = M.new_mat('poplar_leaves')
        n = M.noise(nt, M.coord(nt, 'Object', (1.6, 1.6, 1.6)), 2.0, 4.0, 0.6, 0.5)
        col = M.mix_col(nt, M.smooth(nt, n, 0.4, 0.62), '#6f6a34', '#a58d45')
        a = M.attr(nt, 'var')
        col = M.mix_col(nt, 1.0, col, M.N(nt, 'ShaderNodeCombineColor', {0: a, 1: a, 2: a}).outputs[0], 'MULTIPLY')
        col = M.ao_darken(nt, col, 0.55, 1.5)
        fine = M.noise(nt, M.coord(nt, 'Object', (9, 9, 9)), 3.0, 3.0)
        sh = M.bsdf(nt, col, 0.85, spec=0.25, sheen=0.5, sheen_tint=M.rgba('#e8dcb0'),
                    normal=M.bump(nt, fine, 0.7, 0.08))
        return M.finish(mat, nt, sh)
    return M.cached('poplar_leaves', make)


def guardhouse():
    """Austrian guardhouse at the bridge head: stone plinth, pale plaster, a hipped red-brown tile roof, a door,
    shuttered windows, a bench. 6 x 4 m, origin at the ground centre, door facing -Y."""
    c = asset('guardhouse')
    W, D, Hh = 6.0, 4.0, 3.0
    st = C.Part('guardhouse.plinth')
    st.box((0, 0, 0.3), (W + 0.2, D + 0.2, 0.6), bevel_frac=0.05)
    put(st, c, M.plain('stone_grey', '#8f8a80', rough=0.9, grain=0.12, grain_scale=3.0, ao=0.5))
    wl = C.Part('guardhouse.walls')
    wl.box((0, 0, 0.6 + Hh / 2), (W, D, Hh), bevel_frac=0.01)
    put(wl, c, M.plain('plaster_pale', '#d6cfc0', rough=0.9, grain=0.08, grain_scale=1.5, ao=0.5))
    rf = C.Part('guardhouse.roof')
    z0, z1 = 0.6 + Hh, 0.6 + Hh + 1.9
    ov = 0.45
    v = [(-W / 2 - ov, -D / 2 - ov, z0), (W / 2 + ov, -D / 2 - ov, z0), (W / 2 + ov, D / 2 + ov, z0),
         (-W / 2 - ov, D / 2 + ov, z0), (-W / 2 + 1.2, 0, z1), (W / 2 - 1.2, 0, z1)]
    f = [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (0, 3, 2, 1)]
    rf.add(v, f)
    put(rf, c, roof_tiles())
    tr = C.Part('guardhouse.trim')
    tr.box((0, -D / 2 - 0.03, 0.6 + 1.05), (1.1, 0.12, 2.1), bevel_frac=0.04)       # door frame
    for x in (-1.9, 1.9):
        tr.box((x, -D / 2 - 0.03, 0.6 + 1.7), (1.0, 0.1, 1.2), bevel_frac=0.04)      # window frames
    put(tr, c, M.plain('stone_trim', '#b9b2a4', rough=0.85, ao=0.5))
    dr = C.Part('guardhouse.door')
    dr.box((0, -D / 2 - 0.06, 0.6 + 1.0), (0.9, 0.08, 1.95), bevel_frac=0.05)
    put(dr, c, M.wood('door_wood', '#4a3a2c', '#33281f', axis='Z', scale=2.0))
    gl = C.Part('guardhouse.glass')
    for x in (-1.9, 1.9):
        gl.box((x, -D / 2 - 0.05, 0.6 + 1.7), (0.8, 0.05, 1.0), bevel_frac=0.02)
    put(gl, c, M.plain('window_dark', '#2a3238', rough=0.15, spec=0.7, ao=0.0))
    sh = C.Part('guardhouse.shutters')
    for x in (-1.9, 1.9):
        for s in (-1, 1):
            sh.box((x + s * 0.72, -D / 2 - 0.08, 0.6 + 1.7), (0.42, 0.05, 1.12), bevel_frac=0.05)
    put(sh, c, M.wood('shutter_paint', '#5b6a5c', '#4a574b', axis='Z', scale=3.0, streak=0.3))
    bn = C.Part('guardhouse.bench')
    bn.box((1.9, -D / 2 - 0.45, 0.45), (1.6, 0.35, 0.07), bevel_frac=0.2)
    for x in (1.3, 2.5):
        bn.box((x, -D / 2 - 0.45, 0.21), (0.08, 0.3, 0.42), bevel_frac=0.2)
    put(bn, c, M.wood('bench_wood', '#6e5e4c', '#4e4236', axis='X', scale=2.0))
    ch = C.Part('guardhouse.chimney')
    ch.box((1.3, 0.6, z1 - 0.2), (0.5, 0.5, 1.4), bevel_frac=0.05)
    put(ch, c, M.plain('plaster_pale', '#d6cfc0'))
    return c


def roof_tiles(name='roof_tiles', a='#7f4a3a', b='#6a3e33'):
    def make():
        mat, nt = M.new_mat(name)
        x, y, z = M.sep(nt, M.coord(nt, 'Object'))
        rows = M.math_op(nt, 'FRACT', M.math_op(nt, 'MULTIPLY', z, 5.0))
        cols = M.math_op(nt, 'FRACT', M.math_op(nt, 'MULTIPLY', M.math_op(nt, 'ADD', x, y), 4.0))
        edge = M.math_op(nt, 'MULTIPLY', M.smooth(nt, rows, 0.0, 0.25), M.smooth(nt, cols, 0.0, 0.12))
        n = M.noise(nt, M.coord(nt, 'Object', (2, 2, 2)), 1.5, 3.0)
        cc = M.mix_col(nt, M.smooth(nt, n, 0.35, 0.65), b, a)
        dark = M.mix_col(nt, 0.55, cc, '#2a1a16')
        cc = M.mix_col(nt, edge, dark, cc)
        cc = M.ao_darken(nt, cc, 0.4, 0.4)
        return M.finish(mat, nt, M.bsdf(nt, cc, 0.8, spec=0.3, normal=M.bump(nt, edge, 0.4, 0.03)))
    return M.cached(name, make)


def sentry_box():
    """Austrian sentry box in black and yellow chevrons, origin at the ground centre, open to -Y."""
    c = asset('sentry_box')
    p = C.Part('sentry_box.walls')
    W, D, Hh = 1.0, 0.9, 2.3
    p.box((0, D / 2 - 0.03, Hh / 2), (W, 0.06, Hh), bevel_frac=0.1)
    for s in (-1, 1):
        p.box((s * (W / 2 - 0.03), 0, Hh / 2), (0.06, D, Hh), bevel_frac=0.1)
    put(p, c, M.stripes('sentry_stripes', '#c0a04e', '#1f1b1c', period=0.42, axis='Z', diag=0.9, rough=0.55))
    r = C.Part('sentry_box.roof')
    v = [(-0.62, -0.58, Hh), (0.62, -0.58, Hh), (0.62, 0.55, Hh), (-0.62, 0.55, Hh), (0, -0.58, Hh + 0.5),
         (0, 0.55, Hh + 0.5)]
    r.add(v, [(0, 1, 4), (3, 5, 2), (1, 2, 5, 4), (0, 4, 5, 3), (0, 3, 2, 1)])
    put(r, c, M.plain('sentry_roof', '#2b2626', rough=0.6, ao=0.4))
    fl = C.Part('sentry_box.floor')
    fl.box((0, 0, 0.04), (W, D, 0.08), bevel_frac=0.2)
    put(fl, c, M.wood('plank_grey', '#857869', '#5f554a', axis='X', scale=2.0))
    return c


def cartwheel_pile():
    """Spare wheel leaning, a handcart for the shot: simple dressing next to the guns."""
    c = asset('handcart')
    p = C.Part('handcart.wood')
    p.box((0, 0, 0.55), (1.2, 0.7, 0.08), bevel_frac=0.2)
    for s in (-1, 1):
        p.box((0, s * 0.33, 0.68), (1.2, 0.05, 0.22), bevel_frac=0.2)
        p.box((-0.95, s * 0.25, 0.62), (0.9, 0.05, 0.05), C.mat_at((0, 0, 0), ry=-0.25), bevel_frac=0.3)
    for s in (-1, 1):
        v, f = C.lathe([(-0.03, 0.0), (-0.03, 0.4), (0.03, 0.4), (0.03, 0.0)], 18)
        p.add(v, f, C.mat_at((0.2, s * 0.42, 0.4), rx=math.pi / 2))
    put(p, c, M.wood('cart_wood', '#5f5040', '#3f352b', axis='X', scale=2.0, var=False))
    return c
