"""Shared helpers for the headless Blender prop builders (cannon.py, powder_barrel.py).

Geometry is built straight into one bmesh per object, in world coordinates (Blender Z up, metres), so every object keeps
an identity transform. Each object gets its own UVs (Smart UV Project) and its own baked base-colour map:
    base colour (low saturation) x grain x ambient occlusion, lightened a little along open convex edges (bevel mask)
baked as one emission pass in Cycles on the CPU. The GLB keeps one material per object (Principled, colour map only).

Run a builder with:  blender -b --factory-startup --python-exit-code 1 -P tools/blender/cannon.py
"""
from __future__ import annotations

import math
import os

import bmesh
import bpy
from mathutils import Matrix, Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC_DIR = os.path.join(ROOT, 'models_src', 'blender')
GLB_DIR = os.path.join(ROOT, 'public', 'models', 'blender')
TAU = 2 * math.pi
MAX_LIN = 0.69          # ~0.85 in sRGB: the ceiling of any baked value
GROUND = 'bake_ground'  # helper plane under the model for the AO bake (never exported)


# ---------------------------------------------------------------- colour
def srgb_to_lin(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_lin(h: str) -> tuple[float, float, float]:
    h = h.lstrip('#')
    return tuple(srgb_to_lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))


# ---------------------------------------------------------------- scene
def reset_scene() -> None:
    for coll in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.cameras,
                 bpy.data.lights):
        for item in list(coll):
            coll.remove(item)
    sc = bpy.context.scene
    sc.unit_settings.system = 'METRIC'
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 24
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0
    sc.cycles.seed = 0
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'


def add_ground(size: float = 8.0) -> bpy.types.Object:
    me = bpy.data.meshes.new(GROUND)
    s = size / 2
    me.from_pydata([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [], [(0, 1, 2, 3)])
    ob = bpy.data.objects.new(GROUND, me)
    bpy.context.scene.collection.objects.link(ob)
    mat = bpy.data.materials.new(GROUND)
    mat.diffuse_color = (0.5, 0.5, 0.5, 1)
    me.materials.append(mat)
    return ob


# ---------------------------------------------------------------- geometry primitives (local verts + faces)
def lathe(profile, segs, a0=0.0, a1=None, closed=False, caps=False):
    """Revolve profile [(z, r), ...] around local Z. Full turn unless a1 is given. closed joins the last profile point
    to the first (a closed section, e.g. a tyre); caps closes the two ends of a partial closed sweep."""
    full = a1 is None
    if full:
        a1 = a0 + TAU
    n = segs if full else segs + 1
    verts, idx, faces = [], [], []
    for z, r in profile:
        if r <= 1e-9:
            idx.append([len(verts)] * n)
            verts.append((0.0, 0.0, z))
            continue
        row = []
        for j in range(n):
            a = a0 + (a1 - a0) * j / segs
            row.append(len(verts))
            verts.append((r * math.cos(a), r * math.sin(a), z))
        idx.append(row)
    P = len(profile)
    for i in range(P if closed else P - 1):
        A, B = idx[i], idx[(i + 1) % P]
        for j in range(segs):
            j2 = (j + 1) % n if full else j + 1
            f = []
            for v in (A[j], A[j2], B[j2], B[j]):
                if v not in f:
                    f.append(v)
            if len(f) >= 3:
                faces.append(f)
    if caps and closed and not full:
        faces.append([idx[i][0] for i in range(P)][::-1])
        faces.append([idx[i][n - 1] for i in range(P)])
    return verts, faces


def dome(r, h, segs=6):
    """A rivet/bolt head along +Z, base ring at z=-0.001 (sunk a hair into the surface)."""
    return lathe([(-0.001, r), (0.55 * h, 0.82 * r), (h, 0.0)], segs)


def loft(rings):
    """Faces between consecutive closed rings of equal vertex count, with both ends capped."""
    verts, faces = [], []
    n = len(rings[0])
    for ring in rings:
        verts.extend(ring)
    for i in range(len(rings) - 1):
        for j in range(n):
            j2 = (j + 1) % n
            faces.append([i * n + j, i * n + j2, (i + 1) * n + j2, (i + 1) * n + j])
    faces.append(list(range(n))[::-1])
    last = (len(rings) - 1) * n
    faces.append([last + j for j in range(n)])
    return verts, faces


# ---------------------------------------------------------------- transforms
def rot_to(axis: str, sign: float = 1.0) -> Matrix:
    """Rotation taking local +Z to world sign*axis."""
    if axis == 'X':
        return Matrix.Rotation(sign * math.pi / 2, 4, 'Y')
    if axis == 'Y':
        return Matrix.Rotation(-sign * math.pi / 2, 4, 'X')
    return Matrix.Identity(4) if sign > 0 else Matrix.Rotation(math.pi, 4, 'X')


def frame(origin, axis='Z', sign=1.0) -> Matrix:
    return Matrix.Translation(Vector(origin)) @ rot_to(axis, sign)


def normal_frame(origin, normal) -> Matrix:
    q = Vector((0, 0, 1)).rotation_difference(Vector(normal).normalized())
    return Matrix.Translation(Vector(origin)) @ q.to_matrix().to_4x4()


# ---------------------------------------------------------------- the part builder
class Part:
    """One exported object (one material). Pieces are appended in world space."""

    def __init__(self, name: str):
        self.name = name
        self.bm = bmesh.new()
        self.var = self.bm.verts.layers.float.new('var')  # per-piece value variation (1.0 = none)

    def add(self, verts, faces, m: Matrix | None = None, recalc=True, flip=False, var=1.0, bevel=0.0, bevel_segs=1,
            var_fn=None):
        """var_fn(local_vertex) -> float sets 'var' per vertex (before m); it overrides var. Not with bevel."""
        if var_fn is not None:
            self._add_var_fn(verts, faces, m, var_fn, recalc, flip)
            return
        tmp = bmesh.new()
        vs = [tmp.verts.new(v) for v in verts]
        for f in faces:
            try:
                tmp.faces.new([vs[i] for i in f])
            except ValueError:
                pass
        bmesh.ops.remove_doubles(tmp, verts=tmp.verts[:], dist=1e-7)
        if recalc:
            bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces[:])
        if bevel > 0:
            bmesh.ops.bevel(tmp, geom=tmp.verts[:] + tmp.edges[:], offset=bevel, offset_type='OFFSET',
                            segments=bevel_segs, profile=0.5, affect='EDGES', clamp_overlap=True)
            bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces[:])
        if flip:
            bmesh.ops.reverse_faces(tmp, faces=tmp.faces[:])
        if m is not None:
            bmesh.ops.transform(tmp, matrix=m, verts=tmp.verts[:])
        self._merge(tmp, var)
        tmp.free()

    def _add_var_fn(self, verts, faces, m, var_fn, recalc, flip):
        tmp = bmesh.new()
        vals = tmp.verts.layers.float.new('v')
        vs = []
        for v in verts:
            nv = tmp.verts.new(v)
            nv[vals] = float(var_fn(v))
            vs.append(nv)
        for f in faces:
            try:
                tmp.faces.new([vs[i] for i in f])
            except ValueError:
                pass
        if recalc:
            bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces[:])
        if flip:
            bmesh.ops.reverse_faces(tmp, faces=tmp.faces[:])
        if m is not None:
            bmesh.ops.transform(tmp, matrix=m, verts=tmp.verts[:])
        vmap = {}
        for v in tmp.verts:
            nv = self.bm.verts.new(v.co)
            nv[self.var] = v[vals]
            vmap[v] = nv
        for f in tmp.faces:
            try:
                self.bm.faces.new([vmap[v] for v in f.verts])
            except ValueError:
                pass
        tmp.free()

    def _merge(self, tmp, var):
        vmap = {}
        for v in tmp.verts:
            nv = self.bm.verts.new(v.co)
            nv[self.var] = var
            vmap[v] = nv
        for f in tmp.faces:
            try:
                self.bm.faces.new([vmap[v] for v in f.verts])
            except ValueError:
                pass

    # convenience shapes ---------------------------------------------------
    def box(self, center, size, m: Matrix | None = None, bevel_frac=0.05, segs=1, var=1.0, post: Matrix | None = None):
        """A bevelled box (bevel = bevel_frac of the smallest side, at least 1.5 mm), size along local axes, then m
        (rotation about the box centre) is applied before moving it to center; post is applied last."""
        sx, sy, sz = (s / 2 for s in size)
        v = [(-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz),
             (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz)]
        f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        mm = (post or Matrix.Identity(4)) @ Matrix.Translation(Vector(center)) @ (m or Matrix.Identity(4))
        self.add(v, f, mm, bevel=max(0.0015, bevel_frac * min(size)), bevel_segs=segs, var=var)

    def slab(self, poly, t0, t1, m: Matrix, bevel=0.0, segs=1, var=1.0):
        """Extrude polygon [(x, y), ...] (local XY) from local z=t0 to z=t1, bevel its edges, transform by m."""
        n = len(poly)
        v = [(x, y, t0) for x, y in poly] + [(x, y, t1) for x, y in poly]
        f = [list(range(n))[::-1], [n + i for i in range(n)]]
        f += [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
        self.add(v, f, m, bevel=bevel, bevel_segs=segs, var=var)

    def finish(self, sharp_deg=35.0) -> bpy.types.Object:
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(sharp_deg))
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


def xz_slab_matrix() -> Matrix:
    """Maps a slab's local (x, y, z) to world (x, -z, y): polygons drawn in the world XZ plane, thickness along -Y.
    So a slab from local t0..t1 spans world y = -t1..-t0."""
    return Matrix.Rotation(math.pi / 2, 4, 'X')


# ---------------------------------------------------------------- UVs, bake, materials
def select_only(ob):
    for o in bpy.context.scene.objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob


def uv_unwrap(ob, margin=0.012):
    select_only(ob)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=margin, area_weight=0.0,
                             correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, margin=margin)
    bpy.ops.object.mode_set(mode='OBJECT')


def _n(nt, kind, loc, **props):
    nd = nt.nodes.new(kind)
    nd.location = loc
    for k, v in props.items():
        setattr(nd, k, v)
    return nd


def bake_material(name, opts, img):
    """The emission shader whose output is the final base colour (see module doc). opts keys:
    color (hex sRGB), grain (total contrast, 0..0.1), grain_scale (x, y, z), ao_dist, ao_floor, bevel_r,
    wear (0..1 amount), var (use the per-piece 'var' attribute)."""
    mat = bpy.data.materials.new(name + '_bake')
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    L = nt.links.new
    out = _n(nt, 'ShaderNodeOutputMaterial', (1400, 0))
    emit = _n(nt, 'ShaderNodeEmission', (1200, 0))
    L(emit.outputs['Emission'], out.inputs['Surface'])

    rgb = _n(nt, 'ShaderNodeRGB', (-600, 300))
    rgb.outputs[0].default_value = (*hex_lin(opts['color']), 1.0)
    base = rgb.outputs[0]
    if opts.get('var'):
        attr = _n(nt, 'ShaderNodeAttribute', (-600, 120), attribute_name='var')
        sc = _n(nt, 'ShaderNodeVectorMath', (-380, 250), operation='SCALE')
        L(base, sc.inputs[0]); L(attr.outputs['Fac'], sc.inputs['Scale'])
        base = sc.outputs[0]

    # grain: a stretched noise, mapped to 1 +- grain/2
    tc = _n(nt, 'ShaderNodeTexCoord', (-1000, -100))
    mp = _n(nt, 'ShaderNodeMapping', (-800, -100))
    mp.inputs['Scale'].default_value = opts.get('grain_scale', (20, 20, 20))
    L(tc.outputs['Object'], mp.inputs['Vector'])
    nz = _n(nt, 'ShaderNodeTexNoise', (-600, -100))
    nz.inputs['Scale'].default_value = 1.0
    nz.inputs['Detail'].default_value = 3.0
    L(mp.outputs['Vector'], nz.inputs['Vector'])
    g = opts.get('grain', 0.0)
    gr = _n(nt, 'ShaderNodeMapRange', (-400, -100))
    gr.inputs['From Min'].default_value = 0.3
    gr.inputs['From Max'].default_value = 0.7
    gr.inputs['To Min'].default_value = 1 - g / 2
    gr.inputs['To Max'].default_value = 1 + g / 2
    L(nz.outputs['Fac'], gr.inputs['Value'])
    c1 = _n(nt, 'ShaderNodeVectorMath', (-150, 200), operation='SCALE')
    L(base, c1.inputs[0]); L(gr.outputs['Result'], c1.inputs['Scale'])

    # ambient occlusion -> floor + (1 - floor) * ao
    ao = _n(nt, 'ShaderNodeAmbientOcclusion', (-600, -400), samples=16, only_local=False)
    ao.inputs['Distance'].default_value = opts.get('ao_dist', 0.1)
    floor = opts.get('ao_floor', 0.32)
    aot = _n(nt, 'ShaderNodeMath', (-350, -400), operation='MULTIPLY_ADD')
    L(ao.outputs['AO'], aot.inputs[0])
    aot.inputs[1].default_value = 1 - floor
    aot.inputs[2].default_value = floor
    c2 = _n(nt, 'ShaderNodeVectorMath', (50, 200), operation='SCALE')
    L(c1.outputs[0], c2.inputs[0]); L(aot.outputs[0], c2.inputs['Scale'])

    # edge mask: the bevel normal leans away from the face normal near an edge; times ao^2 keeps open (convex) edges
    bev = _n(nt, 'ShaderNodeBevel', (-600, -700), samples=8)
    bev.inputs['Radius'].default_value = opts.get('bevel_r', 0.006)
    geo = _n(nt, 'ShaderNodeNewGeometry', (-600, -900))
    dot = _n(nt, 'ShaderNodeVectorMath', (-400, -750), operation='DOT_PRODUCT')
    L(bev.outputs['Normal'], dot.inputs[0]); L(geo.outputs['True Normal'], dot.inputs[1])
    edge = _n(nt, 'ShaderNodeMapRange', (-200, -750))
    edge.inputs['From Min'].default_value = 0.985
    edge.inputs['From Max'].default_value = 0.90
    edge.inputs['To Min'].default_value = 0.0
    edge.inputs['To Max'].default_value = 1.0
    L(dot.outputs['Value'], edge.inputs['Value'])
    ao2 = _n(nt, 'ShaderNodeMath', (-200, -550), operation='POWER')
    L(ao.outputs['AO'], ao2.inputs[0]); ao2.inputs[1].default_value = 3.0
    wear = _n(nt, 'ShaderNodeMath', (0, -650), operation='MULTIPLY')
    L(edge.outputs['Result'], wear.inputs[0]); L(ao2.outputs[0], wear.inputs[1])
    wamt = _n(nt, 'ShaderNodeMath', (200, -650), operation='MULTIPLY')
    L(wear.outputs[0], wamt.inputs[0]); wamt.inputs[1].default_value = opts.get('wear', 0.35)

    # lighten: c2 + w * (0.5 * c2 + 0.02), then clamp to MAX_LIN
    d = _n(nt, 'ShaderNodeVectorMath', (300, 100), operation='MULTIPLY_ADD')
    L(c2.outputs[0], d.inputs[0])
    d.inputs[1].default_value = (0.5, 0.5, 0.5)
    d.inputs[2].default_value = (0.02, 0.02, 0.02)
    dw = _n(nt, 'ShaderNodeVectorMath', (500, 100), operation='SCALE')
    L(d.outputs[0], dw.inputs[0]); L(wamt.outputs[0], dw.inputs['Scale'])
    f = _n(nt, 'ShaderNodeVectorMath', (700, 150), operation='ADD')
    L(c2.outputs[0], f.inputs[0]); L(dw.outputs[0], f.inputs[1])
    cl = _n(nt, 'ShaderNodeVectorMath', (900, 150), operation='MINIMUM')
    L(f.outputs[0], cl.inputs[0])
    cl.inputs[1].default_value = (MAX_LIN, MAX_LIN, MAX_LIN)
    L(cl.outputs[0], emit.inputs['Color'])
    emit.inputs['Strength'].default_value = 1.0

    tex = _n(nt, 'ShaderNodeTexImage', (1200, -300))
    tex.image = img
    for nd in nt.nodes:
        nd.select = False
    tex.select = True
    nt.nodes.active = tex
    return mat


def final_material(name, img):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = _n(nt, 'ShaderNodeOutputMaterial', (400, 0))
    bsdf = _n(nt, 'ShaderNodeBsdfPrincipled', (100, 0))
    bsdf.inputs['Metallic'].default_value = 0.0
    bsdf.inputs['Roughness'].default_value = 1.0
    tex = _n(nt, 'ShaderNodeTexImage', (-250, 0))
    tex.image = img
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    nt.nodes.active = tex
    return mat


def bake(ob, opts, prefix, size=1024):
    """Bake ob's base colour into <SRC_DIR>/<prefix>_<ob.name>.png and give ob its final material."""
    img = bpy.data.images.new(ob.name, size, size, alpha=False)
    img.colorspace_settings.name = 'sRGB'
    bm = bake_material(ob.name, opts, img)
    ob.data.materials.clear()
    ob.data.materials.append(bm)
    select_only(ob)
    bpy.ops.object.bake(type='EMIT', margin=12, margin_type='EXTEND', use_clear=True, target='IMAGE_TEXTURES')
    path = os.path.join(SRC_DIR, f'{prefix}_{ob.name}.png')
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()
    ob.data.materials.clear()
    ob.data.materials.append(final_material(ob.name, img))
    bpy.data.materials.remove(bm)
    return path


# ---------------------------------------------------------------- output
def tri_count(ob) -> int:
    ob.data.calc_loop_triangles()
    return len(ob.data.loop_triangles)


def check_render(path, target, cam_loc, lens=50, size=1024):
    sc = bpy.context.scene
    cam_data = bpy.data.cameras.new('check_cam')
    cam_data.lens = lens
    cam = bpy.data.objects.new('check_cam', cam_data)
    sc.collection.objects.link(cam)
    cam.location = Vector(cam_loc)
    d = Vector(target) - cam.location
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    sc.render.engine = 'BLENDER_WORKBENCH'
    sh = sc.display.shading
    sh.light = 'STUDIO'
    sh.color_type = 'TEXTURE'
    sh.show_cavity = False
    sh.show_shadows = False
    sc.render.resolution_x = sc.render.resolution_y = size
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam)
    sc.render.engine = 'CYCLES'


def save_and_export(blend_name, glb_name, parts, jpeg_quality=88):
    os.makedirs(GLB_DIR, exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0  # no .blend1 backups
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC_DIR, blend_name), compress=True)
    for o in bpy.context.scene.objects:
        o.select_set(o in parts)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(GLB_DIR, glb_name), export_format='GLB', use_selection=True, export_apply=True,
        export_yup=True, export_image_format='JPEG', export_jpeg_quality=jpeg_quality, export_texcoords=True,
        export_normals=True, export_tangents=False, export_materials='EXPORT', export_cameras=False,
        export_lights=False, export_animations=False, export_extras=False, export_vertex_color='NONE',
        export_attributes=False, export_draco_mesh_compression_enable=False)


def report(parts):
    total = 0
    for ob in parts:
        t = tri_count(ob)
        total += t
        bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
        lo = [min(v[i] for v in bb) for i in range(3)]
        hi = [max(v[i] for v in bb) for i in range(3)]
        print(f'PART {ob.name:16s} tris {t:5d}  x {lo[0]:+.3f}..{hi[0]:+.3f}  y {lo[1]:+.3f}..{hi[1]:+.3f}  '
              f'z {lo[2]:+.3f}..{hi[2]:+.3f}')
    print(f'TOTAL tris {total}')


# ================================================================ scene helpers for the Blender-built videos (v20 on)
# Objects built with these keep real pivots (origin at the joint or the ground contact) so they can be animated.
def coll(name: str, parent: bpy.types.Collection | None = None) -> bpy.types.Collection:
    """Get or create a collection under parent (default: the scene's master collection)."""
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
        (parent or bpy.context.scene.collection).children.link(c)
    return c


def move_to(ob: bpy.types.Object, c: bpy.types.Collection) -> bpy.types.Object:
    for old in list(ob.users_collection):
        old.objects.unlink(ob)
    c.objects.link(ob)
    return ob


def finish_in(part: 'Part', c: bpy.types.Collection, mat=None, origin=None, sharp_deg=35.0) -> bpy.types.Object:
    """Finish a Part into collection c, give it material mat and move its origin to origin (world point)."""
    ob = move_to(part.finish(sharp_deg=sharp_deg), c)
    if mat is not None:
        ob.data.materials.append(mat)
    if origin is not None:
        set_origin(ob, origin)
    return ob


def set_origin(ob: bpy.types.Object, pivot) -> None:
    """Move ob's origin to the world point pivot without moving its geometry (ob must have no parent yet)."""
    p = Vector(pivot)
    local = ob.matrix_world.inverted() @ p
    ob.data.transform(Matrix.Translation(-local))
    ob.matrix_world = ob.matrix_world @ Matrix.Translation(local)


def parent_to(child: bpy.types.Object, par: bpy.types.Object) -> bpy.types.Object:
    """Parent child to par, keeping child's world transform (parent inverse = identity, so local values are clean)."""
    mw = child.matrix_world.copy()
    child.parent = par
    child.matrix_parent_inverse = Matrix.Identity(4)
    child.matrix_world = mw
    return child


def empty(name: str, c: bpy.types.Collection, loc=(0, 0, 0), size=0.1, kind='PLAIN_AXES') -> bpy.types.Object:
    ob = bpy.data.objects.new(name, None)
    ob.empty_display_type = kind
    ob.empty_display_size = size
    ob.location = Vector(loc)
    c.objects.link(ob)
    return ob


def instance(src: bpy.types.Collection, name: str, c: bpy.types.Collection, loc=(0, 0, 0), rot_z=0.0,
             scale=1.0, rot=None) -> bpy.types.Object:
    """A collection instance of src (src's own objects sit at its local origin)."""
    ob = bpy.data.objects.new(name, None)
    ob.instance_type = 'COLLECTION'
    ob.instance_collection = src
    ob.location = Vector(loc)
    ob.rotation_euler = rot if rot is not None else (0.0, 0.0, rot_z)
    ob.scale = (scale, scale, scale) if isinstance(scale, (int, float)) else scale
    c.objects.link(ob)
    return ob


def look_at(ob: bpy.types.Object, target, roll_up='Z') -> None:
    src = ob.location if ob.parent is None else ob.matrix_world.translation
    d = Vector(target) - src
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


# ---------------------------------------------------------------- more shapes (verts, faces) around local Z
def cylinder(r, z0, z1, segs=16, r1=None):
    r1 = r if r1 is None else r1
    return lathe([(z0, 0.0), (z0, r), (z1, r1), (z1, 0.0)], segs)


def sphere(r, segs=16, rings=10, sx=1.0, sy=1.0, sz=1.0):
    prof = [(-r * math.cos(math.pi * i / rings), r * math.sin(math.pi * i / rings)) for i in range(rings + 1)]
    v, f = lathe(prof, segs)
    return [(x * sx, y * sy, z * sz) for x, y, z in v], f


def tube(points, radius, sides=8, closed=False, radii=None):
    """A tube swept along a polyline [(x, y, z), ...]; radii gives one radius per point. Ends capped."""
    pts = [Vector(p) for p in points]
    n = len(pts)
    verts, faces = [], []
    prev_side = None
    for i, p in enumerate(pts):
        if closed:
            t = (pts[(i + 1) % n] - pts[i - 1]).normalized()
        else:
            t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        if prev_side is None:
            ref = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
            side = t.cross(ref).normalized()
        else:
            side = (prev_side - t * prev_side.dot(t)).normalized()
        prev_side = side
        up = t.cross(side).normalized()
        r = radii[i] if radii else radius
        for k in range(sides):
            a = TAU * k / sides
            verts.append(tuple(p + (side * math.cos(a) + up * math.sin(a)) * r))
    rings = n if closed else n - 1
    for i in range(rings):
        i2 = (i + 1) % n
        for k in range(sides):
            k2 = (k + 1) % sides
            faces.append([i * sides + k, i * sides + k2, i2 * sides + k2, i2 * sides + k])
    if not closed:
        faces.append(list(range(sides))[::-1])
        faces.append([(n - 1) * sides + k for k in range(sides)])
    return verts, faces


def grid(nx, ny, sx, sy, fn=None):
    """A grid in XY of nx by ny quads, size sx by sy centred on the origin; fn(x, y) -> z."""
    verts, faces = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = -sx / 2 + sx * i / nx, -sy / 2 + sy * j / ny
            verts.append((x, y, fn(x, y) if fn else 0.0))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append([a, a + 1, a + nx + 2, a + nx + 1])
    return verts, faces


def mat_rz(a: float) -> Matrix:
    return Matrix.Rotation(a, 4, 'Z')


def mat_at(loc, rz=0.0, rx=0.0, ry=0.0, s=1.0) -> Matrix:
    sc = Matrix.Diagonal((s, s, s, 1.0)) if isinstance(s, (int, float)) else Matrix.Diagonal((*s, 1.0))
    return (Matrix.Translation(Vector(loc)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y')
            @ Matrix.Rotation(rx, 4, 'X') @ sc)
