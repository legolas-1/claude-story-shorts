"""Small mesh helpers for the pieces of video 23 that are modelled in code (booth23.py, shore23.py).

Everything is typed in three.js coordinates (x across, y up, z toward the land / the viewer) in the frame of the group
the piece hangs under, like set.py. A `Part` collects boxes, rods, lathes, spheres and flat prisms in one mesh and
becomes ONE object per material (few draw calls), smooth shaded with sharp edges kept, optionally bevelled so box
edges catch the light (kit-docs 41 QUALITY: no plain unbevelled box over 25 cm).
"""
from __future__ import annotations

import math
import os

import bmesh
import bpy
from mathutils import Matrix, Vector

from bsk import th

V3 = tuple[float, float, float]
BEACH_Z0, BANK_Z, SEABED_Y = 2.0, -18.0, -3.0   # shore.tsx (the same numbers as set.py)
# a period sign-painter's face: Clarendon (1845), the fat slab serif of Victorian shop and railway signs. The macOS
# system font is only read at build time (its outlines become a mesh); without it the lettering falls back to Georgia
# Bold, then to Blender's own font
FONTS = ("/System/Library/Fonts/Supplemental/SuperClarendon.ttc", "/System/Library/Fonts/Supplemental/Rockwell.ttc",
         "/System/Library/Fonts/Supplemental/Georgia Bold.ttf")


def ground_y(z: float) -> float:
    """shore.tsx groundY: the shingle is flat at 0 down to z 2, then the bank falls to the seabed"""
    return 0.0 if z >= BEACH_Z0 else max(SEABED_Y, (z - BEACH_Z0) * -SEABED_Y / (BEACH_Z0 - BANK_Z))


def rot(r: V3) -> Matrix:
    """three.js Euler XYZ (the matrix Rx Ry Rz)"""
    return Matrix.Rotation(r[0], 4, "X") @ Matrix.Rotation(r[1], 4, "Y") @ Matrix.Rotation(r[2], 4, "Z")


def xf(p: V3 = (0, 0, 0), r: V3 = (0, 0, 0)) -> Matrix:
    return Matrix.Translation(p) @ rot(r)


class Part:
    """one mesh being built; `at` is a matrix laid over everything added (a sub-assembly's own place)"""

    def __init__(self, at: Matrix | None = None) -> None:
        self.bm = bmesh.new()
        self.at = at or Matrix.Identity(4)

    def _add(self, geom: dict, m: Matrix) -> None:
        bmesh.ops.transform(self.bm, matrix=self.at @ m, verts=geom["verts"])

    def box(self, c: V3, s: V3, r: V3 = (0, 0, 0)) -> "Part":
        g = bmesh.ops.create_cube(self.bm, size=1.0)
        self._add(g, xf(c, r) @ Matrix.Diagonal((s[0], s[1], s[2], 1.0)))
        return self

    def rod(self, a: V3, b: V3, r: float, r2: float | None = None, segs: int = 10, caps: bool = True) -> "Part":
        """a cylinder (or a cone frustum to r2 at b) from a to b"""
        A, B = Vector(a), Vector(b)
        d = B - A
        g = bmesh.ops.create_cone(self.bm, cap_ends=caps, segments=segs, radius1=r, radius2=r if r2 is None else r2, depth=d.length)
        q = Vector((0.0, 0.0, 1.0)).rotation_difference(d.normalized())
        self._add(g, Matrix.Translation((A + B) / 2) @ q.to_matrix().to_4x4())
        return self

    def beam(self, a: V3, b: V3, w: float, h: float) -> "Part":
        """a bar of section w (across) x h from a to b. In a vertical plane of constant x its w stays along x; a level
        bar keeps h upright"""
        A, B = Vector(a), Vector(b)
        d = B - A
        g = bmesh.ops.create_cube(self.bm, size=1.0)
        q = Vector((0.0, 0.0, 1.0)).rotation_difference(d.normalized())
        self._add(g, Matrix.Translation((A + B) / 2) @ q.to_matrix().to_4x4() @ Matrix.Diagonal((w, h, d.length, 1.0)))
        return self

    def arc(self, R: float, r: float, a0: float, a1: float, m: Matrix, n: int = 10, segs: int = 6) -> "Part":
        """a tube of radius r swept along the arc of radius R from angle a0 to a1 in the xy plane of m (a full turn
        closes into a ring; an open arc gets end caps)"""
        mm = self.at @ m
        full = abs(a1 - a0) >= math.tau - 1e-6
        rings = []
        for k in range(n if full else n + 1):
            t = a0 + (a1 - a0) * k / n
            er = Vector((math.cos(t), math.sin(t), 0.0))
            rings.append([self.bm.verts.new(mm @ (er * (R + r * math.cos(math.tau * j / segs)) + Vector((0.0, 0.0, r * math.sin(math.tau * j / segs)))))
                          for j in range(segs)])
        pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if full else [])
        for lo, hi in pairs:
            for j in range(segs):
                self.bm.faces.new([lo[j], lo[(j + 1) % segs], hi[(j + 1) % segs], hi[j]])
        if not full:
            self.bm.faces.new(rings[0])
            self.bm.faces.new(list(reversed(rings[-1])))
        return self

    def ball(self, c: V3, r: float, s: V3 = (1, 1, 1), segs: int = 12) -> "Part":
        g = bmesh.ops.create_uvsphere(self.bm, u_segments=segs, v_segments=max(6, segs // 2), radius=r)
        self._add(g, Matrix.Translation(c) @ Matrix.Diagonal((s[0], s[1], s[2], 1.0)))
        return self

    def lathe(self, prof: list[tuple[float, float]], c: V3 = (0, 0, 0), segs: int = 16, r: V3 = (0, 0, 0)) -> "Part":
        """a profile of (height y, radius) turned about the y axis at c; open ends with radius 0 close themselves"""
        m = self.at @ xf(c, r)
        rings = []
        for y, rad in prof:
            if rad <= 1e-6:
                rings.append([self.bm.verts.new(m @ Vector((0.0, y, 0.0)))])
            else:
                rings.append([self.bm.verts.new(m @ Vector((rad * math.cos(math.tau * k / segs), y, -rad * math.sin(math.tau * k / segs))))
                              for k in range(segs)])
        for lo, hi in zip(rings, rings[1:]):
            for k in range(segs):
                a, b = lo[k % len(lo)], lo[(k + 1) % len(lo)]
                c2, d = hi[(k + 1) % len(hi)], hi[k % len(hi)]
                vs = [v for i, v in enumerate((a, b, c2, d)) if v not in (a, b, c2, d)[:i]]
                if len(vs) >= 3:
                    self.bm.faces.new(vs)
        return self

    def prism(self, pts: list[tuple[float, float]], depth: float, m: Matrix) -> "Part":
        """a flat outline (x, y), counter-clockwise, extruded `depth` along z (centred), laid by m"""
        mm = self.at @ m
        fr = [self.bm.verts.new(mm @ Vector((x, y, depth / 2))) for x, y in pts]
        bk = [self.bm.verts.new(mm @ Vector((x, y, -depth / 2))) for x, y in pts]
        self.bm.faces.new(fr)
        self.bm.faces.new(list(reversed(bk)))
        n = len(pts)
        for i in range(n):
            self.bm.faces.new([fr[i], bk[i], bk[(i + 1) % n], fr[(i + 1) % n]])
        return self

    def quad(self, a: V3, b: V3, c: V3, d: V3) -> "Part":
        self.bm.faces.new([self.bm.verts.new(self.at @ Vector(p)) for p in (a, b, c, d)])
        return self

    def finish(self, name: str, parent, mat, bevel: float = 0.0, shadow: bool = True, two_sided: bool = False):
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        th.smooth(me, math.radians(42))
        ob = th.new_object(name, me, parent, mat)
        if bevel > 0:
            m = ob.modifiers.new("bevel", "BEVEL")
            m.width, m.segments, m.limit_method, m.angle_limit = bevel, 2, "ANGLE", math.radians(50)
        if not shadow:
            ob.visible_shadow = False
        if two_sided and mat is not None:
            mat.use_backface_culling = False
        return ob


def scallop(w: float, drop: float, n: int = 7) -> list[tuple[float, float]]:
    """the outline of one valance tongue hanging from y 0: a strip `drop` deep ending in a half circle (w wide)"""
    r = w / 2
    pts = [(r, 0.0), (-r, 0.0), (-r, -drop)]
    pts += [(-r * math.cos(math.pi * k / n), -drop - r * math.sin(math.pi * k / n)) for k in range(1, n)]
    return pts + [(r, -drop)]


def _font():
    for path in FONTS:
        if os.path.isfile(path):
            try:
                return bpy.data.fonts.load(path, check_existing=True)
            except RuntimeError:
                continue
    return None


def letters(name: str, parent, mat, text: str, p: V3, height: float, max_w: float, depth: float = 0.0,
            bold: float = 0.0, spacing: float = 1.0):
    """a line of sign lettering as a mesh centred at p facing +z, `height` tall (cap height) and at most max_w wide,
    raised `depth` (m); bold thickens the strokes (font units)"""
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = text
    f = _font()
    if f is not None:
        cu.font = f
    cu.align_x, cu.align_y = "CENTER", "CENTER"
    cu.size, cu.offset, cu.space_character = 1.0, bold, spacing
    cu.extrude = 0.5 if depth > 0 else 0.0
    cu.resolution_u = 6
    tmp = bpy.data.objects.new(name + "_tmp", cu)
    bpy.context.scene.collection.objects.link(tmp)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    bpy.data.curves.remove(cu)
    xs = [v.co.x for v in me.vertices] or [0.0]
    ys = [v.co.y for v in me.vertices] or [0.0]
    w, h = max(xs) - min(xs), max(ys) - min(ys)
    k = min(height / max(h, 1e-3), max_w / max(w, 1e-3))
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    for v in me.vertices:
        v.co = Vector(((v.co.x - cx) * k, (v.co.y - cy) * k, v.co.z * depth))
    me.name = name
    ob = th.new_object(name, me, parent, mat)
    th.place(ob, tuple(p), (0, 0, 0), 1.0)
    ob.visible_shadow = False
    return ob, (w * k, h * k)
