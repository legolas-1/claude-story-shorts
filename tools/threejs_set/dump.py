"""Exports a video's Blender set for live materials in three.js (no baking):
    blender -b <set>.blend -Y [-P <set>/scene/grade.py] -P dump.py -- <out dir> <first> <last> [<set>/scene]
  The optional last argument is the set's scene folder: when it has places.py (lens_places() -> one place name per
  frame, apply(place) -> moves the set for that place, as video 22's does), every frame is set up with it and the
  place is written to the frame ("diagram" frames are not rendered: the people layer draws them on paper).
  scene.json  objects (mesh, world matrix, flags), meshes (buffer offsets, material groups), materials (the shader
              node graph behind the Principled BSDF), lights, and per frame: camera, sun, fill, animated matrices
  geo.bin     per unique mesh: position, normal, uv (float32), plank + island (float32), index (uint32). Coordinates
              stay in Blender's axes (three.js turns the whole set once), so Object coordinates match Blender's.
  tex/        the original image files (resized by prep_tex.py)
"""
from __future__ import annotations

import json
import os
import sys
import time

import bpy
import numpy as np

args = sys.argv[sys.argv.index("--") + 1:]
out, first, last = args[0], int(args[1]), int(args[2])
places = None
if len(args) > 3 and os.path.isfile(os.path.join(args[3], "places.py")):
    sys.path.insert(0, args[3])
    import places  # noqa: E402


class _NoPlaces:
    """a set without places.py: the scene as it is in the .blend, every frame"""
    @staticmethod
    def lens_places():
        return [None] * (last + 1)

    @staticmethod
    def apply(_place):
        return None


places = places or _NoPlaces
os.makedirs(os.path.join(out, "tex"), exist_ok=True)
sc = bpy.context.scene
t0 = time.time()
places.apply(places.lens_places()[first])
sc.frame_set(first)
dg = bpy.context.evaluated_depsgraph_get()
skip_obs = {o.name for c in sc.collection.children if c.name in ("snowfall", "snow_hold") for o in c.all_objects}

# ---------- geometry ----------
buf = open(os.path.join(out, "geo.bin"), "wb")
meshes: dict[str, dict] = {}
objects: list[dict] = []


def put(a: np.ndarray) -> list[int]:
    off = buf.tell()
    buf.write(a.tobytes())
    return [off, int(a.size)]


def islands(me, nv: int) -> np.ndarray:
    """connected part number of each vertex (union by repeated min-label over the edges)"""
    e = np.empty(len(me.edges) * 2, np.int32)
    me.edges.foreach_get("vertices", e)
    e = e.reshape(-1, 2)
    lab = np.arange(nv)
    while True:
        m = np.minimum(lab[e[:, 0]], lab[e[:, 1]])
        new = lab.copy()
        np.minimum.at(new, e[:, 0], m)
        np.minimum.at(new, e[:, 1], m)
        new = new[new]
        if np.array_equal(new, lab):
            return np.unique(lab, return_inverse=True)[1]
        lab = new


def attr_corner(me, name: str, corner_v, corner_poly) -> np.ndarray | None:
    a = me.attributes.get(name)
    if a is None or a.data_type not in ("FLOAT", "INT", "FLOAT_COLOR", "BYTE_COLOR", "FLOAT_VECTOR"):
        return None
    n = len(a.data)
    if a.data_type in ("FLOAT", "INT"):
        v = np.empty(n, np.float32 if a.data_type == "FLOAT" else np.int32)
        a.data.foreach_get("value", v)
    elif a.data_type == "FLOAT_VECTOR":
        v = np.empty(n * 3, np.float32); a.data.foreach_get("vector", v); v = v.reshape(-1, 3)[:, 0]
    else:
        v = np.empty(n * 4, np.float32); a.data.foreach_get("color", v); v = v.reshape(-1, 4)[:, 0]
    v = v.astype(np.float32)
    return {"POINT": lambda: v[corner_v], "FACE": lambda: v[corner_poly], "CORNER": lambda: v}.get(a.domain, lambda: None)()


def dump_mesh(key: str, me) -> dict | None:
    me.calc_loop_triangles()
    nt = len(me.loop_triangles)
    if nt == 0:
        return None
    nl, nv = len(me.loops), len(me.vertices)
    co = np.empty(nv * 3, np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    cv = np.empty(nl, np.int32); me.loops.foreach_get("vertex_index", cv)
    no = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get("vector", no); no = no.reshape(-1, 3)
    tl = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get("loops", tl)
    tp = np.empty(nt, np.int32); me.loop_triangles.foreach_get("polygon_index", tp)
    tm = np.empty(nt, np.int32); me.loop_triangles.foreach_get("material_index", tm)
    poly = np.zeros(nl, np.int32)
    poly[tl] = np.repeat(tp, 3)
    uvl = next((u for u in me.uv_layers if u.active_render), None)
    uv = np.zeros(nl * 2, np.float32)
    if uvl is not None:
        uvl.data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2)
    isl = islands(me, nv)[cv].astype(np.float32)
    pl = attr_corner(me, "plank", cv, poly)
    rows = np.concatenate([co[cv], no, uv, (pl if pl is not None else np.zeros(nl, np.float32))[:, None], isl[:, None]], 1).astype(np.float32)
    uniq, inv = np.unique(np.ascontiguousarray(rows).view(np.dtype((np.void, rows.shape[1] * 4))).ravel(), return_inverse=True)
    v = uniq.view(np.float32).reshape(-1, rows.shape[1])
    order = np.argsort(tm, kind="stable")
    idx = inv.ravel()[tl.reshape(-1, 3)[order].ravel()].astype(np.uint32)
    tm = tm[order]
    groups = [[int(np.searchsorted(tm, m) * 3), int((tm == m).sum() * 3), int(m)] for m in np.unique(tm)]
    lo, hi = co.min(0), co.max(0)
    return {"v": put(v), "i": put(idx), "groups": groups, "min": lo.tolist(), "max": hi.tolist(),
            "islands": int(isl.max()) + 1, "uvs": [u.name for u in me.uv_layers], "plank": pl is not None}


def strhash(s: str) -> int:
    h = 5381
    for c in s.encode():
        h = (h * 33 + c) & 0xFFFFFFFF
    return h


used: dict[str, bpy.types.Material] = {}
anim_names = [o.name for o in sc.objects if o.animation_data and o.animation_data.action and o.type in ("MESH", "EMPTY")]


def animated(o) -> bool:
    while o is not None:
        if o.name in anim_set:
            return True
        o = o.parent
    return False


anim_set = set(anim_names)
moving: list = []
for o in sc.objects:
    if o.type not in ("MESH", "CURVE", "FONT") or o.hide_render or o.name in skip_obs or o.name.startswith("ink_"):
        continue
    if any(s.material and s.material.name == "haze" for s in o.material_slots):
        continue
    if not (o.visible_camera or o.visible_shadow):
        continue
    own = any(m.show_render for m in o.modifiers) or o.type != "MESH"
    key = f"{o.name}#own" if own else o.data.name
    ev = o.evaluated_get(dg)
    if key not in meshes:
        me = ev.to_mesh()
        d = dump_mesh(key, me) if me is not None else None
        ev.to_mesh_clear()
        if d is None:
            continue
        meshes[key] = d
    mats = [s.material.name if s.material else None for s in o.material_slots] or [None]
    for s in o.material_slots:
        if s.material:
            used[s.material.name] = s.material
    u = getattr(o.lineart, "usage", "EXCLUDE")
    mv = animated(o)
    if mv:
        moving.append(o)
    objects.append({"name": o.name, "mesh": key, "mats": mats, "m": [x for c in o.matrix_world.transposed() for x in c],
                    "line": 2 if o.name.startswith("clock_band") else int(u == "INCLUDE"), "cam": bool(o.visible_camera),
                    "shadow": bool(o.visible_shadow), "rnd": strhash(o.name) / 0xFFFFFFFF, "moving": mv})
buf.close()
print(f"D GEO {len(objects)} objects, {len(meshes)} meshes, {os.path.getsize(os.path.join(out, 'geo.bin')) / 1e6:.0f} MB, {time.time() - t0:.1f}s", flush=True)

# ---------- materials ----------
images: dict[str, dict] = {}


def image(im) -> str | None:
    if im is None:
        return None
    if im.name not in images:
        src = bpy.path.abspath(im.filepath, library=im.library) if im.filepath else ""
        ext = os.path.splitext(src)[1].lower() or ".png"
        fn = f"{len(images):03d}{ext}"
        dst = os.path.join(out, "tex", fn)
        data = im.packed_file.data if im.packed_file else (open(src, "rb").read() if os.path.exists(src) else None)
        if data is None:
            print("D MISSING IMAGE", im.name, src)
            images[im.name] = {"file": None}
        else:
            with open(dst, "wb") as fh:
                fh.write(data)
            images[im.name] = {"file": fn, "srgb": im.colorspace_settings.name == "sRGB", "size": list(im.size)}
    return im.name


PROPS = ("operation", "blend_type", "data_type", "clamp_factor", "clamp_result", "use_clamp", "noise_dimensions", "noise_type", "normalize",
         "interpolation_type", "clamp", "vector_type", "attribute_name", "invert", "wave_type", "bands_direction", "rings_direction",
         "wave_profile", "space", "uv_map", "mode", "extension", "projection", "interpolation")


def val(s):
    v = getattr(s, "default_value", None)
    if v is None or isinstance(v, (int, float, bool, str)):
        return v
    try:
        return [float(x) for x in v]
    except TypeError:
        return None


def graph(m) -> dict:
    nt = m.node_tree
    nodes = {}

    def src(link):
        n, s = link.from_node, link.from_socket
        while n.type == "REROUTE" and n.inputs[0].links:
            link = n.inputs[0].links[0]
            n, s = link.from_node, link.from_socket
        walk(n)
        return [n.name, list(n.outputs).index(s)]

    def walk(n):
        if n.name in nodes:
            return
        d = {"type": n.type, "p": {k: getattr(n, k) for k in PROPS if isinstance(getattr(n, k, None), (str, bool, int, float))}}
        nodes[n.name] = d
        if n.type == "TEX_IMAGE":
            d["image"] = image(n.image)
        if n.type == "VALTORGB":
            cr = n.color_ramp
            d["ramp"] = [[e.position, *e.color] for e in cr.elements] if cr.interpolation in ("LINEAR", "CONSTANT") else \
                        [[i / 24, *cr.evaluate(i / 24)] for i in range(25)]
            d["p"]["interp"] = cr.interpolation
        d["in"] = [{"n": s.name, "l": src(s.links[0])} if s.links else {"n": s.name, "v": val(s)} for s in n.inputs]
        d["out"] = [s.name for s in n.outputs]

    o = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output), None)
    res = {"nodes": nodes, "method": getattr(m, "surface_render_method", ""), "disp_method": getattr(m, "displacement_method", "")}
    for k in ("Surface", "Displacement"):
        if o and o.inputs[k].links:
            res[k] = src(o.inputs[k].links[0])
    return res


mats = {n: graph(m) for n, m in used.items() if m.node_tree}
print(f"D MATS {len(mats)}, images {len(images)}", flush=True)

# ---------- lights, sky, frames ----------
lights = []
for o in sc.objects:
    if o.type == "LIGHT" and o.data.type in ("POINT", "SPOT", "AREA") and not o.hide_render:
        ld = o.data
        lights.append({"name": o.name, "type": ld.type, "color": list(ld.color), "power": ld.energy, "m": [x for c in o.matrix_world.transposed() for x in c],
                       "spot": getattr(ld, "spot_size", 0), "blend": getattr(ld, "spot_blend", 0), "parent": o.parent.name if o.parent else None})


def mat16(m):  # noqa: E302
    return [round(x, 6) for c in m.transposed() for x in c]


sun = next(o for o in sc.objects if o.type == "LIGHT" and o.data.name == "sun")
fill = next(o for o in sc.objects if o.type == "LIGHT" and o.data.name == "fill")
light_obs = [bpy.data.objects[l["name"]] for l in lights]
toggles = [o for o in sc.objects if o.animation_data and o.animation_data.action and
           any(fc.data_path == "hide_render" for fc in o.animation_data.action.fcurves)] if hasattr(bpy.types.Action, "fcurves") else []
if not toggles:   # Blender 5 layered actions
    toggles = [o for o in sc.objects if o.animation_data and o.animation_data.action and any(fc.data_path == "hide_render"
               for ly in o.animation_data.action.layers for st in ly.strips for cb in st.channelbags for fc in cb.fcurves)]
amb = sc.world.node_tree.nodes.get("AmbientHSV")
PL = places.lens_places()
frames = []
mats_bin = open(os.path.join(out, "frames.bin"), "wb")
for k, f in enumerate(range(first, last + 1)):
    places.apply(PL[f])
    sc.frame_set(f)
    cd = sc.camera.data
    frames.append({"f": f, "k": k, "place": PL[f], "cam": {"m": mat16(sc.camera.matrix_world), "lens": cd.lens, "sensor_h": cd.sensor_height,
                   "far": cd.clip_end, "focus": cd.dof.focus_distance if cd.dof.use_dof else 0, "fstop": cd.dof.aperture_fstop},
                   "sun": {"m": mat16(sun.matrix_world), "color": list(sun.data.color), "energy": sun.data.energy},
                   "fill": {"m": mat16(fill.matrix_world), "color": list(fill.data.color), "energy": fill.data.energy},
                   "amb": amb.inputs["Value"].default_value if amb else 1.0,
                   "lights": [[o.data.energy, mat16(o.matrix_world)] for o in light_obs],
                   "show": {o.name: not o.hide_render for o in toggles}})
    mats_bin.write(np.array([mat16(o.matrix_world) for o in moving], np.float32).tobytes())
mats_bin.close()


with open(os.path.join(out, "scene.json"), "w") as fh:
    json.dump({"toggles": [o.name for o in toggles], "objects": objects, "meshes": meshes, "materials": mats, "images": images, "lights": lights,
               "moving": [o.name for o in moving], "exposure": sc.view_settings.exposure, "fps": 30, "frames": frames}, fh)
print(f"D FRAMES {len(frames)}, moving {len(moving)}, lights {[(l['name'], l['type'], round(l['power'], 1)) for l in lights]}; all {time.time() - t0:.1f}s", flush=True)
