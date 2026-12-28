"""Builds a video's Blender set from its set folder and saves the .blend (`./ricks blenderset build <video>`):

    blender -b --factory-startup -Y -P tools/blender_set_kit/bsk/build.py -- <set folder> [--quick]

Order (the kit does every general part; the set's set.py only its own pieces):
  1. render settings, the sky world, the haze slab, the sun and fill lights, the camera            (world.py)
  2. the story's static set from the take's placements (library GLBs, same places as three.js)    (stage.py)
  3. set.build(ctx): the set's own pieces (library GLBs, lib_objects builders, Blendkit/Meshy)    (set.py)
  4. people's shadow stand-ins, unless set.py builds its own (set.proxies)                       (stage.py)
  5. camera, sun, fill and sky disc keyed per frame (set.sun_dirs / fill_dirs / sky_dirs may override)
  6. set.key(ctx): the set's moving pieces, keyed per frame                                       (set.py)
  7. ink line marks (set.line_usage may override), the quality pass, the look (look.py hook)
--quick passes ctx.quick = True to set.py (leave out far things for placement tests).
"""
from __future__ import annotations

import importlib.util
import os
import sys
import time
from dataclasses import dataclass, field
from typing import Any

import bpy

KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if KIT not in sys.path:
    sys.path.insert(0, KIT)

from bsk import config, th  # noqa: E402

T0 = time.time()


def log(msg: str) -> None:
    print(f"[bsk build {time.time() - T0:6.1f}s] {msg}", flush=True)


@dataclass
class Ctx:
    """what set.py's functions get: the scene, the THREE root, the take and the configs"""
    folder: str
    scene: Any
    T: Any
    take: dict
    cfg: dict
    places: dict
    places_per_frame: list
    cam: Any
    lights: dict
    quick: bool = False
    built: dict = field(default_factory=dict)
    log: Any = log

    @property
    def L(self) -> dict:
        """the story's layout numbers (the take's `layout`), as video 22's code calls them"""
        return self.take.get("layout", {})


def load_set_module(folder: str):
    path = os.path.join(folder, "set.py")
    if not os.path.isfile(path):
        raise SystemExit(f"no {path} (./ricks blenderset init)")
    spec = importlib.util.spec_from_file_location("set_pieces", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def clear_scene() -> None:
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)


def mark_lines(scene, cfg: dict, set_mod) -> dict:
    from bsk import lines
    if not hasattr(set_mod, "line_usage"):
        return lines.mark(scene, cfg["ink"])
    counts: dict = {}
    bpy.context.view_layer.update()
    for o in scene.objects:
        if o.type in lines.GEOMETRY:
            u = set_mod.line_usage(o) or lines.usage(o, cfg["ink"])
            o.lineart.usage = u
            counts[u] = counts.get(u, 0) + 1
    return counts


def build(folder: str, quick: bool) -> str:
    th.use_set(folder)
    if folder not in sys.path:
        sys.path.insert(0, folder)
    from bsk import grade, quality, stage, world
    cfg, places, take = config.load_set(folder), config.load_places(folder), config.load_take(folder)
    ppf = config.frame_places(take, places, cfg["place_key"])
    set_mod = load_set_module(folder)
    th.assert_euler()
    clear_scene()
    scene = bpy.context.scene
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
    world.render_settings(scene, take["total"])
    world.build_world(scene)
    if cfg["haze"]:
        world.build_haze(scene)
    lights = world.build_lights(scene)
    cam = world.build_camera(scene)
    T = th.three_root()
    ctx = Ctx(folder, scene, T, take, cfg, places, ppf, cam, lights, quick)
    if take.get("placements"):
        log(f"placements: {len(stage.place_library(T, take['placements']))} library pieces")
    log("set pieces (set.py build)")
    ctx.built = set_mod.build(ctx) or {}
    if not hasattr(set_mod, "proxies") and cfg["people_shadows"]:
        log(f"people stand-ins: {len(stage.people_proxies(T, take))}")
    elif hasattr(set_mod, "proxies"):
        set_mod.proxies(ctx)
    sun = set_mod.sun_dirs(ctx) if hasattr(set_mod, "sun_dirs") else world.default_sun_dirs(take, ppf, places)
    sky = set_mod.sky_dirs(ctx) if hasattr(set_mod, "sky_dirs") else None
    fill = set_mod.fill_dirs(ctx) if hasattr(set_mod, "fill_dirs") else world.default_fill_dirs(take)
    log(f"camera and light keyed on {world.key_camera_and_light(scene, take, cam, lights, sun, fill, sky)} frames")
    if hasattr(set_mod, "key"):
        log("moving pieces (set.py key)")
        set_mod.key(ctx)
    log(f"ink marks {mark_lines(scene, cfg, set_mod)}")
    if cfg["quality"]:
        log(f"quality pass {quality.apply(scene, cfg)}")
    log(f"look {grade.run(folder, scene)}")
    scene["bsk_take_total"] = take["total"]
    scene.frame_set(0)
    out = os.environ.get("BLEND_OUT") or os.path.join(folder, cfg["blend_file"])   # SZ=0: the kept .sz0.blend
    bpy.ops.wm.save_as_mainfile(filepath=out, compress=True, relative_remap=True)
    log(f"saved {out} ({os.path.getsize(out) / 1e6:.1f} MB)")
    return out


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if not argv:
        raise SystemExit("usage: blender -b --factory-startup -P bsk/build.py -- <set folder> [--quick]")
    build(os.path.abspath(argv[0]), "--quick" in argv)
