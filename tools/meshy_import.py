"""Bring a Meshy model downloaded in Chrome into the kit (kit-docs 39, 41).

    blender -b --factory-startup --python-exit-code 1 -P tools/meshy_import.py -- <video> <name> [glb] [--tris N]

Takes <glb> (default: the newest Meshy_AI_*.glb in ~/Downloads), keeps its textures at 2048 pixels at most, cuts the
mesh down to at most --tris triangles (default 100000: a hero prop at 1080 x 1920 keeps its detail), centres it on the
ground at the origin, and writes models_src/meshy/<video>/<name>.glb plus a line in models_src/meshy/<video>/index.json (name,
triangles, size in metres, source file). The set's set.py loads it by that path (bsk.th, kit-docs 41).
A Meshy prop the story animates (a hand that moves, a door that opens) is not imported: those stay our own models.
"""
from __future__ import annotations

import glob
import json
import os
import sys
import time

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.dirname(HERE)
DOWNLOADS = os.path.expanduser("~/Downloads")
DEFAULT_TRIS = 100_000
# A 4096 picture (10 MB and more) is sometimes not read by the browser during a render, and the model then shows without
# it, with no error in the video (one lamp of the sea train: 10 of 10 test renders at 4096, none of 6 at 2048).
MAX_PICTURE = 2048


def parse(argv: list[str]) -> tuple[str, str, str, int]:
    args = argv[argv.index("--") + 1:] if "--" in argv else []
    tris = DEFAULT_TRIS
    if "--tris" in args:
        i = args.index("--tris")
        tris = int(args[i + 1])
        del args[i:i + 2]
    if len(args) < 2:
        raise SystemExit("usage: ... -- <video> <name> [glb] [--tris N]")
    video, name = args[0], args[1]
    if not name.replace("_", "").isalnum():
        raise SystemExit(f"name must be letters, digits and _ only: {name!r}")
    src = args[2] if len(args) > 2 else newest_download()
    if not os.path.isfile(src):
        raise SystemExit(f"no such file: {src}")
    return video, name, src, tris


def newest_download() -> str:
    found = sorted(glob.glob(os.path.join(DOWNLOADS, "Meshy_AI_*.glb")), key=os.path.getmtime)
    if not found:
        raise SystemExit(f"no Meshy_AI_*.glb in {DOWNLOADS}: download the model (GLB) from Meshy first")
    return found[-1]


def triangles(objs) -> int:
    return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs)


def shrink_pictures(most: int) -> int:
    """make every picture of the model at most `most` pixels on its long side; returns how many were larger"""
    large = [img for img in bpy.data.images if max(img.size) > most]
    for img in large:
        k = most / max(img.size)
        img.scale(max(1, round(img.size[0] * k)), max(1, round(img.size[1] * k)))
    return len(large)


def main() -> None:
    video, name, src, max_tris = parse(sys.argv)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not meshes:
        raise SystemExit(f"no mesh in {src}")
    before = triangles(meshes)
    for o in meshes:
        share = triangles([o]) / max(before, 1)
        want = max(2000, int(max_tris * share))
        have = triangles([o])
        if have > want:
            mod = o.modifiers.new("cut", "DECIMATE")
            mod.ratio = want / have
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_apply(modifier=mod.name)
    shrunk = shrink_pictures(MAX_PICTURE)
    # ground it: lowest point on z=0, centred in x/y
    import mathutils
    pts = [o.matrix_world @ mathutils.Vector(c) for o in meshes for c in o.bound_box]
    lo = mathutils.Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = mathutils.Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    shift = mathutils.Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    for o in bpy.context.scene.objects:
        if o.parent is None:
            o.location -= shift
    out_dir = os.path.join(KIT, "models_src", "meshy", video)
    os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, f"{name}.glb")
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_image_format="AUTO")
    after = triangles(meshes)
    size = [round(hi.x - lo.x, 3), round(hi.y - lo.y, 3), round(hi.z - lo.z, 3)]
    idx_path = os.path.join(out_dir, "index.json")
    idx = json.load(open(idx_path)) if os.path.exists(idx_path) else {"objects": []}
    idx["objects"] = [o for o in idx["objects"] if o["name"] != name] + [{
        "name": name, "path": os.path.relpath(out, KIT), "triangles": after, "size_m": size,
        "source": os.path.basename(src), "imported": time.strftime("%Y-%m-%d %H:%M")}]
    with open(idx_path, "w") as f:
        json.dump(idx, f, indent=1)
    print(f"MESHY {name}: {before} -> {after} tris, {shrunk} pictures shrunk to {MAX_PICTURE}, size {size} m, {os.path.relpath(out, KIT)}")
    if os.path.dirname(os.path.abspath(src)) == DOWNLOADS:
        print(f"MESHY the download is still there and no longer needed: {src} ({os.path.getsize(src) / 1e6:.0f} MB)")


if __name__ == "__main__":
    main()
