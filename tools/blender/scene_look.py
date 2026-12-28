"""Render look for the Blender-built videos (v20 on): EEVEE settings, the painted-sky world with a sun disc and glow,
the sun rig per beat, cameras, compositor (light bloom, saturation trim, soft vignette) and JPEG stills.

Grade targets (doc 27): Standard view transform so a white head reaches near white, mean saturation 0.35-0.45, at least
20 % neutral pixels, loud colour 10 % or less. Blur (doc 28): light depth of field only, the focus on the speaker.
"""
from __future__ import annotations

import math
import os
import sys
import time

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import mats as M  # noqa: E402
from mathutils import Vector  # noqa: E402

RES = (1080, 1920)
SAMPLES = 48


def setup_render(samples: int = SAMPLES) -> None:
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    ee = sc.eevee
    ee.taa_render_samples = samples
    ee.use_shadows = True
    ee.shadow_ray_count = 2
    ee.shadow_step_count = 8
    ee.shadow_resolution_scale = 1.0
    ee.use_raytracing = True
    ee.ray_tracing_method = 'SCREEN'
    ee.use_fast_gi = True
    ee.fast_gi_method = 'GLOBAL_ILLUMINATION'
    ee.fast_gi_distance = 1.2
    ee.fast_gi_ray_count = 4
    ee.fast_gi_step_count = 8
    ee.bokeh_max_size = 24.0
    sc.render.resolution_x, sc.render.resolution_y = RES
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = False
    sc.render.filter_size = 1.2
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.view_settings.exposure = 0.0
    sc.view_settings.gamma = 1.0
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 90
    sc.render.use_compositing = True
    compositor()


def compositor(bloom=0.08, sat=0.94, vignette=0.16) -> None:
    sc = bpy.context.scene
    ng = bpy.data.node_groups.get('v20_comp') or bpy.data.node_groups.new('v20_comp', 'CompositorNodeTree')
    ng.nodes.clear()
    if not ng.interface.items_tree:
        ng.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    rl = ng.nodes.new('CompositorNodeRLayers')
    gl = ng.nodes.new('CompositorNodeGlare')
    gl.name = 'bloom'
    gl.inputs['Type'].default_value = 'Bloom'
    gl.inputs['Threshold'].default_value = 0.92
    gl.inputs['Strength'].default_value = bloom
    gl.inputs['Size'].default_value = 0.5
    ng.links.new(rl.outputs['Image'], gl.inputs['Image'])
    hs = ng.nodes.new('CompositorNodeHueSat')
    hs.name = 'grade_sat'
    hs.inputs['Saturation'].default_value = sat
    ng.links.new(gl.outputs['Image'], hs.inputs['Image'])
    # vignette: a soft ellipse, the corners darkened by `vignette`
    el = ng.nodes.new('CompositorNodeEllipseMask')
    el.inputs['Size'].default_value = (0.95, 0.85)
    bl = ng.nodes.new('CompositorNodeBlur')
    bl.inputs['Size'].default_value = (300, 300)
    ng.links.new(el.outputs['Mask'], bl.inputs['Image'])
    mr = ng.nodes.new('ShaderNodeMapRange')
    mr.name = 'vignette'
    mr.inputs['To Min'].default_value = 1.0 - vignette
    mr.inputs['To Max'].default_value = 1.0
    ng.links.new(bl.outputs['Image'], mr.inputs['Value'])
    mx = ng.nodes.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    mx.blend_type = 'MULTIPLY'
    mx.inputs[0].default_value = 1.0
    ng.links.new(hs.outputs['Image'], mx.inputs[6])
    ng.links.new(mr.outputs[0], mx.inputs[7])
    out = ng.nodes.new('NodeGroupOutput')
    ng.links.new(mx.outputs[2], out.inputs[0])
    sc.compositing_node_group = ng


# ---------------------------------------------------------------- world
def day_world(sky_path: str | None = None):
    """Camera rays see the painted sky plus the sun disc and glow; everything else is lit by a soft sky / ground
    gradient (cool from above, warm grey bounce from below)."""
    import sky as S
    path = sky_path or S.SKY_PATH
    if not os.path.isfile(path):
        S.paint(path)
    w = bpy.data.worlds.get('v20_day') or bpy.data.worlds.new('v20_day')
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    N = M.N
    tc = N(nt, 'ShaderNodeTexCoord')
    gen = N(nt, 'ShaderNodeVectorMath', {0: tc.outputs['Generated']}, operation='NORMALIZE').outputs[0]
    mp = N(nt, 'ShaderNodeMapping', {'Vector': gen}, name='sky_rot')
    env = N(nt, 'ShaderNodeTexEnvironment', {'Vector': mp.outputs[0]}, name='sky_tex')
    env.image = bpy.data.images.load(path, check_existing=True)
    sun = N(nt, 'ShaderNodeCombineXYZ', {0: 0.0, 1: 0.6, 2: 0.6}, name='sun_dir')
    sdir = N(nt, 'ShaderNodeVectorMath', {0: sun.outputs[0]}, operation='NORMALIZE').outputs[0]
    dot = N(nt, 'ShaderNodeVectorMath', {0: gen, 1: sdir}, operation='DOT_PRODUCT').outputs['Value']
    d0 = M.math_op(nt, 'MAXIMUM', dot, 0.0)
    disc = M.smooth(nt, dot, math.cos(math.radians(1.7)), math.cos(math.radians(1.2)))
    g1 = M.math_op(nt, 'POWER', d0, 900.0)
    g2 = M.math_op(nt, 'POWER', d0, 60.0)
    g3 = M.math_op(nt, 'POWER', d0, 9.0)
    glow_amt = N(nt, 'ShaderNodeValue', name='glow')
    glow_amt.outputs[0].default_value = 1.0
    glow = M.math_op(nt, 'ADD', M.math_op(nt, 'MULTIPLY', g1, 0.9),
                     M.math_op(nt, 'ADD', M.math_op(nt, 'MULTIPLY', g2, 0.45), M.math_op(nt, 'MULTIPLY', g3, 0.16)))
    glow = M.math_op(nt, 'MULTIPLY', glow, glow_amt.outputs[0])
    gcol = M.mix_col(nt, 1.0, (0, 0, 0, 1), M.rgba('#fff1d2'))
    glow_c = M.mix_col(nt, 1.0, gcol, N(nt, 'ShaderNodeCombineColor', {0: glow, 1: glow, 2: glow}).outputs[0],
                       'MULTIPLY')
    sky_c = M.mix_col(nt, 1.0, env.outputs['Color'], glow_c, 'ADD')
    disc_s = M.math_op(nt, 'MULTIPLY', disc, M.math_op(nt, 'MULTIPLY', glow_amt.outputs[0], 3.0))
    sky_c = M.mix_col(nt, disc_s, sky_c, M.rgba('#fffaf0'))
    tint = N(nt, 'ShaderNodeRGB', name='sky_tint')
    tint.outputs[0].default_value = (1, 1, 1, 1)
    sky_c = M.mix_col(nt, 1.0, sky_c, tint.outputs[0], 'MULTIPLY')
    cam_bg = N(nt, 'ShaderNodeBackground', {'Color': sky_c, 'Strength': 1.0})
    # light: sky gradient
    _, _, z = M.sep(nt, gen)
    up = M.smooth(nt, z, -0.3, 0.5)
    amb_sky = N(nt, 'ShaderNodeRGB', name='amb_sky')
    amb_sky.outputs[0].default_value = M.rgba('#8fb0d8')
    amb_gnd = N(nt, 'ShaderNodeRGB', name='amb_ground')
    amb_gnd.outputs[0].default_value = M.rgba('#9a8f7c')
    amb_c = M.mix_col(nt, up, amb_gnd.outputs[0], amb_sky.outputs[0])
    amb_s = N(nt, 'ShaderNodeValue', name='amb_strength')
    amb_s.outputs[0].default_value = 0.85
    amb_bg = N(nt, 'ShaderNodeBackground', {'Color': amb_c, 'Strength': amb_s.outputs[0]})
    lp = N(nt, 'ShaderNodeLightPath')
    ms = N(nt, 'ShaderNodeMixShader', {0: lp.outputs['Is Camera Ray'], 1: amb_bg.outputs[0], 2: cam_bg.outputs[0]})
    out = N(nt, 'ShaderNodeOutputWorld')
    nt.links.new(ms.outputs[0], out.inputs['Surface'])
    return w


def night_world():
    """The court room at night: a dark blue night outside the windows, a very low cool ambient."""
    w = bpy.data.worlds.get('v20_night') or bpy.data.worlds.new('v20_night')
    w.use_fake_user = True
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    bg = M.N(nt, 'ShaderNodeBackground', {'Color': M.rgba('#2a3a5c'), 'Strength': 0.6})
    out = M.N(nt, 'ShaderNodeOutputWorld')
    nt.links.new(bg.outputs[0], out.inputs['Surface'])
    return w


def dir_from(az_deg: float, el_deg: float) -> Vector:
    """Unit vector toward azimuth az (0 = +Y, 90 = +X) and elevation el."""
    a, e = math.radians(az_deg), math.radians(el_deg)
    return Vector((math.cos(e) * math.sin(a), math.cos(e) * math.cos(a), math.sin(e)))


def sun_rig(heading: float, key_off=-112.0, key_el=42.0, glow_off=-24.0, glow_el=27.0, strength=3.3,
            color='#fff0d8', amb=0.85, sky_rot=0.0, glow=1.0, angle=2.2):
    """Key sun from the camera's left (key_off degrees from the view heading) and the sun's glow painted in the sky
    at the frame's upper left (glow_off), both 'from the left' so the picture reads as one sun."""
    sc = bpy.context.scene
    sun = bpy.data.objects.get('sun_key')
    if sun is None:
        ld = bpy.data.lights.new('sun_key', 'SUN')
        sun = bpy.data.objects.new('sun_key', ld)
        C.coll('lights').objects.link(sun)
    sun.data.energy = strength
    sun.data.color = M.rgba(color)[:3]
    sun.data.angle = math.radians(angle)
    d = dir_from(heading + key_off, key_el)
    sun.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    w = sc.world
    if w and 'sun_dir' in w.node_tree.nodes:
        g = dir_from(heading + glow_off, glow_el)
        nd = w.node_tree.nodes['sun_dir']
        for i in range(3):
            nd.inputs[i].default_value = g[i]
        w.node_tree.nodes['amb_strength'].outputs[0].default_value = amb
        w.node_tree.nodes['sky_rot'].inputs['Rotation'].default_value = (0, 0, math.radians(sky_rot))
        w.node_tree.nodes['glow'].outputs[0].default_value = glow
    return sun


def camera(name: str, loc, target, lens=35.0, focus=None, fstop=5.6, shift_y=0.0):
    cd = bpy.data.cameras.get(name) or bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_fit = 'VERTICAL'
    cd.sensor_height = 36.0
    cd.clip_start = 0.05
    cd.clip_end = 3000.0
    cd.shift_y = shift_y
    cam = bpy.data.objects.get(name) or bpy.data.objects.new(name, cd)
    if not cam.users_collection:
        C.coll('cameras').objects.link(cam)
    cam.location = Vector(loc)
    C.look_at(cam, target)
    cd.dof.use_dof = focus is not None
    if focus is not None:
        if isinstance(focus, bpy.types.Object):
            cd.dof.focus_object = focus
        else:
            cd.dof.focus_distance = float(focus)
        cd.dof.aperture_fstop = fstop
    bpy.context.scene.camera = cam
    return cam


def ground_plane(size=60.0):
    me = bpy.data.meshes.new('lineup_ground')
    v, f = C.grid(1, 1, size, size)
    me.from_pydata(v, [], f)
    ob = bpy.data.objects.new('lineup_ground', me)
    C.coll('ground').objects.link(ob)
    me.materials.append(M.ground('lineup_earth', '#8a7a63', '#76804f', 0.4, 0.3))
    return ob


def render(path: str) -> float:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    sc = bpy.context.scene
    sc.render.filepath = path
    t = time.time()
    bpy.ops.render.render(write_still=True)
    dt = time.time() - t
    print(f'RENDER {os.path.basename(path)} {dt:.1f}s')
    return dt
