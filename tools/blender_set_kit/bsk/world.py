"""World, light, camera and render settings of a kit set (from video 22's world.py, 2026-12-22), keyed per frame from
the set's data/take.json (dump_take.ts).

Light: one warm low sun with a soft edge, a sky that pales to the horizon with the sun's disc and glow in it, a cool fill
from the lens side without shadows, haze from a thin scatter slab. grade.py then sets the colours and strengths of the
set's look; places.py sets them per place. The sun's DIRECTION is keyed here per frame: the take's sun offset (the
story's SUN_OFF), a place's own `sun_from`, or a set's sun_dirs() (set.py).
"""
from __future__ import annotations

import math

import bpy
from mathutils import Matrix, Vector

from .th import D, P, R3, hex_lin

FPS = 30
# the kit's default sun when neither the take nor the place names one: ~28 degrees up, from behind the lens's left
DEFAULT_SUN = (-7.0, 5.0, 8.0)


def render_settings(scene: bpy.types.Scene, total: int) -> None:
    r = scene.render
    r.engine = "BLENDER_EEVEE"
    r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, 100
    r.fps = FPS
    scene.frame_start, scene.frame_end = 0, total - 1
    r.image_settings.file_format = "PNG"
    r.film_transparent = False
    e = scene.eevee
    e.taa_render_samples = 32
    e.use_raytracing = True            # screen-space reflections on the engine's paint, brass and the clock's rim
    e.ray_tracing_method = "SCREEN"
    try:
        e.ray_tracing_options.resolution_scale = "2"
        e.ray_tracing_options.use_denoise = True
        e.ray_tracing_options.trace_max_roughness = 0.5
    except Exception:  # noqa: BLE001 - option names differ between Blender versions
        pass
    e.use_shadows = True
    e.shadow_ray_count = 2
    e.shadow_step_count = 6
    e.use_fast_gi = True               # horizon scan: ambient occlusion and a little bounce
    try:
        e.fast_gi_method = "GLOBAL_ILLUMINATION"
        e.fast_gi_distance = 4.0
    except Exception:  # noqa: BLE001
        pass
    e.use_volumetric_shadows = False
    e.volumetric_tile_size = "8"
    e.volumetric_samples = 48
    e.use_volume_custom_range = True
    e.volumetric_start = 1.0
    e.volumetric_end = 520.0
    scene.display_settings.display_device = "sRGB"
    for view in ("Khronos PBR Neutral", "AgX", "Filmic", "Standard"):
        try:
            scene.view_settings.view_transform = view
            break
        except TypeError:
            continue
    scene.view_settings.exposure = 0.18
    scene.view_settings.gamma = 1.0


def build_world(scene: bpy.types.Scene, name: str = "sky") -> bpy.types.World:
    """the sky: deep winter blue overhead paling to a hazy horizon, snow-white below it (so the bounce stays light),
    the sun's disc and glow where the sun is (seen by the camera only; the sun lamp does the lighting), and a thin haze"""
    w = bpy.data.worlds.new(name)
    w.use_nodes = True
    scene.world = w
    nt = w.node_tree
    nt.nodes.clear()
    N = nt.nodes.new
    L = nt.links.new
    out = N("ShaderNodeOutputWorld")
    bg = N("ShaderNodeBackground")
    tc = N("ShaderNodeTexCoord")
    nrm = N("ShaderNodeVectorMath"); nrm.operation = "NORMALIZE"
    L(tc.outputs["Generated"], nrm.inputs[0])
    sep = N("ShaderNodeSeparateXYZ")
    L(nrm.outputs[0], sep.inputs[0])
    # height in the sky -> horizon to zenith
    up = N("ShaderNodeMapRange"); up.inputs["From Min"].default_value = 0.0; up.inputs["From Max"].default_value = 1.0
    L(sep.outputs["Z"], up.inputs["Value"])
    pw = N("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 0.42
    L(up.outputs["Result"], pw.inputs[0])
    ramp = N("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].position = 0.0; cr.elements[0].color = (*hex_lin("#e4eefa"), 1.0)
    cr.elements[1].position = 1.0; cr.elements[1].color = (*hex_lin("#3d8ad8"), 1.0)
    mid = cr.elements.new(0.4); mid.color = (*hex_lin("#8cc0ee"), 1.0)
    L(pw.outputs[0], ramp.inputs["Fac"])
    # below the horizon: snow light
    below = N("ShaderNodeMapRange"); below.inputs["From Min"].default_value = -0.12; below.inputs["From Max"].default_value = 0.0
    L(sep.outputs["Z"], below.inputs["Value"])
    sky = N("ShaderNodeMix"); sky.data_type = "RGBA"
    sky.inputs[6].default_value = (*hex_lin("#dfe8f4"), 1.0)
    L(below.outputs["Result"], sky.inputs[0])
    L(ramp.outputs["Color"], sky.inputs[7])
    # the sun in the sky (camera rays only)
    sun = N("ShaderNodeCombineXYZ"); sun.name = "SunDir"
    dot = N("ShaderNodeVectorMath"); dot.operation = "DOT_PRODUCT"
    L(nrm.outputs[0], dot.inputs[0]); L(sun.outputs[0], dot.inputs[1])
    clamp = N("ShaderNodeMath"); clamp.operation = "MAXIMUM"; clamp.inputs[1].default_value = 0.0
    L(dot.outputs["Value"], clamp.inputs[0])
    glow_terms = []
    for power, gain in ((9.0, 0.12), (90.0, 0.3), (1400.0, 1.4), (40000.0, 60.0)):   # wide warm halo .. the disc
        pn = N("ShaderNodeMath"); pn.operation = "POWER"; pn.inputs[1].default_value = power
        L(clamp.outputs[0], pn.inputs[0])
        gn = N("ShaderNodeMath"); gn.operation = "MULTIPLY"; gn.inputs[1].default_value = gain
        L(pn.outputs[0], gn.inputs[0])
        glow_terms.append(gn)
    acc = glow_terms[0]
    for g in glow_terms[1:]:
        a = N("ShaderNodeMath"); a.operation = "ADD"
        L(acc.outputs[0], a.inputs[0]); L(g.outputs[0], a.inputs[1])
        acc = a
    lp = N("ShaderNodeLightPath")
    cam_only = N("ShaderNodeMath"); cam_only.operation = "MULTIPLY"
    L(acc.outputs[0], cam_only.inputs[0]); L(lp.outputs["Is Camera Ray"], cam_only.inputs[1])
    glow = N("ShaderNodeMix"); glow.data_type = "RGBA"; glow.blend_type = "ADD"; glow.name = "SunGlow"
    glow.inputs[7].default_value = (*hex_lin("#ffd9a0"), 1.0)
    L(cam_only.outputs[0], glow.inputs[0])
    L(sky.outputs[2], glow.inputs[6])
    glow.clamp_factor = False
    L(glow.outputs[2], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.0
    L(bg.outputs[0], out.inputs["Surface"])
    try:
        w.sun_threshold = 0.0          # no second sun pulled out of the sky picture
    except Exception:  # noqa: BLE001
        pass
    return w


def build_haze(scene: bpy.types.Scene) -> bpy.types.Object:
    """the valley's haze: a thin scatter in a low slab of air over the valley floor (Eevee blocks the sun with a world
    volume, so the haze is a box the sun shines into from above). Far ridges and peaks pale toward the sky."""
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    me = bpy.data.meshes.new("haze_box")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("Haze", me)
    scene.collection.objects.link(ob)
    ob.location = (30.0, 0.0, 44.0)
    ob.scale = (1500.0, 1500.0, 90.0)
    m = bpy.data.materials.new("haze")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    vol = nt.nodes.new("ShaderNodeVolumeScatter")
    vol.inputs["Color"].default_value = (*hex_lin("#e6f1ff"), 1.0)
    vol.inputs["Density"].default_value = 0.0005
    vol.inputs["Anisotropy"].default_value = 0.4
    nt.links.new(vol.outputs[0], out.inputs["Volume"])
    me.materials.append(m)
    ob.visible_shadow = False
    return ob


def build_lights(scene: bpy.types.Scene) -> dict[str, bpy.types.Object]:
    sd = bpy.data.lights.new("sun", "SUN")
    sd.energy = 4.8
    sd.color = hex_lin("#ffc98c")
    sd.angle = math.radians(3.2)
    sd.use_shadow = True
    try:
        sd.use_shadow_jitter = True
        sd.shadow_jitter_overblur = 12
        sd.shadow_filter_radius = 2.0
        sd.shadow_maximum_resolution = 0.004
    except Exception:  # noqa: BLE001
        pass
    sun = bpy.data.objects.new("Sun", sd)
    scene.collection.objects.link(sun)
    fd = bpy.data.lights.new("fill", "SUN")
    fd.energy = 0.65
    fd.color = hex_lin("#fff0dc")
    fd.angle = math.radians(40)
    fd.use_shadow = False
    fd.specular_factor = 0.15
    fill = bpy.data.objects.new("Fill", fd)
    scene.collection.objects.link(fill)
    return {"sun": sun, "fill": fill}


def build_camera(scene: bpy.types.Scene) -> bpy.types.Object:
    cd = bpy.data.cameras.new("cam")
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 24.0
    cd.clip_start, cd.clip_end = 0.05, 1500.0
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = 2.0
    cam = bpy.data.objects.new("Camera", cd)
    cam.rotation_mode = "QUATERNION"
    scene.collection.objects.link(cam)
    scene.camera = cam
    return cam


def aim(ob: bpy.types.Object, toward_light: Vector) -> None:
    """a sun lamp shines along its -z: turn it so the light comes from `toward_light`"""
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = (-toward_light.normalized()).to_track_quat("-Z", "Y")


def default_sun_dirs(take: dict, places_per_frame: list, places: dict) -> list[Vector]:
    """the direction toward the sun per frame (Blender): the place's sun_from, else the frame's own sun (the take's
    SUN_OFF), else DEFAULT_SUN"""
    out = []
    for fr, pl in zip(take["frames"], places_per_frame):
        own = (places["places"].get(pl) or {}).get("sun_from")
        out.append(D(tuple(own or fr.get("sun") or DEFAULT_SUN)).normalized())
    return out


def default_fill_dirs(take: dict) -> list[Vector]:
    """toward the fill per frame: from the take's fillFrom point to what the lens looks at, else from the lens side
    (a little raised), so the shadow side the camera sees is lit cool and readable"""
    out = []
    for fr in take["frames"]:
        c = fr["cam"]
        p, l = Vector(c.get("p", (0, 1.6, 8))), Vector(c.get("l", (0, 1.2, 0)))
        src = Vector(fr["fillFrom"]) if fr.get("fillFrom") else p + Vector((0, 0.4 * max(1.0, (p - l).length), 0))
        d = P(tuple(src)) - P(tuple(l))
        out.append(d.normalized() if d.length > 1e-6 else Vector((0, -1, 0.5)).normalized())
    return out


def key_camera_and_light(scene: bpy.types.Scene, take: dict, cam: bpy.types.Object, lights: dict[str, bpy.types.Object],
                         sun_dirs: list[Vector], fill_dirs: list[Vector], sky_dirs: list[Vector] | None = None) -> int:
    """camera (matrix, lens, focus, f-stop), sun and fill directions and the sky's sun disc, keyed on every frame of
    the take. Returns the number of frames keyed."""
    world = scene.world
    sun_node = world.node_tree.nodes["SunDir"]
    sky_dirs = sky_dirs or sun_dirs
    prev_q = None
    for fr, sun_dir, sky_dir, fill_dir in zip(take["frames"], sun_dirs, sky_dirs, fill_dirs):
        f = fr["f"]
        c = fr["cam"]
        m3 = Matrix([c["m"][0:4], c["m"][4:8], c["m"][8:12], c["m"][12:16]]).transposed()   # three stores columns
        loc, rot, _ = (R3 @ m3).decompose()
        if prev_q is not None and rot.dot(prev_q) < 0:
            rot.negate()
        prev_q = rot.copy()
        cam.location = loc
        cam.rotation_quaternion = rot
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_quaternion", frame=f)
        cam.data.lens = 12.0 / math.tan(math.radians(c["fov"]) / 2)
        cam.data.keyframe_insert("lens", frame=f)
        cam.data.dof.focus_distance = c["focus"]
        cam.data.dof.keyframe_insert("focus_distance", frame=f)
        # the lens opens up on the close-ups (the engine's dof: 5 on a close face, 1.2-1.6 on the wides)
        cam.data.dof.aperture_fstop = max(1.4, min(8.0, 6.5 / max(0.6, c["dof"])))
        cam.data.dof.keyframe_insert("aperture_fstop", frame=f)
        aim(lights["sun"], sun_dir)
        lights["sun"].keyframe_insert("rotation_quaternion", frame=f)
        for i, k in enumerate("XYZ"):
            sun_node.inputs[k].default_value = sky_dir[i]
            sun_node.inputs[k].keyframe_insert("default_value", frame=f)
        aim(lights["fill"], fill_dir)
        lights["fill"].keyframe_insert("rotation_quaternion", frame=f)
    return len(take["frames"])
