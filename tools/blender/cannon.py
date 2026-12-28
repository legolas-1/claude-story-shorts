"""Field cannon prop -> public/models/blender/cannon.glb (see common.py for the bake).

Frame (matches the old Cannon): muzzle along +X, origin = ground point under the axle centre, Blender Z up (glTF Y up
after export, so Blender +Y = glTF -Z), metres. Bounds x -1.68 (trail on the ground) .. +0.66 (muzzle), height 0..1.12,
across +-0.71. Wheels 1.12 m at x 0, centred +-0.60 across; barrel axis at height 0.85, breech -0.55, muzzle 0.66.

Objects (prefix = material kind):
  bronze_barrel (lathe: muzzle swell, chase, 2 reinforce rings, base ring, breech, cascabel), bronze_trunnions,
  bore_0 (dark tube inside the muzzle, normals inward),
  wood_cheeks (two converging cheeks with trunnion notches, trail filler), wood_transoms (front + trail transom,
  stool bed), wood_wedge (elevation quoin), wood_axletree, wood_wheelL / wood_wheelR (nave, 12 spokes, 6 felloes),
  iron_tyres (both tyres + 12 nail heads each), iron_hubs (nave bands, washers, linch pins, axle arms, axle-tree bands),
  iron_straps (cheek straps, cap-squares, trail plates, trail ring and eye, wedge ring), iron_bolts (bolt heads).
wheelL is the gun's left looking down the muzzle: Blender +Y = glTF -Z.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

BARREL_Z = 0.85
TRUN_X = -0.02
AXLE_Z = 0.56
WHEEL_Y = 0.60
CHEEK_IN, CHEEK_OUT = 0.15, 0.22
CHEEK_TILT = math.atan(0.08 / 1.66)      # cheeks close in toward the trail
NOTCH_R = 0.037

BARREL_PROFILE = [  # (x, r) from the bore edge at the muzzle back to the cascabel tip
    (0.660, 0.046), (0.660, 0.074), (0.656, 0.080), (0.648, 0.084), (0.632, 0.084), (0.626, 0.079),
    (0.612, 0.074), (0.590, 0.070), (0.560, 0.068), (0.068, 0.080),
    (0.062, 0.083), (0.056, 0.088), (0.030, 0.088), (0.024, 0.086),                   # first reinforce ring
    (-0.285, 0.094),
    (-0.290, 0.098), (-0.296, 0.101), (-0.322, 0.101), (-0.328, 0.097),              # second reinforce ring
    (-0.495, 0.100),
    (-0.500, 0.103), (-0.506, 0.106), (-0.528, 0.106), (-0.534, 0.101),              # base ring
    (-0.548, 0.093), (-0.560, 0.080), (-0.572, 0.062), (-0.582, 0.042),              # breech
    (-0.596, 0.026), (-0.612, 0.024), (-0.628, 0.034), (-0.648, 0.040), (-0.668, 0.034), (-0.682, 0.020),
    (-0.690, 0.0),                                                                    # cascabel knob
]
HUB_PROFILE = [  # (axial, r), axial positive = away from the gun
    (-0.120, 0.0), (-0.120, 0.062), (-0.112, 0.072), (-0.060, 0.092), (0.000, 0.100), (0.040, 0.096),
    (0.078, 0.078), (0.085, 0.070), (0.085, 0.0),
]
TYRE_R, TYRE_IN = 0.56, 0.542
TYRE_SEGS = 36
FELLOE_IN = 0.472


# ---------------------------------------------------------------- helpers
def top_z(x: float) -> float:
    """The cheek's long top edge (trail section)."""
    return 0.70 + (x + 0.42) * (0.45 / 1.20)


def bottom_hit(p: Vector, n: Vector) -> Vector:
    """Where the ray p + t n meets the cheek's sloped bottom edge z = 0.462 (x + 1.42)."""
    k = 0.61 / 1.32
    t = (k * (p.x + 1.42) - p.y) / (n.y - k * n.x)
    return p + n * t


def cheek_matrix(s: int) -> Matrix:
    """Rotate a piece built on the unrotated cheek (y in s*[0.15, 0.22]) to its converging place."""
    piv = Vector((TRUN_X, s * (CHEEK_IN + CHEEK_OUT) / 2, 0))
    return Matrix.Translation(piv) @ Matrix.Rotation(s * CHEEK_TILT, 4, 'Z') @ Matrix.Translation(-piv)


def y_slab(part, poly, y0, y1, m=None, bevel=0.0, segs=1):
    """Polygon drawn in world (x, z), thick from world y0 to y1, then m."""
    lo, hi = min(y0, y1), max(y0, y1)
    mm = (m or Matrix.Identity(4)) @ C.xz_slab_matrix()
    part.slab(poly, -hi, -lo, mm, bevel=bevel, segs=segs)


def arc(cx, cz, r, d0, d1, n):
    return [(cx + r * math.cos(math.radians(d0 + (d1 - d0) * i / n)),
             cz + r * math.sin(math.radians(d0 + (d1 - d0) * i / n))) for i in range(n + 1)]


def torus(R, r, segs=16, sides=6):
    prof = [(r * math.sin(C.TAU * i / sides), R + r * math.cos(C.TAU * i / sides)) for i in range(sides)]
    return C.lathe(prof, segs, closed=True)


def bolt(part, pos, normal, r=0.011, h=0.0065):
    v, f = C.dome(r, h)
    part.add(v, f, C.normal_frame(pos, normal))


# ---------------------------------------------------------------- barrel
def barrel():
    br = C.Part('bronze_barrel')
    v, f = C.lathe(BARREL_PROFILE, 24)
    br.add(v, f, C.frame((0, 0, BARREL_Z), 'X'))
    tr = C.Part('bronze_trunnions')
    prof = [(0.05, 0.0), (0.05, 0.052), (0.097, 0.052), (0.101, 0.047), (0.104, 0.036), (0.211, 0.036),
            (0.215, 0.031), (0.215, 0.0)]
    for s in (1, -1):
        v, f = C.lathe(prof, 16)
        tr.add(v, f, C.frame((TRUN_X, 0, BARREL_Z), 'Y', s))
    bore = C.Part('bore_0')
    v, f = C.lathe([(0.6595, 0.0462), (0.50, 0.0462), (0.50, 0.0)], 24)
    bore.add(v, f, C.frame((0, 0, BARREL_Z), 'X'), flip=True)
    return br, tr, bore


# ---------------------------------------------------------------- carriage
CHEEK_POLY = ([(-1.66, 0.0), (-1.42, 0.0), (-0.10, 0.61), (0.24, 0.61), (0.27, 0.70), (0.18, 0.79), (0.06, 0.85)]
              + arc(TRUN_X, BARREL_Z, NOTCH_R, 360, 180, 6)
              + [(-0.10, 0.85), (-0.14, 0.78), (-0.38, 0.75), (-0.42, 0.70), (-1.62, 0.25), (-1.68, 0.17),
                 (-1.68, 0.03)])
STRAP_X = (-0.62, -1.00, -1.38)
AXIS_U = Vector((-1.20, -0.45)).normalized()          # along the trail, in (x, z)
DOWN_N = Vector((-AXIS_U.y, AXIS_U.x))                # across it, downward
STRAP_ROT = Matrix.Rotation(math.atan2(-DOWN_N.x, -DOWN_N.y), 4, 'Y')


def carriage():
    cheeks, trans, wedge = C.Part('wood_cheeks'), C.Part('wood_transoms'), C.Part('wood_wedge')
    axle = C.Part('wood_axletree')
    straps, bolts, hubs = C.Part('iron_straps'), C.Part('iron_bolts'), C.Part('iron_hubs')
    for s in (1, -1):
        cm = cheek_matrix(s)
        y_slab(cheeks, CHEEK_POLY, s * CHEEK_IN, s * CHEEK_OUT, cm, bevel=0.0035, segs=1)
        y_out = s * CHEEK_OUT
        # iron straps across the trail: a band down the outer face and a flap over the top, two bolts per band
        for xs in STRAP_X:
            pt = Vector((xs, top_z(xs)))
            pb = bottom_hit(pt, DOWN_N)
            mid = (pt + pb) / 2
            length = (pt - pb).length + 0.004
            straps.box((mid.x, y_out + s * 0.0015, mid.y), (0.036, 0.005, length), STRAP_ROT, segs=1, post=cm)
            flap_c = pt - DOWN_N * 0.0015
            straps.box((flap_c.x, y_out - s * 0.017, flap_c.y), (0.036, 0.040, 0.005), STRAP_ROT, segs=1, post=cm)
            for t in (0.25, 0.75):
                q = pt + (pb - pt) * t
                bolt(bolts, cm @ Vector((q.x, y_out + s * 0.004, q.y)), (0, s, 0))
        for x, z in ((0.15, 0.70), (-0.07, 0.70), (-0.26, 0.665)):
            bolt(bolts, cm @ Vector((x, y_out, z)), (0, s, 0))
        # cap-square over the trunnion, bolted down at both tabs
        c, ri, ro = TRUN_X, NOTCH_R, 0.049
        a_top = math.degrees(math.asin(0.012 / ro))
        poly = ([(c + 0.08, BARREL_Z), (c + 0.08, BARREL_Z + 0.012)]
                + arc(c, BARREL_Z, ro, a_top, 180 - a_top, 6)
                + [(c - 0.08, BARREL_Z + 0.012), (c - 0.08, BARREL_Z)]
                + arc(c, BARREL_Z, ri, 180, 0, 6))
        y_slab(straps, poly, s * (CHEEK_IN - 0.004), s * (CHEEK_OUT + 0.004), cm, bevel=0.0015)
        for dx in (0.066, -0.066):
            bolt(bolts, cm @ Vector((c + dx, s * (CHEEK_IN + CHEEK_OUT) / 2, BARREL_Z + 0.012)), (0, 0, 1),
                 r=0.010, h=0.006)

    # trail filler between the cheek ends, trail transom, front transom, stool bed
    y_slab(cheeks, [(-1.66, 0.0), (-1.46, 0.0), (-1.46, 0.295), (-1.62, 0.24), (-1.675, 0.165), (-1.675, 0.03)],
           -0.078, 0.078, bevel=0.004, segs=2)
    trans.box((-1.15, 0, 0.27), (0.10, 0.20, 0.20), segs=2)
    trans.box((0.16, 0, 0.69), (0.12, 0.33, 0.12), segs=2)
    trans.box((-0.42, 0, 0.59), (0.40, 0.27, 0.04), segs=2)
    # elevation quoin under the breech: its top touches the base ring
    z_top = lambda x: 0.742 + (-0.52 - x) * 0.15  # noqa: E731
    y_slab(wedge, [(-0.30, 0.61), (-0.30, z_top(-0.30)), (-0.66, z_top(-0.66)), (-0.66, 0.61)], -0.07, 0.07,
           bevel=0.004, segs=2)
    v, f = torus(0.022, 0.0045, 10, 5)
    straps.add(v, f, C.frame((-0.66 - 0.018, 0, 0.675), 'Y'))

    # trail plates (under and on the end), the trail ring lying on the filler with its eye, four end bolts
    straps.box((-1.525, 0, 0.003), (0.29, 0.29, 0.006))
    straps.box((-1.683, 0, 0.085), (0.007, 0.29, 0.17))
    for y in (0.105, -0.105):
        for z in (0.05, 0.125):
            bolt(bolts, (-1.6865, y, z), (-1, 0, 0), r=0.010, h=0.006)
    slope = math.atan(0.055 / 0.16)
    nrm = Vector((-math.sin(slope), 0, math.cos(slope)))
    ztop = 0.24 + (-1.56 + 1.62) * (0.055 / 0.16)
    v, f = torus(0.045, 0.0075, 14, 6)
    straps.add(v, f, C.normal_frame(Vector((-1.56, 0, ztop)) + nrm * 0.0075, nrm))
    straps.box((-1.515, 0, ztop + 0.012), (0.03, 0.03, 0.022), Matrix.Rotation(-slope, 4, 'Y'))

    # axle tree, iron arms through the naves, bands, washers and linch pins
    axle.box((0, 0, AXLE_Z), (0.10, 0.94, 0.10), segs=2)
    for s in (1, -1):
        hubs.box((0, s * 0.44, AXLE_Z), (0.108, 0.03, 0.108))
        v, f = C.lathe([(0.42, 0.0), (0.42, 0.033), (0.70, 0.033), (0.71, 0.028), (0.71, 0.0)], 12)
        hubs.add(v, f, C.frame((0, 0, AXLE_Z), 'Y', s))
        v, f = C.lathe([(0.684, 0.034), (0.690, 0.034), (0.690, 0.052), (0.684, 0.052)], 16, closed=True)
        hubs.add(v, f, C.frame((0, 0, AXLE_Z), 'Y', s))
        v, f = C.lathe([(-0.05, 0.0), (-0.05, 0.006), (0.040, 0.006), (0.043, 0.012), (0.053, 0.012),
                        (0.058, 0.0)], 8)
        hubs.add(v, f, C.frame((0, s * 0.698, AXLE_Z), 'Z'))
    return cheeks, trans, wedge, axle, straps, bolts, hubs


# ---------------------------------------------------------------- wheels
def hub_r(a: float) -> float:
    pts = [p for p in HUB_PROFILE if p[1] > 0]
    for (a0, r0), (a1, r1) in zip(pts, pts[1:]):
        if a0 <= a <= a1:
            return r0 + (r1 - r0) * (a - a0) / (a1 - a0)
    return pts[-1][1]


def spoke(phi):
    er = Vector((math.cos(phi), math.sin(phi), 0))
    et = Vector((-math.sin(phi), math.cos(phi), 0))
    ea = Vector((0, 0, 1))
    rings = []
    for r, t, a in ((0.08, 0.026, 0.030), (0.29, 0.022, 0.026), (0.50, 0.019, 0.022)):
        ring = []
        for k in range(8):
            psi = C.TAU * k / 8 + math.pi / 8
            ring.append(tuple(er * r + et * (t * math.cos(psi)) + ea * (a * math.sin(psi))))
        rings.append(ring)
    return C.loft(rings)


def wheel(s, wood, iron_t, iron_h):
    m = C.frame((0, s * WHEEL_Y, AXLE_Z), 'Y', s)
    v, f = C.lathe(HUB_PROFILE, 16)
    wood.add(v, f, m, var=0.97)
    for k in range(12):
        v, f = spoke(math.radians(15 + 30 * k))
        wood.add(v, f, m, var=1.0 + 0.03 * ((k * 7) % 3 - 1))
    fel = [(-0.032, FELLOE_IN + 0.005), (-0.027, FELLOE_IN), (0.027, FELLOE_IN), (0.032, FELLOE_IN + 0.005),
           (0.032, 0.545), (-0.032, 0.545)]
    gap = 0.0035
    for k in range(6):
        a0, a1 = math.radians(60 * k) + gap, math.radians(60 * (k + 1)) - gap
        v, f = C.lathe(fel, 6, a0=a0, a1=a1, closed=True, caps=True)
        wood.add(v, f, m, var=1.0 + 0.04 * ((k * 5) % 3 - 1))
    tyre = [(-0.034, TYRE_IN), (0.034, TYRE_IN), (0.034, 0.557), (0.031, TYRE_R), (-0.031, TYRE_R), (-0.034, 0.557)]
    v, f = C.lathe(tyre, TYRE_SEGS, closed=True)
    iron_t.add(v, f, m)
    half = math.pi / TYRE_SEGS
    for k in range(12):
        phi = C.TAU * (k + 0.5) / 12   # never at the ground point
        off = (phi % (2 * half)) - half
        r_s = TYRE_R * math.cos(half) / math.cos(off) - 0.0005
        v, f = C.dome(0.010, 0.0045)
        iron_t.add(v, f, m @ C.normal_frame((r_s * math.cos(phi), r_s * math.sin(phi), 0),
                                            (math.cos(phi), math.sin(phi), 0)))
    for a in (-0.095, 0.062):
        lo, hi = a - 0.011, a + 0.011
        rin = min(hub_r(lo), hub_r(hi)) - 0.004
        rout = max(hub_r(lo), hub_r(hi)) + 0.006
        v, f = C.lathe([(lo, rin), (hi, rin), (hi, rout), (lo, rout)], 16, closed=True)
        iron_h.add(v, f, m)


# ---------------------------------------------------------------- main
OPTS = {
    'bronze': dict(color='#a8875a', grain=0.03, grain_scale=(8, 8, 8), ao_dist=0.12, bevel_r=0.006, wear=0.30),
    'bore': dict(color='#141012', grain=0.0, ao_dist=0.15, ao_floor=0.5, bevel_r=0.004, wear=0.0),
    'wood': dict(color='#b8954a', grain=0.07, grain_scale=(4, 40, 40), ao_dist=0.12, bevel_r=0.008, wear=0.32,
                 var=True),
    'wheel': dict(color='#b8954a', grain=0.06, grain_scale=(25, 25, 25), ao_dist=0.10, bevel_r=0.006, wear=0.32,
                  var=True),
    'iron': dict(color='#3a3a3e', grain=0.03, grain_scale=(30, 30, 30), ao_dist=0.06, bevel_r=0.004, wear=0.45),
    'bolts': dict(color='#3a3a3e', grain=0.0, ao_dist=0.03, bevel_r=0.002, wear=0.30),
}


def opts_for(name):
    if name.startswith('wood_wheel'):
        return OPTS['wheel']
    if name == 'iron_bolts':
        return OPTS['bolts']
    return OPTS[name.split('_')[0]]


def main():
    C.reset_scene()
    built = [*barrel(), *carriage()]
    wl, wr = C.Part('wood_wheelL'), C.Part('wood_wheelR')
    tyres = C.Part('iron_tyres')
    hubs = built.pop()             # iron_hubs is last from carriage()
    wheel(1, wl, tyres, hubs)
    wheel(-1, wr, tyres, hubs)
    parts = [p.finish() for p in (*built, wl, wr, tyres, hubs)]
    C.add_ground()
    for ob in parts:
        C.uv_unwrap(ob)
    for ob in parts:
        C.bake(ob, opts_for(ob.name), 'cannon')
    C.report(parts)
    C.check_render(os.path.join(C.SRC_DIR, 'cannon_check.png'), (-0.45, 0, 0.5), (2.3, -2.7, 1.7), lens=38)
    C.check_render(os.path.join(C.SRC_DIR, 'cannon_check_rear.png'), (-0.5, 0, 0.45), (-3.0, 2.2, 1.5), lens=38)
    C.check_render(os.path.join(C.SRC_DIR, 'cannon_check_close.png'), (0.0, -0.3, 0.75), (0.9, -1.4, 1.25), lens=45)
    C.save_and_export('cannon.blend', 'cannon.glb', parts)
    print('DONE cannon')


if __name__ == '__main__':
    main()
