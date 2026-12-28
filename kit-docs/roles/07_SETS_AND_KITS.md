# Sets and kits

For whoever plans and dresses the places of a video: the set spec, depth layers and life, dressed walls and rooms,
the things the voice names, signs and shelves, and a short card for every kit that ships. Modelling objects is in
[06_3D_MODELS_CHATGPT_BLENDER](06_3D_MODELS_CHATGPT_BLENDER.md); surfaces are in
[05_MATERIALS_AND_TEXTURES](05_MATERIALS_AND_TEXTURES.md). Base rules: [RULES_BASE](../RULES_BASE.md) B12-B21.

## A. Plan the set before building it

1. **Write a one-page set spec, `src/videos/<video>/SETS.md`, at the look step.** Each set is a `## Set: <name>`
   section with a `Light:` line, a `| Part | Material | Light |` table (at least 3 rows) and a `Moving:` list of at
   least 15 things the code moves by itself, each with its code name in backticks. Check: `./ricks setspec <video>`
   ends `SETSPEC: PASS`. Why: "busy with life" cannot be judged by eye. Worked example:
   [video 21's SETS.md](../../src/videos/21_upside_down_cannon/SETS.md). [32], B13
2. **One continuous world when the story allows:** every beat in one place, the camera travelling between beats.
3. **Reuse the kits first. Build new only when the story goes somewhere no kit does,** and build it in
   `src/engine/kits/` so later stories of the same era reuse it. [GUIDE](../../scripts/GUIDE.md)
4. **In the story file write a `## Richness plan` per place** (Layers / Life / Crowd / Ornament / Story things /
   Effects / Explainer / Camera), and per beat a `Contacts:` and a `Ride:` line. [22], [23]
5. **Show the set on the look sheet (stills) before the voice and the build.** Never build before it is approved. B54

## B. Depth, density and life

6. **Every wide has three dressed depth layers (foreground, action, far landmark) and at least 15 kinds of objects;
   at least 6 behind a close face.** See rule 46. [22], B15
7. **Life: outdoors at least 3 kinds of things move at any moment, each at its own speed and phase; indoors at least
   1** (curtain, steam, dust in a light shaft, clock, flame). See rule 46. [22], B14
8. **A public place shows at least 10 extras doing story-true work.** Why: without them a scene reads as empty. [22]
9. **Place background people where this camera looks:** in the gaps beside the framed pair, 4-7 m behind, worked out
   from the camera's view line, with a skip list so nobody has a background twin. Why: placed at random they hide
   behind the people in front. [26]
10. **Fill the near ground with story clutter at varied depths** (shot piles, a dropped tool, a bucket, a rope coil,
    ruts). See rule 46. [26]
11. **The background is one modelled world in haze, in layers:** foreground piece, people, mid dressing at 5-15 m that
    overlaps both, tree line, far slope, painted mountains, sky. Behind the heads it stays calm: at most a third of
    the costume's detail. Why: a flat painted backdrop card reads as a card.
12. **Repeat a crowd of things as one model with variations, plus one emblem that reads from far;** never 20
    identical copies. [23]
13. **Explainer spaces stay sparse but keep the same sky and backdrop,** so the world never disappears. [22]
14. **Everything that moves is a pure function of the frame plus a fixed seed,** never `Math.random()` or the clock
    time. Why: stills, renders and the flicker gate must agree. [22]
15. **Example of a town with life** (video 21, rules V17 and V18 in its
    [RULES.md](../../src/videos/21_upside_down_cannon/RULES.md)): trees, period vehicles, people walking, shops with
    awnings and signs, tall gabled houses in rows behind rows.

## C. Walls and rooms

16. **A wall is never empty: material and light plus one or two big pieces** (a big print, a window, a shelf unit, a
    notice board). Fewer, bigger pieces beat many small ones. Gate: no bare wall over 15 % of a frame
    (`./ricks walls <video>`, also run by `./ricks stills`). [10], B16
17. **Dress each room from its story first:** what really hung there in that year and trade. An office gets a
    portrait, a flag, file racks and a calendar. [10]
18. **Books and shelf goods in 2-3 tones of the room's colour fields.** Before calming a set that fails `BUSY`
    (`./ricks light`), look at which edges score.
19. **A low camera sees the ceiling:** give it joists, tiles or a fan. [10]
20. **Room sizes, as in `src/videos/12_receipt/layout.ts`:** back wall at `BACK`, `ROOM_HW` 3.6 m, `ROOM_D` 12 m,
    walls close behind the people, counters about 0.74 m high. Why: a 0.95 m counter hid the clerk's face. [10]
21. **Things standing off a wall keep about 0.3 m clear of things on the wall; a named thing stays clear and on its
    own.** Why: a flag in front of a calendar hides it. [10]
22. **A calendar prints the month only,** never a year the story does not know. [10]

## D. Named things, signs and shelves

23. **Every thing the voice names is a real object in the set, never an overlay, in the state the voice says.** When
    it says "dollar", show a dollar; "engine off" needs the switch at OFF. [11], B12
24. **Put things the camera must show together close together.** Why: a price board 2.2 m from the speaker frames as
    a small head under bare wall. [11]
25. **A sign is an opaque, inked card inside its surface, sized from it, with the text fitted.** See rules 45 and 48.
    [11], B21
26. **Shelves carry made-up period brands in blocks of 2-5 facings with a price tag, in real shapes per kind;** never
    one generic shape, never real brands. [11]
27. **No two faces share a plane; two touching pieces are never the same width on the same line.** Why: shared planes
    flicker. [11], [10]
28. **One function in `props.ts` per moving or held prop, called by both `set.tsx` and `PROP_BOXES` in `solids.ts`,**
    so the gates check what renders. When a road lifts people, export `FLOOR_AT(x, z, f)` from `solids.ts`. [12], [15]
29. **Size constants live in a React-free `sizes.ts`** (example: `src/engine/kits/india/sizes.ts`). Why: the checkers
    load the set files in Node. [16]
30. **Big props stand on something:** contact shade under horses, cars, signposts and barriers too, not only people.
    [05 rule 11](05_MATERIALS_AND_TEXTURES.md)

## E. The kits

All kit code is in `src/engine/kits/<name>/`. Three more kits have no card here: the seaside town
([40](../references/40_SEASIDE_KIT.md); its Meshy models ship in `public/models/meshy/`), the pirate deck (`pirate/world.tsx`) and
the Blender set kit for sets built in Blender (`tools/blender_set_kit/`, [41](../references/41_BLENDER_SET_KIT.md)).

31. **Japan, Edo 1600s** (`japan/hall.tsx`). Cast: lord, shogun, samurai, elder, inspector, page, townsman,
    townswoman. Pieces: `JapanRoom` (tatami hall or corridor), `Dais`, `Alcove`, `Byobu`, `Andon`, `CastleWall`,
    `Turret`, `RiceBale`. People kneel indoors and stand outside; retainers kneel facing a lord on the dais. Side
    hair drawn as blobs reads as earmuffs; shoulder wings must be wider than the head. [14]
32. **Georgian England, 1760s** (`georgian/`). Cast: jack, trader, squire, navvy, goodwife, lad, gaffer. Pieces:
    `Ground` (bog, moor, road), `Backdrop`, `Horse`, `HeatherBundle`, `Cart`, `TollGate`, `DryStoneWall`,
    `SteamEngine`. Working men wear smocks and felt hats, gentlemen frock coats and tricorns. [15]
33. **Modern India: offices, yards, auction rooms, airports, docks** (`india/`). Cast: dealer, babu, woodcutter,
    mistri, architect, auctioneer, bidder, diplomat, officer. Pieces: `CaneChair`, `OfficeBlock`, `Airliner`,
    `Lorry`, `ShipHull`, an auction room, wall dressing (`india/wall.tsx`). A turban belongs to its people, never a
    costume gag; signs are in English. [16]
34. **Alpine Switzerland, 1900-1925** (`alpine/`). Cast: motorist, guard, carter, dame, goodman, bub, snapper, voter,
    clerk. Pieces: `AlpGround` and painted skies, `MotorCar`, the tow rig, the Georgian horse, `Chalet`, `Church`,
    `Fountain`, pines, signpost, barrier, lamps. Never give `snapper` slick dark hair with a small moustache: it
    reads as a caricature. [21]
35. **Napoleonic Vienna, 1805** (`napoleonic/`). Cast: two plumed marshals (the voice never names them), Austrian
    guards in white, general, grenadiers, judges, gunners, clerk. Pieces: bridge, river, bank, straw and tar charges,
    cannons, sentry box, flags, barge, powder cart, court room. The Blender library twins switch on with
    `BLENDER_LIB`. [26], [30]
36. **Harbour town, about 1850** (video 21). Built in the video folder (`harbour.tsx`, `town21.tsx`, `props21.tsx`),
    not a shared kit. Stone quay, nose-down cannons, posts, a tall ship, small boats, water, a house row, a
    lighthouse; near-lens props in full detail, the far town as simple shapes in haze.
    [SETS.md](../../src/videos/21_upside_down_cannon/SETS.md)
37. **Base sets:** the 1930s corner grocery, the downtown street, the room kit and the streetcar; 20 base characters
    in 1950s clothes (never in a period story). [ENVIRONMENTS](../library/environments/ENVIRONMENTS.md),
    [CHARACTERS](../library/characters/CHARACTERS.md)
38. **Every new hat must be known to the framing gate:** `HAT_TOP` and `HAT_W` in `src/engine/camera/camera.ts`,
    `BRIM` in `src/engine/chars_full/rig.tsx`. [14], [26]

## F. One object, one model

39. **One model per story object, used in every shot.** Deliberate variants (broken, a wedge, a stack) are cut from
    it. Why: the viewer tracks *the* object; five slightly different copies read as five things. [37]
40. **Size props for the gag, measured against the head in the frame, not in world metres.** Why: a prop 1.5x too
    small makes every shot of it look closer than planned. [37]
41. **Decide what sits behind each head; thin dark rigging never crosses a face.** Move the set, not the actor. Why:
    a wall edge, mast or horizon through a head is the commonest framing fault. [37]
42. **The background is never plain, and a far ship or landmark is complete** (sky, flags, sails), never bare
    poles. [37]

## G. Real places, real motion

43. **The prize the script names in line 2 is in the set, as lettering or a prop, and it is up before its word.** Why:
    the viewer must know what the people are racing for before they race. [44]
44. **What moves, moves like the real thing:** a vehicle that drives has turning wheels; a ship has a wake; a flag
    flies with the wind of the shot. List them under `Moving:` in `SETS.md` (`./ricks setspec`). [44]
45. **Water and ground are clean and joined once:** [05 rule 43](05_MATERIALS_AND_TEXTURES.md). [44]
46. **A rich shore, street or yard, built from real pieces:** a public place has its real business in it (a proper
    counter shop with its one-word sign, a queue, goods, a second thing going on behind). No bare ground: the lower
    third of a wide is dressed with low flat pieces. [44], B14
47. **One hero machine reads as one:** nothing in the set may look like a second copy of the hero object while the
    camera travels. [44]
48. **Signs read the right way round on every frame they can be read:** a sign that spins or flies shows its text
    only on the frames where it faces the lens. [44], B21

[10]: ../references/10_LOOK_V7_ROOMS.md
[11]: ../references/11_MOTIVATED_CAMERA_AND_PROPS.md
[12]: ../references/12_MAKING_A_VIDEO.md
[14]: ../references/14_JAPAN_KIT.md
[15]: ../references/15_GEORGIAN_KIT.md
[16]: ../references/16_INDIA_KIT.md
[21]: ../references/21_ALPINE_KIT.md
[22]: ../references/22_VISUAL_RICHNESS.md
[23]: ../references/23_CONTACT_EFFECTS_AND_RIDING_CAMERA.md
[26]: ../references/26_NAPOLEONIC_KIT.md
[30]: ../references/30_BLENDER_PIPELINE.md
[32]: ../references/32_PROCESS_RULES_AND_CHECKS.md
[37]: ../references/37_LEARNINGS_FROM_A_REBUILD_STUDY.md
[44]: ../references/44_LEARNINGS_FROM_VIDEO_23.md
