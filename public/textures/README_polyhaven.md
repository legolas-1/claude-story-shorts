# CC0 photo textures

From Poly Haven (polyhaven.com), all CC0: free to use in videos, no credit needed.
1K JPEGs; `_diff` is the colour map (sRGB), `_nor` the OpenGL normal map. Loaded by `src/engine/look/photo.ts`.

| File stem | Poly Haven asset | Used for | One tile covers |
|---|---|---|---|
| cobblestone_square | cobblestone_square | village cobbles (colour map blended 50 % with a 10 px Gaussian blur of itself to soften the joints) | 1 m |
| dirt_floor | dirt_floor | dirt road | 2.07 m |
| leafy_grass | leafy_grass | meadow (tinted green: the scan has dead leaves) | 2 m |
| snow_02 | snow_02 | snow on the pass | 2 m |
| plywood | plywood | wood grain on the car's wheels | 0.5 m |

Derived file: `leaf_detail.jpg` - the leafy_grass colour map turned grey (its light-dark
pattern only, mean ~0.86), written by `tools/glb/models.py leaf`; the Napoleonic kit's poplar crowns multiply it by their
autumn colour.
