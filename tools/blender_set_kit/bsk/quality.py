"""The kit's quality pass on a built set (set.json "quality": true, the default), 2026-12-22, the user's asks:
"objects of highest quality, metals shine, bright colours".

  metal   a material named for a metal (checks.METAL_RE: metal, brass, iron, steel, chrome, gold ...) gets metallic 1
          and roughness at most 0.32 (B67); a map on either socket is kept and limited by a Math node (MAXIMUM 0.9 /
          MINIMUM 0.32) the exporter translates. Rust, patina and set.json metal_exempt are left as they are.
  paint   a material named paint, lacquer, enamel, gloss or car body gets a clear coat (three.js reads Coat Weight)
  bevel   a camera-visible plain box (8 corners) with no bevel gets one (1.5 % of its smallest side, at most 2 cm),
          so its edges catch the light
The renderer's web/enhance.js adds its looks on top in kit mode (`kit=1`: wood grain, stone bump, coat, metal shine).
"""
from __future__ import annotations

import re

import bpy

from .checks import is_metal

PAINT_RE = re.compile(r"(paint|lacquer|enamel|gloss|car_?body)", re.I)
METAL_FLOOR, ROUGH_CAP = 0.9, 0.32
COAT, COAT_ROUGH = 0.6, 0.06


def _principled(m: bpy.types.Material):
    if not m.node_tree:
        return None
    return next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)


def _limit(m: bpy.types.Material, sock, op: str, value: float, name: str) -> None:
    """a Math node (op, value) between the socket and the map that drives it, made once"""
    nt = m.node_tree
    if nt.nodes.get(name) is not None:
        return
    src = sock.links[0].from_socket
    n = nt.nodes.new("ShaderNodeMath")
    n.name, n.operation = name, op
    n.inputs[1].default_value = value
    nt.links.new(src, n.inputs[0])
    nt.links.new(n.outputs[0], sock)


def shine_metal(m: bpy.types.Material) -> bool:
    p = _principled(m)
    if p is None:
        return False
    met, rough = p.inputs["Metallic"], p.inputs["Roughness"]
    if met.is_linked:
        _limit(m, met, "MAXIMUM", METAL_FLOOR, "BSK_MetalFloor")
    else:
        met.default_value = 1.0
    if rough.is_linked:
        _limit(m, rough, "MINIMUM", ROUGH_CAP, "BSK_RoughCap")
    else:
        rough.default_value = min(rough.default_value, ROUGH_CAP)
    return True


def coat_paint(m: bpy.types.Material) -> bool:
    p = _principled(m)
    if p is None or "Coat Weight" not in p.inputs:
        return False
    if p.inputs["Coat Weight"].default_value < COAT:
        p.inputs["Coat Weight"].default_value = COAT
        p.inputs["Coat Roughness"].default_value = COAT_ROUGH
    return True


def is_plain_box(o: bpy.types.Object) -> bool:
    return (o.type == "MESH" and len(o.data.vertices) == 8 and len(o.data.polygons) == 6
            and not any(md.type == "BEVEL" for md in o.modifiers))


def bevel_boxes(scene: bpy.types.Scene) -> int:
    n = 0
    for o in scene.objects:
        if not o.visible_camera or not is_plain_box(o):
            continue
        dims = [d for d in o.dimensions if d > 1e-4]
        if not dims:
            continue
        md = o.modifiers.new("bevel", "BEVEL")
        # the modifier works in the mesh's own size: divide by the object's scale
        md.width = min(0.015 * min(dims), 0.02) / max(1e-6, max(abs(s) for s in o.scale))
        md.segments = 2
        md.limit_method = "ANGLE"
        n += 1
    return n


def apply(scene: bpy.types.Scene, cfg: dict) -> dict:
    exempt = cfg.get("metal_exempt", [])
    counts = {"metal": 0, "paint": 0, "bevel": 0}
    for m in bpy.data.materials:
        if m.library is not None:
            continue
        if is_metal(m.name, exempt) and shine_metal(m):
            counts["metal"] += 1
        elif PAINT_RE.search(m.name) and coat_paint(m):
            counts["paint"] += 1
    counts["bevel"] = bevel_boxes(scene)
    return counts
