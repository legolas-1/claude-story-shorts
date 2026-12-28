# 30. The hybrid pipeline: Blender makes the objects, three.js draws the video

Objects with real detail (bevels, wear, baked colour and shine) are modelled in Blender and saved as GLB files. The
engine draws them in three.js with its own colour, light, camera, faces and outlines. No video frame is rendered in
Blender here. (A whole set built in Blender is a different route: see [41](41_BLENDER_SET_KIT.md).)

| Blender (`tools/blender`, run headless) | three.js (the engine) |
|---|---|
| every object that is not a person: sets, furniture, props, hats, the sky dome, the far background | colour grade, sun, haze, camera, outlines, the gates, the render |
| the cast's bodies: coat with its costume, arms, legs, feet | the head, the face and every expression, the poses, the hats placed on the head |
| modelling detail and the baked colour, normal and gloss maps | turning those maps into the look's toon and satin-metal materials |

**You need Blender only to make new objects.** The 96 shipped objects work without it. To build, install Blender
yourself and make sure the command `blender` is on your PATH (`./ricks blender <name>` stops with "blender is not on
the PATH" otherwise).

## The library

One GLB per object in `public/models/blender/<name>.glb`, all listed in `public/models/blender/index.json`:

```
{"name": "tar_barrel", "file": "models/blender/tar_barrel.glb", "tags": ["prop", "barrel", "tar", "charge"],
 "triangles": 3660, "texture": {"size": 1024, "normal": false, "roughness_map": true, "materials": [...]},
 "bytes": 289000, "nodes": ["tar_barrel"], "size_m": [0.49, 0.62, 0.49],
 "made_by": "tools/blender/lib_objects.py:tar_barrel", "frame": "r 0.24 h 0.62, origin on the ground ..."}
```

`frame` says where the origin is, which way the object faces and how big it is (three.js frame: y up, front +z,
metres). **Look here before you build anything: reuse and scale.**

## Commands

```
./ricks blender list              print the library: name, triangles, size, tags, frame
./ricks blender <name ...>        model, bake and export objects (tools/blender/lib_objects.py)
./ricks blender cast [who ...]    the cast's bodies (tools/blender/lib_cast.py)
blender -b --factory-startup --python-exit-code 1 -P tools/blender/lib_objects.py -- <name> --check DIR
                                  the same, plus a check render of each object in DIR (delete DIR after)
```

`./ricks blender` refuses to build with under 4 GB of free disk. One object takes 10 s to 2 min.

## How an object is made

1. Write a builder in `tools/blender/lib_objects.py` and add it to `REGISTRY`. Build the parts with the mesh tools in
   `common.py` (bevelled boxes, lathes, tubes, slabs) and the node materials in `mats.py` (wood, metal with patina,
   straw, cloth, plaster, stripes, tiles). Reuse the builders in `props.py`, `set_court.py`, `set_bridge.py`,
   `cast_hats.py` and `gun.py`. Use real colours: dark aged bronze, weathered wood, black iron, pale-gold straw. Never
   a loud yellow.
2. The builder returns `dict(objs=[...], size=1024, tags=[...], frame='...')`. Optional keys: `wear` (edge wear),
   `normal` (bake a normal map), `part_names` / `part_of` / `pivots` (named nodes with their own pivots, such as a
   gun's barrel and wheels), `xform` (move the geometry before the bake), `post` (a change after the bake).
3. `bake_glb.bake_export` joins the parts, unwraps one atlas and bakes in Cycles:
   - **base colour**: the material's own colour chain times the edge wear, capped at about 0.89 sRGB so white paper
     and linen stay darker than the paper-white heads;
   - **normal map**: only where a material has a bump (wood grain, straw, ground, tiles, fur);
   - **roughness map**: only where roughness varies inside one material (tar runs, bronze patina).
4. Every source material keeps its own named glTF material, so the engine can tell bronze from wood. Texture sizes:
   512 for small hand props, 1024 for props and hats, 2048 only for big surfaces.
5. The GLB goes to `public/models/blender/` and its entry into `index.json`. The PNG bakes are kept only with
   `RICKS_KEEP_BAKES=1`.

The sky (`sky_dome`) is not baked: it is a sphere carrying the painted sky of `sky.py` as an emissive map.

Other builder files register their objects the same way: `lib_town21.py`, `lib_town21_props.py`, `lib_harbour21.py`
(the harbour town of `21_upside_down_cannon`), `lib_seaside23.py`, `lib_stylized.py` ([35](35_STYLIZED_MATERIALS.md)).

## How the engine draws them

Turn the library on with `export const BLENDER_LIB = true;` in the video's `look.ts`. To compare without editing
the file, render with a look switch: `RICKS_EXP=noblib ./ricks render <video> <label>` (three.js shapes) or
`RICKS_EXP=blib`.

- With the flag on, every piece of the Napoleonic kit that has a library twin switches to it by itself
  (`src/engine/kits/napoleonic/glb.tsx`, `bridge.tsx`, `court.tsx`), so a video's `set.tsx` barely changes.
- `BlendModel name p rotY s` draws a whole GLB anywhere. `BlendPart` draws one node at its pivot (a barrel that
  elevates, a wheel that turns). `useBlend(name)` loads a GLB once and returns its nodes. All three are in
  `src/engine/kits/napoleonic/blend.tsx`. `21_upside_down_cannon` uses them in `harbour.tsx` and `town21.tsx`.
- `engineMat` turns each baked material into the look's own material, so the grade, sun, haze and gates treat it
  like any other surface:
  - a material named bronze or copper with metalness 0.5 or more becomes the satin metal (`lookMetal`);
  - everything else becomes the look's toon with the baked maps. Gloss comes from the roughness: none at 0.5 and
    over, so dry wood and cloth stay matte while tar, wax and varnish shine;
  - a roughness map becomes a per-texel gloss map.
- Outlines: large set pieces get `userData.inkOff` (no line). Hand and story props get their line from the video's
  `inkHero` group.

## The cast: Blender bodies, three.js heads

Turn on with `export const BODY_GLB = true;` in `look.ts` (compare with `RICKS_EXP=nobodyglb`). It works in the
Full look only (`REMOTION_LOOK=full`, which stills and renders use).

Each `cast_<who>.glb` (built by `lib_cast.py`, drawn by `src/engine/chars_full/glbBody.tsx`) has these nodes:

- `body`: the coat in its real cut (`COATS` in `lib_cast.py`): `tails`, `skirt`, `robe` or `short`, with collar,
  buttons, belts and baked folds. From the front it keeps the outline of the old body card, so scale stays.
- `upper`, `fore`, `thigh`, `shin`, `foot`: sleeves, legs and shoes.
- `hand_fist`, `hand_open`, `hand_point`, `hand_thumb`: mitten hands in the rig's four hand shapes, so held props
  still sit in the hand.

The head, face, expressions, poses, walk and ground solve stay the rig's own. The coat turns with the face up to
about 30 degrees. The parts keep the bold outline and cast no sun shadow (the rig's seat shade grounds them).

To add a person: put the look in `LOOKS` (`tools/blender/cast.py`), then run `./ricks blender cast <who>`.

### CHAR v14: a drawn costume on an egg body

Turn on with `export const CHAR_V14 = true;` in `look.ts` (compare with `RICKS_EXP=nochar14`). With `CHAR_V14` and
`BODY_GLB` both on, the Blender coat, sleeves and hands are not used. The user is drawn like this instead:

- **Body** (`SackBody` in `glbBody.tsx`): a smooth 3D egg from the body card's own outline, lit from one side like
  the head, with a thin rim on the shade edge.
- **Costume** (`costume14.ts`): drawn flat on the egg, one canvas per person and view, every line one even 7.5 mm
  ink. Cuts: `hussar`, `tails`, `skirt`, `robe`, `short`. Buttons are flat brass dots.
- **Arms** (`hose14.tsx`): one smooth black tube, radius 8.5 mm, never thinner on screen than 5.5 px of a 1080-wide
  frame. Over a dark coat the tube gets a light rim so it separates from the cloth.
- **Hands** (`handTex14`): small white mittens with an even black outline, in the rig's four shapes.
- **Hair** (`hatHair14`, `sideLock14`): under a hat only a slim side lock each side, so no band crosses the forehead.
- **Hats** (`HAT14`): the Blender hats scaled to the head and seated so brows, eyes and some forehead always show.

Two rules that came out of building it:

- Arms and hands stay out of the depth buffer (`depthWrite: false`). In the depth buffer they made the screen-space
  AO paint a grey blob on the face behind a raised hand.
- Keep the BUSY measure of `./ricks light` under its limit with fewer coloured edges on the costume (three braid bars
  instead of five, a dark belt), not with a darker coat.

## A new video

Before any three.js:

1. List every object the script names or needs (not the people).
2. Run `./ricks blender list` and reuse what fits.
3. Build the missing ones (a builder, then `./ricks blender <name>`). For objects you would rather not model, see
   [39](39_MESHY_LOOK_LEARNINGS.md).
4. Place the objects in `set.tsx` with `BlendModel`. Turn on `BLENDER_LIB` if you use the Napoleonic kit's pieces,
   and `BODY_GLB` if you built bodies.

## Pitfalls

- **Coat outline through the face.** The head card is not in the ink buffer, so a 3D coat's line shows through it.
  The rig draws an invisible disc behind each head (`INK_OCCLUDER` in `chars_full/rig.tsx`) to stop this.
- **Black blobs.** Only bronze and copper take the satin metal. Black iron, steel, brass and gilt stay toon with a
  gloss, or they turn black when backlit.
- **Contact shade.** `./ricks surfaces` measures how much a contact shade darkens the ground (GROUNDED). Dark baked
  floors and cloth hanging to the floor hide it: keep floors mid-toned and let table legs show.
- **Renamed parts.** A joined part named like a source object comes out as `name.001`. `split_parts` in
  `bake_glb.py` renames the source to avoid this.
- **Patterns that turn.** Bake object-space patterns before you turn an object (use `post`), or the streaks run the
  wrong way.
- **Close-ups.** Tree clumps and straw ends are built for 30 m and more; they look lumpy close to the lens.
