# 35. Stylized materials from drawn references

How to get objects with a rich toy-like finish: shiny cast iron, matte rubber, painted wood, soft snow. Draw each
object and material first, build the object in Blender ([30](30_BLENDER_PIPELINE.md)), then match its material to the
drawing by measuring.

What ships: three objects built this way, `sty_cannon`, `sty_wheel` and `sty_crate`
(`public/models/blender/sty_*.glb`, builders in `tools/blender/lib_stylized.py`). Rebuild them with
`./ricks blender sty_cannon sty_wheel sty_crate`. The drawings and the three.js test scene are not shipped.

## The method

1. **Draw the references** in an image model such as ChatGPT. Paste one fixed style paragraph word for word on
   every picture of the set, so all pictures match. Per object, make:
   - a turnaround sheet (front, side, back, top, three-quarter): the Blender blueprint;
   - a beauty shot in 9:16: the look target for the render check;
   - a sheet of material balls, one sphere per material under the same sun: for matching shaders;
   - seamless flat-lit tiles for big surfaces (deck, hull, snow): colour textures.
2. **Build in Blender** with the turnaround as the size and shape guide. Bake and export the GLB.
3. **Match by numbers.** Sample the lit, mid and shade colour of each material ball and set your material to them.
4. **Check side by side.** Render at the beauty shot's angle, put it beside the drawing, fix, repeat.

Take only materials and light from a reference. Never copy someone else's characters or marks.

## Material cards (display sRGB, measured on one material-ball sheet)

| Material | Lit | Mid | Shade | Notes |
|---|---|---|---|---|
| Cast iron | highlight about `#c2a99f` | `#484347` | `#292626` | one broad soft warm highlight, a lighter rim on the shade edge; smooth, no grain |
| Satin metal (hubs, struts) | highlight about `#fcf7f3` | `#6f6b70` | `#544e4d` | brushed streaks along the form, crisp bevels, big hex bolts |
| Rubber | `#545154` | `#302f33` | `#222123` | matte, a faint sheen only on the lit top, chunky tread |
| Deck wood | `#e46534` | gaps `#461b0b` | `#8d3215` | warm orange-tan planks, painted grain, dark gaps, round pegs |
| Red paint | `#c43f28` | `#982b1c` | `#882314` | flat paint with faint grain, a glossy wet highlight |
| Hull wood | `#b54229` | `#8f2b1b` | `#8e2916` | red-brown planks, nail rows at plank ends |
| Snow | `#e0e4f8` | `#c3cceb` | `#b7c0df` | never pure white; blue-lavender shade, soft lumps |
| Rope | `#ebb97b` | `#b8834d` | `#583a20` | tan, deep twist grooves |

Shared by all: every edge bevelled and rounded, strong AO in creases, a warm sun from the upper left, blue-tinted
shade.

## What makes the look

- **Metal shows ONE broad warm highlight.** Give the metal a dark reflection world with one tall warm soft light on
  the camera's side. A bright, even environment gives several small highlights and the metal reads as painted
  plastic.
- **Metal is nearly full metal.** Iron: metalness about 0.9, roughness about 0.3. Rubber is not metal: metalness 0,
  roughness about 0.57, with a broad soft highlight.
- **Mid-grey iron, not black.** Black iron loses its form.
- **Post effects carry the frame.** Tinted ambient occlusion, a mild depth blur and a light bloom. Without them the
  frame reads flat.
- **Build shapes in pieces.** A carriage side made of three stepped, bevelled boards reads right; one extruded slab
  reads as a flat block. A tyre is a fat ring whose bead sits round the hub; a plain torus buries the hub.
- **Dress the scene.** A hero object alone on an empty floor looks unfinished: add a second object behind it.

## Pitfalls

- **Material names change on export.** Blender's glTF export can name a material `sty_iron.001`. If your code picks
  settings by material name, strip the `.NNN` suffix first, or no setting applies and every tweak seems to do nothing.
- **Lathe direction.** A three.js `LatheGeometry` profile must run with y increasing, or the faces point inward and
  half the shape is culled.
- **Outline gaps on hard edges.** An inverted-hull outline needs smooth normals of its own (merge the vertices
  first), or the line opens at every hard edge.
- **Tiles drawn by an image model are too saturated.** Grade them toward your reference before use.
