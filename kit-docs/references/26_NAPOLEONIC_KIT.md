# 26 — Napoleonic kit (Vienna, 1805)

A rigged river bridge, an Austrian gun bank and a court martial, with French and Austrian uniforms. Code:
`src/engine/kits/napoleonic/`.

**Use it:** in the video's `set.tsx`, import the pieces you need, for example
`import {River, BridgeDeck, Bank, Cannon} from '../../engine/kits/napoleonic/bridge';`, and draw them in `SetBefore`.
In `stage.ts`, give a person `who: 'murat'`. The cast is part of both character sets (`engine/chars`,
`engine/chars_full`).

## Cast (`cast.ts`)

| Who | Look | Use for |
|---|---|---|
| `murat` | blue coat covered in gold braid, magenta breeches, bicorne with a tall white plume tipped magenta | the loud marshal (never named) |
| `lannes` | dark blue coat, gold lapels, magenta sash, white breeches, plumed bicorne | the second marshal (never named) |
| `auguard` | white coat, black collar, yellow buttons, blue trousers, crested Austrian helmet | guards |
| `auguard2` | the same, stocky, big moustache, black and yellow sash | the sergeant |
| `autorch` | the same, small (0.9) with a big head | the young guard with the torch |
| `augeneral` | white coat, red collar and trousers, gold epaulettes, grey moustache, bicorne with a green plume | the Austrian general (on foot) |
| `grenadier`, `grenadier2` | tall black bearskin, blue coat, white lapels and cross belts, red epaulettes | French grenadiers |
| `judge`, `judge2` | bare-headed, powdered hair, dark green / dark grey coat | the court martial |
| `gunner`, `gunner2` | brown coat with red facings, black felt hat, buff breeches | gun crews at work (background) |
| `auclerk` | plain dark blue coat, powdered hair, glasses | the court's clerk (background) |

The hero colour is **magenta** (`#d02a7a`: Murat's breeches and plume tips, Lannes' sash). No set uses it. The
heroes always smile (`expr: 'happy'`).

Look fields (`NapFields` in `dress.ts`): `outfit: 'coatee'` (a uniform coat cut away over the breeches; `second` is
the collar and turnbacks), `lapel`, `braid`, `belts` (white cross belts), `sash` / `sash2`, `epaulet`, `plume` /
`plume2` / `plumeH` (feathers, their tips, their length in metres), `cockade`. Hats: `bicorne`, `bearskin`, `helmet`
(its crest takes `hatBand`). The framing gate knows them (`camera/camera.ts`, `HAT_TOP` / `HAT_W`).

## Sets and props

`bridge.tsx` (outdoors), `court.tsx` (the court), `paint.ts` (ink-free painters: `river`, `skyline`, `chevrons`,
`sentence`).

| Piece | What |
|---|---|
| `River` | bright blue water plane, no ink line; its curl marks slide with `t` |
| `BridgeDeck` | the deck along z: planks, stringers, rails, pile bents down to the water |
| `Bank` | grass or road on top (`road`), an earth face down to the water |
| `Poplar`, `POPLAR_COLS` | columnar autumn poplars; `FarCity` is the hazed city strip |
| `StrawBundle`, `TarBarrel`, `Charge` | the odd object: straw bundles and a tar barrel lashed to the planks |
| `Cannon` | bronze barrel, ochre carriage, two spoked wheels; local +x is the muzzle; `s` scales it (1.3 puts a barrel at a guard's chest) |
| `SentryBox`, `Guardhouse`, `ShotPile` | the Austrian bank: chevron sentry box, white guardhouse with a red roof, iron balls |
| `Flag`, `AuFlag`, `FrFlag` | flags that wave with `t`; Habsburg black over yellow, French tricolour |
| `Barge`, `PowderCart`, `Rammer` | a plank river barge that bobs (move it by moving `p`), a two-wheeled powder cart, a rammer from a gunner's hand into a muzzle |
| `SunGlow` | the sun in the sky: an additive disc and halo; put it far out along the sun offset |
| `Torch`, `Musket`, `Kerchief` | held at a hand point from `charPts`, drawn in `SetAfter` (give the torch bearer `handUp: 1`) |
| `JudgeChair`, `InkPot`, `SentencePaper`, `Candlestick`, `Banner` | the court; add the Georgian `Table` and the India `Chandelier` |
| `CourtRoom` | the court in daylight: floor, back and left walls, ceiling, and a +x wall of tall open windows |
| `SunBeams` | visible beams from the window openings to the floor; pass the same sun offset the light uses |

## Light

The kit is built for a bright day with light from a source you can see: `TOD` `'day'`, `MOOD` 0, no `INTERIOR_AT`.
Set a low sun per shot with **`SUN_OFF(f)`** in `look.ts`. It returns the offset toward the sun for the light, the
shadows and the face light on frame `f`, in place of the look's fixed one (`src/engine/render/Video.tsx`).

- Bridge and close shots `[10, 4.6, 1]`: a side sun about 25 degrees up; long shadows across the deck.
- Bank `[2.9, 2.3, 9.6]`: the sun about 13 degrees up, just inside the frame, drawn with `SunGlow`. The guards are
  rim-lit and their shadows run at the camera.
- Reverse angle on the guards `[-6.5, 4.0, -5.5]`: over the camera's right shoulder, so the faces are lit.
- Court `[8, 5, 2.5]`: through the +x windows, with `SunBeams` `k` 0.15 (0.32 blows out a face standing in a beam).

With nothing cool in the video the COOL gate fails. Loosen it in `look.ts`:
`export const LIGHT_LIMITS = {bg: 0.62, busy: 0.05, cool: 0.05};` (`19_LIGHT_V10.md` section 1).

## Framing notes

- A close shot of a set prop uses the subject `'prop:name'`. A bare name is read as a person and frames nothing.
- Frame the odd-object close shot from the deck side, not over the rail: the rail fills the foreground.
- Shoot the bank from the bank itself, not from the bridge. Keep two framed guards about 1 m apart, or `MS` pulls
  back to full figures.
- A vertical frame holds two people at a readable size. Frame a lineup in pairs, one key per pair.
- The torch flame is unlit. A lit flame washes out to pale pink and reads as a spear.

## Busy-world notes

The hero must still read first (`22_VISUAL_RICHNESS.md`).

- **Life in every frame, placed where this camera looks.** Put background people (`bg: true`) in the gaps beside
  the framed pair, 4 to 7 m behind them, worked out from the camera's view line. Placed at random they hide behind
  the framed people. A framed person never has a background twin.
- **Something moves in every shot:** walkers, waving flags, a bobbing barge, birds, smoke, the torch flame.
- **Story-true dressing:** guns with a gunner ramming a muzzle, a powder cart, crates, tar barrels, shot piles,
  rope coils, tents, a flag at the bridge end, the far army on the far bank, barges.
- **No plain floor or wall behind a lineup.** Stand the pairs in the sets.
- **Court:** frame two judges by naming both as subjects. Evidence on the floor and the low bar of the court fill
  the empty floor. Keep the window wall in frame, so the light has a source.
- **Odd-object close shot:** a 55 degree lens from the deck keeps the next charge behind the camera and lets the
  people walking up show behind the charge.

### Bank and court

- **A sun the eye reads as a sun:** a hard white-hot disc in a gold and orange halo, about 10 degrees up, with
  nothing in front of it. A tree in the sun's line turns the glow into a streak.
- **The crew reads when it works between the framed pair:** stand the two guards about 1.9 m apart either side of
  a gun, so the gunners show between them.
- **The low ground of a standing shot:** fill 3 to 4.5 m from the lens with story clutter at varied depths: shot
  piles, a dropped rammer, a bucket, a rope coil, wheel ruts, grass tufts. Keep crates small at the edge.
- **Court:** tighten the group around the table to get medium-shot faces. Fill the floor between the bar and the
  lens with a rug, a bench with a sword and dropped papers. Seat the clerk at the table's end and stand a guard in
  the gap between the judges' heads.

## Downloaded models and textures (`glb.tsx`)

Wood needs grain and walls need texture, so the kit also has pieces built on downloaded models and texture maps.
They are already cut and tinted in `public/models/` and `public/textures/`. Credits, and the description lines a
video must carry when it shows them, are in `public/models/CREDITS.md`.

- **Wood:** `GlbDeck` lays 0.22 m boards with gaps, each board varied ±8 % in colour. Without the gaps a deck reads
  as one flat sheet. Rails, posts, stringers and piles use the beam strip (`textures/wood/beam.jpg`) through
  `tileBox`, which counts UVs in real tiles so the grain keeps its size on any box. The court floor and its
  wainscot use `textures/floor/wood_floor.jpg`.
- **Plaster:** `CourtShell` has red plaster in mirrored tiles, a darker foot band above a wood wainscot, a cornice
  and curtains at each window. `CourtShell front` adds a wall behind the camera that only casts shadow, so sun
  enters only through the windows. `PlasterHouse` is the guardhouse in yellow plaster with a stone base.
- **Ground:** keep the bump of a cobble texture low (0.15). Higher bumps add rings to the `GROUNDRIM` gate
  (`25_SURFACES_AND_OUTLINES.md` section 10).
- **Story props:** `GlbCharge`, `GlbStraw`, `GlbBarrel`, `GlbCannon`, and `FuseCord` from charge to charge. They
  get the 4.5 px line when the video draws them in `SetAfter` or inside a group with `userData={{inkHero: true}}`
  (`25_SURFACES_AND_OUTLINES.md` section 3). Lash each charge with straight ropes to deck rings; a rope ring round
  the rolls reads as a stray hoop.
- **Scenery, no line:** `FarTown` (townhouses in two rows with a dome and a spire, hazed), `GlbTownhouse`, `GlbInn`,
  `GlbProp` (`handcart`, `fence`, `crate`, `stack`, `bales`, `haystack`), `GlbChandelier`, `Lantern`.
- **The cut tools** (`tools/glb/`): `glbio.py` reads and writes plain GLBs, `simplify.mjs` cuts triangles with
  meshoptimizer, `models.py` holds one recipe per model (cut, tint, flatten the colour map, place, ground). They
  read uncut downloads from `models_src/`, a folder you add.
- **Known surface fails:** inked shot piles and rope coils on the ground count as rings in `GROUNDRIM`. Feet behind
  a bar or a bench give a low `GROUNDED` value.

## Blender models (`blend.tsx`)

The kit's pieces also exist as models built in Blender, in `public/models/blender/` (`./ricks blender list`,
`30_BLENDER_PIPELINE.md`).

- A video turns them on with `export const BLENDER_LIB = true;` in its `look.ts` (exp `blib` / `noblib`). The kit
  pieces then draw the Blender models through `blend.tsx`: gun, barrel, straw, deck, court, poplars, barge, town.
- Without the flag, `BlenderCannon` and `GlbBarrel blender` in `glb.tsx` draw the Blender gun and powder barrel.
- The models match the pieces they replace: the gun's muzzle along +x, the ground under the axle at the origin.
  Metres, Y up.
- Bronze and iron get the look's satin metal (`lookMetal`). The modelled gun and barrel carry `userData.inkOff`:
  no line.
- Modelling rules: seams are grooves; rivets and bolts are at least 2 px on screen at the closest shot (smaller
  ones flicker); bevel every edge; keep parts separate; keep a gun near 10,000 triangles and a barrel near 3,000.
