"""Shared pieces for video 21's town objects (lib_town21.py, lib_town21_props.py): parts per material,
materials and mesh helpers. Video 21 (the upside-down cannon) town objects for the Blender library (kit-docs 30). Registered in
lib_objects.REGISTRY next to lib_harbour21.py, built with `./ricks blender <name>`.

Style (RULES.md V17-V18): Amsterdam canal houses, narrow, tall and gabled (step, bell, neck, spout and cornice
fronts), simple colours (brick red, brown, orange, cream, white, dark blue, near-black), white window frames, flat
colours with only a faint brick or plank hint, roughness 0.6 or more on everything but glass; a GeniusPlot-like
cartoon town (striped awnings, painted pictogram signs, round bright-green trees, a stone clock tower with a dark
spire).

Blender frame here: Z up, front -Y (the export makes it three.js Y up, front +Z). Facades stand on y 0 and the
house body runs back to y +D; window frames, doors, signs and awnings stand in front of y 0.
"""
from __future__ import annotations

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bake_glb as B  # noqa: E402
import common as C  # noqa: E402
import lib_harbour21 as H  # noqa: E402
import mats as M  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

HERE = 'tools/blender/lib_town21_kit.py'
TAU = math.tau
D = 10.0                    # canal house depth
HG, HU = 3.4, 2.8           # ground and upper storey heights
WHITE = '#f4efe4'
CREAM = '#efe6d2'
IRON = '#2b2c30'
GREEN = '#2f5a3c'
RED = '#b23a2e'
BLUE = '#1f3550'
BLACK = '#1d1f24'
YELLOW = '#d9a62e'          # mustard, not a loud yellow (doc 27)
ROOF_M = 0.3                # how far the roof's top surface stands over its wall triangle


def shade(h: str, f: float) -> str:
    h = h.lstrip('#')
    return '#' + ''.join(f'{max(0, min(255, round(int(h[i:i + 2], 16) * f))):02x}' for i in (0, 2, 4))


# ================================================================ parts per material
class Kit:
    """one Part per material key, made on first use; objs() finishes them all into the LIB collection"""

    def __init__(self):
        self.c = C.coll('LIB')
        self.parts: dict = {}
        self.mats: dict = {}

    def __call__(self, key: str, mat):
        if key not in self.parts:
            self.parts[key] = C.Part(key)
            self.mats[key] = mat
        return self.parts[key]

    def objs(self, sharp=35.0) -> list:
        for key, p in self.parts.items():
            C.finish_in(p, self.c, self.mats[key], sharp_deg=sharp)
        return B.mesh_objects([self.c])


# ================================================================ materials
def m_white():
    return H.flat('frames21_white', WHITE, grain=0.02, ao=0.25)


def m_glass():
    return M.plain('glass21_town', '#2e3f52', rough=0.4, grain=0.0, ao=0.1)


def m_inset():
    return H.flat('inset21_dark', '#2a3340', grain=0.0, ao=0.1)


def m_stone():
    return H.flat('stone21', '#bcb2a2', grain=0.08)


def m_iron():
    return H.flat('iron21_town', IRON, rough=0.6, grain=0.0, ao=0.2)


def m_beam():
    return M.wood('beam21', '#4d3828', '#3a2a1e', axis='Y', scale=2.0, rough=0.8, ao=0.4)


def m_tile():
    return M.stripes('roof_tile21', '#c4553a', '#b04a33', period=0.16, axis='Z', rough=0.75)


def m_slate():
    return M.stripes('roof_slate21', '#5f6874', '#545c67', period=0.14, axis='Z', rough=0.75)


def m_paint(colour: str, axis='Z'):
    """painted planks: the colour with a faint grain"""
    return M.wood(f'paint21_{colour[1:]}', colour, shade(colour, 0.9), axis=axis, scale=1.5, rough=0.75, ao=0.35,
                  streak=0.35)


def kdoor(k, colour: str):
    return k(f'paint_{colour[1:]}', m_paint(colour))


def m_flat(name: str, colour: str, ao=0.3):
    return H.flat(name, colour, grain=0.03, ao=ao)


def m_brick(name: str, colour: str, course=0.16, length=0.34, mortar_mix=0.10, mortar='#d8cfc0'):
    """a brick (or block) wall: flat colour, faint per-brick tone and faint lighter joints (a hint, no texture noise)"""
    def make():
        mat, nt = M.new_mat(name)
        x, y, z = M.sep(nt, M.coord(nt, 'Object'))
        row = M.math_op(nt, 'FLOOR', M.math_op(nt, 'DIVIDE', z, course))
        off = M.math_op(nt, 'MULTIPLY', M.math_op(nt, 'MODULO', row, 2.0), 0.5 * length)
        h = M.math_op(nt, 'ADD', M.math_op(nt, 'ADD', x, y), off)
        fz = M.math_op(nt, 'FRACT', M.math_op(nt, 'DIVIDE', z, course))
        fx = M.math_op(nt, 'FRACT', M.math_op(nt, 'DIVIDE', h, length))
        joint = M.math_op(nt, 'MAXIMUM', M.math_op(nt, 'LESS_THAN', fz, 0.12), M.math_op(nt, 'LESS_THAN', fx, 0.06))
        cell = M.N(nt, 'ShaderNodeCombineXYZ', {0: M.math_op(nt, 'FLOOR', M.math_op(nt, 'DIVIDE', h, length)),
                                               1: row, 2: 0.0}).outputs[0]
        n = M.N(nt, 'ShaderNodeTexWhiteNoise', {'Vector': cell}, noise_dimensions='3D').outputs['Value']
        tone = M.N(nt, 'ShaderNodeMapRange', {'Value': n, 'To Min': 0.95, 'To Max': 1.04}).outputs[0]
        c = M.mix_col(nt, 1.0, colour, M.N(nt, 'ShaderNodeCombineColor', {0: tone, 1: tone, 2: tone}).outputs[0],
                      'MULTIPLY')
        c = M.mix_col(nt, M.math_op(nt, 'MULTIPLY', joint, mortar_mix), c, mortar)
        c = M.ao_darken(nt, c, 0.35)
        return M.finish(mat, nt, M.bsdf(nt, c, 0.85, spec=0.3))
    return M.cached(name, make)


def m_wall(colour: str, brick: bool):
    return m_brick(f'brick21_{colour[1:]}', colour) if brick else H.flat(f'plaster21t_{colour[1:]}', colour,
                                                                         grain=0.03, ao=0.35)


def m_leaves():
    """bright street-tree green: the clump's 'var' picks the tone (lighter on top), soft fine bump"""
    def make():
        mat, nt = M.new_mat('leaves21')
        ramp = M.N(nt, 'ShaderNodeValToRGB', {'Fac': M.attr(nt, 'var')})
        cr = ramp.color_ramp
        cols = [(0.0, '#4c9636'), (0.45, '#66b23e'), (0.8, '#84c84a'), (1.0, '#a2d85c')]
        cr.elements[0].position, cr.elements[0].color = cols[0][0], M.rgba(cols[0][1])
        cr.elements[1].position, cr.elements[1].color = cols[-1][0], M.rgba(cols[-1][1])
        for pos, col in cols[1:-1]:
            cr.elements.new(pos).color = M.rgba(col)
        c = M.ao_darken(nt, ramp.outputs['Color'], 0.3, 1.0)
        fine = M.noise(nt, M.coord(nt, 'Object', (10, 10, 10)), 3.0, 3.0)
        return M.finish(mat, nt, M.bsdf(nt, c, 0.85, spec=0.25, normal=M.bump(nt, fine, 0.35, 0.04)))
    return M.cached('leaves21', make)


# ================================================================ geometry helpers
def box_vf(size):
    sx, sy, sz = (s / 2 for s in size)
    v = [(-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz),
         (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz)]
    return v, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]


def addbox(p, size, m: Matrix):
    """an unbevelled box (12 triangles) placed by matrix m"""
    p.add(*box_vf(size), m)


def span(p, x0, x1, y0, y1, z0, z1):
    """an unbevelled axis-aligned box between two corners"""
    addbox(p, (abs(x1 - x0), abs(y1 - y0), abs(z1 - z0)),
           Matrix.Translation(Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))))


def ring(p, x0, x1, z0, z1, t, y0, y1):
    """a picture frame round the opening x0..x1 / z0..z1 (bar width t), from y0 (front) to y1"""
    o = [(x0 - t, z0 - t), (x1 + t, z0 - t), (x1 + t, z1 + t), (x0 - t, z1 + t)]
    i = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
    v = ([(x, y0, z) for x, z in o] + [(x, y0, z) for x, z in i] + [(x, y1, z) for x, z in o]
         + [(x, y1, z) for x, z in i])
    f = []
    for k in range(4):
        k2 = (k + 1) % 4
        f += [(k, k2, 4 + k2, 4 + k), (8 + k, 12 + k, 12 + k2, 8 + k2), (k, 8 + k, 8 + k2, k2),
              (4 + k, 4 + k2, 12 + k2, 12 + k)]
    p.add(v, f)


def prism(p, tri, a0, a1, axis='y'):
    """a triangle extruded: tri in (x, z) along y from a0 to a1 (axis 'y'), or tri in (y, z) along x ('x')"""
    if axis == 'y':
        v = [(u, a0, w) for u, w in tri] + [(u, a1, w) for u, w in tri]
    else:
        v = [(a0, u, w) for u, w in tri] + [(a1, u, w) for u, w in tri]
    p.add(v, [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)])


def facade_slab(p, poly, y0, y1):
    """a polygon drawn in (x, z), standing from y0 back to y1"""
    p.slab(poly, -y1, -y0, C.xz_slab_matrix())


def ball(p, c, r, segs=8, rings=6, s=(1, 1, 1)):
    p.add(*C.sphere(r, segs, rings, *s), C.mat_at(c))


def tube(p, pts, r, sides=6):
    p.add(*C.tube(pts, r, sides))


def volute(p, cx, cz, r, y=-0.08, flip=1.0, turns=1.6, tr=0.055):
    """a white scroll in the facade plane (centre cx, cz), winding inward"""
    n = 22
    pts = []
    for i in range(n + 1):
        t = i / n
        a = math.pi * 0.5 + flip * TAU * turns * t
        rr = r * (1 - 0.78 * t)
        pts.append((cx + flip * rr * math.cos(a), y, cz + rr * math.sin(a)))
    tube(p, pts, tr, 6)


# ================================================================ small goods (crates, barrels, baskets, heaps)
def m_crate():
    return H.wood_flat('crate21_planks', '#c69a66', '#a27b4d', var=True)


def m_staves():
    return M.wood('barrel21_staves', '#9a6a3e', '#7a5232', axis='Z', scale=1.2, rough=0.8, ao=0.45)


def m_wicker():
    return M.stripes('wicker21', '#c29a5a', '#a98448', period=0.045, axis='Z', rough=0.85)


def barrel(k, x, y, h=0.85, r=0.3, lying=False):
    prof = [(0.0, 0.0), (0.0, r * 0.84), (0.25 * h, r * 0.97), (0.5 * h, r), (0.75 * h, r * 0.97), (h, r * 0.84),
            (h, 0.0)]
    m = C.frame((x - h / 2, y, r), 'X', 1) if lying else C.mat_at((x, y, 0))
    k('staves', m_staves()).add(*C.lathe(prof, 12), m)
    for t in (0.1, 0.9):
        rr = r * (0.84 + 0.13 * (1 - abs(t - 0.5) * 2 * 0.9))
        k('iron', m_iron()).add(*C.lathe([(t * h - 0.03, 0), (t * h - 0.03, rr + 0.012), (t * h + 0.03, rr + 0.012),
                                          (t * h + 0.03, 0)], 12), m)


def crate(k, x, y, sx=0.62, sy=0.45, h=0.4):
    cr = k('crate', m_crate())
    span(cr, x - sx / 2, x + sx / 2, y - sy / 2, y + sy / 2, 0.0, h)
    span(cr, x - sx / 2 - 0.02, x + sx / 2 + 0.02, y - sy / 2 - 0.02, y + sy / 2 + 0.02, h - 0.06, h)
    return h


def basket(k, x, y, r=0.26, h=0.24, z=0.0):
    k('wicker', m_wicker()).add(*C.lathe([(0.0, 0.0), (0.0, r * 0.75), (h, r), (h + 0.03, r * 0.98),
                                          (h + 0.03, 0.0)], 12), C.mat_at((x, y, z)))
    return z + h + 0.03


def heap(k, key, mat, x, y, z, n, size, rng, s=(1, 1, 1), spread=0.16, segs=8):
    p = k(key, mat)
    for i in range(n):
        a = TAU * i / max(1, n - 1) + rng.uniform(-0.3, 0.3)
        d = 0.0 if i == 0 else spread * rng.uniform(0.6, 1.0)
        rz = rng.uniform(0, math.pi)
        p.add(*C.sphere(size, segs, max(4, segs - 3), *s),
              C.mat_at((x + d * math.cos(a), y + d * math.sin(a), z + size * s[2] * (1.2 if i == 0 else 0.7)), rz=rz))
