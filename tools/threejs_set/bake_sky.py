"""Renders a set's world (sky, clouds, sun glow) to two equirectangular EXRs for three.js, once per look:
    sky_camera.exr  the sky as the lens sees it (scene.background)
    sky_light.exr   the sky as it lights the set: grade.py's AmbientSplit sends every non-camera ray a greyer,
                    1.15x sky (scene.environment)
    blender -b <set>.blend -Y [-P <set>/scene/grade.py] -P bake_sky.py -- <out dir> [width]
The camera sits at the world origin looking along +X (Blender), up +Z: three.js's equirect layout. No objects, no
world volume (the haze is added in three.js). Linear radiance (EXR ignores the view transform).
"""
import math
import os
import sys

import bpy

args = sys.argv[sys.argv.index("--") + 1:]
out = args[0]
W = int(args[1]) if len(args) > 1 else 4096
sc = bpy.context.scene
for o in sc.objects:
    o.hide_render = True
cd = bpy.data.cameras.new("pano")
cd.type = "PANO"
try:
    cd.panorama_type = "EQUIRECTANGULAR"
except AttributeError:
    cd.cycles.panorama_type = "EQUIRECTANGULAR"
cam = bpy.data.objects.new("pano", cd)
sc.collection.objects.link(cam)
cam.location = (0, 0, 0)
cam.rotation_euler = (math.radians(90), 0, math.radians(-90))
sc.camera = cam
nt = sc.world.node_tree
wout = next(n for n in nt.nodes if n.type == "OUTPUT_WORLD")
for l in list(wout.inputs["Volume"].links):
    nt.links.remove(l)
r = sc.render
r.engine = "CYCLES"
sc.cycles.samples = 16
sc.cycles.use_denoising = False
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"; prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type != "CPU"
    sc.cycles.device = "GPU"
except Exception as e:  # noqa: BLE001
    print("GPU not set", e)
r.resolution_x, r.resolution_y, r.resolution_percentage = W, W // 2, 100
r.film_transparent = False
r.image_settings.file_format = "OPEN_EXR"
r.image_settings.color_depth = "16"
r.image_settings.exr_codec = "ZIP"
os.makedirs(out, exist_ok=True)
r.filepath = os.path.join(out, "sky_camera.exr")
bpy.ops.render.render(write_still=True)
mix = nt.nodes.get("AmbientSplit")
if mix is not None:
    for l in list(mix.inputs[0].links):
        nt.links.remove(l)
    mix.inputs[0].default_value = 0.0     # every ray now sees the lighting version
glow = nt.nodes.get("SunGlow")
if glow is not None:
    for l in list(glow.inputs[0].links):
        nt.links.remove(l)
    glow.inputs[0].default_value = 0.0    # the sun's disc and glow are for the lens only
r.resolution_x, r.resolution_y = 1024, 512
r.filepath = os.path.join(out, "sky_light.exr")
bpy.ops.render.render(write_still=True)
print("SKY done", flush=True)
