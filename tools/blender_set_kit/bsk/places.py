"""The light of every place (from video 22's places.py, 2026-12-22), read from the set's places.json.

tools/threejs_set/dump.py imports the set folder's places.py (a shim: `lens_places, apply = bind(folder)`) and calls
apply(place) before it reads each frame's sun, fill, sky light and lamps. Every value is relative to the look's base
light (grade.py), so a look change carries through every place:

  sun / fill   [colour or null = the look's, x the look's strength]
  amb          x the sky light the set gets
  sky          [horizon, mid] colours of the sky ramp, or null = the look's
  lights_on    point / spot lights (light data names) lit only in this place; every place's lights are off elsewhere

The sun's DIRECTION is keyed in the .blend (world.key_camera_and_light, a place's sun_from).
"""
from __future__ import annotations

from typing import Callable

import bpy

from .config import frame_places, load_places, load_set, load_take
from .th import hex_lin


def _ramp() -> list:
    nt = bpy.context.scene.world.node_tree
    ramp = next(n for n in nt.nodes if n.type == "VALTORGB")
    return sorted(ramp.color_ramp.elements, key=lambda e: e.position)


def _ambient():
    return bpy.context.scene.world.node_tree.nodes.get("AmbientHSV")


def bind(folder: str) -> tuple[Callable[[], list], Callable[[str | None], None]]:
    """(lens_places, apply) for the set in `folder`, the interface dump.py expects"""
    places = load_places(folder)
    cfg = load_set(folder)
    switched = sorted({n for p in places["places"].values() for n in p["lights_on"]})
    base: dict = {}

    def remember() -> None:
        """the base light as grade.py left it (read once, before the first place is set)"""
        if base:
            return
        for nm in ("sun", "fill"):
            ld = bpy.data.lights[nm]
            base[nm] = (tuple(ld.color), ld.energy)
        els = _ramp()
        base["sky"] = (tuple(els[0].color), tuple(els[1].color))
        amb = _ambient()
        base["amb"] = amb.inputs["Value"].default_value if amb else None
        base["lamps"] = {n: bpy.data.lights[n].energy for n in switched if n in bpy.data.lights}

    def lens_places() -> list:
        return frame_places(load_take(folder), places, cfg["place_key"])

    def apply(place: str | None) -> None:
        remember()
        v = places["places"].get(place) or places["places"].get(places["default"]) or next(iter(places["places"].values()))
        for nm in ("sun", "fill"):
            col, k = v[nm]
            ld = bpy.data.lights[nm]
            ld.color = hex_lin(col) if col else base[nm][0]
            ld.energy = base[nm][1] * k
        els = _ramp()
        hz, mid = (hex_lin(v["sky"][0]) + (1.0,), hex_lin(v["sky"][1]) + (1.0,)) if v["sky"] else base["sky"]
        els[0].color, els[1].color = hz, mid
        amb = _ambient()
        if amb is not None and base["amb"] is not None:
            amb.inputs["Value"].default_value = base["amb"] * v["amb"]
        for n, e in base["lamps"].items():
            bpy.data.lights[n].energy = e if n in v["lights_on"] else 0.0

    return lens_places, apply
