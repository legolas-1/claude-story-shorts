"""The cast's bodies as GLBs for the three.js rig (kit-docs 30, the hybrid pipeline), v2 (2026-12-14, second pass):
Blender makes each character's coat in its real cut, the sleeves with cuffs, the breeches or trousers, the boots,
gaiters or stockings, the shoes and mitten hands; three.js keeps the head card, the face and every expression, the rig,
the poses and the outline.

    blender -b --factory-startup --python-exit-code 1 -P tools/blender/lib_cast.py -- [who ...] [--check DIR]

Writes public/models/blender/cast_<who>.glb with the nodes
    body                     the coat and everything on it, origin at the hip joints
    upper, fore              sleeve segments hanging from the shoulder / elbow (fore carries the cuff)
    thigh, shin              breeches and boot / gaiter / trouser / stocking segments hanging from hip / knee
    foot                     the shoe, origin at the ankle, toe toward +z
    hand_fist, hand_open, hand_point, hand_thumb   mitten hands with a thumb, origin at the wrist, hanging down -y
and adds it to index.json. Frame (three.js after export): y up, front +z, metres; the engine's lengths (SK.UA 0.215,
SK.FA 0.2, SK.T 0.18, SK.S 0.18).

Coat cuts (COATS): 'tails' the French cut-away coat (closed chest, the skirts cut away in front and falling to tails at
the back, their insides turned back in the facing colour, breeches showing between them), 'skirt' the Austrian white
coat (closed to the waist, skirts to the knee with a narrow front opening and turned-back corners), 'robe' a long
closed coat (judges, clerk), 'short' a short artillery jacket over the breeches. The silhouette from the front is the
engine's coatee card (0.56 m above the hips to 0.245 m below, shoulder half-width 0.151 x wide, hem 0.22 x wide), so
the scale and proportions stay; front to back it is 0.75 of its width at the chest (the v1 bell was flattened to 0.6).
"""
from __future__ import annotations

import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bake_glb as B  # noqa: E402
import cast as CA  # noqa: E402
import common as C  # noqa: E402
import mats as M  # noqa: E402
from mathutils import Matrix  # noqa: E402

HERE = 'tools/blender/lib_cast.py'
TAU = math.tau
TOP, BOT = 0.56, -0.245             # the coatee card, hip-relative
WAIST = 0.19
UA, FA, TH, SH = 0.215, 0.2, 0.18, 0.18
NA = 44                             # ring segments
HAND = '#2b2325'                    # mittens: the cast's ink-dark hands, now with a thumb
SHOE = '#17121a'
BUFF = '#cbb98f'

# per character: coat cut, legs (thigh colour, shin style), extras. Colours from cast.LOOKS (main, collar = facing,
# panel = breeches, plastron, frogging, epaulet, sash, belts, buttons).
COATS: dict[str, dict] = {
    'murat': dict(cut='tails', shin='boot', thigh='#c2306f'),
    'lannes': dict(cut='tails', shin='boot', thigh='#efebe2'),
    'augeneral': dict(cut='skirt', shin='boot', thigh='#86252a', crossbelt=False),
    'auguard': dict(cut='skirt', shin='trouser', thigh='#34507a', crossbelt=True),
    'auguard2': dict(cut='skirt', shin='trouser', thigh='#34507a', crossbelt=True),
    'autorch': dict(cut='skirt', shin='trouser', thigh='#34507a', crossbelt=True),
    'grenadier': dict(cut='tails', shin='gaiter', thigh='#efebe2'),
    'grenadier2': dict(cut='tails', shin='gaiter', thigh='#efebe2'),
    'judge': dict(cut='robe', shin='stocking', thigh='#2d4a3b'),
    'judge2': dict(cut='robe', shin='stocking', thigh='#3a3a44'),
    'auclerk': dict(cut='robe', shin='stocking', thigh='#34466a'),
    'gunner': dict(cut='short', shin='gaiter', thigh='#d6cab0'),
    'gunner2': dict(cut='short', shin='gaiter', thigh='#d6cab0'),
}
WHO = list(COATS)


# ---------------------------------------------------------------- the coat's surface
def half_width(h: float, wide: float) -> float:
    """the engine's coatee card (charparts sackPts + sackFor 'coatee', front view) at height h above the hips"""
    u = min(1.0, max(0.0, (TOP - h) / (TOP - BOT)))
    t, m, b = 0.151, 0.169, 0.2204
    if u < 0.42:
        w = t + (m - t) * math.sin(u / 0.42 * math.pi / 2)
    else:
        w = m + (b - m) * (1 - math.cos((u - 0.42) / 0.58 * math.pi / 2))
    rs = min(0.2 * (TOP - BOT), w)
    if u < 0.2:
        w -= rs * (1 - math.sqrt(max(0.0, 1 - (1 - u / 0.2) ** 2)))
    return max(0.004, w) * wide


def depths(h: float) -> tuple[float, float]:
    """front and back depth as shares of the half-width: shallow at the neck (the head card sits in front there),
    a full chest, a rounded back"""
    u = (TOP - h) / (TOP - BOT)
    front = 0.55 + 0.25 * min(1.0, max(0.0, (u - 0.1) / 0.2))
    return front, 0.62


def surf(h: float, phi: float, wide: float, out: float = 0.0, flare: float = 0.0) -> tuple[float, float, float]:
    """a point on the coat at height h, angle phi (0 = the front, +pi/2 = the character's left = +x), pushed out by
    out metres; flare widens the skirts below the waist"""
    w = half_width(h, wide) * (1 + flare * max(0.0, (WAIST - h) / (WAIST - BOT)))
    f, bk = depths(h)
    s, c = math.sin(phi), math.cos(phi)
    n = 2.5
    x = w * math.copysign(abs(s) ** (2 / n), s)
    y = -w * (f if c >= 0 else bk) * math.copysign(abs(c) ** (2 / n), c)
    if out:
        ln = math.hypot(x, y) or 1.0
        x, y = x + out * x / ln, y + out * y / ln
    return (x, y, h)


def sheet(part: C.Part, h0: float, h1: float, a0: float, a1: float, wide: float, out=0.0, nh=8, na=None, flare=0.0,
          hfn=None):
    """a patch of the coat's surface between heights h0..h1 and angles a0..a1 (hfn(phi) shifts the heights: a belt
    running across the body)"""
    na = na or max(2, int(abs(a1 - a0) / TAU * NA) + 1)
    verts, faces = [], []
    for j in range(nh + 1):
        for i in range(na + 1):
            a = a0 + (a1 - a0) * i / na
            h = h0 + (h1 - h0) * j / nh + (hfn(a) if hfn else 0.0)
            verts.append(surf(h, a, wide, out, flare))
    for j in range(nh):
        for i in range(na):
            q = j * (na + 1) + i
            faces.append([q, q + 1, q + na + 2, q + na + 1])
    part.add(verts, faces, recalc=False)


def opening(cut: str, h: float) -> float:
    """half-angle of the front opening at height h (0 = closed)"""
    if h >= WAIST - 0.02:
        return 0.0
    k = (WAIST - 0.02 - h) / (WAIST - 0.02 - BOT)
    return {'tails': 0.25 + 1.25 * k ** 0.8, 'skirt': 0.12 + 0.45 * k, 'robe': 0.0, 'short': 0.0}[cut]


# ---------------------------------------------------------------- materials
def folds(nt):
    """cloth folds: long vertical creases, a little noise"""
    co = M.coord(nt, 'Object', (40.0, 40.0, 2.5))
    n = M.noise(nt, co, 1.0, 3.0, 0.5, 0.3)
    return M.bump(nt, n, 0.35, 0.01)


def cloth(name: str, col: str, sheen=0.5):
    return M.cloth(f'c2_{name}_{col}', col, rough=0.7, sheen=sheen, band=0.0, normal=folds)


def gilt():
    return M.metal('c2_gilt', '#a8894e', rough=0.42)


def leather(col='#1d1719', name='c2_leather'):
    return M.plain(name, col, rough=0.38, spec=0.55, ao=0.3, haze=False)


# ---------------------------------------------------------------- the coat
def coat(who: str, lk: dict, spec: dict, c) -> list:
    wide = lk.get('wide', 1.0)
    cut = spec['cut']
    main, facing = lk['main'], lk.get('collar', lk['main'])
    flare = {'tails': 0.05, 'skirt': 0.14, 'robe': 0.08, 'short': 0.0}[cut]
    hem = {'short': -0.02}.get(cut, BOT)
    objs = []
    # the coat: closed rings above the opening, an open sheet below it; one cloth, solidified, inside = facing
    body = C.Part('coat')
    rings = []
    nh = 40
    for j in range(nh + 1):
        h = TOP - (TOP - hem) * j / nh
        rings.append(h)
    verts, faces = [], []
    idx = {}
    for j, h in enumerate(rings):
        op = opening(cut, h)
        for i in range(NA + 1):
            a = op + (TAU - 2 * op) * i / NA if op > 0 else TAU * i / NA
            idx[(j, i)] = len(verts)
            verts.append(surf(h, a, wide, 0.0, flare))
    for j in range(nh):
        for i in range(NA):
            faces.append([idx[(j, i)], idx[(j + 1, i)], idx[(j + 1, i + 1)], idx[(j, i + 1)]])   # outward (front -y)
    body.add(verts, faces, recalc=False)
    # close the top (the dome under the head) with a cap point
    cap = C.Part('coat_cap')
    ring = [surf(TOP - 0.0001, TAU * i / NA, wide) for i in range(NA)]
    cap.add(ring + [(0, 0, TOP + 0.004)], [[i, (i + 1) % NA, NA] for i in range(NA)], recalc=True)
    ob = C.finish_in(body, c, cloth('coat', main))
    # the inside: the coat's own cloth a shade darker (a facing-coloured lining filled the whole open front with gold);
    # the turnbacks are the facing-coloured edging along the skirt fronts below
    ob.data.materials.append(cloth('lining', '#' + ''.join(f'{int(int(main[i:i + 2], 16) * 0.8):02x}' for i in (1, 3, 5))))
    sd = ob.modifiers.new('cloth', 'SOLIDIFY')
    sd.thickness = 0.012
    sd.offset = -1.0
    sd.material_offset = 1
    sd.material_offset_rim = 1
    objs.append(ob)
    objs.append(C.finish_in(cap, c, cloth('coat', main)))
    # standing collar in the facing colour
    col = C.Part('collar')
    sheet(col, TOP - 0.075, TOP - 0.012, 0.0, TAU, wide, out=0.006, nh=3, na=NA)
    objs.append(C.finish_in(col, c, cloth('facing', facing)))
    # the front's trim: plastron (lapels), hussar frogging, piping, buttons
    trim = C.Part('trim')
    if lk.get('plastron'):
        sheet(trim, WAIST + 0.01, TOP - 0.08, -0.42, 0.42, wide, out=0.004, nh=8, na=8)
    plast = lk.get('plastron')
    gold = C.Part('gold')
    if lk.get('frogging'):
        for k in range(6):
            h = WAIST + 0.04 + k * 0.05
            sheet(gold, h - 0.009, h + 0.009, -0.62, 0.62, wide, out=0.005, nh=1, na=10)
    buttons = C.Part('buttons')
    xs = (-0.34, 0.34) if plast else (0.0,)
    for k in range(6):
        h = WAIST + 0.03 + k * 0.055
        for a in xs:
            p = surf(h, a, wide, 0.007)
            buttons.add(*C.sphere(0.013, 10, 6, sz=0.8), C.mat_at(p))
    if cut in ('robe', 'short'):
        for k in range(4):
            h = (WAIST - 0.03) - k * 0.075 if cut == 'robe' else WAIST - 0.06 * (k + 1)
            if h > hem + 0.03:
                buttons.add(*C.sphere(0.012, 10, 6, sz=0.8), C.mat_at(surf(h, 0.0, wide, 0.007, flare)))
    if not plast and cut != 'robe':
        sheet(trim, WAIST - 0.02, TOP - 0.08, -0.05, 0.05, wide, out=0.003, nh=6, na=2)   # front piping
    if trim.bm.faces:
        objs.append(C.finish_in(trim, c, cloth('plastron', plast or facing)))
    if gold.bm.faces:
        objs.append(C.finish_in(gold, c, gilt()))
    btn = lk.get('buttons', '#cfc8b8')
    objs.append(C.finish_in(buttons, c, M.metal(f'c2_btn_{btn}', btn, rough=0.4) if btn != '#d9d4c8'
                            else M.plain('c2_btn_pewter', '#d9d4c8', rough=0.35, spec=0.6, haze=False)))
    # cuff-coloured edging down the skirt fronts and round the hem (the turnbacks show as the lining inside)
    if cut in ('tails', 'skirt'):
        edge = C.Part('edge')
        for side in (-1, 1):
            pts = []
            for j in range(12):
                h = WAIST - 0.02 - (WAIST - 0.02 - hem) * j / 11
                pts.append(surf(h, side * opening(cut, h), wide, 0.004, flare))
            edge.add(*C.tube(pts, 0.009, 5))
        objs.append(C.finish_in(edge, c, cloth('facing', facing)))
    # breeches between the skirts (tails, skirt) or under the short jacket
    if cut in ('tails', 'skirt', 'short'):
        br = C.Part('breeches')
        prof = [(WAIST + 0.02, 0.0), (WAIST + 0.02, 0.095), (0.06, 0.108), (-0.03, 0.104), (-0.08, 0.07), (-0.1, 0.0)]
        v, f = C.lathe(prof, 24)
        br.add([(x * wide, y * 0.85 - 0.005, z) for x, y, z in v], f)
        objs.append(C.finish_in(br, c, cloth('breeches', spec['thigh'], sheen=0.3)))
    # sash round the waist with its knot at the left hip
    if lk.get('sash'):
        sa = C.Part('sash')
        sheet(sa, WAIST - 0.05, WAIST + 0.02, 0.0, TAU, wide, out=0.01, nh=2, na=NA)
        kn = surf(WAIST - 0.02, 1.3, wide, 0.02)
        sa.add(*C.sphere(0.035, 12, 8, sy=0.7), C.mat_at(kn))
        for k, a in enumerate((0.15, -0.1)):
            sa.box((kn[0] + 0.01 * k, kn[1] - 0.005, kn[2] - 0.08), (0.04, 0.012, 0.12), C.mat_at((0, 0, 0), ry=a),
                   bevel_frac=0.2)
        objs.append(C.finish_in(sa, c, cloth('sash', lk['sash'])))
    # cross belts (grenadiers, gunners: two; the Austrian guards: one, buff, from the left shoulder)
    belts = lk.get('belts')
    if belts or spec.get('crossbelt'):
        bl = C.Part('belts')
        sides = (-1, 1) if belts else (1,)
        for s in sides:
            sheet(bl, -0.026, 0.026, -1.35, 1.35, wide, out=0.008, nh=1, na=24,
                  hfn=lambda a, s=s: 0.34 + s * 0.16 * math.sin(a))
        objs.append(C.finish_in(bl, c, M.plain(f'c2_belt_{belts or BUFF}', belts or BUFF, rough=0.55, ao=0.3,
                                                 haze=False)))
    # epaulettes: a pad and a fringe on each shoulder
    if lk.get('epaulet'):
        ep = C.Part('epaulets')
        for s in (-1, 1):
            p = surf(TOP - 0.07, s * math.pi / 2, wide, 0.01)
            ep.add(*C.sphere(0.06, 16, 8, sx=1.0, sy=0.9, sz=0.32), C.mat_at(p, ry=-s * 0.6))
            ep.add(*C.cylinder(0.058, -0.05, 0.0, 16, 0.064), C.mat_at((p[0] * 1.06, p[1], p[2] - 0.005), ry=-s * 0.6))
        em = gilt() if lk['epaulet'] == CA.GOLD else cloth('epaulet', lk['epaulet'])
        objs.append(C.finish_in(ep, c, em))
    return objs


# ---------------------------------------------------------------- limbs, shoes, hands
def limbs(who: str, lk: dict, spec: dict, c, x0: float) -> tuple[list, dict, dict]:
    """every limb part at its own x (so the AO bake does not see the others), with its node name and pivot"""
    main, facing = lk['main'], lk.get('collar', lk['main'])
    objs, part, piv = [], {}, {}

    def put(p: C.Part, node: str, mat, pivot):
        ob = C.finish_in(p, c, mat)
        objs.append(ob)
        part[ob.name] = node
        piv[node] = pivot
    k = 0

    def nxt():
        nonlocal k
        k += 1
        return x0 + 0.35 * k
    # sleeves: the upper arm (a shoulder ball at the top), the forearm with the cuff
    x = nxt()
    p = C.Part('upper')
    p.add(*C.cylinder(0.034, -UA, 0.0, 14, 0.031), C.mat_at((x, 0, 0)))
    p.add(*C.sphere(0.036, 14, 8), C.mat_at((x, 0, 0)))
    put(p, 'upper', cloth('coat', main), (x, 0, 0))
    x = nxt()
    p = C.Part('fore')
    p.add(*C.cylinder(0.031, -FA + 0.05, 0.0, 14, 0.031), C.mat_at((x, 0, 0)))
    p.add(*C.sphere(0.032, 14, 8), C.mat_at((x, 0, 0)))
    put(p, 'fore', cloth('coat', main), (x, 0, 0))
    q = C.Part('cuff')
    q.add(*C.cylinder(0.039, -FA, -FA + 0.06, 16, 0.036), C.mat_at((x, 0, 0)))
    ob = C.finish_in(q, c, cloth('facing', facing))
    objs.append(ob)
    part[ob.name] = 'fore'
    # legs: the thigh in breeches or trousers, the shin per style
    x = nxt()
    p = C.Part('thigh')
    p.add(*C.cylinder(0.042, -TH, 0.0, 14, 0.038), C.mat_at((x, 0, 0)))
    p.add(*C.sphere(0.043, 14, 8), C.mat_at((x, 0, 0)))
    put(p, 'thigh', cloth('breeches', spec['thigh'], sheen=0.3), (x, 0, 0))
    x = nxt()
    style = spec['shin']
    p = C.Part('shin')
    if style == 'boot':        # tall riding boot, a turned-down top
        p.add(*C.cylinder(0.04, -SH, -0.01, 14, 0.047), C.mat_at((x, 0, 0)))
        p.add(*C.sphere(0.04, 14, 8), C.mat_at((x, 0, 0)))
        put(p, 'shin', leather(), (x, 0, 0))
        t = C.Part('boot_top')
        t.add(*C.cylinder(0.05, -0.045, 0.0, 16, 0.052), C.mat_at((x, 0, 0)))
        ob = C.finish_in(t, c, leather('#5a3e2a', 'c2_bootcuff'))
        objs.append(ob)
        part[ob.name] = 'shin'
    elif style == 'gaiter':    # breeches to the knee, black gaiters with a button row
        p.add(*C.cylinder(0.038, -SH, 0.0, 14, 0.036), C.mat_at((x, 0, 0)))
        p.add(*C.sphere(0.038, 14, 8), C.mat_at((x, 0, 0)))
        put(p, 'shin', cloth('gaiter', '#1e1a1c', sheen=0.2), (x, 0, 0))
        b = C.Part('gaiter_buttons')
        for j in range(4):
            b.add(*C.sphere(0.007, 8, 5), C.mat_at((x + 0.03, -0.022, -0.04 - j * 0.035)))
        ob = C.finish_in(b, c, M.plain('c2_pewter', '#bdb8ac', rough=0.35, spec=0.6, haze=False))
        objs.append(ob)
        part[ob.name] = 'shin'
    elif style == 'trouser':   # the Hungarian trousers to the shoe
        p.add(*C.cylinder(0.037, -SH, 0.0, 14, 0.04), C.mat_at((x, 0, 0)))
        p.add(*C.sphere(0.038, 14, 8), C.mat_at((x, 0, 0)))
        put(p, 'shin', cloth('breeches', spec['thigh'], sheen=0.3), (x, 0, 0))
    else:                      # stockings
        p.add(*C.cylinder(0.03, -SH, 0.0, 14, 0.027), C.mat_at((x, 0, 0)))
        p.add(*C.sphere(0.032, 14, 8), C.mat_at((x, 0, 0)))
        put(p, 'shin', cloth('stocking', '#ece8df', sheen=0.4), (x, 0, 0))
    x = nxt()
    p = C.Part('foot')
    p.add(*C.sphere(1.0, 18, 10, sx=0.052, sy=0.092, sz=0.036), C.mat_at((x, -0.035, -0.008)))
    if style == 'stocking':
        p.box((x, -0.06, 0.022), (0.03, 0.012, 0.022), bevel_frac=0.3)
    put(p, 'foot', leather(SHOE, 'c2_shoe'), (x, 0, 0))
    # mitten hands round the wrist point (where the rig's hand card sat and where props are held), the thumb toward
    # the front (-y), the pointing finger down along the forearm
    for kind in ('fist', 'open', 'point', 'thumb'):
        x = nxt()
        p = C.Part('hand_' + kind)
        if kind == 'open':
            p.add(*C.sphere(1.0, 16, 10, sx=0.04, sy=0.024, sz=0.055), C.mat_at((x, 0, -0.022)))
            p.add(*C.sphere(1.0, 12, 8, sx=0.016, sy=0.016, sz=0.032), C.mat_at((x + 0.038, -0.006, -0.004), ry=-0.8))
        else:
            p.add(*C.sphere(1.0, 16, 10, sx=0.038, sy=0.034, sz=0.043), C.mat_at((x, 0, -0.012)))
            if kind == 'thumb':
                p.add(*C.sphere(1.0, 12, 8, sx=0.015, sy=0.015, sz=0.034), C.mat_at((x, -0.02, 0.026), rx=0.3))
            else:
                p.add(*C.sphere(1.0, 12, 8, sx=0.015, sy=0.015, sz=0.028), C.mat_at((x + 0.02, -0.03, -0.008),
                                                                                    ry=-0.5))
            if kind == 'point':
                p.add(*C.sphere(1.0, 12, 8, sx=0.012, sy=0.012, sz=0.04), C.mat_at((x, -0.006, -0.072)))
        put(p, 'hand_' + kind, M.plain('c2_mitten', HAND, rough=0.5, spec=0.45, ao=0.25, haze=False), (x, 0, 0))
    return objs, part, piv


NODES = ['body', 'upper', 'fore', 'thigh', 'shin', 'foot', 'hand_fist', 'hand_open', 'hand_point', 'hand_thumb']


def fresh():
    C.reset_scene()
    for cl in list(bpy.data.collections):
        bpy.data.collections.remove(cl)
    M._CACHE.clear()


def character(who: str, check: str = '') -> dict:
    fresh()
    lk = dict(CA.LOOKS[who])
    spec = COATS[who]
    c = C.coll('LIB')
    body = coat(who, lk, spec, c)
    lobjs, part, piv = limbs(who, lk, spec, c, 0.6)
    piv['body'] = (0, 0, 0)

    def part_of(ob):
        return NODES.index(part.get(ob.name, 'body'))
    if check:
        B.SCRATCH = check
    # col_gamma 1.9: the engine's sun lights a 3D coat's front fully, so navy, green and red came out 1.7 x as bright
    # as the card bodies and the navy read as a loud colour field (BUSY); GRADE v12 wants coats deep (luma 0.10-0.20)
    # and trims muted ochre; the power keeps white coats white
    return B.bake_export(f'cast_{who}', body + lobjs, size=1024, wear=0.12, bevel_r=0.004, normal=True,
                         part_of=part_of, part_names=NODES, pivots=piv, col_gamma=1.9,
                         tags=['cast', 'body', 'limbs', 'hands', who, spec['cut']], made_by=f'{HERE}:character',
                         frame=f'{who}: {spec["cut"]} coat (node body, origin at the hips, y up, front +z, 0.56 above to '
                               f'0.245 below), sleeves upper/fore with cuff, thigh, shin ({spec["shin"]}), foot, four '
                               'mitten hands; the head is the engine\'s card')


def main(argv):
    check = ''
    if '--check' in argv:
        i = argv.index('--check')
        check = argv[i + 1]
        os.makedirs(check, exist_ok=True)
        argv = argv[:i] + argv[i + 2:]
    names = [a for a in argv if not a.startswith('--')] or WHO
    for n in names:
        B.write_index([character(n, check)])
    print(f'DONE {len(names)}')


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
