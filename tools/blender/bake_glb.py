"""Bake any Blender-built object into a self-contained GLB for the three.js engine (kit-docs 30, the hybrid pipeline).

The procedural node materials of mats.py do not survive glTF, so everything they draw is baked into textures:
  base colour  the material's Base Color chain (grain, streaks, panels, its own AO node) x the edge wear (bevel normal
               vs true normal, kept to open edges by AO^3, lightened), capped so whites stay under paper-white heads
  normal map   only when a material has a bump (wood grain, straw, ground, tiles): tangent space, OpenGL (+Y), as glTF
  roughness    only when a material's roughness varies (tar runs on a barrel): a grey map, exported as the G channel of
               glTF's metallicRoughness texture; otherwise the factor
  metalness    the factor per material (bronze, iron, brass, gold lace)
One atlas per object: all parts are joined for the bake (smart UV project, packed), every material keeps its own glTF
material (named after the source material, so the engine can tell bronze from wood) on the shared textures, and the
result is split again into named nodes with their own pivots (a gun's barrel, its wheels), if asked.

    import bake_glb as B
    info = B.bake_export('cannon', objs, size=1024, parts={'carriage': ..., 'barrel': ...}, pivots={...})

Frames: Blender Z up, front = -Y; the glTF export turns that into three.js Y up, front = +Z.
"""
from __future__ import annotations

import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402

CAP_LIN = 0.78           # ~0.89 sRGB: the brightest baked value (white paper, linen); faces stay the whitest thing
INDEX = os.path.join(C.GLB_DIR, 'index.json')
SCRATCH = os.environ.get('RICKS_BAKE_SCRATCH', '')   # optional folder for check renders


# ---------------------------------------------------------------- scene
def cycles_for_bake(samples: int = 24) -> None:
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = False
    sc.render.bake.margin = 8
    sc.render.bake.use_clear = True


def mesh_objects(roots) -> list:
    """Every mesh object under the given objects / collections (children included)."""
    out, seen = [], set()

    def add(ob):
        if ob.name in seen:
            return
        seen.add(ob.name)
        if ob.type == 'MESH':
            out.append(ob)
        for ch in ob.children:
            add(ch)
    for r in roots:
        if isinstance(r, bpy.types.Collection):
            for ob in r.all_objects:
                add(ob)
        else:
            add(r)
    return out


def _ensure_var(me) -> None:
    if 'var' not in me.attributes:
        a = me.attributes.new('var', 'FLOAT', 'POINT')
        a.data.foreach_set('value', [1.0] * len(me.vertices))


def flatten(objs, part_of=None, xform: Matrix | None = None):
    """A single joined mesh object in world space (modifiers applied); each face carries an int 'part' attribute
    (index into the part list given by part_of(ob) -> int). xform is applied last (e.g. to put the pivot at 0)."""
    dg = bpy.context.evaluated_depsgraph_get()
    made = []
    for ob in objs:
        ev = ob.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
        me.transform(ob.matrix_world)
        if xform is not None:
            me.transform(xform)
        if ob.matrix_world.determinant() < 0:
            me.flip_normals()
        _ensure_var(me)
        pa = me.attributes.new('part', 'INT', 'FACE')
        k = part_of(ob) if part_of else 0
        pa.data.foreach_set('value', [k] * len(me.polygons))
        no = bpy.data.objects.new(ob.name + '.flat', me)
        bpy.context.scene.collection.objects.link(no)
        made.append(no)
    for ob in list(bpy.context.scene.objects):
        ob.select_set(False)
    for no in made:
        no.select_set(True)
    bpy.context.view_layer.objects.active = made[0]
    if len(made) > 1:
        bpy.ops.object.join()
    return bpy.context.view_layer.objects.active


# ---------------------------------------------------------------- material analysis
def _src(sock):
    """the socket feeding sock, or None"""
    return sock.links[0].from_socket if sock.is_linked else None


def principled_of(mat):
    if not mat or not mat.use_nodes:
        return None
    for nd in mat.node_tree.nodes:
        if nd.type == 'BSDF_PRINCIPLED':
            return nd
    return None


def emission_of(mat):
    if not mat or not mat.use_nodes:
        return None
    for nd in mat.node_tree.nodes:
        if nd.type == 'EMISSION':
            return nd
    return None


def describe(mat) -> dict:
    p = principled_of(mat)
    if p is None:
        e = emission_of(mat)
        col = e.inputs['Color'].default_value[:] if e else (0.5, 0.5, 0.5, 1)
        return {'emissive': True, 'rough': 1.0, 'metal': 0.0, 'bump': False, 'rough_map': False, 'col': col}
    r = p.inputs['Roughness']
    return {'emissive': False, 'rough': float(r.default_value), 'metal': float(p.inputs['Metallic'].default_value),
            'bump': p.inputs['Normal'].is_linked, 'rough_map': r.is_linked}


def _n(nt, kind, **props):
    nd = nt.nodes.new(kind)
    for k, v in props.items():
        setattr(nd, k, v)
    return nd


def _wear(nt, col_sock, wear: float, bevel_r: float):
    """col + wear * edge * ao^3 * (0.5 col + 0.02), capped (common.bake_material's edge wear, on any colour chain)"""
    L = nt.links.new
    ao = _n(nt, 'ShaderNodeAmbientOcclusion', samples=16, only_local=True)
    ao.inputs['Distance'].default_value = 0.08
    bev = _n(nt, 'ShaderNodeBevel', samples=8)
    bev.inputs['Radius'].default_value = bevel_r
    geo = _n(nt, 'ShaderNodeNewGeometry')
    dot = _n(nt, 'ShaderNodeVectorMath', operation='DOT_PRODUCT')
    L(bev.outputs['Normal'], dot.inputs[0]); L(geo.outputs['True Normal'], dot.inputs[1])
    edge = _n(nt, 'ShaderNodeMapRange')
    edge.inputs['From Min'].default_value = 0.985
    edge.inputs['From Max'].default_value = 0.90
    L(dot.outputs['Value'], edge.inputs['Value'])
    ao3 = _n(nt, 'ShaderNodeMath', operation='POWER')
    L(ao.outputs['AO'], ao3.inputs[0]); ao3.inputs[1].default_value = 3.0
    w = _n(nt, 'ShaderNodeMath', operation='MULTIPLY')
    L(edge.outputs['Result'], w.inputs[0]); L(ao3.outputs[0], w.inputs[1])
    wa = _n(nt, 'ShaderNodeMath', operation='MULTIPLY')
    L(w.outputs[0], wa.inputs[0]); wa.inputs[1].default_value = wear
    d = _n(nt, 'ShaderNodeVectorMath', operation='MULTIPLY_ADD')
    L(col_sock, d.inputs[0]); d.inputs[1].default_value = (0.5, 0.5, 0.5); d.inputs[2].default_value = (0.02, 0.02, 0.02)
    dw = _n(nt, 'ShaderNodeVectorMath', operation='SCALE')
    L(d.outputs[0], dw.inputs[0]); L(wa.outputs[0], dw.inputs['Scale'])
    f = _n(nt, 'ShaderNodeVectorMath', operation='ADD')
    L(col_sock, f.inputs[0]); L(dw.outputs[0], f.inputs[1])
    cl = _n(nt, 'ShaderNodeVectorMath', operation='MINIMUM')
    L(f.outputs[0], cl.inputs[0]); cl.inputs[1].default_value = (CAP_LIN, CAP_LIN, CAP_LIN)
    return cl.outputs[0]


def _output(nt):
    outs = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL']
    for o in outs:
        if o.is_active_output:
            return o
    return outs[0] if outs else _n(nt, 'ShaderNodeOutputMaterial')


def bake_copy(mat, mode: str, img, wear: float, bevel_r: float):
    """A copy of mat whose surface is an emission of the wanted channel (mode 'col' | 'rough'), or the plain BSDF
    (mode 'normal'); img is the active image node (the bake target)."""
    m = mat.copy()
    m.name = mat.name + '.bake_' + mode
    nt = m.node_tree
    L = nt.links.new
    out = _output(nt)
    for lk in list(out.inputs['Surface'].links):
        nt.links.remove(lk)
    p = principled_of(m)
    if mode == 'normal':
        if p is not None:
            L(p.outputs[0], out.inputs['Surface'])
    else:
        em = _n(nt, 'ShaderNodeEmission')
        em.inputs['Strength'].default_value = 1.0
        if p is None:
            e = emission_of(m)
            src = _src(e.inputs['Color']) if e else None
            if src is not None:
                L(src, em.inputs['Color'])
            else:
                em.inputs['Color'].default_value = e.inputs['Color'].default_value if e else (0.5, 0.5, 0.5, 1)
        elif mode == 'col':
            src = _src(p.inputs['Base Color'])
            if src is None:
                rgb = _n(nt, 'ShaderNodeRGB')
                rgb.outputs[0].default_value = p.inputs['Base Color'].default_value
                src = rgb.outputs[0]
            L(_wear(nt, src, wear, bevel_r) if wear > 0 else src, em.inputs['Color'])
        else:   # rough
            src = _src(p.inputs['Roughness'])
            v = _n(nt, 'ShaderNodeValue')
            v.outputs[0].default_value = p.inputs['Roughness'].default_value
            cc = _n(nt, 'ShaderNodeCombineColor')
            for i in range(3):
                L(src if src is not None else v.outputs[0], cc.inputs[i])
            L(cc.outputs[0], em.inputs['Color'])
        L(em.outputs[0], out.inputs['Surface'])
    tex = _n(nt, 'ShaderNodeTexImage')
    tex.image = img
    for nd in nt.nodes:
        nd.select = False
    tex.select = True
    nt.nodes.active = tex
    return m


def _bake(ob, kind: str) -> None:
    for o in bpy.context.scene.objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    if kind == 'NORMAL':
        bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', margin=8, use_clear=True, target='IMAGE_TEXTURES')
    else:
        bpy.ops.object.bake(type='EMIT', margin=8, use_clear=True, target='IMAGE_TEXTURES')


def _new_img(name, size, data=False):
    w, h = (size, size) if isinstance(size, int) else size
    img = bpy.data.images.new(name, w, h, alpha=False, float_buffer=False)
    img.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
    return img


def _save(img, path, data=False):
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()


def final_material(name: str, d: dict, col, nrm, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    L = nt.links.new
    out = _n(nt, 'ShaderNodeOutputMaterial')
    tc = _n(nt, 'ShaderNodeTexImage')
    tc.image = col
    if d['emissive']:
        bs = _n(nt, 'ShaderNodeBsdfPrincipled')
        bs.inputs['Base Color'].default_value = (0, 0, 0, 1)
        L(tc.outputs['Color'], bs.inputs['Emission Color'])
        bs.inputs['Emission Strength'].default_value = 1.0
        L(bs.outputs[0], out.inputs['Surface'])
        return m
    bs = _n(nt, 'ShaderNodeBsdfPrincipled')
    L(tc.outputs['Color'], bs.inputs['Base Color'])
    bs.inputs['Metallic'].default_value = d['metal']
    bs.inputs['Roughness'].default_value = d['rough']
    if rough is not None and d['rough_map']:
        tr = _n(nt, 'ShaderNodeTexImage')
        tr.image = rough
        sp = _n(nt, 'ShaderNodeSeparateColor')
        L(tr.outputs['Color'], sp.inputs['Color'])
        L(sp.outputs['Green'], bs.inputs['Roughness'])
    if nrm is not None and d['bump']:
        tn = _n(nt, 'ShaderNodeTexImage')
        tn.image = nrm
        nm = _n(nt, 'ShaderNodeNormalMap')
        nm.inputs['Strength'].default_value = 1.0
        L(tn.outputs['Color'], nm.inputs['Color'])
        L(nm.outputs['Normal'], bs.inputs['Normal'])
    L(bs.outputs[0], out.inputs['Surface'])
    return m


# ---------------------------------------------------------------- the whole thing
def bake_object(j, name: str, size=1024, wear=0.3, bevel_r=0.006, normal=True, margin=0.004, col_gamma=1.0):
    """UV unwrap the joined object j and bake its atlas; j gets the final glTF materials. Returns texture info."""
    C.uv_unwrap(j, margin=margin)
    descs = [describe(s.material) for s in j.material_slots]
    col = _new_img(name + '_col', size)
    srcs = [s.material for s in j.material_slots]
    want_n = normal and any(d['bump'] for d in descs)
    want_r = any(d['rough_map'] for d in descs)

    def run(mode, img, kind='EMIT'):
        copies = [bake_copy(m, mode, img, wear, bevel_r) for m in srcs]
        for s, cm in zip(j.material_slots, copies):
            s.material = cm
        _bake(j, kind)
        for cm in copies:
            bpy.data.materials.remove(cm)
    run('col', col)
    if col_gamma != 1.0:     # deepen the darks, keep the whites (the cast's coats: see lib_cast.py)
        import numpy as np
        px = np.array(col.pixels[:], dtype=np.float32).reshape(-1, 4)
        px[:, :3] = np.power(np.clip(px[:, :3], 0.0, 1.0), col_gamma)
        col.pixels.foreach_set(px.ravel())
        col.update()
    nrm = rough = None
    if want_n:
        nrm = _new_img(name + '_nrm', size, data=True)
        run('normal', nrm, 'NORMAL')
    if want_r:
        rough = _new_img(name + '_rough', size // 2, data=True)
        run('rough', rough)
    if os.environ.get('RICKS_KEEP_BAKES'):     # the GLB carries the maps (JPEG); the PNGs only on request
        os.makedirs(os.path.join(C.SRC_DIR, 'lib'), exist_ok=True)
        for img in (col, nrm, rough):
            if img is not None:
                _save(img, os.path.join(C.SRC_DIR, 'lib', img.name + '.png'))
    finals = {}
    for s, src, d in zip(j.material_slots, srcs, descs):
        key = src.name if src else 'mat'
        if key not in finals:
            finals[key] = final_material(key, d, col, nrm, rough)
        s.material = finals[key]
    return {'size': size if isinstance(size, int) else list(size), 'normal': want_n, 'roughness_map': want_r,
            'materials': sorted({k: None for k in finals}.keys())}


def split_parts(j, names: list[str], pivots: dict | None = None) -> list:
    """Split j by its 'part' face attribute into objects named names[i], each with its origin at pivots[name]."""
    for nm in names:     # a source part with the same name would push ours to '<name>.001' (glTF node 'name001')
        old = bpy.data.objects.get(nm)
        if old is not None and old != j:
            old.name = nm + '.src'
    if len(names) == 1:
        j.name = names[0]
        j.data.name = names[0]
        if pivots and names[0] in pivots:
            C.set_origin(j, pivots[names[0]])
        return [j]
    out = []
    for i, nm in enumerate(names):
        ob = j.copy()
        ob.data = j.data.copy()
        bpy.context.scene.collection.objects.link(ob)
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        lay = bm.faces.layers.int.get('part')
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[lay] != i], context='FACES')
        bm.to_mesh(ob.data)
        bm.free()
        ob.name = nm
        ob.data.name = nm
        if pivots and nm in pivots:
            C.set_origin(ob, pivots[nm])
        out.append(ob)
    bpy.data.objects.remove(j)
    return out


def export(glb_name: str, objs: list, jpeg_quality=86) -> str:
    os.makedirs(C.GLB_DIR, exist_ok=True)
    for o in bpy.context.scene.objects:
        o.select_set(o in objs)
    path = os.path.join(C.GLB_DIR, glb_name)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
        export_image_format='JPEG', export_jpeg_quality=jpeg_quality, export_texcoords=True, export_normals=True,
        export_tangents=False, export_materials='EXPORT', export_cameras=False, export_lights=False,
        export_animations=False, export_extras=False, export_vertex_color='NONE', export_attributes=False,
        export_draco_mesh_compression_enable=False)
    return path


def bake_export(name: str, objs: list, *, size=1024, wear=0.3, bevel_r=0.006, normal=True, part_of=None,
                part_names=None, pivots=None, xform=None, post=None, tags=(), made_by='', frame='', note='',
                col_gamma=1.0) -> dict:
    """flatten -> bake -> (post transform) -> split -> export public/models/blender/<name>.glb; returns the index
    entry. xform moves the geometry before the bake (it changes where object-space patterns fall); post moves it after
    (to turn a straw bundle that was built standing up onto its side without turning its straw streaks)."""
    cycles_for_bake()
    j = flatten(objs, part_of, xform)
    tex = bake_object(j, name, size, wear, bevel_r, normal, col_gamma=col_gamma)
    if post is not None:
        j.data.transform(post)
    parts = split_parts(j, part_names or [name], pivots)
    tris = sum(C.tri_count(o) for o in parts)
    lo = Vector((1e9, 1e9, 1e9)); hi = -lo
    for o in parts:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
    path = export(name + '.glb', parts)
    entry = {'name': name, 'file': f'models/blender/{name}.glb', 'tags': list(tags), 'triangles': tris,
             'texture': tex, 'bytes': os.path.getsize(path), 'nodes': [o.name for o in parts],
             # three.js frame (Y up, front +Z): x, y = Blender z, z = -Blender y
             'size_m': [round(hi.x - lo.x, 3), round(hi.z - lo.z, 3), round(hi.y - lo.y, 3)],
             'made_by': made_by, 'frame': frame}
    if note:
        entry['note'] = note
    if SCRATCH:
        check_render(parts, os.path.join(SCRATCH, name + '.png'), lo, hi)
    print(f'GLB {name}: {tris} tris, {entry["bytes"] / 1024:.0f} KB, tex {tex}')
    return entry


def check_render(parts, path, lo, hi, size=512):
    """a quick Workbench texture view from the front-left (for review only)"""
    sc = bpy.context.scene
    c = (lo + hi) / 2
    r = max((hi - lo).length, 0.3)
    cam_d = bpy.data.cameras.new('chk')
    cam_d.lens = 50
    cam = bpy.data.objects.new('chk', cam_d)
    sc.collection.objects.link(cam)
    cam.location = c + Vector((-0.55, -1.0, 0.45)).normalized() * r * 1.5
    cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    hidden = [o for o in sc.objects if o not in parts and o.type == 'MESH' and not o.hide_render]
    for o in hidden:
        o.hide_render = True
    sc.render.engine = 'BLENDER_WORKBENCH'
    sh = sc.display.shading
    sh.light, sh.color_type, sh.show_cavity, sh.show_shadows = 'STUDIO', 'TEXTURE', False, False
    sc.render.resolution_x = sc.render.resolution_y = size
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    for o in hidden:
        o.hide_render = False
    bpy.data.objects.remove(cam)
    cycles_for_bake()


# ---------------------------------------------------------------- the library index
def load_index() -> dict:
    if os.path.exists(INDEX):
        with open(INDEX) as f:
            return json.load(f)
    return {'about': 'Blender-made objects for the three.js engine (kit-docs 30). Reuse before you build.',
            'objects': []}


def write_index(entries: list[dict]) -> None:
    idx = load_index()
    by = {e['name']: e for e in idx.get('objects', [])}
    for e in entries:
        by[e['name']] = e
    idx['objects'] = [by[k] for k in sorted(by)]
    with open(INDEX, 'w') as f:
        json.dump(idx, f, indent=1)
        f.write('\n')
