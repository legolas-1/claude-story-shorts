"""The nine beats of video 20 (scripts/20_napoleon_bridge_bluff.md, Picture notes): cast, poses, beat props and one
camera per beat (cam_hook ... cam_loop), plus the light, haze and gun state each beat renders with (BEATS).

Each beat's characters live in collection beat.<name>; v20_render.py shows one beat collection at a time.
"""
from __future__ import annotations

import math
import os
import random
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cast as K  # noqa: E402
import common as C  # noqa: E402
import mats as M  # noqa: E402
import props as P  # noqa: E402
import scene_look as SL  # noqa: E402
import set_bank as BK  # noqa: E402
import set_bridge as B  # noqa: E402
import set_court as CT  # noqa: E402
from mathutils import Vector  # noqa: E402

DZ = B.DECK_Z
ORDER = ['hook', 'aim', 'mock', 'worse', 'fake', 'turn', 'reveal', 'twist', 'loop']

DAY = dict(world='day', sun=3.3, sun_col='#fff0d8', amb=0.85, glow=1.0, tint='#ffffff',
           haze=('#b4c6d4', 35.0, 520.0, 0.82), bloom=0.08, sat=0.94)
# heading = the camera's view azimuth (0 = +Y); the sun rig keys from the camera's left
BEATS = {
    'hook': dict(DAY, heading=0.0, sky_rot=0.0),
    'aim': dict(DAY, heading=14.0, sky_rot=40.0),
    'mock': dict(DAY, heading=-150.0, sky_rot=120.0, key_off=-105.0),
    'worse': dict(DAY, heading=60.0, sky_rot=200.0, sun=2.8, sun_col='#ffe4c4', amb=0.9, glow=0.8, key_el=30.0),
    'fake': dict(DAY, heading=0.0, sky_rot=60.0, sun=1.5, sun_col='#e4e8ee', amb=1.15, glow=0.25,
                 tint='#c9cdd2', haze=('#a9b4bf', 25.0, 360.0, 0.88), sat=0.82, key_el=50.0),
    'turn': dict(DAY, heading=0.0, sky_rot=260.0, sun=3.6, sun_col='#ffe2b8', glow=1.6, bloom=0.16,
                 haze=('#c9c4b4', 35.0, 520.0, 0.8)),
    'reveal': dict(DAY, heading=0.0, sky_rot=300.0, sun=3.5, glow=1.2),
    'twist': dict(world='night', bloom=0.12, sat=0.94, haze=('#1d2434', 30.0, 200.0, 0.0)),
    'loop': dict(DAY, heading=0.0, sky_rot=0.0),
}
GUN_REST = {n: (math.atan2(60.0 - y, -x), 0.03) for n, (x, y) in BK.GUNS.items()}


def gun_state(beat):
    st = dict(GUN_REST)
    if beat == 'aim':
        for n, (x, y) in BK.GUNS.items():
            st[n] = (math.atan2(11.0 - y, 0.0 - x), 0.0)
    if beat == 'mock':
        st['gun.2'] = (math.atan2(11.0 - BK.GUNS['gun.2'][1], 2.5 - BK.GUNS['gun.2'][0]), 0.0)
    return st


def apply_guns(guns, beat):
    for n, (rz, el) in gun_state(beat).items():
        guns[n].rotation_euler = (0, 0, rz)
        bpy.data.objects[n + '.barrel'].rotation_euler = (0, -el, 0)
    bpy.context.view_layer.update()


# ---------------------------------------------------------------- helpers
def mk(c, who, name, expr, loc, toward=None, rot=None, pose=None, z=DZ):
    r = K.build(who, name, c, expr, loc=(loc[0], loc[1], z))
    if toward is not None:
        K.face_toward(r, *toward)
    if rot is not None:
        r.rotation_euler = (0, 0, rot)
    for p in (pose if isinstance(pose, (list, tuple)) else [pose]):
        if p:
            K.pose(r, K.POSES[p] if isinstance(p, str) else p)
    return r


def musket(kit, c, name):
    return C.instance(kit['musket'], name, c)


def shoulder_arms(root, kit, c):
    """Musket on the left shoulder, butt in the left hand."""
    m = musket(kit, c, root.name + '.musket')
    K.carry(root, m, (0.27 * K.LOOKS[root['who']].get('wide', 1.0), 0.02, -0.02), (0.32, -0.12, 0.0))
    K.pose(root, {'reach_L': (0.27, -0.06, 0.02)})
    return m


def aim_musket(root, kit, c):
    m = musket(kit, c, root.name + '.musket')
    K.carry(root, m, (-0.12, -0.12, 0.42), (math.pi / 2 - 0.08, 0.0, 0.0))
    K.pose(root, {'reach_R': (-0.1, -0.25, 0.36), 'reach_L': (0.02, -0.42, 0.44)})
    return m


def motes(c, cam, target, n=26, seed=0, near=1.4, far=7.0, size=1.0):
    """Floating dust motes (doc 28: 20-30 in a medium shot), small warm-white specks in the camera's view."""
    rng = random.Random(seed)
    p = C.Part(c.name + '.motes')
    fwd = (Vector(target) - Vector(cam)).normalized()
    side = fwd.cross(Vector((0, 0, 1))).normalized()
    up = side.cross(fwd).normalized()
    for i in range(n):
        d = rng.uniform(near, far)
        q = Vector(cam) + fwd * d + side * rng.uniform(-0.28, 0.28) * d + up * rng.uniform(-0.5, 0.5) * d
        p.add(*C.sphere(rng.uniform(0.0025, 0.006) * size * (0.6 + d / far), 6, 4), C.mat_at(q))
    ob = C.finish_in(p, c, M.emissive('mote', '#fff4dc', 0.9))
    ob.visible_shadow = False
    return ob


def beat_coll(name):
    return C.coll('beat.' + name)


# ---------------------------------------------------------------- beats
def hook(ctx, name='hook', loop=False):
    c = beat_coll(name)
    kit = ctx['kit']
    mu = mk(c, 'murat', f'{name}.murat', 'laugh', (-0.78, 4.3), rot=0.28, pose='stroll')
    la = mk(c, 'lannes', f'{name}.lannes', 'laugh', (0.82, 4.9), rot=-0.22, pose='stroll')
    K.pose(mu, {'reach_L': (0.04, -0.27, 0.22), 'arm_R': ((-0.5, -0.2, -1), (-0.6, -0.7, -0.4)),
                'head': (0.12, 0.0, 0.1), 'body': (0.06, 0.0, 0.0)})
    if loop:
        K.pose(la, {'arm_R': ((-0.6, -0.3, -1), (-0.5, -0.8, -0.2)), 'reach_L': (0.05, -0.28, 0.2),
                    'head': (0.1, 0.0, -0.12)})
    else:
        K.pose(la, {'arm_R': ((-0.75, -0.25, 0.6), (-0.2, -0.15, 1.0)), 'head': (0.1, 0.0, -0.15),
                    'reach_L': (0.05, -0.28, 0.2)})
        hk = P.handkerchief(f'{name}.handkerchief', c)
        K.hold(la, 'R', hk, (0, 0, 0.02), (0.0, 0.0, 0.4))
    g = mk(c, 'auguard', f'{name}.guard', 'stern', (1.95, 2.3), toward=(0.5, 6.0))
    aim_musket(g, kit, c)
    g2 = mk(c, 'auguard2', f'{name}.sergeant', 'pop', (-2.2, 10.5), toward=(-0.5, 4.0))
    aim_musket(g2, kit, c)
    cam = ((0.1, 0.4, DZ + 0.95), (0.0, 8.0, DZ + 1.45))
    SL.camera(f'cam_{name}', cam[0], cam[1], lens=30, focus=bpy.data.objects[f'{name}.lannes.head'], fstop=4.0)
    motes(c, *cam, seed=1)
    return c


def aim(ctx):
    c = beat_coll('aim')
    kit = ctx['kit']
    gx, gy = BK.GUNS['gun.2']
    fwd = Vector((0.0 - gx, 11.0 - gy)).normalized()
    perp = Vector((fwd.y, -fwd.x))
    p1 = Vector((gx, gy)) - fwd * 1.3 - perp * 0.95
    p2 = Vector((gx, gy)) + fwd * 0.2 + perp * 1.05
    g1 = mk(c, 'gunner', 'aim.gunner1', 'stern', tuple(p1), toward=(gx, gy))
    g2 = mk(c, 'gunner2', 'aim.gunner2', 'stern', tuple(p2), toward=tuple(Vector((gx, gy)) - fwd * 3.0))
    K.pose(g1, {'reach_L': (0.1, -0.35, 0.15), 'reach_R': (-0.1, -0.35, 0.2), 'body': (0.25, 0, 0)})
    hs = C.instance(kit['rammer'], 'aim.handspike', c)
    K.carry(g1, hs, (0.0, -0.32, 0.1), (math.pi / 2 + 0.6, 0.0, 0.0))
    K.pose(g2, {'arm_R': ((-0.6, -0.4, 0.5), (-0.1, -0.9, 0.4)), 'arm_L': ((0.4, 0, -1), (0.3, -0.1, -1))})
    rm = C.instance(kit['rammer'], 'aim.rammer', c)
    K.carry(g2, rm, (0.26, -0.05, -0.3), (0.12, -0.06, 0.0))
    K.pose(g2, {'reach_L': (0.26, -0.05, 0.05)})
    for i, (n, ox, oy) in enumerate((('gun.1', -1.4, -1.2), ('gun.3', 1.3, -1.2), ('gun.4', 1.4, -1.0))):
        x, y = BK.GUNS[n]
        w = mk(c, 'gunner' if i % 2 else 'gunner2', f'aim.crew{i}', 'stern', (x + ox, y + oy), toward=(0, 10))
        K.pose(w, {'reach_L': (0.15, -0.3, 0.2), 'reach_R': (-0.15, -0.3, 0.2)})
    mu = mk(c, 'murat', 'aim.murat', 'laugh', (-0.7, 11.0), toward=(gx, gy), pose='stroll')
    la = mk(c, 'lannes', 'aim.lannes', 'laugh', (0.6, 11.6), toward=(gx, gy), pose='stroll')
    K.pose(la, {'arm_R': ((-0.75, -0.25, 0.6), (-0.2, -0.15, 1.0))})
    K.pose(mu, {'reach_L': (0.04, -0.27, 0.22)})
    cl = Vector((gx, gy)) - fwd * 3.1 + perp * 0.35
    cam = ((cl.x, cl.y, DZ + 1.75), (0.0, 11.0, DZ + 1.0))
    SL.camera('cam_aim', cam[0], cam[1], lens=32, focus=bpy.data.objects['aim.gunner2.head'], fstop=8.0)
    motes(c, *cam, seed=2)
    return c


def mock(ctx):
    c = beat_coll('mock')
    guns = ctx['guns']
    apply_guns(guns, 'mock')
    gun = guns['gun.2']
    mw = gun.matrix_world
    # both sit astride the barrel at the trunnions, like a park bench
    seats = {'murat': mw @ Vector((0.36, 0.0, 0.98)), 'lannes': mw @ Vector((-0.3, 0.0, 1.0))}
    side = (mw.to_3x3() @ Vector((0, -1, 0))).normalized()        # the gun's right side
    view = side
    look = {}
    for who, expr in (('murat', 'laugh'), ('lannes', 'grin')):
        s = seats[who]
        r = mk(c, who, f'mock.{who}', expr, (s.x, s.y), z=s.z + 0.04 - K.HIP_Z)
        K.face_toward(r, s.x + view.x, s.y + view.y)
        look[who] = r
    K.pose(look['murat'], {'leg_L': ((0, -1, -0.1), (0.35, -0.3, -1)), 'leg_R': ((0.1, -1, 0.05), (-0.5, -0.4, -1)),
                           'reach_L': (0.04, -0.27, 0.22), 'arm_R': ((-0.8, -0.2, 0.3), (-0.3, -0.3, 1.0)),
                           'body': (-0.12, 0.0, 0.0), 'head': (0.0, 0.0, 0.2)})
    K.pose(look['lannes'], {'leg_L': ((0.05, -1, 0.05), (-0.45, -0.4, -1)), 'leg_R': ((-0.05, -1, -0.1),
                                                                                       (0.0, -0.2, -1)),
                            'arm_L': ((0.7, -0.2, -0.6), (0.2, -0.8, -0.3)),
                            'arm_R': ((-0.6, 0.3, -0.7), (-0.4, 0.4, -0.8)), 'body': (-0.18, 0.0, 0.1)})
    gx, gy = BK.GUNS['gun.2']
    g = mk(c, 'gunner', 'mock.gunner', 'gape', (gx - 1.6, gy - 1.4), toward=(gx, gy))
    K.pose(g, {'arm_L': ((0.6, -0.2, -0.5), (0.4, -0.3, 0.6)), 'arm_R': ((-0.6, -0.2, -0.5), (-0.4, -0.3, 0.6))})
    g2 = mk(c, 'gunner2', 'mock.gunner2', 'gape', (gx + 1.0, gy - 2.6), toward=(gx, gy))
    K.pose(g2, {'reach_R': (-0.05, -0.3, 0.55), 'arm_L': ((0.3, 0, -1), (0.2, -0.1, -1))})
    g3 = mk(c, 'auguard', 'mock.guard', 'pop', (gx - 3.2, gy + 0.8), toward=(gx, gy))
    shoulder_arms(g3, ctx['kit'], c)
    centre = (seats['murat'] + seats['lannes']) / 2
    cam_loc = centre + view * 3.1 + Vector((0, 0, 0.45))
    cam = (tuple(cam_loc), tuple(centre + Vector((0, 0, 0.35))))
    SL.camera('cam_mock', cam[0], cam[1], lens=33, focus=bpy.data.objects['mock.murat.head'], fstop=4.5)
    motes(c, *cam, seed=3)
    apply_guns(guns, 'hook')
    return c


def worse(ctx):
    c = beat_coll('worse')
    tg = mk(c, 'autorch', 'worse.torchguard', 'worried', (1.15, 6.7), toward=(0.4, 3.0))
    K.pose(tg, {'sweat': True, 'body': (0.18, 0.0, 0.0), 'arm_L': ((0.4, -0.1, -1), (0.3, -0.2, -1)),
                'head': (0.12, 0.0, 0.2)})
    bpy.context.view_layer.update()
    # the guard holds the torch low in his right hand, its burning head dipped toward the straw at the left edge
    grip = tg.matrix_world @ Vector((-0.24, -0.42, 0.74))
    t = P.torch('worse.torch', c, lit=True)
    t.location = grip
    t.rotation_euler = Vector((0.3, -0.55, -0.78)).to_track_quat('Z', 'Y').to_euler()
    bpy.context.view_layer.update()
    tail = t.matrix_world @ Vector((0, 0, -0.2))
    la = mk(c, 'lannes', 'worse.lannes', 'stern', (tail.x - 0.4, tail.y + 0.3), toward=(1.4, 3.6))
    mu = mk(c, 'murat', 'worse.murat', 'laugh', (-1.7, 7.9), toward=(0.5, 4.5), pose='stand')
    K.pose(mu, {'reach_L': (0.04, -0.27, 0.22), 'reach_R': (-0.04, -0.27, 0.22), 'body': (0.1, 0, 0)})
    bpy.context.view_layer.update()
    K.reach_world(tg, 'R', grip)
    K.reach_world(la, 'L', tail)
    K.pose(la, {'arm_R': ((-0.45, -0.35, 0.5), (-0.05, -0.2, 1.0)), 'head': (0.05, 0.0, -0.3)})
    fp = C.Part('worse.lannes.finger')
    fp.add(*C.cylinder(0.014, 0.0, 0.09, 8))
    fp.add(*C.sphere(0.014, 8, 5), C.mat_at((0, 0, 0.09)))
    fo = C.finish_in(fp, c, M.ink())
    K.hold(la, 'R', fo, (0, -0.01, 0.03), (0.0, 0.0, 0.0))
    cam = ((0.7, 3.6, DZ + 0.95), (0.7, 7.0, DZ + 0.9))
    SL.camera('cam_worse', cam[0], cam[1], lens=30, focus=bpy.data.objects['worse.lannes.head'], fstop=4.0)
    motes(c, *cam, seed=4)
    return c


def fake(ctx):
    c = beat_coll('fake')
    kit = ctx['kit']
    gen = mk(c, 'augeneral', 'fake.general', 'pleased', (-0.1, 4.9), toward=(1.0, 2.0))
    K.pose(gen, {'head': (0.25, 0.0, 0.0), 'reach_L': (0.05, -0.26, 0.16), 'reach_R': (-0.05, -0.26, 0.16)})
    mu = mk(c, 'murat', 'fake.murat', 'smile', (1.35, 3.9), toward=(-0.1, 4.9), pose='stand')
    la = mk(c, 'lannes', 'fake.lannes', 'grin', (1.75, 5.4), toward=(-0.1, 4.9), pose='stand')
    K.pose(mu, {'arm_R': ((-0.5, -0.4, -0.3), (-0.1, -0.6, 0.3)), 'reach_L': (0.04, -0.27, 0.22)})
    K.pose(la, {'arm_L': ((0.6, -0.5, -0.2), (0.2, -0.8, 0.4))})
    for i in range(6):
        x, y = -1.75 + 0.08 * (i % 2), 6.0 + 1.45 * i + 0.25 * (i % 2)
        g = mk(c, 'auguard' if i % 2 else 'auguard2', f'fake.guard{i}', 'neutral', (x, y), rot=0.08,
               pose='march')
        shoulder_arms(g, kit, c)
    cam = ((0.9, -0.2, DZ + 1.1), (0.0, 6.0, DZ + 1.15))
    SL.camera('cam_fake', cam[0], cam[1], lens=28, focus=bpy.data.objects['fake.general.head'], fstop=4.5)
    motes(c, *cam, seed=5, n=14)
    return c


def turn(ctx):
    c = beat_coll('turn')
    mu = mk(c, 'murat', 'turn.murat', 'shout', (0.75, 10.6), toward=(0.2, 4.0))
    la = mk(c, 'lannes', 'turn.lannes', 'shout', (-0.85, 11.1), toward=(0.2, 4.0))
    K.pose(mu, {'reach_L': (0.16, -0.46, 0.72), 'reach_R': (-0.16, -0.46, 0.72), 'body': (-0.1, 0.0, 0.0),
                'head': (-0.15, 0.0, 0.0)})
    fl = P.white_flag('turn.white_flag', c, pole_h=3.2, w=1.25, h=0.85)
    K.carry(la, fl, (-0.24, -0.2, -0.25), (0.0, -0.12, 2.3))
    K.pose(la, {'reach_R': (-0.24, -0.2, 0.55), 'reach_L': (0.16, -0.46, 0.72), 'head': (-0.1, 0.0, 0.0)})
    for i, (x, y) in enumerate(((-1.25, 7.6), (-1.35, 5.4), (1.3, 7.9), (1.2, 5.8), (2.2, 6.6), (-2.2, 6.4))):
        g = mk(c, 'auguard' if i % 2 else 'auguard2', f'turn.guard{i}', 'cheer', (x, y), toward=(0, 10.8))
        K.pose(g, {'arm_L': ((0.5, -0.1, 0.8), (0.3, 0.0, 1.0)), 'arm_R': ((-0.5, -0.1, 0.8), (-0.3, 0.0, 1.0)),
                   'head': (-0.2, 0, 0)})
    bpy.context.view_layer.update()
    # two helmets thrown in the air on "OVER"
    for i, h in ((1, (-0.75, 7.6, DZ + 2.35)), (3, (0.85, 8.3, DZ + 2.7))):
        for suffix in ('hat', 'helmet_plate', 'crest_black', 'crest_yellow'):
            ob = bpy.data.objects[f'turn.guard{i}.{suffix}']
            ob.parent = None
            ob.matrix_parent_inverse.identity()
            ob.location = h
            ob.rotation_euler = (0.5 * i, 0.3, 0.7 * i)
    cam = ((0.1, 2.2, DZ + 1.0), (-0.05, 11.0, DZ + 1.75))
    SL.camera('cam_turn', cam[0], cam[1], lens=30, focus=bpy.data.objects['turn.murat.head'], fstop=4.5)
    motes(c, *cam, seed=6)
    return c


def crowd_sources(ctx):
    """Two marching grenadiers (left foot, right foot) as excluded asset collections for the column."""
    kit = ctx['kit']
    out = []
    for i, who in enumerate(('grenadier', 'grenadier2')):
        c = P.asset(f'crowd_{who}')
        r = mk(c, who, f'crowd.{who}', 'determined', (0, 0), rot=0.0, pose='march', z=0.0)
        if i:
            K.pose(r, {'leg_L': ((0, 0.35, -1), (0, 0.5, -1)), 'leg_R': ((0, -0.45, -1), (0, -0.1, -1)),
                       'arm_R': ((-0.25, -0.35, -1), (-0.2, -0.6, -0.8))})
        shoulder_arms(r, kit, c)
        out.append(c)
    return out


def reveal(ctx):
    c = beat_coll('reveal')
    srcs = crowd_sources(ctx)
    rng = random.Random(12)
    k = 0
    y = 9.5
    while y < 80:
        for x in (-2.2, -0.75, 0.75, 2.2):
            C.instance(srcs[(k + int(y)) % 2], f'reveal.col.{k}', c,
                       (x + rng.uniform(-0.08, 0.08), y + rng.uniform(-0.12, 0.12), DZ), rot_z=rng.uniform(-0.05, 0.05))
            k += 1
        y += 1.35
    mu = mk(c, 'murat', 'reveal.murat', 'laugh', (-2.3, 6.6), toward=(0.5, 1.0))
    la = mk(c, 'lannes', 'reveal.lannes', 'laugh', (2.4, 7.2), toward=(-0.5, 1.0))
    K.pose(mu, {'arm_L': ((0.6, 0.2, 0.7), (0.2, 0.5, 0.9)), 'arm_R': ((-0.7, -0.3, 0.6), (-0.1, -0.5, 0.9))})
    K.pose(la, {'arm_R': ((-0.6, 0.2, 0.7), (-0.2, 0.5, 0.9)), 'arm_L': ((0.7, -0.3, 0.6), (0.1, -0.5, 0.9))})
    g = mk(c, 'auguard', 'reveal.guard', 'pop', (0.95, 2.2), rot=math.pi - 0.5)
    K.pose(g, {'head': (0.0, 0.0, math.pi - 0.6), 'arm_L': ((0.5, 0.2, -0.6), (0.3, 0.3, -0.2)),
               'arm_R': ((-0.5, 0.2, -0.6), (-0.3, 0.3, -0.2)), 'leg_L': ((0, 0.3, -1), (0, 0.4, -1))})
    shoulder_arms(g, ctx['kit'], c)
    cam = ((-0.35, -1.6, DZ + 1.15), (0.2, 12.0, DZ + 1.25))
    SL.camera('cam_reveal', cam[0], cam[1], lens=30, focus=bpy.data.objects['reveal.guard.head'], fstop=5.6)
    motes(c, *cam, seed=7)
    return c


def twist(ctx):
    c = beat_coll('twist')
    kit = ctx['kit']
    at = CT.at
    gen = mk(c, 'augeneral', 'twist.general', 'worried', (at(0.05, -1.6, 0)[0], -1.6), z=0.0,
             toward=(at(2.0, -0.2, 0)[0], -2.8))
    K.pose(gen, {'sweat': True, 'reach_L': (0.06, -0.26, 0.12), 'reach_R': (-0.06, -0.26, 0.12),
                 'head': (0.12, 0.0, 0.0)})
    sit = {'hips_z': 0.62, 'leg_L': ((0.05, -1, 0.0), (0.0, -0.1, -1)), 'leg_R': ((-0.05, -1, 0.0), (0.0, -0.1, -1))}
    judges = []
    for i, (who, y, expr) in enumerate((('judge', -1.2, 'judge'), ('judge2', 0.3, 'stern'), ('auclerk', 1.8,
                                                                                            'judge'))):
        j = mk(c, who, f'twist.judge{i}', expr, (at(CT.TABLE_X + 0.8, 0, 0)[0], y), z=0.0, rot=-math.pi / 2 + 0.6)
        K.pose(j, sit)
        judges.append(j)
    st = bpy.data.objects['court.stamp']
    bpy.context.view_layer.update()
    K.reach_world(judges[0], 'R', st.matrix_world @ Vector((0, 0, 0.16)))
    K.pose(judges[0], {'arm_L': ((0.3, -0.5, -0.5), (0.0, -1.0, 0.0)), 'body': (0.12, 0, 0)})
    K.pose(judges[1], {'reach_L': (0.12, -0.35, 0.2), 'reach_R': (-0.12, -0.35, 0.2), 'body': (0.1, 0, 0)})
    K.pose(judges[2], {'reach_R': (-0.1, -0.38, 0.15), 'arm_L': ((0.3, -0.3, -1), (0.1, -0.6, -0.4))})
    for i, y in enumerate((-2.9, -0.7)):
        g = mk(c, 'auguard', f'twist.guard{i}', 'neutral', (at(-4.3, 0, 0)[0], y), z=0.0, rot=-math.pi / 2 + 0.2)
        shoulder_arms(g, kit, c)
    cam = (at(0.7, -4.4, 1.5), at(0.95, -0.6, 1.1))
    SL.camera('cam_twist', cam[0], cam[1], lens=25, focus=bpy.data.objects['twist.general.head'], fstop=4.0)
    motes(c, *cam, seed=8, n=18)
    return c


def loop(ctx):
    return hook(ctx, 'loop', loop=True)


BUILDERS = {'hook': hook, 'aim': aim, 'mock': mock, 'worse': worse, 'fake': fake, 'turn': turn, 'reveal': reveal,
            'twist': twist, 'loop': loop}
