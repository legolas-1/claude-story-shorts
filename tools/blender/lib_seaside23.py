"""Video 23 (the sea train on long legs) props for the Blender library (kit-docs 30): the promenade cafe's bistro table
and the china teacups that hop on it when the captain slaps his hat down ("bets"). Registered in lib_objects.REGISTRY,
built with `./ricks blender <name>`.

Blender frame here: Z up, front -Y (the export makes it three.js Y up, front +Z); origin on the ground (table) or on
the table top (cup) at the centre. Real colours: veined white marble, dark green painted cast iron, white china with
a gold rim and a cornflower band.
"""
from __future__ import annotations

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bake_glb as B  # noqa: E402
import common as C  # noqa: E402
import mats as M  # noqa: E402

HERE = 'tools/blender/lib_seaside23.py'
TAU = math.tau
TOP_Z, TOP_R = 0.74, 0.36


def _iron():
    return M.metal('iron_cafe_green', '#2f4a3c', patina='#3d5a49', rough=0.3, metallic=0.9)


def cafe_table23():
    """A round bistro table: a veined marble top with a bevelled rim on an iron apron ring, a turned cast-iron column
    with a collar and a vase, three scrolled feet with ball toes."""
    c = C.coll('LIB')
    top = C.Part('top')
    top.add(*C.lathe([(TOP_Z - 0.03, 0.0), (TOP_Z - 0.03, TOP_R - 0.01), (TOP_Z - 0.022, TOP_R), (TOP_Z - 0.008, TOP_R),
                      (TOP_Z, TOP_R - 0.01), (TOP_Z, 0.0)], 48))
    C.finish_in(top, c, M.plain('stone_marble_top', '#eceae3', rough=0.28, ao=0.2, grain=0.08, grain_scale=14.0))
    iron = C.Part('iron')
    iron.add(*C.lathe([(TOP_Z - 0.075, 0.27), (TOP_Z - 0.075, 0.30), (TOP_Z - 0.03, 0.30), (TOP_Z - 0.03, 0.27)], 40, closed=True))
    iron.add(*C.lathe([(0.12, 0.0), (0.12, 0.07), (0.17, 0.075), (0.2, 0.04), (0.28, 0.032), (0.34, 0.05), (0.37, 0.05),
                       (0.4, 0.03), (0.62, 0.026), (0.66, 0.045), (0.69, 0.06), (TOP_Z - 0.03, 0.08), (TOP_Z - 0.03, 0.0)], 20))
    for k in range(3):
        a = TAU * k / 3
        pts = [(0.06 * math.cos(a), 0.06 * math.sin(a), 0.16), (0.2 * math.cos(a), 0.2 * math.sin(a), 0.09),
               (0.3 * math.cos(a), 0.3 * math.sin(a), 0.05), (0.33 * math.cos(a), 0.33 * math.sin(a), 0.03)]
        iron.add(*C.tube(pts, 0.022, 8, radii=[0.03, 0.024, 0.02, 0.018]))
        iron.add(*C.sphere(0.03, 10, 6), C.mat_at((0.34 * math.cos(a), 0.34 * math.sin(a), 0.03)))
        stay = [(0.07 * math.cos(a + 1.0), 0.07 * math.sin(a + 1.0), 0.62),
                (0.2 * math.cos(a + 0.6), 0.2 * math.sin(a + 0.6), TOP_Z - 0.12), (0.27 * math.cos(a + 0.3), 0.27 * math.sin(a + 0.3), TOP_Z - 0.07)]
        iron.add(*C.tube(stay, 0.009, 6))
    C.finish_in(iron, c, _iron())
    return dict(objs=B.mesh_objects([c]), size=1024, tags=['prop', 'table', 'cafe', 'seaside', 'v23'],
                frame=f'round bistro table, marble top r {TOP_R} with its top at y {TOP_Z}, dark green cast-iron column on three '
                      'scrolled feet (r 0.34); origin on the ground at its centre')


def teacup23():
    """A white china teacup on its saucer: a gold rim and a cornflower-blue band, a loop handle, tea inside."""
    c = C.coll('LIB')
    sau = C.Part('saucer')
    sau.add(*C.lathe([(0.0, 0.0), (0.0, 0.045), (0.006, 0.07), (0.014, 0.082), (0.017, 0.08), (0.011, 0.066), (0.008, 0.03),
                      (0.008, 0.0)], 32))
    C.finish_in(sau, c, M.plain('paint_china_saucer', '#f6f3ec', rough=0.18, ao=0.15))
    cup = C.Part('cup')
    cup.add(*C.lathe([(0.008, 0.0), (0.008, 0.026), (0.014, 0.038), (0.04, 0.05), (0.068, 0.053), (0.066, 0.049),
                      (0.04, 0.046), (0.018, 0.034), (0.018, 0.0)], 32))
    cup.add(*C.tube([(0.05, 0.0, 0.058), (0.072, 0.0, 0.054), (0.076, 0.0, 0.034), (0.06, 0.0, 0.024), (0.045, 0.0, 0.03)], 0.005, 6))
    C.finish_in(cup, c, M.plain('paint_china_cup', '#f8f5ee', rough=0.16, ao=0.15))
    band = C.Part('band')
    band.add(*C.lathe([(0.036, 0.0505), (0.044, 0.0515), (0.044, 0.0525), (0.036, 0.0515)], 32, closed=True))
    C.finish_in(band, c, M.plain('paint_china_band', '#4f73b8', rough=0.2, ao=0.1))
    rim = C.Part('rim')
    rim.add(*C.lathe([(0.0675, 0.0525), (0.069, 0.0535), (0.069, 0.0545), (0.0675, 0.0535)], 32, closed=True))
    rim.add(*C.lathe([(0.0165, 0.081), (0.0175, 0.0825), (0.0175, 0.0835), (0.0165, 0.082)], 32, closed=True))
    C.finish_in(rim, c, M.metal('gold_china_rim', '#d7a94a', rough=0.22))
    tea = C.Part('tea')
    tea.add(*C.lathe([(0.055, 0.0), (0.055, 0.047)], 24, caps=False))
    C.finish_in(tea, c, M.plain('tea_surface', '#7a4a22', rough=0.1, ao=0.0))
    return dict(objs=B.mesh_objects([c]), size=512, tags=['prop', 'cup', 'teacup', 'china', 'cafe', 'v23'],
                frame='white china teacup (r 0.053, 0.07 high) on its saucer (r 0.082); gold rim, blue band, handle toward +x; '
                      'origin under the saucer at its centre (stand it on a table top)')


REGISTRY = {'cafe_table23': cafe_table23, 'teacup23': teacup23}
