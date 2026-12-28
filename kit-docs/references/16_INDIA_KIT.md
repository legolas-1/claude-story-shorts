# 16 — India kit (modern India, offices, yards, auction rooms, airports, docks)

Built around a story about cane office chairs, and usable for any story set in modern India or in the trade around
it. Code: `src/engine/kits/india/`.

**Use it:** in the video's `set.tsx`, import the pieces you need, for example
`import {CaneChair, ChairPile} from '../../engine/kits/india/chair';`, and draw them in `SetBefore`. In `stage.ts`,
give a person `who: 'dealer'`. The cast is already part of both character sets (`engine/chars`, `engine/chars_full`).

## Cast (`cast.ts`)

| Who | Look | Use for |
|---|---|---|
| `dealer` | pale linen suit, round glasses, sandy hair | a European furniture dealer (the hero) |
| `babu` | shirt and brown sweater vest, glasses, mustache, round | a government clerk |
| `woodcutter` | cream kurta, blue pagri, big arms | a yard worker |
| `mistri` | kurta and green waistcoat, saffron pagri | a carpenter, a craftsman |
| `architect` | grey suit, white hair, glasses | an old architect or planner |
| `auctioneer` | black suit, red tie, slick hair | an auctioneer |
| `bidder`, `bidder2` | green dress, bob, glasses; navy suit, grey hair | people in an auction room |
| `diplomat` | charcoal suit, grey pagri | a diplomat or official abroad |
| `officer` | cream shirt and sleeveless jacket, grey hair, glasses | an officer who signs an order |

The one new hat is `hat: 'pagri'` (a Sikh turban; `hatCol` is the cloth). The framing gate knows its size
(`camera/camera.ts`, `HAT_TOP` / `HAT_W`). Reused outfits: `smock` reads as a kurta, `waistcoat` as a Nehru-style
jacket, `vest` as a sweater vest.

## Sets and props

- **Sizes (`sizes.ts`):** every size constant below and `airStairY`, with no React or three.js. Import sizes from
  here in a video's `solids.ts`, `takes.ts` and other files the checks load in node.
- **Chairs (`chair.tsx`):** `CaneChair` with `state: 'whole' | 'broken' | 'bare'`, `flip` (upside down) and `s`
  (scale). `CHAIR` gives seat 0.45, back top 0.86, half width 0.26, half depth 0.25; the front faces +z after `rotY`.
  Also `ChairPile` (grow it with `n`; each pair adds `PAIR_H` 0.9), `ChairHeap` (a junk heap, half sizes
  `HEAP_HALF`), `LooseLeg`, `Firewood` (`rows`), `ChoppingBlock` (top at 0.36).
- **Outside (`outdoor.tsx`):** `Pave`, `OfficeBlock` (raw concrete with a sunshade grid and a sign), `Airliner`
  (front half, radius `PLANE_R` 1.9) with `AirStair`, `Terminal`, `Board` (a sign on two posts), `Lorry` (sizes in
  `LORRY`; its children ride in the bed), `Handcart` (`CART_TOP` 0.52), `ShipHull` (`gap` is the water between quay
  and hull, `waterY` the water level, default -0.6), `QuayEdge`, `CraneHook`, `Crate`.
- **Inside (`indoor.tsx`):** `CeilingFan`, `OfficeDesk` (`DESK_H` 0.74), `DeskFlag`, `DeskPhone`, `DrawingBoard`,
  `Workbench` (`BENCH_H` 0.58), `CaneRoll`, `GluePot`, `Clamp`, `Rostrum` (`ROSTRUM_H` 0.82), `Plinth`, `Chandelier`.
- **Held props (`indoor.tsx`):** `Axe` (`AXE_LEN` 0.72; `yaw` turns it with the holder, `swing` chops down, `pitch`
  leans it back, `twist` turns the blade), `Gavel`, `Paddle` (a number texture, turned to the camera), `Card` (a
  letter, photo or tag turned to the camera; `k` grows it in). `axeAxes` in `sizes.ts` gives the axe's handle and
  blade directions for the gates.
- **Wall dressing (`wall.tsx`):** `GrillWindow`, `Pipe` (runs to `to` on the wall), `WallAC`, `FlagStand` (the flag
  of India on a floor stand; `h` 5.5 and `w` 1.5 make an outdoor pole), `FileRack`, `TinShelf`, `Peel` (worn paint
  showing brick), `Portrait` (a made-up elderly official with a garland), `ToolBoard`, `CeilingBeams`. `FileRack`,
  `TinShelf` and `Peel` take a `seed`. The rule they serve is in `10_LOOK_V7_ROOMS.md` section 9.
- **Painters (`paint.ts`):** `cane`, `teakGrain`, `slabs`, `tricolour`, `rawConcrete`, `brickPeel`,
  `blueprint(title)`, `elderPortrait`, and the ship and airliner decals (`hullPlates`, `skinPanels`, `airlineName`,
  `shipName`, `loadLine`, `draftMarks`).

Two placing rules:

- Use `airStairY` in the video's `FLOOR_AT` so people can walk the air stair (see `15_GEORGIAN_KIT.md`, FLOOR gate).
- Put a `QuayEdge` where the floor ends, so a dockside shot never shows a dry floor edge.

## Rules for India stories

- The chair is a generic cane office chair, not a copy of a named designer's piece. Buildings are generic raw
  concrete. Copy no real landmark.
- Signs the viewer must read are in English. Paint them in the video's own textures file.
- A turban is part of a person's look, not a costume gag. Give it to the people it belongs to and keep it on in
  every shot.
- Follow the truth rules in `scripts/GUIDE.md` section 7: real buyers and officials stay unnamed unless a source
  names them.
