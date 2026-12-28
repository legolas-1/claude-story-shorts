# 15 — Georgian kit (England, 1760s)

A moor, a bog and a turnpike road for any story set in 1700s England. Code: `src/engine/kits/georgian/` (`moor.tsx`
for sets and props, `horse.tsx` and `horse_glb.tsx` for the horse, `paint.ts` for painters, `cast.ts` for the cast).
Other kits reuse its `Horse` and `Cart` (see `21_ALPINE_KIT.md`).

## Use it in a video

- `set.tsx`: `import {Ground, Backdrop, Horse, Cart} from '../../engine/kits/georgian/moor';` and draw the pieces in
  `SetBefore`.
- `stage.ts`: give a person `who: 'jack'` (any name from the cast table). The cast is already part of both
  character sets (`engine/chars` and `engine/chars_full`).

## Cast (`cast.ts`)

| Who | Look | Use for |
|---|---|---|
| `jack` | very tall (scale 1.12), olive frock coat, buff waistcoat, black tricorn, blind | the hero |
| `trader` | fat, red frock coat, gold buttons, gold lace on the tricorn | a loud, rich townsman |
| `tradershirt` | the same man in shirt sleeves and a yellow waistcoat | the trader with his coat off |
| `trader2` | green frock coat, moustache | other traders, riders |
| `squire` | blue frock coat, powdered hair, white breeches | gentry, a road boss |
| `squire2` | black frock coat, powdered hair, glasses | a second boss, a magistrate |
| `navvy`, `navvy2` | linen smock, felt hat, big arms | road men, labourers |
| `goodwife` | blue dress, apron, white mobcap with a red ribbon | market crowd, a wife |
| `lad` | smock and felt hat, small (0.64) | a boy in the crowd |
| `gaffer` | old man in a waistcoat, glasses, tricorn | a toll-gate keeper, an innkeeper |

Each Who has one look; vary a crowd with other Who. Never put the kit's 1950s American cast in a Georgian story.

Look fields any Who can use: `outfit: 'frock' | 'waistcoat' | 'smock'`, `hat: 'tricorn' | 'felt' | 'mobcap'`,
`hatBand` (the tricorn's lace or the mobcap's ribbon). The framing gate knows these hats (`camera/camera.ts`,
`HAT_TOP` / `HAT_W`).

`blind: true` (set on `jack`) draws small dark round spectacles over shut eyes in every expression. Give a blind man
a `WalkingStick` (`hand` to `tip`) in every shot where his hands show; move `tip` to make him tap.

## Riders

A rider is a person with `ride: true` and `view: 'front'` on a `Horse`.

- Turn the horse about 20 degrees off the camera, so its head is beside the rider and not over his chest.
- Put the user at the horse's x with `p[1] = horseSeat(fat) - 0.47`.
- Move him 0.15 m toward the camera from the horse's spine, so his near leg hangs in front of the flank. On the
  spine both legs vanish behind the barrel.

## Sets and props (`moor.tsx`)

- **Ground and sky:** `Ground` (`kind: 'bog' | 'moor' | 'road'`). `Backdrop` is an unlit sky over far hills with
  drifting clouds: `sky: 'blue' | 'grey'`, pass `t` in seconds, put it 15 m or more out, and add more backdrops for
  side and reverse views.
- **Horse:** `Horse` faces local +x. Props: `fat`, `walk` (a phase in radians), `saddle` (cloth colour; adds saddle
  and stirrups), `headUp`, `rear`, `coat` (`bay`, `brown`, `chestnut`, `black`, `grey`), `blaze`, `sock`, `tack`,
  `build` (`cart` or `draft`). `horseNose(headUp)` in `horse.tsx` gives the nostril, for breath puffs.
- **Road building:** `HeatherBundle`, `BundleRow` (`count` lays bundles one by one, `sink` presses them down,
  `layers: 2`), `StoneHeap`, `RulerPost` (a depth post; pass its scale as a texture), `Cart` (`load`: `stone`,
  `churns`, `sacks`, `none`; `spin` turns the wheels, `roll` tips it, `dip` sinks a wheel, `lift` raises the shafts).
- **People's things:** `Table`, `MapSheet`, `Fiddle`, `Coin`, `Easel` (any board texture), `Coat`. A `Coat` is held
  by the collar at `p` and hangs `COAT_LEN * s * fold` below it (`fold` under 1 folds it over an arm). Lift `p` until
  the hem clears the ground (`11_MOTIVATED_CAMERA_AND_PROPS.md` section 3, held props).
- **The road:** `TollGate` (the bar swings with `open`; takes a board texture), `DryStoneWall`, `Gorse`, `MoorTree`,
  `Glow`.
- **Later years:** `Rails`, `SteamEngine` (`spin`, `puff`).
- **Painters (`paint.ts`):** `bog`, `moor`, `roadBed`, `heather`, `greySky`, `moorSky`, `clouds`, `mapSheet`.

## Raised roads and the FLOOR gate

The FLOOR gate expects feet on y = 0. When a road or a bed of bundles lifts people, export `FLOOR_AT(x, z, f)` from
the video's `solids.ts`. It returns the floor height at that point on frame `f`, and the gate
(`src/engine/check/gates.ts`) uses it. `src/videos/21_upside_down_cannon/solids.ts` has an example.

## Light

- The look renders warm colours brighter and more orange than their code value. Pick dark, low-saturation
  red-browns (the horse's `bay` is `#452c27`) and check them on a still.
- The sky is unlit with fog off. A lit sky washes out to white at the top of the frame.

## Rules for Georgian stories

- Copy no real landmark: gates, walls and engines are generic.
- Signs the viewer reads are in English, with period money (pence, shillings) and words (TOLL, turnpike).
- Working men wear smocks and felt hats. Gentlemen wear frock coats and tricorns. Women wear mobcaps.
- Follow the truth rules in `scripts/GUIDE.md` section 7.
