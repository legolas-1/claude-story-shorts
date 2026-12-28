"""23_sea_train_long_legs: the seaside town's own pieces (kit-docs 40, 41). placements.ts gives the Blender library
pieces (benches, stalls, crates, barrels, rope, the cafe table); this file builds what a list cannot say, from the
same data the three.js kit draws (engine/kits/seaside/places.ts, carried in the take's layout as ctx.L):

  the ground       shingle beach, the wet bank down to the seabed, the sand shelf under the cliffs
  the sea          turquoise water at the take's tide level, foam bands at the surf line
  the promenade    sea wall, coping, paving, the turquoise railing with its posts, the steps to the beach
  the cliffs       the chalk mass and its turf cap behind the Meshy sections, far green headlands
  Meshy models     every still model of the town (MESHY_STATIC), recoloured copies by hue turn (a Hue/Saturation
                   node, which the three.js exporter translates), the poster boards' lettering
  the sea train    the Meshy body and wheel trucks, the shiny iron legs, tie rods and collars (TRAIN_PARTS), its
                   group keyed every frame from the take's extra.train. Each truck is the split model (split_truck.py
                   writes wheel_truck_split.glb: the housing and four wheels with their origins on their axles); the
                   wheels turn by the take's extra.roll, the metres the car has rolled (key)
  movers           boats afloat, fishing boats under sail, gulls, the paddle steamer (extra.movers), keyed every frame
  the ticket stall booth23.py at places.json "booth" {x, z, yaw} (it replaces the TICKETS TO THE SEA board)
  the shore        shore23.json: deck chairs, windbreaks, nets, pots, a boat, a bathing machine ... (shore23.py builds the
                   code-made kinds, dressing() here the library and Meshy ones); built LAST, so every object made before
                   keeps its name (tools/threejs_set/web/set_fixes.js hides some by name)

Coordinates are three.js (x along the coast, y up, z toward the land); everything hangs under ctx.T.
"""
from __future__ import annotations

import json
import math
import os

import bpy
from mathutils import Vector

from bsk import mats, stage, th

import booth23
import shore23
from geo23 import ground_y

PUBLIC = os.path.dirname(th.LIB_DIR)                            # ricks/public/models
# shore.tsx numbers (the kit's constants; the take's layout carries the story's own)
BEACH_Z0, BEACH_Z1, BANK_Z, SEABED_Y = 2.0, 16.0, -18.0, -3.0
PROM_Y, PROM_Z1, CLIFF_X, CLIFF_Z, SHELF_Y, CLIFF_H = 1.4, 24.0, 52.0, 3.0, -2.2, 15.0
STEPS_X, X0 = 13.5, -200.0
# props.tsx POSTER (the poster board's face in model units) and meshy.tsx REAL.board (metres per model unit)
POSTER = {"y": 1.33, "w": 1.52, "h": 0.9, "z": 0.05}
REAL_BOARD = 1.35
# the material prefix of each Meshy model, named for what it is (the quality pass and the renderer's looks read it)
KIND = {"bathing_hut": "paint_hut", "terrace_house": "plaster_house", "seaside_cafe": "paint_cafe", "promenade_lamp": "paint_lamp",
        "pier_section": "wood_pier", "pier_pavilion": "paint_pavilion", "ticket_kiosk": "paint_kiosk", "chalk_cliff": "stone_chalk",
        "rail_track": "stone_rail", "buffer_stop": "paint_buffer", "poster_board": "wood_board", "rowing_boat": "paint_boat",
        "beach_chairs": "paint_chairs", "sailing_boat": "paint_sail", "seagull": "feather_gull", "wheel_truck": "paint_truck",
        "wheel_truck_split": "paint_truck",
        "sea_train_body": "paint_train", "ship_wheel": "wood_wheel", "beach_coach": "paint_coach", "parasol": "cloth_parasol", "steamer": "paint_steamer"}

_SOURCES: dict[tuple[str, int], list] = {}   # (file, hue) -> the first import (later uses are copies, meshes shared)


def _hue_turn(mat: bpy.types.Material, deg: float) -> None:
    """turn the painted colours deg round the wheel: a Hue/Saturation node between the colour map and the BSDF"""
    nt = mat.node_tree
    p = th.principled(mat)
    if p is None or not p.inputs["Base Color"].is_linked:
        return
    link = p.inputs["Base Color"].links[0]
    hs = nt.nodes.new("ShaderNodeHueSaturation")
    hs.inputs["Hue"].default_value = (0.5 + deg / 360.0) % 1.0
    nt.links.new(link.from_socket, hs.inputs["Color"])
    nt.links.new(hs.outputs["Color"], p.inputs["Base Color"])


def _source(file: str, hue: int) -> list:
    """the Meshy GLB imported once per (file, hue), its materials named for what they are"""
    key = (file, hue)
    if key in _SOURCES:
        return th.copies(_SOURCES[key])
    objs = th.import_glb(os.path.join(PUBLIC, file + ".glb"))
    base = os.path.basename(file)
    seen: set = set()
    for o in objs:
        for slot in getattr(o, "material_slots", []):
            m = slot.material
            if m is None or m.name in seen:
                continue
            m.name = f"{KIND.get(base, 'paint_' + base)}_h{hue}_{len(seen)}"
            seen.add(m.name)
            if hue:
                _hue_turn(m, hue)
    _SOURCES[key] = objs
    # the first use takes the import itself, its native matrices kept for later copies
    return objs


def meshy(name: str, parent, file: str, hue: int, p, rot_y: float, rot, s: float):
    """one Meshy model as the kit's <Meshy>: at p, turned rotY, tilted rot inside, scaled s (metres per model unit).
    Returns (outer, inner): outer carries p and rotY, inner the tilt."""
    outer = th.group(name, parent, tuple(p), (0.0, rot_y, 0.0))
    inner = th.group(name + "_tilt", outer, (0, 0, 0), tuple(rot), s)
    th.parent_keep(_source(file, int(hue)), th.native(name + "_n", inner))
    return outer, inner


def _rod(name: str, parent, mat, a, b, r: float):
    """a cylinder of radius r from a to b (three.js numbers in the parent's frame)"""
    A, B = Vector(a), Vector(b)
    d = B - A
    q = Vector((0.0, 1.0, 0.0)).rotation_difference(d.normalized())
    e = q.to_euler("ZYX")
    return th.piece(name, parent, mat, "cyl", tuple((A + B) / 2), (r, d.length, r), (e.x, e.y, e.z), segs=12)


# ---------------------------------------------------------------- the ground, the sea, the promenade, the cliffs
def quad(name: str, T, mat, x0: float, x1: float, z0: float, z1: float, y: float):
    """a flat rectangle at height y (three.js numbers), facing up, UVs a metre each"""
    verts = [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]
    ob = th.mesh_from(name, verts, [(0, 3, 2, 1)], T, mat)
    uv = ob.data.uv_layers.new(name="UVMap")
    for loop in ob.data.loops:
        x, _, z = verts[loop.vertex_index]
        uv.data[loop.index].uv = (x - x0, z - z0)
    return ob


def waterline(level: float) -> float:
    """shore.tsx waterlineZ: where the sea meets the bank at this level"""
    return BEACH_Z0 + max(SEABED_Y, min(0.0, level)) * (BEACH_Z0 - BANK_Z) / -SEABED_Y


def ground_and_sea(T, level: float) -> None:
    shingle = mats.plain("stone_shingle", "#d6bf93", rough=0.9, vary=0.2, scale=40.0)
    bank = mats.plain("stone_wet_sand", "#b8996a", rough=0.55, vary=0.14, scale=18.0)
    bed = mats.plain("stone_seabed", "#a88c5e", rough=0.8, vary=0.1, scale=6.0)
    W, XC = CLIFF_X + 260, (CLIFF_X - 260) / 2
    th.piece("ground_shingle", T, shingle, "box", (XC, -1.5, (BEACH_Z0 + BEACH_Z1) / 2), (W, 3.0, BEACH_Z1 - BEACH_Z0), bevel=0.05)
    L, a = math.hypot(BEACH_Z0 - BANK_Z, SEABED_Y), math.atan2(-SEABED_Y, BEACH_Z0 - BANK_Z)
    th.piece("ground_bank", T, bank, "box", (XC, SEABED_Y / 2 - 0.2 * math.cos(a), (BEACH_Z0 + BANK_Z) / 2 - 0.2 * math.sin(a)),
             (W, 0.4, L), (-a, 0, 0), bevel=0.05)
    mats.ground(T, "ground_seabed", 1400.0, bed, y=SEABED_Y, centre=(0.0, -300.0))
    sand = mats.plain("stone_shelf_sand", "#c9ab76", rough=0.6, vary=0.15, scale=12.0)
    th.piece("ground_shelf", T, sand, "box", (CLIFF_X + 110, SHELF_Y - 0.5, CLIFF_Z - 10), (220, 1, 22), bevel=0.05)
    # the sea: turquoise water with a soft swell pattern, foam bands at the surf line; both in groups keyed to the
    # take's tide (key(): the sea's level, the foam's level and surf line), built at the layout's LEVEL
    sea = mats.plain("water_sea", "#19b6c9", rough=0.12, vary=0.1, scale=0.4)
    sg = th.group("sea", T)
    quad("sea_surface", sg, sea, -1200.0, 1200.0, -1200.0, 3.0, level)
    foam = mats.plain("foam_surf", "#f4fbfa", rough=0.7, vary=0.25, scale=9.0)
    fg = th.group("foam", T)
    wz = waterline(level)
    for i, d in enumerate((0.0, 1.1, 2.4)):
        th.piece(f"foam_band_{i}", fg, foam, "box", ((CLIFF_X - 200) / 2, level + 0.03 + i * 0.004, wz - d - 0.5),
                 (CLIFF_X + 200, 0.02, 1.3 - i * 0.25), shadow=False)
    # far green headlands, so the sea never ends in an empty line
    far = mats.plain("grass_far_headland", "#86b09a", rough=0.9, vary=0.12, scale=0.08)
    for i, (x, z, r) in enumerate(((-240, -260, 50), (-110, -290, 34), (230, -250, 44))):
        th.piece(f"far_headland_{i}", T, far, "sph", (x, SEABED_Y - r * 0.8, z), (1.9 * r, r, r), shadow=False)


def promenade(T) -> None:
    wall = mats.plain("stone_seawall", "#e2d3b6", rough=0.8, vary=0.14, scale=6.0)
    coping = mats.plain("stone_coping", "#f1e6cf", rough=0.7, vary=0.1, scale=8.0)
    pave = mats.pbr("stone_paving", "ground/cobblestone_square_diff.jpg", "ground/cobblestone_square_nor.jpg", rough=0.8, scale=0.6, bump=0.4)
    rail = mats.plain("paint_railing", "#2fa7a0", rough=0.35, vary=0.06, scale=10.0)
    step = mats.plain("stone_steps", "#e6d8bd", rough=0.8, vary=0.12, scale=8.0)
    W = CLIFF_X - 4 - X0
    XC = X0 + W / 2
    th.piece("prom_wall", T, wall, "box", (XC, PROM_Y / 2 - 0.2, BEACH_Z1 + 0.3), (W, PROM_Y + 0.4, 0.6), bevel=0.04)
    th.piece("prom_coping", T, coping, "box", (XC, PROM_Y + 0.06, BEACH_Z1 + 0.3), (W, 0.14, 0.8), bevel=0.03)
    quad("prom_paving", T, pave, X0, X0 + W, BEACH_Z1 + 0.6, 70.0, PROM_Y)
    for i, (a, b) in enumerate(((X0, STEPS_X - 1.75), (STEPS_X + 1.75, X0 + W))):
        th.piece(f"railing_top_{i}", T, rail, "box", ((a + b) / 2, PROM_Y + 1.05, BEACH_Z1 + 0.3), (b - a, 0.08, 0.1), bevel=0.02)
        th.piece(f"railing_mid_{i}", T, rail, "box", ((a + b) / 2, PROM_Y + 0.6, BEACH_Z1 + 0.3), (b - a, 0.05, 0.06), bevel=0.015)
    for i in range(84):
        px = X0 + 2 + i * 3
        if abs(px - STEPS_X) > 1.7:
            th.piece(f"railing_post_{i}", T, rail, "box", (px, PROM_Y + 0.55, BEACH_Z1 + 0.3), (0.09, 1.0, 0.09), bevel=0.02)
    for dx in (-1.75, 1.75):
        th.piece(f"railing_gate_{dx:+.0f}", T, rail, "box", (STEPS_X + dx, PROM_Y + 0.55, BEACH_Z1 + 0.3), (0.12, 1.1, 0.12), bevel=0.025)
    for k in range(6):
        th.piece(f"prom_step_{k}", T, step, "box", (STEPS_X, 0.115 + k * 0.23, BEACH_Z1 - 0.2 - (5 - k) * 0.32), (3.3, 0.23, 0.36), bevel=0.03)


def cliffs(T) -> None:
    chalk = mats.plain("stone_chalk_mass", "#e9ece8", rough=0.85, vary=0.12, scale=1.5)
    turf = mats.plain("grass_cliff_turf", "#6fb24a", rough=0.9, vary=0.18, scale=2.0)
    th.piece("cliff_mass", T, chalk, "box", (CLIFF_X + 110, (CLIFF_H + SEABED_Y) / 2, CLIFF_Z + 33.5), (220, CLIFF_H - SEABED_Y, 55), bevel=0.3)
    th.piece("cliff_turf", T, turf, "box", (CLIFF_X + 110, CLIFF_H + 0.15, CLIFF_Z + 33.4), (221, 0.7, 55.6), bevel=0.2)
    th.piece("cliff_spur_mass", T, chalk, "box", (CLIFF_X + 3.2, (CLIFF_H * 0.6 + SEABED_Y) / 2, -1.5), (5, CLIFF_H * 0.6 - SEABED_Y, 9.4), bevel=0.2)
    th.piece("cliff_slope", T, turf, "box", (CLIFF_X - 6, CLIFF_H / 2 - 1.5, CLIFF_Z + 40), (22, 1, 38), (0, 0, 1.0), bevel=0.2)
    # the white windmill on the cliff top (its sails turn: key)
    mill = th.group("windmill", T, (CLIFF_X + 34, CLIFF_H + 0.6, CLIFF_Z + 14))
    th.piece("windmill_tower", mill, mats.plain("plaster_windmill", "#f3ead8", rough=0.8, vary=0.08, scale=4.0), "cyl", (0, 3.2, 0), (1.9, 6.4, 1.9), segs=10)
    th.piece("windmill_cap", mill, mats.plain("paint_windmill_cap", "#3f5f8a", rough=0.5, vary=0.08, scale=4.0), "cone", (0, 7.1, 0), (1.8, 1.6, 1.8), segs=10)
    hub = th.group("windmill_sails", mill, (0, 6.2, -2.0))
    sail = mats.plain("wood_windmill_sail", "#fff8e8", rough=0.7, vary=0.1, scale=6.0)
    for k in range(4):
        a = k * math.pi / 2
        th.piece(f"windmill_sail_{k}", hub, sail, "box", (math.cos(a + math.pi / 2) * 2.6, math.sin(a + math.pi / 2) * 2.6, 0),
                 (1.0, 5.0, 0.08), (0, 0, a), bevel=0.02)


# ---------------------------------------------------------------- the Meshy town, the boards' lettering
def town(T, L: dict) -> None:
    # places.json "moved": a still model of the take's layout stood somewhere else (only with the SZ switch on; the
    # people layer's twin of the same move: engine/kits/seaside/places.ts MACHINE_1)
    moved = {} if os.environ.get("SZ") == "0" else (_set_json("places.json").get("moved") or {})
    for m in L.get("MESHY_STATIC", []):
        mv = moved.get(m["id"])
        p = [float(mv["x"]), ground_y(float(mv["z"])) + float(mv.get("lift", 0.02)), float(mv["z"])] if mv else m["p"]
        meshy(m["id"], T, m["file"], m["hue"], p, float(mv.get("yaw", m["rotY"])) if mv else m["rotY"], m["rot"], m["s"])
    ink = mats.plain("paint_letters", "#2b2d36", rough=0.6, vary=0.04, scale=20.0)
    for i, b in enumerate(L.get("BOARDS", [])):
        u = REAL_BOARD * b["s"]
        g = th.group(f"board_face_{i}", T, tuple(b["p"]), (0.0, b["rotY"], 0.0))
        bg = mats.plain(f"paint_poster_{i}", b["bg"], rough=0.7, vary=0.06, scale=8.0)
        th.piece(f"board_poster_{i}", g, bg, "box", (0, POSTER["y"] * u, POSTER["z"] * u + 0.004), (POSTER["w"] * u, POSTER["h"] * u, 0.006), shadow=False)
        n = len(b["lines"])
        lh = POSTER["h"] * u * 0.8 / n
        for j, text in enumerate(b["lines"]):
            y = POSTER["y"] * u + POSTER["h"] * u * 0.4 - lh * (j + 0.5)
            _letters(f"board_text_{i}_{j}", g, ink, text, (0, y, POSTER["z"] * u + 0.011), lh * 0.78, POSTER["w"] * u * 0.9)


def _letters(name: str, parent, mat, text: str, p, height: float, max_w: float) -> None:
    """a line of painted lettering as a flat mesh, centred at p (three.js, facing +z), at most max_w wide"""
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = text
    cu.align_x, cu.align_y = "CENTER", "CENTER"
    cu.extrude = 0.0
    cu.size = 1.0
    tmp = bpy.data.objects.new(name + "_tmp", cu)
    bpy.context.scene.collection.objects.link(tmp)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    bpy.data.objects.remove(tmp)
    xs = [v.co.x for v in me.vertices] or [0.0]
    ys = [v.co.y for v in me.vertices] or [0.0]
    w, h = max(xs) - min(xs), max(ys) - min(ys)
    k = min(height / max(h, 1e-3), max_w / max(w, 1e-3))
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    # font space (x right, y up) is the three-space parent's xy plane (facing +z, toward the viewer)
    for v in me.vertices:
        v.co = Vector(((v.co.x - cx) * k, (v.co.y - cy) * k, 0.0))
    ob = th.new_object(name, me, parent, mat)
    th.place(ob, tuple(p), (0, 0, 0), 1.0)
    ob.visible_shadow = False


# ---------------------------------------------------------------- the sea train and the movers
PARK = (0.0, -400.0, 0.0)      # where the car not in use waits, far under the world
DECK_L, BODY_DECK = 6.8, 0.55  # train.tsx DECK_L, BODY.deck
REAL_WHEEL, REAL_COACH = 0.66, 2.1
COACH_BOARD = {"halfW": 1.09, "signY": 1.42, "soldY": 2.0, "w": 1.4, "h": 0.44, "d": 0.04}   # props.tsx COACH, BOARD
# split_truck.py: a model's twin cut into parts that move is <file>_split.glb; its wheels' meshes are truck_wheel_0..3
SPLIT, WHEEL_MESH = "_split", "truck_wheel_"
# the most a wheel turns from one frame to the next: a third of the 36 degrees between two of its ten spokes. A picture
# has no blur on the set, so past half that gap (18 degrees a frame) the spokes read as standing still or turning
# backwards; the car's run down the beach is up to 44 degrees a frame of true rolling (frames 107-168 are over the
# limit, the coast line's 6.5 degrees a frame never is). None: true rolling on every frame.
WHEEL_MAX_STEP: float | None = math.radians(12.0)


def _split_twin(file: str) -> str:
    """the model's split twin when split_truck.py has written one (the wheel truck: housing + wheels), else the model"""
    return file + SPLIT if os.path.isfile(os.path.join(PUBLIC, file + SPLIT + ".glb")) else file


def truck_wheels(outer, name: str, s: float) -> list[tuple]:
    """the wheels of one split truck as (object, rolling radius in metres), named <truck>_wheel_<n>. Each wheel hangs
    under the housing with its origin on its axle and the axle along its own Y (the model's Y), so its turn is one
    Euler angle; its rolling radius is its axle's height over its lowest point, times the truck's scale s."""
    out = []
    for o in outer.children_recursive:
        if o.type != "MESH" or not o.data.name.startswith(WHEEL_MESH):
            continue
        o.name = f"{name}_wheel_{o.data.name[len(WHEEL_MESH):]}"
        o.rotation_mode = "XYZ"
        out.append((o, -min(v.co.z for v in o.data.vertices) * s))
    return sorted(out, key=lambda w: w[0].name)


def one_car(T, parts: dict, tag: str, iron, flag) -> dict:
    """one sea train from a TRAIN_PARTS entry: the Meshy body and trucks (their wheels listed for key), the shiny iron
    legs, rods and collars"""
    car = th.group(f"train{tag}", T, PARK)
    wheels: list[tuple] = []
    for i, m in enumerate(parts["meshy"]):
        name = f"train{tag}_{m['k']}_{i}"
        outer, _inner = meshy(name, car, _split_twin(m["file"]), 0, m["p"], m["rotY"], (0, 0, 0), m["s"])
        wheels += truck_wheels(outer, name, m["s"])
    for i, (a, b, r) in enumerate(parts["rods"]):
        _rod(f"train{tag}_rod_{i}", car, iron, a, b, r)
    for i, c in enumerate(parts["collars"]):
        th.piece(f"train{tag}_collar_{i}", car, iron, "cyl", tuple(c), (0.14, 0.16, 0.14), segs=16)
    a, b = parts["pole"]
    _rod(f"train{tag}_pole", car, iron, a, b, 0.03)
    pen = th.group(f"train{tag}_pennant", car, (b[0] + 0.02, b[1] - 0.25, b[2]))
    th.mesh_from(f"train{tag}_pennant_cloth", [(0, 0.15, 0), (0, -0.15, 0), (1.3, 0, 0)], [(0, 1, 2)], pen, flag)
    return {"car": car, "pennant": pen, "wheels": wheels}


def train(T, L: dict) -> dict:
    """the car as first built (5.6 m legs) and rebuilt on longer legs (6.6 m), the ship's wheel on the tall one"""
    both = L.get("TRAIN_PARTS") or []
    if len(both) < 2:
        raise SystemExit("set.py: the take's layout needs two TRAIN_PARTS (layout.ts: LEGS and LEGS2)")
    iron = mats.metal("iron_train_legs", "#5b6672", rough=0.28)
    flag = mats.plain("cloth_train_pennant", "#f4c63a", rough=0.8, vary=0.08, scale=6.0)
    cars = [one_car(T, both[0], "", iron, flag), one_car(T, both[1], "_tall", iron, flag)]
    legs2 = float(L.get("LEGS2", 6.6))
    wheel = th.group("ship_wheel_mount", cars[1]["car"], PARK)
    meshy("ship_wheel", wheel, "meshy/23_sea_train_long_legs/ship_wheel", 0, (0, 0, 0), 0.0, (0, 0, 0), REAL_WHEEL)
    return {"cars": cars, "wheel": wheel, "wheel_at": (0.0, legs2 + BODY_DECK, -DECK_L / 2 + 0.55)}


def _board(name: str, parent, lines: list, bg: str, p, scale=(1.0, 1.0)) -> None:
    """a painted board (props.tsx BOARD, 1.4 x 0.44 m) with lettering on its +z face, centred at p"""
    w, h = COACH_BOARD["w"] * scale[0], COACH_BOARD["h"] * scale[1]
    mat = mats.plain(f"paint_{name}", bg, rough=0.6, vary=0.06, scale=8.0)
    th.piece(name, parent, mat, "box", tuple(p), (w, h, COACH_BOARD["d"]), bevel=0.012)
    ink = mats.plain("paint_letters", "#2b2d36", rough=0.6, vary=0.04, scale=20.0)
    lh = h * 0.8 / len(lines)
    for j, text in enumerate(lines):
        _letters(f"{name}_text_{j}", parent, ink, text, (p[0], p[1] + h * 0.4 - lh * (j + 0.5), p[2] + COACH_BOARD["d"] / 2 + 0.004), lh * 0.78, w * 0.88)


def coach(T, L: dict) -> dict:
    """the captain's Meshy beach coach under the cliffs with its LOW TIDE ONLY boards (both sides) and the SOLD OUT
    board on its land side (keyed in from "sells")"""
    home = L.get("COACH_HOME") or [CLIFF_X + 17, SHELF_Y, -6.0]
    g = th.group("beach_coach", T, tuple(home))
    meshy("beach_coach_model", g, "meshy/23_sea_train_long_legs/beach_coach", 0, (0, 0, 0), 0.0, (0, 0, 0), REAL_COACH)
    for s in (-1, 1):
        side = th.group(f"coach_side_{s:+d}", g, (0, 0, s * COACH_BOARD["halfW"]), (0, 0 if s > 0 else math.pi, 0))
        _board(f"coach_lowtide_{s:+d}", side, ["LOW TIDE", "ONLY"], "#f6e7b8", (0, COACH_BOARD["signY"], 0))
    sold = th.group("coach_sold", g, PARK)
    _board("coach_soldout", sold, ["SOLD OUT"], "#fff6dc", (0, 0, 0), (0.72, 0.82))
    return {"coach": g, "sold": sold, "sold_at": (0.0, COACH_BOARD["soldY"], COACH_BOARD["halfW"] + 0.03)}


def squall(T) -> object:
    """(stills review, B12/B42 f465) the squall's dark cloud bank over the sea, as the kit's SeasideSky
    draws it at squall 1 (three rows of 13 flattened clouds, bases about 8 degrees up from the beach at 150 m); parked
    under the world except on the storm frames (key)"""
    g = th.group("squall_bank", T, PARK)
    # (stills 12:24, B12 f465) wider (x -250..250), lower and darker, four rows: the az-5 storm MCU saw one grey lump at
    # the left and a clear blue sky over the car
    cloud = mats.plain("paint_squall_cloud", "#3c4760", rough=1.0, vary=0.18, scale=0.05)
    for i in range(84):
        r1, r2, r3 = [((i * 9301 + 49297 * k) % 233280) / 233280 for k in (1, 2, 3)]
        row = i // 21
        x, y, z = -250 + (i % 21) * 25, 22 + 10 * r1 + 16 * row, -150 + 30 * r2 - 35 * row
        rad = 22 + 8 * r3
        th.piece(f"squall_cloud_{i:02d}", g, cloud, "sph", (x, y, z), (1.5 * rad, 0.7 * rad, rad), segs=14, shadow=False)
    return g


def steamer_box(T, L: dict, m: dict):
    """the paddle steamer's stand-in while its GLB is missing (steamer.ts STEAMER_BOX: hull length, height, width, funnel
    radius, height; metres), hung and keyed like the model"""
    ln, h, w, fr, fh = [float(x) for x in L.get("STEAMER_BOX") or (14, 4, 3.2, 0.5, 4)]
    outer = th.group("mv_steamer", T, tuple(m["p"]), (0.0, m["rotY"], 0.0))
    inner = th.group("mv_steamer_tilt", outer, (0, 0, 0), tuple(m["rot"]))
    th.piece("steamer_box_hull", inner, mats.plain("paint_steamer_hull", "#2b2d36", rough=0.6), "box", (0, h / 2, 0), (ln, h, w), bevel=0.2)
    th.piece("steamer_box_funnel", inner, mats.plain("paint_steamer_funnel", "#b2342c", rough=0.6), "cyl", (0, h + fh / 2, 0), (fr, fh, fr))
    return outer, inner


def sandbar(T, L: dict) -> None:
    """the sand carried on seaward of the shelf for the steamer's lane (world.ts SANDBAR)"""
    b = L.get("SANDBAR")
    if b:
        sand = mats.plain("stone_shelf_sand", "#c9ab76", rough=0.6, vary=0.15, scale=12.0)
        th.piece("ground_sandbar", T, sand, "box", tuple(b[:3]), tuple(b[3:]), bevel=0.05)


def movers(T, frames: list, L: dict) -> dict:
    out = {}
    first = (frames[0].get("extra") or {}).get("movers", []) if frames else []
    for m in first:
        if m["id"] == "steamer" and not os.path.exists(os.path.join(PUBLIC, m["file"] + ".glb")):
            out["steamer"] = steamer_box(T, L, m)
            continue
        out[m["id"]] = meshy("mv_" + m["id"], T, m["file"], m["hue"], m["p"], m["rotY"], m["rot"], m["s"])
    return out


# ---------------------------------------------------------------- the ticket stall and the shore's dressing
MESHY_DIR = "meshy/23_sea_train_long_legs/"
REAL = {"rowing_boat": 1.79, "beach_chairs": 1.55, "bathing_hut": 1.42}   # meshy.tsx REAL: metres per model unit
_LITE: dict[tuple[str, float], bpy.types.Mesh] = {}


def _set_json(name: str) -> dict:
    with open(os.path.join(th.ROOT, name)) as f:
        return json.load(f)


def meshy_lite(name: str, parent, model: str, hue: int, p, rot_y: float, rot, ratio: float):
    """a town model once more, its mesh cut down to `ratio` of its triangles (the cut is baked once per model and
    shared: kit-docs 39), its objects named after the piece (not Mesh_0.NNN)"""
    outer, _inner = meshy(name, parent, MESHY_DIR + model, int(hue), p, rot_y, rot, REAL[model])
    for o in [c for c in outer.children_recursive if c.type == "MESH"]:
        key = (o.data.name, ratio)
        if key not in _LITE:
            md = o.modifiers.new("lite", "DECIMATE")
            md.ratio = ratio
            me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            o.modifiers.remove(md)
            me.name = f"{model}_h{int(hue)}_lite"
            _LITE[key] = me
        o.data = _LITE[key]
        o.name = name + "_mesh"
        o["bsk_item"] = name
    return outer


def dressing(ctx) -> dict:
    """the ticket stall (places.json "booth") and every piece of shore23.json (nothing with SZ=0 in the environment:
    the set as it was before the study)"""
    if os.environ.get("SZ") == "0":
        return {}
    T = ctx.T
    entry = _set_json("places.json").get("booth")
    if not isinstance(entry, dict) or "x" not in entry or "z" not in entry:
        raise SystemExit('set.py: places.json needs "booth": {"x": .., "z": .., "yaw": ..} (the ticket stall)')
    bx, bz, yaw = float(entry["x"]), float(entry["z"]), float(entry.get("yaw", 0.0))
    y0 = ground_y(bz)                  # the stall's origin: the sand under its middle; its feet reach the lowest sand under it
    corners = [bz - lx * math.sin(yaw) + lz * math.cos(yaw) for lx in (-1.15, 1.15) for lz in (booth23.POST_BZ - 0.1, booth23.FRONT_Z + 0.1)]
    foot = max(0.0, y0 - min(ground_y(z) for z in corners)) + 0.06
    booth, info = booth23.build(T, entry, y0, foot)
    items = _set_json("shore23.json").get("items", [])
    made = shore23.build(T, items)
    # (a library piece stands level: on the bank, seaward of z 2, it is settled 5 cm into the sand so no edge floats)
    lib = [{"name": it["name"], "id": it["id"], "p": [it["x"], ground_y(it["z"]) + it.get("y", -0.05 if it["z"] < 2 else 0.0), it["z"]], "rotY": it.get("yaw", 0.0),
            "s": it.get("s", 1)} for it in items if it["kind"] == "lib"]
    made.update(stage.place_library(T, lib))
    for it in items:
        if it["kind"] == "meshy":
            made[it["id"]] = meshy_lite(it["id"], T, it["model"], it.get("hue", 0), (it["x"], ground_y(it["z"]) + it.get("y", 0.0), it["z"]),
                                        it.get("yaw", 0.0), tuple(it.get("tilt", (0, 0, 0))), float(it.get("lite", 0.25)))
    ctx.log(f"the ticket stall at x {entry['x']} z {entry['z']} yaw {entry.get('yaw', 0)} (sign text {info['text_w']:.2f} x {info['text_h']:.2f} m), "
            f"{len(made)} shore pieces")
    return {"booth": booth, "shore": made}


def build(ctx) -> dict:
    L = ctx.L
    level = float(L.get("LEVEL", -1.755))
    ground_and_sea(ctx.T, level)
    promenade(ctx.T)
    cliffs(ctx.T)
    town(ctx.T, L)
    built = train(ctx.T, L)
    built.update(coach(ctx.T, L))
    built["level0"] = level
    built["sea"], built["foam"] = bpy.data.objects["sea"], bpy.data.objects["foam"]
    built["movers"] = movers(ctx.T, ctx.take["frames"], L)
    built["mill"] = bpy.data.objects["windmill_sails"]
    built["squall"] = squall(ctx.T)
    built.update(dressing(ctx))        # last: see the note at the top
    sandbar(ctx.T, L)                  # after it, so no older object changes its name
    ctx.log(f"seaside: {len(L.get('MESHY_STATIC', []))} still Meshy models, {len(built['movers'])} movers, "
            f"{len(_SOURCES)} sources, two cars, the coach")
    return built


def _key(o, f: int, loc=None, rot=None) -> None:
    if loc is not None:
        o.location = tuple(loc)
        o.keyframe_insert("location", frame=f)
    if rot is not None:
        o.rotation_euler = tuple(rot)
        o.keyframe_insert("rotation_euler", frame=f)


def shown_rolls(rolls: list[float], most: float | None) -> list[float]:
    """the metres rolled as the wheels show them: the take's own (true rolling), but never more than `most` metres
    from one frame to the next (WHEEL_MAX_STEP on the rim; a cut to another place on the rails is held to it too)"""
    if most is None or not rolls:
        return list(rolls)
    out = [rolls[0]]
    for a, b in zip(rolls, rolls[1:]):
        out.append(out[-1] + max(-most, min(most, b - a)))
    return out


def _turn(wheels: list[tuple], f: int, roll: float) -> None:
    """every wheel turned by the metres rolled: angle = roll / its rolling radius, about its axle (its own Y; with the
    truck laid along the rails, + turns its top toward the car's front). One Euler angle that is never wrapped at a
    full turn, keyed on every frame: nothing to interpolate between frames."""
    for o, r in wheels:
        o.rotation_euler = (0.0, roll / r, 0.0)
        o.keyframe_insert("rotation_euler", index=1, frame=f)


def key(ctx) -> None:
    """the car in use keyed whole from extra.train (the other parked), its trucks' wheels turned by extra.roll (both
    cars' alike, so nothing jumps where the tall car takes over), the sea's level and surf line, the coach and its
    SOLD OUT board, the ship's wheel in the loop, the movers from extra.movers, the windmill and the pennants"""
    B = ctx.built
    cars, mill, mv, l0 = B["cars"], B["mill"], B["movers"], B["level0"]
    wz0 = waterline(l0)
    wheels = [w for c in cars for w in c["wheels"]]
    frames = ctx.take["frames"]
    rolls = [float((fr.get("extra") or {}).get("roll", 0.0)) for fr in frames]
    if not wheels:
        ctx.log("WARNING no split wheel truck (run sets/23_sea_train_long_legs/split_truck.py): the wheels will not turn")
    elif not any("roll" in (fr.get("extra") or {}) for fr in frames):
        ctx.log("WARNING the take has no extra.roll (an old take): the trucks' wheels will not turn; run blenderset take")
    else:
        radius = sum(r for _, r in wheels) / len(wheels)
        shown = shown_rolls(rolls, None if WHEEL_MAX_STEP is None else WHEEL_MAX_STEP * radius)
        held = sum(abs(b - a - (d - c)) > 1e-9 for a, b, c, d in zip(shown, shown[1:], rolls, rolls[1:]))
        ctx.log(f"{len(wheels)} truck wheels turn by extra.roll ({min(rolls):.2f} .. {max(rolls):.2f} m; rolling radius "
                f"{radius:.4f} m; {held} frames held to the most a wheel turns in a frame)")
        rolls = shown
    for o in [mill, B["sold"]] + [c["car"] for c in cars] + [c["pennant"] for c in cars]:
        o.rotation_mode = "ZYX"
    for fr, roll in zip(frames, rolls):
        f, t, ex = fr["f"], fr["t"], fr.get("extra") or {}
        tr, which = ex.get("train"), int(ex.get("car", 0))
        for i, c in enumerate(cars):                                       # trainAt: the one in use, the other parked
            if tr and i == which:
                _key(c["car"], f, tr["p"], tr["r"])
            else:
                _key(c["car"], f, PARK, (0, 0, 0))
            _key(c["pennant"], f, None, (0.0, 0.3 * math.sin(t * 2.2), 0.0))   # carFlag
        _turn(wheels, f, roll)                                             # the wheels roll
        _key(B["wheel"], f, B["wheel_at"] if ex.get("wheel") else PARK)
        _key(B["squall"], f, (0.0, 0.0, 0.0) if float(ex.get("squall", 0)) > 0.02 else PARK)   # squallIn
        if "level" in ex:                                                  # surf: the tide
            lv = float(ex["level"])
            _key(B["sea"], f, (0.0, lv - l0, 0.0))
            _key(B["foam"], f, (0.0, lv - l0, float(ex.get("waterZ", wz0)) - wz0))
        co = ex.get("coach")
        if co:                                                             # coachBob, boardSwing
            _key(B["coach"], f, (co["p"][0], co["p"][1] + co.get("bob", 0.0), co["p"][2]), (0.0, co["rotY"], 0.0))
            _key(B["sold"], f, B["sold_at"] if co.get("sold") else PARK, (0.0, 0.0, float(co.get("swing", 0.0))))
        _key(mill, f, None, (0.0, 0.0, t * 0.9))                           # millTurn
        for m in ex.get("movers", []):
            pair = mv.get(m["id"])
            if not pair:
                continue
            outer, inner = pair
            outer.location, outer.rotation_euler = tuple(m["p"]), (0.0, m["rotY"], 0.0)
            inner.rotation_euler = tuple(m["rot"])
            outer.keyframe_insert("location", frame=f)
            outer.keyframe_insert("rotation_euler", frame=f)
            inner.keyframe_insert("rotation_euler", frame=f)
