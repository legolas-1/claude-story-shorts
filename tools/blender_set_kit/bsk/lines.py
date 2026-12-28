"""Which set objects carry the ink line (from video 22's lines.py usage rules, 2026-12-22).

The three.js renderer draws the line in screen space from each object's Line Art use (dump.py: `lineart.usage`
INCLUDE = a line, else none), so the kit only marks the objects; no Line Art object is built. set.json "ink":
  groups          top groups under THREE whose parts carry a line (story props, the near set)
  occlude         name prefixes that only hide lines (snow sheets lying on lined things)
  no_line_parts   part name prefixes inside a lined group that get no line of their own (glass, wires, rails)
  hulled          name prefixes drawn with the renderer's solid round outline (line flag 2, video 22's clock case)
Thin parts (ropes, cords, rivets: second-largest size under THIN_M) never get a line of their own: a line on both
sides of a 2 cm rope reads as one black stroke. People are not in the .blend; their shadow stand-ins get no line.
Meshy and scanned props: keep them out of `groups` (their painted texture already reads as an edge, kit-docs 39).
"""
from __future__ import annotations

import bpy
from mathutils import Vector

THIN_M = 0.03
THIN_BEVEL_M = 0.02
GEOMETRY = ("MESH", "CURVE", "FONT", "SURFACE", "META")


def top_name(o: bpy.types.Object, root: str = "THREE") -> str:
    t = o
    while t.parent is not None and t.parent.name != root:
        t = t.parent
    return t.name


def is_thin(o: bpy.types.Object) -> bool:
    k = max(o.matrix_world.to_scale())
    if o.type == "CURVE" and 0 < o.data.bevel_depth * k < THIN_BEVEL_M and o.data.extrude == 0:
        return True
    cs = [o.matrix_world @ Vector(c) for c in o.bound_box]
    ext = sorted(max(c[i] for c in cs) - min(c[i] for c in cs) for i in range(3))
    return ext[1] < THIN_M


def usage(o: bpy.types.Object, ink: dict) -> str:
    top = top_name(o)
    occlude = tuple(ink.get("occlude", []))
    if occlude and (o.name.startswith(occlude) or top.startswith(occlude)):
        return "OCCLUSION_ONLY"
    if top.startswith("proxy_") or o.name.startswith("ink_"):
        return "EXCLUDE"
    groups = tuple(ink.get("groups", []))
    if groups and top.startswith(groups):
        parts = tuple(ink.get("no_line_parts", [])) + tuple(ink.get("hulled", []))
        if (parts and o.name.startswith(parts)) or is_thin(o):
            return "OCCLUSION_ONLY"
        return "INCLUDE"
    return "EXCLUDE"


def mark(scene: bpy.types.Scene, ink: dict) -> dict:
    """set every object's Line Art use; returns the counts"""
    counts = {"INCLUDE": 0, "OCCLUSION_ONLY": 0, "EXCLUDE": 0}
    bpy.context.view_layer.update()
    for o in scene.objects:
        if o.type not in GEOMETRY:
            continue
        u = usage(o, ink)
        o.lineart.usage = u
        counts[u] += 1
    return counts
