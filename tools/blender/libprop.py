"""Any Blendkit library model as one GLB for the three.js engine, as it is: its own UVs and 2K maps, native scale,
centred on x/y with its feet on z=0, every visible mesh joined into one node (materials kept). A material with a bare
base colour (no map) gets a tiny packed colour map, because the engine's toon material (engineMat) takes its colour
from the map. Scaling, placing and tinting are left to the scene code (BlendModel s / o.tint).

    blender -b models_src/blendkit/<file>.blend --factory-startup -P tools/blender/libprop.py -- <glb name> [--no-glass] [--decimate R]

Results go to RICKS_BAKE_SCRATCH/libprop.log (or /tmp).
"""
from __future__ import annotations

import json
import os
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bake_glb as B  # noqa: E402
import common as C  # noqa: E402

LOG = os.path.join(os.environ.get('RICKS_BAKE_SCRATCH') or '/tmp', 'libprop.log')


def log(msg: str) -> None:
    with open(LOG, 'a') as f:
        f.write(msg + '\n')


def colour_maps(mats) -> None:
    """a 4x4 packed image of the base colour on every material whose Base Color has no link"""
    for m in mats:
        if not m or not m.use_nodes:
            continue
        p = B.principled_of(m)
        if p is None or p.inputs['Base Color'].links:
            continue
        col = list(p.inputs['Base Color'].default_value)
        img = bpy.data.images.new(m.name + '_col', 4, 4)
        img.pixels[:] = (col[:3] + [1.0]) * 16
        img.pack()
        tex = m.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = img
        m.node_tree.links.new(tex.outputs['Color'], p.inputs['Base Color'])


def main() -> None:
    args = sys.argv[sys.argv.index('--') + 1:]
    name = args[0]
    no_glass = '--no-glass' in args
    ratio = float(args[args.index('--decimate') + 1]) if '--decimate' in args else 1.0
    sc = bpy.context.scene
    meshes = [o for o in sc.objects if o.type == 'MESH' and o.visible_get() and not o.hide_render]
    made = []
    dg = bpy.context.evaluated_depsgraph_get()
    for ob in meshes:                     # world-space copies with modifiers applied, no parents
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        me.transform(ob.matrix_world)
        if ob.matrix_world.determinant() < 0:
            me.flip_normals()
        no = bpy.data.objects.new(ob.name + '.lp', me)
        sc.collection.objects.link(no)
        made.append(no)
    for o in sc.objects:
        o.select_set(o in made)
    bpy.context.view_layer.objects.active = made[0]
    if len(made) > 1:
        bpy.ops.object.join()
    j = bpy.context.view_layer.objects.active
    if no_glass:
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(j.data)
        names = [s.material.name.lower() if s.material else '' for s in j.material_slots]
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if 'glass' in names[f.material_index]], context='FACES')
        bm.to_mesh(j.data)
        bm.free()
    if ratio < 1.0:
        mod = j.modifiers.new('lighten', 'DECIMATE')
        mod.ratio = ratio
        bpy.ops.object.modifier_apply(modifier=mod.name)
    lo = Vector((1e9, 1e9, 1e9)); hi = -lo
    for v in j.data.vertices:
        lo = Vector(map(min, lo, v.co)); hi = Vector(map(max, hi, v.co))
    j.data.transform(Matrix.Translation((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)))
    j.name = j.data.name = name
    colour_maps([s.material for s in j.material_slots])
    for o in list(sc.objects):            # export only the joined node
        if o != j:
            o.hide_set(True)
    path = B.export(name + '.glb', [j])
    size = hi - lo
    entry = {'name': name, 'file': f'models/blender/{name}.glb', 'triangles': C.tri_count(j),
             'texture': 'source maps (no bake)', 'bytes': os.path.getsize(path), 'nodes': [name],
             'size_m': [round(size.x, 3), round(size.z, 3), round(size.y, 3)], 'made_by': 'libprop.py',
             'frame': 'native scale, centred on x/z, feet on y=0 (three.js)',
             'tags': ['blendkit', 'video22'], 'note': os.path.basename(bpy.data.filepath)}
    B.write_index([entry])
    log(json.dumps(entry))


try:
    main()
except Exception as err:  # noqa: BLE001 - the log is the only place an error can be read
    import traceback
    log('ERROR ' + repr(err) + '\n' + traceback.format_exc())
    raise
