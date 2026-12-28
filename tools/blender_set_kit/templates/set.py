"""__VIDEO__: the set's own pieces (sets/__VIDEO__/set.py). The kit builds everything else: sky, sun, fill, haze,
camera and light keys, the static library pieces of src/videos/__VIDEO__/placements.ts, the people's shadow
stand-ins, ink marks, the quality pass (metal shine, paint coat, bevels) and the look. kit-docs 41 has the rules.

    ./ricks blenderset build __VIDEO__     builds __VIDEO__.blend headless
    ./ricks blenderset check __VIDEO__     BLENDERSET: PASS before the render

Write here only what placements.ts cannot say: pieces built in code (bsk.th piece / mesh_from), Blendkit or Meshy
props (th.link_objects), materials, and the things that move (key). Coordinates are three.js (x across, y up, z toward
the lens), the same numbers as set.tsx: hang everything under ctx.T with th.group / th.place.

Order of choice for every object (kit-docs 30, 39): the Blender library (./ricks blender list) first, then
Blendkit (models_src/blendkit), then Meshy (models_src/meshy); never a plain placeholder box. Real colours, bevelled
edges, PBR maps (2048 px for hero props and big surfaces). Metal materials named for their metal (brass, iron, steel,
gold ...) so the quality pass makes them shine. People never go in the .blend.
"""
from __future__ import annotations

import bpy  # noqa: F401

from bsk import th  # noqa: F401


def build(ctx) -> dict:
    """the set's own pieces; return what key() needs (objects by name). ctx: scene, T (THREE root), take, cfg,
    places, places_per_frame, cam, lights, quick, L (the take's layout numbers), log"""
    return {}


def key(ctx) -> None:
    """the moving pieces, keyed per frame from ctx.take["frames"][i] ("extra": the story's BLENDER_TAKE(f) values)"""
    return None


# Optional overrides (delete what you do not need):
#   sun_dirs(ctx) -> list[Vector]   toward the sun per frame (default: the place's sun_from, else the take's SUN_OFF)
#   fill_dirs(ctx) -> list[Vector]  toward the fill per frame (default: the lens side)
#   proxies(ctx)                    the people's shadow stand-ins (default: bsk.stage.people_proxies)
#   line_usage(o) -> str | None     an object's Line Art use (default: set.json "ink")
