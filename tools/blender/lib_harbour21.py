"""Video 21 (the upside-down cannon) harbour objects for the Blender library (kit-docs 30). Registered in
lib_objects.REGISTRY, built with `./ricks blender <name>`.

Style (the user's rules for video 21): bright clean colours for the set (plaster houses, a red-and-white
lighthouse); iron near-black; no gloss on anything but iron's one soft highlight (every non-iron material has a
roughness of 0.55 or more, so the engine gives it no gloss; iron materials carry a roughness map, so the engine's gloss
follows it texel by texel); detail where the camera goes close (the cannon), simple shapes for far things.

Blender frame here: Z up, front -Y (the export makes it three.js Y up, front +Z).
"""
from __future__ import annotations

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bake_glb as B  # noqa: E402
import common as C  # noqa: E402
import mats as M  # noqa: E402
import props as P  # noqa: E402
from mathutils import Matrix  # noqa: E402

HERE = 'tools/blender/lib_harbour21.py'
IRON = '#2b2c30'
RUST = '#7a4024'


def lib():
    return C.coll('LIB')


def objs_of(*roots):
    return B.mesh_objects(roots)


# ================================================================ materials
def iron_mat(name: str, rough=0.40, rust=0.0, band=0.0, spread=0.0, pits=0.0, base=IRON):
    """Cast iron: near-black, rust patches at the muzzle end (z < -1.0) and in a band at the ground line (|z| < 0.12),
    plus `spread` speckles everywhere; Voronoi pits (bump) in clusters. Roughness is always a map (rust 0.95), so the
    engine's gloss is one soft highlight on the bare iron only. `name` must contain 'iron' (the engine lifts it)."""
    def make():
        mat, nt = M.new_mat(name)
        v = M.coord(nt, 'Object')
        _, _, z = M.sep(nt, v)
        n = M.noise(nt, M.coord(nt, 'Object', (1, 1, 1)), 7.0, 5.0, 0.62, 0.3)
        muzzle = M.math_op(nt, 'SUBTRACT', 1.0, M.smooth(nt, z, -1.42, -1.0))
        absz = M.math_op(nt, 'ABSOLUTE', z)
        gband = M.math_op(nt, 'MULTIPLY', M.math_op(nt, 'SUBTRACT', 1.0, M.smooth(nt, absz, 0.03, 0.14)), band)
        zone = M.math_op(nt, 'MAXIMUM', M.math_op(nt, 'MULTIPLY', muzzle, rust), gband)
        zone = M.math_op(nt, 'ADD', zone, spread)
        thr = M.math_op(nt, 'SUBTRACT', 0.66, M.math_op(nt, 'MULTIPLY', zone, 0.22))
        patch = M.N(nt, 'ShaderNodeMapRange', {'Value': n, 'From Min': thr,
                                                'From Max': M.math_op(nt, 'ADD', thr, 0.06)},
                    interpolation_type='SMOOTHSTEP').outputs[0]
        rmask = M.math_op(nt, 'MULTIPLY', patch, M.math_op(nt, 'MINIMUM', zone, 1.0), clamp=True)
        col = M.mix_col(nt, rmask, base, RUST)
        # pits: Voronoi cells, in clusters
        vor = M.N(nt, 'ShaderNodeTexVoronoi', {'Vector': v, 'Scale': 38.0}).outputs['Distance']
        pit = M.math_op(nt, 'SUBTRACT', 1.0, M.smooth(nt, vor, 0.06, 0.24))
        clus = M.smooth(nt, M.noise(nt, v, 2.5, 3.0), 0.48, 0.62)
        p = M.math_op(nt, 'MULTIPLY', M.math_op(nt, 'MULTIPLY', pit, clus), pits)
        col = M.mix_col(nt, M.math_op(nt, 'MULTIPLY', p, 0.55), col, '#3a2418' if rust > 0.5 else '#18181b')
        col = M.ao_darken(nt, col, 0.45, 0.15)
        fine = M.noise(nt, M.coord(nt, 'Object', (60.0, 60.0, 60.0)), 1.0, 2.0)
        height = M.math_op(nt, 'ADD', M.math_op(nt, 'MULTIPLY', p, -1.0), M.math_op(nt, 'MULTIPLY', fine, 0.15))
        nrm = M.bump(nt, height, 0.25 + 0.45 * pits, 0.004)
        rvar = M.N(nt, 'ShaderNodeMapRange', {'Value': fine, 'To Min': rough - 0.03, 'To Max': rough + 0.03}).outputs[0]
        r = M.math_op(nt, 'MAXIMUM', rvar, M.math_op(nt, 'MULTIPLY', rmask, 0.95))
        return M.finish(mat, nt, M.bsdf(nt, col, r, 0.75, 0.5, normal=nrm))
    return M.cached(name, make)


def flat(name: str, color: str, rough=0.85, grain=0.04, ao=0.35):
    """a matte painted or natural surface (no gloss in the engine: roughness >= 0.55)"""
    return M.plain(name, color, rough=max(0.6, rough), grain=grain, grain_scale=6.0, ao=ao)


def wood_flat(name: str, light: str, dark: str, scale=2.5, rough=0.8, var=False):
    """wood whose grain runs level on every side (a crate's planks): streaks stretched along x and y, fine along z"""
    def make():
        mat, nt = M.new_mat(name)
        v = M.coord(nt, 'Object', (0.6 * scale, 0.6 * scale, 9.0 * scale))
        c = M.mix_col(nt, M.smooth(nt, M.noise(nt, v, 1.6, 6.0, 0.6, 0.4), 0.22, 0.78), dark, light)
        if var:
            a = M.attr(nt, 'var')
            c = M.mix_col(nt, 1.0, c, M.N(nt, 'ShaderNodeCombineColor', {0: a, 1: a, 2: a}).outputs[0], 'MULTIPLY')
        n2 = M.noise(nt, M.coord(nt, 'Object', (1.8 * scale, 1.8 * scale, 27.0 * scale)), 2.0, 2.0)
        c = M.ao_darken(nt, c, 0.45, 0.2)
        return M.finish(mat, nt, M.bsdf(nt, c, rough, spec=0.3, normal=M.bump(nt, n2, 0.15, 0.004)))
    return M.cached(name, make)


def bore_mat():
    return flat('bore21', '#0e0e10', rough=0.95, grain=0.0, ao=0.0)


# ================================================================ the cannon barrel (hero prop)
S_TOP = 2.60          # profile length, muzzle face (s 0) to the cascabel top
Z_OFF = 1.15 - S_TOP  # z = s + Z_OFF: the cascabel top at z 1.15, the cobble line at z 0


def _arc(c, r, a0, a1, n):
    return [(c + r * math.sin(math.radians(a0 + (a1 - a0) * i / n)), r * math.cos(math.radians(a0 + (a1 - a0) * i / n)))
            for i in range(n + 1)]


def barrel_profile():
    """(s, r) from the bore bottom up the bore, over the muzzle, along the chase, reinforces and breech to the knob"""
    p = [(0.42, 0.0), (0.42, 0.074), (0.0, 0.074),                                   # the bore
         (0.0, 0.150), (0.010, 0.166), (0.030, 0.174),                                # muzzle face, bevelled lip
         (0.042, 0.186), (0.050, 0.193), (0.078, 0.193), (0.088, 0.184),              # muzzle moulding
         (0.13, 0.174), (0.20, 0.162), (0.28, 0.153), (0.34, 0.150),                  # the swell narrows to the neck
         (0.37, 0.152), (0.38, 0.161), (0.405, 0.161), (0.415, 0.154),               # chase astragal
         (0.80, 0.168), (1.20, 0.184),                                                # the chase
         (1.215, 0.196), (1.228, 0.203), (1.265, 0.203), (1.278, 0.196),             # first reinforce ring
         (1.28, 0.212), (1.85, 0.228),                                                # first reinforce
         (1.862, 0.236), (1.875, 0.242), (1.915, 0.242), (1.928, 0.236),             # second reinforce ring
         (1.93, 0.236), (2.18, 0.246),                                                # second reinforce
         (2.188, 0.254), (2.200, 0.262), (2.262, 0.262), (2.274, 0.254),             # base ring
         (2.28, 0.250)]
    for i in range(1, 9):                                                              # breech dome to the neck
        t = math.radians(90 * i / 8)
        p.append((2.28 + 0.15 * math.sin(t), 0.046 + 0.204 * math.cos(t)))
    p.append((2.442, 0.046))
    p += _arc(2.515, 0.085, -58, 90, 12)[1:]                                           # the cascabel knob
    return [(s, max(r, 0.0)) for s, r in p]


def barrel_parts(c, iron):
    br = C.Part('barrel')
    v, f = C.lathe(barrel_profile(), 48)
    br.add(v, f, C.mat_at((0, 0, Z_OFF)))
    # trunnions along x with their rimbases (centre s 1.33, buried just under the cobbles)
    zt = 1.33 + Z_OFF
    tp = [(0.15, 0.0), (0.15, 0.102), (0.235, 0.102), (0.245, 0.094), (0.245, 0.076), (0.36, 0.076),
          (0.372, 0.066), (0.375, 0.0)]
    for s in (1, -1):
        v, f = C.lathe(tp, 24)
        br.add(v, f, C.frame((0, 0, zt), 'X', s))
    # the vent field and vent on the -y side (three.js +z), on the second reinforce
    zv, rv = 2.17 + Z_OFF, 0.245
    v, f = C.lathe([(-0.02, 0.0), (-0.02, 0.045), (0.008, 0.045), (0.016, 0.036), (0.016, 0.0)], 20)
    br.add(v, f, C.frame((0, -rv, zv), 'Y', -1))
    # a lifting-ring lug pair would be bronze practice; iron guns keep a plain breech: one raised line at the
    # base of the knob neck (the breeching ring groove)
    v, f = C.lathe([(-0.004, 0.0), (-0.004, 0.058), (0.012, 0.058), (0.016, 0.050), (0.016, 0.0)], 32)
    br.add(v, f, C.mat_at((0, 0, 2.426 + Z_OFF)))
    C.finish_in(br, c, iron, sharp_deg=32)
    hole = C.Part('vent_hole')
    v, f = C.cylinder(0.011, 0.0, 0.004, 10)
    hole.add(v, f, C.frame((0, -rv - 0.0145, zv), 'Y', -1))
    v, f = C.cylinder(0.0745, -0.001, 0.002, 32)                                      # bore mouth darkness
    hole.add(v, f, C.mat_at((0, 0, 0.40 + Z_OFF)))
    C.finish_in(hole, c, bore_mat())


CANNON_FRAME = ('cast-iron naval gun barrel, no carriage, 2.60 m; axis along y, BREECH UP: cascabel knob top at y 1.15, '
                'muzzle face at y -1.45; origin = the cobble line when buried nose-down (1.15 m below the knob top), so '
                'y > 0 is the bollard (first reinforce, second reinforce ring, base ring r 0.262, breech, knob) and '
                'the rest is buried; trunnions along x centred at y -0.12 (just buried), vent on the +z side at y 0.72; '
                'bore r 0.074, 0.42 deep')


def cannon21_old():
    c = lib()
    barrel_parts(c, iron_mat('iron21_old', rough=0.40, rust=0.6, band=0.7, spread=0.0, pits=0.35))
    return dict(objs=objs_of(c), size=2048, wear=0.25, tags=['prop', 'cannon', 'iron', 'bollard', 'v21', 'hero'],
                frame=CANNON_FRAME + '; sparse rust at the muzzle and the ground line')


def cannon21_pitted():
    c = lib()
    barrel_parts(c, iron_mat('iron21_pitted', rough=0.46, rust=1.0, band=0.8, spread=0.28, pits=1.0))
    return dict(objs=objs_of(c), size=2048, wear=0.3, tags=['prop', 'cannon', 'iron', 'bollard', 'v21', 'pitted'],
                frame=CANNON_FRAME + '; deeply pitted, rust patches all over, heavy at the muzzle and ground line')


def cannon21_post():
    """the new cast bollard: the cannon's top above ground on a flange, a big ball where the knob was"""
    c = lib()
    p = [(0.0, 0.0), (0.0, 0.292), (0.025, 0.292), (0.040, 0.278), (0.055, 0.250), (0.065, 0.226),
         (0.40, 0.230),
         (0.412, 0.236), (0.425, 0.242), (0.465, 0.242), (0.478, 0.236),             # reinforce ring
         (0.48, 0.236), (0.70, 0.246),
         (0.708, 0.254), (0.720, 0.262), (0.782, 0.262), (0.794, 0.254), (0.80, 0.250)]  # base ring
    for i in range(1, 9):
        t = math.radians(90 * i / 8)
        p.append((0.80 + 0.13 * math.sin(t), 0.075 + 0.175 * math.cos(t)))
    p += [(0.945, 0.075), (0.955, 0.088), (0.975, 0.088), (0.985, 0.068)]           # collar under the ball
    p += _arc(1.14, 0.16, -64, 90, 16)
    pt = C.Part('post')
    v, f = C.lathe(p, 48)
    pt.add(v, f)
    C.finish_in(pt, c, iron_mat('iron21_post', rough=0.30, rust=0.0, band=0.0, spread=0.0, pits=0.0, base='#28292d'),
                sharp_deg=32)
    return dict(objs=objs_of(c), size=1024, wear=0.2, tags=['prop', 'bollard', 'iron', 'post', 'v21'],
                frame='new cast-iron cannon bollard 1.30 m: flange r 0.29 on the ground, column r 0.23, ring, base '
                      'ring r 0.262 at y 0.72-0.78, dome, collar and a ball r 0.16 on top (centre y 1.14); origin on '
                      'the ground at its base centre, axis y; clean iron, a little glossier than the old guns')


# ================================================================ lighthouse
LH_H, LH_R0, LH_R1 = 16.0, 2.4, 1.7


def lh_r(z):
    return LH_R0 + (LH_R1 - LH_R0) * z / LH_H


def _on_tower(part, z, a, size, depth_out, r=None):
    """a box on the tower wall at height z, angle a (0 = front, -y), protruding depth_out from the surface"""
    rr = (lh_r(z) if r is None else r) + depth_out - size[1] / 2
    part.box((rr * math.sin(a), -rr * math.cos(a), z), size, C.mat_rz(a), bevel_frac=0.06)


def lighthouse21():
    c = lib()
    tw = C.Part('tower')
    tw.add(*C.lathe([(0.0, 0.0), (0.0, LH_R0), (4.0, lh_r(4.0)), (8.0, lh_r(8.0)), (12.0, lh_r(12.0)),
                     (LH_H, LH_R1), (LH_H, 0.0)], 40))
    C.finish_in(tw, c, M.stripes('lighthouse_bands', '#f1ece2', '#d23b2f', period=4.0, axis='Z', rough=0.8))
    st = C.Part('plinth')
    st.add(*C.lathe([(0.0, 0.0), (0.0, 2.78), (0.44, 2.78), (0.5, 2.72), (0.5, 0.0)], 40))
    st.box((0, -2.75, 0.13), (1.7, 0.9, 0.26), bevel_frac=0.05)                      # the step to the door
    C.finish_in(st, c, flat('lighthouse_stone', '#b9b2a6', grain=0.08))
    tr = C.Part('trim')
    tr.add(*C.lathe([(15.55, 0.0), (15.55, lh_r(15.55) + 0.02), (15.75, 1.86), (15.95, 2.12), (16.15, 2.32),
                     (16.15, 0.0)], 40))                                              # the flared cornice
    for z, a in ((5.2, 0.55), (9.0, -0.6), (12.8, 0.5), (9.0, math.pi - 0.4)):     # window frames
        _on_tower(tr, z, a, (0.66, 0.16, 0.96), 0.06)
    for x, z, w, h in ((-0.66, 1.55, 0.14, 2.3), (0.66, 1.55, 0.14, 2.3)):          # door frame posts
        tr.box((x, -lh_r(1.5) + 0.02, z), (w, 0.2, h), bevel_frac=0.1)
    tr.box((0, -lh_r(2.8) + 0.03, 2.78), (1.5, 0.22, 0.2), bevel_frac=0.1)          # lintel
    C.finish_in(tr, c, flat('lighthouse_trim', '#f2eee4', grain=0.03))
    dr = C.Part('door')
    dr.box((0, -lh_r(1.5) - 0.0, 1.55), (1.18, 0.12, 2.1), bevel_frac=0.05)
    C.finish_in(dr, c, M.wood('lighthouse_door', '#3f7a5c', '#2f6049', axis='Z', scale=1.2, rough=0.8, ao=0.4))
    gl = C.Part('windows')
    for z, a in ((5.2, 0.55), (9.0, -0.6), (12.8, 0.5), (9.0, math.pi - 0.4)):
        _on_tower(gl, z, a, (0.46, 0.16, 0.76), 0.085)
    C.finish_in(gl, c, flat('window_glass21', '#33465a', rough=0.7, grain=0.0, ao=0.1))
    # the gallery: iron deck with brackets, a rail at 0.6 m, the lantern's iron base, mullions and roof ring
    ir = C.Part('gallery')
    ir.add(*C.lathe([(16.12, 0.0), (16.12, 2.55), (16.28, 2.55), (16.30, 2.53), (16.30, 0.0)], 48))
    for k in range(16):                                                               # brackets under the deck
        a = math.tau * k / 16
        ir.box((2.25 * math.sin(a), -2.25 * math.cos(a), 16.0), (0.08, 0.58, 0.1),
               C.mat_rz(a) @ Matrix.Rotation(-0.38, 4, 'X'), bevel_frac=0.1)
    for k in range(24):
        a = math.tau * k / 24
        ir.add(*C.cylinder(0.026, 16.3, 16.9, 6), C.mat_at((2.47 * math.sin(a), -2.47 * math.cos(a), 0)))
    ring = [(2.47 * math.sin(math.tau * k / 48), -2.47 * math.cos(math.tau * k / 48)) for k in range(48)]
    ir.add(*C.tube([(x, y, 16.9) for x, y in ring], 0.035, 6, closed=True))
    ir.add(*C.tube([(x, y, 16.6) for x, y in ring], 0.02, 6, closed=True))
    ir.add(*C.lathe([(16.3, 0.0), (16.3, 1.22), (16.95, 1.22), (16.98, 1.18), (16.98, 0.0)], 12))
    for k in range(12):
        a = math.tau * (k + 0.5) / 12
        ir.box((1.15 * math.sin(a), -1.15 * math.cos(a), 17.72), (0.07, 0.07, 1.5), C.mat_rz(a), bevel_frac=0.1)
    ir.add(*C.lathe([(18.44, 0.0), (18.44, 1.26), (18.6, 1.26), (18.6, 0.0)], 24))
    ir.add(*C.sphere(0.2, 16, 10), C.mat_at((0, 0, 19.98)))                         # the vent ball
    ir.add(*C.cylinder(0.025, 20.1, 20.6, 6))                                        # its spike
    C.finish_in(ir, c, iron_mat('iron21_gallery', rough=0.5, base='#26272b'))
    lg = C.Part('lantern')
    lg.add(*C.lathe([(16.95, 0.0), (16.95, 1.12), (18.46, 1.12), (18.46, 0.0)], 12))
    C.finish_in(lg, c, flat('lamp_glass', '#f3e6b0', rough=0.6, grain=0.0, ao=0.15))
    rf = C.Part('roof')
    prof = [(18.6, 0.0), (18.6, 1.42), (18.68, 1.42), (18.72, 1.34)]
    for i in range(1, 11):
        t = math.radians(90 * i / 10)
        prof.append((18.72 + 1.12 * math.sin(t), 0.16 + 1.18 * math.cos(t)))
    prof.append((19.84, 0.0))
    rf.add(*C.lathe(prof, 32))
    C.finish_in(rf, c, flat('lighthouse_roof', '#c8372d', grain=0.03))
    return dict(objs=objs_of(c), size=2048, wear=0.15, tags=['set', 'lighthouse', 'harbour', 'far', 'v21'],
                frame='red-and-white banded round tower, origin at the base centre, door toward +z; r 2.4 at the base '
                      'to 1.7 at y 16 (bands 2 m, white at the bottom); stone plinth r 2.78 to y 0.5; gallery floor '
                      'at y 16.3 (deck r 2.55), rail r 2.47 at y 16.9 (0.6 m above the floor); lantern glass '
                      "('lamp_glass', r 1.12) y 16.95-18.46; red dome to y 19.84, iron vent ball at y 19.98, spike "
                      'to 20.6')


# ================================================================ harbour houses
# key: (wall, frame, shutter/door, floors, eave, rise, roof, front_gable, door slot)
HOUSES = {
    'a': ('#e9b24a', '#f4efe4', '#2f7f94', 3, 9.2, 3.0, 'tile', False, 0),
    'b': ('#c9573e', '#f1e6cf', '#2f6b47', 3, 9.6, 2.4, 'slate', False, 2),
    'c': ('#6f9ec0', '#f4efe4', '#c85a3c', 4, 11.0, 3.0, 'slate', True, 1),
    'd': ('#efe2c4', '#5f86a8', '#5e8f6a', 2, 6.6, 2.7, 'tile', False, 1),
    'e': ('#7fb26a', '#f4efe4', '#a83f34', 3, 8.8, 3.3, 'tile', False, 0),
}
W, D = 10.0, 9.0
XS = (-3.3, 0.0, 3.3)


def _window(fr, gl, sh, sill, x, z, w=1.1, h=1.6, shutters=True):
    """frame (protrudes 0.1), glass, glazing bars, a stone sill and two flat shutters; z = window bottom"""
    t = 0.12
    fr.box((x, -0.05, z + h + t / 2), (w + 2 * t, 0.1, t), bevel_frac=0.1)
    fr.box((x, -0.05, z - t / 2), (w + 2 * t, 0.1, t), bevel_frac=0.1)
    for s in (-1, 1):
        fr.box((x + s * (w / 2 + t / 2), -0.05, z + h / 2), (t, 0.1, h), bevel_frac=0.1)
    fr.box((x, -0.035, z + h / 2), (0.06, 0.05, h), bevel_frac=0.1)                 # glazing bars
    fr.box((x, -0.035, z + h * 0.62), (w, 0.05, 0.06), bevel_frac=0.1)
    gl.box((x, -0.012, z + h / 2), (w, 0.03, h), bevel_frac=0.0)
    sill.box((x, -0.1, z - 0.04), (w + 0.4, 0.22, 0.1), bevel_frac=0.15)
    if shutters:
        for s in (-1, 1):
            sh.box((x + s * (w / 2 + t + 0.29), -0.03, z + h / 2), (0.56, 0.06, h + 0.12), bevel_frac=0.1)
            sh.box((x + s * (w / 2 + t + 0.29), -0.065, z + h / 2), (0.44, 0.02, 0.07), bevel_frac=0.1)


def _door(fr, gl, dr, sill, x):
    w, h = 1.3, 2.4
    dr.box((x, -0.03, 0.2 + h / 2), (w, 0.08, h), bevel_frac=0.05)
    for zz in (0.75, 1.75):                                                           # two raised panels
        dr.box((x, -0.075, 0.2 + zz), (w - 0.4, 0.03, 0.8), bevel_frac=0.1)
    for s in (-1, 1):
        fr.box((x + s * (w / 2 + 0.08), -0.06, 0.2 + (h + 0.7) / 2), (0.16, 0.12, h + 0.7), bevel_frac=0.1)
    fr.box((x, -0.06, 0.2 + h + 0.08), (w, 0.12, 0.12), bevel_frac=0.1)
    fr.box((x, -0.07, 0.2 + h + 0.72), (w + 0.5, 0.14, 0.16), bevel_frac=0.1)
    gl.box((x, -0.012, 0.2 + h + 0.4), (w, 0.03, 0.5), bevel_frac=0.0)                # fanlight
    sill.box((x, -0.35, 0.1), (w + 0.6, 0.7, 0.2), bevel_frac=0.06)                  # the step


def _roof_x(rf, eave, rise):
    """gable roof, ridge along x, two slabs with an overhang"""
    half = D / 2 + 0.45
    ln = math.hypot(half, rise)
    ang = math.atan2(rise, half)
    for s in (1, -1):
        cy = D / 2 - s * half / 2
        rf.box((0, cy, eave + rise / 2 + 0.1), (W + 0.3, ln + 0.1, 0.2), Matrix.Rotation(s * ang, 4, 'X'),
               bevel_frac=0.1)


def _roof_y(rf, eave, rise):
    """front gable: ridge along y, slopes to the left and right walls"""
    half = W / 2 + 0.35
    ln = math.hypot(half, rise)
    ang = math.atan2(rise, half)
    for s in (1, -1):
        rf.box((s * half / 2, D / 2, eave + rise / 2 + 0.1), (ln + 0.1, D + 0.9, 0.2),
               Matrix.Rotation(s * ang, 4, 'Y'), bevel_frac=0.1)


def house21(key: str):
    wall, frame_c, paint, floors, eave, rise, roof, front_gable, door_slot = HOUSES[key]

    def build():
        c = lib()
        wl = C.Part('walls')
        wl.box((0, D / 2, eave / 2), (W, D, eave), bevel_frac=0.0)
        if front_gable:
            wl.add([(-W / 2, 0, eave), (W / 2, 0, eave), (0, 0, eave + rise), (-W / 2, D, eave), (W / 2, D, eave),
                    (0, D, eave + rise)], [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)])
        else:
            wl.add([(-W / 2 + 0.02, 0, eave), (-W / 2 + 0.02, D, eave), (-W / 2 + 0.02, D / 2, eave + rise),
                    (W / 2 - 0.02, 0, eave), (W / 2 - 0.02, D, eave), (W / 2 - 0.02, D / 2, eave + rise)],
                   [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)])
        ch_x = 3.4 if key in 'ace' else -3.4
        if front_gable:
            ch_top = eave + rise * (1 - abs(ch_x) / (W / 2 + 0.35)) + 1.4
        else:
            ch_top = eave + rise * (1 - 0.8 / (D / 2 + 0.45)) + 1.4
        wl.box((ch_x, D / 2 + 0.8, (eave + ch_top) / 2), (0.9, 0.7, ch_top - eave), bevel_frac=0.04)
        C.finish_in(wl, c, flat(f'plaster21_{key}', wall, grain=0.05))
        fr, gl, sh, sl = C.Part('frames'), C.Part('glass'), C.Part('shutters'), C.Part('stone')
        dr = C.Part('door')
        storey = (eave - 0.9) / floors
        for fl in range(floors):
            zb = 0.9 + fl * storey + (0.35 if fl == 0 else 0.55)
            hh = min(1.7, storey - 1.0)
            for i, x in enumerate(XS):
                if fl == 0 and i == door_slot:
                    continue
                _window(fr, gl, sh, sl, x, zb, h=hh, shutters=True)
            if fl > 0:   # string course at each floor line
                fr.box((0, -0.04, 0.9 + fl * storey - 0.05), (W, 0.1, 0.16), bevel_frac=0.1)
        _door(fr, gl, dr, sl, XS[door_slot])
        fr.box((0, -0.12, eave - 0.18), (W + 0.04, 0.26, 0.36), bevel_frac=0.1)      # cornice
        if front_gable:   # a round attic window in the gable
            fr.add(*C.lathe([(0.0, 0.0), (0.0, 0.6), (0.1, 0.6), (0.1, 0.0)], 20), C.frame((0, 0, eave + 1.1), 'Y', -1))
            gl.add(*C.cylinder(0.45, 0.1, 0.13, 20), C.frame((0, 0, eave + 1.1), 'Y', -1))
        sl.box((0, 0.02, 0.35), (W + 0.02, 0.14, 0.7), bevel_frac=0.05)               # plinth band
        sl.box((ch_x, D / 2 + 0.8, ch_top + 0.06), (1.1, 0.9, 0.14), bevel_frac=0.1)  # chimney cap
        C.finish_in(fr, c, flat(f'frames21_{key}', frame_c, grain=0.02, ao=0.25))
        C.finish_in(gl, c, flat('window_glass21', '#33465a', rough=0.7, grain=0.0, ao=0.1))
        C.finish_in(sh, c, flat(f'shutters21_{key}', paint, grain=0.04, ao=0.3))
        C.finish_in(dr, c, flat(f'door21_{key}', paint, grain=0.04, ao=0.3))
        C.finish_in(sl, c, flat('stone21', '#bcb2a2', grain=0.08))
        rf = C.Part('roof')
        (_roof_y if front_gable else _roof_x)(rf, eave, rise)
        tiles = (M.stripes('roof_tile21', '#c4553a', '#b04a33', period=0.16, axis='Z', rough=0.75) if roof == 'tile'
                 else M.stripes('roof_slate21', '#5f6874', '#545c67', period=0.14, axis='Z', rough=0.75))
        C.finish_in(rf, c, tiles)
        top = ch_top + 0.13
        return dict(objs=objs_of(c), size=2048, wear=0.12, tags=['set', 'house', 'harbour', 'facade', 'v21'],
                    frame=f'harbour house front, 10 m wide (x -5..5), 9 m deep (z 0..-9), eaves at y {eave}, '
                          f'{"gable to the front" if front_gable else "ridge along x"} at y {eave + rise:.1f}, chimney '
                          f'top y {top:.1f}; {floors} floors, door at x {XS[door_slot]:+.1f}; origin at the '
                          'front-bottom-centre of the facade, facade facing +z (frames and the door step stand '
                          'up to 0.7 m in front of it)')
    build.__name__ = f'house21_{key}'
    return build


# ================================================================ quay dressing
def post21_wood():
    c = lib()
    rng = random.Random(21)
    wd = C.Part('oak')
    prof = [(-0.45, 0.0), (-0.45, 0.17), (-0.3, 0.235), (0.0, 0.25), (1.18, 0.25), (1.24, 0.24), (1.28, 0.2),
            (1.30, 0.1), (1.305, 0.0)]
    v, f = C.lathe(prof, 14)
    v = [(x * (1 + rng.uniform(-0.03, 0.03)), y * (1 + rng.uniform(-0.03, 0.03)), z) for x, y, z in v]
    wd.add(v, f)
    C.finish_in(wd, c, M.wood('oak21_weathered', '#9a8a74', '#6a5c4c', axis='Z', scale=1.6, rough=0.85, ao=0.5))
    ir = C.Part('band')
    ir.add(*C.lathe([(1.02, 0.0), (1.02, 0.262), (1.13, 0.262), (1.13, 0.0)], 20))
    for k in range(4):
        a = math.tau * k / 4 + 0.4
        ir.add(*C.dome(0.022, 0.014, 8), C.normal_frame((0.262 * math.cos(a), 0.262 * math.sin(a), 1.075),
                                                        (math.cos(a), math.sin(a), 0)))
    C.finish_in(ir, c, iron_mat('iron21_band', rough=0.5, rust=0.0, band=0.0, spread=0.25, pits=0.2))
    return dict(objs=objs_of(c), size=1024, wear=0.3, tags=['prop', 'post', 'mooring', 'wood', 'harbour', 'v21'],
                frame='weathered oak mooring post r 0.25, 1.30 m above ground (rounded top), an iron band at y '
                      '1.02-1.13 with four bolts; a 0.45 m tapered stub below the ground (for the tear-out); origin on '
                      'the ground at its base centre, axis y')


def derrick21():
    c = lib()
    wd = C.Part('timber')
    for a in (0.0, math.pi / 2):
        wd.box((0, 0, 0.13), (3.0, 0.26, 0.26), C.mat_rz(a), bevel_frac=0.06)
    wd.add(*C.cylinder(0.16, 0.0, 8.0, 8, 0.11))
    tip = (3.7, 0.0, 6.1)
    wd.add(*C.tube([(0.25, 0.0, 1.2), tip], 0.11, 8, radii=[0.12, 0.08]))
    wd.box((tip[0] + 0.05, 0, tip[2] - 0.18), (0.18, 0.14, 0.3), bevel_frac=0.15)    # the block at the tip
    C.finish_in(wd, c, M.wood('derrick21_wood', '#9a8266', '#6e5c48', axis='Z', scale=0.8, rough=0.85, ao=0.4))
    rp = C.Part('rope')
    rp.add(*C.tube([(0, 0, 7.9), tip], 0.025, 4))
    for y in (-2.2, 2.2):
        rp.add(*C.tube([(0, 0, 7.85), (-3.2, y, 0.05)], 0.02, 4))
    rp.add(*C.tube([(tip[0] + 0.05, 0, tip[2] - 0.32), (tip[0] + 0.05, 0, 3.2)], 0.022, 4))
    C.finish_in(rp, c, P.hemp())
    ir = C.Part('hook')
    hx = tip[0] + 0.05
    ir.add(*C.cylinder(0.05, 3.05, 3.22, 8), C.mat_at((hx, 0, 0)))
    pts = [(hx, 0, 3.05), (hx, 0, 2.8), (hx + 0.02, 0, 2.68), (hx + 0.1, 0, 2.64), (hx + 0.17, 0, 2.68),
           (hx + 0.19, 0, 2.76)]
    ir.add(*C.tube(pts, 0.022, 6))
    ir.add(*C.lathe([(7.97, 0.0), (7.97, 0.13), (8.08, 0.13), (8.08, 0.0)], 8))    # mast cap band
    C.finish_in(ir, c, iron_mat('iron21_hook', rough=0.5, spread=0.2))
    return dict(objs=objs_of(c), size=1024, wear=0.25, tags=['set', 'crane', 'derrick', 'harbour', 'far', 'v21'],
                frame='wooden harbour derrick, origin at the base (crossed foot timbers 3 m), mast 8.0 m on y, jib '
                      'from y 1.2 out to x 3.7 y 6.1 (toward +x), topping rope, two back stays to the ground at '
                      'x -3.2, hoist rope down to an iron hook at y 2.65')


def crate21():
    c = lib()
    rng = random.Random(4)
    pl = C.Part('planks')
    s, n = 0.8, 4
    ph = (s - 0.04) / n
    for k in range(n):
        z = 0.02 + ph * (k + 0.5)
        for a in range(4):
            m = C.mat_rz(a * math.pi / 2)
            pl.box((0, -s / 2 + 0.012, z), (s - 0.02, 0.024, ph - 0.012), bevel_frac=0.12, var=rng.uniform(0.88, 1.1),
                   post=m)
        pl.box((-s / 2 + 0.02 + ph * (k + 0.5), 0, s - 0.012), (ph - 0.012, s - 0.02, 0.024), bevel_frac=0.12,
               var=rng.uniform(0.88, 1.1))
    pl.box((0, 0, 0.012), (s - 0.03, s - 0.03, 0.024), bevel_frac=0.1)
    C.finish_in(pl, c, wood_flat('crate21_planks', '#c69a66', '#a27b4d', var=True))
    fr = C.Part('frame')
    b, t = 0.09, 0.03
    for a in range(4):
        m = C.mat_rz(a * math.pi / 2)
        for sx in (-1, 1):
            fr.box((sx * (s / 2 - b / 2), -s / 2 - t / 2 + 0.004, s / 2), (b, t, s), bevel_frac=0.15, post=m)
        for z in (b / 2, s - b / 2):
            fr.box((0, -s / 2 - t / 2 + 0.004, z), (s - 2 * b, t, b), bevel_frac=0.15, post=m)
    for sy in (-1, 1):
        fr.box((0, sy * (s / 2 - b / 2), s + t / 2 - 0.004), (s, b, t), bevel_frac=0.15)
    C.finish_in(fr, c, M.wood('crate21_frame', '#7a5636', '#5e4129', axis='Z', scale=2.5, rough=0.8))
    return dict(objs=objs_of(c), size=1024, wear=0.35, tags=['prop', 'crate', 'cargo', 'harbour', 'v21'],
                frame='wooden cargo crate 0.8 m (0.86 with its frame boards), light planks in a darker frame; origin on '
                      'the ground at its centre')


REGISTRY = {
    'cannon21_old': cannon21_old, 'cannon21_pitted': cannon21_pitted, 'cannon21_post': cannon21_post,
    'lighthouse21': lighthouse21,
    **{f'house21_{k}': house21(k) for k in HOUSES},
    'post21_wood': post21_wood, 'derrick21': derrick21, 'crate21': crate21,
}
