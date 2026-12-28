# Blender sets rendered in three.js

A video whose set is built in Blender renders without Blender's renderer. The `.blend` is exported once (geometry,
shader node graphs, lights, the camera of every frame, the images). Headless Chrome then draws every frame with
three.js WebGPU, running Blender's materials live. The Remotion people layer and the set's `composite.py` finish the
picture. On an M2 a 1080 x 1920 frame at 32 samples takes about 2 s.

Needs: `npm ci` in this folder once (three, puppeteer-core); Blender on the PATH (or `BLENDER=<path>`); macOS with
Google Chrome in `/Applications` (`render.mjs` starts that Chrome).

## Turning it on for a video

`./ricks blenderset init <video>` (see `tools/blender_set_kit`) writes `src/videos/<video>/blender_set.json`:

```json
{
  "dir": "sets/<video>",
  "blend": "<video>.blend",
  "pre": ["grade.py"],
  "scene": ".",
  "layer": "../../tools/blender_set_kit/layer",
  "composite": "composite.py",
  "query": "kit=1&snow=0",
  "frames": [0, 1633]
}
```

| Key | Meaning |
|---|---|
| `dir` | the set folder, relative to the repo root |
| `blend` | the `.blend` file inside `dir` |
| `pre` | Blender scripts run before the export, such as the set's grade |
| `scene` | a folder in `dir`; when it has `places.py` (`lens_places()` and `apply(place)`), every frame is set up with it |
| `layer` | the people layer's Remotion project: `src/index_layer.tsx` with a `Layer` composition |
| `composite` | the script that lays the layer over the set frames |
| `query` | optional page options: `kit=1` turns the kit's material looks on, `snow=0` turns falling snow off |
| `frames` | optional `[first, last]`; else the `.blend`'s own frame range |

With the file in place, `./ricks render <video> <label>` (through `tools/render.sh`) hands the video to `render.sh`
here. Every version is full size: 1080 x 1920 at 32 samples.

## What a render does

1. **Export** (about a minute) to `out/.set_<video>/`: scene, geometry, frames, textures and the sky as two EXRs. It
   is kept until the `.blend`, the config or the set's scripts change.
2. **Chunks of 100 frames** (50 with the `SZ` switch). The set and the people layer render, frames a crashed browser
   missed are retried up to 3 times, then `composite.py` and an H.264 part (CRF 14). Temporary frames are deleted
   after every chunk. A stopped render resumes from its parts.
3. **Join** the parts with the video's audio, then the contact sheet and the kit's light and motion measures.

Free disk is read before every chunk: under 6 GB the render stops; run it again to resume. A label ending in `full`
reuses the version it names when the set has not changed.

| Environment variable | Effect |
|---|---|
| `RICKS_SET_FRAMES=380-389` | render those frames only |
| `RICKS_SET_SAMPLES=8` | samples per frame |
| `CHUNK=50` | chunk size |
| `MIN_FREE_GIB=6` | the disk stop |
| `RICKS_SET_RENDER=0` | render the plain Remotion scene instead |
| `RICKS_SET_EXPORT_ONLY=1` | stop after the export |
| `RICKS_SET_CONF=<file>` | read another config file |
| `SZ=1`, `SZ=0` | force the `SZ` look switch on or off (`kit-docs/references/45_SZ_LOOK_SWITCH.md`) |

## What the export carries

- **Shaders:** Principled BSDF with these nodes: image, noise and wave textures; color ramp, mix, hue/saturation,
  invert, gamma; map range, math, vector math, combine and separate XYZ; mapping, normal map, bump, displacement
  (as bump); texture coordinate, UV map, geometry, object info, attribute; mix shader, emission. Any other node
  renders as its default, and the page lists it under `warn`.
- **Lights:** a sun named `sun`, a fill named `fill`, point and spot lights, and the world sky.
- **Animation:** object transforms, `hide_render` toggles, camera lens, focus and f-stop, light energy.
- **Line Art:** drawn in screen space: silhouettes 4.2 px and inner lines 2.3 px, both thinning with distance.

Not carried: area lights (they render as points), animated material values, shape keys and armature deformation of
the set. Keep people in the Remotion layer.

With `kit=1`, `web/enhance.js` adds looks by material name: grain on wood, timber, plank, oak, pine ...; bump on
stone, brick, cobble, concrete ...; a clear coat on paint, lacquer, enamel ...; metallic 0.9+ and roughness 0.3 or
less on metal, brass, iron, steel, chrome, gold ... `boost=0` in `query` turns them off.

## Files

| File | What it is |
|---|---|
| `render.sh` | the whole render, called by `tools/render.sh` |
| `dump.py`, `bake_sky.py`, `prep_tex.py` | the export (Blender and Python) |
| `render.mjs` | the headless Chrome runner: serves `web/` and the export, writes the frames |
| `web/page.js` | the renderer: 32 jittered samples a frame (anti-aliasing, depth of field, soft sun), SSGI, SSR, ink, snow |
| `web/nodes.js` | Blender shader nodes to three.js TSL |
| `web/enhance.js`, `web/snow.js` | the material looks and falling snow |
| `web/near.js`, `web/scatter.js`, `web/set_fixes.js` | helpers of `page.js` |
