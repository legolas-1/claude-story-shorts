"""Reports what `ricks blenderset check` judges, from inside Blender (bpy), as JSON:

    blender -b <set>.blend -Y -P bsk/inspect_blend.py -- <set folder> <report.json>

Runs the set's look (grade.run) first, as the export does, then reads: the frame range and the camera's keys, every
object (camera-visible, top group, plain box, bevel, size, materials), every material's node graph as the exporter
walks it (from the active output), its metal and roughness, its image sizes, the sun and fill, and the sun's height on
sampled frames with their places.
"""
from __future__ import annotations

import json
import math
import os
import sys

import bpy
from mathutils import Vector

KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if KIT not in sys.path:
    sys.path.insert(0, KIT)

from bsk import config, grade, th  # noqa: E402
from bsk.lines import top_name  # noqa: E402

TEXTURE_NODES = ("TEX_IMAGE", "TEX_NOISE", "TEX_WAVE")
SUN_SAMPLES = 12


def fcurve_frames(id_data) -> list[float]:
    ad = getattr(id_data, "animation_data", None)
    if not ad or not ad.action:
        return []
    act = ad.action
    curves = list(getattr(act, "fcurves", []) or [])
    if not curves and hasattr(act, "layers"):         # Blender 5 layered actions
        curves = [fc for ly in act.layers for st in ly.strips for cb in st.channelbags for fc in cb.fcurves]
    return sorted({kp.co[0] for fc in curves for kp in fc.keyframe_points})


def walk(m: bpy.types.Material) -> dict:
    nt = m.node_tree
    out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output), None)
    seen, stack = {}, []
    if out is not None:
        seen[out.name] = out
        stack = [lk.from_node for k in ("Surface", "Displacement") for lk in out.inputs[k].links]
    while stack:
        n = stack.pop()
        if n.name in seen:
            continue
        seen[n.name] = n
        stack += [lk.from_node for s in n.inputs for lk in s.links]
    nodes = list(seen.values())
    surf = out.inputs["Surface"].links[0].from_node.type if out is not None and out.inputs["Surface"].links else None
    rec = {"nodes": sorted({n.type for n in nodes}), "surface": surf,
           "mix_blends": sorted({n.blend_type for n in nodes if n.type == "MIX" and getattr(n, "data_type", "") == "RGBA"}),
           "math_ops": sorted({n.operation for n in nodes if n.type == "MATH"}),
           "vect_ops": sorted({n.operation for n in nodes if n.type == "VECT_MATH"}),
           "images": [list(n.image.size) for n in nodes if n.type == "TEX_IMAGE" and n.image is not None],
           "textured": any(n.type in TEXTURE_NODES for n in nodes),
           "emission": surf == "EMISSION"}
    p = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None)
    if p is not None:
        rec["metallic"] = socket(p.inputs["Metallic"], "MAXIMUM", "floor")
        rec["roughness"] = socket(p.inputs["Roughness"], "MINIMUM", "cap")
    return rec


def socket(s, op: str, key: str) -> dict:
    """a socket's value, or for a map the limit a Math node (op with a constant) puts on it"""
    if not s.links:
        return {"v": float(s.default_value), "linked": False}
    src = s.links[0].from_node
    rec: dict = {"linked": True}
    if src.type == "MATH" and src.operation == op:
        consts = [float(i.default_value) for i in src.inputs[:2] if not i.links]
        if consts:
            rec[key] = consts[0]
    return rec


def objects(scene) -> list[dict]:
    out = []
    for o in scene.objects:
        if o.type not in ("MESH", "CURVE", "FONT") or o.hide_render:
            continue
        rec = {"name": o.name, "type": o.type, "top": top_name(o), "cam": bool(o.visible_camera),
               "shadow": bool(o.visible_shadow), "dims": [round(float(d), 3) for d in o.dimensions],
               "mats": [s.material.name if s.material else None for s in o.material_slots],
               "bevel": any(md.type == "BEVEL" for md in o.modifiers)}
        if o.type == "MESH":
            rec["box"] = len(o.data.vertices) == 8 and len(o.data.polygons) == 6
        out.append(rec)
    return out


def sun_samples(scene, take_total: int, folder: str) -> list[dict]:
    try:
        places = config.frame_places(config.load_take(folder), config.load_places(folder), config.load_set(folder)["place_key"])
    except config.ConfigError:
        places = [None] * take_total
    sun = next((o for o in scene.objects if o.type == "LIGHT" and o.data.name == "sun"), None)
    if sun is None or take_total < 1:
        return []
    out = []
    for i in range(SUN_SAMPLES):
        f = round(i * (take_total - 1) / max(1, SUN_SAMPLES - 1))
        scene.frame_set(f)
        d = sun.matrix_world.to_quaternion() @ Vector((0, 0, 1))
        out.append({"f": f, "elev": round(math.degrees(math.asin(max(-1, min(1, d.z)))), 1),
                    "place": places[f] if f < len(places) else None})
    scene.frame_set(0)
    return out


def main(folder: str, dst: str) -> None:
    th.use_set(folder)
    scene = bpy.context.scene
    grade.run(folder, scene)
    cam = scene.camera
    keys = fcurve_frames(cam) if cam else []
    used = {m for o in scene.objects for s in o.material_slots if (m := s.material) is not None}
    lights = {nm: {"color": list(bpy.data.lights[nm].color), "energy": float(bpy.data.lights[nm].energy)}
              for nm in ("sun", "fill") if nm in bpy.data.lights}
    report = {"frame_start": scene.frame_start, "frame_end": scene.frame_end, "take_total": scene.get("bsk_take_total"),
              "camera": {"keys": [keys[0], keys[-1]] if keys else None, "keyed_frames": len(keys)},
              "objects": objects(scene),
              "materials": {m.name: walk(m) for m in used if m.node_tree},
              "lights": lights,
              "sun_samples": sun_samples(scene, scene.frame_end - scene.frame_start + 1, folder)}
    with open(dst, "w") as f:
        json.dump(report, f)
    print(f"INSPECT {len(report['objects'])} objects, {len(report['materials'])} materials -> {dst}", flush=True)


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:]
    main(os.path.abspath(argv[0]), argv[1])
