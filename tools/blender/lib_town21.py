"""Video 21 (the upside-down cannon) town houses (canal houses, shops, back-row blocks) for the Blender library (kit-docs 30). Registered in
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
import common as C  # noqa: E402
import lib_town21_props as TP  # noqa: E402
import mats as M  # noqa: E402
from lib_town21_kit import *  # noqa: E402,F401,F403
from lib_town21_kit import D, HG, HU, ROOF_M, TAU, Kit  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

HERE = 'tools/blender/lib_town21.py'


# ================================================================ gable outlines (right half, bottom to top)
def hw_at(pts, z):
    for (x1, z1), (x2, z2) in zip(pts, pts[1:]):
        if z2 > z1 and z1 <= z <= z2:
            return x1 + (x2 - x1) * (z - z1) / (z2 - z1)
    return 0.0


def check_cover(pts, W, He, R, who):
    """the front must hide the pitched roof behind it (roof top = wall triangle + ROOF_M)"""
    z = He + 0.02
    while z < He + R + ROOF_M:
        need = min(W / 2, W / 2 * (1 - (z - He - ROOF_M) / R))
        if need > 0 and hw_at(pts, z) < min(need + 0.03, W / 2):
            raise ValueError(f'{who}: front {hw_at(pts, z):.2f} does not hide the roof ({need:.2f}) at z {z:.2f}')
        z += 0.05


def full_poly(right):
    left = [(-x, z) for x, z in reversed(right) if x > 1e-6]
    return right + left


def gable_step(W, He, R, n=3):
    tw = 0.16 * W
    sw = (W / 2 - tw) / n
    sh = R * sw / (W / 2) + 0.42
    pts = [(W / 2, 0.0), (W / 2, He)]
    x, z = W / 2, He
    caps = []
    for _ in range(n):
        z += sh
        pts.append((x, z))
        caps.append((x - sw / 2, z, sw + 0.14))
        x -= sw
        pts.append((x, z))
    top = max(z + 0.9 * sh, He + R + 0.45)
    pts.append((x, top))
    caps.append((0.0, top, 2 * x + 0.14))
    return pts, dict(top=top, hoist=top - 0.55, caps=caps, trim=None, volutes=[], band=False)


def gable_bell(W, He, R):
    tw, base = 0.2 * W, He + 0.45
    hb = R + 0.55
    pts = [(W / 2, 0.0), (W / 2, base)]
    for i in range(1, 13):
        s = i / 12
        pts.append((tw + (W / 2 - tw) * 0.5 * (1 + math.cos(math.pi * s)), base + s * hb))
    for i in range(1, 9):
        a = math.pi / 2 * i / 8
        pts.append((tw * math.cos(a), base + hb + 0.8 * tw * math.sin(a)))
    top = base + hb + 0.8 * tw
    return pts, dict(top=top, hoist=base + hb - 0.15, caps=[], trim=He, band=True,
                     volutes=[(W / 2 - 0.42, He + 0.85, 0.36)])


def gable_neck(W, He, R):
    tw, sb = 0.22 * W, He + 0.45
    hs = He + ROOF_M + R * (1 - tw / (W / 2)) + 0.45
    pts = [(W / 2, 0.0), (W / 2, sb)]
    a, b = W / 2 - tw, hs - sb
    for i in range(1, 10):
        th = math.pi / 2 * i / 9
        pts.append((tw + a * math.cos(th), sb + b * math.sin(th)))
    hn = max(He + R + 0.6, hs + 2.3)
    pts += [(tw, hn), (tw + 0.18, hn), (tw + 0.18, hn + 0.16), (0.0, hn + 0.92)]
    return pts, dict(top=hn + 0.92, hoist=hn - 0.35, caps=[], trim=He, band=True,
                     volutes=[(W / 2 - 0.5, sb + 0.4, 0.34), (tw + 0.32, hs + 0.15, 0.24)])


def gable_spout(W, He, R):
    tw = 0.2 * W
    s0 = He + 0.5
    s1 = He + ROOF_M + R * (1 - tw / (W / 2)) + 0.55
    ht = max(s1 + 1.0, He + R + 0.8)
    pts = [(W / 2, 0.0), (W / 2, s0), (tw, s1), (tw, ht), (0.0, ht + 0.7)]
    return pts, dict(top=ht + 0.7, hoist=ht - 0.3, caps=[], trim=He + 0.4, band=False, volutes=[])


GABLES = {'step': gable_step, 'bell': gable_bell, 'neck': gable_neck, 'spout': gable_spout}


# ================================================================ facade pieces
def window(k, x, z0, w, h, wy=0.0, bars=(1, 2), simple=False):
    """white frame, dark glass, white glazing bars and sill; wy = the wall plane (the window stands in front)"""
    fr, gl = k('frames', m_white()), k('glass', m_glass())
    t = 0.07 if simple else 0.1
    ring(fr, x - w / 2, x + w / 2, z0, z0 + h, t, wy - (0.08 if simple else 0.12), wy + 0.03)
    span(gl, x - w / 2, x + w / 2, wy - 0.03, wy + 0.02, z0, z0 + h)
    if simple:
        return
    nv, nh = bars
    for i in range(1, nv + 1):
        xx = x - w / 2 + w * i / (nv + 1)
        span(fr, xx - 0.03, xx + 0.03, wy - 0.07, wy - 0.02, z0, z0 + h)
    for j in range(1, nh + 1):
        zz = z0 + h * j / (nh + 1)
        span(fr, x - w / 2, x + w / 2, wy - 0.07, wy - 0.02, zz - 0.03, zz + 0.03)
    span(fr, x - w / 2 - 0.16, x + w / 2 + 0.16, wy - 0.18, wy + 0.02, z0 - t - 0.08, z0 - t)


def door(k, x, colour, kind):
    """plain, double (two leaves) or stoop (raised over three stone steps with an iron rail)"""
    fr, dr, gl, st = k('frames', m_white()), kdoor(k, colour), k('glass', m_glass()), k('stone', m_stone())
    w, h = (1.5 if kind == 'double' else 1.15), 2.35
    z0 = 0.6 if kind == 'stoop' else 0.15
    span(dr, x - w / 2, x + w / 2, -0.06, 0.02, z0, z0 + h)
    leaves = 2 if kind == 'double' else 1
    lw = w / leaves
    for i in range(leaves):
        cx = x - w / 2 + lw * (i + 0.5)
        for zz, hh in ((z0 + 0.22, 0.75), (z0 + 1.17, 0.95)):
            span(dr, cx - lw / 2 + 0.14, cx + lw / 2 - 0.14, -0.09, -0.05, zz, zz + hh)
    if leaves == 2:
        span(fr, x - 0.03, x + 0.03, -0.09, -0.04, z0, z0 + h)
    ring(fr, x - w / 2, x + w / 2, z0, z0 + h + 0.55, 0.12, -0.14, 0.03)
    span(fr, x - w / 2, x + w / 2, -0.12, -0.02, z0 + h, z0 + h + 0.08)
    span(gl, x - w / 2, x + w / 2, -0.03, 0.02, z0 + h + 0.08, z0 + h + 0.55)
    for i in (1, 2):
        xx = x - w / 2 + w * i / 3
        span(fr, xx - 0.025, xx + 0.025, -0.07, -0.02, z0 + h + 0.08, z0 + h + 0.55)
    if kind == 'stoop':
        for i in range(3):
            span(st, x - w / 2 - 0.3, x + w / 2 + 0.3, -0.3 * (3 - i) - 0.1, 0.0, 0.0, 0.2 * (i + 1))
        ir = k('iron', m_iron())
        for s in (-1, 1):
            xx = x + s * (w / 2 + 0.25)
            tube(ir, [(xx, -1.0, 0.2), (xx, -1.0, 1.0)], 0.025, 5)
            tube(ir, [(xx, -0.15, 0.6), (xx, -0.15, 1.5)], 0.025, 5)
            tube(ir, [(xx, -1.0, 1.0), (xx, -0.15, 1.5)], 0.03, 5)
    else:
        span(st, x - w / 2 - 0.25, x + w / 2 + 0.25, -0.38, 0.0, 0.0, 0.15)


def hoist_beam(k, x, z):
    bm = k('beam', m_beam())
    span(bm, x - 0.09, x + 0.09, -1.15, 0.05, z - 0.1, z + 0.1)
    span(bm, x - 0.12, x + 0.12, -0.12, 0.02, z - 0.6, z + 0.12)          # the wall plate under it
    ir = k('iron', m_iron())
    tube(ir, [(x, -1.05, z - 0.1), (x, -1.05, z - 0.45), (x, -1.0, z - 0.55), (x, -0.93, z - 0.5)], 0.022, 5)


# ================================================================ one house (canal house, shop, or a unit of a row)
def cols_for(W):
    return (-0.22 * W, 0.22 * W) if W <= 5.6 else (-0.31 * W, 0.0, 0.31 * W)


def house_unit(k, ox, spec, simple=False, shop=None, who='house'):
    """spec = (W, gable, floors under the gable, wall colour, brick?, roof, door colour, door kind, door column).
    Builds at x offset ox (facade on y 0, body to y D). Returns facts for the frame string."""
    W, gable, nf, wall, brick, roof, dcol, dkind, dslot = spec
    He = HG + (nf - 1) * HU
    R = 0.55 * W
    wl = k(f'walls_{wall[1:]}', m_wall(wall, brick))
    rf = k('roof_' + roof, m_tile() if roof == 'tile' else m_slate())
    fr, st = k('frames', m_white()), k('stone', m_stone())
    cols = cols_for(W)
    dslot = min(dslot, len(cols) - 1)
    if gable == 'cornice':
        top = _cornice_top(k, ox, W, He, wl, rf, fr, simple)
        info = dict(top=top, hoist=None)
    else:
        right, info = GABLES[gable](W, He, R)
        check_cover(right, W, He, R, who)
        facade_slab(wl, [(ox + x, z) for x, z in full_poly(right)], 0.0, 0.4)
        span(wl, ox - W / 2, ox + W / 2, 0.3, D, 0.0, He)
        prism(wl, [(ox - W / 2, He), (ox + W / 2, He), (ox, He + R)], 0.3, D)
        _roof_y(rf, ox, W, He, R, 0.25, D + 0.25)
        _gable_trim(k, ox, W, He, right, info, simple)
    # chimney on the back half of the roof
    cx = ox + (0.24 * W if sum(map(ord, who)) % 2 else -0.24 * W)
    zr = (He + R * (1 - 0.48)) if gable != 'cornice' else He + 2.6
    span(wl, cx - 0.32, cx + 0.32, D * 0.68 - 0.4, D * 0.68 + 0.4, zr - 0.6, zr + 1.1)
    span(st, cx - 0.4, cx + 0.4, D * 0.68 - 0.48, D * 0.68 + 0.48, zr + 1.1, zr + 1.24)
    # plinth
    span(st, ox - W / 2, ox + W / 2, -0.06, 0.05, 0.0, 0.45)
    # front windows, floor by floor
    for f in range(nf):
        if f == 0:
            if shop is not None:
                continue
            zb, hh = 0.75, 2.1
        else:
            zb, hh = HG + (f - 1) * HU + 0.55, (HU - 1.0) if f < nf - 1 else HU - 1.2
        for i, x in enumerate(cols):
            if f == 0 and i == dslot:
                continue
            window(k, ox + x, zb, 1.0 if len(cols) == 3 else 1.15, hh, simple=simple)
    if gable != 'cornice':
        _gable_windows(k, ox, He, right, info, simple)
    if info.get('hoist') and not simple:
        hoist_beam(k, ox, info['hoist'])
    if simple:
        span(kdoor(k, dcol), ox + cols[dslot] - 0.55, ox + cols[dslot] + 0.55, -0.05, 0.02, 0.1, 2.5)
        ring(fr, ox + cols[dslot] - 0.55, ox + cols[dslot] + 0.55, 0.1, 2.5, 0.08, -0.08, 0.03)
    elif shop is None:
        door(k, ox + cols[dslot], dcol, dkind)
    # back wall: dark window insets
    ins = k('insets', m_inset())
    for f in range(nf):
        zb = 0.8 if f == 0 else HG + (f - 1) * HU + 0.6
        for x in (cols[0], cols[-1]):
            span(ins, ox + x - 0.5, ox + x + 0.5, D - 0.01, D + 0.04, zb, zb + 1.6)
    return dict(W=W, He=He, top=info['top'], cols=cols, dslot=dslot)


def _roof_y(rf, ox, W, He, R, y0, y1):
    half = W / 2 - 0.02
    ln, ang = math.hypot(half, R), math.atan2(R, half)
    for s in (1, -1):
        rf.box((ox + s * half / 2, (y0 + y1) / 2, He + R / 2 + 0.1), (ln + 0.1, y1 - y0, 0.2),
               Matrix.Rotation(s * ang, 4, 'Y'), bevel_frac=0.1)


def _roof_x(rf, ox, W, ez, rise, y0, y1):
    half = (y1 - y0) / 2
    ln, ang = math.hypot(half, rise), math.atan2(rise, half)
    for s in (1, -1):
        rf.box((ox, (y0 + y1) / 2 - s * half / 2, ez + rise / 2 + 0.1), (W - 0.04, ln + 0.1, 0.2),
               Matrix.Rotation(s * ang, 4, 'X'), bevel_frac=0.1)


def _cornice_top(k, ox, W, He, wl, rf, fr, simple):
    """a flat front with a big white cornice; roof ridge along x behind it, a dormer with the hoist hatch"""
    hp = He + 0.8
    facade_slab(wl, [(ox - W / 2, 0.0), (ox + W / 2, 0.0), (ox + W / 2, hp), (ox - W / 2, hp)], 0.0, 0.4)
    ez, rise, y0, y1 = He + 0.2, 3.0, 0.3, D
    span(wl, ox - W / 2, ox + W / 2, 0.3, D, 0.0, ez)
    prism(wl, [(y0, ez), (y1, ez), ((y0 + y1) / 2, ez + rise)], ox - W / 2 + 0.02, ox + W / 2 - 0.02, axis='x')
    _roof_x(rf, ox, W, ez, rise, y0 - 0.1, y1 + 0.2)
    span(fr, ox - W / 2 - 0.12, ox + W / 2 + 0.12, -0.5, 0.42, hp - 0.32, hp)
    span(fr, ox - W / 2 - 0.04, ox + W / 2 + 0.04, -0.3, 0.3, hp - 0.55, hp - 0.32)
    span(fr, ox - W / 2, ox + W / 2, -0.12, 0.02, He - 0.12, He + 0.25 - 0.32 + 0.12)
    if simple:
        return ez + rise
    # dormer on the front slope, white front with the hoist hatch, little slate gable on top
    yd, zt = 1.4, ez + 2.4
    span(wl, ox - 0.95, ox + 0.95, yd, yd + 2.0, ez, zt)
    prism(rf, [(ox - 1.1, zt - 0.05), (ox + 1.1, zt - 0.05), (ox, zt + 0.7)], yd - 0.15, yd + 2.0)
    span(fr, ox - 0.95, ox + 0.95, yd - 0.04, yd + 0.02, zt - 0.2, zt)
    window(k, ox, ez + 0.75, 0.95, 1.25, wy=yd, bars=(1, 1))
    hoist_beam_at(k, ox, zt + 0.25, yd)
    return ez + rise


def hoist_beam_at(k, x, z, y_wall):
    bm = k('beam', m_beam())
    span(bm, x - 0.09, x + 0.09, -0.75, y_wall + 0.05, z - 0.1, z + 0.1)
    ir = k('iron', m_iron())
    tube(ir, [(x, -0.65, z - 0.1), (x, -0.65, z - 0.45), (x, -0.6, z - 0.55), (x, -0.53, z - 0.5)], 0.022, 5)


def _gable_trim(k, ox, W, He, right, info, simple):
    fr = k('frames', m_white())
    if info['band']:
        span(fr, ox - W / 2, ox + W / 2, -0.12, 0.02, He - 0.1, He + 0.1)
    if info['trim'] is not None:      # a white edge along the whole outline above the shoulder
        line = [(x, z) for x, z in right if z >= info['trim'] - 1e-6]
        line = full_poly(line) if line[-1][0] < 1e-6 else line + [(-x, z) for x, z in reversed(line)]
        pts = [(ox + x * (1 + 0.012), -0.04, z + 0.03) for x, z in line]
        tube(fr, pts, 0.07 if simple else 0.09, 5 if simple else 6)
    for cx, z, w in info['caps']:
        xs = (cx,) if cx == 0.0 else (cx, -cx)
        for x in xs:
            span(fr, ox + x - w / 2, ox + x + w / 2, -0.1, 0.42, z, z + 0.12)
    if not simple:
        for cx, cz, r in info['volutes']:
            volute(fr, ox + cx, cz, r, flip=1.0)
            volute(fr, ox - cx, cz, r, flip=-1.0)


def _gable_windows(k, ox, He, right, info, simple):
    """rows of windows inside the gable, as many as fit under the hoist beam"""
    w, h = 0.95, 1.5
    z0 = He + 0.65
    stop = (info['hoist'] - 0.25) if info.get('hoist') else info['top'] - 0.6
    while z0 + 1.0 <= stop:
        h = 1.5 if z0 + 1.5 <= stop else stop - z0        # the top one may be a short hoist hatch
        hw = min(hw_at(right, z) for z in (z0 - 0.15, z0 + h / 2, z0 + h + 0.15))
        if hw >= w + 0.75:
            xs = (-(w / 2 + 0.4), w / 2 + 0.4)
        elif hw >= w / 2 + 0.3:
            xs = (0.0,)
        else:
            break
        for x in xs:
            window(k, ox + x, z0, w, h, bars=(1, 1), simple=simple)
        z0 += 2.3


# ================================================================ 1. canal houses
# key: (W, gable, floors under the gable, wall, brick?, roof, door colour, door kind, door column)
CANAL = {
    'a': (6.0, 'step', 3, '#a9452f', True, 'slate', GREEN, 'stoop', 0),
    'b': (5.5, 'bell', 3, '#2f4560', False, 'tile', RED, 'plain', 1),
    'c': (6.5, 'neck', 4, '#e6d6b4', False, 'tile', BLUE, 'double', 1),
    'd': (5.0, 'spout', 3, '#7b4e33', True, 'tile', CREAM, 'plain', 0),
    'e': (7.0, 'cornice', 4, '#ece7dc', False, 'slate', BLACK, 'stoop', 1),
    'f': (6.0, 'step', 4, '#d27a3a', True, 'slate', GREEN, 'plain', 2),
    'g': (5.5, 'bell', 3, '#2c2c31', False, 'tile', RED, 'double', 0),
    'h': (6.0, 'neck', 3, '#8d2f27', True, 'slate', CREAM, 'stoop', 2),
}
COLOUR_NAMES = {'#a9452f': 'brick red', '#2f4560': 'dark blue', '#e6d6b4': 'cream', '#7b4e33': 'brown brick',
                '#ece7dc': 'white', '#d27a3a': 'orange brick', '#2c2c31': 'near-black', '#8d2f27': 'oxblood brick',
                '#b04a32': 'brick red'}


def _frame(spec, info, extra=''):
    W, gable, nf = spec[0], spec[1], spec[2]
    rows = 'and a dormer' if gable == 'cornice' else 'plus the gable windows'
    return (f'canal house, {COLOUR_NAMES.get(spec[3], spec[3])} {gable} {"front" if gable == "cornice" else "gable"}, '
            f'{W:g} m wide (x {-W / 2:g}..{W / 2:g}), body {D:g} m deep (z 0..-{D:g}), {nf} floors {rows}, eaves y '
            f'{info["He"]:.1f}, top y {info["top"]:.1f}; {spec[5]} roof, white frames, hoist beam at the top; origin at '
            f'the front-bottom-centre of the facade, facade facing +z (frames, door steps, beam stand up to 1.2 m in '
            f'front){extra}')


def canal(key):
    def build():
        k = Kit()
        info = house_unit(k, 0.0, CANAL[key], who=f'canal21_{key}')
        return dict(objs=k.objs(), size=2048, wear=0.1, tags=['set', 'house', 'canal', 'town', 'facade', 'v21'],
                    frame=_frame(CANAL[key], info))
    build.__name__ = f'canal21_{key}'
    return build


# ================================================================ 2. shops
SHOPS = {   # house spec, awning colour, pictogram, goods
    'baker': ((6.0, 'step', 3, '#b04a32', True, 'tile', GREEN, 'plain', 0), '#c8402f', 'bread', 'baker'),
    'fish': ((5.5, 'bell', 3, '#ece7dc', False, 'slate', BLUE, 'plain', 1), '#2f6fa8', 'fish', 'fish'),
    'chandler': ((6.0, 'neck', 3, '#2f4560', False, 'tile', RED, 'plain', 2), '#2f8a52', 'anchor', 'chandler'),
    'tavern': ((5.5, 'spout', 3, '#7b4e33', True, 'tile', GREEN, 'plain', 0), '#e0822e', 'mug', 'tavern'),
    'cloth': ((6.5, 'cornice', 3, '#d27a3a', True, 'slate', BLACK, 'plain', 1), '#2a9a95', 'scissors', 'cloth'),
}


def shop_front(k, spec, awning, picto, goods, cols, dslot):
    W, dcol = spec[0], spec[6]
    xd = cols[dslot]
    door(k, xd, dcol, 'plain')
    # the shop window on the other side of the door
    if xd < 0:
        x0, x1 = xd + 0.9, W / 2 - 0.4
    elif xd > 0:
        x0, x1 = -W / 2 + 0.4, xd - 0.9
    else:
        x0, x1 = -W / 2 + 0.4, -0.9      # door in the middle: window on the left
    fr, gl, pt = k('frames', m_white()), k('glass', m_glass()), kdoor(k, dcol)
    ring(fr, x0, x1, 0.6, 2.75, 0.13, -0.14, 0.03)
    span(gl, x0, x1, -0.03, 0.02, 0.6, 2.75)
    n = max(2, round((x1 - x0) / 0.55))
    for i in range(1, n):
        xx = x0 + (x1 - x0) * i / n
        span(fr, xx - 0.03, xx + 0.03, -0.08, -0.02, 0.6, 2.75)
    for zz in (1.35, 2.15):
        span(fr, x0, x1, -0.08, -0.02, zz - 0.03, zz + 0.03)
    span(pt, x0 - 0.13, x1 + 0.13, -0.1, 0.02, 0.15, 0.47)           # painted stall riser
    span(fr, x0 - 0.25, x1 + 0.25, -0.2, 0.02, 0.47, 0.55)           # the window board
    span(pt, x0 - 0.3, x1 + 0.3, -0.16, 0.02, 2.95, 3.38)            # fascia
    # striped canvas awning, sloping out, with its valance and two iron stays
    cv = k('awning', M.stripes(f'awning21_{awning[1:]}', awning, CREAM, period=0.5, axis='X', rough=0.85))
    ax0, ax1 = x0 - 0.2, x1 + 0.2
    ln, ang = math.hypot(1.5, 0.6), math.atan2(0.6, 1.5)
    addbox(cv, (ax1 - ax0, ln, 0.04), Matrix.Translation(Vector(((ax0 + ax1) / 2, -0.75, 3.0)))
           @ Matrix.Rotation(ang, 4, 'X'))
    span(cv, ax0, ax1, -1.54, -1.5, 2.4, 2.72)
    for s in (-1, 1):
        prism(cv, [(-0.02, 3.3), (-1.5, 2.72), (-0.02, 2.72)], ax0 if s < 0 else ax1 - 0.03,
              ax0 + 0.03 if s < 0 else ax1, axis='x')
    ir = k('iron', m_iron())
    for xx in (ax0 + 0.1, ax1 - 0.1):
        tube(ir, [(xx, 0.0, 2.3), (xx, -1.45, 2.68)], 0.025, 5)
    for x in cols:      # ordinary windows where the shop window does not reach
        if x != xd and not (x0 - 0.4 < x < x1 + 0.4):
            window(k, x, 0.75, 1.0 if len(cols) == 3 else 1.15, 2.1)
    sign(k, xd, picto, dcol)
    GOODS[goods](k, (x0 + x1) / 2, (x1 - x0))


def sign(k, x, picto, colour):
    """a hanging painted sign, square to the facade, over the door: iron arm, two chains, a cream board in a coloured
    frame and a pictogram through it (seen from both sides)"""
    ir = k('iron', m_iron())
    span(ir, x - 0.035, x + 0.035, -1.35, 0.02, 3.86, 3.94)
    tube(ir, [(x, 0.0, 3.42), (x, -0.75, 3.9)], 0.028, 5)
    for y in (-0.45, -1.15):
        tube(ir, [(x, y, 3.86), (x, y, 3.66)], 0.015, 4)
    bd, fr = k('sign', m_flat('sign21_board', CREAM)), kdoor(k, colour)
    yc, zc = -0.8, 3.33
    span(bd, x - 0.03, x + 0.03, yc - 0.42, yc + 0.42, zc - 0.31, zc + 0.31)
    for y0, y1, z0, z1 in ((-0.47, 0.47, 0.31, 0.37), (-0.47, 0.47, -0.37, -0.31), (-0.47, -0.41, -0.31, 0.31),
                           (0.41, 0.47, -0.31, 0.31)):
        span(fr, x - 0.045, x + 0.045, yc + y0, yc + y1, zc + z0, zc + z1)
    PICTOS[picto](k, x, yc, zc)


def p_bread(k, x, y, z):
    p = k('picto_bread', m_flat('bread21', '#c9873c'))
    ball(p, (x, y, z - 0.02), 1.0, 14, 8, (0.07, 0.27, 0.14))
    sc = k('picto_dark', m_flat('picto21_dark', '#5a3520'))
    for dy in (-0.12, 0.0, 0.12):
        for s in (-1, 1):
            addbox(sc, (0.02, 0.035, 0.13), Matrix.Translation(Vector((x + s * 0.06, y + dy, z + 0.02)))
                   @ Matrix.Rotation(0.5, 4, 'X'))


def p_fish(k, x, y, z):
    p = k('picto_fish', m_flat('fish21', '#7f9fb5'))
    ball(p, (x, y + 0.06, z), 1.0, 14, 8, (0.06, 0.24, 0.11))
    prism(p, [(y - 0.15, z), (y - 0.32, z + 0.13), (y - 0.32, z - 0.13)], x - 0.045, x + 0.045, axis='x')
    e = k('picto_dark', m_flat('picto21_dark', '#5a3520'))
    for s in (-1, 1):
        ball(e, (x + s * 0.05, y + 0.22, z + 0.03), 0.025, 6, 4)


def p_anchor(k, x, y, z):
    p = k('picto_anchor', m_flat('picto21_iron', '#30343b'))
    tube(p, [(x, y, z + 0.2), (x, y, z - 0.2)], 0.04, 6)
    tube(p, [(x, y - 0.14, z + 0.12), (x, y + 0.14, z + 0.12)], 0.04, 6)
    arc = [(x, y + 0.2 * math.cos(a), z - 0.04 - 0.17 * math.sin(a))
           for a in (math.pi * i / 10 for i in range(11))]
    tube(p, arc, 0.04, 6)
    tube(p, [(x, y + 0.07 * math.cos(a), z + 0.27 + 0.07 * math.sin(a)) for a in (TAU * i / 12 for i in range(13))],
         0.025, 5)


def p_mug(k, x, y, z):
    p = k('picto_mug', m_flat('mug21_beer', '#d99a2e'))
    span(p, x - 0.065, x + 0.065, y - 0.14, y + 0.08, z - 0.2, z + 0.1)
    tube(p, [(x, y + 0.08 + 0.1 * math.sin(a), z - 0.05 + 0.1 * math.cos(a)) for a in
             (math.pi * i / 8 for i in range(9))], 0.025, 5)
    f = k('picto_foam', m_flat('foam21', '#f2eee4'))
    ball(f, (x, y - 0.03, z + 0.12), 1.0, 10, 6, (0.07, 0.14, 0.07))
    ball(f, (x, y - 0.12, z + 0.1), 1.0, 8, 5, (0.065, 0.06, 0.05))


def p_scissors(k, x, y, z):
    p = k('picto_steel', m_flat('picto21_steel', '#8d949c'))
    for dz in (0.08, -0.08):
        tube(p, [(x, y - 0.19 + 0.07 * math.cos(a), z + dz + 0.07 * math.sin(a)) for a in
                 (TAU * i / 12 for i in range(13))], 0.025, 5)
    for s in (1, -1):
        addbox(p, (0.09, 0.4, 0.045), Matrix.Translation(Vector((x, y + 0.06, z)))
               @ Matrix.Rotation(s * 0.22, 4, 'X'))


PICTOS = {'bread': p_bread, 'fish': p_fish, 'anchor': p_anchor, 'mug': p_mug, 'scissors': p_scissors}


# ---------------------------------------------------------------- goods by the shop
def g_baker(k, xc, wdt):
    rng = random.Random(5)
    loaf = m_flat('bread21', '#c9873c')
    for i, dx in enumerate((-0.45, 0.35)):
        top = basket(k, xc + dx, -0.6, r=0.3, h=0.22, z=0.0 if i else crate(k, xc + dx, -0.6, 0.7, 0.5, 0.35))
        heap(k, 'loaves', loaf, xc + dx, -0.6, top, 4, 0.1, rng, s=(1.6, 0.9, 0.75), spread=0.13)
    sk = k('sack', m_flat('sack21', '#d8c9a8'))
    ball(sk, (xc + wdt / 2 - 0.15, -0.55, 0.32), 1.0, 10, 7, (0.24, 0.2, 0.34))


def g_fish(k, xc, wdt):
    rng = random.Random(7)
    fish = m_flat('fish21', '#7f9fb5')
    for dx in (-0.5, 0.25):
        h = crate(k, xc + dx, -0.6, 0.66, 0.46, 0.34)
        p = k('fish', fish)
        for i in range(5):
            p.add(*C.sphere(1.0, 8, 5, 0.22, 0.06, 0.05),
                  C.mat_at((xc + dx + rng.uniform(-0.12, 0.12), -0.6 + (i - 2) * 0.08, h + 0.03), rz=rng.uniform(-0.3, 0.3)))
    barrel(k, xc + wdt / 2 - 0.1, -0.55, 0.75, 0.27)
    heap(k, 'fish', fish, xc + wdt / 2 - 0.1, -0.55, 0.75, 3, 1.0, rng, s=(0.18, 0.06, 0.05), spread=0.1)


def g_chandler(k, xc, wdt):
    rope = M.stripes('rope21', '#c8a46a', '#a8854e', period=0.05, axis='Z', diag=1.0, rough=0.85)
    for dx, z in ((-0.55, 0.0), (-0.55, 0.12), (0.05, 0.0)):
        k('rope', rope).add(*C.lathe([(z + 0.06 + 0.06 * math.sin(a), 0.22 + 0.06 * math.cos(a))
                                      for a in (TAU * i / 8 for i in range(8))], 14, closed=True),
                            C.mat_at((xc + dx, -0.6, 0.0)))
    barrel(k, xc + 0.65, -0.55, 0.8, 0.28)
    ir = k('anchor', m_flat('picto21_iron', '#30343b'))
    ax, ay = xc + wdt / 2 + 0.15, -0.25
    tube(ir, [(ax, ay, 0.12), (ax, ay - 0.08, 1.05)], 0.035, 6)
    tube(ir, [(ax - 0.22, ay - 0.06, 0.85), (ax + 0.22, ay - 0.06, 0.85)], 0.03, 6)
    tube(ir, [(ax + 0.3 * math.cos(a), ay - 0.02, 0.32 - 0.22 * math.sin(a)) for a in
              (math.pi * i / 8 for i in range(9))], 0.035, 6)


def g_tavern(k, xc, wdt):
    barrel(k, xc - 0.55, -0.55, 0.9, 0.32)
    barrel(k, xc + 0.1, -0.6, 1.0, 0.3, lying=True)
    for s in (-1, 1):
        span(k('crate', m_crate()), xc + 0.1 + s * 0.35 - 0.05, xc + 0.1 + s * 0.35 + 0.05, -0.85, -0.35, 0.0, 0.14)
    mugs = k('mugs', m_flat('mug21_pewter', '#8d949c'))
    for dx in (-0.12, 0.08):
        mugs.add(*C.cylinder(0.05, 0.9, 1.04, 8), C.mat_at((xc - 0.55 + dx, -0.55, 0.0)))


def g_cloth(k, xc, wdt):
    span(k('crate', m_crate()), xc - 0.7, xc + 0.7, -0.85, -0.35, 0.55, 0.62)
    for s in (-1, 1):
        span(k('crate', m_crate()), xc + s * 0.6 - 0.05, xc + s * 0.6 + 0.05, -0.8, -0.4, 0.0, 0.55)
    cloths = [('#b23a2e', 'cloth21_red'), ('#2f4f8a', 'cloth21_blue'), ('#e9dfc6', 'cloth21_cream'),
              ('#3f7d4a', 'cloth21_green'), ('#c9822e', 'cloth21_ochre')]
    for i, (col, nm) in enumerate(cloths):
        x = xc - 0.5 + i * 0.25
        k(nm, m_flat(nm, col)).add(*C.cylinder(0.1, -0.28, 0.28, 10), C.frame((x, -0.6, 0.72), 'Y', 1))
    for i, (col, nm) in enumerate(cloths[:3]):
        k(nm, m_flat(nm, col)).add(*C.cylinder(0.1, -0.28, 0.28, 10), C.frame((xc - 0.37 + i * 0.25, -0.6, 0.9), 'Y', 1))
    top = basket(k, xc + wdt / 2 - 0.05, -0.55, r=0.28, h=0.3)
    for i, (col, nm) in enumerate(cloths[1:4]):
        span(k(nm, m_flat(nm, col)), xc + wdt / 2 - 0.2, xc + wdt / 2 + 0.1, -0.7, -0.4, top + i * 0.06,
             top + i * 0.06 + 0.06)


GOODS = {'baker': g_baker, 'fish': g_fish, 'chandler': g_chandler, 'tavern': g_tavern, 'cloth': g_cloth}


def shop(key):
    spec, awning, picto, goods = SHOPS[key]

    def build():
        k = Kit()
        info = house_unit(k, 0.0, spec, shop=True, who=f'shop21_{key}')
        shop_front(k, spec, awning, picto, goods, info['cols'], info['dslot'])
        return dict(objs=k.objs(), size=2048, wear=0.1, tags=['set', 'house', 'shop', key, 'canal', 'town', 'v21'],
                    frame=_frame(spec, info, f'; ground floor is a {key} shop: big shop window, striped awning (out '
                                              f'to z 1.55, low edge y 2.4), a hanging {picto} sign over the door (board '
                                              f'y 3.0-3.7, out to z 1.3), goods on the ground in front (to z 1.2)'))
    build.__name__ = f'shop21_{key}'
    return build


# ================================================================ 3. back-row blocks
ROWS = {
    'a': [(5.0, 'step', 3, '#a9452f', True, 'slate', GREEN, 'plain', 0),
          (6.0, 'spout', 4, '#e6d6b4', False, 'tile', BLUE, 'plain', 1),
          (5.5, 'bell', 3, '#7b4e33', True, 'tile', RED, 'plain', 0),
          (5.5, 'cornice', 3, '#2f4560', False, 'slate', BLACK, 'plain', 1)],
    'b': [(7.0, 'cornice', 3, '#ece7dc', False, 'tile', GREEN, 'plain', 1),
          (6.0, 'neck', 3, '#d27a3a', True, 'slate', BLUE, 'plain', 0),
          (7.0, 'cornice', 4, '#8d2f27', True, 'tile', BLACK, 'plain', 2)],
    'c': [(4.5, 'spout', 3, '#2c2c31', False, 'tile', RED, 'plain', 0),
          (5.0, 'step', 4, '#b04a32', True, 'tile', GREEN, 'plain', 1),
          (4.5, 'spout', 3, '#e6d6b4', False, 'slate', BLUE, 'plain', 1),
          (5.0, 'step', 3, '#7b4e33', True, 'slate', RED, 'plain', 0)],
}


def roofblock(key):
    units = ROWS[key]

    def build():
        k = Kit()
        L = sum(u[0] for u in units)
        x = -L / 2
        tops = []
        for i, u in enumerate(units):
            info = house_unit(k, x + u[0] / 2, u, simple=True, who=f'roofblock21_{key}_{i}')
            if u[1] == 'cornice':     # simple dormers on the long roofs
                _dormer(k, x + u[0] / 2, info['He'] + 0.2)
            tops.append(f'{info["top"]:.1f}')
            x += u[0]
        desc = ', '.join(f'{u[0]:g} m {u[1]}' for u in units)
        return dict(objs=k.objs(), size=2048, wear=0.05, tags=['set', 'houses', 'row', 'roofs', 'town', 'far', 'v21'],
                    frame=f'back-row block of {len(units)} joined narrow houses ({desc}), {L:g} m long (x '
                          f'{-L / 2:g}..{L / 2:g}), {D:g} m deep (z 0..-{D:g}), tops y {"/".join(tops)}; simple '
                          'detail (white-framed dark windows, dark insets at the back) but full tile and slate roofs, '
                          'chimneys and dormers for the aerial view; origin at the front-bottom-centre, fronts facing +z')
    build.__name__ = f'roofblock21_{key}'
    return build


def _dormer(k, x, ez):
    """a small dormer on the back slope of an x-ridge roof (the front one is the hoist dormer)"""
    wl = k('walls_ece7dc', m_wall('#ece7dc', False))
    yd = D - 1.4
    span(wl, x - 0.8, x + 0.8, yd - 1.6, yd, ez, ez + 2.0)
    prism(k('roof_slate', m_slate()), [(x - 0.95, ez + 1.95), (x + 0.95, ez + 1.95), (x, ez + 2.55)], yd - 1.7,
          yd + 0.15)
    span(k('insets', m_inset()), x - 0.4, x + 0.4, yd - 0.01, yd + 0.04, ez + 0.6, ez + 1.6)
    yf = 1.4
    span(wl, x - 0.8, x + 0.8, yf, yf + 1.6, ez, ez + 2.0)
    prism(k('roof_slate', m_slate()), [(x - 0.95, ez + 1.95), (x + 0.95, ez + 1.95), (x, ez + 2.55)], yf - 0.15,
          yf + 1.7)
    window(k, x, ez + 0.6, 0.8, 1.0, wy=yf, simple=True)

# ================================================================ registry
REGISTRY = {
    **{f'canal21_{k}': canal(k) for k in CANAL},
    **{f'shop21_{k}': shop(k) for k in SHOPS},
    **{f'roofblock21_{k}': roofblock(k) for k in ROWS},
    **TP.REGISTRY,     # tower, trees, vehicles, stall, bench, flower box
}
