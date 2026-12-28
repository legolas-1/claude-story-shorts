"""Set (c): the Austrian court martial at night, lamp-lit, for the 'twist' beat of video 20.

Room 10 x 8 x 4.6 m with its origin at ORIGIN (far from the bridge, so the two sets never share a frame). Local frame:
the judges' long table runs along Y at x = +1.4 with the judges behind it facing -X; the accused general stands at
x = -0.7; the camera looks in from -Y. Back wall at y = +4, right wall at x = +5, door wall at x = -5.

Props (real objects, rig-ready): long table with a green baize cloth, high-backed chairs, the sentence paper, the red
seal and its stamp, an ink pot and quill, papers, two table lamps, a candle chandelier, the emperor's portrait, a
Habsburg flag, a bookcase, red curtains at a night window, a clerk's desk, wainscot and plaster walls, a parquet floor
and a carpet.
"""
from __future__ import annotations

import math
import os
import random
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import mats as M  # noqa: E402
import props as P  # noqa: E402
from mathutils import Vector  # noqa: E402

ORIGIN = (1000.0, 0.0, 0.0)
RW, RD, RH = 10.0, 8.0, 4.6
TABLE_X = 1.4
TABLE_Y0, TABLE_Y1 = -2.0, 2.6
TABLE_Z = 0.78
SEAL = (TABLE_X + 0.38, -1.05)          # the red seal, in front of the first judge


def at(x, y, z):
    return (ORIGIN[0] + x, ORIGIN[1] + y, ORIGIN[2] + z)


def dark_wood():
    return M.wood('court_wood', '#4a3a2d', '#2e241c', axis='Y', scale=2.0, rough=0.5)


def room(c):
    fl = C.Part('court.floor')
    rng = random.Random(3)
    for i in range(int(RW / 0.5)):
        for j in range(int(RD / 1.6)):
            x = -RW / 2 + 0.25 + i * 0.5
            y = -RD / 2 + 0.8 + j * 1.6 + (0.8 if i % 2 else 0.0)
            if y + 0.8 > RD / 2 + 0.8:
                continue
            fl.box(at(x, min(y, RD / 2 - 0.8), -0.02), (0.49, 1.59, 0.04), bevel_frac=0.1,
                   var=rng.uniform(0.85, 1.1))
    fl.box(at(0, 0, -0.07), (RW, RD, 0.06))
    C.finish_in(fl, c, M.wood('parquet', '#7a5a3e', '#56402d', axis='Y', scale=2.5, var=True, rough=0.45))
    cp = C.Part('court.carpet')
    cp.box(at(0.3, 0.3, 0.008), (4.6, 5.6, 0.016), bevel_frac=0.3)
    C.finish_in(cp, c, M.plain('carpet_red', '#5e2a28', rough=0.95, grain=0.15, grain_scale=6, ao=0.5))
    walls = C.Part('court.walls')
    wains = C.Part('court.wainscot')
    for (x, y, w, d) in ((0, RD / 2, RW, 0.2), (RW / 2, 0, 0.2, RD), (-RW / 2, 0, 0.2, RD)):
        walls.box(at(x, y, RH / 2), (w, d, RH), bevel_frac=0.0)
        inset = (0.0, -0.12) if d == 0.2 else ((-0.12 if x > 0 else 0.12), 0.0)
        wains.box(at(x + inset[0], y + inset[1], 0.6), (w if d == 0.2 else 0.06, d if w == 0.2 else 0.06, 1.2),
                  bevel_frac=0.1)
        wains.box(at(x + inset[0] * 1.3, y + inset[1] * 1.3, 1.22), (w if d == 0.2 else 0.1, d if w == 0.2 else 0.1,
                                                                      0.06), bevel_frac=0.2)
        wains.box(at(x + inset[0] * 1.3, y + inset[1] * 1.3, RH - 0.15), (w if d == 0.2 else 0.12,
                                                                           d if w == 0.2 else 0.12, 0.3),
                  bevel_frac=0.1)
    # wainscot panels: raised rectangles along the back and right walls
    for k in range(9):
        wains.box(at(-4.2 + k * 1.05, RD / 2 - 0.16, 0.6), (0.8, 0.04, 0.8), bevel_frac=0.15)
    for k in range(7):
        wains.box(at(RW / 2 - 0.16, -3.2 + k * 1.05, 0.6), (0.04, 0.8, 0.8), bevel_frac=0.15)
    C.finish_in(walls, c, M.plain('court_plaster', '#857f6c', rough=0.9, grain=0.06, grain_scale=1.0, ao=0.55))
    C.finish_in(wains, c, dark_wood())
    ce = C.Part('court.ceiling')
    ce.box(at(0, 0, RH + 0.1), (RW, RD, 0.2))
    for k in range(5):
        ce.box(at(-4 + 2 * k, 0, RH - 0.12), (0.25, RD, 0.25), bevel_frac=0.1)
    C.finish_in(ce, c, M.plain('court_ceiling', '#5c5446', rough=0.9, ao=0.5))


def window(c):
    """A tall night window on the back wall, left, with heavy red curtains and tie-backs."""
    x0 = -2.6
    fr = C.Part('court.window_frame')
    fr.box(at(x0, RD / 2 - 0.12, 2.3), (1.5, 0.12, 2.7), bevel_frac=0.04)
    C.finish_in(fr, c, M.plain('window_frame', '#cfc6b2', rough=0.7, ao=0.4))
    gl = C.Part('court.window_glass')
    gl.box(at(x0, RD / 2 - 0.15, 2.3), (1.3, 0.04, 2.5))
    C.finish_in(gl, c, M.emissive('night_glass', '#24365a', 0.55))
    mul = C.Part('court.window_bars')
    mul.box(at(x0, RD / 2 - 0.19, 2.3), (0.05, 0.04, 2.5))
    for z in (1.5, 2.3, 3.1):
        mul.box(at(x0, RD / 2 - 0.19, z), (1.3, 0.04, 0.05))
    C.finish_in(mul, c, M.plain('window_frame', '#cfc6b2'))
    cu = C.Part('court.curtains')
    for s in (-1, 1):
        nx, nz = 18, 12
        verts, faces = [], []
        for j in range(nz + 1):
            for i in range(nx + 1):
                u, v = i / nx, j / nz
                pinch = 1 - 0.55 * math.exp(-((v - 0.45) / 0.12) ** 2)
                xx = x0 + s * (0.62 + 0.55 * u * pinch)
                yy = RD / 2 - 0.3 - 0.07 * math.sin(u * 18) * (0.6 + 0.4 * v)
                verts.append(at(xx, yy, 3.9 - v * 3.85))
        for j in range(nz):
            for i in range(nx):
                a = j * (nx + 1) + i
                faces.append([a, a + 1, a + nx + 2, a + nx + 1])
        cu.add(verts, faces, recalc=False)
    cu.box(at(x0, RD / 2 - 0.3, 3.98), (2.9, 0.12, 0.25), bevel_frac=0.2)
    co = C.finish_in(cu, c, M.cloth('velvet_red', '#5a2125', band=0.35, sheen=0.9))
    co.modifiers.new('thick', 'SOLIDIFY').thickness = 0.03
    ld = bpy.data.lights.new('court.moon', 'AREA')
    ld.energy = 120.0
    ld.color = (0.55, 0.68, 1.0)
    ld.size = 1.4
    lo = bpy.data.objects.new('court.moon', ld)
    c.objects.link(lo)
    lo.location = at(x0, RD / 2 - 0.5, 2.6)
    lo.rotation_euler = Vector((0.15, -1.0, -0.35)).to_track_quat('-Z', 'Y').to_euler()


def table(c):
    tb = C.Part('court.table')
    L = TABLE_Y1 - TABLE_Y0
    yc = (TABLE_Y0 + TABLE_Y1) / 2
    tb.box(at(TABLE_X, yc, TABLE_Z - 0.03), (1.3, L, 0.06), bevel_frac=0.2)
    for dx in (-0.55, 0.55):
        for y in (TABLE_Y0 + 0.15, TABLE_Y1 - 0.15):
            tb.add(*C.lathe([(0.0, 0.05), (0.1, 0.06), (0.15, 0.045), (0.55, 0.035), (0.62, 0.05), (0.72, 0.05),
                             (0.72, 0.0)], 10), C.mat_at(at(TABLE_X + dx, y, 0)))
    C.finish_in(tb, c, dark_wood())
    cl = C.Part('court.baize')
    cl.box(at(TABLE_X, yc, TABLE_Z + 0.004), (1.36, L + 0.06, 0.012), bevel_frac=0.3)
    # the cloth hangs down the front (toward -X) and both ends
    cl.box(at(TABLE_X - 0.69, yc, TABLE_Z - 0.3), (0.02, L + 0.06, 0.6), bevel_frac=0.3)
    for y in (TABLE_Y0 - 0.02, TABLE_Y1 + 0.02):
        cl.box(at(TABLE_X, y, TABLE_Z - 0.3), (1.36, 0.02, 0.6), bevel_frac=0.3)
    cl.box(at(TABLE_X - 0.7, yc, TABLE_Z - 0.58), (0.03, L + 0.08, 0.05), bevel_frac=0.3)
    C.finish_in(cl, c, M.cloth('baize_green', '#2f4a37', band=0.2, sheen=0.5))
    fr = C.Part('court.fringe')
    fr.box(at(TABLE_X - 0.71, yc, TABLE_Z - 0.6), (0.03, L + 0.08, 0.03), bevel_frac=0.3)
    C.finish_in(fr, c, M.metal('gold_lace', '#a8894e', rough=0.42))


def chair(name, c, loc, rot_z):
    root = C.empty(name, c, loc, 0.3)
    root.rotation_euler = (0, 0, rot_z)
    w = C.Part(name + '.wood')
    for dx in (-0.22, 0.22):
        for dy in (-0.2, 0.2):
            w.box((dx, dy, 0.24), (0.05, 0.05, 0.48), bevel_frac=0.2)
    for dx in (-0.22, 0.22):
        w.box((dx, 0.22, 0.9), (0.06, 0.06, 0.9), bevel_frac=0.2)
    w.box((0, 0.22, 1.38), (0.56, 0.08, 0.1), bevel_frac=0.3)
    w.box((0, 0, 0.47), (0.52, 0.48, 0.05), bevel_frac=0.2)
    wo = C.finish_in(w, c, dark_wood())
    wo.parent = root
    u = C.Part(name + '.seat')
    u.box((0, 0.0, 0.52), (0.46, 0.42, 0.06), bevel_frac=0.4, segs=2)
    u.box((0, 0.21, 0.95), (0.38, 0.04, 0.7), bevel_frac=0.4, segs=2)
    uo = C.finish_in(u, c, M.cloth('chair_leather', '#5b2a24', band=0.2, sheen=0.4))
    uo.parent = root
    return root


def desk_props(c):
    """Sentence paper, the red seal and stamp, ink pot, quill, papers, two table lamps."""
    objs = {}
    pp = C.Part('court.sentence')
    pp.box(at(SEAL[0] - 0.02, SEAL[1] + 0.08, TABLE_Z + 0.013), (0.3, 0.42, 0.003), C.mat_at((0, 0, 0), rz=0.25),
           bevel_frac=0.3)
    objs['paper'] = C.finish_in(pp, c, paper_mat())
    sl = C.Part('court.seal')
    sl.add(*C.cylinder(0.04, TABLE_Z + 0.014, TABLE_Z + 0.022, 20), C.mat_at(at(SEAL[0], SEAL[1], 0)))
    objs['seal'] = C.finish_in(sl, c, M.plain('seal_wax', '#9a2226', rough=0.3, spec=0.6, ao=0.2))
    st = C.Part('court.stamp')
    st.add(*C.lathe([(0.0, 0.0), (0.0, 0.034), (0.02, 0.034), (0.03, 0.018), (0.11, 0.014), (0.13, 0.026),
                     (0.16, 0.022), (0.17, 0.0)], 14))
    objs['stamp'] = so = C.finish_in(st, c, M.metal('brass', '#9c8252', rough=0.35))
    so.location = at(SEAL[0], SEAL[1], TABLE_Z + 0.16)
    ink = C.Part('court.inkpot')
    ink.add(*C.lathe([(0.0, 0.0), (0.0, 0.045), (0.05, 0.045), (0.07, 0.025), (0.08, 0.0)], 14),
            C.mat_at(at(TABLE_X - 0.1, 0.5, TABLE_Z + 0.01)))
    C.finish_in(ink, c, M.plain('ink_glass', '#1d1f26', rough=0.15, spec=0.8, ao=0.2))
    q = C.Part('court.quill')
    q.add(*C.tube([at(TABLE_X - 0.1, 0.5, TABLE_Z + 0.07), at(TABLE_X - 0.02, 0.62, TABLE_Z + 0.3)], 0.004, 4))
    for k in range(8):
        t = 0.3 + 0.08 * k
        q.add(*C.tube([at(TABLE_X - 0.1 + 0.08 * t, 0.5 + 0.12 * t, TABLE_Z + 0.07 + 0.23 * t),
                       at(TABLE_X - 0.1 + 0.08 * t - 0.03, 0.5 + 0.12 * t + 0.02, TABLE_Z + 0.07 + 0.23 * t - 0.03)],
                      0.006, 3))
    C.finish_in(q, c, M.plain('quill', '#e7e1d4', rough=0.8, ao=0.2))
    pa = C.Part('court.papers')
    rng = random.Random(5)
    for k, (y, n) in enumerate(((1.4, 5), (-1.5, 3), (2.1, 7))):
        for i in range(n):
            pa.box(at(TABLE_X + 0.15, y, TABLE_Z + 0.013 + i * 0.004), (0.28, 0.38, 0.003),
                   C.mat_at((0, 0, 0), rz=rng.uniform(-0.2, 0.2)), bevel_frac=0.3)
    C.finish_in(pa, c, paper_mat())
    for i, y in enumerate((-2.0, 2.3)):
        lamp(f'court.lamp{i}', c, at(TABLE_X + 0.35, y, TABLE_Z + 0.01))
    return objs


def paper_mat():
    def make():
        mat, nt = M.new_mat('paper_sentence')
        x, y, z = M.sep(nt, M.coord(nt, 'Object'))
        lines = M.math_op(nt, 'LESS_THAN', M.math_op(nt, 'FRACT', M.math_op(nt, 'MULTIPLY', y, 60.0)), 0.18)
        n = M.noise(nt, M.coord(nt, 'Object', (80, 80, 80)), 1.0, 2.0)
        ink = M.math_op(nt, 'MULTIPLY', lines, M.math_op(nt, 'GREATER_THAN', n, 0.45))
        c = M.mix_col(nt, M.math_op(nt, 'MULTIPLY', ink, 0.55), '#ece5d4', '#3a3230')
        return M.finish(mat, nt, M.bsdf(nt, c, 0.85, spec=0.3))
    return M.cached('paper_sentence', make)


def lamp(name, c, base):
    p = C.Part(name + '.brass')
    p.add(*C.lathe([(0.0, 0.0), (0.0, 0.09), (0.03, 0.08), (0.06, 0.03), (0.22, 0.025), (0.26, 0.07), (0.3, 0.06),
                    (0.31, 0.0)], 16), C.mat_at(base))
    C.finish_in(p, c, M.metal('brass', '#9c8252', rough=0.35))
    g = C.Part(name + '.glass')
    g.add(*C.lathe([(0.31, 0.0), (0.31, 0.05), (0.38, 0.075), (0.44, 0.04), (0.55, 0.03), (0.55, 0.0)], 16),
          C.mat_at(base))
    C.finish_in(g, c, M.emissive('lamp_glow', '#ffcf8a', 3.0))
    ld = bpy.data.lights.new(name + '.light', 'POINT')
    ld.energy = 140.0
    ld.color = (1.0, 0.7, 0.42)
    ld.shadow_soft_size = 0.12
    lo = bpy.data.objects.new(name + '.light', ld)
    c.objects.link(lo)
    lo.location = (base[0], base[1], base[2] + 0.48)


def chandelier(c):
    p = C.Part('court.chandelier')
    cz = RH - 1.25
    cx, cy = TABLE_X - 0.6, 0.3
    p.add(*C.tube([at(cx, cy, RH), at(cx, cy, cz + 0.25)], 0.012, 6))
    p.add(*C.lathe([(-0.1, 0.0), (-0.05, 0.08), (0.05, 0.1), (0.2, 0.05), (0.26, 0.0)], 14), C.mat_at(at(cx, cy, cz)))
    ring = [at(cx + 0.55 * math.cos(C.TAU * k / 24), cy + 0.55 * math.sin(C.TAU * k / 24), cz + 0.02)
            for k in range(24)]
    p.add(*C.tube(ring, 0.018, 6, closed=True))
    flames = C.Part('court.candle_flames')
    wax = C.Part('court.candles')
    for k in range(8):
        a = C.TAU * k / 8
        x, y = cx + 0.55 * math.cos(a), cy + 0.55 * math.sin(a)
        p.add(*C.tube([at(cx, cy, cz + 0.03), at((x + cx) / 2, (y + cy) / 2, cz - 0.05), at(x, y, cz + 0.02)],
                      0.01, 5))
        p.add(*C.cylinder(0.035, 0.0, 0.03, 10), C.mat_at(at(x, y, cz + 0.03)))
        wax.add(*C.cylinder(0.017, 0.06, 0.2, 10), C.mat_at(at(x, y, cz)))
        flames.add(*C.lathe([(0.0, 0.0), (0.02, 0.014), (0.05, 0.012), (0.08, 0.0)], 8), C.mat_at(at(x, y, cz + 0.2)))
    C.finish_in(p, c, M.metal('brass', '#9c8252', rough=0.35))
    C.finish_in(wax, c, M.plain('candle_wax', '#ece3cf', rough=0.5, ao=0.1))
    fo = C.finish_in(flames, c, M.flame())
    fo.visible_shadow = False
    ld = bpy.data.lights.new('court.chandelier.light', 'POINT')
    ld.energy = 900.0
    ld.color = (1.0, 0.68, 0.40)
    ld.shadow_soft_size = 0.5
    lo = bpy.data.objects.new('court.chandelier.light', ld)
    c.objects.link(lo)
    lo.location = at(cx, cy, cz + 0.25)
    fd = bpy.data.lights.new('court.fill', 'AREA')
    fd.energy = 260.0
    fd.color = (1.0, 0.78, 0.55)
    fd.size = 3.0
    fo = bpy.data.objects.new('court.fill', fd)
    c.objects.link(fo)
    fo.location = at(0.5, -3.8, 3.2)
    fo.rotation_euler = Vector((-0.1, 0.85, -0.5)).to_track_quat('-Z', 'Y').to_euler()


def portrait(c):
    """The emperor's portrait in a gilt frame on the back wall: a dark ground, a pale head, a white coat, a red sash."""
    x, z = 1.6, 2.75
    fr = C.Part('court.portrait_frame')
    fr.box(at(x, RD / 2 - 0.14, z), (1.25, 0.08, 1.55), bevel_frac=0.3, segs=2)
    C.finish_in(fr, c, M.metal('gold_frame', '#8f7444', rough=0.4))
    cv = C.Part('court.portrait')
    cv.box(at(x, RD / 2 - 0.19, z), (1.0, 0.02, 1.3), bevel_frac=0.1)
    ob = C.finish_in(cv, c, portrait_mat())
    C.set_origin(ob, at(x, RD / 2 - 0.19, z))


def portrait_mat():
    def make():
        mat, nt = M.new_mat('portrait_paint')
        x, y, z = M.sep(nt, M.coord(nt, 'Object'))
        head = M.math_op(nt, 'LESS_THAN', M.math_op(nt, 'ADD', M.math_op(nt, 'POWER', M.math_op(nt, 'DIVIDE', x, 0.17),
                                                                          2.0),
                                                    M.math_op(nt, 'POWER', M.math_op(nt, 'DIVIDE',
                                                                                     M.math_op(nt, 'SUBTRACT', z,
                                                                                               0.22), 0.2), 2.0)),
                         1.0)
        bust = M.math_op(nt, 'LESS_THAN', M.math_op(nt, 'ADD', M.math_op(nt, 'POWER', M.math_op(nt, 'DIVIDE', x, 0.42),
                                                                          2.0),
                                                    M.math_op(nt, 'POWER', M.math_op(nt, 'DIVIDE',
                                                                                     M.math_op(nt, 'ADD', z, 0.55),
                                                                                     0.5), 2.0)),
                         1.0)
        sash = M.math_op(nt, 'MULTIPLY', bust, M.math_op(nt, 'LESS_THAN', M.math_op(
            nt, 'ABSOLUTE', M.math_op(nt, 'ADD', M.math_op(nt, 'SUBTRACT', z, -0.28), M.math_op(nt, 'MULTIPLY', x, 0.9))),
            0.05))
        n = M.noise(nt, M.coord(nt, 'Object', (6, 6, 6)), 2.0, 4.0)
        bg = M.mix_col(nt, n, '#2a2119', '#4a3a28')
        col = M.mix_col(nt, bust, bg, '#d8d2c4')
        col = M.mix_col(nt, sash, col, '#8a2a2a')
        col = M.mix_col(nt, head, col, '#d9bfa4')
        return M.finish(mat, nt, M.bsdf(nt, col, 0.6, spec=0.4))
    return M.cached('portrait_paint', make)


def bookcase(c):
    x = 3.7
    cs = C.Part('court.bookcase')
    cs.box(at(x, RD / 2 - 0.35, 1.3), (1.8, 0.05, 2.6))
    for s in (-1, 1):
        cs.box(at(x + s * 0.9, RD / 2 - 0.55, 1.3), (0.06, 0.45, 2.6), bevel_frac=0.2)
    for k in range(6):
        cs.box(at(x, RD / 2 - 0.55, 0.05 + k * 0.5), (1.86, 0.45, 0.05), bevel_frac=0.2)
    cs.box(at(x, RD / 2 - 0.55, 2.65), (2.0, 0.5, 0.12), bevel_frac=0.2)
    C.finish_in(cs, c, dark_wood())
    rng = random.Random(11)
    books = C.Part('court.books')
    for k in range(5):
        xx = x - 0.85
        while xx < x + 0.8:
            w = rng.uniform(0.04, 0.09)
            h = rng.uniform(0.3, 0.42)
            tilt = rng.uniform(-0.04, 0.04) if rng.random() < 0.85 else 0.25
            books.box(at(xx + w / 2, RD / 2 - 0.52, 0.075 + k * 0.5 + h / 2), (w, rng.uniform(0.25, 0.32), h),
                      C.mat_at((0, 0, 0), ry=tilt), bevel_frac=0.1, var=rng.uniform(0.0, 1.0))
            xx += w + 0.004
    C.finish_in(books, c, books_mat())


def books_mat():
    def make():
        mat, nt = M.new_mat('book_spines')
        a = M.attr(nt, 'var')
        ramp = M.N(nt, 'ShaderNodeValToRGB', {'Fac': a})
        cr = ramp.color_ramp
        cr.interpolation = 'CONSTANT'
        cols = ['#5a2a24', '#2e3f30', '#6b5338', '#2c3346', '#7a6a4c', '#432a22']
        cr.elements[0].color = M.rgba(cols[0])
        cr.elements[1].position = 1.0
        cr.elements[1].color = M.rgba(cols[-1])
        for i, col in enumerate(cols[1:-1], 1):
            e = cr.elements.new(i / (len(cols) - 1))
            e.color = M.rgba(col)
        c = M.ao_darken(nt, ramp.outputs['Color'], 0.5, 0.2)
        return M.finish(mat, nt, M.bsdf(nt, c, 0.6, spec=0.35))
    return M.cached('book_spines', make)


def flag_and_desk(c):
    f = P.flag('court.flag', c, ('#1d1a1b', '#c4a24a'), pole_h=3.0, w=0.9, h=0.7, wave=0.05)
    f.location = at(-0.2, RD / 2 - 0.6, 0)
    f.rotation_euler = (0, 0, 0.3)
    d = C.Part('court.clerk_desk')
    d.box(at(-3.4, 1.6, 0.74), (1.1, 0.6, 0.05), bevel_frac=0.2)
    for dx in (-0.48, 0.48):
        for dy in (-0.25, 0.25):
            d.box(at(-3.4 + dx, 1.6 + dy, 0.37), (0.05, 0.05, 0.74), bevel_frac=0.2)
    C.finish_in(d, c, dark_wood())
    pp = C.Part('court.clerk_papers')
    pp.box(at(-3.35, 1.55, 0.77), (0.3, 0.4, 0.004), C.mat_at((0, 0, 0), rz=0.3), bevel_frac=0.3)
    C.finish_in(pp, c, paper_mat())
    door = C.Part('court.door')
    door.box(at(-RW / 2 + 0.12, -1.8, 1.25), (0.08, 1.4, 2.5), bevel_frac=0.05)
    C.finish_in(door, c, M.wood('door_wood', '#4a3a2c', '#33281f', axis='Z', scale=2.0))
    dfr = C.Part('court.door_frame')
    dfr.box(at(-RW / 2 + 0.1, -1.8, 2.6), (0.12, 1.7, 0.2), bevel_frac=0.2)
    for dy in (-0.78, 0.78):
        dfr.box(at(-RW / 2 + 0.1, -1.8 + dy, 1.3), (0.12, 0.14, 2.6), bevel_frac=0.2)
    C.finish_in(dfr, c, dark_wood())


def build():
    c = C.coll('set.court')
    room(c)
    window(c)
    table(c)
    for i, y in enumerate((-1.2, 0.3, 1.8)):
        chair(f'court.chair{i}', c, at(TABLE_X + 0.8, y, 0), -math.pi / 2)
    objs = desk_props(c)
    chandelier(c)
    portrait(c)
    bookcase(c)
    flag_and_desk(c)
    return c, objs
