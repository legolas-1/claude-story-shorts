"""The set kit's Blender helpers (from video 22's th.py, 2026-12-22): three.js coordinates in Blender, simple meshes,
linked Blendkit sources, library GLBs.

three.js is Y-up (x across the line, y up, z along the platform); Blender is Z-up. A three.js point (x, y, z) is the
Blender point (x, -z, y). Everything ported from the story's code hangs under one root empty that carries this turn,
so positions, Euler turns and scales are typed exactly as in set.tsx / station.tsx / props22.tsx.
"""
from __future__ import annotations

import math
import os

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
RICKS = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
SRC_DIR = os.path.join(RICKS, "models_src", "blendkit")
TEX_DIR = os.path.join(RICKS, "public", "textures")
LIB_DIR = os.path.join(RICKS, "public", "models", "blender")
# the set folder being built (sets/<video>); bsk.build sets it with use_set() before any set code runs
ROOT = os.environ.get("BSK_SET_DIR", "")
DATA = os.path.join(ROOT, "data") if ROOT else ""


def use_set(folder: str) -> None:
    """point ROOT and DATA at the set folder (a set's own modules read them)"""
    global ROOT, DATA
    ROOT = os.path.abspath(folder)
    DATA = os.path.join(ROOT, "data")
    os.environ["BSK_SET_DIR"] = ROOT

V3 = tuple[float, float, float]
# three.js -> Blender: x -> x, y -> z, z -> -y (a quarter turn about x)
R3 = Matrix.Rotation(math.radians(90), 4, "X")
R3_INV = R3.inverted()


def P(p: V3) -> Vector:
    """a three.js point as a Blender point"""
    return Vector((p[0], -p[2], p[1]))


def D(d: V3) -> Vector:
    """a three.js direction as a Blender direction"""
    return Vector((d[0], -d[2], d[1]))


def empty(name: str, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    ob = bpy.data.objects.new(name, None)
    ob.empty_display_size = 0.2
    bpy.context.scene.collection.objects.link(ob)
    if parent is not None:
        ob.parent = parent
    return ob


def three_root(name: str = "THREE") -> bpy.types.Object:
    """the root every ported group hangs under: three.js coordinates inside, Blender outside"""
    ob = empty(name)
    ob.matrix_world = R3
    return ob


def place(ob: bpy.types.Object, p: V3 = (0, 0, 0), r: V3 = (0, 0, 0), s: V3 | float = 1.0) -> bpy.types.Object:
    """three.js position / Euler XYZ turn / scale on an object that hangs under a three-space parent.
    three's Euler 'XYZ' is the matrix Rx Ry Rz, which Blender calls 'ZYX'."""
    ob.rotation_mode = "ZYX"
    ob.location = p
    ob.rotation_euler = r
    ob.scale = (s, s, s) if isinstance(s, (int, float)) else s
    return ob


def group(name: str, parent: bpy.types.Object, p: V3 = (0, 0, 0), r: V3 = (0, 0, 0), s: V3 | float = 1.0) -> bpy.types.Object:
    return place(empty(name, parent), p, r, s)


def native(name: str, parent: bpy.types.Object) -> bpy.types.Object:
    """an adapter under a three-space parent: its children are in Blender's own Z-up coordinates (source models)"""
    ob = empty(name, parent)
    ob.matrix_parent_inverse = Matrix.Identity(4)
    ob.matrix_basis = R3_INV
    return ob


def new_object(name: str, me: bpy.types.Mesh, parent: bpy.types.Object | None, mat: bpy.types.Material | None = None) -> bpy.types.Object:
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if parent is not None:
        ob.parent = parent
    if mat is not None:
        me.materials.append(mat)
    return ob


def smooth(me: bpy.types.Mesh, angle: float | None = None) -> None:
    for p in me.polygons:
        p.use_smooth = True
    if angle is not None and hasattr(me, "set_sharp_from_angle"):
        me.set_sharp_from_angle(angle=angle)


# ---------------------------------------------------------------- unit meshes in three.js orientation (cached)
_UNIT: dict[str, bpy.types.Mesh] = {}


def _to_three(bm: bmesh.types.BMesh) -> None:
    """a mesh built along Blender's z turned so the axis is three's y"""
    bmesh.ops.transform(bm, matrix=R3_INV, verts=bm.verts)


def unit_mesh(kind: str, segs: int = 24, size: V3 | None = None) -> bpy.types.Mesh:
    """box: 1 m cube (or a box of `size`, its own mesh); cyl: radius 1, height 1 along three's y; sph: radius 1;
    cone: radius 1, height 1 (apex up). One empty material slot, filled per object."""
    key = f"{kind}:{segs}:{size}"
    if size is None and key in _UNIT:
        return _UNIT[key]
    bm = bmesh.new()
    if kind == "box":
        bmesh.ops.create_cube(bm, size=1.0)
        if size is not None:
            bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    elif kind == "cyl":
        bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=1.0, radius2=1.0, depth=1.0)
        _to_three(bm)
    elif kind == "cone":
        bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=1.0, radius2=0.0, depth=1.0)
        _to_three(bm)
    elif kind == "sph":
        bmesh.ops.create_uvsphere(bm, u_segments=segs + 8, v_segments=segs // 2 + 4, radius=1.0)
        _to_three(bm)
    else:
        raise ValueError(kind)
    me = bpy.data.meshes.new("unit_" + key)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(None)
    if kind != "box":
        smooth(me, math.radians(50))
    if size is None:
        _UNIT[key] = me
    return me


def piece(name: str, parent: bpy.types.Object, mat: bpy.types.Material, kind: str = "box", p: V3 = (0, 0, 0),
          s: V3 | float = 1.0, r: V3 = (0, 0, 0), bevel: float = 0.0, segs: int = 24, shadow: bool = True) -> bpy.types.Object:
    """the engine's <Piece>: a unit mesh scaled s, turned r, put at p (three.js numbers). bevel (m): the box gets its
    real size and a bevel modifier, so its edges catch the light"""
    sv = (s, s, s) if isinstance(s, (int, float)) else tuple(s)
    if kind == "box" and bevel > 0:
        ob = new_object(name, unit_mesh("box", segs, sv), parent)
        place(ob, p, r, 1.0)
        m = ob.modifiers.new("bevel", "BEVEL")
        m.width = min(bevel, 0.45 * min(abs(x) for x in sv))
        m.segments = 2
        m.limit_method = "ANGLE"
    else:
        ob = new_object(name, unit_mesh(kind, segs), parent)
        place(ob, p, r, sv)
    ob.material_slots[0].link = "OBJECT"
    ob.material_slots[0].material = mat
    if not shadow:
        ob.visible_shadow = False
    return ob


def mesh_from(name: str, verts: list[V3], faces: list[tuple[int, ...]], parent: bpy.types.Object | None,
              mat: bpy.types.Material | None = None, smooth_angle: float | None = None) -> bpy.types.Object:
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    if smooth_angle is not None:
        smooth(me, smooth_angle)
    return new_object(name, me, parent, mat)


# ---------------------------------------------------------------- linked source models
def link_objects(blend: str, names: list[str] | None = None) -> list[bpy.types.Object]:
    """objects of a source .blend LINKED in, then made local with their meshes and materials. The 2K image maps stay
    linked (they stay in the source file), so the set's .blend stays small. `blend` is a file in models_src/blendkit
    or a path (models_src/meshy/..., a Blendkit download)."""
    path = blend if os.path.isabs(blend) else os.path.join(SRC_DIR, blend)
    with bpy.data.libraries.load(path, link=True) as (src, dst):
        dst.objects = [n for n in src.objects if names is None or n in names]
    objs = [o for o in dst.objects if o is not None]
    sc = bpy.context.scene
    for o in objs:
        sc.collection.objects.link(o)
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.make_local(type="SELECT_OBDATA_MATERIAL")
    out = [o for o in sc.collection.objects if o.select_get()]
    for o in out:
        o.select_set(False)
    bpy.context.view_layer.update()
    remember_native(out)
    return out


def remember_native(objs: list[bpy.types.Object]) -> None:
    """keep each object's matrix in its source file (read by parent_keep, carried along by copies)"""
    for o in objs:
        o["native_mw"] = [x for row in o.matrix_world for x in row]


def native_matrix(o: bpy.types.Object) -> Matrix:
    if "native_mw" in o:
        v = list(o["native_mw"])
        return Matrix([v[0:4], v[4:8], v[8:12], v[12:16]])
    return o.matrix_world.copy()


def copies(objs: list[bpy.types.Object]) -> list[bpy.types.Object]:
    """a second set of the same objects (meshes shared), the parenting inside the set kept"""
    new = {o: o.copy() for o in objs}
    for o, c in new.items():
        bpy.context.scene.collection.objects.link(c)
        if o.parent in new:
            c.parent = new[o.parent]
            c.matrix_parent_inverse = o.matrix_parent_inverse.copy()
        else:
            c.parent = None
    return list(new.values())


def import_glb(name: str) -> list[bpy.types.Object]:
    """a GLB of the kit's Blender library (public/models/blender), in Blender's own coordinates"""
    before = set(bpy.data.objects)
    path = name if name.endswith(".glb") else os.path.join(LIB_DIR, name + ".glb")
    if not os.path.isfile(path):
        raise FileNotFoundError(f"no library GLB {path} (./ricks blender list)")
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        o.select_set(False)
    bpy.context.view_layer.update()
    remember_native(new)
    return new


def tops(objs: list[bpy.types.Object]) -> list[bpy.types.Object]:
    s = set(objs)
    return [o for o in objs if o.parent is None or o.parent not in s]


def parent_keep(objs: list[bpy.types.Object], parent: bpy.types.Object, offset: V3 = (0, 0, 0)) -> None:
    """hang source objects (Blender's own coordinates) under a native adapter, moved by offset"""
    for o in tops(objs):
        mw = native_matrix(o)
        o.parent = parent
        o.matrix_parent_inverse = Matrix.Identity(4)
        o.matrix_basis = Matrix.Translation(offset) @ mw


def principled(mat: bpy.types.Material) -> bpy.types.ShaderNode | None:
    if not mat or not mat.node_tree:
        return None
    for n in mat.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED":
            return n
    return None


def hex_lin(h: str) -> tuple[float, float, float]:
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)  # type: ignore[return-value]


def js_rnd(i: float, a: float = 91.7, b: float = 3.1) -> float:
    """station.tsx rnd(): the fraction of sin(i * 91.7 + 3.1) * 43758.5453"""
    s = math.sin(i * a + b) * 43758.5453
    return s - math.floor(s)


def assert_euler() -> None:
    """three's Euler XYZ (Rx Ry Rz) is Blender's 'ZYX'"""
    a, b, c = 0.3, -0.7, 1.1
    m1 = Euler((a, b, c), "ZYX").to_matrix()
    m2 = Matrix.Rotation(a, 3, "X") @ Matrix.Rotation(b, 3, "Y") @ Matrix.Rotation(c, 3, "Z")
    assert all(abs(m1[i][j] - m2[i][j]) < 1e-6 for i in range(3) for j in range(3)), "Euler order"
