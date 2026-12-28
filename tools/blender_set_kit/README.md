# The Blender set kit

Builds a video's set in Blender from a small folder, `sets/<video>/`, and hands it to `tools/threejs_set`, which
renders it in three.js with Blender's materials. `init` creates `sets/<video>/`; it is not shipped. Rules and the
full walk-through: `kit-docs/references/41_BLENDER_SET_KIT.md`.

    ./ricks blenderset init|take|build|check|frames <video>

Needs Blender on the PATH (or `BLENDER=<path>`) and 6 GB of free disk.

| Path | What |
|---|---|
| `cli.py` | the commands |
| `dump_take.ts` | camera, sun, fill, people and places per frame, from the video's code to `data/take.json` |
| `bsk/` | Blender modules (build, world, grade, places, lines, quality, stage, mats, th, inspect_blend) and plain Python (config, checks, composite, measure) |
| `templates/` | what `init` writes into a set folder |
| `layer/` | the people layer (a Remotion project) for any video |

`layer/public` must be a link to the kit's `public/`. If it is missing:
`ln -s ../../../public tools/blender_set_kit/layer/public`.
