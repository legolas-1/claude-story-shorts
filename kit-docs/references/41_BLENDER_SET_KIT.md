# 41. The Blender set kit

An optional, advanced route. A video's set is built in Blender, and three.js WebGPU draws it with Blender's own
materials (`tools/threejs_set`: 32 samples, about 2 s a frame). The people are a Remotion layer laid over it. Blender
only builds the set; it never renders a final frame. A video without `blender_set.json` ignores all of this.

## 0. What you need

- **Blender**, installed by you. The tools run the command `blender` from your PATH; set `BLENDER=/path/to/blender`
  to use another one.
- **Google Chrome** in `/Applications` (macOS): the renderer drives it headless.
- **`npm ci` inside `tools/threejs_set`**, once.
- **Free disk**: `build` needs 4 GB, `frames` and the render need 6 GB (`MIN_FREE_GIB`). The render stops under it
  and resumes when you run it again.

`./ricks blenderset init <video>` creates `sets/<video>/`. One set ships as an example: the build scripts of
`sets/23_sea_train_long_legs/` (not its Blender file, which is too big).

## 1. What is general (the kit) and what is the video's

The kit (`tools/blender_set_kit`) does, for every video:

- `dump_take.ts`: camera, sun, fill, people, shot and place per frame, read from the video's code;
- `bsk/world.py`, `stage.py`, `places.py`: sky, haze, sun, fill, camera keys, the placements, shadow stand-ins for
  the people, the light per place;
- `bsk/grade.py`: the looks (`bright_day` default, `ref3`, `morning`); `bsk/lines.py`: ink marks;
  `bsk/quality.py`: metal shine, paint coat, bevels; `bsk/mats.py`: `pbr`, `plain`, `metal`, `ground`;
- `bsk/composite.py`: grade, bloom, people layer, snow, vignette; `layer/`: the people layer (Remotion);
- `bsk/checks.py`, `bsk/inspect_blend.py`: the check.

You write, per video:

- `src/videos/<video>/placements.ts`: the static set, library GLBs at three.js places;
- `sets/<video>/set.py`: pieces made in code, your own models, the ground, `key(ctx)` for moving things; optional
  overrides `sun_dirs`, `fill_dirs`, `proxies`, `line_usage`;
- `sets/<video>/places.json`: the light of every place and which frames are in it;
- `sets/<video>/set.json`: look, ink groups, heroes, quality, composite values.

Leave `places.py`, `grade.py` and `composite.py` in the set folder alone: `init` makes them.

## 2. A new video

1. `./ricks blenderset init <video>` makes `sets/<video>/` plus `blender_set.json` and `placements.ts` in
   `src/videos/<video>/`.
2. List the static set in `placements.ts`, with names from `./ricks blender list`:
   `{name: 'bench21', id: 'bench', p: [0, 0, -2], rotY: 0, s: 1}`. Draw it in `set.tsx` with `KitPlacements`
   (`src/engine/kits/blenderset/placements.tsx`), so the people layer's cut-out matches the Blender picture.
   Pieces a list cannot describe go in `set.py`. Moving things go in both `set.tsx` and `set.py` `key()`.
3. Fill `places.json`: one place per different light in the story. Frames get their place from `ranges`, from
   `by_shot`, or from `PLACE_AT(f)` exported by the video's `look.ts`. An indoor place has `"outdoor": false` and
   its own `lights_on`.
4. `./ricks blenderset build <video>` builds the `.blend`. It dumps the camera take first when `timeline.ts`,
   `takes.ts`, `stage.ts`, `placements.ts` or `look.ts` changed (`./ricks blenderset take <video>` does only that).
5. `./ricks blenderset check <video>` must end with `BLENDERSET: PASS`. Fix every FAIL line.
6. `./ricks blenderset frames <video>` renders five stills through the real renderer, with the people, to
   `out/<video>_setstills/` (`sheet.jpg`) and prints a LOOK line per still.
7. `./ricks render <video> <label>` sees `blender_set.json` and renders through `tools/threejs_set`, always at full
   size. `RICKS_SET_RENDER=0 ./ricks render ...` renders the plain Remotion scene instead.

Rules for what goes into a set:

- Choose every object in this order: the Blender library ([30](30_BLENDER_PIPELINE.md)), then your own BlenderKit or
  Meshy models ([39](39_MESHY_LOOK_LEARNINGS.md)). Never a plain placeholder box.
- Name metal materials for their metal (brass, iron, steel, gold) so the quality pass makes them shine.
- People never go in the `.blend`. They stay in the Remotion layer.
- Use only shader nodes the exporter translates; `tools/threejs_set/README.md` lists them.

## 3. What the check tests

| Code | Fails when |
|---|---|
| CONFIG | `blender_set.json` is missing or points at another set; `set.json`, `places.json` or the take cannot be read |
| STALE | the video's code is newer than the take, or the take is newer than the `.blend` |
| PLACES | a frame has no place, or its place has no light entry |
| CAMERA | the `.blend`'s frames or the camera's keys do not cover the timeline |
| NODES | a visible material uses a node the exporter does not translate |
| PEOPLE | a camera-visible object has a person's name (`cast_`, `person`, `char_` ...) |
| METAL | a material named for a metal has metallic under 0.8 or roughness over 0.45 |
| QUALITY | a plain unbevelled untextured box over 25 cm, a surface over 6 m with no texture, a hero map under 2048 px |
| LIGHT | the sun is not warm, is weaker than 3.0, or is outside 5-40 degrees on sampled outdoor frames; or the fill is not cool |

`frames` adds LOOK per still: mean brightness at least 0.38 and mean saturation at least 0.20.

## 4. Looks and quality defaults

- **`bright_day`** (the default): sun `#ffd6a6` at 5.2, angle 1.4 degrees; fill `#cddcff` at 1.6; sky `#e3eef6` /
  `#7fb6e8` / `#2f74c9` with small clouds; sky light saturation 0.7, value 1.2; exposure 0.22. The composite adds
  saturation 1.12, contrast 1.04, bloom 0.4 and a 0.16 vignette.
- **`morning`**: a warmer, harder, lower sun ([39](39_MESHY_LOOK_LEARNINGS.md) section 4).
- **The quality pass** (`"quality": true` in `set.json`): metal-named materials get metallic 1 and roughness at most
  0.32, paint-named ones a clear coat, plain boxes a bevel.
- **Kit mode** (`"query": "kit=1"` in `blender_set.json`, written by `init`): `tools/threejs_set/web/enhance.js` adds
  wood grain, stone bump, paint coat and tight metal shine by material name.
- With the `SZ` look switch on, a set's `look_sz` and `composite_sz` values apply too: see
  [45](45_SZ_LOOK_SWITCH.md).

## 5. What still costs work per video

The pieces in `set.py`, the moving pieces written twice (`set.tsx` and `set.py` `key`), `places.json`, and looking
at the `frames` stills. The kit does the rest.
