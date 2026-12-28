"""Video 23: the wooden seaside ticket stall (it replaces the TICKETS TO THE SEA 6d board on two posts).

A striped canvas awning with a scalloped valance on four posts, a boarded counter with an oak top, a sign board on
the front posts that reads TICKETS and nothing else, and on the counter a roll of tickets, a cash tin and a hand bell.
Colours are the sea train's (oxblood red, cream, brass) and the set's woods. No image maps: stripes are boards and
cloth strips of two paints, the lettering is a mesh.

The stall's own frame (three.js, metres): origin on the sand under the middle of the stall, x across, y up, +z the
FRONT (where the customer stands). The clerk stands behind the counter at about z -0.15; the first customer in
front of it at about z +0.95. The middle 0.5 m of the counter top is kept empty (the ticket changes hands there).
Where it stands: places.json "booth" {x, z, yaw} (yaw: three.js rotY, 0 = the front faces the land, +z).
The people layer hides people behind it with boxes of the same sizes: src/videos/23_sea_train_long_legs/shore23.tsx
(BOOTH there; keep the numbers below and that file the same).
"""
from __future__ import annotations

import math

from mathutils import Matrix

from bsk import mats, th

from geo23 import Part, letters, scallop, xf

# ---- sizes (m) ----
POST_X, POST_FZ, POST_BZ, POST = 1.05, 0.41, -0.80, 0.10   # post centres: x +-1.05, front z 0.41, back z -0.80
COUNTER_Y = 0.62                                           # the counter top (an adult's waist: hips 0.40, shoulders 0.80)
TOP_Z = (0.21, 0.63)                                       # the counter top slab, back edge to front edge
FRONT_Z = 0.55                                             # the counter's boarded front face
WALL_Y = 0.56                                              # top of the boarded walls (the cap rail on it to 0.60)
AWN_X, AWN_ZF, AWN_ZB, AWN_YF, AWN_K = 1.27, 1.12, -0.92, 2.07, 0.30   # awning half width, front / back edge, front edge height, rise per metre
STRIPES = 11
VAL_DROP, CANVAS = 0.11, 0.03                              # valance strip above its half circles; canvas thickness
SIGN = {"y": 2.745, "z": 0.485, "w": 1.90, "h": 0.55, "d": 0.045}
SIGN_TEXT = "TICKETS"                                      # exactly this, nothing else on the stall
POST_TOP = 3.10
BUOY_Y = 1.32                                              # the middle of the lifebuoy on the east front post
FOOT = [0.0]                                               # how far the feet and the skirting reach below the origin (build() sets it: sloping sand)
# ---- colours (the train's and the set's) ----
RED, CREAM, RED_DEEP, SHADE = "#9c2c2c", "#efe3c6", "#7d2328", "#3a1216"
WOOD, WOOD_DARK, OAK, BRASS, TIN = "#6e4a30", "#4a3020", "#9a6a3c", "#c9a24a", "#2f4a3c"


def awning_y(z: float) -> float:
    """the height of the awning's underside at z"""
    return AWN_YF + (AWN_ZF - z) * AWN_K


def _mats() -> dict:
    return {
        "red": mats.plain("cloth_booth_red", RED, rough=0.85, vary=0.10, scale=14.0),
        "cream": mats.plain("cloth_booth_cream", CREAM, rough=0.85, vary=0.08, scale=14.0),
        "pred": mats.plain("paint_booth_red", RED, rough=0.55, vary=0.10, scale=9.0),
        "pcream": mats.plain("paint_booth_cream", CREAM, rough=0.55, vary=0.08, scale=9.0),
        "wood": mats.plain("wood_booth_post", WOOD, rough=0.7, vary=0.16, scale=7.0),
        "dark": mats.plain("wood_booth_dark", WOOD_DARK, rough=0.75, vary=0.16, scale=7.0),
        "oak": mats.plain("wood_booth_counter", OAK, rough=0.5, vary=0.14, scale=6.0),
        "sign": mats.plain("paint_booth_sign", RED_DEEP, rough=0.5, vary=0.06, scale=8.0),
        "letters": mats.plain("paint_booth_letters", "#f6ecd2", rough=0.5, vary=0.03, scale=20.0),
        "shade": mats.plain("paint_booth_letter_shade", SHADE, rough=0.6, vary=0.03, scale=20.0),
        "brass": mats.metal("brass_booth", BRASS, rough=0.28),
        "tin": mats.plain("paint_booth_cash_tin", TIN, rough=0.3, vary=0.06, scale=12.0),
        "ticket": mats.plain("paper_booth_tickets", "#e9a99a", rough=0.8, vary=0.05, scale=20.0),
    }


def _frame(g, M: dict) -> None:
    """posts with feet and ball tops, the awning's frame, knee braces"""
    wood, dark = Part(), Part()
    a = math.atan(AWN_K)
    for sx in (-1, 1):
        x = sx * POST_X
        wood.box((x, (0.08 + POST_TOP) / 2, POST_FZ), (POST, POST_TOP - 0.08, POST))                    # front post, up to the sign
        yb = awning_y(POST_BZ) - 0.02
        wood.box((x, (0.08 + yb) / 2, POST_BZ), (POST, yb - 0.08, POST))                                # back post
        for z in (POST_FZ, POST_BZ):
            dark.box((x, (0.08 - FOOT[0]) / 2, z), (0.2, 0.08 + FOOT[0], 0.2))                           # feet (down to the lowest sand)
        # the side rafter under the canvas, front edge to back edge
        zc, ln = (AWN_ZF + AWN_ZB) / 2, (AWN_ZF - AWN_ZB - 0.16) / math.cos(a)
        wood.box((x, awning_y(zc) - 0.045, zc), (0.07, 0.07, ln), (a, 0, 0))
        # a support arm from the front post forward under the awning (hidden behind the valance from the front)
        wood.beam((x, 1.99, POST_FZ + 0.04), (x, awning_y(0.98) - 0.05, 0.98), 0.05, 0.05)
    wood.box((0, awning_y((AWN_ZF + AWN_ZB) / 2) - 0.045, (AWN_ZF + AWN_ZB) / 2), (0.06, 0.06, (AWN_ZF - AWN_ZB - 0.16) / math.cos(a)), (a, 0, 0))
    for z in (AWN_ZF - 0.1, POST_FZ, POST_BZ):                                                          # cross beams
        wood.box((0, awning_y(z) - 0.1, z), (2 * AWN_X - 0.12 if z > 1 else 2 * POST_X + POST, 0.07, 0.07))
    wood.finish("booth_frame", g, M["wood"], bevel=0.012)
    dark.finish("booth_feet", g, M["dark"], bevel=0.015)
    tops = Part()
    for sx in (-1, 1):
        tops.lathe([(0.0, 0.07), (0.02, 0.075), (0.035, 0.04), (0.05, 0.045), (0.085, 0.07), (0.13, 0.062), (0.165, 0.0)], (sx * POST_X, POST_TOP, POST_FZ), 14)
    tops.finish("booth_post_tops", g, M["brass"])


def _canvas(g, M: dict) -> None:
    """eleven cloth strips down the slope, a scalloped valance along the front and down both sides"""
    a = math.atan(AWN_K)
    ws = 2 * AWN_X / STRIPES
    ln = (AWN_ZF - AWN_ZB) / math.cos(a)
    zc = (AWN_ZF + AWN_ZB) / 2
    parts = {"red": Part(), "cream": Part()}
    for i in range(STRIPES):
        p = parts["red" if i % 2 == 0 else "cream"]
        x = -AWN_X + (i + 0.5) * ws
        p.box((x, awning_y(zc) + CANVAS / 2, zc), (ws, CANVAS, ln), (a, 0, 0))
        p.prism(scallop(ws, VAL_DROP), 0.02, xf((x, AWN_YF + CANVAS * 0.9, AWN_ZF + 0.004)))
    # the side valances hang square to the slope (their top edge follows it); the edge strips are red
    n = 9
    wt = ln / n
    for sx in (-1, 1):
        for k in range(n):
            z = AWN_ZF - (k + 0.5) * wt * math.cos(a)
            y = awning_y(z) + CANVAS * 0.9
            m = Matrix.Translation((sx * (AWN_X + 0.004), y, z)) @ Matrix.Rotation(a, 4, "X") @ Matrix.Rotation(math.pi / 2, 4, "Y")
            parts["red"].prism(scallop(wt, 0.05), 0.02, m)
    parts["red"].finish("booth_awning_red", g, M["red"])
    parts["cream"].finish("booth_awning_cream", g, M["cream"])


def _counter(g, M: dict) -> None:
    """the boarded front, sides and back (red and cream boards), the oak top with its overhang, a shelf under it"""
    red, cream, dark, oak = Part(), Part(), Part(), Part()
    board_y, board_h = (0.10 + WALL_Y) / 2, WALL_Y - 0.10

    def wall(x0: float, z0: float, x1: float, z1: float, n: int, out: tuple[float, float]) -> None:
        """n boards from (x0, z0) to (x1, z1), alternating, with a dark skirting outside and a cap rail"""
        dx, dz = (x1 - x0) / n, (z1 - z0) / n
        along_x = abs(dx) > abs(dz)
        w = math.hypot(dx, dz)
        for i in range(n):
            c = (x0 + (i + 0.5) * dx, board_y, z0 + (i + 0.5) * dz)
            (red if i % 2 == 0 else cream).box(c, (w - 0.006, board_h, 0.035) if along_x else (0.035, board_h, w - 0.006))
        mx, mz, ln = (x0 + x1) / 2, (z0 + z1) / 2, math.hypot(x1 - x0, z1 - z0)
        sk = 0.12 + FOOT[0]
        dark.box((mx + out[0] * 0.022, 0.12 - sk / 2, mz + out[1] * 0.022), (ln + 0.04, sk, 0.03) if along_x else (0.03, sk, ln + 0.04))

    in_x = POST_X - POST / 2                                   # the walls run between the posts
    wall(-in_x, FRONT_Z - 0.0175, in_x, FRONT_Z - 0.0175, 10, (0, 1))                       # front
    wall(-in_x, POST_BZ, in_x, POST_BZ, 10, (0, -1))                                        # back
    for sx in (-1, 1):
        wall(sx * POST_X, POST_BZ + POST / 2, sx * POST_X, POST_FZ - POST / 2, 6, (sx, 0))  # sides
        oak.box((sx * POST_X, WALL_Y + 0.02, (POST_BZ + POST_FZ) / 2), (0.09, 0.04, POST_FZ - POST_BZ - POST))   # side cap rails
    oak.box((0, WALL_Y + 0.02, POST_BZ), (2 * in_x, 0.04, 0.09))                             # back cap rail
    # the counter top: a thick oak board with an overhang to the front, a lighter shelf under it on two brackets
    oak.box((0, COUNTER_Y - 0.03, (TOP_Z[0] + TOP_Z[1]) / 2), (2 * in_x - 0.004, 0.06, TOP_Z[1] - TOP_Z[0]))
    dark.box((0, 0.30, 0.40), (2 * in_x - 0.1, 0.03, 0.24))
    for x in (-0.6, 0.6):
        dark.box((x, 0.43, 0.38), (0.04, 0.26, 0.26))
    red.finish("booth_boards_red", g, M["pred"], bevel=0.006)
    cream.finish("booth_boards_cream", g, M["pcream"], bevel=0.006)
    dark.finish("booth_skirting", g, M["dark"], bevel=0.008)
    oak.finish("booth_counter_top", g, M["oak"], bevel=0.012)


def _sign(g, M: dict) -> dict:
    """the sign board on the front posts: a deep red panel in a cream moulding, TICKETS in raised cream letters with a
    sign painter's dark drop shade"""
    s = SIGN
    board, frame = Part(), Part()
    board.box((0, s["y"], s["z"]), (s["w"], s["h"], s["d"]))
    m, front = 0.05, s["z"] + s["d"] / 2
    for sy in (-1, 1):
        frame.box((0, s["y"] + sy * (s["h"] / 2 - m / 2), front + 0.008), (s["w"] + 0.03, m, 0.03))
    for sx in (-1, 1):
        frame.box((sx * (s["w"] / 2 - m / 2), s["y"], front + 0.008), (m, s["h"] - 2 * m + 0.002, 0.03))
    for x in (-0.55, 0.55):                                     # battens on the back
        frame.box((x, s["y"], s["z"] - s["d"] / 2 - 0.012), (0.07, s["h"] - 0.08, 0.024))
    board.finish("booth_sign_board", g, M["sign"], bevel=0.006)
    frame.finish("booth_sign_frame", g, M["pcream"], bevel=0.008)
    cap, max_w, depth = 0.30, s["w"] - 2 * m - 0.16, 0.014
    _, size = letters("booth_sign_text", g, M["letters"], SIGN_TEXT, (0, s["y"], front + depth * 0.6), cap, max_w, depth=depth, bold=0.012, spacing=1.06)
    letters("booth_sign_text_shade", g, M["shade"], SIGN_TEXT, (0.014, s["y"] - 0.014, front + 0.004), cap, max_w, depth=0.0, bold=0.012, spacing=1.06)
    return {"text_w": size[0], "text_h": size[1]}


def _things(g, M: dict) -> None:
    """on the counter, clear of its middle 0.5 m: the roll of tickets on its stand, the cash tin, the hand bell"""
    y = COUNTER_Y
    # the roll of tickets (x -0.62): a pink paper roll on a little oak stand, its end laid on the counter
    oak, paper = Part(xf((-0.62, y, 0.44), (0, 0.25, 0))), Part(xf((-0.62, y, 0.44), (0, 0.25, 0)))
    oak.box((0, 0.01, 0), (0.15, 0.02, 0.11))
    for sx in (-1, 1):
        oak.box((sx * 0.045, 0.075, 0), (0.014, 0.12, 0.05))
    oak.rod((-0.06, 0.105, 0), (0.06, 0.105, 0), 0.008, segs=8)
    oak.finish("booth_ticket_stand", g, M["oak"], bevel=0.003)
    paper.rod((-0.03, 0.105, 0), (0.03, 0.105, 0), 0.062, segs=20)
    paper.box((0, 0.047, 0.075), (0.056, 0.004, 0.05), (0.35, 0, 0))
    paper.box((0, 0.022, 0.135), (0.056, 0.004, 0.09))
    paper.finish("booth_ticket_roll", g, M["ticket"])
    # the cash tin (x +0.66): japanned green, a brass handle and lock plate
    at = xf((0.66, y, 0.41), (0, -0.22, 0))
    tin, brass = Part(at), Part(at)
    tin.box((0, 0.05, 0), (0.25, 0.10, 0.17))
    tin.box((0, 0.112, 0), (0.262, 0.03, 0.182))
    tin.finish("booth_cash_tin", g, M["tin"], bevel=0.008)
    brass.box((0, 0.07, 0.087), (0.04, 0.045, 0.006))
    for sx in (-1, 1):
        brass.rod((sx * 0.05, 0.126, 0), (sx * 0.05, 0.152, 0), 0.006, segs=8)
    brass.rod((-0.056, 0.152, 0), (0.056, 0.152, 0), 0.007, segs=8)
    # the hand bell (x +0.37): a brass bell, a turned dark handle
    brass.at = xf((0.37, y, 0.47))
    brass.lathe([(0.0, 0.058), (0.006, 0.06), (0.02, 0.05), (0.05, 0.036), (0.072, 0.024), (0.082, 0.012), (0.086, 0.0)], segs=18)
    brass.finish("booth_brass", g, M["brass"])
    handle = Part(xf((0.37, y, 0.47)))
    handle.lathe([(0.084, 0.0), (0.086, 0.012), (0.10, 0.014), (0.13, 0.02), (0.16, 0.017), (0.18, 0.012), (0.186, 0.0)], segs=12)
    handle.finish("booth_bell_handle", g, M["dark"])


def _extras(g, M: dict) -> None:
    """a board floor behind the counter at the origin's level (the clerk stands on it: the sand under him is lower on
    the bank), and a red-and-white lifebuoy hung on the front of the east front post"""
    floor = Part()
    z0, z1, n = POST_BZ + 0.02, FRONT_Z - 0.05, 9
    w = (z1 - z0) / n
    for k in range(n):
        floor.box((0, -0.02, z0 + w * (k + 0.5)), (2 * POST_X - POST, 0.04, w - 0.012))
    floor.finish("booth_floor", g, M["wood"], bevel=0.004)
    ring = xf((POST_X, BUOY_Y, POST_FZ + POST / 2 + 0.07))
    white, red, peg = Part(), Part(), Part()
    white.arc(0.25, 0.054, 0, math.tau, ring, n=28, segs=10)
    for k in range(4):
        a0 = math.pi / 4 + k * math.pi / 2
        red.arc(0.25, 0.058, a0 - 0.26, a0 + 0.26, ring, n=5, segs=10)
    peg.rod((POST_X, BUOY_Y + 0.25, POST_FZ + POST / 2 - 0.01), (POST_X, BUOY_Y + 0.27, POST_FZ + POST / 2 + 0.14), 0.012, segs=6)
    white.finish("booth_buoy_white", g, M["pcream"])
    red.finish("booth_buoy_red", g, M["pred"])
    peg.finish("booth_buoy_peg", g, M["dark"])


def build(T, entry: dict, ground_y: float = 0.0, foot: float = 0.0):
    """the stall under T at places.json "booth" {x, z, yaw}, its origin at height ground_y; on sloping sand `foot` is
    how far the lowest sand under it lies below the origin (the feet and the skirting reach down to it). Returns
    (its group, the sign text's size)"""
    FOOT[0] = max(0.0, float(foot))
    g = th.group("ticket_booth", T, (float(entry["x"]), ground_y, float(entry["z"])), (0.0, float(entry.get("yaw", 0.0)), 0.0))
    M = _mats()
    _frame(g, M)
    _canvas(g, M)
    _counter(g, M)
    info = _sign(g, M)
    _things(g, M)
    _extras(g, M)
    g["bsk_item"] = "ticket_booth"
    return g, info
