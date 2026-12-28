"""`ricks blenderset check`: the rules a Blender set must meet before the three.js render (plain Python, no bpy).

inspect_blend.py (run inside Blender) writes a report of the .blend; these functions judge it against the take, the
places and set.json, and return lines. Every line starts with PASS, WARN or FAIL and a code; verdict() makes the last
line, `BLENDERSET: PASS ...` or `BLENDERSET: FAIL ...`. The pipeline's Build step sends the FAIL lines back to Claude.
"""
from __future__ import annotations

import math
import re
from typing import Iterable

from .config import LAYER_ONLY_PLACE

# web/nodes.js: the node types the exporter translates (anything else renders as its default and warns)
SUPPORTED_NODES = frozenset({
    "OUTPUT_MATERIAL", "BSDF_PRINCIPLED", "EMISSION", "BSDF_TRANSPARENT", "MIX_SHADER", "DISPLACEMENT",
    "TEX_COORD", "UVMAP", "NEW_GEOMETRY", "OBJECT_INFO", "ATTRIBUTE", "MAPPING", "TEX_IMAGE", "TEX_NOISE", "TEX_WAVE",
    "VALTORGB", "MIX", "HUE_SAT", "INVERT", "GAMMA", "MAP_RANGE", "MATH", "VECT_MATH", "COMBXYZ", "SEPXYZ",
    "SEPARATE_COLOR", "NORMAL_MAP", "BUMP", "RGB", "REROUTE",
})
MIX_BLENDS = frozenset({"MULTIPLY", "ADD", "SUBTRACT", "SCREEN", "OVERLAY", "COLOR", "MIX"})
MATH_OPS = frozenset({"ADD", "SUBTRACT", "MULTIPLY", "DIVIDE", "MULTIPLY_ADD", "FRACT", "POWER", "MINIMUM", "MAXIMUM",
                      "ABSOLUTE", "SINE", "COSINE", "FLOOR", "SQRT", "LESS_THAN", "GREATER_THAN"})
VECT_OPS = frozenset({"ADD", "SUBTRACT", "MULTIPLY", "NORMALIZE"})

# a material named for a metal must shine (B67: metallic 0.85+, roughness 0.32 or less; the check's floor is looser)
METAL_RE = re.compile(r"(?<![a-z])(metal|brass|iron|steel|chrome|gold|silver|copper|bronze|alumin|nickel|pewter|tin(?![a-z]))")
METAL_DULL_RE = re.compile(r"(rust|patina|corrod|verdigris)")
METAL_MIN, ROUGH_MAX = 0.8, 0.45
# people live in the Remotion layer; a camera-visible object with a person's name is a mistake
PEOPLE_RE = re.compile(r"^(cast_|person|people|char_|character|body_|man_|woman_|boy_|girl_|human)", re.I)
HERO_PX = 2048
BIG_M = 6.0            # a surface longer than this must carry texture (image, noise or wave)
PLAIN_BOX_M = 0.25     # a plain box bigger than this reads as a placeholder block
SUN_ELEV = (5.0, 40.0)  # degrees: a low sun with long shadows (B42)
SUN_MIN_ENERGY = 3.0
WARM_RATIO, COOL_RATIO = 1.15, 1.0


def line(level: str, code: str, msg: str) -> str:
    return f"{level:<4} {code:<9} {msg}"


def is_metal(name: str, exempt: Iterable[str] = ()) -> bool:
    low = name.lower()
    if any(low.startswith(e.lower()) for e in exempt) or METAL_DULL_RE.search(low):
        return False
    return bool(METAL_RE.search(low))


def check_places(places_per_frame: list, places: dict, total: int) -> list[str]:
    known = places["places"]
    missing = [i for i, p in enumerate(places_per_frame) if p is None]
    unknown = sorted({p for p in places_per_frame if p is not None and p not in known and p != LAYER_ONLY_PLACE})
    out = []
    if len(places_per_frame) != total:
        out.append(line("FAIL", "PLACES", f"the take has {len(places_per_frame)} frames, the video {total}"))
    if missing:
        out.append(line("FAIL", "PLACES", f"{len(missing)} frames have no place (first {missing[0]}): add a 'default', "
                                          f"a range or a by_shot entry in places.json"))
    if unknown:
        out.append(line("FAIL", "PLACES", f"places with no light entry in places.json: {', '.join(unknown)}"))
    if not out:
        used = sorted({p for p in places_per_frame if p})
        out.append(line("PASS", "PLACES", f"every frame has a lit place ({', '.join(used)})"))
    return out


def check_camera(report: dict, take: dict) -> list[str]:
    total = take["total"]
    out = []
    fs, fe = report.get("frame_start"), report.get("frame_end")
    if (fs, fe) != (0, total - 1):
        out.append(line("FAIL", "CAMERA", f"the .blend runs frames {fs}-{fe}, the take 0-{total - 1}: build again"))
    cam = report.get("camera") or {}
    keys = cam.get("keys")
    if not keys:
        out.append(line("FAIL", "CAMERA", "the camera has no keys: the kit keys it from data/take.json"))
    elif keys[0] > 0 or keys[1] < total - 1 or cam.get("keyed_frames", 0) < total:
        out.append(line("FAIL", "CAMERA", f"camera keys cover {keys[0]}-{keys[1]} ({cam.get('keyed_frames', 0)} keyed), "
                                          f"the timeline 0-{total - 1}"))
    if report.get("take_total") not in (None, total):
        out.append(line("FAIL", "CAMERA", f"the .blend was built from a take of {report['take_total']} frames, the take "
                                          f"now has {total}: run ./ricks blenderset build"))
    return out or [line("PASS", "CAMERA", f"camera keyed on all {total} frames")]


def check_stale(take_mtime: float | None, timeline_mtime: float | None, blend_mtime: float | None) -> list[str]:
    out = []
    if take_mtime is not None and timeline_mtime is not None and timeline_mtime > take_mtime:
        out.append(line("FAIL", "STALE", "the video's timeline, takes, stage, placements or look is newer than data/take.json: run ./ricks blenderset take"))
    if take_mtime is not None and blend_mtime is not None and take_mtime > blend_mtime:
        out.append(line("FAIL", "STALE", "data/take.json is newer than the .blend: run ./ricks blenderset build"))
    return out


def visible_materials(report: dict) -> set[str]:
    return {m for o in report.get("objects", []) if o.get("cam") for m in o.get("mats", []) if m}


def check_nodes(report: dict) -> list[str]:
    bad = []
    for name in sorted(visible_materials(report)):
        m = report["materials"].get(name)
        if m is None:
            continue
        why = sorted({t for t in m.get("nodes", []) if t not in SUPPORTED_NODES})
        why += [f"MIX {b}" for b in sorted(set(m.get("mix_blends", [])) - MIX_BLENDS)]
        why += [f"MATH {o}" for o in sorted(set(m.get("math_ops", [])) - MATH_OPS)]
        why += [f"VECT {o}" for o in sorted(set(m.get("vect_ops", [])) - VECT_OPS)]
        if why:
            bad.append(line("FAIL", "NODES", f"{name}: {', '.join(why)} (not in tools/threejs_set/README.md's list; "
                                             f"bake it to an image or rebuild it from supported nodes)"))
    return bad or [line("PASS", "NODES", f"{len(visible_materials(report))} materials use only exported nodes")]


def check_people(report: dict) -> list[str]:
    found = sorted(o["name"] for o in report.get("objects", []) if o.get("cam") and PEOPLE_RE.match(o["name"]))
    if found:
        return [line("FAIL", "PEOPLE", f"people in the .blend (they belong in the Remotion layer): {', '.join(found[:8])}")]
    return [line("PASS", "PEOPLE", "no person in the .blend (shadow stand-ins are unseen)")]


def _metal_ok(sock: dict, want_min: float) -> bool:
    if sock.get("linked"):
        return sock.get("floor") is not None and sock["floor"] >= want_min
    return sock.get("v", 0.0) >= want_min


def _rough_ok(sock: dict, want_max: float) -> bool:
    if sock.get("linked"):
        return sock.get("cap") is not None and sock["cap"] <= want_max
    return sock.get("v", 1.0) <= want_max


def check_metals(report: dict, exempt: Iterable[str] = ()) -> list[str]:
    bad, n = [], 0
    for name in sorted(visible_materials(report)):
        m = report["materials"].get(name) or {}
        if not is_metal(name, exempt) or "metallic" not in m:
            continue
        n += 1
        met, rough = m["metallic"], m["roughness"]
        if not _metal_ok(met, METAL_MIN) or not _rough_ok(rough, ROUGH_MAX):
            bad.append(line("FAIL", "METAL", f"{name}: metallic {_show(met)} roughness {_show(rough)}; a metal shines with "
                                             f"metallic >= {METAL_MIN} and roughness <= {ROUGH_MAX} (B67: 0.85+ / 0.32)"))
    return bad or [line("PASS", "METAL", f"{n} metal materials shine")]


def _show(sock: dict) -> str:
    if sock.get("linked"):
        lim = sock.get("floor", sock.get("cap"))
        return f"map (limit {lim})" if lim is not None else "map (no limit)"
    return f"{sock.get('v', 0):.2f}"


def check_quality(report: dict, cfg: dict) -> list[str]:
    plain_ok = tuple(cfg.get("plain_ok", []))
    heroes = tuple(cfg.get("heroes", []))
    mats = report.get("materials", {})
    blocks, flat_big, small_hero = [], [], []
    for o in report.get("objects", []):
        if not o.get("cam") or o.get("type") != "MESH" or o["name"].startswith(plain_ok):
            continue
        own = [mats.get(m) or {} for m in o.get("mats", []) if m]
        if own and all(m.get("surface") is None for m in own):
            continue                    # a volume (the haze slab): no surface to texture
        textured = any((mats.get(m) or {}).get("textured") for m in o.get("mats", []) if m)
        size = max(o.get("dims", [0]))
        if o.get("box") and not o.get("bevel") and not textured and size > PLAIN_BOX_M:
            blocks.append(o["name"])
        if size > BIG_M and not textured and not any((mats.get(m) or {}).get("emission") for m in o.get("mats", []) if m):
            flat_big.append(o["name"])
        if heroes and o.get("top", "").startswith(heroes):
            for m in o.get("mats", []):
                sizes = (mats.get(m) or {}).get("images", [])
                if sizes and max(max(s) for s in sizes) < HERO_PX:
                    small_hero.append(f"{o['name']}:{m}")
    out = []
    if blocks:
        out.append(line("FAIL", "QUALITY", f"{len(blocks)} plain unbevelled flat boxes (placeholders): {', '.join(blocks[:8])}; "
                                           f"use a library/Blendkit/Meshy object or bevel and texture it"))
    if flat_big:
        out.append(line("FAIL", "QUALITY", f"{len(flat_big)} big surfaces with no texture: {', '.join(flat_big[:8])}"))
    if small_hero:
        out.append(line("FAIL", "QUALITY", f"hero maps under {HERO_PX} px: {', '.join(sorted(set(small_hero))[:8])}"))
    return out or [line("PASS", "QUALITY", "no placeholder blocks, big surfaces textured, hero maps full size")]


def sun_elevation(direction: list[float]) -> float:
    x, y, z = direction
    n = math.sqrt(x * x + y * y + z * z) or 1.0
    return math.degrees(math.asin(max(-1.0, min(1.0, z / n))))


def check_light(report: dict, places: dict) -> list[str]:
    lights = report.get("lights", {})
    sun, fill = lights.get("sun"), lights.get("fill")
    out = []
    if not sun or not fill:
        return [line("FAIL", "LIGHT", "the set needs the kit's lights named 'sun' and 'fill'")]
    r, _, b = sun["color"]
    if r < WARM_RATIO * b:
        out.append(line("FAIL", "LIGHT", f"the sun is not warm (r {r:.2f} b {b:.2f}): a warm low sun (B42)"))
    if sun["energy"] < SUN_MIN_ENERGY:
        out.append(line("FAIL", "LIGHT", f"the sun is weak ({sun['energy']:.1f}, want >= {SUN_MIN_ENERGY}): a bright day"))
    fr, _, fb = fill["color"]
    if fb < COOL_RATIO * fr:
        out.append(line("FAIL", "LIGHT", f"the fill is not cool (r {fr:.2f} b {fb:.2f}): a cool sky fill"))
    known = places["places"]
    low = [s for s in report.get("sun_samples", []) if known.get(s.get("place"), {}).get("outdoor", True)
           and s.get("place") != LAYER_ONLY_PLACE and not SUN_ELEV[0] <= s["elev"] <= SUN_ELEV[1]]
    if low:
        s = low[0]
        out.append(line("FAIL", "LIGHT", f"{len(low)} sampled outdoor frames have the sun at {s['elev']:.0f} deg (frame "
                                         f"{s['f']}); keep it {SUN_ELEV[0]:.0f}-{SUN_ELEV[1]:.0f} deg up: long shadows"))
    return out or [line("PASS", "LIGHT", "warm low sun, cool fill, bright day")]


def verdict(lines: list[str]) -> str:
    fails = [ln for ln in lines if ln.startswith("FAIL")]
    if fails:
        return f"BLENDERSET: FAIL  {len(fails)} problem(s)"
    return f"BLENDERSET: PASS  {sum(ln.startswith('PASS') for ln in lines)} checks"


def run_all(report: dict | None, take: dict, places: dict, cfg: dict, places_per_frame: list,
            stale: list[str] | None = None) -> list[str]:
    """every check in order; a missing .blend is one FAIL and the rest that need it are skipped"""
    lines = list(stale or [])
    lines += check_places(places_per_frame, places, take["total"])
    if report is None:
        lines.append(line("FAIL", "BLEND", f"no {cfg['blend']}: run ./ricks blenderset build {cfg['video']}"))
        return lines + [verdict(lines)]
    lines.append(line("PASS", "BLEND", f"{cfg['blend']} ({len(report.get('objects', []))} objects)"))
    for fn in (lambda: check_camera(report, take), lambda: check_nodes(report), lambda: check_people(report),
               lambda: check_metals(report, cfg.get("metal_exempt", [])), lambda: check_quality(report, cfg),
               lambda: check_light(report, places)):
        lines += fn()
    return lines + [verdict(lines)]
