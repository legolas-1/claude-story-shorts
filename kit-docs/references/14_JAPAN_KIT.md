# 14 — Japan kit (Edo period, 1600s)

Castle rooms, corridors and grounds for a story set in old Japan. Sets and props: `src/engine/kits/japan/hall.tsx`
(painters in `paint.ts`). The cast is in the shared character code (`src/engine/chars_full/charparts.ts`, lite copy
in `src/engine/chars/`).

**Use it:** in the video's `set.tsx`, `import {JapanRoom, Dais, Cushion} from '../../engine/kits/japan/hall';` and
draw the pieces in `SetBefore`. In `stage.ts`, give a person `who: 'lord'`. Then run `./ricks stills <video>`.

## Cast

| Who | Look | Use for |
|---|---|---|
| `lord` | teal kamishimo, topknot, nose hair (`noseHair: 0.06` m) | the hero lord |
| `shogun` | purple kimono, gold crest, tall black eboshi cap | the shogun |
| `samurai` | navy kamishimo, topknot | retainers, guards |
| `elder` | brown kamishimo, grey topknot, a little smaller | an old adviser |
| `inspector` | near-black kamishimo, red crest, narrow sly face | a sneering official |
| `page` | orange kimono, small (0.86) | a boy servant |
| `townsman`, `townswoman` | blue kimono and straw kasa hat; red dotted kimono and bun | Edo crowd |

Each Who has one look: two `samurai` in a shot look the same (fine for guards). Vary a crowd with other Who.

Look fields any Who can use: `hairStyle: 'chonmage'` (topknot), `outfit: 'kamishimo' | 'kimono'` (both hang to the
ankles), `hat: 'eboshi' | 'kasa'`, `mon` (crest colour), `noseHair` (metres). The framing gate knows the topknot and
both hats (`camera/camera.ts`, `HAT_TOP` / `HAT_W`).

## Person props (`PersonP` in `chars/rig.tsx`)

- `kneel: true`: kneeling in seiza, hips 0.2 m above the floor. Set `p[1]` to the height of what they kneel on: a
  cushion 0.07, the dais 0.18, both 0.25.
- `nose: <metres>`: nose-hair length for this shot. It overrides the look; `0` is trimmed. Lengths snap to 5 mm, so
  grow it beat by beat (0.01 is one hair, 0.03 three, 0.08 a "mustache").

## Sets and props (`hall.tsx`)

- **Room:** `JapanRoom`, with `floor: 'tatami'` (hall) or `'boards'` (corridor). `back_` and `sides` pick the door
  panels: `'pine'` (gold), `'plain'` or `'shoji'`. It takes the same `x`, `back`, `w`, `d` as the room kit's
  `RoomShell`.
- **Furniture:** `Dais` (top at 0.18), `Alcove` (scroll and vase), `Byobu` (gold screen), `Andon` (glowing paper
  lamp; add `Wash` for its light on a wall), `Cushion`, `Armrest`, `LowDesk`, `Tray` (its children sit on it).
- **Story props:** `HandMirror`, `Tweezers`, `Koban` (gold coin), `OpenScroll` (`open` unrolls it), `SignPost` (any
  sign texture, for example from `plate()` in `kits/room/posters.ts`).
- **Outside:** `CastleWall`, `Turret`, `Scaffold` (bamboo), `RiceBale`, `BaleStack` (`count` grows it), `PineTree`,
  `StoneLantern`, `Ground` (`kind`: `gravel`, `paddy`, `harvest`, `dirt`), `Backdrop` (sky and far hills; 15 m or
  more behind).

A wall item's `p` is the point on the wall it hangs from; a floor item's `p` is the floor point under its centre.

## Rules for Japan stories

- Copy no real landmark: the castle pieces are generic.
- No readable Japanese writing. Scrolls are ink pictures, documents are brush lines, and a sign the viewer must read
  is in English.
- People kneel indoors and stand outside or in corridors. A lord or shogun sits on the dais; retainers kneel on the
  tatami facing him.
- Follow the truth rules in `scripts/GUIDE.md` section 7.
