"""Generic set pieces every kit set gets from its take (2026-12-22):

  place_library(T, placements)  the story's static set (src/videos/<video>/placements.ts, written into the take by
                                dump_take.ts): each library GLB at the same place, turn and size the three.js set
                                (engine/kits/blenderset/placements.tsx) gives it, so the people layer's holdout is the
                                same shape as the Blender picture
  people_proxies(T, take)       one unseen stand-in per person (a 1.7 m column at their feet), keyed every frame, so
                                the people throw the sun's shadow on the set; hidden when that person is not in frame
Coordinates are three.js (th.py: everything hangs under the THREE root).
"""
from __future__ import annotations

import bpy

from .th import copies, group, import_glb, native, parent_keep, piece

PROXY_R, PROXY_H = 0.22, 1.7


def _scale(s) -> tuple[float, float, float]:
    return (s, s, s) if isinstance(s, (int, float)) else tuple(s)


def place_library(T: bpy.types.Object, placements: list[dict]) -> dict[str, bpy.types.Object]:
    """every placement as a group named by its id (or name); a GLB imported once and copied after"""
    first: dict[str, list[bpy.types.Object]] = {}
    out: dict[str, bpy.types.Object] = {}
    for i, it in enumerate(placements):
        name = it["name"]
        gid = it.get("id") or f"{name}_{i:02d}"
        g = group(gid, T, tuple(it.get("p", (0, 0, 0))), (0, float(it.get("rotY", 0)), 0), _scale(it.get("s", 1)))
        if name not in first:
            objs = import_glb(name)
            first[name] = objs
        else:
            objs = copies(first[name])
        parent_keep(objs, native(f"{gid}_n", g))
        for o in objs:
            o["bsk_item"] = gid
            if it.get("hero"):
                o["bsk_hero"] = True
        out[gid] = g
    return out


def people_proxies(T: bpy.types.Object, take: dict) -> list[bpy.types.Object]:
    """stand-ins keyed per frame: location at the user's feet, scale by their size, hidden when absent"""
    most = max((len(fr.get("people", [])) for fr in take["frames"]), default=0)
    mat = bpy.data.materials.get("proxy") or bpy.data.materials.new("proxy")
    obs = []
    for i in range(most):
        g = group(f"proxy_{i}", T)
        ob = piece(f"proxy_body_{i}", g, mat, "cyl", (0, 0.5, 0), (PROXY_R, 1.0, PROXY_R), segs=12)
        ob.visible_camera = False
        for k in ("visible_diffuse", "visible_glossy", "visible_transmission", "visible_volume_scatter"):
            setattr(ob, k, False)
        obs.append(g)
    last_shown = [None] * most
    for fr in take["frames"]:
        f, people = fr["f"], fr.get("people", [])
        for i, g in enumerate(obs):
            here = i < len(people)
            if here:
                p, s = people[i]["p"], float(people[i].get("scale", 1))
                g.location = (p[0], p[1], p[2])
                g.scale = (s, PROXY_H * s, s)
                g.keyframe_insert("location", frame=f)
                g.keyframe_insert("scale", frame=f)
            if last_shown[i] != here:
                for o in [g, *g.children]:
                    o.hide_render = not here
                    o.keyframe_insert("hide_render", frame=f)
                last_shown[i] = here
    return obs
