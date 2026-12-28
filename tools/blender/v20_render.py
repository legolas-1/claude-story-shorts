"""Render beats of video 20 from the master scene (build it first with v20_world.py).

    blender -b --python-exit-code 1 -P tools/blender/v20_render.py -- [beat ...] [--samples N] [--pct P] [--out DIR]

Opens models_src/blender/v20/v20_world.blend, shows one beat collection at a time, sets that beat's camera, light rig,
haze, grade and gun state (v20_beats.BEATS), and writes out/20_blender_stills/<nn>_<beat>.jpg (JPEG q90, 1080x1920).
"""
from __future__ import annotations

import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import mats as M  # noqa: E402
import scene_look as SL  # noqa: E402
import v20_beats as V  # noqa: E402
import v20_world as W  # noqa: E402

OUT = os.path.join(C.ROOT, 'out', '20_blender_stills')


def show_only(beat):
    for lc in bpy.context.view_layer.layer_collection.children:
        if lc.name.startswith('beat.'):
            lc.exclude = lc.name != f'beat.{beat}'
        night = V.BEATS[beat]['world'] == 'night'
        if lc.name in ('set.bridge', 'set.bank'):
            lc.exclude = night
        if lc.name == 'set.court':
            lc.exclude = not night


def light(beat):
    spec = V.BEATS[beat]
    sc = bpy.context.scene
    if spec['world'] == 'night':
        sc.world = bpy.data.worlds['v20_night']
        sun = bpy.data.objects.get('sun_key')
        if sun:
            sun.data.energy = 0.0
    else:
        sc.world = bpy.data.worlds['v20_day']
        SL.sun_rig(spec['heading'], key_off=spec.get('key_off', -112.0), key_el=spec.get('key_el', 42.0),
                   strength=spec['sun'], color=spec['sun_col'], amb=spec['amb'], sky_rot=spec['sky_rot'],
                   glow=spec['glow'])
        sc.world.node_tree.nodes['sky_tint'].outputs[0].default_value = M.rgba(spec['tint'])
    M.set_haze(*spec['haze'])
    SL.compositor(bloom=spec['bloom'], sat=spec['sat'])


def render(beats, samples=SL.SAMPLES, pct=100, out=OUT):
    bpy.ops.wm.open_mainfile(filepath=W.BLEND)
    sc = bpy.context.scene
    sc.eevee.taa_render_samples = samples
    sc.render.resolution_percentage = pct
    guns = {n: bpy.data.objects[n] for n in ('gun.1', 'gun.2', 'gun.3', 'gun.4')}
    times = {}
    for beat in beats:
        show_only(beat)
        light(beat)
        V.apply_guns(guns, beat)
        sc.camera = bpy.data.objects[f'cam_{beat}']
        n = V.ORDER.index(beat) + 1
        times[beat] = SL.render(os.path.join(out, f'{n:02d}_{beat}.jpg'))
    print('TIMES', {k: round(v, 1) for k, v in times.items()})


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    samples, pct, out = SL.SAMPLES, 100, OUT
    beats = []
    i = 0
    while i < len(argv):
        if argv[i] == '--samples':
            samples = int(argv[i + 1]); i += 2
        elif argv[i] == '--pct':
            pct = int(argv[i + 1]); i += 2
        elif argv[i] == '--out':
            out = argv[i + 1]; i += 2
        else:
            beats.append(argv[i]); i += 1
    render(beats or V.ORDER, samples, pct, out)
