# The asset library (`public/`)

Every texture and model the kit ships. Remotion serves this folder at the root, so code loads a file with
`staticFile('<path below>')`. How to make new assets:
[kit-docs/roles/06_3D_MODELS_CHATGPT_BLENDER.md](../kit-docs/roles/06_3D_MODELS_CHATGPT_BLENDER.md).

```
public/
  textures/   seamless surface maps: ground/ floor/ wall/ wood/ metal/ foliage/
  models/     GLB models
    blender/  the kit's own library, modelled in Blender (index.json lists every object)
    props/ buildings/ nature/ animals/ sky/   downloaded models, cut and recoloured
    kits/harbour21/   the harbour set of the 21 example
    CREDITS.md        every downloaded model: maker, licence, changes, the credit line
  12_receipt/, 21_upside_down_cannon/   the examples' voice takes and voice.wav
  <video>/    your video's takes and voice.wav (written by ./ricks voice)
```

No music, sound effects or fonts are here. Your music goes in `music/` and your effects in `sfx/` at the repo root.

## Textures

| Path under `textures/` | What | Source and licence | Used by |
|---|---|---|---|
| `ground/cobblestone_square_{diff,nor}.jpg` | village cobbles, 1 m tile | Poly Haven, CC0 | `src/engine/look/photo.ts` |
| `ground/dirt_floor_{diff,nor}.jpg`, `dirt_floor_calm.jpg` | dirt road, 2.07 m tile; calm = low-contrast copy | Poly Haven, CC0 | `photo.ts` |
| `ground/leafy_grass_{diff,nor}.jpg` | meadow, 2 m tile | Poly Haven, CC0 | `photo.ts` |
| `ground/snow_02_{diff,nor}.jpg` | snow, 2 m tile | Poly Haven, CC0 | `photo.ts` |
| `ground/snow_stylized.jpg` | soft stylized snow | drawn in ChatGPT (ours) | sample, not used by code |
| `floor/plywood_{diff,nor}.jpg` | wood grain, 0.5 m tile | Poly Haven, CC0 | `photo.ts` (car wheels) |
| `floor/wood_floor.jpg` | honey stylized wood floor | Sketchfab jenny77, CC BY 4.0 (credit) | Napoleonic kit (court floor) |
| `floor/deck_stylized.jpg` | honey ship deck planks | ChatGPT (ours) | sample, not used by code |
| `wall/plaster_{red,white,yellow}.jpg` | plaster strip | Sketchfab remidoes3d, CC BY 4.0 (credit) | Napoleonic kit |
| `wall/hull_planks_stylized.jpg` | red-brown hull planks | ChatGPT (ours) | sample, not used by code |
| `wood/plank{0,1}[_grey,_calm].jpg` | deck boards | Sketchfab Pasindu.Anjana, CC BY 4.0 (credit) | Napoleonic kit (bridge) |
| `wood/beam.jpg`, `wood/beam_grey.jpg` | beams, rails, posts | stand-in beam texture derived from the plank texture by Pasindu.Anjana (CC BY 4.0) | Napoleonic kit |
| `wood/red_paint_stylized.jpg` | brick-red painted wood | ChatGPT (ours) | sample, not used by code |
| `metal/barrel_hoop.jpg` | iron hoop band | from Sketchfab RipeR barrel, CC BY 4.0 | Napoleonic kit |
| `foliage/leaf_detail.jpg` | grey leaf pattern | derived from leafy_grass, CC0 | Napoleonic kit (poplars) |

More on the CC0 set: [textures/README_polyhaven.md](textures/README_polyhaven.md).

## Models

All downloaded models are from Sketchfab, cut and recoloured. Each one's title, changes and credit line are in
[models/CREDITS.md](models/CREDITS.md). A video that shows a CC BY model or texture carries its credit line.

| Path under `models/` | What (maker) | Licence |
|---|---|---|
| `blender/` | the kit's own objects: sets, props, hats, cast bodies; `index.json` lists them (`./ricks blender list`) | the kit's own |
| `animals/` | horse (MAXDESIGN-3D) | CC BY 4.0 |
| `nature/` | pine (wersaus33), mountain (lowpolyartwork) | CC BY 4.0 |
| `buildings/` | stone wall (stefan_wr), townhouses (xsaevy), inn (D.Milekhin) | CC BY 4.0 |
| `sky/` | anime sky dome (paul_paul_paul) | CC BY 4.0 |
| `props/` | cannon (MenOfMena), barrel (RipeR), medieval props (richmondshanon), hay (polyone), chandelier (Vyacheslav_SD) | CC BY 4.0 |
| `kits/harbour21/` | ship, rowboats, cart, lamp, anchor, binoculars, bicycle, barrel, rope: nine models, makers in `CREDITS.md` | CC BY 4.0; the rope coil CC0 |

## Adding something

- **A texture** goes in the folder for what it covers (add `fabric/`, `stone/`, `roof/` when the first one comes),
  named `<what>[_variant]_{diff,nor}.jpg` or `<what>_stylized.jpg`, with a row above: source, licence, used by.
- **A downloaded model:** keep the uncut download in `models_src/sketchfab/<kind>/<folder>/` (you create
  `models_src/`; it is not shipped). `tools/glb/models.py` writes the cut GLB to `models/<kind>/<folder>/`. Add a row
  to `models/CREDITS.md`.
- **An object you model:** add a builder in `tools/blender/`, then `./ricks blender <name>` writes
  `models/blender/<name>.glb` and its `index.json` entry.
