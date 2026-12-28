# 3D models: ChatGPT references, Blender, the model library, three.js

For whoever makes a new object: reference pictures drawn in ChatGPT, building and baking in Blender from code, the
model library, downloaded models and their licences, how three.js maps the materials, and how much detail an object
needs. Surfaces and shine are in [05_MATERIALS_AND_TEXTURES](05_MATERIALS_AND_TEXTURES.md).

## A. Who makes what

1. **Blender makes every object that is not a person** (sets, props, hats, sky dome, far background) **and the cast's
   3D bodies. three.js keeps colour, light, faces, expressions, hands, the rig, outlines, the gates and the render.**
   [30]
2. **Never render final frames in Blender (Eevee or Cycles).** A set built in Blender is drawn by three.js through
   the Blender set kit: `./ricks blenderset`, [41].
3. **Real-world colours, never toy colours on real objects** (a cannon is aged bronze, not yellow). B18

## B. Reference pictures in ChatGPT

5. **Draw each object and its materials in ChatGPT first, then build it in Blender and match its material in
   three.js to the drawings.** From any reference frame take only materials and light, never its characters or
   marks. [35]
6. **One chat per object family, with this picture set:**
   - a turnaround sheet (front, side, back, top and 3/4 views): the blueprint for size and shape;
   - a beauty shot of the object in its scene at 9:16: the look target for the render check;
   - seamless flat-lit tiles (about 1254 px) of each surface: the base colour textures;
   - one picture of eight spheres, one per material, under the same sun: for matching the shader.
7. **Every prompt has five parts, in this order:**
   1. Style block: one fixed paragraph, written once per set, saved beside the pictures as `style.txt` and pasted
      word for word on every picture. Only the scene changes.
   2. Scene, as separate pieces with clear edges: what the picture must show, and the view.
   3. Ground: one plain ground (flat colour or plain paper).
   4. Words: by default "no readable words, letters or numbers anywhere"; otherwise 1-3 words in quotes, in a named
      type style. Why: ChatGPT garbles small and long text.
   5. Size and closing line, last: the shape (for example 9:16) and one short line on what stays fixed and what must
      not appear.
8. **Attach the references with the first message,** then send one message per picture: "Next picture: a new picture,
   not an edit, in exactly the same style and rules. Scene: ...".
9. **A style paragraph to start from** (fill the brackets):

   > Style: a stylized 3D cartoon render in the look of the attached reference frames, but only their materials and
   > light, not their characters. Chunky, simplified shapes with real-world proportions and real-world colours; every
   > edge softly rounded and bevelled; clean hand-painted PBR materials: [one clause per material, e.g. smooth dark
   > charcoal cast iron with one broad soft white highlight and a lighter rim where it turns from the light]. Warm
   > bright sun from the upper left, soft shadows, strong ambient occlusion in every crease, slightly blue-tinted
   > shade. No noise, no film grain, no outlines, no people, no readable words, letters or numbers anywhere.

10. **Measure the sphere picture into material cards** (lit, mid and shade hex per material) and match the shader to
    them. Regrade a tile that comes out more saturated than the reference. [35]
11. **To diagnose shine, give ChatGPT a crop sheet of the reference beside your render.** Why: it names what the eye
    misses, such as a missing warm reflection. [35]
12. **ChatGPT picture limits and saving pictures** are in [13_PRODUCTION_OPS](13_PRODUCTION_OPS.md).

## C. Building in Blender

13. **Look in the library first: reuse and scale.** `./ricks blender list` prints it. Each entry in
    `public/models/blender/index.json` has `name`, `tags`, `triangles`, `texture`, `size_m` and `frame` (origin,
    facing and size in three.js terms: y up, front +z, metres). [30], B17
14. **Model a missing object as a builder in `tools/blender/lib_objects.py`, registered in `REGISTRY`.** Use the mesh
    tools of `common.py` and the node materials of `mats.py`; reuse `props.py`, `set_court.py`, `set_bridge.py`,
    `cast_hats.py` and `gun.py`. A builder returns `dict(objs=[...], size=1024, tags=[...], frame='...')`, with
    optional `wear`, `normal`, `part_names` / `part_of` / `pivots`, `xform` and `post`. [30]
15. **Build and bake with `./ricks blender <name ...>`; bodies with `./ricks blender cast <who>`** after adding the
    look to `LOOKS` in `tools/blender/cast.py`. Blender must be on the PATH. One object takes 10 s to 2 min, and the
    command refuses under 4 GB of free disk. `--check DIR` writes a check render per object; delete DIR afterwards.
    The baked coats are not drawn while `CHAR_V14` is on.
16. **The bake:** parts joined, one packed atlas, a Cycles bake, JPEG quality 86 inside the GLB. Texture size 512 for
    hand props, 1024 for props and hats, 2048 only for big surfaces. What goes into the maps:
    [05 rule 31](05_MATERIALS_AND_TEXTURES.md).
17. **Each source material keeps its own glTF material, named after it,** because the engine maps materials by name
    ([05 rule 25](05_MATERIALS_AND_TEXTURES.md)). Object names start with the part kind: `bronze_`, `iron_`, `wood_`,
    `bore_`.
18. **Bake object-space patterns before turning an object** (use `post`). Why: straw streaks ran across a turned
    bundle.
19. **Frames are in metres, Y up, no Draco,** so one model can replace another without code changes.
20. **Blender runs headless from code:** `blender -b --factory-startup --python-exit-code 1 -P <script>`. A change is
    an edit and a re-run.
21. **The sky is not baked:** a unit sphere carries the painted sky as its emissive map. Flags stay three.js because
    they wave with time.
22. **Blender colour sockets are scene-linear:** convert sRGB picks first, or the colours bleach.

## D. Using the models in three.js

23. **List every object before any three.js:** what the script and picture notes name or need (not people), and for
    each one reuse or make. Write the list as `src/videos/<video>/objects.json` (`name`, `named`, `source` = library
    | made) and compare it with `./ricks blender list` by hand: no code in the kit reads this file. B17
24. **Turn on `BLENDER_LIB = true` (and `BODY_GLB = true`) in the video's `look.ts`.** Kit pieces with a library twin
    then switch by themselves. In `src/engine/kits/napoleonic/blend.tsx`: `useBlend(name)`, `BlendModel`, and
    `BlendPart` for one node at its own pivot (a barrel lifting on its trunnions). Exp `noblib` / `nobodyglb` to
    compare. [30]
25. **`engineMat` maps the baked materials by name:** see [05 rule 25](05_MATERIALS_AND_TEXTURES.md).
26. **Gotcha: Blender renames a clashing part or material to `name.001` (glTF `name001`), which breaks mapping by
    name.** `split_parts` in `tools/blender/bake_glb.py` renames the source parts to avoid it. If you match names in
    your own code, strip the `.NNN` suffix first.
27. **A lathe profile runs with y increasing.** Why: otherwise the faces point inward and half the shape is culled. A
    lathe shell seen from its mouth needs a dark disc inside.
28. **An inverted-hull outline needs its own smooth normals** (merge positions). Why: split normals open gaps on hard
    edges.
29. **3D coats, limbs and hats cast no sun shadow;** the rig's seat shade grounds them. [30]

## E. Detail: how much and where

30. **Decide each object's detail tier from the story plan before modelling.** A: hero prop (6-10 parts, bevelled
    rims, a second material, one moving part, 15-30 marks, a contact shadow); A in a hand (3-5 parts); B: acting
    surface; C: near dressing (3-5 parts); D: architecture; E: sky and water (painted). One or two tier A per shot.
    See rule 48. B20
31. **Nothing unfinished near the lens:** the closer a sharp object, the higher its tier.
32. **Detail in three sizes.** Under 1 % of the frame it is texture, above that geometry; bevel edges to catch a
    highlight. [25], [23]
33. **On simple cast props, change the silhouette instead of adding parts.** [04]
34. **A vehicle has about 20 part kinds and a silhouette broken every few degrees,** so it reads even as a 60 px
    speck.
35. **Use instancing for anything with more than 10 copies.** [22]
36. **Far things are simple shapes in haze.** Remove too-detailed things far away. Example:
    [video 21's SETS.md](../../src/videos/21_upside_down_cannon/SETS.md).

## F. Lofted models (the kit's car, horse and tow rig)

37. **Show stills before a full render, and have a read-only critic agent review them for several rounds.** [21]
38. **Paint dark coats, tyres and oiled wood raw** (`deep()` in `src/engine/kits/alpine/car.tsx`, `dye()` in
    `src/engine/kits/georgian/horse.tsx`). Why: the look repaints mid browns pink and darks grey-violet. [21]
39. **A rope's length comes from its own two end points times a slack factor; a strap is the body's own section 1 cm
    proud; end an inner loft inside the outer one; cut pieces that only read as a blot.** [21]

## G. Downloaded models, licences and credits

**Every downloaded model carries its own licence. Check it before you share a video, or a repository that contains
the model.** The third-party models that ship with the kit are credited in
[public/models/CREDITS.md](../../public/models/CREDITS.md). No BlenderKit models ship with the kit, and the only Meshy models are the seaside kit's own:
`tools/meshy_import.py` and `tools/blendkit.py` are for models you fetch yourself, into `models_src/`.

40. **Claude never downloads a model on its own.** You pick from a numbered sheet, sign in yourself and approve each
    download. B17
41. **Cut and tint each downloaded model once with `tools/glb/`:** `glbio.py` bakes transforms, `simplify.mjs` cuts
    triangles, `models.py` holds one recipe per model. Scale every axis from the model's own units. Why: a wall that
    came in centimetres made 35 m slabs. [26], [21]
42. **three.js 0.187 dropped spec-gloss materials:** move the diffuse map into the base-colour slot. Keep uncut
    downloads in `models_src/`, out of `public/`. [21]
43. **Too much detail reads wrong:** a 14.6k-triangle horse looked too detailed beside the cast; a 4k cut with a
    flattened colour map fits.
44. **Downloaded models are opt-in per video** (`HORSE_GLB`, `SCENE_GLB` in `look.ts`), **and every CC BY model needs
    its exact credit line in the video description.** The lines are in `public/models/CREDITS.md`. Models you build
    yourself need no credit. [21], [26], B60

## H. Sources, layers and real products

45. **Where an object comes from, in this order:** the kit's Blender library; BlenderKit
    (`python tools/blendkit.py search "station clock"`, then `get`; prefer `cc_zero`, then `royalty_free`, and log each
    download in `models_src/blendkit/SOURCES.md`); Meshy for a textured hero prop that does not act
    (`./ricks meshy import <video> <name>`); then your own Blender model. A prop the story animates (a clock whose
    hand stops, a lid that opens) stays your own model with moving parts. See rule 48. [39], B17
46. **Layered flat parts never share a plane:** a dial over its backing disc, a label on a panel or a sign on a wall
    gets a gap (about 3 mm at prop scale) or a polygon offset. Check every layered prop in the renderer the video is
    finished in. Why: shared planes can look fine in one renderer and go black in another.
47. **A real product the voice names is modelled so it is recognised at phone size:** right proportions, bezel, and
    what is on its screen. Ask before drawing a real logo.

## I. Tools and hardware

48. **Tools and hardware seen close are real metal models:** a spanner, bolts, nuts, chains and hooks come from
    BlenderKit, then Meshy, never from code-drawn blocks. Check name `OBJECTS`, judged by eye. [44]

[04]: ../references/04_SHAPE_GUIDE.md
[21]: ../references/21_ALPINE_KIT.md
[22]: ../references/22_VISUAL_RICHNESS.md
[23]: ../references/23_CONTACT_EFFECTS_AND_RIDING_CAMERA.md
[25]: ../references/25_SURFACES_AND_OUTLINES.md
[26]: ../references/26_NAPOLEONIC_KIT.md
[30]: ../references/30_BLENDER_PIPELINE.md
[35]: ../references/35_STYLIZED_MATERIALS.md
[39]: ../references/39_MESHY_LOOK_LEARNINGS.md
[41]: ../references/41_BLENDER_SET_KIT.md
[44]: ../references/44_LEARNINGS_FROM_VIDEO_23.md
