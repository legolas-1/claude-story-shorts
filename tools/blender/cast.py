"""The video 20 cast as rig-ready Blender characters in the reference Shorts cartoon look (doc 29 shading).

Build:   blender -b --factory-startup --python-exit-code 1 -P tools/blender/cast.py      (lineup + v20_cast.blend)
Use:     import cast; root = cast.build('murat', 'hook.murat', coll, expr='laugh'); cast.pose(root, POSE)

A character is a hierarchy of separate named objects, each with its origin on its joint (character space: feet on z = 0,
front = -Y, the character's left = +X):

    <name>               empty at the feet (move and turn the whole character here)
      .hips              empty at the hip joints (bob, sit)
        .body            the coat (bell lathe), origin at the hips; costume panels are shader masks in body space
          .trim/.gold/.sash/.belts   buttons, epaulettes, lace, sash, cross belts
          .head          the head, origin at its centre; face = decal image in the material's 'face' node
            .hat ...     hat parts, plume, cockade
            .fx_sweat    sweat drops (hidden unless the pose asks for them)
          .arm_L/.arm_R  upper arm, origin at the shoulder, rest pointing down (-Z)
            .fore_L      forearm, origin at the elbow
              .hand_L    hand ball, origin at the wrist; props are parented here
        .leg_L/.leg_R    thigh, origin at the hip joint -> .shin_L (knee) -> .foot_L (ankle)

Outline (inverted hull) on body, head, hat and epaulettes only. Limbs, hands and shoes are ink-coloured sticks.
"""
from __future__ import annotations

import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cast_hats as H  # noqa: E402
import common as C  # noqa: E402
import faces as F  # noqa: E402
import mats as M  # noqa: E402
from mathutils import Matrix, Quaternion, Vector  # noqa: E402

V20_DIR = os.path.join(C.SRC_DIR, 'v20')
FACE_DIR = os.path.join(V20_DIR, 'faces')
R = 0.31                     # head radius
HEAD_Z = 1.21                # head centre above the feet
HIP_Z = 0.36
SHOULDER = (0.18, 0.47)      # body space (x, z)
UPPER, FORE, HAND_R, LIMB_R = 0.21, 0.19, 0.05, 0.021
THIGH, SHIN = 0.17, 0.16
OUTLINE = 0.015

GOLD, HERO = '#a8894e', '#c2306f'
AU_BLACK, AU_YELLOW, AU_WHITE = '#201c1d', '#c3a24c', '#eeebe2'
AU_PANTS, DEEP_RED, FR_BLUE = '#34507a', '#86252a', '#1d2b58'
SKIN = '#f8eee0'

# Costume table (real colours; magenta stays the one loud hero colour, doc 27): ported from
# src/engine/kits/napoleonic/cast.ts. panel = breeches seen between the coat fronts; plastron = lapel panel.
LOOKS: dict[str, dict] = {
    'murat': dict(hair='#2a1f1a', hairStyle='wave', hat='bicorne', main='#1f2f62', collar=GOLD, panel=HERO,
                  frogging=GOLD, epaulet=GOLD, plume='#f4f0e6', plume2=HERO, plumeH=0.24, cockade=True, buttons=GOLD,
                  hat_w=1.05),
    'lannes': dict(hair='#6a3a22', hairStyle='part', hat='bicorne', main=FR_BLUE, collar=GOLD, panel='#efebe2',
                   plastron=GOLD, sash=HERO, epaulet=GOLD, plume='#f4f0e6', plume2=HERO, plumeH=0.16, cockade=True,
                   buttons=GOLD),
    'auguard': dict(hair='#4a2e1e', hairStyle='part', hat='helmet', main=AU_WHITE, collar=AU_BLACK, panel=AU_PANTS,
                    buttons=AU_YELLOW, belts='#e9e5da'),
    'auguard2': dict(hair='#3a2a22', hairStyle='part', hat='helmet', main=AU_WHITE, collar=AU_BLACK, panel=AU_PANTS,
                     buttons=AU_YELLOW, sash=AU_YELLOW, mustache=True, tache_col='#3a2a22', tache_big=1.15, wide=1.16),
    'autorch': dict(hair='#a86a2a', hairStyle='kid', hat='helmet', main=AU_WHITE, collar=AU_BLACK, panel=AU_PANTS,
                    buttons=AU_YELLOW, scale=0.92, headK=1.05),
    'augeneral': dict(hair='#cfcac6', hairStyle='part', hat='bicorne', main=AU_WHITE, collar=DEEP_RED, panel=DEEP_RED,
                      buttons=GOLD, sash=AU_YELLOW, epaulet=GOLD, plume='#4d7a4f', plume2='#3f6a42', plumeH=0.1,
                      mustache=True, tache_col='#d9d4ce', wide=1.08),
    'grenadier': dict(hair='#2a1f1a', hairStyle='part', hat='bearskin', main=FR_BLUE, collar=DEEP_RED,
                      panel='#efebe2', plastron='#efebe2', belts='#f1eee6', epaulet=DEEP_RED, buttons='#d9d4c8',
                      mustache=True, tache_col='#2a1f1a'),
    'grenadier2': dict(hair='#5a3a22', hairStyle='part', hat='bearskin', main=FR_BLUE, collar=DEEP_RED,
                       panel='#efebe2', plastron='#efebe2', belts='#f1eee6', epaulet=DEEP_RED, buttons='#d9d4c8',
                       wide=1.07),
    'judge': dict(hair='#ebe8e3', hairStyle='powder', main='#2d4a3b', collar=DEEP_RED, panel='#2d4a3b', buttons=GOLD,
                  epaulet=GOLD, glasses=True),
    'judge2': dict(hair='#dedad4', hairStyle='powder', main='#3a3a44', collar=AU_BLACK, panel='#3a3a44', buttons=GOLD,
                   sash=AU_YELLOW, mustache=True, tache_col='#cfcac4', wide=1.1),
    'gunner': dict(hair='#3a2a22', hairStyle='part', hat='felt', main='#4a4038', collar=DEEP_RED, panel='#d6cab0',
                   buttons=AU_YELLOW, belts='#e6e1d4'),
    'gunner2': dict(hair='#8a5a2a', hairStyle='part', hat='felt', main='#4a4038', collar=DEEP_RED, panel='#d6cab0',
                    buttons=AU_YELLOW, mustache=True, tache_col='#6a4424', wide=1.1),
    'auclerk': dict(hair='#e2ded8', hairStyle='powder', main='#34466a', collar='#34466a', panel='#34466a',
                    buttons='#cfc8b8', glasses=True, scale=0.96),
}


# ---------------------------------------------------------------- materials
def coat_material(who: str, lk: dict):
    """Body cloth: main colour, collar band, breeches panel below the waist at the front, lapel panel, frogging."""
    def colour(nt):
        x, y, z = M.sep(nt, M.coord(nt, 'Object'))
        ang = M.math_op(nt, 'ABSOLUTE', M.math_op(nt, 'ARCTAN2', x, M.math_op(nt, 'MULTIPLY', y, -1.0)))
        c = M.rgba(lk['main'])
        if lk.get('panel') and lk['panel'] != lk['main']:
            low = M.math_op(nt, 'LESS_THAN', z, 0.11)
            # the coat fronts are cut away: the panel widens from the waist to the hem
            lim = M.math_op(nt, 'MULTIPLY_ADD', M.math_op(nt, 'SUBTRACT', 0.11, z), 2.2, 0.30)
            fr = M.math_op(nt, 'LESS_THAN', ang, lim)
            c = M.mix_col(nt, M.math_op(nt, 'MULTIPLY', low, fr), c, lk['panel'])
        if lk.get('plastron'):
            mid = M.math_op(nt, 'MULTIPLY', M.math_op(nt, 'GREATER_THAN', z, 0.11),
                            M.math_op(nt, 'LESS_THAN', z, 0.53))
            fr = M.math_op(nt, 'LESS_THAN', ang, 0.36)
            c = M.mix_col(nt, M.math_op(nt, 'MULTIPLY', mid, fr), c, lk['plastron'])
        if lk.get('frogging'):
            band = M.math_op(nt, 'LESS_THAN', M.math_op(nt, 'FRACT', M.math_op(nt, 'MULTIPLY', z, 16.0)), 0.32)
            zone = M.math_op(nt, 'MULTIPLY', M.math_op(nt, 'GREATER_THAN', z, 0.16),
                             M.math_op(nt, 'LESS_THAN', z, 0.50))
            fr = M.math_op(nt, 'LESS_THAN', ang, 0.62)
            f = M.math_op(nt, 'MULTIPLY', M.math_op(nt, 'MULTIPLY', band, zone), fr)
            c = M.mix_col(nt, f, c, lk['frogging'])
        coll = M.math_op(nt, 'GREATER_THAN', z, 0.585)
        c = M.mix_col(nt, coll, c, lk.get('collar', lk['main']))
        hem = M.math_op(nt, 'LESS_THAN', z, -0.05)
        c = M.mix_col(nt, hem, c, M.mix_col(nt, 0.35, lk['main'], '#000000'))
        return c
    return M.cloth(f'coat_{who}', colour, band=0.55, sheen=0.6)


def skin_material(who: str, lk: dict, expr: str):
    """Head: near-white cream skin, hair as a region of the head, face decal projected from the front."""
    key = f'skin_{who}_{expr}'

    def make():
        mat, nt = M.new_mat(key)
        co = M.coord(nt, 'Object')
        x, y, z = M.sep(nt, co)
        xn, yn, zn = (M.math_op(nt, 'DIVIDE', a, R * lk.get('headK', 1.0)) for a in (x, y, z))
        # face uv: planar from the front
        u = M.math_op(nt, 'MULTIPLY_ADD', xn, 0.5, 0.5)
        v = M.math_op(nt, 'MULTIPLY_ADD', zn, 0.5, 0.5)
        uv = M.N(nt, 'ShaderNodeCombineXYZ', {0: u, 1: v, 2: 0.0}).outputs[0]
        img = F.face_image(who, expr, lk, FACE_DIR)
        tex = M.N(nt, 'ShaderNodeTexImage', {'Vector': uv}, name='face', interpolation='Cubic', extension='CLIP')
        tex.image = img
        front = M.smooth(nt, M.math_op(nt, 'MULTIPLY', yn, -1.0), 0.15, 0.35)
        fa = M.math_op(nt, 'MULTIPLY', tex.outputs['Alpha'], front)
        # hair: above a hairline that drops from the forehead to the nape
        ang = M.math_op(nt, 'DIVIDE', M.math_op(nt, 'ABSOLUTE', M.math_op(nt, 'ARCTAN2', xn,
                                                                          M.math_op(nt, 'MULTIPLY', yn, -1.0))),
                        math.pi)
        style = lk.get('hairStyle', 'part')
        front_h, back_h = {'wave': (0.62, -0.45), 'kid': (0.5, -0.3), 'powder': (0.6, -0.2)}.get(style, (0.64, -0.3))
        hl = M.N(nt, 'ShaderNodeMapRange', {'Value': ang, 'From Min': 0.22, 'From Max': 0.7, 'To Min': front_h,
                                             'To Max': back_h}, interpolation_type='SMOOTHSTEP').outputs[0]
        wob = M.math_op(nt, 'MULTIPLY', M.noise(nt, co, 9.0, 2.0), 0.12)
        hl = M.math_op(nt, 'ADD', hl, wob)
        hair = M.smooth(nt, M.math_op(nt, 'SUBTRACT', zn, hl), -0.01, 0.02)
        c = M.mix_col(nt, hair, SKIN, lk['hair'])
        c = M.mix_col(nt, fa, c, tex.outputs['Color'])
        sh = M.bsdf(nt, c, 0.5, spec=0.3, sheen=0.25)
        return M.finish(mat, nt, sh, False)
    return M.cached(key, make)


def attach(ob, par, local):
    """Parent ob to par with a clean local offset (no parent inverse), so pose values read as joint values."""
    ob.parent = par
    ob.matrix_parent_inverse = Matrix.Identity(4)
    ob.location = Vector(local)


# ---------------------------------------------------------------- body geometry
def body_profile(wide: float):
    prof = [(-0.08, 0.0), (-0.08, 0.235), (-0.05, 0.246), (0.05, 0.243), (0.18, 0.228), (0.32, 0.212),
            (0.44, 0.198), (0.52, 0.182), (0.58, 0.156), (0.62, 0.115), (0.645, 0.06), (0.652, 0.0)]
    return [(z, r * wide) for z, r in prof]


def body_r(z: float, wide: float) -> float:
    prof = [p for p in body_profile(wide) if p[1] > 0]
    for (z0, r0), (z1, r1) in zip(prof, prof[1:]):
        if z0 <= z <= z1:
            return r0 + (r1 - r0) * (z - z0) / (z1 - z0)
    return prof[-1][1]


def surface_band(wide, z0, z1, tilt=0.0, out=0.006, segs=40, phase=0.0):
    """A band hugging the body between heights z0 and z1 at the front; tilt (rad) tips it across the body (belts)."""
    verts, faces = [], []
    for i in range(segs):
        a = C.TAU * i / segs + phase
        dx, dy = math.sin(a), -math.cos(a)            # a = 0 is the front
        for zz in (z0, z1):
            z = zz + math.tan(tilt) * body_r(zz, wide) * dx
            r = body_r(min(max(z, -0.07), 0.64), wide) + out
            verts.append((r * dx, r * dy, z))
    for i in range(segs):
        a, b = 2 * i, 2 * ((i + 1) % segs)
        faces.append([a, b, b + 1, a + 1])
    return verts, faces


def build_body(name, lk, c, hips):
    wide = lk.get('wide', 1.0)
    p = C.Part(name + '.body')
    v, f = C.lathe(body_profile(wide), 36)
    p.add(v, f)
    body = C.finish_in(p, c, coat_material(lk['_who'], lk))
    M.add_outline(body, OUTLINE)
    attach(body, hips, (0, 0, 0))
    gold = C.Part(name + '.trim')
    n_b = 6
    cols = (-0.07, 0.07) if lk.get('plastron') else (0.0,)
    for k in range(n_b):
        z = 0.15 + 0.07 * k
        for cx in cols:
            r = body_r(z, wide)
            yy = -math.sqrt(max(r * r - cx * cx, 0.0)) - 0.004
            gold.add(*C.sphere(0.017, 8, 6, sy=0.5), C.mat_at((cx, yy, z)))
    trim_mat = M.metal(f'buttons_{lk["buttons"]}', lk['buttons'], rough=0.4) if lk.get('buttons') else None
    parts = []
    if trim_mat:
        parts.append((gold, trim_mat, False))
    if lk.get('epaulet'):
        ep = C.Part(name + '.epaulets')
        for s in (-1, 1):
            r0 = SHOULDER[0] * wide
            ep.add(*C.sphere(0.075, 16, 8, sx=1.0, sy=0.85, sz=0.35), C.mat_at((s * r0 * 0.85, 0.0, 0.575), ry=-s * 0.5))
            ep.add(*C.cylinder(0.07, -0.06, 0.0, 16, 0.075), C.mat_at((s * r0 * 0.98, 0.0, 0.565), ry=-s * 0.5))
        em = (M.metal(f'epaulet_{lk["epaulet"]}', lk['epaulet'], rough=0.45) if lk['epaulet'] == GOLD
              else M.cloth(f'epaulet_{lk["epaulet"]}', lk['epaulet'], band=0.3))
        parts.append((ep, em, True))
    if lk.get('sash'):
        sp = C.Part(name + '.sash')
        sp.add(*surface_band(wide, 0.06, 0.14, 0.0, 0.01))
        sp.box((0.17 * wide, -0.12, 0.0), (0.06, 0.03, 0.16), C.mat_at((0, 0, 0), rz=0.6), bevel_frac=0.2)
        parts.append((sp, M.cloth(f'sash_{lk["sash"]}', lk['sash'], band=0.4), False))
    if lk.get('belts'):
        bp = C.Part(name + '.belts')
        for s in (-1, 1):
            bp.add(*surface_band(wide, 0.30, 0.355, s * 0.62, 0.008, 48))
        parts.append((bp, M.cloth(f'belt_{lk["belts"]}', lk['belts'], band=0.35), False))
    for part, mat, outline in parts:
        ob = C.finish_in(part, c, mat)
        if outline:
            M.add_outline(ob, OUTLINE * 0.8)
        attach(ob, body, (0, 0, 0))
    return body


def build_head(name, lk, c, body, expr):
    k = lk.get('headK', 1.0)
    p = C.Part(name + '.head')
    v, f = C.sphere(R * k, 32, 20, sx=1.0, sy=0.93, sz=0.97)
    p.add(v, f)
    head = C.finish_in(p, c, skin_material(lk['_who'], lk, expr))
    M.add_outline(head, OUTLINE)
    attach(head, body, (0, 0, HEAD_Z - HIP_Z))
    hat_kind = lk.get('hat')
    builders = {'bicorne': H.bicorne, 'helmet': H.helmet, 'bearskin': H.bearskin, 'felt': H.felt_hat}
    pieces = builders[hat_kind](lk, R * k) if hat_kind else []
    if lk.get('hairStyle') == 'powder':
        pieces += H.hair_rolls(lk, R * k)
    seat = Matrix.Translation((0, 0, H.SEAT * R * k))
    if hat_kind == 'bicorne':
        seat = seat @ Matrix.Rotation(lk.get('hat_tilt', 0.0), 4, 'Y')
    for i, (part, mat) in enumerate(pieces):
        part.name = f'{name}.{part.name}'
        ob = C.finish_in(part, c, mat)
        attach(ob, head, (0, 0, 0))
        ob.matrix_basis = seat
        if part.name.endswith('.hat') or part.name.endswith('.hat_brim') or part.name.endswith('.plume') \
                or part.name.endswith('.crest_black'):
            M.add_outline(ob, OUTLINE * 0.9)
    # sweat drops: hidden until a pose shows them
    sw = C.Part(name + '.fx_sweat')
    for x, z, s in ((0.27, 0.2, 1.0), (-0.3, 0.05, 0.8), (0.33, -0.05, 0.7)):
        dv, df = C.sphere(0.035 * s, 12, 8)
        dv = [(a, b, cz * (1 + 0.8 * max(0.0, cz) / (0.035 * s))) for a, b, cz in dv]
        sw.add(dv, df, C.mat_at((x * R, -R * 0.75, z * R)))
    swo = C.finish_in(sw, c, M.plain('sweat', '#bfe0ee', rough=0.08, spec=0.9, ao=0.0, haze=False))
    attach(swo, head, (0, 0, 0))
    swo.hide_render = True
    return head


def limb(name, c, length, radius, parent, pivot, end_ball=None, mat=None):
    p = C.Part(name)
    p.add(*C.cylinder(radius, -length, 0.0, 10))
    p.add(*C.sphere(radius, 10, 6))
    if end_ball:
        p.add(*end_ball)
    ob = C.finish_in(p, c, mat or M.ink())
    attach(ob, parent, pivot)
    ob.rotation_mode = 'QUATERNION'
    return ob


def build(who: str, name: str, c: bpy.types.Collection, expr: str = 'smile', loc=(0, 0, 0), rot_z=0.0):
    """Build one character; returns the root empty. The parts are made at the origin, then the root is placed."""
    lk = dict(LOOKS[who])
    lk['_who'] = who
    root = C.empty(name, c, (0, 0, 0), 0.3, 'CIRCLE')
    root['who'] = who
    root['expr'] = expr
    hips = C.empty(name + '.hips', c, (0, 0, 0), 0.15)
    attach(hips, root, (0, 0, HIP_Z))
    body = build_body(name, lk, c, hips)
    head = build_head(name, lk, c, body, expr)
    del head
    wide = lk.get('wide', 1.0)
    for s, side in ((1, 'L'), (-1, 'R')):
        sx = s * SHOULDER[0] * wide
        up = limb(f'{name}.arm_{side}', c, UPPER, LIMB_R, body, (sx, 0, SHOULDER[1]))
        fo = limb(f'{name}.fore_{side}', c, FORE, LIMB_R, up, (0, 0, -UPPER))
        hp = C.Part(f'{name}.hand_{side}')
        hp.add(*C.sphere(HAND_R, 14, 10))
        hand = C.finish_in(hp, c, M.ink())
        attach(hand, fo, (0, 0, -FORE))
        hand.rotation_mode = 'QUATERNION'
        th = limb(f'{name}.leg_{side}', c, THIGH, LIMB_R * 1.1, hips, (s * 0.085, 0, 0))
        sh = limb(f'{name}.shin_{side}', c, SHIN, LIMB_R * 1.1, th, (0, 0, -THIGH))
        fp = C.Part(f'{name}.foot_{side}')
        fp.add(*C.sphere(1.0, 14, 8, sx=0.055, sy=0.09, sz=0.035), C.mat_at((0, -0.035, -0.012)))
        foot = C.finish_in(fp, c, M.plain('shoe', '#17121a', rough=0.35, ao=0.0, haze=False, spec=0.6))
        attach(foot, sh, (0, 0, -SHIN))
        foot.rotation_mode = 'QUATERNION'
    sc = lk.get('scale', 1.0)
    root.scale = (sc, sc, sc)
    root.location = Vector(loc)
    root.rotation_euler = (0, 0, rot_z)
    return root


# ---------------------------------------------------------------- posing
def part(root, key):
    return bpy.data.objects[f'{root.name}.{key}']


def aim(ob, direction):
    """Point a limb (rest = -Z in its parent's frame) along direction given in the parent's frame."""
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = Vector((0, 0, -1)).rotation_difference(Vector(direction).normalized())


def aim_chain(upper, lower, d_up, d_low):
    """Upper limb along d_up, lower along d_low; both directions in the upper limb's parent frame."""
    aim(upper, d_up)
    q_up = upper.rotation_quaternion
    q_low = Vector((0, 0, -1)).rotation_difference(Vector(d_low).normalized())
    lower.rotation_mode = 'QUATERNION'
    lower.rotation_quaternion = q_up.inverted() @ q_low


def reach(root, side, target_body):
    """Two-bone reach: put the hand of side ('L'/'R') at target (body space), elbow bending out and down."""
    up, fo = part(root, f'arm_{side}'), part(root, f'fore_{side}')
    s = 1 if side == 'L' else -1
    wide = LOOKS[root['who']].get('wide', 1.0)
    sh = Vector((s * SHOULDER[0] * wide, 0, SHOULDER[1]))
    t = Vector(target_body)
    d = t - sh
    L = min(d.length, UPPER + FORE - 1e-4)
    d.normalize()
    a = (UPPER * UPPER + L * L - FORE * FORE) / (2 * UPPER * L)
    ang = math.acos(max(-1.0, min(1.0, a)))
    bend = Vector((s * 0.6, 0.3, -1.0))
    axis = d.cross(bend)
    if axis.length < 1e-6:
        axis = Vector((0, 1, 0))
    axis.normalize()
    d_up = Quaternion(axis, -ang) @ d
    elbow = sh + d_up * UPPER
    d_low = (sh + d * L) - elbow
    aim_chain(up, fo, d_up, d_low)


def pose(root, spec: dict) -> None:
    """spec keys: arm_L / arm_R: (upper_dir, fore_dir) in body space, or reach_L / reach_R: hand target (body space);
    leg_L / leg_R: (thigh_dir, shin_dir) in hips space; foot_L / foot_R: euler (rad);
    body: euler (rad) lean; head: euler (rad); hips_z: hip height; expr: face; sweat: bool; hat_off: bool."""
    for side in ('L', 'R'):
        if f'arm_{side}' in spec:
            u, l = spec[f'arm_{side}']
            aim_chain(part(root, f'arm_{side}'), part(root, f'fore_{side}'), u, l)
        if f'reach_{side}' in spec:
            reach(root, side, spec[f'reach_{side}'])
        if f'leg_{side}' in spec:
            u, l = spec[f'leg_{side}']
            aim_chain(part(root, f'leg_{side}'), part(root, f'shin_{side}'), u, l)
            ft = part(root, f'foot_{side}')
            ft.rotation_quaternion = part(root, f'shin_{side}').rotation_quaternion.inverted() @ \
                part(root, f'leg_{side}').rotation_quaternion.inverted()
        if f'foot_{side}' in spec:
            ft = part(root, f'foot_{side}')
            ft.rotation_mode = 'XYZ'
            ft.rotation_euler = spec[f'foot_{side}']
    if 'body' in spec:
        part(root, 'body').rotation_euler = spec['body']
    if 'head' in spec:
        part(root, 'head').rotation_euler = spec['head']
    if 'hips_z' in spec:
        part(root, 'hips').location.z = spec['hips_z']
    if spec.get('sweat'):
        part(root, 'fx_sweat').hide_render = False
    if 'expr' in spec:
        set_expr(root, spec['expr'])


def set_expr(root, expr: str) -> None:
    who = root['who']
    lk = dict(LOOKS[who])
    lk['_who'] = who
    head = part(root, 'head')
    head.data.materials[0] = skin_material(who, lk, expr)
    root['expr'] = expr


def face_toward(root, x, y) -> None:
    """Turn the character (about Z) so its front (-Y) faces the world point (x, y)."""
    d = Vector((x, y)) - root.location.xy
    root.rotation_euler = (0, 0, math.atan2(d.x, -d.y))


def world_to_body(root, p):
    bpy.context.view_layer.update()
    return part(root, 'body').matrix_world.inverted() @ Vector(p)


def reach_world(root, side, p) -> None:
    """reach() with a world-space target (updates the scene first so the body's matrix is current)."""
    reach(root, side, world_to_body(root, p))


def hold(root, side, ob, local=(0, 0, 0), rot=(0, 0, 0)) -> None:
    """Parent ob (an object or a collection instance) to the hand of side with a local offset and rotation."""
    hand = part(root, f'hand_{side}')
    ob.parent = hand
    ob.matrix_parent_inverse = Matrix.Identity(4)
    ob.location = Vector(local)
    ob.rotation_euler = rot


def carry(root, ob, loc_body, rot_body) -> None:
    """Parent ob to the body at a body-space location and rotation (a musket on the shoulder, a held flag)."""
    ob.parent = part(root, 'body')
    ob.matrix_parent_inverse = Matrix.Identity(4)
    ob.location = Vector(loc_body)
    ob.rotation_euler = rot_body


# ---------------------------------------------------------------- ready-made poses (character space)
DOWN = (0.25, 0.05, -1.0)
POSES = {
    'stand': {'arm_L': ((0.3, 0.0, -1), (0.2, -0.1, -1)), 'arm_R': ((-0.3, 0.0, -1), (-0.2, -0.1, -1))},
    'stroll': {'arm_L': ((0.35, 0.25, -1), (0.3, -0.3, -1)), 'arm_R': ((-0.35, -0.3, -1), (-0.25, -0.6, -0.8)),
               'leg_L': ((0, -0.35, -1), (0, -0.1, -1)), 'leg_R': ((0, 0.3, -1), (0, 0.45, -1)),
               'body': (0.0, 0.0, 0.0)},
    'wave_R': {'arm_R': ((-0.9, -0.2, 0.5), (-0.25, -0.15, 1.0))},
    'march': {'arm_L': ((0.25, -0.35, -1), (0.2, -0.6, -0.8)), 'arm_R': ((-0.25, 0.3, -1), (-0.2, 0.1, -1)),
              'leg_L': ((0, -0.45, -1), (0, -0.1, -1)), 'leg_R': ((0, 0.35, -1), (0, 0.5, -1))},
}


def lineup():
    """Build every character side by side in a lineup scene (for the cast sheet)."""
    c = C.coll('cast_lineup')
    names = list(LOOKS)
    for i, who in enumerate(names):
        r = build(who, f'line.{who}', c, 'smile', loc=((i - len(names) / 2) * 0.95, 0, 0))
        pose(r, POSES['stand'])
    return c


if __name__ == '__main__':
    import scene_look as SL
    C.reset_scene()
    os.makedirs(V20_DIR, exist_ok=True)
    lineup()
    SL.setup_render()
    SL.day_world()
    SL.sun_rig(heading=0.0)
    cam = SL.camera('cam_lineup', (0, -9.0, 1.2), (0, 0, 0.9), lens=40)
    bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = 1920, 640
    SL.ground_plane()
    out = os.path.join(C.ROOT, 'out', '20_blender_cast_lineup.jpg')
    SL.render(out)
    print('DONE cast')
