# 40. The seaside kit

A bright Victorian seaside town in summer. Code: `src/engine/kits/seaside/`.

The kit's big models (houses, huts, boats, pier, train body, steamer, tools) are Meshy models and ship in
`public/models/meshy/23_sea_train_long_legs/`. The example video `23_sea_train_long_legs` uses this kit. The two
lists below say which parts are models and which are built in code.

## One world, driven by a state

`town.tsx` exports `Seaside` and `SeasideState`. Your video hands it one state per frame and gets the whole town:
`<Seaside st={state} cam={cameraPosition} lib={models} />`.

| Field | Meaning |
| --- | --- |
| `t` | seconds; everything that moves runs on it |
| `tide` | 0 low water to 1 high water (`tideAt`, `waterlineZ` in `shore.tsx`) |
| `storm` | 0 calm to 1 squall: dark cloud bank, slate sea, rollers, rain; the kites come down |
| `sky`, `sun` | the sky dome's kind and the direction to the sun (the look's `SUN_OFF`) |
| `train` | the sea train (`SeaTrainP`), or null |
| `coach` | the beach coach's place; by default it waits under the cliffs (`COACH_HOME`) |
| `pipe`, `parasols`, `boards` | small story props: a falling pipe, ladies' parasols, A-boards |
| `loose` | `{wheel}`: the ship's wheel stood on its own |
| `fill` | a soft light from the lens side, for pictures with the sun in the frame |

Map: x runs along the coast, the sea is at -z. The beach top is y 0 (z 2 to 16) and the bank slopes to the seabed
(y -3 at z -18). The promenade is 1.4 m up behind the sea wall, with the house row behind it. The pier is at x -34.
Chalk cliffs stand east of x 52, with a sand shelf at their foot (y -2.2) that high water covers. Rails run from
the beach (x 0) down the bank, then east along the coast under the cliffs (`COAST_Z`).

## What works out of the box (built in code)

- Sky with the sun's disc, sea, breakers, rain and storm cloud.
- Beach, bank, seabed and far green headlands.
- The cliff mass with its grass top, the sand shelf and the windmill (not the chalk face sections).
- Promenade wall, paving, railing, steps, bunting and chimney smoke (not the lamps, houses and cafe).
- The pier-head deck on piles and every flag (not the pier walk, pavilion and kiosks).
- The sea train's legs, tie rods, chalk marks, foam rings and pennant (not its body and wheel trucks).
- Kites, fishing gear, the pipe, and the far ends of the coast-line rails (the near rails, gulls and parasols are
  models).
- The lettering of signs and boards. It sits on a model's blank panel, so without the model it floats.
- Benches, stalls, crates, tar barrels and rope coils: shipped Blender library objects
  ([30](30_BLENDER_PIPELINE.md)). Pass `libPieces={false}` to leave them out.
- The cast in `cast.ts`.

## What needs your own models

Put each file at `public/models/meshy/23_sea_train_long_legs/<file>.glb` (the folder name is fixed in `DIR` in
`meshy.tsx`; change it there if you like). `./ricks meshy import` ([39](39_MESHY_LOOK_LEARNINGS.md)) writes to
`models_src/meshy/<video>/`; copy the result over.

| File | Key | Drawn by | Real size |
| --- | --- | --- | --- |
| `sea_train_body` | `train` | `SeaTrain` | 6.8 m long |
| `wheel_truck` | `truck` | `SeaTrain` (one per leg) | 1.6 m long |
| `ship_wheel` | `wheel` | `ShipWheel` | 1.25 m high |
| `beach_coach` | `coach` | `BeachCoach` | 4 m |
| `bathing_hut` | `hut0`-`hut4` | `BathingHut`, `Huts` | 2.7 m to the ridge |
| `rowing_boat` | `boat0`-`boat3` | `Rowboat` | 3.4 m |
| `sailing_boat` | `sail0`-`sail2` | `SailBoats` | 9 m long |
| `beach_chairs` | `chairs0`-`chairs2` | `BeachSet` | parasol 2.3 m |
| `parasol` | `parasol0`-`parasol2` | `Parasol` | 1.05 m |
| `seagull` | `gull` | `Gulls` | 1.3 m across the wings |
| `terrace_house` | `house0`-`house4` | `Promenade` | 12 m high, 5.6 m wide |
| `promenade_lamp` | `lamp` | `Promenade` | 4.2 m |
| `seaside_cafe` | `cafe` | `Promenade` | 5.3 m wide |
| `pier_section` | `pier` | `Pier` | 9.9 m long |
| `pier_pavilion` | `pavilion` | `Pier` | 9 m high |
| `ticket_kiosk` | `kiosk` | `Pier`, `TicketHut` | 3.4 m high |
| `poster_board` | `board` | `Hoarding` | 2.6 m high |
| `chalk_cliff` | `cliff` | `Cliffs` | 17.6 m high, 14 m wide |
| `rail_track` | `rail` | `Rails` | 2.1 m long |
| `buffer_stop` | `buffer` | `Rails` | 1.7 m wide |

How loading works:

- Call `useSeasideModels()` in your video's `useSetData` and pass the result to `<Seaside lib={...}>`. It loads
  **all 20**. If one file is missing, the render stops with an error.
- If you pass no `lib`, nothing is loaded and every model piece is simply not drawn.
- To use only some models, trim `SEASIDE_MODELS` in `meshy.tsx` to the files you have.

Fitting your own models:

- **Size.** `REAL` in `meshy.tsx` is metres per model unit. The values there fit models about 1.9 units long on
  their longest side. Change the row for a model of another size, and add a row for every new model.
- **Direction.** Each piece has a turn constant next to its code (`COACH.yaw`, `HUT_YAW`, `BODY_YAW`, `HOUSE.yaw`,
  `BUFFER.yaw`). Change it if your model faces another way.
- **Colours.** Recoloured copies are a hue turn of the same model, never a new model (`HUT_HUES`, `BOAT_HUES`,
  `CHAIR_HUES`, `PARASOL_HUES`, `SAIL_HUES`, `HOUSE_HUES`).
- **Lettering** is never in the model: it comes out garbled. Signs are code planes on the model's blank panel.
- Models keep their own materials and carry no ink line. Metal parts mirror the summer sky that `SeasideModels`
  sets up.

## Files

`town.tsx` (`Seaside`, `SeasideState`), `shore.tsx` (sky, sea, beach, cliffs, promenade, pier, huts, rails),
`train.tsx` (`SeaTrain`; `trainPoint` places people on its decks), `props.tsx` (coach, boards, boats, gulls, kites,
parasols, squall), `meshy.tsx` (the models), `paint.ts` (painted textures), `cast.ts` (the card looks `INVENTOR`,
`CAPTAIN`, `FISHERMEN`, `GENTS`, `LADIES`, `KIDS`, `OFFICIAL`), and `places.ts` (the same town as data for a Blender
set, [41](41_BLENDER_SET_KIT.md)).

## Rules of this kit

- Set pieces and models carry no ink line. Only the people and their own props (the pipe, the hats) are inked.
- The cast is CARD v16 ([42](42_CHARACTERS_V16.md)): cream faces, no beards, hats and outfits by person type.
- The sample hero (`huhHero`, a tangerine cap) is the only one in orange: the oilskins are olive. Make your own
  hero the same way ([42](42_CHARACTERS_V16.md)).
- The captain has white hair, a white moustache and a cream cap top: stage him against sea or sky, never against
  the white chalk.
- Every picture is a bright day. The squall keeps a low sun under the cloud edge; there is no night.
- The frame is tall and narrow (about 27 degrees wide): stage in depth, people near the lens, the train behind them.
- A horse is never the main thing: the coach waits with its shafts on a trestle.
- The pier stays west of the rails and the coast line runs east, so the train never meets the pier.
