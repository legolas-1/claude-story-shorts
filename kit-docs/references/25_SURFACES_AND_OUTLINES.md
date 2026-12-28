# 25 — Surfaces and outlines: how things are drawn

How surfaces and objects are drawn: outlines, materials, ground, water, sky, object detail and grounding. This is
the engine's default look (`SURF` in `src/engine/look/look.ts`). Exp `nosurf` renders the older look, with the ink
line on everything. The numbers were measured on stills of reference Shorts and of the kit's own renders. They are
principles: copy no character, flag, logo or prop from another creator.

Section numbers are fixed: code comments point at them.

## 1. The five faults this look removes

1. **The set wears the same ink line as the people.** Person and place become one flat panel. The set gets no line.
2. **The ground is a pattern of rimmed spots, not a material.** Dark-gapped cobbles on a grid and ink-rimmed
   pebbles have no direction. Ground marks are tone steps that run into the distance.
3. **There is no sky.** When the backdrop's rock band fills the top of the frame, the shot has no air. A medium
   shot shows sky and a cloud.
4. **Big props stand on nothing.** Every standing thing sits in a soft dark contact patch, not only people.
5. **Things are built from parts that show.** A horse of tubes with a line at every joint, a car of boxes with a
   line at every box, every wall the same tile. Build one form and put the detail inside it.

## 2. (Retired: a check of early notes against the reference.)

## 3. Outline rule

**People and story props carry a line; the set carries none.**

| What | Line | Weight |
| --- | --- | --- |
| People | black-brown, drawn by the character rig | 2.5 to 3.2 % of head width (`04_SHAPE_GUIDE.md`) |
| Story props: what a person holds, rides, pulls or points at, or the voice names | the world ink line | 4.5 px near at 1080 wide, about two thirds of a person's line. One line round the whole thing, none between its parts. |
| The set: ground, walls, buildings, trees, rocks, furniture nobody uses, far vehicles | none | edges come from tone, light and shadow; inner detail is in the texture |
| Sky, clouds, sea, smoke | none | on the `NOINK` layer |

With distance a line shrinks with the thing that carries it and keeps its share of the head. The character rig
already does this.

**The kit setting.** `InkPass` has the option `heroOnly` (`src/engine/look/ink.ts`). An object gets a line only when
it or a parent has `userData.inkHero`. Everything else gets no line and still hides lines behind it.
`userData.inkGroup` on a prop's group makes it one object, so a horse has no lines between its leg segments.

- On by default. Exp `nosurf` turns it off; exp `inkhero` turns the line policy on alone; `winkn=` sets the weight.
- What keeps its line without the video doing anything: every character, everything a video draws in `SetAfter`
  (the engine wraps it), and the kit's horses, carts and motor car (`ONE_HERO`, `ONE` in
  `src/engine/kits/shade.tsx`).
- A story prop that stands in `SetBefore` needs `userData={{inkHero: true}}` on its group.

## 4. (Retired: older rules on paper that had not reached the render.)

## 5. Floor and ground

Rules:

1. A ground has a direction, and it runs into the distance. Floor boards run toward the camera, so every seam is a
   depth line.
2. A mark is a change of tone, never a dark rim.
3. No ground mark sits on a regular grid. Stagger butt joints.
4. The unit is one to two foot-lengths (a board is about 9 to 10 % of the frame wide), with finer marks inside it.
5. Where ground meets grass or a wall there is a soft shadow band or a ragged edge, not a line.

Slow light (a lamp pool, cast shadows) must be stronger than the pattern. Neighbouring boards differ by under 8 %:
lower the `contrast` option of `planks()` (`kits/room/paint.ts`) from 1 to about 0.5.

| | Good floor or deck | Bad cobbles | Bad gravel |
| --- | --- | --- | --- |
| Direction | seams into depth | none (hexagon grid) | none |
| Mark | tone step and thin seam, nail dots | dark gap plus ink rim | ink rim on a flat field |
| Mark spread (the `GROUNDMARK` measure) | 0.51 to 0.59 | 1.13 | 0.67 |
| Dark share of the area | 10 to 15 % | 51 % | 13 % |
| Edge to wall or verge | skirting, a shadow band | a hard ink line | a hard ink line |

## 6. Material library

Base is the texture colour before light. Mark size is a share of the frame width in a medium shot (people about
half the frame tall). "Contrast limit" is how far a mark may sit from its base in lightness.

| Material | Base | Tones | The mark that makes it read | Mark size | Contrast limit | With distance |
| --- | --- | --- | --- | --- | --- | --- |
| Wood planks | `#bf8a4a` | 2 near, 4 with shadow | long seams, staggered butt joints, 2 nail dots per board end, soft grain streaks | board 10 %, seam 0.4 %, nail 0.7 % | board to board 8 %; seam 35 % darker | seams stay; grain and nails go by 3x the subject distance |
| Painted wood | the paint | 2 | plank seams show through the paint; worn lighter edges | seam 0.4 % | 20 % | one colour field |
| Stone and cobble (`setts`, `stonesSoft`) | `#a89a86` | 3 | squared stones in rows across the street, warm joints (not ink), a lit top and a shaded lower edge per stone | stone 6-8 %, joint 0.5 % | stone to stone 11 %; joint 25 % | joints merge into rows, rows into one tone |
| Dirt road (`dirtRoad`) | `#b09c80` | 3 | two soft wheel ruts with a lit ridge; stones in three sizes, each with a shadow side and a lit side | rut 8 %, stones 2 % / 0.8 % / 0.3 % | 16 %; no rim | ruts stay, stones go |
| Grass (`meadowSoft`) | `#6f8a3e` | 3 | broad sunlit and shaded patches, tufts of 5-8 blades, a few pale blooms | patch 25 %, tuft 2 %, bloom 0.7 % | 14 % | patches only |
| Snow (`snowSoft`) | `#e8eef7` | 3 | blue drift shadows, soft ruts with a white ridge, hoof hollows with a lit lip, sparkle | drift 25 %, rut 7 %, print 2 %, sparkle 0.3 % | shadow 15-30 % toward blue `#8ca4d6`; never grey, never rimmed | drifts only |
| Plaster wall (`plasterSoft`) | `#e6dccb` | 2-3 | broad trowel patches, a darker damp band at the foot, a few hairline cracks, corner shadow | patch 30 %, crack 0.2 % wide | 8 %; cracks 30 % | one field with a darker foot |
| Metal | `#403c41` | 3: `#2e2a30`, `#4f4b4d`, highlight `#aea397` | a soft highlight band along the form, darker bands at the rings | highlight a fifth of the barrel | highlight 2.5x the base | highlight stays |
| Cloth and sails | white `#ece5dc`, black `#262628` | 2 | seam rows of stitches, a soft fold shadow, a cast shadow on the cloth | stitch row 0.3 % | 12 % | flat field |
| Rope (`rope()`) | `#8d6740` | 3: `#6d4a25`, `#8d6740`, `#b78b5b` | lit strands between dark grooves, along the lay | strand 1 % | groove 40 % | one colour |

The textures named in the table are in `src/engine/kits/alpine/surfaces.ts` (`rope()` is in `alpine/paint.ts`).

Notes from other reference Shorts:

- **Snow by day** is a warm white where the sun hits and blue only in shadow. Use a warm key on `snowSoft`, not a
  bluer texture. Footprints are soft blue-grey teardrops with a lit lip, 2 to 3 % of the width. No rim anywhere.
- **Snow on a spruce** is rounded pads on top of each bough, not a white cone tip.
- **Sand** needs no marks at all: a flat field with a slow gradient.
- **Paved streets** use large uneven flagstones split by thin joints. A village street uses smaller setts.
- **Night** is one cool colour family plus warm lamps.
- **A close-up of the thing the story is about** (track ballast, for example) may model every stone. The ground
  gates are for the ground people stand on.

## 7. Sea and water

- **Colour:** day near `#249da6`, mid `#30aab3`, far `#6fc7cf`. One hue, lighter and paler with distance (not
  darker). Night: `#002034` near to `#002d48` far.
- **Tones:** 3 near (`#1e969f`, `#27a4ad`, `#45afb9`), each within 10 % of the next. It is the calmest surface in
  the frame. No line anywhere.
- **Marks, three sizes:** broad soft swells a quarter of the frame wide, a tone apart; short dark curl strokes (2
  to 3 % of the width long, 0.4 % thick, 12 % darker), about 15 a frame, all slanted one way; a few white crescents
  (3 % long). Density falls to nothing by the far third.
- **Contact:** where a hull meets the water there is white foam with a soft glow and spray dots above it, about
  15 % of the hull's width tall, and a paler wake fanning behind.
- **In the kit:** `Sea` in `src/engine/kits/seaside/shore.tsx` and in `src/engine/kits/pirate/world.tsx`; foam
  pieces `FoamPatch` and `FoamRoll` in `src/engine/fx/sz.tsx`.

What other surfaces borrow from water:

| Surface | Borrow |
| --- | --- |
| Snow | one hue with three close tones; sparse marks slanted along the road; a spray at every hoof and wheel (`StepDust`); lighter with distance |
| Meadow | broad swells of tone instead of scattered objects; nothing rimmed; density falling with distance |
| Road | the wake: ruts fanning back from the wheels as two paler lines |

## 8. Sky, object construction, grounding

**Sky and far background.** Sky top `#31509f`, lower `#4168c0`. Clouds are two flat tones with a hard scalloped
edge (body `#afbfe1`, lit top `#edf0f4`) and no line. Far things lose their detail and take the sky's blue. The far
range stays under a quarter of the visible sky height, takes the horizon colour (haze) and has no line. Clouds sit
at two heights, so a medium shot always has one.

**Object construction.** Build a thing as one silhouette and put three sizes of detail inside it. A hull: big is
the dark curved wall with a colour band; middle is planks, a rail, a porthole ring, a hanging bucket; small is nail
heads, plank ends, stitches. A crate: big is a box with a bevelled lid; middle is iron straps and corner plates;
small is grain and nail dots. Bevel edges enough to catch a highlight (a crate lid edge is about 3 % of its size).
Detail under 1 % of the frame is texture; above that it is geometry.

**Grounding.** A cast shadow is the lit colour at about 0.72x, same hue, more saturated, never grey. The contact
core is about 0.3x, within a foot-length of the feet. The shadow's edge is soft over about 0.8 % of the frame width.
Under a crate there is a dark band 1 to 2 % of the frame tall. In the kit the contact patch is `GroundShade`
(`src/engine/kits/shade.tsx`); put one under everything that stands.

## 9. Three sizes of detail: the Alpine and Georgian props

Fine marks go in the texture. Use the same recipe for any new prop.

| Prop | Big form | Middle | Fine |
| --- | --- | --- | --- |
| Horse | one body; legs tapered from 9 cm at the shoulder to 5 cm at the fetlock, with a knee bulge | mane tufts, tail strands, bridle and reins, a second coat colour (socks, blaze) | hoof ring, nostril, harness stitching, dapples in the coat texture |
| Car | tub, bonnet and mudguards with 2-3 cm bevels; mudguards as one curved sweep | radiator shell with a honeycomb texture, lamps with a rim and a lens highlight, buttoned seats, a folded hood | rivets along the bonnet edge, a pinstripe, a maker's plate |
| House | stone base, log storey, roof with deep eaves | log ends crossing at the corners, a second wall tone per chalet, shutters, a bench | log cracks and knots (`logsSoft`); a shadow band under the eaves; three wall builds, not one |
| Dry stone wall | a leaning, uneven top line, not a box | capstones proud of the face, gate stones | stones as tone steps (`stonesSoft`), grass at the foot |
| Sign | a post that leans 2 degrees, boards with cut arrow ends | iron brackets, a cap on the post, a second older board behind | wood grain through the paint, chipped paint, nail heads |
| Barrier | pole with a counterweight box, two capped posts | a pivot pin, a chain and padlock, a rest fork | paint chips at the stripes' edges |
| Cart | a bed with flared sides, shafts that taper | iron tyres, hub caps, a tail board on chains, a load | plank seams and nail dots |

Horse, cart and wall are in `src/engine/kits/georgian/moor.tsx` (the horse body in `horse.tsx`); car, chalet,
signpost and barrier in `src/engine/kits/alpine/` (`valley.tsx`, `car.tsx`). Each has one outline (`inkGroup`) and a
contact patch. Signs and barriers keep their line: they are story props.

## 10. Gates (`tools/check_surfaces.py`, `./ricks surfaces <video> [frames]`)

`./ricks surfaces` renders blur-free stills (exp `dof=0`) three times: as they are, with the line on story props
only (exp `inkhero`), and without contact shade (exp `nocontact`). It exits 1 when any still fails a gate.
`EXP=nosurf ./ricks surfaces <video>` checks the older look.

| Gate | Measure | Fail |
| --- | --- | --- |
| `SETINK` | pixels darker by more than 0.10 than the same frame with the line on story props only | over 0.5 % of the frame |
| `GROUNDMARK` | the band below 78 % of the height, slow light removed (box blur 3 % of the width); per cell, 95th minus 5th percentile over the mean; the median cell | over 0.80 |
| `GROUNDRIM` | the same band at half size: dark marks (20 % under their surroundings) that are small (1-8 % of the width), hollow, closed on all four sides and stand alone; rings per 100,000 pixels | over 3.0 |
| `GROUNDED` | the lower 45 % of the frame: pixels at least 8 % darker than the same frame without contact shade | under 1.5 %; skipped ("n/a") when under 0.03 % darkens (a close-up with no feet on visible ground) |

`GROUNDRIM` catches ink-rimmed pebbles, which `GROUNDMARK` cannot tell from a plank deck. Paving joints do not
count (they touch their neighbours), nor do nail dots (solid) or grass tufts drawn as a V (open).

Limits of the gates:

- `GROUNDRIM` needs many closed rims. Sparse or broken ones pass. So it stays a review rule: no `RINK` stroke in a
  ground painter.
- `GROUNDED` skips a still only when no contact shade is in view at all. A wide where the people have shade and a
  horse has none can pass on the people.
- With the hero-only line as the default, `SETINK` compares two renders of the same policy and reads 0. It fails
  when a video turns the old line on. It does not find a set piece wrongly marked `inkHero`.
- Nothing here measures the sky or prop detail. Review those on the stills.
- `GROUNDMARK` reads whatever fills the lower band. A close-up with wheel spokes or a running board there, and no
  ground, can score over 0.80. Read such a fail on the still before touching the ground painter.

The other gates still apply. `./ricks walls` counts luminance steps, not the ink layer, so texture marks (log
joints, plank seams, shutters) count as dressing without a line. A wall of one flat colour with only lined pictures
on it is not proven to pass.

## 11. (Retired: before-and-after proof stills.)

## 12. Where it is in the code

- `src/engine/look/look.ts`: `SURF` (true unless exp `nosurf` or `v9`).
- `src/engine/look/ink.ts`: the `heroOnly` option; `inkId` reads `userData.inkHero`.
- `src/engine/render/Video.tsx`: the hero-only line at 4.5 px by default; wraps each video's `SetAfter` as story
  things.
- `src/engine/kits/shade.tsx`: `GroundShade`, `ONE`, `ONE_HERO`.
- `src/engine/kits/alpine/surfaces.ts`: the ink-free textures (listed in `21_ALPINE_KIT.md`).
- `src/engine/kits/alpine/valley.tsx`: ground, backdrop, chalets, pines, motor car, signpost, barrier, notice
  board, `LampLight`, `Lantern`.
- `src/engine/kits/georgian/moor.tsx`: horse, cart, dry stone wall.
- `tools/check_surfaces.py` and `./ricks surfaces`.

Exp keys for comparisons: `nosurf` (older look), `inkhero`, `nocontact`, `winkn=` (prop line weight),
`pine=0|1|2`. Pass them to a render with `RICKS_EXP=a+b ./ricks render <video> <label>`.

## 13. Already right: leave alone

The character line and its weight against the head. The rope texture. The room kit's plank floor layout (boards
toward the camera, staggered joints, a lamp pool); only its board-to-board contrast needs lowering. Shadow colour
and lens blur (`19_LIGHT_V10.md`).

## 14. Choices that were made

| Choice | Pick | Why |
| --- | --- | --- |
| Night (a rule for the video's light, not an engine switch) | a blue night with warm lamps (`LampLight`, `Lantern`) | signs stay readable and the night still reads as night; a warmer night washes boards out |
| Pines | ragged drooping tiers (`pine=2`); `pine=0` is plain cones, `pine=1` smooth tiers | nearest to a real spruce |
| Story-prop outline | 4.5 px (`winkn=`) | a prop carries a thinner line than a face |
