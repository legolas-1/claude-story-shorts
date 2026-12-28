# Sketchfab models shipped with the kit (CC BY 4.0)

The Folder column is relative to `public/models/` (models) or `public/` (texture packs). The whole library is listed in
`public/README.md`.

Each needs a credit line in the description of any video that shows it.

| Folder | Model | Maker | Licence | Changes |
|---|---|---|---|---|
| animals/horse_maxdesign | "Horse" (sketchfab.com/MAXDESIGN) | MAXDESIGN-3D | CC BY 4.0 | body cut to 1,876 triangles (4,012 in all), colour map flattened, normal map dropped (horse_lo.glb) |
| nature/pine_wersaus33 | "Pine Tree - PS1 Low Poly" (uid d71ceeb303644e649d09fe8038aa5e47) | wersaus33 | CC BY 4.0 | none |
| nature/mountain_lowpolyartwork | "Low Poly Mountain Free" (uid dabda46f9be2416c93a4b584be17786b) | lowpolyartwork (Poly Craftsman) | CC BY 4.0 | recoloured in code |
| buildings/stonewall_stefanwr | "Stone wall" (uid 0788f8b362a6463fa08ad75273c530ea), 1k textures | stefan_wr (Stefan William Rudebjer) | CC BY 4.0 | spec-gloss material moved to base colour slots |
| sky/sky_paul | "FREE - SkyBox Anime Sky" (uid 56a60c1d1e8b44eabff138374f996d8f), 4k texture | paul_paul_paul | CC BY 4.0 | spec-gloss material moved to base colour slots |

Description lines:

```
3D models from Sketchfab (CC BY 4.0): "Horse" by MAXDESIGN-3D, "Pine Tree - PS1 Low Poly" by wersaus33,
"Low Poly Mountain Free" by lowpolyartwork, "Stone wall" by stefan_wr, "FREE - SkyBox Anime Sky" by paul_paul_paul.
```

## Napoleonic kit (Vienna 1805)

The uncut downloads are not shipped; to cut one again, download it from Sketchfab (uid in the table) to `models_src/sketchfab/<kind>/<folder>/<folder>.glb`. The cut files are made by `tools/glb/models.py` (run from the repo root with
`.venv/bin/python tools/glb/models.py [names]`). In every model the normal, roughness and metal maps are dropped and
the colour map is flattened.

| Folder | Model | Maker | Licence | Changes |
|---|---|---|---|---|
| textures/floor (wood_floor.jpg) | "Tileable Stylized Wooden Floor Texture" (uid 167a3fd14d65456dacfacd9eee793e6f) | jenny77 | CC BY 4.0 | colour map only, tinted honey #bf8a4a, seams darkened (floor.jpg: court floor and wainscot) |
| textures/wood (plank*.jpg) | "Stylized Wood Pack" (uid 4859a76994cc49e2ba451d204e24574d) | Pasindu.Anjana | CC BY 4.0 | two plank crops tinted honey #bf8a4a (plank0.jpg, plank1.jpg: bridge deck boards) |
| textures/wall (plaster_*.jpg) | "FREE Stylized Trimsheet - Plaster" (uid 3b7d1e950fa34a619210a89504d239f6) | remidoes3d | CC BY 4.0 | plaster strip cropped and tinted court red #a8262a and Habsburg yellow #e2b84e |
| buildings/townhouses_xsaevy | "LowPoly European Townhouses" (uid 836696792bdd40bbb9a9082789053b9d) | xsaevy | CC BY 4.0 | two houses: 5,183 and 6,894 triangles; pink to cream/yellow, purple roofs and glass mansard to red tile, awning deleted, shop window painted over |
| buildings/house_milekhin | "Stilized house" (uid 191a15100a9a487fa39540a208bed857) | D.Milekhin | CC BY 4.0 | turret cut, saturation +30 %, roof #d8452a; 4,694 triangles (inn.glb) |
| props/cannon_menofmena | "Napoleonic Era Cannon" (uid 4f8d69ba311745dda220dbde960d5fc6) | MenOfMena | CC BY 4.0 | loose ammunition deleted; coloured in code (bronze #c8923a, ochre carriage, black iron, spokes drawn 1.5x thick); 7,239 triangles |
| props/barrels_riper (hoop: textures/metal) | "Barrels" (uid 71b622c6e4aa4a848d9b6fcdbfc27ad7) | RipeR | CC BY 4.0 | one barrel, cut to 902 triangles; handle, hoop studs and grape emblem removed; staves #b9743c; tar added in code |
| props/medievalprops_richmond | "Stylized Medieval Props" (uid 4b6cab7e72de47a48026e23adf668b61) | richmondshanon | CC BY 4.0 | five props kept: crate 352, fence 612, crate stack 1,360, handcart 990, bales 324 triangles |
| props/hay_polyone | "Free Pack - Stylized Hay Bale" (uid 036289580a6a467b9705cd9a311747c1) | polyone | CC BY 4.0 | roll 644 and stack 132 triangles, straw #e8b93c, 1k texture |
| props/chandelier_vyacheslav | "Chandelier lowpoly" (uid e7a99b9024904ce3ac60c8831acd0418) | Vyacheslav_SD | CC BY 4.0 | gold #d9a441, candles unlit; 3,004 triangles |

Description lines for a video that uses the whole kit:

```
3D models from Sketchfab (CC BY 4.0): "Tileable Stylized Wooden Floor Texture" by jenny77, "Stylized Wood Pack" by Pasindu.Anjana,
"FREE Stylized Trimsheet - Plaster" by remidoes3d, "LowPoly European Townhouses" by xsaevy, "Stilized house" by D.Milekhin,
"Napoleonic Era Cannon" by MenOfMena, "Barrels" by RipeR, "Stylized Medieval Props" by richmondshanon,
"Free Pack - Stylized Hay Bale" by polyone, "Chandelier lowpoly" by Vyacheslav_SD.
```


## Harbour kit (`kits/harbour21`, used by the example video 21_upside_down_cannon)

The uncut downloads are not shipped (download them from Sketchfab to `models_src/<folder>/<folder>.glb` to cut them again). Cut and recoloured by `tools/glb/harbour21.py` into
`harbour21/` (flat glTF colours, no textures or shine; sizes, triangles and notes in `harbour21/manifest.json`; preview
`out/videos/21_upside_down_cannon/21_models_preview.jpg`).

| Folder | Model | Maker | Licence | Changes |
|---|---|---|---|---|
| ship_lord00120 | "VR Showcase: Cartoony Pirate Ship" (uid bf0dc26d15c649cb87333b696672bb3a) | Jakob Baldwin (lord00120) | CC BY 4.0 | `harbour21/ship.glb`: sea, island, sky, clouds, birds, far ships, water plane, animation, the three pirates, all sails, the flag, a lantern card, a hammock and the side braces dropped (no skull emblem in the download); yards squared across the ship; flat colours (hull #8a5a32, yellow wale, honey deck, #6b4428 masts, red castle trim); cut 72k -> 24.8k triangles; hull 30 m, bow +x. No sails or flags added (the kit adds its own); yard heights in `harbour21/manifest.json` |
| rowboat_muyaya | "Stylized Low Poly Rowboat with Paddles" (uid f2c35c716f32474e96cce3625073e6b8) | muyayaconcept | CC BY 4.0 | `harbour21/rowboat_{orange,green,yellow,purple}.glb`: flat colours (planks orange/green/yellow/purple, cream gunwale, wood thwarts and oars, iron oarlocks), 4 m long, bow +x |
| cart_unalaltindag | "Low Poly Stylized Cart with Wooden Barrels" (uid 309cf22723954326bad2f4733f4a2baa), 1k textures | Ünal Altındağ (unalaltindag) | CC BY 4.0 | `harbour21/cart.glb`: the barrels off, flat colours (#c4884a wood, #8a5a32 rails, iron tyres), 2.4 m long with its shafts (+x); bed height in the manifest. No cradle modelled |
| lamp_fameproductions | "Street lamp post" (uid 82818c1deeb24b2fbe84ba6cc20f79ef), 1k textures | Faheem Yusuf (FameProductions) | CC BY 4.0 | `harbour21/lamp.glb`: flat #20222a iron, the panes a separate warm `glass` material, cut 3.1k -> 1.4k triangles, 3.6 m tall |
| rope_avramania | "Rope Coil - Low Poly Medieval, CC0" (uid f61c5106eaaa45188e2cb805ed998f21) | Avramania | CC0 | `harbour21/rope.glb`: flat hemp #d8b878, 0.7 m across |
| anchor_tepidgames | "Low-Poly Anchor" (uid 1ee6f0ab72154b7d95cf6569f6354d2b) | TepidGames | CC BY 4.0 | `harbour21/anchor.glb`: flat near-black iron #2a2c30 (no rust tint), 1.5 m tall |
| binoculars_willhenniker | "Stylised Binoculars" (uid b77fcf18510f410c915456193111a8db), 1k textures | WillHenniker94 | CC BY 4.0 | `harbour21/binoculars.glb`: strap, strap loops and lens covers dropped; navy body, brass hoods/eyepieces/focus wheel, pale blue lenses; 0.18 m wide, objectives to +x |
| bicycle_tolotedesign | "Low Poly Bicycle" (uid e844c99894c94af297384d9ab937ab49) | tolotedesign | CC BY 4.0 | `harbour21/bicycle.glb`: flat colours (teal frame, near-black tyres and grips, brown saddle, silver metal), 1.75 m long, front wheel +x |
| barrel_brysew | "Cartoon Barrel" (uid 04c4c50f85ed4f53b22f0452dae7b791) | brysew | CC BY 4.0 | `harbour21/barrel.glb`: ground disc dropped, flat #b9743c staves and #3e2c3a hoops, 0.9 m tall (use it only if it beats `barrels_riper`) |

Description line (only for the models that end up in the final cut):

```
3D models from Sketchfab (CC BY 4.0): "VR Showcase: Cartoony Pirate Ship" by Jakob Baldwin, "Stylized Low Poly Rowboat
with Paddles" by muyayaconcept, "Low Poly Stylized Cart with Wooden Barrels" by Ünal Altındağ, "Street lamp post" by
Faheem Yusuf, "Low-Poly Anchor" by TepidGames, "Stylised Binoculars" by WillHenniker94, "Low Poly Bicycle" by
tolotedesign, "Cartoon Barrel" by brysew.
```
