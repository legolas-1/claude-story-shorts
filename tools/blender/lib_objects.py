"""The Blender object library for the three.js engine (kit-docs 30, the hybrid pipeline): every non-character object of
video 20 (and any later video) modelled here, baked (bake_glb.py) and exported one GLB per object to
public/models/blender/<name>.glb, listed in public/models/blender/index.json for reuse.

    blender -b --factory-startup --python-exit-code 1 -P tools/blender/lib_objects.py -- [name ...] [--list] [--check DIR]

No names = every object. --check DIR writes a Workbench check render per object into DIR (review only; delete it).
Frames (three.js, after the export): Y up, metres, origin on the ground under the object unless the entry says so.
Real colours (doc 27 / 29): dark aged bronze, dark weathered wood, black iron, grey-brown weathered planks, pale gold
straw, dark tar, stone and plaster. Never a yellow carriage.
"""
from __future__ import annotations

import math
import os
import random
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bake_glb as B  # noqa: E402
import cast as CA  # noqa: E402
import cast_hats as H  # noqa: E402
import common as C  # noqa: E402
import gun as G  # noqa: E402
import lib_harbour21 as H21  # noqa: E402
import lib_stylized as STY  # noqa: E402
import lib_seaside23 as SEA23  # noqa: E402
import lib_town21 as T21  # noqa: E402
import mats as M  # noqa: E402
import props as P  # noqa: E402
import set_bridge as SB  # noqa: E402
import set_court as SC  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

TAU = math.tau
HERE = 'tools/blender/lib_objects.py'
ROT_X_TO_LIE = Matrix.Rotation(math.pi / 2, 4, 'Y')       # a thing built along +Z, laid along +X


def lib() -> bpy.types.Collection:
    return C.coll('LIB')


def objs_of(*roots):
    return B.mesh_objects(roots)


# ================================================================ props
def tar_barrel():
    c = P.tar_barrel()
    return dict(objs=objs_of(c), size=1024, tags=['prop', 'barrel', 'tar', 'charge'],
                frame='r 0.24 h 0.62, origin on the ground at its centre; tar runs glossy (roughness map)')


def pale_straw():
    """natural pale gold straw (doc 27: no loud yellow; the kit's straw read dark olive once baked): fine streaks
    along the bundle, light AO, a soft sheen"""
    def make():
        mat, nt = M.new_mat('lib_straw')
        v = M.coord(nt, 'Object', (40.0, 40.0, 1.2))
        n = M.noise(nt, v, 3.0, 4.0, 0.6)
        c = M.mix_col(nt, M.smooth(nt, n, 0.3, 0.7), '#b0904f', '#e4c47a')
        c = M.ao_darken(nt, c, 0.35, 0.2)
        n2 = M.noise(nt, M.coord(nt, 'Object', (90.0, 90.0, 4.0)), 4.0, 2.0)
        return M.finish(mat, nt, M.bsdf(nt, c, 0.75, spec=0.35, sheen=0.4, sheen_tint=M.rgba('#fff4d8'),
                                         normal=M.bump(nt, n2, 0.5, 0.01)))
    return M.cached('lib_straw', make)


def straw_bundle():
    M._CACHE['straw'] = pale_straw()          # props.straw_bundle asks mats for 'straw': give it the pale gold
    c = P.straw_bundle(seed=3, length=1.0, radius=0.17)
    # laid along +X, centred, its underside on the ground (y 0 in three.js)
    post = Matrix.Translation((-0.5, 0, 0.17)) @ ROT_X_TO_LIE
    return dict(objs=objs_of(c), size=1024, post=post, tags=['prop', 'straw', 'charge'],
                frame='a 1.0 m bundle of pale gold straw lying along +x, r 0.17, centred, underside on the ground')


def fuse_cord():
    c = lib()
    p = C.Part('fuse')
    n = 64
    pts = [(-0.5 + i / n, 0.0, 0.012) for i in range(n + 1)]
    p.add(*C.tube(pts, 0.011, 8))
    # three tarred strands wound round the core
    for k in range(3):
        sp = [(-0.5 + i / 240, 0.011 * math.cos(i / 240 * TAU * 30 + k * TAU / 3),
               0.012 + 0.011 * math.sin(i / 240 * TAU * 30 + k * TAU / 3)) for i in range(241)]
        p.add(*C.tube(sp, 0.0045, 4))
    C.finish_in(p, c, M.wood('fuse_tar', '#3a2c22', '#1d1714', axis='X', scale=12.0, rough=0.5, ao=0.6))
    return dict(objs=objs_of(c), size=512, wear=0.15, tags=['prop', 'fuse', 'charge'],
                frame='1 m of tarred fuse cord along +x, centred; the engine maps its texture along any curve')


def cannon():
    c = lib()
    root = G.build('gun', c)
    names = ['carriage', 'barrel', 'wheel_L', 'wheel_R']

    def part_of(ob):
        p = ob.parent
        while p is not None:
            for i, n in enumerate(names):
                if p.name == 'gun.' + n:
                    return i
            p = p.parent
        return 0
    pivots = {'carriage': (0, 0, 0), 'barrel': (G.K.TRUN_X, 0, G.K.BARREL_Z),
              'wheel_L': (0, G.K.WHEEL_Y, G.K.AXLE_Z), 'wheel_R': (0, -G.K.WHEEL_Y, G.K.AXLE_Z)}
    del root
    return dict(objs=objs_of(c), size=2048, part_of=part_of, part_names=names, pivots=pivots,
                tags=['prop', 'gun', 'cannon', 'artillery'],
                frame='field gun, muzzle along +x, origin on the ground under the axle; wheels 1.12 m; nodes carriage, '
                      'barrel (pivot on the trunnions: elevate about z), wheel_L/R (pivot on the hub)')


def shot_pile():
    return dict(objs=objs_of(P.shot_pile()), size=512, tags=['prop', 'shot', 'artillery'],
                frame='a square pile of 30 iron balls r 0.062, origin on the ground at its centre')


def bucket():
    return dict(objs=objs_of(P.bucket()), size=512, tags=['prop', 'bucket', 'artillery'],
                frame='sponge bucket r 0.17 h 0.32 with water and a rope handle, origin on the ground')


def rope_coil():
    return dict(objs=objs_of(P.rope_coil()), size=512, tags=['prop', 'rope'],
                frame='a coil of hemp rope r 0.2, origin on the ground at its centre')


def torch():
    c = lib()
    P.torch('torch', c, lit=False)
    return dict(objs=objs_of(c), size=512, tags=['prop', 'hand', 'torch'],
                frame='pitch torch, origin at the grip, up +y; head top at 0.47 (the engine draws the flame there)')


def musket():
    return dict(objs=objs_of(P.musket()), size=1024, tags=['prop', 'hand', 'musket', 'weapon'],
                frame='musket with bayonet along +y from the butt plate (origin), 1.70 m; the lock faces +z')


def handkerchief():
    c = lib()
    P.handkerchief('kerchief', c, size=0.34)
    return dict(objs=objs_of(c), size=512, wear=0.0, tags=['prop', 'hand', 'cloth', 'white'],
                frame='white linen handkerchief hanging from the grip (origin), 0.34 m, faces +z')


def white_flag():
    c = lib()
    P.white_flag('wflag', c, pole_h=2.6, w=1.1, h=0.75)
    return dict(objs=objs_of(c), size=1024, wear=0.1, tags=['prop', 'hand', 'flag', 'white'],
                frame='white flag on a 2.6 m pole, origin at the pole foot, the cloth flies toward +x')


def sentence():
    """The sentence paper: a sheet with written lines and a signature, a red wax seal with a ribbon."""
    c = lib()
    pp = C.Part('paper')
    w, h = 0.30, 0.40
    nx, ny = 8, 10
    verts, faces = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / ny
            curl = 0.012 * (1 - v) ** 3 + 0.004 * math.sin(u * 3.1)
            verts.append(((u - 0.5) * w, (v - 0.5) * h, 0.002 + curl))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append([a, a + 1, a + nx + 2, a + nx + 1])
    pp.add(verts, faces, recalc=False)
    po = C.finish_in(pp, c, SC.paper_mat())
    po.modifiers.new('thick', 'SOLIDIFY').thickness = 0.002
    sl = C.Part('seal')
    sx, sy = w * 0.28, -h * 0.36
    sl.add(*C.lathe([(0.0, 0.04), (0.004, 0.038), (0.0075, 0.026), (0.008, 0.0)], 20), C.mat_at((sx, sy, 0.004)))
    sl.add(*C.cylinder(0.022, 0.0, 0.003, 18), C.mat_at((sx, sy, 0.0115)))
    for k, a in enumerate((-0.35, 0.35)):
        sl.box((sx + 0.02 * math.sin(a), sy - 0.05, 0.0035), (0.016, 0.07, 0.0016), C.mat_at((0, 0, 0), rz=a),
               bevel_frac=0.2)
    C.finish_in(sl, c, M.plain('seal_wax', '#8e1f24', rough=0.28, spec=0.6, ao=0.25, haze=False))
    return dict(objs=objs_of(c), size=512, wear=0.1, tags=['prop', 'court', 'paper', 'seal'],
                frame='the sentence sheet 0.30 x 0.40 lying flat (y up), centred, its top edge toward -z, red seal '
                      'lower right (+x, +z), bottom edge curled up')


def seal_stamp():
    """The court's seal stamp (video 20, the judge stamps the sentence on "death"): a turned walnut handle with a knob,
    a brass collar and a brass die, red wax on its face."""
    c = lib()
    hd = C.Part('handle')
    hd.add(*C.lathe([(0.0, 0.0), (0.0, 0.018), (0.03, 0.016), (0.06, 0.011), (0.09, 0.012), (0.11, 0.02),
                     (0.125, 0.022), (0.14, 0.016), (0.142, 0.0)], 24), C.mat_at((0, 0, 0.03)))
    C.finish_in(hd, c, M.wood('stamp_walnut', '#6a4228', '#3e2416', axis='Z', scale=3.0, rough=0.5, ao=0.4))
    br = C.Part('brass')
    br.add(*C.cylinder(0.034, 0.008, 0.03, 28), C.mat_at((0, 0, 0)))
    br.add(*C.cylinder(0.022, 0.028, 0.036, 24), C.mat_at((0, 0, 0)))
    C.finish_in(br, c, M.metal('stamp_brass', '#b8903e', patina='#5a4a2a', rough=0.32))
    wx = C.Part('wax')
    wx.add(*C.cylinder(0.031, 0.0, 0.008, 28), C.mat_at((0, 0, 0)))
    C.finish_in(wx, c, M.plain('stamp_wax', '#8e1f24', rough=0.3, spec=0.6, ao=0.25, haze=False))
    return dict(objs=objs_of(c), size=512, wear=0.15, tags=['prop', 'court', 'hand', 'seal'],
                frame='seal stamp standing on its die face (origin at the face centre), handle up +z in Blender '
                      '(+y in three.js), 0.17 m tall')


# ================================================================ hats (frame: the seat line on the head, R = 0.31)
def _hat(who: str):
    c = lib()
    lk = dict(CA.LOOKS[who])
    lk['_who'] = who
    # the plume at 0.6 of the Blender cast's: on the engine's smaller card head the full fan stood a head tall
    if lk.get('plumeH'):
        lk['plumeH'] = lk['plumeH'] * 0.6
    kind = lk['hat']
    pieces = {'bicorne': H.bicorne, 'helmet': H.helmet, 'bearskin': H.bearskin, 'felt': H.felt_hat}[kind](lk, CA.R)
    for part, mat in pieces:
        part.name = f'{who}.{part.name}'
        C.finish_in(part, c, mat)
    return c, kind


def hat(who: str):
    def make():
        c, kind = _hat(who)
        return dict(objs=objs_of(c), size=1024, wear=0.25, normal=True, tags=['hat', kind, who],
                    frame=f'{kind} for a head of radius 0.31 (scale by r / 0.31); origin on the seat line 0.55 r above '
                          'the head centre; front +z')
    return make


# ================================================================ sets
def plank_mat():
    return M.wood('lib_plank', '#a79c8d', '#7b7165', axis='X', scale=1.3, rough=0.85, ao=0.4, var=True, streak=0.6)


def beam_mat():
    return M.wood('lib_beam', '#6a5e52', '#40382f', axis='Y', scale=0.9, rough=0.85, ao=0.55, var=True)


def pile_mat():
    """dark wet pile wood: darker and greener toward the water"""
    def make():
        mat, nt = M.new_mat('lib_pile')
        x, y, z = M.sep(nt, M.coord(nt, 'Object'))
        n = M.noise(nt, M.coord(nt, 'Object', (8, 8, 0.8)), 1.6, 5.0, 0.6)
        wood = M.mix_col(nt, M.smooth(nt, n, 0.3, 0.7), '#3c342c', '#5e5446')
        wet = M.smooth(nt, z, -1.6, -2.4)
        c = M.mix_col(nt, M.math_op(nt, 'MULTIPLY', wet, 0.85), wood, '#26302a')
        c = M.ao_darken(nt, c, 0.5, 0.3)
        b = M.noise(nt, M.coord(nt, 'Object', (30, 30, 3)), 2.0, 2.0)
        return M.finish(mat, nt, M.bsdf(nt, c, 0.8, spec=0.3, normal=M.bump(nt, b, 0.2, 0.005)))
    return M.cached('lib_pile', make)


def bridge_bay():
    """One 8 m bay of the Tabor bridge: 34 planks across the deck (w 4.0, top at 0), two stringers, rails with posts
    every 2 m, and a pile bent at the bay's centre (cap beam, four piles to below the water at -2.6, cross braces)."""
    c = lib()
    rng = random.Random(1805)
    W, L, T, BW, GAP, WATER = 4.0, 8.0, 0.07, 0.22, 0.0153, -2.6
    pl = C.Part('planks')
    n = int(L / (BW + GAP))
    for i in range(n):
        y = -L / 2 + (i + 0.5) * (BW + GAP)
        dx = rng.uniform(-0.03, 0.03)
        dz = -rng.uniform(0.001, 0.007)
        pl.box((dx, y, -T / 2 + dz), (W, BW, T), C.mat_at((0, 0, 0), rz=rng.uniform(-0.0015, 0.0015),
                                                         rx=rng.uniform(-0.01, 0.01)),
               bevel_frac=0.12, var=rng.uniform(0.82, 1.12))
    C.finish_in(pl, c, plank_mat())
    fr = C.Part('frame')
    for s in (-1, 1):
        fr.box((s * (W / 2 - 0.25), 0, -0.07 - 0.17), (0.26, L, 0.34), bevel_frac=0.04, var=rng.uniform(0.9, 1.05))
    fr.box((0, 0, -0.62), (W + 0.6, 0.32, 0.2), bevel_frac=0.06)
    for s in (-1, 1):
        for y in (-3.0, -1.0, 1.0, 3.0):
            fr.box((s * (W / 2 - 0.06), y, 0.5), (0.1, 0.1, 1.0), bevel_frac=0.1, var=rng.uniform(0.88, 1.08))
        fr.box((s * (W / 2 - 0.06), 0, 1.0), (0.12, L, 0.09), bevel_frac=0.12)
        fr.box((s * (W / 2 - 0.06), 0, 0.55), (0.06, L, 0.07), bevel_frac=0.12)
    C.finish_in(fr, c, beam_mat())
    pi = C.Part('piles')
    for k in (-0.42, -0.14, 0.14, 0.42):
        pi.add(*C.cylinder(0.13, WATER - 1.0, -0.6, 12, 0.12), C.mat_at((k * W, 0, 0)))
    bl = math.hypot(W * 0.84, -0.62 - WATER)
    for s in (-1, 1):
        a = math.atan2(W * 0.84, -0.62 - WATER)
        pi.box((0, 0.08 * s, (WATER - 0.62) / 2), (0.1, 0.1, bl), C.mat_at((0, 0, 0), ry=s * a), bevel_frac=0.1)
    C.finish_in(pi, c, pile_mat())
    return dict(objs=objs_of(c), size=2048, wear=0.35, tags=['set', 'bridge', 'deck', 'wood'],
                frame='one 8 m bay, deck along z from +4 to -4 (centred), w 4.0, deck top at y 0, water at y -2.6; '
                      'tile it every 8 m')


def ground_mat():
    """trodden gun-park earth: grey-brown dirt, darker damp patches, worn grass at the edges, wheel ruts (x -0.3, 0.9)"""
    def make():
        mat, nt = M.new_mat('lib_yard')
        co = M.coord(nt, 'Object')
        x, y, z = M.sep(nt, co)
        n = M.noise(nt, M.coord(nt, 'Object', (0.35, 0.35, 0.35)), 1.0, 5.0, 0.6, 0.3)
        dirt = M.mix_col(nt, M.smooth(nt, n, 0.35, 0.7), '#5f5548', '#7d7060')
        edge = M.math_op(nt, 'MAXIMUM', M.smooth(nt, M.math_op(nt, 'ABSOLUTE', x), 3.2, 6.2),
                         M.smooth(nt, M.math_op(nt, 'ABSOLUTE', y), 6.0, 8.0))
        g = M.noise(nt, M.coord(nt, 'Object', (1.4, 1.4, 1.4)), 1.0, 4.0)
        grass = M.math_op(nt, 'MULTIPLY', edge, M.smooth(nt, g, 0.35, 0.6))
        c = M.mix_col(nt, grass, dirt, '#66703f')
        rut = M.math_op(nt, 'MAXIMUM', M.smooth(nt, M.math_op(nt, 'ABSOLUTE', M.math_op(nt, 'ADD', x, 0.3)), 0.16, 0.06),
                        M.smooth(nt, M.math_op(nt, 'ABSOLUTE', M.math_op(nt, 'SUBTRACT', x, 0.9)), 0.16, 0.06))
        c = M.mix_col(nt, M.math_op(nt, 'MULTIPLY', rut, 0.55), c, '#463e35')
        f = M.noise(nt, M.coord(nt, 'Object', (9, 9, 9)), 1.0, 3.0)
        gg = M.N(nt, 'ShaderNodeMapRange', {'Value': f, 'To Min': 0.9, 'To Max': 1.06}).outputs[0]
        c = M.mix_col(nt, 1.0, c, M.N(nt, 'ShaderNodeCombineColor', {0: gg, 1: gg, 2: gg}).outputs[0], 'MULTIPLY')
        return M.finish(mat, nt, M.bsdf(nt, c, 0.95, spec=0.2, normal=M.bump(nt, f, 0.25, 0.01)))
    return M.cached('lib_yard', make)


def cobble_mat():
    def make():
        mat, nt = M.new_mat('lib_cobble')
        x, y, z = M.sep(nt, M.coord(nt, 'Object'))
        # rounded setts of random size: a Voronoi cell per stone, its edge distance is the mortar
        vo = M.N(nt, 'ShaderNodeTexVoronoi', {'Vector': M.coord(nt, 'Object', (4.6, 5.4, 4.6)), 'Randomness': 0.45},
                 feature='DISTANCE_TO_EDGE', voronoi_dimensions='3D').outputs['Distance']
        stone = M.smooth(nt, vo, 0.03, 0.14)
        vc = M.N(nt, 'ShaderNodeTexVoronoi', {'Vector': M.coord(nt, 'Object', (4.6, 5.4, 4.6)), 'Randomness': 0.45},
                 feature='F1', voronoi_dimensions='3D').outputs['Color']
        wn = M.N(nt, 'ShaderNodeRGBToBW', {0: vc}).outputs[0]
        sc = M.mix_col(nt, wn, '#a39885', '#c9bea8')
        c = M.mix_col(nt, stone, '#8a7f6e', sc)
        c = M.ao_darken(nt, c, 0.25, 0.1)
        return M.finish(mat, nt, M.bsdf(nt, c, 0.85, spec=0.3, normal=M.bump(nt, stone, 0.22, 0.02)))
    return M.cached('lib_cobble', make)


def yard_ground():
    """The gun park's ground (13 x 16 m) between the bridge end and the guns, with the cobbled apron where the road
    meets the bridge (6 x 2.6 m at the bridge end)."""
    c = lib()
    rng = random.Random(4)
    g = C.Part('yard')

    def h(x, y):
        # a gentle 6 mm unevenness: the engine's people stand at y 0 and their contact shade must not sink
        return 0.004 * math.sin(x * 1.7 + y * 0.6) + 0.002 * math.sin(x * 4.1 - y * 3.3) + rng.uniform(-0.0005, 0.0005)
    g.add(*C.grid(52, 64, 13.0, 16.0, h))
    C.finish_in(g, c, ground_mat())
    ap = C.Part('apron')
    ap.box((0, 6.7, 0.006), (6.0, 2.6, 0.04), bevel_frac=0.2)
    C.finish_in(ap, c, cobble_mat())
    return dict(objs=objs_of(c), size=2048, wear=0.0, tags=['set', 'ground', 'bank', 'dirt'],
                frame='13 x 16 m, centred, ground at y 0 (+-6 mm); the cobbled apron (6 x 2.6 m) at z -6.7 (the bridge end); '
                      'ruts along z at x -0.3 and 0.9')


def guardhouse():
    return dict(objs=objs_of(P.guardhouse()), size=2048, wear=0.3, tags=['set', 'building', 'bank', 'guardhouse'],
                frame='6 x 4 m guardhouse, origin on the ground at its centre, door toward +z')


def sentry_box():
    return dict(objs=objs_of(P.sentry_box()), size=1024, tags=['set', 'bank', 'sentry'],
                frame='black and yellow sentry box 1.0 x 0.9 x 2.8, origin on the ground, open toward +z')


def clump_leaves(name='lib_poplar_clumps'):
    """poplar leaves in November: muted gold, ochre-orange and olive-gold per clump (the 'var' of each clump picks
    the colour), light AO, a soft fine bump: autumn, muted but not muddy (doc 29)"""
    def make():
        mat, nt = M.new_mat(name)
        a = M.attr(nt, 'var')
        ramp = M.N(nt, 'ShaderNodeValToRGB', {'Fac': a})
        cr = ramp.color_ramp
        cols = [(0.0, '#8f8a4e'), (0.3, '#b39246'), (0.6, '#c29a50'), (0.85, '#b47b3e'), (1.0, '#a5703a')]
        cr.elements[0].position, cr.elements[0].color = cols[0][0], M.rgba(cols[0][1])
        cr.elements[1].position, cr.elements[1].color = cols[-1][0], M.rgba(cols[-1][1])
        for pos, col in cols[1:-1]:
            e = cr.elements.new(pos)
            e.color = M.rgba(col)
        n = M.noise(nt, M.coord(nt, 'Object', (3.0, 3.0, 3.0)), 2.0, 3.0)
        g = M.N(nt, 'ShaderNodeMapRange', {'Value': n, 'To Min': 0.88, 'To Max': 1.08}).outputs[0]
        c = M.mix_col(nt, 1.0, ramp.outputs['Color'], M.N(nt, 'ShaderNodeCombineColor', {0: g, 1: g, 2: g}).outputs[0],
                      'MULTIPLY')
        c = M.ao_darken(nt, c, 0.3, 1.0)
        fine = M.noise(nt, M.coord(nt, 'Object', (14, 14, 14)), 3.0, 3.0)
        return M.finish(mat, nt, M.bsdf(nt, c, 0.85, spec=0.25, sheen=0.4, sheen_tint=M.rgba('#efe2b8'),
                                         normal=M.bump(nt, fine, 0.5, 0.04)))
    return M.cached(name, make)


def poplar(seed: int, height: float = 12.0, slim: float = 1.0, hue: float = 0.0):
    """a Lombardy poplar: a tall slim column that tapers to a point, built from ~170 soft leaf clumps round a thin
    trunk; seed varies the shape, slim the width, hue shifts the clump colours toward olive (-) or orange (+)"""
    def make():
        c = lib()
        rng = random.Random(seed)
        tr = C.Part('trunk')
        tr.add(*C.cylinder(0.16, -0.2, height * 0.3, 8, 0.07))
        C.finish_in(tr, c, M.wood('lib_bark', '#6e675b', '#4a453d', axis='Z', scale=1.0, rough=0.95))
        fo = C.Part('leaves')
        for k in range(170):
            t = rng.uniform(0.04, 0.99) ** 0.9
            r = 1.05 * slim * math.sin(math.pi * min(1.0, 0.15 + t * 1.1)) ** 0.7 * (1 - t) ** 0.45 + 0.12
            a = rng.uniform(0, TAU)
            d = r * rng.uniform(0.45, 0.85)
            cr = rng.uniform(0.28, 0.46) * (0.65 + 0.55 * (1 - t))
            v, f = C.sphere(1.0, 8, 6)
            jit = [(x * cr * (1 + 0.15 * math.sin(5 * y + k)), y * cr * (1 + 0.15 * math.sin(4 * z + k)),
                    z * cr * 1.35) for x, y, z in v]
            var = min(1.0, max(0.0, rng.random() * 0.9 + hue + 0.05 * math.sin(seed + k)))
            fo.add(jit, f, C.mat_at((d * math.cos(a), d * math.sin(a), height * (0.1 + 0.88 * t))), var=var)
        C.finish_in(fo, c, clump_leaves(), sharp_deg=80)
        return dict(objs=objs_of(c), size=1024, wear=0.0, tags=['background', 'tree', 'poplar'],
                    frame=f'a slim Lombardy poplar in November, {height:g} m, origin on the ground')
    return make


def hull_mat():
    """tarred oak hull planking: horizontal strakes (Object z), lighter worn rims, a dark wet band at the waterline"""
    def make():
        mat, nt = M.new_mat('lib_hull')
        x, y, z = M.sep(nt, M.coord(nt, 'Object'))
        stk = M.math_op(nt, 'FRACT', M.math_op(nt, 'MULTIPLY', z, 5.5))
        seam = M.smooth(nt, stk, 0.0, 0.08)
        g = M.noise(nt, M.coord(nt, 'Object', (0.8, 8.0, 8.0)), 2.0, 5.0, 0.6)
        wood = M.mix_col(nt, M.smooth(nt, g, 0.3, 0.7), '#4e4034', '#6e5a46')
        c = M.mix_col(nt, seam, '#2a221c', wood)
        wet = M.smooth(nt, z, 0.12, -0.05)
        c = M.mix_col(nt, M.math_op(nt, 'MULTIPLY', wet, 0.7), c, '#2c2a24')
        c = M.ao_darken(nt, c, 0.4, 0.3)
        return M.finish(mat, nt, M.bsdf(nt, c, 0.7, spec=0.35, normal=M.bump(nt, seam, 0.3, 0.01)))
    return M.cached('lib_hull', make)


def barge():
    """a Danube cargo barge, 7 m: a lofted hull with sheer (bow and stern rise), a flat bottom, a raked bow, a
    transom, plank strakes and a rubbing strake, a deck at 0.5 m, a cabin with a pitched roof aft, a mast with a
    furled sail, a steering oar, barrels and sacks. Along +x (bow), waterline at 0."""
    c = lib()
    L = 7.0
    hull = C.Part('hull')
    st = 15
    rings = []
    for i in range(st + 1):
        t = i / st                       # 0 stern .. 1 bow
        xx = -L / 2 + L * t
        beam = 1.15 * (1 - (2 * t - 1) ** 8) ** 0.5 * (0.35 + 0.65 * (1 - max(0.0, t - 0.7) / 0.3 * 0.75)) + 0.06
        if t < 0.08:
            beam *= 0.85 + 1.9 * t
        sheer = 0.85 + 0.35 * (2 * t - 1) ** 4 + (0.25 * max(0.0, t - 0.85) / 0.15)
        bot = -0.38 + 0.25 * max(0.0, t - 0.8) / 0.2
        sec = []
        for k, (u, v) in enumerate(((-1.0, 1.0), (-1.02, 0.6), (-0.96, 0.25), (-0.8, 0.05), (-0.4, 0.0),
                                    (0.4, 0.0), (0.8, 0.05), (0.96, 0.25), (1.02, 0.6), (1.0, 1.0))):
            sec.append((xx, u * beam, bot + (sheer - bot) * v))
        rings.append(sec)
    verts, faces = [], []
    for r in rings:
        verts += r
    n = len(rings[0])
    for i in range(st):
        for k in range(n - 1):
            a = i * n + k
            faces.append([a, a + 1, a + n + 1, a + n])
    faces.append([k for k in range(n)][::-1])              # transom
    faces.append([st * n + k for k in range(n)])            # bow plank
    hull.add(verts, faces, recalc=True)
    C.finish_in(hull, c, hull_mat())
    rim = C.Part('rails')
    for side in (-1, 1):
        pts = [(r[9 if side > 0 else 0][0], r[9 if side > 0 else 0][1] * 1.01, r[9 if side > 0 else 0][2] - 0.02)
               for r in rings]
        rim.add(*C.tube(pts, 0.05, 6))
        pts2 = [(p[0], p[1] * 1.0, p[2] - 0.28) for p in pts]
        rim.add(*C.tube(pts2, 0.035, 6))
    C.finish_in(rim, c, M.wood('lib_rail', '#5a4634', '#3a2e24', axis='X', scale=1.5))
    dk = C.Part('deck')
    for k in range(-5, 6):
        dk.box((0.1, k * 0.2, 0.47), (L * 0.84, 0.19, 0.05), bevel_frac=0.15, var=0.9 + 0.02 * (k % 4))
    C.finish_in(dk, c, M.wood('lib_bargedeck', '#8a7a64', '#6a5c4a', axis='X', scale=1.6, var=True))
    cab = C.Part('cabin')
    cab.box((-2.1, 0, 1.05), (1.6, 1.6, 1.1), bevel_frac=0.03)
    C.finish_in(cab, c, M.wood('lib_cabin', '#7d6c58', '#5c4f40', axis='Z', scale=2.0))
    roof = C.Part('roof')
    v = [(-2.95, -0.95, 1.6), (-1.25, -0.95, 1.6), (-1.25, 0.95, 1.6), (-2.95, 0.95, 1.6), (-2.95, 0, 2.05),
         (-1.25, 0, 2.05)]
    roof.add(v, [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)])
    C.finish_in(roof, c, P.roof_tiles('lib_barge_roof', '#6a5a4e', '#56483e'))
    dr = C.Part('door')
    dr.box((-1.29, 0, 0.95), (0.04, 0.55, 0.85), bevel_frac=0.1)
    C.finish_in(dr, c, M.plain('lib_door_green', '#3d5a48', rough=0.6, ao=0.3))
    mast = C.Part('mast')
    mast.add(*C.cylinder(0.08, 0.45, 5.5, 8, 0.05), C.mat_at((0.9, 0, 0)))
    mast.add(*C.cylinder(0.05, 0.0, 2.6, 8, 0.04), C.mat_at((0.9, 0, 3.4), ry=math.pi / 2 * 0.0, rx=math.pi / 2))
    mast.add(*C.cylinder(0.045, -1.6, 0.0, 8, 0.05), C.mat_at((-3.4, 0.0, 0.9), ry=1.1))
    C.finish_in(mast, c, M.wood('pole_wood', '#6a5642', '#4a3c2f', axis='Z', scale=3.0))
    sail = C.Part('sail')
    sail.add(*C.cylinder(0.12, -1.25, 1.25, 10, 0.1), C.mat_at((0.9, 0, 4.4), rx=math.pi / 2))
    C.finish_in(sail, c, M.cloth('lib_sail', '#d8ccb0', band=0.0, sheen=0.3))
    cargo = C.Part('cargo')
    rng = random.Random(3)
    for k in range(4):
        cargo.add(*C.cylinder(0.24, 0.5, 1.1, 14, 0.2), C.mat_at((1.8 + (k % 2) * 0.55, -0.35 + (k // 2) * 0.6, 0)))
    for k in range(5):
        cargo.add(*C.sphere(1.0, 12, 8, sx=0.38, sy=0.26, sz=0.18), C.mat_at((-0.2 + k * 0.32, rng.uniform(-0.4, 0.4),
                                                                              0.62 + 0.05 * (k % 2))))
    C.finish_in(cargo, c, M.plain('cargo_sacking', '#a89b80', rough=0.95, grain=0.1))
    return dict(objs=objs_of(c), size=1024, tags=['background', 'boat', 'river', 'barge'],
                frame='a 7 m Danube barge along +x (bow), waterline at y 0, deck at 0.5 (people stand there), cabin aft')


def town_mat(name, wall):
    """baroque plaster: the wall colour with soft window marks (a quarter darker, warm grey, never black) and a pale
    cornice band under the eaves"""
    def make():
        mat, nt = M.new_mat(name)
        x, y, z = M.sep(nt, M.coord(nt, 'Object'))
        wx = M.math_op(nt, 'FRACT', M.math_op(nt, 'MULTIPLY', M.math_op(nt, 'ADD', x, y), 0.55))
        wz = M.math_op(nt, 'FRACT', M.math_op(nt, 'MULTIPLY', z, 0.34))
        win = M.math_op(nt, 'MULTIPLY', M.math_op(nt, 'MULTIPLY', M.math_op(nt, 'GREATER_THAN', wx, 0.38),
                                                  M.math_op(nt, 'LESS_THAN', wx, 0.66)),
                        M.math_op(nt, 'MULTIPLY', M.math_op(nt, 'GREATER_THAN', wz, 0.3),
                                  M.math_op(nt, 'LESS_THAN', wz, 0.78)))
        win = M.math_op(nt, 'MULTIPLY', win, M.math_op(nt, 'GREATER_THAN', z, 1.2))
        a = M.attr(nt, 'var')
        base = M.mix_col(nt, 1.0, wall, M.N(nt, 'ShaderNodeCombineColor', {0: a, 1: a, 2: a}).outputs[0], 'MULTIPLY')
        c = M.mix_col(nt, M.math_op(nt, 'MULTIPLY', win, 0.42), base, '#6f6a66')
        c = M.ao_darken(nt, c, 0.3, 2.5)
        return M.finish(mat, nt, M.bsdf(nt, c, 0.9, spec=0.2))
    return M.cached(name, make)


WALLS = {'cream': '#e4d7bd', 'ochre': '#dcc193', 'rose': '#dcc4b6', 'grey': '#cbc6bc', 'white': '#ece7dc'}


def house(rng, walls, roofs, chim, xc, yc, w, d, hh, kind):
    """one house: walls box, a gable, hip or mansard roof (ridge along x), two or three chimneys"""
    k = rng.choice(list(walls))
    walls[k].box((xc, yc, hh / 2), (w - 0.2, d, hh), bevel_frac=0.0, var=rng.uniform(0.92, 1.05))
    ov, rh = 0.35, rng.uniform(2.6, 4.2)
    x0, x1, y0, y1 = xc - w / 2 + 0.05, xc + w / 2 - 0.05, yc - d / 2 - ov, yc + d / 2 + ov
    if kind == 'mansard':
        m = 0.28 * d
        v = [(x0, y0, hh), (x1, y0, hh), (x1, y1, hh), (x0, y1, hh),
             (x0 + 0.3, y0 + m, hh + rh * 0.7), (x1 - 0.3, y0 + m, hh + rh * 0.7), (x1 - 0.3, y1 - m, hh + rh * 0.7),
             (x0 + 0.3, y1 - m, hh + rh * 0.7), (x0 + 0.8, yc, hh + rh)]
        f = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8)]
    elif kind == 'hip':
        v = [(x0, y0, hh), (x1, y0, hh), (x1, y1, hh), (x0, y1, hh), (x0 + d * 0.45, yc, hh + rh),
             (x1 - d * 0.45, yc, hh + rh)]
        f = [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)]
    else:
        v = [(x0, y0, hh), (x1, y0, hh), (x1, y1, hh), (x0, y1, hh), (x0, yc, hh + rh), (x1, yc, hh + rh)]
        f = [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)]
        walls[k].add([(x0, y0 + ov, hh), (x0, y1 - ov, hh), (x0, yc, hh + rh - 0.2)], [(0, 1, 2)])
        walls[k].add([(x1, y1 - ov, hh), (x1, y0 + ov, hh), (x1, yc, hh + rh - 0.2)], [(0, 1, 2)])
    roofs.add(v, f, var=rng.uniform(0.85, 1.12))
    for j in range(rng.choice((2, 2, 3))):
        cx = xc + rng.uniform(-w * 0.35, w * 0.35)
        cy = yc + rng.uniform(-d * 0.2, d * 0.2)
        chim.box((cx, cy, hh + rh * 0.55 + 0.7), (0.55, 0.55, 1.6), bevel_frac=0.05)


def far_vienna():
    """Vienna's waterfront across the river, 180 m wide: a stone quay wall at the water, four rows of baroque houses
    in five plaster colours with gable, hip and mansard roofs in red-brown tile and grey slate, chimneys, soft window
    marks, and a small domed church with two towers. Meant 80-150 m away: thin haze, about 2:1 contrast."""
    c = lib()
    rng = random.Random(1809)
    walls = {k: C.Part(f'walls_{k}') for k in WALLS}
    roofs_tile, roofs_slate, chim = C.Part('roofs_tile'), C.Part('roofs_slate'), C.Part('chimneys')
    for row in range(4):
        y = row * 10.0 + rng.uniform(-1, 1)
        x = -90.0 + rng.uniform(0, 4)
        while x < 90:
            w = rng.uniform(6, 12)
            if -38 < x + w / 2 < -22 and row in (1, 2):       # leave the church its square
                x += w
                continue
            d = rng.uniform(7, 9)
            hh = rng.uniform(8, 12) + row * 1.5
            kind = rng.choice(('gable', 'gable', 'hip', 'mansard'))
            house(rng, walls, roofs_slate if rng.random() < 0.3 else roofs_tile, chim, x + w / 2, y, w, d, hh, kind)
            x += w + rng.uniform(0.0, 0.8)
    for k, p in walls.items():
        if p.bm.faces:
            C.finish_in(p, c, town_mat(f'lib_town2_{k}', WALLS[k]))
    C.finish_in(roofs_tile, c, P.roof_tiles('lib_town2_tile', '#a0604a', '#86503e'))
    C.finish_in(roofs_slate, c, P.roof_tiles('lib_town2_slate', '#8a8a90', '#74747c'))
    C.finish_in(chim, c, M.plain('lib_chimney', '#b8a898', rough=0.9, ao=0.4))
    # a baroque church: nave, two towers with onion caps, a dome on a drum
    ch, cu = C.Part('church'), C.Part('church_copper')
    x, y = -30.0, 15.0
    ch.box((x, y, 8), (14, 22, 16))
    for s in (-1, 1):
        ch.box((x + s * 5, y - 10, 13), (4.5, 4.5, 26))
        cu.add(*C.lathe([(26, 2.6), (27.5, 2.9), (29, 1.8), (30.5, 0.6), (31.5, 0.2), (33, 0.0)], 16),
               C.mat_at((x + s * 5, y - 10, 0)))
    ch.add(*C.cylinder(4.2, 16, 21, 24), C.mat_at((x, y + 3, 0)))
    cu.add(*C.lathe([(21, 4.6), (23, 4.4), (25.5, 3.2), (27, 1.4), (27.6, 0.0)], 24), C.mat_at((x, y + 3, 0)))
    C.finish_in(ch, c, town_mat('lib_town2_church', '#e6dcc6'))
    C.finish_in(cu, c, M.metal('lib_copper', '#7a9a88', rough=0.6, metallic=0.2, patina='#66897a'))
    # the quay: a stone wall along the water with steps, 28.5 m in front of the first row
    q = C.Part('quay')
    q.box((0, -28.5, -1.15), (186, 1.4, 3.1), bevel_frac=0.02)
    for x in (-60.0, -10.0, 40.0):
        for j in range(5):
            q.box((x, -29.4 - j * 0.3, -1.6 + j * 0.42 - 1.0), (5.0, 0.32, 0.42), bevel_frac=0.05)
    C.finish_in(q, c, M.plain('quay_stone', '#a39b8d', rough=0.9, grain=0.12, grain_scale=0.6, ao=0.5))
    return dict(objs=objs_of(c), size=2048, wear=0.0, normal=False, tags=['background', 'town', 'vienna'],
                frame='180 m of waterfront: the quay wall at z +28.5 (top at y 0.4, foot in the water at -2.7), four '
                      'rows of houses from z 0 back to -32, ground at y 0; meant 80-150 m away in thin haze')


def vienna_skyline():
    """The skyline behind the waterfront: St Stephen's cathedral (the tall gothic south tower and spire, the steep
    patterned roof), a great green dome on a drum with a lantern and two columns beside it, palace blocks with
    mansard roofs. Meant 200-260 m away in more haze."""
    c = lib()
    rng = random.Random(7)
    st, roof, cu, blk = C.Part('stephan'), C.Part('stephan_roof'), C.Part('copper'), C.Part('palaces')
    x, y = 30.0, 0.0
    st.box((x - 22, y, 14), (46, 18, 28))                                     # nave
    rv = [(x - 45, y - 9, 28), (x + 1, y - 9, 28), (x + 1, y + 9, 28), (x - 45, y + 9, 28), (x - 45, y, 46), (x + 1, y, 46)]
    roof.add(rv, [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)])
    for j, (z0, z1, w) in enumerate(((0, 40, 13), (40, 62, 10), (62, 76, 7))):   # the tower in stages
        st.box((x + 8, y - 4, (z0 + z1) / 2), (w, w, z1 - z0), bevel_frac=0.02)
        for s in (-1, 1):
            st.box((x + 8 + s * w / 2, y - 4 - w / 2, z1 + 1.5), (0.8, 0.8, 3.0))
    st.add(*C.lathe([(76, 3.6), (88, 2.4), (100, 1.2), (110, 0.35), (113, 0.0)], 8), C.mat_at((x + 8, y - 4, 0)))
    gx, gy = -40.0, 6.0                                                       # the domed church
    st.box((gx, gy, 13), (30, 22, 26))
    st.add(*C.cylinder(8.5, 26, 38, 32), C.mat_at((gx, gy, 0)))
    cu.add(*C.lathe([(38, 9.2), (42, 8.8), (46, 7.2), (50, 4.4), (52.5, 1.8), (53, 0.0)], 32), C.mat_at((gx, gy, 0)))
    st.add(*C.cylinder(1.8, 53, 59, 12), C.mat_at((gx, gy, 0)))
    cu.add(*C.lathe([(59, 2.2), (61, 1.6), (63, 0.4), (65, 0.0)], 12), C.mat_at((gx, gy, 0)))
    for s in (-1, 1):
        st.add(*C.cylinder(2.0, 0, 34, 16), C.mat_at((gx + s * 21, gy - 9, 0)))
        cu.add(*C.lathe([(34, 2.4), (36, 1.6), (37.5, 0.0)], 12), C.mat_at((gx + s * 21, gy - 9, 0)))
    x0 = -120.0
    while x0 < 120:                                                           # palace blocks between them
        w = rng.uniform(14, 26)
        if abs(x0 + w / 2 - 30) < 32 or abs(x0 + w / 2 + 40) < 24:
            x0 += w
            continue
        hh = rng.uniform(16, 24)
        yb = rng.uniform(-6, 10)
        blk.box((x0 + w / 2, yb, hh / 2), (w - 1, 16, hh), var=rng.uniform(0.92, 1.05))
        roof.add([(x0 + 0.5, yb - 8.5, hh), (x0 + w - 0.5, yb - 8.5, hh), (x0 + w - 0.5, yb + 8.5, hh),
                  (x0 + 0.5, yb + 8.5, hh), (x0 + 3, yb, hh + 5), (x0 + w - 3, yb, hh + 5)],
                 [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)])
        x0 += w + rng.uniform(1, 5)
    C.finish_in(st, c, town_mat('lib_skyline_stone', '#d9cfbb'))
    C.finish_in(blk, c, town_mat('lib_skyline_palace', '#e2d6bf'))
    C.finish_in(roof, c, P.roof_tiles('lib_skyline_roof', '#8a6a58', '#6e5a50'))
    C.finish_in(cu, c, M.metal('lib_copper', '#7a9a88', rough=0.6, metallic=0.2, patina='#66897a'))
    return dict(objs=objs_of(c), size=2048, wear=0.0, normal=False, tags=['background', 'town', 'vienna', 'skyline'],
                frame='240 m of skyline, ground at y 0, front at z +9: St Stephen\'s spire (113 m) at x +38, the '
                      'great dome (65 m) at x -40; meant 200-260 m away, scale it down to fit the frame')


def sky_dome():
    """A unit sphere (inside faces drawn by the engine) with the painted equirect day sky (sky.py, doc 29 recipe):
    deep blue to a pale horizon, soft three-tone clouds. Not baked: the picture is the texture."""
    import numpy as np
    import sky as S
    path = os.path.join(C.SRC_DIR, 'lib', 'sky_day_src.jpg')
    S.paint(path, seed=S.SEED, sun_az=200.0)
    img = bpy.data.images.load(path)
    img.scale(2048, 1024)
    c = lib()
    p = C.Part('sky')
    nu, nv = 64, 24
    verts, faces = [], []
    for j in range(nv + 1):
        el = -0.12 + (math.pi / 2 + 0.12) * j / nv
        for i in range(nu + 1):
            a = TAU * i / nu
            verts.append((math.cos(el) * math.cos(a), math.cos(el) * math.sin(a), math.sin(el)))
    for j in range(nv):
        for i in range(nu):
            q = j * (nu + 1) + i
            faces.append([q, q + 1, q + nu + 2, q + nu + 1])
    p.add(verts, faces, recalc=False)
    ob = C.finish_in(p, c, None)
    me = ob.data
    uvl = me.uv_layers.new(name='UVMap')
    for poly in me.polygons:
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            a = math.atan2(v.y, v.x) % TAU
            # the seam: faces whose loops straddle a = 0 take u > 1 on the far side
            el = math.asin(max(-1.0, min(1.0, v.z)))
            uvl.data[li].uv = (a / TAU, (el + math.pi / 2) / math.pi)
        us = [uvl.data[li].uv[0] for li in poly.loop_indices]
        if max(us) - min(us) > 0.5:
            for li in poly.loop_indices:
                if uvl.data[li].uv[0] < 0.5:
                    uvl.data[li].uv = (uvl.data[li].uv[0] + 1.0, uvl.data[li].uv[1])
    m = bpy.data.materials.new('sky_painted')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bs = nt.nodes.new('ShaderNodeBsdfPrincipled')
    tx = nt.nodes.new('ShaderNodeTexImage')
    tx.image = img
    bs.inputs['Base Color'].default_value = (0, 0, 0, 1)
    nt.links.new(tx.outputs['Color'], bs.inputs['Emission Color'])
    bs.inputs['Emission Strength'].default_value = 1.0
    nt.links.new(bs.outputs[0], out.inputs['Surface'])
    me.materials.append(m)
    del np
    return dict(direct=[ob], tags=['background', 'sky'], size=[2048, 1024],
                frame='unit sphere (scale it to ~400 m, draw its inside, no fog), painted day sky as the emissive map; '
                      'the clouds are lit from azimuth 200 deg (Blender) = three.js direction (-0.94, 0, 0.34): turn '
                      'the dome about y to put that on the sun')


# ---------------------------------------------------------------- the court (three.js layout of CourtShell: back
# wall face at z 0, the room toward +z; Blender y = -three z)
def plaster_mat():
    def make():
        mat, nt = M.new_mat('lib_plaster')
        n = M.noise(nt, M.coord(nt, 'Object', (0.8, 0.8, 0.8)), 1.0, 5.0, 0.6)
        c = M.mix_col(nt, M.smooth(nt, n, 0.3, 0.75), '#d9d2c4', '#ebe6db')
        f = M.noise(nt, M.coord(nt, 'Object', (14, 14, 14)), 1.0, 3.0)
        c = M.ao_darken(nt, c, 0.4, 0.5)
        return M.finish(mat, nt, M.bsdf(nt, c, 0.92, spec=0.2, normal=M.bump(nt, f, 0.08, 0.01)))
    return M.cached('lib_plaster', make)


def panel_mat():
    return M.wood('lib_panel', '#6e4e36', '#4a3324', axis='Z', scale=1.6, rough=0.45, ao=0.55)


def parquet_mat():
    """herringbone-free plank parquet: 0.5 x 1.6 m boards in staggered rows, each its own shade, dark seams"""
    def make():
        mat, nt = M.new_mat('lib_parquet')
        x, y, z = M.sep(nt, M.coord(nt, 'Object'))
        col_i = M.math_op(nt, 'FLOOR', M.math_op(nt, 'DIVIDE', x, 0.25))
        yo = M.math_op(nt, 'ADD', y, M.math_op(nt, 'MULTIPLY', M.math_op(nt, 'MODULO', col_i, 2.0), 0.7))
        row_i = M.math_op(nt, 'FLOOR', M.math_op(nt, 'DIVIDE', yo, 1.4))
        fx = M.math_op(nt, 'FRACT', M.math_op(nt, 'DIVIDE', x, 0.25))
        fy = M.math_op(nt, 'FRACT', M.math_op(nt, 'DIVIDE', yo, 1.4))
        sx = M.math_op(nt, 'MINIMUM', fx, M.math_op(nt, 'SUBTRACT', 1.0, fx))
        sy = M.math_op(nt, 'MINIMUM', fy, M.math_op(nt, 'SUBTRACT', 1.0, fy))
        board = M.math_op(nt, 'MULTIPLY', M.smooth(nt, sx, 0.0, 0.04), M.smooth(nt, sy, 0.0, 0.008))
        cell = M.N(nt, 'ShaderNodeCombineXYZ', {0: col_i, 1: row_i, 2: 0.0}).outputs[0]
        wn = M.N(nt, 'ShaderNodeTexWhiteNoise', {'Vector': cell}, noise_dimensions='3D').outputs['Value']
        g = M.noise(nt, M.coord(nt, 'Object', (14, 0.8, 14)), 2.0, 5.0, 0.6)
        # honey oak (the kit's court floor was honey; a dark parquet sat under the table's shadow darker than the
        # contact shade's own brown, so the shade could not darken it: GROUNDED 0.8 %)
        wood = M.mix_col(nt, M.smooth(nt, g, 0.3, 0.7), '#8c6440', '#b88c5a')
        shade = M.N(nt, 'ShaderNodeMapRange', {'Value': wn, 'To Min': 0.82, 'To Max': 1.12}).outputs[0]
        wood = M.mix_col(nt, 1.0, wood, M.N(nt, 'ShaderNodeCombineColor', {0: shade, 1: shade, 2: shade}).outputs[0],
                         'MULTIPLY')
        c = M.mix_col(nt, M.math_op(nt, 'MULTIPLY', board, 0.85), '#8a6844', wood)   # soft seams
        return M.finish(mat, nt, M.bsdf(nt, c, 0.42, spec=0.45, normal=M.bump(nt, board, 0.35, 0.004)))
    return M.cached('lib_parquet', make)


def velvet():
    return M.cloth('lib_velvet', '#6e1a20', rough=0.7, sheen=0.8, band=0.0)


def court_floor():
    c = lib()
    p = C.Part('floor')
    p.add(*C.grid(4, 4, 11.0, 14.0), C.mat_at((0, -(14.0 / 2 - 2.0), 0)))
    C.finish_in(p, c, parquet_mat())
    # no normal map: the seam bump and dark seams left the contact shades nothing to darken (GROUNDED, doc 30)
    return dict(objs=objs_of(c), size=2048, wear=0.0, normal=False, tags=['set', 'court', 'floor', 'wood'],
                frame='11 x 14 m parquet, top at y 0, from z -2 to z 12, x centred (CourtShell layout)')


def court_walls():
    """The court's back wall (face at z 0), left wall (face at x -4.5) and window wall (x 4.6, three openings at z 1.4,
    3.9, 6.4, 1.3 wide between sill 0.55 and top 3.85): a 1 m wood wainscot with raised panels and a chair rail, white
    plaster above, a cream cornice with a gold fillet, window frames with mullions, stone sills, red velvet curtains
    tied back each side, gold pelmets. 4.2 m high."""
    c = lib()
    Wd, D, Hh, WAIN = 9.0, 9.0, 4.2, 1.0
    WIN = [1.4, 3.9, 6.4]
    win, sill, top = 1.3, 0.55, 3.85
    pl, wn, gd, cr, st, cu = (C.Part(n) for n in ('plaster', 'wainscot', 'gold', 'cornice', 'stone', 'curtains'))

    def wall_x(x0, x1, zc, th, y0=0.0, y1=Hh):       # along three.js x at depth zc (Blender y = -zc)
        L = x1 - x0
        if y0 < WAIN:
            wn.box(((x0 + x1) / 2, -zc, (y0 + min(WAIN, y1)) / 2), (L, th, min(WAIN, y1) - y0), bevel_frac=0.01)
        if y1 > WAIN:
            pl.box(((x0 + x1) / 2, -zc, (max(WAIN, y0) + y1) / 2), (L, th, y1 - max(WAIN, y0)), bevel_frac=0.005)

    def wall_z(xc, z0, z1, th, y0=0.0, y1=Hh):       # along three.js z at x xc
        L = z1 - z0
        if y0 < WAIN:
            wn.box((xc, -(z0 + z1) / 2, (y0 + min(WAIN, y1)) / 2), (th, L, min(WAIN, y1) - y0), bevel_frac=0.01)
        if y1 > WAIN:
            pl.box((xc, -(z0 + z1) / 2, (max(WAIN, y0) + y1) / 2), (th, L, y1 - max(WAIN, y0)), bevel_frac=0.005)
    wall_x(-Wd / 2 - 0.1, Wd / 2 + 0.2, -0.05, 0.1)
    wall_z(-Wd / 2 - 0.05, 0.0, D, 0.1)
    R = Wd / 2 + 0.1
    edges = [0.0]
    for z in WIN:
        edges += [z - win / 2, z + win / 2]
    edges.append(D + 1.5)
    for i in range(0, len(edges), 2):
        wall_z(R, edges[i], edges[i + 1], 0.2)
    wall_z(R, 0.0, D + 1.5, 0.2, 0.0, sill)
    wall_z(R, 0.0, D + 1.5, 0.2, top, Hh)
    # raised panels on the wainscot and the chair rail
    for x in [-4.0 + 0.9 * i for i in range(10)]:
        wn.box((x + 0.05, 0.0 - 0.012, 0.52), (0.7, 0.03, 0.62), bevel_frac=0.3, segs=2)
    for z in [0.5 + 0.9 * i for i in range(10)]:
        wn.box((-Wd / 2 + 0.012, -z, 0.52), (0.03, 0.7, 0.62), bevel_frac=0.3, segs=2)
    wn.box((0.05, -0.02, WAIN), (Wd + 0.2, 0.08, 0.07), bevel_frac=0.3)
    wn.box((-Wd / 2 + 0.02, -D / 2, WAIN), (0.08, D, 0.07), bevel_frac=0.3)
    cr.box((0.05, -0.08, Hh - 0.12), (Wd + 0.2, 0.16, 0.24), bevel_frac=0.25, segs=2)
    cr.box((-Wd / 2 + 0.08, -D / 2, Hh - 0.12), (0.16, D, 0.24), bevel_frac=0.25, segs=2)
    gd.box((0.05, -0.12, Hh - 0.27), (Wd + 0.2, 0.06, 0.04), bevel_frac=0.3)
    gd.box((-Wd / 2 + 0.12, -D / 2, Hh - 0.27), (0.06, D, 0.04), bevel_frac=0.3)
    for z in WIN:
        cr.box((R, -z, (sill + top) / 2), (0.08, 0.07, top - sill), bevel_frac=0.2)
        cr.box((R, -z, sill + (top - sill) * 0.62), (0.08, win, 0.07), bevel_frac=0.2)
        for k in (-1, 1):
            cr.box((R, -(z + k * win / 4), (sill + top) / 2), (0.05, 0.04, top - sill), bevel_frac=0.2)
        st.box((R - 0.16, -z, sill - 0.03), (0.22, win + 0.12, 0.06), bevel_frac=0.15)
        gd.box((R - 0.17, -z, top + 0.14), (0.08, win + 0.8, 0.16), bevel_frac=0.2, segs=2)
        for k in (-1, 1):
            zc = z + k * (win / 2 + 0.17)
            nv, nu = 14, 8
            verts, faces = [], []
            for j in range(nv + 1):
                hy = sill - 0.05 + (top + 0.2 - sill) * j / nv
                tie = 1 - 0.55 * math.exp(-((hy - 1.6) / 0.35) ** 2)
                for i in range(nu + 1):
                    u = i / nu
                    zz = zc + (u - 0.5) * 0.36 * tie
                    xx = R - 0.16 + 0.035 * math.sin(u * TAU * 2.5) * tie
                    verts.append((xx, -zz, hy))
            for j in range(nv):
                for i in range(nu):
                    a = j * (nu + 1) + i
                    faces.append([a, a + 1, a + nu + 2, a + nu + 1])
            cu.add(verts, faces, recalc=False)
            cu.add(*C.tube([(R - 0.13, -(zc - 0.14), 1.6), (R - 0.09, -zc, 1.6), (R - 0.13, -(zc + 0.14), 1.6)], 0.018, 6),
                   None)
    ceil = C.Part('ceiling')
    ceil.box((0.1, -(D / 2 + 0.75), Hh + 0.05), (Wd + 0.4, D + 1.5, 0.1))
    C.finish_in(pl, c, plaster_mat())
    C.finish_in(wn, c, panel_mat())
    C.finish_in(gd, c, M.metal('lib_gilt', '#a8894e', rough=0.4))
    C.finish_in(cr, c, M.plain('lib_cream', '#e6dcc4', rough=0.6, ao=0.45))
    C.finish_in(st, c, M.plain('lib_stone', '#b8b0a0', rough=0.85, grain=0.12, grain_scale=6, ao=0.45))
    cuo = C.finish_in(cu, c, velvet())
    cuo.modifiers.new('thick', 'SOLIDIFY').thickness = 0.03
    C.finish_in(ceil, c, M.plain('lib_ceiling', '#e9e1cf', rough=0.9, ao=0.4))
    return dict(objs=objs_of(c), size=2048, wear=0.25, tags=['set', 'court', 'walls', 'curtains', 'plaster'],
                frame='CourtShell layout: back wall face at z 0, left wall face at x -4.5, window wall at x 4.6 with '
                      'openings at z 1.4 / 3.9 / 6.4 (1.3 wide, 0.55 to 3.85 up), ceiling at 4.2; origin = room x '
                      'centre on the floor at the back wall')


def court_table():
    """The judges' table, 3.0 x 0.85 x 0.62 (the engine's Table), green baize with a 14 cm drop and a gold fringe,
    turned dark legs (open under the cloth, so the contact shade under the table shows, as with the kit's table). Origin on the floor under its centre, the front (cloth side) toward +z."""
    c = lib()
    Wt, Dt, Ht = 3.0, 0.85, 0.62
    tb = C.Part('table')
    tb.box((0, 0, Ht - 0.03), (Wt - 0.04, Dt - 0.04, 0.05), bevel_frac=0.2)
    for x in (-Wt / 2 + 0.12, Wt / 2 - 0.12):
        for y in (-Dt / 2 + 0.1, Dt / 2 - 0.1):
            tb.add(*C.lathe([(0.0, 0.04), (0.08, 0.05), (0.12, 0.035), (0.45, 0.03), (0.52, 0.042), (Ht - 0.04, 0.042),
                             (Ht - 0.04, 0.0)], 10), C.mat_at((x, y, 0)))
    C.finish_in(tb, c, SC.dark_wood())
    cl = C.Part('baize')
    cl.box((0, 0, Ht + 0.004), (Wt + 0.04, Dt + 0.04, 0.012), bevel_frac=0.3)
    cl.box((0, -Dt / 2 - 0.02, Ht - 0.07), (Wt + 0.04, 0.02, 0.14), bevel_frac=0.3)
    for x in (-Wt / 2 - 0.02, Wt / 2 + 0.02):
        cl.box((x, 0, Ht - 0.07), (0.02, Dt + 0.04, 0.14), bevel_frac=0.3)
    C.finish_in(cl, c, M.cloth('lib_baize', '#2f4a37', band=0.0, sheen=0.5))
    fr = C.Part('fringe')
    fr.box((0, -Dt / 2 - 0.03, Ht - 0.15), (Wt + 0.06, 0.025, 0.035), bevel_frac=0.3)
    for x in (-Wt / 2 - 0.03, Wt / 2 + 0.03):
        fr.box((x, 0, Ht - 0.15), (0.025, Dt + 0.06, 0.035), bevel_frac=0.3)
    C.finish_in(fr, c, M.metal('lib_gilt', '#a8894e', rough=0.4))
    return dict(objs=objs_of(c), size=1024, tags=['set', 'court', 'table', 'furniture'],
                frame='3.0 x 0.85 x 0.62 table, origin on the floor at its centre, cloth front toward +z')


def court_chair():
    c = lib()
    SC.chair('chair', c, (0, 0, 0), 0.0)
    return dict(objs=objs_of(c), size=1024, tags=['set', 'court', 'chair', 'furniture'],
                frame='high-backed judge chair, seat 0.55, back 1.43, origin on the floor at its centre, faces +z')


def bookcase():
    c = lib()
    rng = random.Random(11)
    Wb, Hb, Db, rows = 1.4, 2.4, 0.4, 4
    cs = C.Part('case')
    cs.box((0, Db / 2 - 0.02, Hb / 2), (Wb, 0.04, Hb))
    for s in (-1, 1):
        cs.box((s * Wb / 2, 0, Hb / 2), (0.06, Db, Hb), bevel_frac=0.2)
    for k in range(rows + 1):
        cs.box((0, 0, 0.05 + k * (Hb - 0.25) / rows), (Wb + 0.04, Db, 0.05), bevel_frac=0.2)
    cs.box((0, -0.02, Hb + 0.05), (Wb + 0.16, Db + 0.06, 0.1), bevel_frac=0.25, segs=2)
    C.finish_in(cs, c, SC.dark_wood())
    books = C.Part('books')
    step = (Hb - 0.25) / rows
    for k in range(rows):
        xx = -Wb / 2 + 0.06
        while xx < Wb / 2 - 0.1:
            w = rng.uniform(0.04, 0.085)
            h = rng.uniform(0.24, step - 0.08)
            tilt = rng.uniform(-0.03, 0.03) if rng.random() < 0.88 else 0.22
            books.box((xx + w / 2, 0.02, 0.075 + k * step + h / 2), (w, rng.uniform(0.24, 0.3), h),
                      C.mat_at((0, 0, 0), ry=tilt), bevel_frac=0.1, var=rng.uniform(0.0, 1.0))
            xx += w + 0.004
    C.finish_in(books, c, SC.books_mat())
    return dict(objs=objs_of(c), size=1024, tags=['set', 'court', 'bookcase', 'furniture'],
                frame='1.4 x 2.5 x 0.4 bookcase with 4 rows of books, origin on the floor at its centre, faces +z')


CHAND = dict(r1=0.78, z1=-1.02, n1=8, r2=0.46, z2=-0.7, n2=6, candle=0.16)   # three.js reads these (blend.tsx)


def chandelier():
    """The court's brass chandelier for a 4.2 m room: a turned brass stem with balusters from the ceiling cup (the
    origin) down to a finial at -1.35, two tiers of S-curved arms (8 at r 0.78, 6 at r 0.46) with drip pans, white
    candles and small lit flames (emissive)."""
    c = lib()
    p, wax, fl = C.Part('brass'), C.Part('candles'), C.Part('flames')
    p.add(*C.lathe([(0.0, 0.11), (-0.05, 0.09), (-0.07, 0.0)], 16))
    p.add(*C.cylinder(0.014, -0.55, -0.06, 8))
    stem = [(-0.55, 0.0), (-0.55, 0.035), (-0.6, 0.06), (-0.66, 0.035), (-0.72, 0.08), (-0.8, 0.05), (-0.9, 0.07),
            (-1.0, 0.16), (-1.06, 0.15), (-1.12, 0.07), (-1.22, 0.05), (-1.3, 0.025), (-1.35, 0.0)]
    p.add(*C.lathe(stem, 20))
    for (r, z, n, hub) in ((CHAND['r1'], CHAND['z1'], CHAND['n1'], -1.04), (CHAND['r2'], CHAND['z2'], CHAND['n2'], -0.72)):
        for k in range(n):
            a = TAU * (k + 0.5 * (n == CHAND['n2'])) / n
            ca, sa = math.cos(a), math.sin(a)
            pts = []
            for j in range(13):
                t = j / 12
                rr = 0.05 + (r - 0.05) * t
                zz = hub - 0.12 * math.sin(math.pi * t) + (z - hub) * t ** 2 - 0.04 * math.sin(2 * math.pi * t)
                pts.append((rr * ca, rr * sa, zz))
            p.add(*C.tube(pts, 0.013, 6))
            p.add(*C.lathe([(0.0, 0.055), (0.012, 0.05), (0.02, 0.018), (0.05, 0.018), (0.05, 0.0)], 12),
                  C.mat_at((r * ca, r * sa, z)))
            wax.add(*C.cylinder(0.018, 0.05, 0.05 + CHAND['candle'], 10), C.mat_at((r * ca, r * sa, z)))
            fl.add(*C.lathe([(0.0, 0.0), (0.012, 0.012), (0.03, 0.011), (0.055, 0.0)], 8),
                   C.mat_at((r * ca, r * sa, z + 0.05 + CHAND['candle'])))
    C.finish_in(p, c, M.metal('lib_brass', '#a88a56', rough=0.33))
    C.finish_in(wax, c, M.plain('lib_wax', '#f1eadb', rough=0.5, ao=0.1))
    C.finish_in(fl, c, M.emissive('lib_candle_flame', '#ffcf7a', 3.0))
    return dict(objs=objs_of(c), size=1024, tags=['set', 'court', 'chandelier', 'brass', 'candles'],
                frame='hangs from its ceiling cup at the origin to a finial at y -1.35; 8 candles on r 0.78 (flames '
                      'at y -0.81) and 6 on r 0.46 (flames at y -0.49); flames emissive')


# ---------------------------------------------------------------- the bank's dressing (second pass)
def crate():
    """an ammunition crate of planks with iron corner straps and rope handles, 0.75 x 0.5 x 0.45"""
    c = lib()
    rng = random.Random(11)
    w = C.Part('planks')
    for k in range(3):
        for s in (-1, 1):
            w.box((0, s * 0.245, 0.08 + k * 0.15), (0.75, 0.025, 0.14), bevel_frac=0.15, var=rng.uniform(0.85, 1.1))
            w.box((s * 0.37, 0, 0.08 + k * 0.15), (0.025, 0.47, 0.14), bevel_frac=0.15, var=rng.uniform(0.85, 1.1))
    for k in range(4):
        w.box((-0.28 + k * 0.187, 0, 0.455), (0.18, 0.5, 0.025), bevel_frac=0.15, var=rng.uniform(0.85, 1.1))
    w.box((0, 0, 0.015), (0.73, 0.47, 0.03))
    C.finish_in(w, c, M.wood('lib_crate', '#8c7458', '#64523e', axis='X', scale=2.5, var=True))
    ir = C.Part('iron')
    for sx in (-1, 1):
        for sy in (-1, 1):
            ir.box((sx * 0.375, sy * 0.25, 0.235), (0.05, 0.05, 0.47), bevel_frac=0.2)
    C.finish_in(ir, c, P.iron())
    rp = C.Part('handles')
    for sx in (-1, 1):
        rp.add(*C.tube([(sx * 0.39, -0.08, 0.33), (sx * 0.43, -0.06, 0.28), (sx * 0.43, 0.06, 0.28), (sx * 0.39, 0.08, 0.33)],
                       0.012, 6))
    C.finish_in(rp, c, P.hemp())
    return dict(objs=objs_of(c), size=1024, tags=['prop', 'crate', 'artillery'],
                frame='0.75 x 0.5 x 0.47 crate, origin on the ground at its centre')


def fence():
    """a split-rail fence panel, 2.4 m: three posts, two rails, weathered grey wood"""
    c = lib()
    rng = random.Random(5)
    w = C.Part('fence')
    for k in range(3):
        w.add(*C.cylinder(0.06, 0.0, 1.05, 8, 0.05), C.mat_at((-1.2 + k * 1.2, 0, 0), ry=rng.uniform(-0.04, 0.04)))
    for z in (0.45, 0.85):
        w.box((0, 0.07, z), (2.5, 0.07, 0.11), C.mat_at((0, 0, 0), ry=rng.uniform(-0.03, 0.03)), bevel_frac=0.25,
              var=rng.uniform(0.9, 1.05))
    C.finish_in(w, c, M.wood('lib_fence', '#8e8478', '#655c52', axis='X', scale=1.8, var=True))
    return dict(objs=objs_of(c), size=1024, tags=['set', 'fence', 'bank'],
                frame='2.4 m fence panel along x, origin on the ground at its centre')


def handcart():
    c = P.cartwheel_pile()
    return dict(objs=objs_of(c), size=1024, tags=['prop', 'cart', 'bank'],
                frame='a two-wheeled handcart 1.2 x 0.7, shafts toward -x, origin on the ground')


def tent():
    """a white canvas ridge tent 2.4 x 2.2, its door flap tied back toward +z (Blender -y), ropes and pegs"""
    c = lib()
    cv = C.Part('canvas')
    H, W, L = 1.7, 1.25, 2.4
    nx, ny = 6, 10
    for s in (-1, 1):
        verts, faces = [], []
        for j in range(ny + 1):
            for i in range(nx + 1):
                u, v = i / nx, j / ny
                sag = 0.05 * math.sin(math.pi * u) * math.sin(math.pi * v)
                verts.append((s * (W * u - sag), -L / 2 + L * v, H * (1 - u)))
        for j in range(ny):
            for i in range(nx):
                q = j * (nx + 1) + i
                faces.append([q, q + 1, q + nx + 2, q + nx + 1] if s > 0 else [q, q + nx + 1, q + nx + 2, q + 1])
        cv.add(verts, faces, recalc=False)
    cv.add([(-W, L / 2, 0), (W, L / 2, 0), (0, L / 2, H)], [(0, 1, 2)])
    ob = C.finish_in(cv, c, M.cloth('lib_canvas', '#e9e1cc', rough=0.8, sheen=0.3, band=0.0))
    ob.modifiers.new('thick', 'SOLIDIFY').thickness = 0.01
    door = C.Part('door')
    door.add([(-0.02, -L / 2 - 0.01, H * 0.98), (-W * 0.8, -L / 2 - 0.01, 0.02), (-0.02, -L / 2 - 0.01, 0.02)], [(0, 1, 2)])
    door.add([(0.02, -L / 2 - 0.01, H * 0.98), (0.02, -L / 2 - 0.01, 0.02), (W * 0.3, -L / 2 - 0.01, 0.02)], [(0, 1, 2)])
    ob2 = C.finish_in(door, c, M.cloth('lib_canvas_dark', '#cfc5ad', rough=0.8, band=0.0))
    ob2.modifiers.new('thick', 'SOLIDIFY').thickness = 0.01
    rp = C.Part('ropes')
    for y in (-L / 2, L / 2):
        rp.add(*C.cylinder(0.03, 0.0, H + 0.15, 8), C.mat_at((0, y, 0)))
    for s in (-1, 1):
        for y in (-L / 2 + 0.2, L / 2 - 0.2):
            rp.add(*C.tube([(s * W * 0.5, y, H * 0.5), (s * (W + 0.5), y, 0.02)], 0.008, 4))
    C.finish_in(rp, c, P.hemp())
    return dict(objs=objs_of(c), size=1024, tags=['set', 'tent', 'camp'],
                frame='ridge tent 2.5 x 2.4, ridge along z, 1.7 tall, door toward +z, origin on the ground')


def powder_cart():
    """a two-wheeled ammunition cart: a dark green box with a black lid, a yellow-black band (Austrian colours), spoked
    wheels with iron tyres, shafts toward -x"""
    c = lib()
    bx = C.Part('box')
    bx.box((0, 0, 0.85), (1.3, 0.9, 0.6), bevel_frac=0.04)
    C.finish_in(bx, c, M.wood('lib_cart_green', '#58653c', '#46522f', axis='X', scale=2.0))
    lid = C.Part('lid')
    lid.box((0, 0, 1.2), (1.36, 0.96, 0.12), bevel_frac=0.2)
    C.finish_in(lid, c, M.plain('lib_cart_lid', '#2a2626', rough=0.6, ao=0.3))
    bd = C.Part('band')
    bd.box((0, -0.455, 1.0), (1.3, 0.02, 0.1), bevel_frac=0.2)
    C.finish_in(bd, c, M.stripes('lib_cart_band', '#c0a04e', '#1f1b1c', period=0.3, axis='X', rough=0.5))
    wd, ir = C.Part('wheels'), C.Part('tyres')
    for s in (-1, 1):
        wd.add(*C.cylinder(0.08, -0.07, 0.07, 12), C.mat_at((0, s * 0.55, 0.5), rx=math.pi / 2))
        for k in range(10):
            a = TAU * k / 10
            wd.add(*C.tube([(0.07 * math.cos(a), s * 0.55, 0.5 + 0.07 * math.sin(a)),
                            (0.46 * math.cos(a), s * 0.55, 0.5 + 0.46 * math.sin(a))], 0.02, 6))
        ir.add(*C.lathe([(-0.035, 0.46), (0.035, 0.46), (0.035, 0.5), (-0.035, 0.5)], 32, closed=True),
               C.mat_at((0, s * 0.55, 0.5), rx=math.pi / 2))
    C.finish_in(wd, c, M.wood('lib_cart_wheel', '#6a553e', '#4a3c2c', axis='Z', scale=2.0))
    C.finish_in(ir, c, P.iron())
    sh = C.Part('shafts')
    for s in (-1, 1):
        sh.box((-1.2, s * 0.3, 0.45), (1.6, 0.06, 0.06), C.mat_at((0, 0, 0), ry=-0.3), bevel_frac=0.25)
    C.finish_in(sh, c, M.wood('lib_cart_shaft', '#6a553e', '#4a3c2c', axis='X', scale=2.0))
    return dict(objs=objs_of(c), size=1024, tags=['prop', 'cart', 'artillery'],
                frame='powder cart 1.4 x 1.2, box top at 1.26, shafts toward -x, origin on the ground under the axle')


# ================================================================ the registry
REGISTRY = {
    'tar_barrel': tar_barrel, 'straw_bundle': straw_bundle, 'fuse_cord': fuse_cord, 'cannon': cannon,
    'shot_pile': shot_pile, 'bucket': bucket, 'rope_coil': rope_coil, 'torch': torch, 'musket': musket, 'seal_stamp': seal_stamp,
    'handkerchief': handkerchief, 'white_flag': white_flag, 'sentence': sentence,
    'hat_bicorne_murat': hat('murat'), 'hat_bicorne_lannes': hat('lannes'), 'hat_bicorne_general': hat('augeneral'),
    'hat_helmet': hat('auguard'), 'hat_bearskin': hat('grenadier'), 'hat_felt': hat('gunner'),
    'bridge_bay': bridge_bay, 'yard_ground': yard_ground, 'guardhouse': guardhouse, 'sentry_box': sentry_box,
    'court_floor': court_floor, 'court_walls': court_walls, 'court_table': court_table, 'court_chair': court_chair,
    'bookcase': bookcase, 'chandelier': chandelier,
    'sky_dome': sky_dome, 'far_vienna': far_vienna, 'vienna_skyline': vienna_skyline, 'barge': barge,
    'poplar_a': poplar(3), 'poplar_b': poplar(8, 13.0, 0.85, 0.12), 'poplar_c': poplar(21, 11.0, 0.95, -0.15),
    'crate': crate, 'fence': fence, 'handcart': handcart, 'tent': tent, 'powder_cart': powder_cart,
}
REGISTRY.update(H21.REGISTRY)     # video 21's harbour (lib_harbour21.py)
REGISTRY.update(T21.REGISTRY)     # video 21's town (lib_town21.py)
REGISTRY.update(STY.REGISTRY)     # the stylized pilot (lib_stylized.py, kit-docs 35)
REGISTRY.update(SEA23.REGISTRY)   # video 23's cafe table and teacups (lib_seaside23.py)


def build_one(name: str) -> dict:
    C.reset_scene()
    for cl in list(bpy.data.collections):
        bpy.data.collections.remove(cl)
    M._CACHE.clear()
    spec = REGISTRY[name]()
    fn = REGISTRY[name]
    made_by = f'{getattr(sys.modules.get(fn.__module__), "HERE", HERE)}:{getattr(fn, "__name__", name)}'
    if 'direct' in spec:      # not baked (the sky): export as it is
        objs = spec['direct']
        objs[0].name = name
        path = B.export(name + '.glb', objs, jpeg_quality=90)
        e = {'name': name, 'file': f'models/blender/{name}.glb', 'tags': spec['tags'],
             'triangles': sum(C.tri_count(o) for o in objs), 'texture': {'size': spec['size'], 'normal': False,
                                                                        'roughness_map': False},
             'bytes': os.path.getsize(path), 'nodes': [name], 'size_m': [2, 1.1, 2], 'made_by': made_by,
             'frame': spec['frame']}
        print(f'GLB {name}: {e["triangles"]} tris, {e["bytes"] / 1024:.0f} KB (painted, not baked)')
        return e
    return B.bake_export(name, spec['objs'], size=spec.get('size', 1024), wear=spec.get('wear', 0.3),
                         normal=spec.get('normal', True), part_of=spec.get('part_of'),
                         part_names=spec.get('part_names'), pivots=spec.get('pivots'), xform=spec.get('xform'),
                         post=spec.get('post'), tags=spec['tags'], made_by=made_by, frame=spec['frame'])


def main(argv):
    if '--list' in argv:
        print('\n'.join(REGISTRY))
        return
    if '--check' in argv:
        i = argv.index('--check')
        B.SCRATCH = argv[i + 1]
        os.makedirs(B.SCRATCH, exist_ok=True)
        argv = argv[:i] + argv[i + 2:]
    names = [a for a in argv if not a.startswith('--')] or list(REGISTRY)
    bad = [n for n in names if n not in REGISTRY]
    if bad:
        raise SystemExit(f'unknown objects: {bad} (see --list)')
    entries = []
    for n in names:
        entries.append(build_one(n))
        B.write_index([entries[-1]])
    print(f'DONE {len(entries)} objects')


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
