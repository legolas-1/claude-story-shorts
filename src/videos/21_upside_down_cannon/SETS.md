# 21 Upside-Down Cannon: set spec

One continuous world: a small harbour, about 1850, with no named place. Every beat happens in it, and the camera
travels between beats without leaving it. The layout matches animatic v5
(https://claude.ai/artifact/RKpQhRxCETGuGEkhmJ7A5i). Coordinates are metres, x along the quay and z toward land, with
the quay edge at z = 0.

## Map: where each beat happens and how the camera travels

| Beat | Place | Camera travel into it |
|---|---|---|
| hook | the hero's hole at the quay edge (x 20), his cart beside it, the tall ship's bow behind | frame 0: low and close, three-quarter on the muzzle |
| laugh | the tall ship's deck (moored x -11..19, z -12..-4), looking back at the dock | whips up and over the hull onto the deck |
| again | along the quay edge, west, cannons at x 20, 14, 8, 2, -4, -10 | follows the hero, then straight down from above, then knee height down the row |
| mock | the crowd on the quay (x 4..17, z 5..8), then over the roofs | rises through the crowd and over the houses (never through them) |
| worse | cannon 1 close up (the rag), then the captain on deck | a new day; rides the apple core from the deck to the dock |
| storm | the lighthouse gallery (x 72, z -33, 18 m up), the keeper | hard cut on the bonk, flies in from the east; his binocular view; rides the storm front into the ship–quay gap |
| fake | the wooden posts at the east quay (x 26..44), the captain on deck, the boats | hard cut on "Crack!" |
| hold | the worried crowd on the dock, the young sailor at the bow, the rope across the gap | rides the loop; hard cut on "snaps" to a low shot along the gap |
| turn | the cutaway of the quay at cannon 1; the hero lifted by the crowd | sun breaks through; the camera rises from the cutaway to the crowd |
| karma | the row of cannons with a boat tied to each; the captain on the dock | golden morning, from the land side |
| twist | the heap of spare guns at the west end (x -12), then the east quay with the new posts | trucks east past each new post as it drops |
| loop | the same post on a modern dock (match cut), the whole harbour from above, then frame 0 | slow orbit, then a dive back to frame 0 |

## Set: harbour

Light: one sun, always 20-30 degrees above the horizon (rule V12), side-lit from the south-west in the morning beats.
- **Storm stretch** (V6, the keeper to "stops dead"): dark and cool, lit by the lighthouse lamp, the ship's lanterns and
  lightning.
- **Turn:** the sun breaks back through.
- **Karma:** a golden low sun.
- **Twist and loop:** a bright day.

Sky: a painted dome with three-tone clouds. Haze takes the sky colour with distance (S11).

| Part | Material | Light |
|---|---|---|
| the stone quay: a cut-stone edge with iron rings, a cobbled top | warm pale granite blocks, cobbles in two greys and a sand tone | sun across; cobbles raking shade; contact shade under everything |
| the hero's cannons (6), nose down in the quay; the old one pitted | dull cast iron, near-black with rust at the base, flat (no shine on props except iron's one highlight, S9) | one hard rim from the low sun |
| the wooden mooring posts (4, east quay), torn out on "Crack!" | weathered oak, iron band | side lit, splinters on the tear |
| the new cast posts (4), cannon-shaped with a ball on top | fresh black iron, glowing orange when they drop, cooling | one highlight |
| the tall ship: hull, three masts, sails, rigging, rail, deck | warm brown planks, a yellow wale stripe, cream sails, black-tarred rigging | rim-lit sails, the hull's shade side cool |
| small boats (2 early, 4 at karma) | painted planks in bright colours: orange, green, yellow, purple | sun on the gunwales |
| the water: the harbour and the open sea | teal-blue with whitecaps; darker in the storm | glints from the low sun; sky reflected |
| the road and pavement behind the quay, lamp posts | grey setts, a white kerb, black iron lamps | long lamp shadows |
| the house row behind the road (14), the church tower, the warehouse | bright plaster in ochre, brick red, blue-grey, cream and green; red and slate roofs; painted shutters | facades in sun, back walls in shade, warm windows in the storm |
| the lighthouse on its breakwater | red and white bands, a lantern room, a black gallery rail | its lamp turns in the storm |
| hills and far headland | greens fading to sky blue | haze |
| the hand cart, barrels, crates, rope coils, nets, an anchor | warm wood, hemp, iron | small props near the lens get detail (doc 28) |
| the spare-gun heap at the west end | old cannons lying in a pile | low sun, long shadows |
| the cutaway section (turn only) | brown earth with layers, the stone edge in section, a short wooden stub | the same sun |

Moving:
- the sea's whitecaps drifting, faster in the storm: `caps`
- the tall ship rocking and bobbing, lurching on "slam", drifting after "Crack!", stopping dead: `shipDz`
- the ship's flags flying, faster in the storm: `flags`
- the small boats bobbing and drifting away: `boats`
- gulls circling over the harbour (hidden in the storm): `gulls`
- the storm wall racing in and leaving: `stormG`
- the rain sheet in the storm: `rainMat`
- lightning flashes on "hits", "slam" and "Crack!": `lightning`
- the lighthouse lamp turning in the storm: `beam`
- spray bursts on "slam" and "stops dead": `spray`
- the wave crest across the lens on "slam": `crest`
- chimney smoke over the houses: `chimneySmoke`
- dust rings when each cannon drops: `rings`
- the wooden posts ripping out: `posts`
- the new posts dropping in glowing and cooling: `newposts`
- the rope: slack, whirled, thrown, snapping tight: `rope`
- the rope loop flying to the cannon: `loopPos`
- the apple core's flight and bounce: `applePos`
- the steam puffs from the hero's ears: `steam`
- the rag polishing: `rag`
- the worm popping out of the cobbles: `worm`
- the dockers rolling the spare guns: `rollers`
- the crowd laughing, worrying and cheering: `crowd`
- the sailors on deck laughing and cheering: `sailors`

## Detail budget (rule from the user: too-detailed things far away are removed or hazed)

- **Near the lens** (the cannons, the hole, the cart, the rope, the posts, the rag, the apple, the binoculars): full
  detail. That means 6-10 parts, bevelled rims, a second material, and detail in three sizes (B20).
- **Mid-ground** (the ship, the boats, the crowd, the lamp posts, the house fronts): clear shapes and one level of
  detail: planks, windows, shutters. No small props on the far deck.
- **Far** (the town behind the road, the church, the lighthouse when seen from the quay, the hills, the open sea):
  simple shapes in haze. No tiny windows; silhouettes only.
- Removed or replaced as too detailed: full ship rigging (a few lines only), a working crane (a simple derrick in the
  far west), and small clutter on far roofs.

## Where each object comes from (options in `out/videos/21_upside_down_cannon/21_world_options.jpg`; downloads only after the user's OK)

| Object | Plan |
|---|---|
| tall ship | Sketchfab candidates TS1-3, recoloured (cream sails, our hull colours) and cut |
| cannon barrel | Sketchfab candidates CA1-3; we keep the barrel and lose the carriage |
| small boats | Sketchfab candidates RO1-4, recoloured bright |
| lighthouse | Sketchfab candidates LI1-3, or keep our own banded tower (it is far) |
| house row | Sketchfab candidates HO1-3 as one or two hero houses near the road; the far row stays simple shapes in code |
| barrels and crates | Sketchfab candidates CR1-3, or reuse `barrels_riper` from the library |
| hand cart | Sketchfab candidates CA-cart 1-3 |
| derrick crane (far west) | Sketchfab candidates CR-crane 1-3, or a simple Blender derrick |
| lamp posts | Sketchfab candidates LA1-3 |
| rope coils and a net | Sketchfab candidates RO-rope 1-3 |
| anchor (dressing on the quay) | Sketchfab candidates AN1-3 |
| the keeper's binoculars | Sketchfab candidates SP1-3 |
| gulls | Sketchfab candidates SE1-3 (animated), or keep the code gulls |
| ferry and bicycle (match cut only) | Sketchfab candidates FE1-2 and BI1-3 |
| quay, cobbles, road, water, sky, hills, cutaway | built in code and Blender (CC0 Poly Haven textures already in the library) |
| new cast posts, wooden posts, hole, rag, apple, worm, rope | built in code and Blender |
