# 21 — Alpine kit (Switzerland, 1900-1925)

A mountain village, a pass and an early motor car, for any story in the old Alps or about early motoring. Code:
`src/engine/kits/alpine/`. Horses and carts come from the Georgian kit (`15_GEORGIAN_KIT.md`), rooms from the room
kit.

**Use it:** in the video's `set.tsx`, `import {AlpGround, AlpBackdrop, Chalet, MotorCar} from
'../../engine/kits/alpine/valley';` and draw the pieces in `SetBefore`. In `stage.ts`, give a person
`who: 'motorist'`.

## Cast (`cast.ts`, part of both `chars` and `chars_full`)

| Who | Look |
|---|---|
| `motorist` | khaki dust coat, brown cap, glasses, moustache: the car owner |
| `guard` | grey-green tunic, dark green cap: a border guard |
| `carter`, `carter2` | blue smock and felt hat; waistcoat and felt hat: farmers, carters |
| `dame` | dark dress, apron, grey bun: a village grandmother |
| `goodman` | waistcoat, felt hat, glasses: a village elder |
| `bub` | kid outfit, scale 0.64: a village boy |
| `snapper` | tan waistcoat, ginger hair, round glasses, clean-shaven: a photographer |
| `voter` | dark frock coat and felt hat: a voter |
| `clerk` | waistcoat, glasses: a tally clerk |

No new hats: `cap` and `felt` are reused. Never dress the 1950s American cast for these stories. Never give a
character slick dark hair with a small moustache: it reads as a Hitler caricature.

## Pieces (`valley.tsx`)

- `AlpGround({p, w, d, kind})`: `meadow`, `snow`, `cobbles`, `road`, `asphalt`.
- `AlpBackdrop({p, rotY, w, h, sky, t})`: the mountain sky (`sky`: `day`, `golden`, `dusk`, `night`). Put one on
  three sides of a place, 25 m or more out.
- `MotorCar({p, rotY, spin, col, frost, bob, lamps, sw})`: an open 1900s car facing +x. Seat the driver at
  `[x + CAR_DRIVER_X, CAR_SEAT, CAR_DRIVER_Z]` with `sit: true, inCar: true`. Other constants: `CAR_NOSE`, `CAR_LEN`.
  `lamps` (0 to 1) lights the headlamps and a warm pool on the road.
- `HorseCollar({p, rotY, rear})`, `HAME_X`, `HAME_Y`: the working harness on a Georgian `Horse`. Give it the same
  `rear` as the horse.
- `TowRope({a, b, sag, r})`: a rope between two points. For a team towing a car use `TowRig` (below).
- `Chalet` (`style` 0, 1 or 2: round logs, upright boards, darker logs; picked from the position when not given),
  `Church` (tower with a clock), `Fountain`, `Pine` (`snow` adds a white cap on every tier), `Signpost`, `Barrier`
  (`open` lifts the pole), `SentryBox`, `NoticeBoard`, `BoxCamera` (lens +z, cloth -z), `BallotBox`, `ModernCar`,
  `DustCloud({p, k, seed})`.
- `LampLight`, `Lantern`: a warm point light with a glow and a pool on the ground. Keep `power` at 1 to 3. At 9 to
  13 a night turns into day and snow bleaches.
- `GroundShade` (`engine/kits/shade.tsx`): the soft contact patch under a standing thing.

Painters are in `paint.ts` (`meadow`, `snow`, `cobbles`, `asphalt`, `alpSky`, `rope`, `shingles`, `logs`) and, without
ink lines, in `surfaces.ts` (`dirtRoad`, `setts`, `snowSoft`, `meadowSoft`, `logsSoft`, `boardsSoft`, `stonesSoft`,
`plasterSoft`, `honeycomb`, `poleStripes`, `needles`, `hide`, `alpSkyClear`). The default look uses the `surfaces.ts`
set; why is in `25_SURFACES_AND_OUTLINES.md`.

## Staging the car

- Frame a close-up of a car part (lamp, radiator, crank, switch) on a fixed point, and stop the car for that beat.
  A prop box does not move, so a moving car drives into the camera.
- The horses stand straight in front of the radiator. Frame the front from the front corner (az about 55).
- A camera travel between the two sides of the car passes through the driver's face (the CROPMV gate). Cut instead.
- Keep the village in big colour fields: shutters in the wood's colour family, dark glass, pale meadow blooms (BUSY).

## Car, horse and tow rig

Code: `alpine/car.tsx` (`MotorCarFine`), `georgian/horse.tsx` (`HorseFine`, `HarnessFine`), `alpine/tow.tsx`
(`TowRig`, `Rope`, `hang`), shapes from `kits/loft.ts` (`loft`, `teardrop`). `MotorCar`, `Horse` and `HorseCollar`
use them by default. Exp `car=0` and `horse=0` bring back the older box models; `car=2` and `car=3` are a yellow and
a blue colour scheme.

- **Car.** A coach-built tourer with one outline round the whole car (`ONE`). The wheels take a half-width line
  (`inkFine`), because twelve spokes with a full line turn into ragged holes at a distance.
- **Ignition switch.** `MotorCar sw` (0 is ON, 1 is OFF) turns a lever on a dashboard plate. `CAR_SWITCH` in
  `car.tsx` is its place in the car's frame, for the camera's prop box. To show "engine off", cut to the switch from
  over the passenger seat (`az` about -120, `el` 12 to 20) and snap the lever on the word. Frame the plate with
  `sy: 0.2`, or the OFF label lands under the caption.
- **Horse.** Props are listed in `15_GEORGIAN_KIT.md`. Reins come only with a saddle. For a rearing cart horse,
  pass `lift={0.67 * rear}` to `Cart`: the shafts hinge up with it.
- **Tow rig.** `TowRig({irons, bar, team, pull, t})` draws the whole hitch from the car's two dumb irons to each
  horse's hames. `pull` (0 to 1) drives it: at 1 every rope is straight; at 0 the bars drop 20 cm and the traces
  curve. Sample `pull` every frame, and look about 0.3 s ahead, so the horses lean in and the rope tightens just
  before the car moves. Coarse steps make the rope jump in a close-up.

Modelling rules that came out of building these:

- **Colour.** The look repaints material colours: a mid brown is lifted to flesh pink, a very dark colour to
  grey-violet, and the day grade pushes red-browns to vermilion. Paint dark coats, tyres, wings and oiled wood raw
  (`dye()` in `horse.tsx`, `deep()` in `car.tsx`), and keep coat hues under 15 degrees.
- **Rope length.** Work out each rope's length from its own two end points times a slack factor. A length measured
  from any other point leaves a sag in a rope that is pulling.
- **Straps on a body.** A strap is the body's own section a centimetre proud (`band()`), or a tube through points
  on the skin. A straight bar or a ring dives into the body.
- **Joins.** Where one loft leaves another, end the inner one inside the outer, or hide the join in a knob.
- **Thin things.** Strands and spokes a centimetre thick turn into black thorns under a full line: use `inkFine`.
- **Shells.** A lathe is one-sided. A bell, cup or bucket seen from the mouth needs a dark disc inside.
- **Puffs** (`src/engine/fx/fx.tsx`). Breath is two balls 5 cm across at the nostril. Hoof dust is small and faint
  (`StepDust alpha`).
- **Labels.** Keep 2 cm between a lever's knob and the lettering beside it, or the lever covers the label from an
  angle.

## Light

The Alpine skies are painted and unlit, so a cool place needs both `MOOD` and a dark sky. `'dusk'` stays bright
under `MOOD` and the mood range fails. `'night'` (deep blue, stars, a moon) with `MOOD` 0.95 to 1 is the dark end of
a colour script (`19_LIGHT_V10.md`). A dark sky can read as a bare wall in `./ricks walls`: keep pines, peaks or a
building behind heads.

## Downloaded models and photo textures

A video opts in with a flag in its `look.ts`. The kit's own pieces stay the default.

| Flag in `look.ts` | What it turns on | Code |
| --- | --- | --- |
| `PHOTO = true` | CC0 photo grounds and wood wheels (exp `photo` / `nophoto`) | `engine/look/photo.ts`, `public/textures/` |
| `HORSE_GLB = true` | a skinned horse model in place of `HorseFine` (exp `glbhorse` / `noglbhorse`) | `engine/kits/georgian/horse_glb.tsx` |
| `SCENE_GLB = true` | a model pine in `Pine`, a model stone wall in `DryStoneWall`, and `GlbSkyDome` + `GlbMountains` for the sky (exp `glbscene` / `noglbscene`) | `engine/kits/alpine/sketchfab.tsx` |

- **Credit.** The horse, pine, wall, mountain and sky models are CC BY 4.0. A video that turns on `HORSE_GLB` or
  `SCENE_GLB` must carry their credit line in its description. The lines are in `public/models/CREDITS.md`.
- **New models.** Check the licence, download the model yourself, and add its credit to `CREDITS.md`.
- **Loading.** three.js 0.187 does not read `KHR_materials_pbrSpecularGlossiness`. A model in that format loads
  with no colour until its diffuse map is moved into the base-colour slot. Keep the uncut download in `models_src/`
  (a folder you add; it stays out of the render bundle).
- **Scale.** Scale every axis from the model's own units, and place parts in metres. A wall that came in
  centimetres became 35 m deep slabs with a wrong z scale.
- **Far scenery.** The mountain ring stands about 200 m out with fog off, inside a 300 m sky dome. Nearer, the
  mountains fill the sky. With fog off they do not darken at night by themselves: tint them as the dome is tinted.
- **Ground textures.** Full-strength cobble bump trips the `GROUNDRIM` gate; use bump 0.5. The grass scan needs a
  green tint (`#9fd46a`) to hide its dead leaves.
