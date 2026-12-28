"""23_sea_train_long_legs: the Meshy wheel truck cut into a housing and four wheels that can turn.

    blender -b --factory-startup --python-exit-code 1 -P sets/23_sea_train_long_legs/split_truck.py [-- <in.glb> <out.glb>]

The Meshy model (public/models/meshy/23_sea_train_long_legs/wheel_truck.glb) is ONE mesh: a riveted housing with four
spoked wheels outside its side walls. set.py turns the wheels as the car rolls, so this writes wheel_truck_split.glb
next to it, with the same material and the same three image files (not encoded again):

  Mesh_0             the housing, with the source's object and mesh names (set.py makes one Mesh_0.NNN per truck as
                     before, so the numbers of every later Meshy object stay as tools/threejs_set/web/set_fixes.js
                     knows them)
  truck_wheel_0..3   its children, each with its origin on its own axle: a turn about its own Y (the model's Y, across
                     the truck) spins it in place. 0: +x -y, 1: +x +y, 2: -x +y, 3: -x -y

How the wheels are found (model units; the model is about 1.9 long, x, and 1.03 wide, y, wheels' bottoms at z 0):
  - vertices nearer than WELD are one (a GLB splits them at UV seams); the mesh then falls into about 540 loose parts.
    The biggest is the housing. Three wheels are whole parts of about 2,000 faces; every small loose part that lies
    wholly inside a wheel's cylinder (its spokes' backs, hub nut, axle stub) turns with it.
  - the fourth wheel is in fragments and partly fused into the housing. Its faces are taken out (the housing's faces
    and the loose parts wholly inside that corner's cylinder) and the clean wheel of the same side stands there
    mirrored. The few housing faces that only reach into the cylinder (the axle's sleeve at the wall) stay.
Nothing is drawn: the script reads its own GLB again and prints part counts, boxes, origins and how well every corner
(place, UV, normal) matches the source; it stops with an error when a number is off.
"""
from __future__ import annotations

import hashlib
import math
import os
import sys
from dataclasses import dataclass

import bpy
import numpy as np
from mathutils import kdtree

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.abspath(os.path.join(HERE, "..", "..", "public", "models", "meshy", "23_sea_train_long_legs"))
SOURCE, RESULT = os.path.join(MODELS, "wheel_truck.glb"), os.path.join(MODELS, "wheel_truck_split.glb")
WHEEL_NAME = "truck_wheel_"
CORNERS = ((1, -1), (1, 1), (-1, 1), (-1, -1))   # (side along x, side along y) of truck_wheel_0..3

WELD = 0.0005        # vertices nearer than this are one
ZONE_PAD = 0.006     # a wheel's cylinder: its own largest radius plus this
ZONE_Y0 = 0.25       # ... from this far off the truck's middle outward
WALL_Y = 0.36        # the housing's side walls end inside this (measured 0.33-0.35); the wheels' discs begin outside
STUB_R = 0.12        # a loose part inside the wall line but this near the axle is the axle's stub
MIN_WHEEL_FACES = 1000


def stop(msg: str) -> None:
    raise SystemExit(f"split_truck: {msg}")


@dataclass(frozen=True)
class Source:
    """the source mesh in world coordinates: per vertex its place, per face its three vertices and three corners,
    per corner its UV and normal"""
    co: np.ndarray
    tri: np.ndarray
    corner: np.ndarray
    uv: np.ndarray
    normal: np.ndarray


@dataclass(frozen=True)
class Wheel:
    """one wheel: its corner, its faces in the source, its axle (x, z) and middle y, its largest and rolling radius"""
    sx: int
    sy: int
    faces: np.ndarray
    cx: float
    cy: float
    cz: float
    rmax: float
    roll_r: float


def read_source(ob: bpy.types.Object) -> Source:
    me = ob.data
    nv, nf, nl = len(me.vertices), len(me.polygons), len(me.loops)
    total = np.empty(nf, np.int32)
    me.polygons.foreach_get("loop_total", total)
    if not (total == 3).all():
        stop("the source mesh is not all triangles")
    start = np.empty(nf, np.int32)
    me.polygons.foreach_get("loop_start", start)
    corner = start[:, None] + np.arange(3)[None, :]
    lv = np.empty(nl, np.int32)
    me.loops.foreach_get("vertex_index", lv)
    co = np.empty(nv * 3, np.float64)
    me.vertices.foreach_get("co", co)
    uv = np.empty(nl * 2, np.float64)
    me.uv_layers.active.data.foreach_get("uv", uv)
    no = np.empty(nl * 3, np.float64)
    me.corner_normals.foreach_get("vector", no)
    m = np.array(ob.matrix_world)
    rot = m[:3, :3]
    normal = no.reshape(-1, 3) @ np.linalg.inv(rot)          # (inverse transpose) applied to row vectors
    normal /= np.maximum(1e-12, np.linalg.norm(normal, axis=1))[:, None]
    return Source(co.reshape(-1, 3) @ rot.T + m[:3, 3], lv[corner], corner, uv.reshape(-1, 2), normal)


def loose_parts(src: Source) -> np.ndarray:
    """the loose part number of every face, vertices nearer than WELD counted as one"""
    n = len(src.co)
    kd = kdtree.KDTree(n)
    for i, p in enumerate(src.co):
        kd.insert(p, i)
    kd.balance()
    parent = list(range(n))

    def find(i: int) -> int:
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    def join(a: int, b: int) -> None:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[max(ra, rb)] = min(ra, rb)

    for i, p in enumerate(src.co):
        for _, j, _ in kd.find_range(p, WELD):
            join(i, j)
    for a, b, c in src.tri.tolist():
        join(a, b)
        join(a, c)
    root = np.array([find(i) for i in range(n)])
    return np.unique(root[src.tri[:, 0]], return_inverse=True)[1]


def tread_circle(p: np.ndarray, cx: float, cz: float) -> tuple[float, float, float]:
    """the circle through the outermost point of each of 72 sectors round (cx, cz): its middle and radius"""
    for _ in range(3):
        r = np.hypot(p[:, 0] - cx, p[:, 2] - cz)
        sec = ((np.arctan2(p[:, 2] - cz, p[:, 0] - cx) + math.pi) / (2 * math.pi) * 72).astype(int) % 72
        rim = np.array([p[sec == k][np.argmax(r[sec == k])] for k in range(72) if (sec == k).any()])
        a = np.c_[2 * rim[:, 0], 2 * rim[:, 2], np.ones(len(rim))]
        sol = np.linalg.lstsq(a, rim[:, 0] ** 2 + rim[:, 2] ** 2, rcond=None)[0]
        cx, cz = float(sol[0]), float(sol[1])
    return cx, cz, float(math.sqrt(sol[2] + cx * cx + cz * cz))


def in_zone(p: np.ndarray, cx: float, cz: float, sy: int, zone_r: float, y0: float) -> np.ndarray:
    """which points lie inside a wheel's cylinder (round its axle, on its side of the truck from y0 outward)"""
    return (np.hypot(p[..., 0] - cx, p[..., 2] - cz) <= zone_r) & (p[..., 1] * sy > y0)


def wheel_pieces(src: Source, part: np.ndarray, skip: set[int], cx: float, cz: float, sy: int, zone_r: float) -> np.ndarray:
    """the faces of every small loose part that belongs to the wheel at (cx, cz): wholly inside its cylinder, and either
    reaching outside the wall line or hugging the axle"""
    keep = np.zeros(len(part), bool)
    for k in np.unique(part):
        if k in skip:
            continue
        sel = part == k
        p = src.co[np.unique(src.tri[sel])]
        if not in_zone(p, cx, cz, sy, zone_r, ZONE_Y0).all():
            continue
        if (p[:, 1] * sy).max() > WALL_Y or np.hypot(p[:, 0] - cx, p[:, 2] - cz).max() <= STUB_R:
            keep |= sel
    return keep


def measure(src: Source, faces: np.ndarray, sx: int, sy: int, cx: float, cz: float) -> Wheel:
    p = src.co[np.unique(src.tri[faces])]
    cx, cz, _ = tread_circle(p, cx, cz)
    r = np.hypot(p[:, 0] - cx, p[:, 2] - cz)
    return Wheel(sx, sy, faces, cx, float((p[:, 1].min() + p[:, 1].max()) / 2), cz, float(r.max()), float(cz - p[:, 2].min()))


def find_wheels(src: Source, part: np.ndarray) -> tuple[int, dict[tuple[int, int], Wheel]]:
    """the housing's part number and the whole wheels by corner (each with its small loose parts)"""
    count = np.bincount(part)
    body = int(np.argmax(count))
    mains = [int(k) for k in np.argsort(-count) if k != body and count[k] >= MIN_WHEEL_FACES]
    wheels: dict[tuple[int, int], Wheel] = {}
    for k in mains:
        p = src.co[np.unique(src.tri[part == k])]
        size = p.max(0) - p.min(0)
        if not (abs(size[0] - size[2]) < 0.05 and size[1] < 0.3 * size[0]):
            stop(f"loose part {k} ({count[k]} faces) is not a wheel: its box is {size.round(3)}")
        mid = (p.max(0) + p.min(0)) / 2
        sx, sy = (1 if mid[0] > 0 else -1), (1 if mid[1] > 0 else -1)
        zone_r = float(np.hypot(p[:, 0] - mid[0], p[:, 2] - mid[2]).max()) + ZONE_PAD
        faces = (part == k) | wheel_pieces(src, part, {body, *mains}, float(mid[0]), float(mid[2]), sy, zone_r)
        wheels[(sx, sy)] = measure(src, faces, sx, sy, float(mid[0]), float(mid[2]))
    return body, wheels


def broken_corner(src: Source, part: np.ndarray, body: int, wheels: dict[tuple[int, int], Wheel]) -> tuple[Wheel, Wheel, np.ndarray]:
    """the corner with no whole wheel: (the wheel to stand there: the same side's clean wheel mirrored along x, the
    clean wheel it is copied from, the faces to take out of the source)"""
    missing = [c for c in CORNERS if c not in wheels]
    if len(missing) != 1:
        stop(f"expected three whole wheels and one broken, found {len(wheels)} whole")
    sx, sy = missing[0]
    donor = wheels.get((-sx, sy))
    if donor is None:
        stop("no whole wheel on the broken wheel's side to mirror")
    cx, cz, zone_r = -donor.cx, donor.cz, donor.rmax + ZONE_PAD
    fused = (part == body) & in_zone(src.co[src.tri], cx, cz, sy, zone_r, WALL_Y).all(1)
    reach = (part == body) & in_zone(src.co[src.tri], cx, cz, sy, zone_r, WALL_Y).any(1) & ~fused
    taken = {body} | {int(k) for w in wheels.values() for k in np.unique(part[w.faces])}
    pieces = wheel_pieces(src, part, taken, cx, cz, sy, zone_r)
    gone = fused | pieces
    old = measure(src, gone, sx, sy, cx, cz)
    print(f"SPLIT broken corner ({sx:+d}, {sy:+d}): {int(fused.sum())} housing faces and {int(pieces.sum())} loose faces taken out, "
          f"{int(reach.sum())} housing faces that only reach into the cylinder stay; the old wheel's axle x {old.cx:.4f} z {old.cz:.4f}, "
          f"the clean one's mirror x {cx:.4f} z {cz:.4f}")
    if int(fused.sum()) < MIN_WHEEL_FACES or math.hypot(old.cx - cx, old.cz - cz) > 0.01:
        stop("the broken wheel is not where the mirror of the clean one is")
    return Wheel(sx, sy, donor.faces, old.cx, donor.cy, old.cz, donor.rmax, donor.roll_r), donor, gone


def make_object(name: str, src: Source, faces: np.ndarray, origin: np.ndarray, mat: bpy.types.Material, mirror: bool = False) -> bpy.types.Object:
    """a mesh object of the source's faces `faces`, its origin at `origin` (world); mirror: flipped along x about the
    origin of the part it is copied from (the caller passes that part's origin and moves the object afterwards)"""
    tri, corner = src.tri[faces], src.corner[faces]
    if mirror:
        tri, corner = tri[:, ::-1], corner[:, ::-1]
    used, flat = np.unique(tri, return_inverse=True)
    flip = np.array([-1.0, 1.0, 1.0]) if mirror else np.ones(3)
    me = bpy.data.meshes.new(name)
    me.from_pydata(((src.co[used] - origin) * flip).tolist(), [], flat.reshape(-1, 3).tolist())
    me.uv_layers.new(name="UVMap").data.foreach_set("uv", src.uv[corner.ravel()].ravel().astype(np.float32))
    me.polygons.foreach_set("use_smooth", np.ones(len(tri), bool))
    me.normals_split_custom_set((src.normal[corner.ravel()] * flip).tolist())
    me.materials.append(mat)
    me.update()
    if me.validate():
        stop(f"the mesh of {name} needed fixing")
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = origin.tolist()
    return ob


def split(src_ob: bpy.types.Object) -> tuple[Source, dict]:
    """builds the housing and the four wheels beside the source object; returns the source's numbers and what was made"""
    src = read_source(src_ob)
    part = loose_parts(src)
    body, wheels = find_wheels(src, part)
    print(f"SPLIT source {len(src.tri)} faces in {part.max() + 1} loose parts; housing part {int((part == body).sum())} faces; "
          f"whole wheels at {sorted(wheels)}")
    new, donor, gone = broken_corner(src, part, body, wheels)
    mat = src_ob.material_slots[0].material
    names = (src_ob.name, src_ob.data.name)
    src_ob.name, src_ob.data.name = "split_source", "split_source"
    housing_faces = ~gone
    for w in wheels.values():
        housing_faces &= ~w.faces
    housing = make_object(names[0], src, housing_faces, np.array(src_ob.matrix_world.translation), mat)
    housing.data.name = names[1]
    made = {"housing": housing, "wheels": [], "mirrored": CORNERS.index((new.sx, new.sy)), "donor": CORNERS.index((donor.sx, donor.sy)),
            "faces": {housing.name: int(housing_faces.sum())}, "roll_r": []}
    for i, c in enumerate(CORNERS):
        w = wheels.get(c, new)
        cut_at = donor if w is new else w
        ob = make_object(f"{WHEEL_NAME}{i}", src, w.faces, np.array([cut_at.cx, cut_at.cy, cut_at.cz]), mat, mirror=w is new)
        ob.parent = housing
        ob.location = (np.array([w.cx, w.cy, w.cz]) - np.array(housing.location)).tolist()
        made["wheels"].append(ob)
        made["faces"][ob.name] = int(w.faces.sum())
        made["roll_r"].append(w.roll_r)
        print(f"SPLIT {ob.name} corner ({w.sx:+d}, {w.sy:+d}){' MIRRORED from wheel ' + str(made['donor']) if w is new else ''}: {int(w.faces.sum())} faces, "
              f"axle x {w.cx:.4f} y {w.cy:.4f} z {w.cz:.4f}, largest radius {w.rmax:.4f}, rolling radius (axle above its lowest point) {w.roll_r:.4f}")
    bpy.data.objects.remove(src_ob)
    return src, made


def image_hashes() -> list[tuple[str, int, int, str]]:
    """the packed image files: (name, width, height, the hash of the file's bytes)"""
    return sorted((im.name, im.size[0], im.size[1], hashlib.sha1(im.packed_file.data).hexdigest()) for im in bpy.data.images if im.packed_file)


def export(path: str, obs: list[bpy.types.Object]) -> None:
    for o in bpy.data.objects:
        o.select_set(o in obs)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_apply=False,
                              export_normals=True, export_tangents=False, export_texcoords=True, export_materials="EXPORT",
                              export_image_format="AUTO", export_vertex_color="NONE", export_animations=False, export_skins=False,
                              export_morph=False, export_extras=False)


def corner_tree(src: Source) -> kdtree.KDTree:
    """the source's corners by place (corner i of the tree is src.tri.ravel()[i], src.corner.ravel()[i])"""
    kd = kdtree.KDTree(len(src.corner) * 3)
    for i, v in enumerate(src.tri.ravel()):
        kd.insert(src.co[v], i)
    kd.balance()
    return kd


def corner_match(src: Source, kd: kdtree.KDTree, ob: bpy.types.Object, back) -> tuple[int, int, float]:
    """every corner of a written part against the source: (corners, corners with no source corner at the same place and
    UV, the largest angle in degrees between a corner's normal and the source's). back(p, n) undoes a mirror."""
    got = read_source(ob)
    flat_c = src.corner.ravel()
    lost, worst = 0, 0.0
    for v, c in zip(got.tri.ravel(), got.corner.ravel()):
        p, n = back(got.co[v], got.normal[c])
        best = -2.0
        for _, i, _ in kd.find_range(p, 3e-5):
            if np.abs(src.uv[flat_c[i]] - got.uv[c]).max() < 1e-4:
                best = max(best, float(src.normal[flat_c[i]] @ n))
        if best < -1.5:
            lost += 1
        else:
            worst = max(worst, math.degrees(math.acos(min(1.0, best))))
    return len(got.corner) * 3, lost, worst


def verify(path: str, src: Source, made: dict, images: dict) -> None:
    """reads the written GLB into an empty file and prints and checks what is in it"""
    faces, mirrored, donor, donor_at = made["faces"], made["mirrored"], made["donor"], None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    bpy.context.view_layer.update()
    obs = {o.name: o for o in bpy.data.objects}
    housing = next((o for o in obs.values() if o.parent is None), None)
    wheels = [obs.get(f"{WHEEL_NAME}{i}") for i in range(4)]
    if housing is None or housing.type != "MESH" or None in wheels or len(obs) != 5 or any(w.parent is not housing for w in wheels):
        stop(f"the GLB holds {sorted(obs)}: expected the housing and four wheel children")
    mats = {s.material.name for o in obs.values() for s in o.material_slots}
    print(f"CHECK {os.path.basename(path)} {os.path.getsize(path) / 1e6:.2f} MB: objects {sorted(obs)}, materials {sorted(mats)}, "
          f"images {sorted(bpy.data.images.keys())}")
    if image_hashes() != images or len(mats) != 1:
        stop(f"the images or the material are not the source's: {image_hashes()} against {images}")
    print(f"CHECK images: {len(images)} files with the source's names, sizes and bytes ({', '.join(f'{n} {w}x{h}' for n, w, h, _ in images)})")
    total = 0
    for o in [housing] + wheels:
        w = read_source(o)
        org = np.array(o.matrix_world.translation)
        total += len(w.tri)
        print(f"CHECK {o.name} (mesh {o.data.name}, parent {o.parent.name if o.parent else None}): {len(w.tri)} faces, {len(w.co)} vertices, "
              f"origin {org.round(4).tolist()}, box {w.co.min(0).round(4).tolist()} .. {w.co.max(0).round(4).tolist()}")
        if len(w.tri) != faces[o.name]:
            stop(f"{o.name} has {len(w.tri)} faces, built {faces[o.name]}")
        i = wheels.index(o) if o in wheels else -1
        if i == donor:
            donor_at = org
        if i >= 0:
            cx, cz, r = tread_circle(w.co, org[0], org[2])
            print(f"CHECK   its tread circle: middle {cx - org[0]:+.5f}, {cz - org[2]:+.5f} from the origin, radius {r:.4f}; "
                  f"rolling radius {org[2] - w.co[:, 2].min():.4f}")
            if math.hypot(cx - org[0], cz - org[2]) > 2e-4:
                stop(f"{o.name}'s origin is not on its axle")
    kd = corner_tree(src)
    for o in [housing] + wheels:
        i = wheels.index(o) if o in wheels else -1
        org = np.array(o.matrix_world.translation)
        flip = np.array([-1.0, 1.0, 1.0])
        back = (lambda p, n, org=org: ((p - org) * flip + donor_at, n * flip)) if i == mirrored else (lambda p, n: (p, n))
        n, lost, worst = corner_match(src, kd, o, back)
        print(f"CHECK {o.name}: {n} corners, {lost} without a source corner at the same place and UV, normals within {worst:.2f} degrees")
        if lost or worst > 2.0:
            stop(f"{o.name} does not match the source")
    print(f"CHECK total {total} faces (source {len(src.tri)}); rolling radius of the wheels {[round(r, 4) for r in made['roll_r']]}, "
          f"mean {sum(made['roll_r']) / 4:.4f} model units")
    print("SPLIT OK", path)


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    source, result = (argv[0] if argv else SOURCE), (argv[1] if len(argv) > 1 else RESULT)
    if not os.path.isfile(source):
        stop(f"no {source}")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=source)
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    if len(meshes) != 1 or len(bpy.data.objects) != 1 or len(meshes[0].material_slots) != 1:
        stop(f"{source} is not one mesh with one material")
    images = image_hashes()
    src, made = split(meshes[0])
    export(result, [made["housing"]] + made["wheels"])
    verify(result, src, made, images)


main()
