"""The set kit's per-video config files, read the same way by Blender, the CLI and the checks (plain Python, no bpy).

    sets/<video>/set.json      what the kit builds and how (look, ink groups, heroes, quality, composite)
    sets/<video>/places.json   the light of every place and which frames are in it
    sets/<video>/data/take.json  the camera, sun and people per frame (dump_take.ts, `ricks blenderset take`)

The SZ switch (SZ_ON below): set.json "look_sz" and "composite_sz" hold the reference Shorts values of a set; a kept
"before" set lives next to the files as <blend>.sz0.blend and data/take.sz0.json and is what SZ=0 reads and writes.

kit-docs/references/41_BLENDER_SET_KIT.md explains every key.
"""
from __future__ import annotations

import json
import os
import re
from typing import Any

KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))        # tools/blender_set_kit
RICKS = os.path.abspath(os.path.join(KIT, "..", ".."))
SETS = os.path.join(RICKS, "sets")
VIDEOS = os.path.join(RICKS, "src", "videos")
# a place by this name is not rendered: the people layer draws the whole picture (video 22's paper diagram)
LAYER_ONLY_PLACE = "diagram"
# the reference Shorts study's look (kit-docs/references/45_SZ_LOOK_SWITCH.md), one switch for every part:
# SZ=1 / SZ=0 in the environment wins; else on when the story's look.ts has `export const SZ = true;`; else off, so
# an older video renders as it did (story_sz; src/engine/look/sz.ts and tools/sz_switch.sh follow the same rule;
# render.sh passes the value on to Blender and the composite). With it on, a set's
# "look_sz" values go over its look and its "composite_sz" values over its composite; off = the set as it was.
SZ_ON = os.environ.get("SZ") == "1"   # the environment alone; load_set decides per video and sets it (use_sz)
_USER_SZ: list[str | None] = []   # SZ as the user set it, from before use_sz first wrote its own answer
_SZ_LINE = re.compile(r"^export const SZ(: *boolean)? *= *true *;?", re.M)


def story_sz(video: str) -> bool:
    """the switch of one video: the environment, else its look.ts, else off"""
    env = _USER_SZ[0] if _USER_SZ else os.environ.get("SZ")   # the user's own word, not what use_sz handed on
    if env in ("0", "1"):
        return env == "1"
    try:
        with open(os.path.join(VIDEOS, video, "look.ts"), encoding="utf-8") as fh:
            return bool(_SZ_LINE.search(fh.read()))
    except OSError:
        return False


def use_sz(on: bool) -> bool:
    """make `on` the switch of this process and of every tool it starts (node tools read SZ, a Remotion bundle
    REMOTION_SZ)"""
    global SZ_ON
    if not _USER_SZ:
        _USER_SZ.append(os.environ.get("SZ"))   # kept, so a second video in this process is asked afresh
    SZ_ON = on
    os.environ["SZ"] = os.environ["REMOTION_SZ"] = "1" if on else "0"
    return on

SET_DEFAULTS: dict[str, Any] = {
    "look": "bright_day",          # bsk/grade.py LOOKS
    "look_over": {},               # values that replace the look's own
    "place_key": "place",          # the take frame's key that names its place
    "haze": True,                  # a thin scatter slab: far things pale toward the sky
    "snow": False,                 # falling snow in the three.js render (web/snow.js)
    "people_shadows": True,        # unseen stand-ins at the people's places, so they cast sun shadows on the set
    "quality": True,               # bsk/quality.py: metal shine, paint coat, bevels, texture sizes
    "kit_looks": True,             # the renderer's generic material looks by name (web/enhance.js kit=1)
    "ink": {"groups": [], "occlude": [], "no_line_parts": [], "hulled": []},
    "heroes": [],                  # top groups whose image maps must be 2048 px (the odd object, hero props)
    "plain_ok": [],                # object name prefixes allowed to be plain unbevelled flat boxes
    "metal_exempt": [],            # metal-named materials allowed a dull finish (rust, patina)
    "composite": {"bloom": 0.4, "bloom_from": 249, "vignette": 0.16, "sat": 1.12, "contrast": 1.04},
    "page_sz": "sz=1",             # with the SZ switch on: the set page's options (render.sh; "sz=1&cam=take" = the
                                   # camera read from the take, not from the .blend's own cameras)
    "look_sz": {},                 # with the SZ switch on: look values that go over look and look_over
    # with the SZ switch on: composite values that go over "composite" (bsk/composite.py one_sz)
    # (video 23, 2026-12-23: the set page's own look already has the darks at the study's level, so black is 0 and
    # the contrast and the sharpen leave the darks alone; the study's black point of 14 was for the old page)
    "composite_sz": {"black": 0, "sat": 1.0, "contrast_pivot": 128, "contrast_toe": [12, 60], "bloom": 0.25, "bloom_from": 253,
                     "bloom_radii": [13.0], "bloom_at": "all", "vignette": 0.34, "vignette_from": 0.5, "lift": 0,
                     "people_lift": 5,
                     "sharpen": [1.0, 85, 0], "sharpen_keep": [12, 48]},
}
PLACE_DEFAULTS: dict[str, Any] = {
    "sun": [None, 1.0],            # [colour or null = the look's, x the look's strength]
    "fill": [None, 1.0],
    "amb": 1.0,                    # x the sky light the set gets
    "sky": None,                   # [horizon, mid] colours, or null = the look's sky
    "lights_on": [],               # point / spot lights (by light data name) lit only in this place
    "outdoor": True,               # outdoor places must keep the low warm sun (the light check)
    "sun_from": None,              # [x, y, z] three.js offset toward the sun for this place's frames
}


class ConfigError(ValueError):
    """a set config that cannot be used; the message says which file and key"""


def set_dir(video: str) -> str:
    return os.path.join(SETS, video)


def _read(path: str) -> dict:
    try:
        with open(path) as f:
            data = json.load(f)
    except FileNotFoundError:
        raise ConfigError(f"missing {path}") from None
    except json.JSONDecodeError as err:
        raise ConfigError(f"{path} is not valid JSON: {err}") from None
    if not isinstance(data, dict):
        raise ConfigError(f"{path} must hold a JSON object")
    return data


def merged(defaults: dict, given: dict) -> dict:
    """a new dict: defaults, then given; nested dicts merged one level down"""
    out = {k: (dict(v) if isinstance(v, dict) else v) for k, v in defaults.items()}
    for k, v in given.items():
        out[k] = {**out[k], **v} if isinstance(out.get(k), dict) and isinstance(v, dict) else v
    return out


def sz0_name(name: str) -> str:
    """the 'before' copy's file name: x.blend -> x.sz0.blend, take.json -> take.sz0.json"""
    stem, ext = os.path.splitext(name)
    return f"{stem}.sz0{ext}"


def switch_file(path: str, sz: bool | None = None) -> str:
    """`path` with the SZ switch on. With it off: the kept 'before' copy next to it (x.sz0.ext) when that exists, so
    one tree holds both sets; a set without such a copy uses its one file either way."""
    on = SZ_ON if sz is None else sz
    alt = sz0_name(path)
    return alt if not on and os.path.isfile(alt) else path


def take_file(folder: str, sz: bool | None = None) -> str:
    return switch_file(os.path.join(folder, "data", "take.json"), sz)


def load_set(folder: str, sz: bool | None = None) -> dict:
    """set.json over the kit's defaults, plus "sz" (the switch) and "blend_file" (the .blend to read and write: with
    the switch off, the kept <blend>.sz0.blend when there is one). With the SZ switch on (sz; left out, it is the
    video's own, story_sz, and becomes the switch of this process and its tools), "look_sz" is laid over "look_over" and "composite_sz" over "composite"."""
    cfg = merged(SET_DEFAULTS, _read(os.path.join(folder, "set.json")))
    for key in ("video", "blend"):
        if not isinstance(cfg.get(key), str) or not cfg[key]:
            raise ConfigError(f"{folder}/set.json needs a '{key}' string")
    for key in ("look_sz", "composite_sz"):
        if not isinstance(cfg[key], dict):
            raise ConfigError(f"{folder}/set.json: '{key}' must be an object")
    on = use_sz(story_sz(cfg["video"])) if sz is None else sz
    blend_file = os.path.basename(switch_file(os.path.join(folder, cfg["blend"]), on))
    if not on:
        return {**cfg, "sz": False, "blend_file": blend_file}
    return {**cfg, "sz": True, "blend_file": blend_file, "look_over": {**cfg["look_over"], **cfg["look_sz"]},
            "composite": {**cfg["composite"], **cfg["composite_sz"]}}


def load_places(folder: str) -> dict:
    raw = _read(os.path.join(folder, "places.json"))
    places = raw.get("places")
    if not isinstance(places, dict) or not places:
        raise ConfigError(f"{folder}/places.json needs a non-empty 'places' object")
    default = raw.get("default")
    if default is not None and default not in places:
        raise ConfigError(f"{folder}/places.json: default '{default}' is not one of its places {sorted(places)}")
    for r in raw.get("ranges", []):
        if not (isinstance(r, list) and len(r) == 3 and all(isinstance(x, int) for x in r[:2]) and isinstance(r[2], str)):
            raise ConfigError(f"{folder}/places.json: a range is [first frame, last frame, place], not {r!r}")
    return {"default": default, "ranges": raw.get("ranges", []), "by_shot": raw.get("by_shot", {}),
            "places": {name: merged(PLACE_DEFAULTS, v) for name, v in places.items()}}


def load_take(folder: str, sz: bool | None = None) -> dict:
    path = take_file(folder, sz)
    take = _read(path)
    frames = take.get("frames")
    if not isinstance(frames, list) or not frames or not isinstance(take.get("total"), int):
        raise ConfigError(f"{path} needs 'total' and 'frames' (run ./ricks blenderset take)")
    return take


def frame_places(take: dict, places: dict, place_key: str = "place") -> list[str | None]:
    """the place of every frame: the frame's own (the take's place_key) if it names a place, else a range that holds
    the frame, else its shot's (by_shot), else the default; None when nothing names one"""
    out: list[str | None] = []
    known = places["places"]
    for i, fr in enumerate(take["frames"]):
        own, f = fr.get(place_key), fr.get("f", i)
        hit = own if own in known else None
        hit = hit or next((r[2] for r in places["ranges"] if r[0] <= f <= r[1]), None)
        hit = hit or places["by_shot"].get(fr.get("shot") or "")
        # an unknown name of the frame's own is kept, so the check can name it (or a "diagram" frame stays one)
        out.append(hit or own or places["default"])
    return out
