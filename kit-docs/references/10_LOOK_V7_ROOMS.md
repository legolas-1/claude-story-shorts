# The look: sharp floors, close faces, dressed rooms, steady lines

Engine defaults for every video. The light is in `19_LIGHT_V10.md`, the surfaces and which things get an ink line in
`25_SURFACES_AND_OUTLINES.md`.

**Experiment keys.** Many settings below have a key for A/B tests. Pass keys joined with `+`:
`RICKS_EXP=grain=0+msaa=4 ./ricks render <video> test`, `./ricks flicker <video> --exp=nosmap <frame>`,
`EXP=nosurf ./ricks surfaces <video>`, or `--props='{"exp":"..."}'` on a `remotion` command.

## 1. Blur, grain, AO, anti-aliasing (`src/engine/look`)

| Setting | Default | Where | Key |
|---|---|---|---|
| lens blur in front of the focus plane | off (`nearScale` 0) | `LOOK_DOF` in `look.ts` | `dofnear=` |
| lens blur behind it | starts at `farStart` x the focus distance; strength `cInfScale` | `LOOK_DOF`; values and reasons in `19_LIGHT_V10.md` | `dofstart=`, `dof=` |
| film grain | 0.012 | `LOOK_NOISE` | `grain=` |
| AO strength | 0.5, at full resolution | `LOOK_PREM.ao` | `ao=`, `aos=` |
| character part textures | painted at 2 x their listed pixels per metre | `PPM_K` in `chars*/charparts.ts` | |
| MSAA | 8 | `render/Video.tsx` | `msaa=` |

The subject, the near floor and nearby walls stay sharp; only what is far behind goes soft.

## 2. Smooth outlines (`chars_full/charparts.ts`, `inkRibbon`)
A character outline is a filled ribbon around the drawn path. Three things keep it calm:
- the path is smoothed before the ribbon is built (key `inkps=`, default 1.6);
- the width is smoothed along the line (`inkws=`, default 4);
- one slow wobble of 3.5 % fits a whole number of waves round a closed line, so the width never jumps where the
  line starts (`wob=`; the second, fast wobble `wob2=` is 0).

## 3. Room kit (`src/engine/kits/room`)
- `paint.ts` paints the textures: `wallTex` (wallpaper or plaster over panelling), `planks`, `braidRug`, `borderRug`,
  `art` (framed pictures), `clockFace`, `glow`, `ceilTiles`.
- `room.tsx` builds from them: `RoomShell` (three walls, floor, ceiling), `Rug`, `Frame`, `Sconce`, `BookShelf`,
  `WallClock`, `Switch`, `Window`, `HangingBulb`.
- A video's `rooms.tsx` dresses each room. See `src/videos/12_receipt/rooms.tsx` and its `layout.ts`: back wall at
  `BACK`, half width `ROOM_HW` 3.6 m, depth `ROOM_D` 12 m.

Rules: walls stand close behind the people; floors are sharp planks or a rug; each room has one practical light (a
sconce, a bulb or a pendant lamp).

## 4. Face size (`check/gates.ts`)
- `SMALL` (warning): the biggest face in view is under 15 % of the frame width for more than 1.5 s, on shots with
  people.
- The `FACES` line of `./ricks check` reports the median biggest face. Target: at least 30 %.

## 5. Bold even line and shine

| What | Rule | Where |
|---|---|---|
| outline weight | 1.25 to 1.9 x the line width: even and bold, not hair-thin on one side | `INK_W.min`, `INK_W.max` (`inkmin=`, `inkmax=`) |
| brows | 26, 25 and 17 mm slabs with round ends | `browsTex` |
| eye arcs, lid bars, mouths | bold, with round ends; the mouth line is 12 mm | `eyesTex`, `mouthTex` |
| face | a soft gradient: light centre, peach rim | `headTex` (`shine=`) |
| hair, hats, clothes | a soft broad band and a thin bright streak inside the lit edge | `rimShine`, `shineOn` |
| props, frames, sconces, clock rims | a toon glint: `lookToon(o, 0.6)`, or the room kit's `shiny()` | `look.ts`, `kits/room/room.tsx` |
| light-shaft planes | off, because they crossed faces in close shots; exp `shaft` brings them back | `render/Video.tsx` |

`shine=0` switches all character shine off. Only `chars_full` (the Full look every `./ricks` render uses) has this.

## 6. Scenery line and story-dressed rooms

**Scenery line** (`look/ink.ts`):
- The ink pass draws a line wherever the next pixel belongs to another object, so flat things on a wall (posters,
  frames, signs, doors) get an outline too. Exp `noid` turns object edges off; `winkn=` and `winkf=` set the width.
- `userData.inkGroup` on a group makes its meshes one object. `userData.inkFine` halves the line (typewriters, phones,
  cords, drawer fronts).
- With the default surface look, only people and props marked `userData.inkHero` get a line; the set gets none.
  `EXP=nosurf` shows the line on every object. See `25_SURFACES_AND_OUTLINES.md`.

**Room kit pieces:**
- `posters.ts` (painters): `poster` (pictures: radio, mic, planet, tower, mask, star, tripod, phone, dollar), `plate`,
  `sampler`, `notice` (a cork board of pinned notes), `calendar`, `frontPage`, `chart`, `usMap`, `switchFace`,
  `controlRoom`, `doorFace`.
- `decor.tsx`: `Print`, `LitSign`, `Door`, `Drape`, `PendantLamp`, `FileCabinet`, `CoatRack`, `Plant`, `SideTable`,
  `CandlePhone`, `PaperBundles`, `Typewriter`, `WasteBin`, `WaterCooler`, `Switchboard`, and the shop pieces
  `StockShelf`, `ShopCounter`, `ProduceCrate`.
- `ShopCounter` takes its height `h`. About 0.74 m is waist-high on this cast, whose eyes sit near 1.08 m; a 0.95 m
  counter hides a clerk's face behind anything on it.
- `wallTex` patterns include `mottled` (hand-painted plaster) and `boards`. `RoomShell tiles` gives a tiled ceiling.
  `Window view` paints what is behind the glass.

**Flashback grade.** A video's `look.ts` may export `FLASHBACK = (f) => 0..1`. Above 0, the grade blends toward
`LOOK_SEPIA` (faded warm colour, a soft dark edge). `12_receipt` uses it on its past beats.

**Cut-out cards and ink.** A cut-out card (a texture with `alphaTest`: a taped sign, a clock face) is not in the ink
pass and does not hide the ink lines of geometry right behind it. Keep inked parts out from behind a card, or hide
them while the card is up.

**Rule:** dress each room from its story first (what would really hang there in that year and trade), then fill.
Section 9 makes this a check.

## 7. No flicker: lines and shadow edges hold still while the camera moves

What the engine does:
1. **Ink lines are anti-aliased.** The ink buffers are worked out at 2 x the output size and averaged over 4
   sub-pixel shifted renders (`supersample: 2`, `jitter: 4` in `look/ink.ts`). Old lines: exp `inkss=1+inkjit=1`.
2. **No hard switches in the ink mask.** Object-edge and crease lines blend instead of hopping sides.
3. **The sun's shadow box moves in whole shadow-map texels** (`snapToShadowTexels` in `render/Video.tsx`).
4. **Cut-out edges get alpha-to-coverage** (`smoothCutouts` in `ink.ts`), so MSAA smooths them.
5. **Shadows and AO use fixed sample patterns** tied to the world (`look/shadowFilter.ts`; AO at full resolution).
   A/B: exp `noisypcf`, `aos=0.5`.

Rules for sets and kits:
- No screen-space noise and no half-resolution buffers in anything that shades the world (shadows, AO, fog). Noise
  is fine only when fixed to the world or to a texture.
- Draw thin lines (grout, stripes, wires, anything under about 2 px on screen) into textures, or leave them to the
  ink pass. Geometry thinner than a pixel shimmers even with MSAA.
- Grids in front of glass (sunshades, louvres, mullions, window bars) cast no shadow: `sh={false}`.
- Any piece thinner than about 5 cm (rails, posts, pipes, bars, wires, sign poles) gets `sh={false}`. Thick parts
  keep their shadow, so the thing still stands on the ground.
- Two touching pieces are never the same width on the same line: their side faces z-fight.
- The engine's four street-lamp glows belong to the downtown street. A video without those lamps exports
  `LAMP_GLOWS = false` from its `look.ts`.

Check: `./ricks flicker <video> [frames]` (`tools/check_flicker.sh`). It renders 20-frame windows as made and as a
converged reference, and fails a window whose flicker is more than +10 % over the reference. With no frames it checks
6 windows spread over the video; give it the frames of the fastest camera moves too. Run it after any change to the
ink, the shadows, the materials or the camera. To find a cause: `./ricks flicker <video> --exp=nosmap <frame>`, then
switch off one shadow caster at a time.

## 8. Branded goods and no coplanar faces
`StockShelf` fills its rows from the branded goods kit (`kits/room/labels.ts`, `products.tsx`), and no two faces of
the shelf share a plane. Rules: `11_MOTIVATED_CAMERA_AND_PROPS.md` sections 4 and 6.

## 9. Every wall dressed, checked by code

- **No wall in any shot is a bare flat colour.** Dress it with material and light plus one or two big pieces (a big
  print, a window, a shelf unit, a notice board), in two or three colour fields per scene. Not many small coloured
  things: `BUSY` fails a busy picture.
- Prefer plaster (`mottled`), boards or brick to patterned paper, unless the story needs the pattern. Books in the
  room's tones (`BookShelf pal`).
- **Dress from the story and the place first.** A government office gets a portrait, a flag on a stand, racks of
  files, a notice board. A storeroom gets shelves of tins, crates, worn paint, a water pipe. A workshop gets a
  pegboard of tools. A concrete block gets grilled windows, rainwater pipes, painted signs, an AC box, potted plants.
  An airliner gets a window row, panel seams and a made-up airline name (`Airliner name`). A ship's hull gets plate
  seams, portholes, its name and load-line marks (`ShipHull name loadLine draft`).
- A shot that holds one person beside a thing the voice names keeps both whole through the travel to the next key:
  put the user in the next key's subjects too, or the travel slides them off the edge.
- A low camera sees the ceiling as one more wall: give a plain ceiling joists, tiles (`RoomShell tiles`) or a fan.
- Dress the stretch right behind the action with one big piece, and keep the things the voice names clear and on
  their own.
- Things that stand off the wall (a flag on a stand, a rack) slide over wall things beside them when the camera looks
  from the side. Leave about 0.3 m between them on the wall.
- Pictures of people are made-up faces drawn like the cast (`elderPortrait`), never a real person's likeness, and
  never the room kit's faceless `portrait` silhouette as a place-holder.
- A set-dressing calendar prints the month only: `calendar(month, 0, ...)`.

Kit: `src/engine/kits/india/wall.tsx` (`GrillWindow`, `Pipe`, `WallAC`, `FlagStand`, `FileRack`, `TinShelf`, `Peel`,
`Portrait`, `ToolBoard`, `CeilingBeams`) and the painters `brickPeel`, `blueprint`, `elderPortrait` in
`kits/india/paint.ts`. See `16_INDIA_KIT.md`.

Check: `./ricks walls <video>` renders blur-free stills (exp `dof=0`) of every shot to `out/<video>_walls` and runs
`tools/check_walls.py`. In the upper 62 % of each still it finds the largest rectangle of flat cells (little edge,
little colour change, not sky) and fails the still when that covers more than 15 % of the frame:
`FAIL BAREWALL ...`, then `WALLS: PASS` or `FAIL`. `./ricks walls <video> <label>` runs it on a render every 0.5 s as
a warning only, because lens blur hides dressing. It does not judge whether the things belong to the story: look at
the stills for that.
