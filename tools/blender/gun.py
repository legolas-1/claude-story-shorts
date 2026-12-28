"""The field gun for the Blender build, in real colours: the geometry of cannon.py (kept as it was, the user liked
the modelling) with shader materials instead of the old bake. Dark aged bronze barrel (olive-brown, satin), carriage
in dark weathered wood, black iron fittings. Never yellow.

Hierarchy (rig-ready; gun frame = cannon.py's: muzzle along +X, origin on the ground under the axle centre):
    <name>                 empty on the ground (traverse the gun by turning this)
      <name>.carriage      empty; cheeks, transoms, wedge, axle tree, straps, bolts, hubs
      <name>.barrel        empty at the trunnion axis (elevate the gun by turning this about its Y)
        bronze barrel, trunnions, bore
      <name>.wheel_L/_R    wheel wood + tyre, origin at the wheel centre (roll about Y)
"""
from __future__ import annotations

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cannon as K  # noqa: E402
import common as C  # noqa: E402
import mats as M  # noqa: E402


def materials():
    return {
        'bronze': M.metal('gun_bronze', '#6f5a3a', patina='#4f4c34', rough=0.36, patina_amt=0.45, scale=5.0),
        'bore': M.plain('gun_bore', '#120e0f', rough=0.9, ao=0.0),
        'wood': M.wood('gun_wood', '#5b4b3c', '#3b3129', axis='X', scale=1.4, var=True),
        'wheel': M.wood('gun_wheel_wood', '#56473a', '#372e27', axis='Z', scale=2.0, var=True),
        'iron': M.metal('iron_black', '#262627', rough=0.55, metallic=0.75),
    }


def kind(name: str) -> str:
    if name.startswith('bronze'):
        return 'bronze'
    if name.startswith('bore'):
        return 'bore'
    if name.startswith('wood_wheel'):
        return 'wheel'
    return 'wood' if name.startswith('wood') else 'iron'


def build(name: str, c, loc=(0, 0, 0), rot_z=0.0, elev=0.0):
    mats = materials()
    root = C.empty(name, c, (0, 0, 0), 0.5, 'ARROWS')
    carriage = C.empty(name + '.carriage', c, (0, 0, 0), 0.3)
    carriage.parent = root
    barrel = C.empty(name + '.barrel', c, (0, 0, 0), 0.3)
    barrel.parent = root
    barrel.location = (K.TRUN_X, 0, K.BARREL_Z)
    br, tr, bore = K.barrel()
    car = list(K.carriage())
    hubs = car.pop()
    wl, wr = C.Part('wood_wheelL'), C.Part('wood_wheelR')
    tl, tr2 = C.Part('iron_tyreL'), C.Part('iron_tyreR')
    K.wheel(1, wl, tl, hubs)
    K.wheel(-1, wr, tr2, hubs)
    for part in (br, tr, bore):
        part.name = f'{name}.{part.name}'
        ob = C.finish_in(part, c, mats[kind(part.name.split('.')[-1])])
        C.set_origin(ob, (K.TRUN_X, 0, K.BARREL_Z))
        ob.parent = barrel
        ob.location = (0, 0, 0)
    for part in (*car, hubs):
        part.name = f'{name}.{part.name}'
        ob = C.finish_in(part, c, mats[kind(part.name.split('.')[-1])])
        ob.parent = carriage
    for s, wood_p, tyre_p, side in ((1, wl, tl, 'L'), (-1, wr, tr2, 'R')):
        hub = C.empty(f'{name}.wheel_{side}', c, (0, 0, 0), 0.2)
        hub.parent = root
        hub.location = (0, s * K.WHEEL_Y, K.AXLE_Z)
        for part in (wood_p, tyre_p):
            part.name = f'{name}.{part.name}'
            ob = C.finish_in(part, c, mats[kind(part.name.split('.')[-1])])
            C.set_origin(ob, (0, s * K.WHEEL_Y, K.AXLE_Z))
            ob.parent = hub
            ob.location = (0, 0, 0)
    barrel.rotation_euler = (0, -elev, 0)
    root.location = loc
    root.rotation_euler = (0, 0, rot_z)
    return root
