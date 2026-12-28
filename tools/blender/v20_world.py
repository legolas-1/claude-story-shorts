"""Build the master scene of video 20 in Blender: every asset, the three sets, the nine beats' casts and cameras.

    blender -b --factory-startup --python-exit-code 1 -P tools/blender/v20_world.py
    -> models_src/blender/v20/v20_world.blend   (then render with v20_render.py)

Collections: ASSETS (excluded; instanced props and the crowd sources), set.bridge, set.bank, set.court, lights,
cameras (cam_hook ... cam_loop), beat.<name> (the cast of each beat). Deterministic: every random choice is seeded.
"""
from __future__ import annotations

import os
import sys
import time

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import props as P  # noqa: E402
import scene_look as SL  # noqa: E402
import set_bank as BK  # noqa: E402
import set_bridge as B  # noqa: E402
import set_court as CT  # noqa: E402
import v20_beats as V  # noqa: E402

V20_DIR = os.path.join(C.SRC_DIR, 'v20')
BLEND = os.path.join(V20_DIR, 'v20_world.blend')


def kit():
    k = {
        'tar_barrel': P.tar_barrel(), 'shot_pile': P.shot_pile(), 'bucket': P.bucket(), 'rope_coil': P.rope_coil(),
        'rammer': P.rammer(), 'ammo_box': P.ammo_box(), 'musket': P.musket(), 'guardhouse': P.guardhouse(),
        'sentry_box': P.sentry_box(), 'handcart': P.cartwheel_pile(),
    }
    k['straws'] = [P.straw_bundle(s) for s in (1, 2, 3)]
    k['poplars'] = [P.poplar(s, h) for s, h in ((1, 13.0), (2, 15.0), (3, 11.5))]
    return k


def build(beats=None):
    t0 = time.time()
    C.reset_scene()
    os.makedirs(V20_DIR, exist_ok=True)
    SL.setup_render()
    SL.day_world()
    SL.night_world()
    k = kit()
    B.build(k['straws'], k['tar_barrel'], k['poplars'])
    _, guns = BK.build(k, k['poplars'])
    _, court = CT.build()
    ctx = {'kit': k, 'guns': guns, 'court': court}
    for b in beats or V.ORDER:
        V.BUILDERS[b](ctx)
        print(f'BEAT {b} built ({time.time() - t0:.0f}s)')
    V.apply_guns(guns, 'hook')
    P.exclude_assets()
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)
    print(f'SAVED {BLEND} in {time.time() - t0:.0f}s, {len(bpy.data.objects)} objects')


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    build(argv or None)
