"""harbour21_preview.py: Blender (headless) renders of GLBs for a quick look; harbour21.py builds the contact sheet.

    blender -b --factory-startup -P tools/glb/harbour21_preview.py -- <out_dir> <views> name=path.glb [name=path.glb ...]

views: comma list of '34' (orthographic 3/4 from front-right-above, glTF +x is the model's front), 'side' (from +z),
'front' (from +x), 'back' (from -x), 'top', 'stern34' (3/4 from behind), 'low' (3/4 from below). Flat studio light: EEVEE, a bright grey world (0.8) plus one soft sun (0.6), so a face shows about its own colour.
Writes <out_dir>/<name>_<view>.png at 640 x 480. The GLBs are only read (the glTF importer), nothing in them runs."""
import math
import os
import sys

import bpy
from mathutils import Vector

W, H = 640, 480
# glTF y-up (x, y, z) arrives in Blender as (x, -z, y)
VIEWS = {'34': (1.0, -1.0, 0.75), 'side': (0.0, -1.0, 0.0), 'front': (1.0, 0.0, 0.0), 'top': (0.0, -0.0001, 1.0),
         'back': (-1.0, 0.0, 0.0), 'stern34': (-1.0, -1.0, 0.75), 'low': (1.0, -1.0, -0.4)}


def reset() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try:
            sc.render.engine = eng
            break
        except TypeError:
            continue
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'Standard'
    world = bpy.data.worlds.new('w')
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.8, 0.8, 0.82, 1)
    bg.inputs[1].default_value = 1.0
    sc.world = world
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 0.6
    sun.data.angle = math.radians(30)
    sun.rotation_euler = (math.radians(50), 0, math.radians(35))
    sc.collection.objects.link(sun)


def bounds() -> tuple[Vector, Vector]:
    lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
    for ob in bpy.context.scene.objects:
        if ob.type != 'MESH':
            continue
        for c in ob.bound_box:
            w = ob.matrix_world @ Vector(c)
            lo, hi = Vector(map(min, lo, w)), Vector(map(max, hi, w))
    return lo, hi


def render(name: str, path: str, out_dir: str, views: list[str]) -> None:
    reset()
    bpy.ops.import_scene.gltf(filepath=path)
    lo, hi = bounds()
    ctr, size = (lo + hi) / 2, (hi - lo).length
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.type = 'ORTHO'
    cam.data.clip_end = size * 10
    bpy.context.scene.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    corners = [Vector((x, y, z)) for x in (lo.x, hi.x) for y in (lo.y, hi.y) for z in (lo.z, hi.z)]
    for v in views:
        d = Vector(VIEWS[v]).normalized()
        cam.location = ctr + d * size * 2
        rot = (-d).to_track_quat('-Z', 'Y')
        cam.rotation_euler = rot.to_euler()
        right, up = rot @ Vector((1, 0, 0)), rot @ Vector((0, 1, 0))
        w = max(c.dot(right) for c in corners) - min(c.dot(right) for c in corners)
        h = max(c.dot(up) for c in corners) - min(c.dot(up) for c in corners)
        cam.data.ortho_scale = max(w, h * W / H) * 1.08
        bpy.context.scene.render.filepath = os.path.join(out_dir, f'{name}_{v}.png')
        bpy.ops.render.render(write_still=True)


def main() -> None:
    argv = sys.argv[sys.argv.index('--') + 1:]
    out_dir, views = argv[0], argv[1].split(',')
    os.makedirs(out_dir, exist_ok=True)
    for a in argv[2:]:
        name, path = a.split('=', 1)
        render(name, path, out_dir, views)


main()
