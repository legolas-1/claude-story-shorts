# 22 — Visual richness: a full world that is always alive

Read this before building any scene. It says what makes a frame rich, with targets you can count on a still, and how
to build the pieces. The kit's other rules still apply and the gates still check them (`06_CHECKS.md`,
`09_ALWAYS_MOVING_CAMERA.md`, `10_LOOK_V7_ROOMS.md`, `11_MOTIVATED_CAMERA_AND_PROPS.md`, `19_LIGHT_V10.md`).

There are two ways to be rich. **A full world**: many small, sharp, dressed things in every frame. Use it for every
story. **A busy explainer**: gauges, chips, cutaways and glowing effects on screen. Add it when the script explains
how something works.

## What makes a frame rich

Counted on reference Shorts in this toon look. The rules below turn these into targets.

### 1. Sets full in three to five depth layers

A busy wide shows 15 to 18 kinds of objects and 45 to 100 items: a blurred foreground in the bottom 20 to 25 % of
the frame, the action, a far landmark, a sky layer that moves. A room shows about 12 kinds. An explainer space is
sparse (about 6 things) but keeps the same sky and backdrop.

### 2. Life that moves by itself

Birds (2 to 4 at once, crossing in 2 to 4 s), balloons, 3 to 12 flags or pennants, strings of warm bulbs, flying
paper round anything fast, sparkle on water, rising smoke.

### 3. Crowds that ride with what moves

Riders are fixed to the vehicle and tilt with it; neighbours are never in the same pose. Main faces stay big (20 to
37 % of the frame width, more in close shots) in front of the crowd.

### 4. Ornament on everything

Brass and gold on every vehicle, stripes on cloth, wood with grain and nail dots. A light sweep runs along a brass
rail in about 1 s on a story beat. Nothing is a plain flat colour.

### 5. Story signs, miniatures and analogies in the 3D world

They are objects in the scene, not overlays: models on a workbench, measuring lines and labels lying on a surface,
a ticket, a blueprint poster.

### 6. The explainer layer

- **Chips:** dark pills at about 90 % opacity and 25 % corner radius, with heavy capitals. They fade in over 2
  frames, stack about 8 px apart and stay 1.5 to 4.7 s. One stays across a cut while its idea goes on. Colour
  carries meaning: white is neutral, orange is hot, amber is target reached, a red cross is absent, a green tick is
  good.
- **Timer:** a pill that counts, sped up to land on the spoken number. It turns amber at the target and holds 0.6 s.
- **3D gauge:** bezel, face, coloured arcs, a needle and a readout. It holds 10 to 15 frames on each spoken number.
- **Cutaway:** the thing is sliced open, and the part the voice names glows.
- **Comparison set:** the familiar thing next to the story thing, each with a chip.
- **Punch words:** a big "?" that pops in; countdown digits (20 frames each, 115 % on their first frame); a 1-frame
  white flash that decays over 9 frames; a one-word shout that lasts 0.8 s.

### 7. Effects on the beats

Sparks (20 to 40 streaks for 10 to 12 frames), splashes (a column growing over 12 to 15 frames), 3 to 6 speed
streaks, motion blur on whips and on things passing the lens, bloom on lamps and hot metal, a 3-frame light cycle on
gunfire, metal that glows as the story heats it.

### 8. A camera that flies through one continuous world

Few real cuts. The camera rides on the vehicle while the world streams past, arcs over a railing, rises over a roof
and pulls back to wides. A whip with blur over the whole frame hides a change of place.

### 9. Light and colour

A warm low sun with long soft shadows, a sky that pales at the horizon, haze on far buildings, complementary colours
(red, cream and gold against teal). Outlined characters stand in a world with no outlines, so faces pop out of a
busy frame (`25_SURFACES_AND_OUTLINES.md`).

## The rules (on top of the kit's)

These are targets, checked by eye on every still and on the render. They never beat a gate: a rich frame that hides
the face the voice is about, or fills the caption band, is wrong.

1. **Layers.** Every wide has at least 3 dressed depth layers: foreground, action, far landmark. Outdoors, add a
   moving sky layer.
2. **Density.** A wide shows at least 15 kinds of objects (count them on the still). A close shot's background
   shows at least 6. Indoors counts too: beams, posters, shelves, a window with a view, things on the floor.
3. **Life.** At every moment of an outdoor shot, at least 3 kinds of things move by themselves, each with its own
   phase and speed. Indoors: at least 1 (a curtain, steam, dust in a light shaft, a clock, a flame).
4. **Crowds.**
   - A public place shows at least 10 extras.
   - A carriage or cart in a close shot shows at least 8 riders, with 6 to 8 costume variants, 3 to 4 expressions
     and loop offsets of 3 to 10 frames. Only the seats facing the camera need people.
   - Riders and everything carried are children of the vehicle's group, so they move and tilt with it.
   - On a story beat, things fly off it (hats, tickets, sparks).
5. **Ornament.** Every hero prop and vehicle gets trim (gold or brass: metalness 1, roughness about 0.25, an
   environment map), a pattern (stripes, rivets, pinstripes, lettering, a number medal) and a second colour.
   One glint sweep on a story word, at most twice a video.
6. **Story in the world.** Each idea the voice explains gets a thing in the scene that shows it: a model, a sign, a
   label on a surface, a miniature analogy, a measuring line. It is not an overlay when it can be an object.
7. **Explainer layer**, when the script explains how something works:
   - chips in the colour code of section 6, at most 2 on screen at once, each on its word;
   - a gauge, counter or timer that counts with the voice and holds on each spoken number;
   - a cutaway for "how it works inside".

   Chips sit at the top (12 to 22 % of the height), never in the caption band (centred at 70 % of the height) and
   never on a face.
8. **Effects on beats.** Every action word gets its effect on the word. Effects last 10 to 15 frames, except smoke
   and glow, which linger.
9. **Camera.**
   - Moving on at least 90 % of frames (`09_ALWAYS_MOVING_CAMERA.md`).
   - At least one ride-along when the story has a vehicle, and one fly-through that links two places with no cut.
   - Foreground objects pass close to the lens with motion blur.
   - A change of place is a whip with motion blur, or the kit's dissolve on a story word.
10. **Loop.** The last shot lands on the framing of frame 0.

## Plan (the `## Richness plan` of the video's script file in `scripts/`)

Write this before building, one block per place. A made-up example:

```
### Harbour quay (hook, stake, loop)
Layers: front bollards + rope coils + crates | the ship, the crew, lamp posts | lighthouse, far town, sea
Life: 3 gulls, 8 pennants, chimney smoke, sea sparkle; paper round the moving cart
Crowd: 10 people on the quay (6 costumes; laugh/wave/shock, offsets 3-10 f)
Ornament: brass rail, rivets, painted name board, number medal; glint sweep on "stops"
Story things: a measuring line and label on the quay [twist]
Effects: sparks on "brake" [hook]; hats fly on "hats"; splash on "sea"
Explainer: none
Camera: ride-along on the cart (hook); arc over the rail to the sea; fly over the roof to the next place
```

## How to build it

Every piece must be a pure function of the frame and a fixed seed, never of `Math.random()` or of wall-clock time,
so stills, renders and the flicker gate agree. Build a new piece once in `src/engine/fx/`, with props for count,
area, colours and seed. Videos then only place it.

Pieces the kit already has:

| File | Pieces |
|---|---|
| `src/engine/fx/fx.tsx` | `Puff`, `StepDust`, `Exhaust`, `Impact`, `Chips`, `Sparks`, `Cracks`, `Stars`, `Birds`, `ChimneySmoke`, `Snowfall` (see `23_CONTACT_EFFECTS_AND_RIDING_CAMERA.md`) |
| `src/engine/fx/air.tsx` | `Motes` (dust in the air), `Embers`, `Drift` (falling flecks), `Glints` (twinkle on water) |
| `src/engine/fx/sz.tsx` | `Splash`, `FoamPatch`, `FoamRoll`, `SmokeTrail`, `Glint` (one timed star on a shiny part) |
| `src/engine/kits/seaside/` | `Gulls` (`props.tsx`), `Bunting` (`shore.tsx`) |
| `src/engine/kits/napoleonic/bridge.tsx` | `Flag` (waves with `t`) |

Recipes for what the kit does not have:

- **Crowd:** the kit's characters with a seeded costume and expression per seat. Each person's pose is
  `loop((frame + offset) / period)`, with the offset 3 to 10 frames and the period 20 to 40 frames from the seed.
  Parent riders to the vehicle's `<group>`.
- **Balloons:** rise 0.3 to 0.6 m a second and bob `sin(frame * 0.05 + phase) * 0.1`, with a string as a thin line.
- **Flying paper, tickets, hats:** cards spawned behind the moving thing, with a seeded spin, gravity and drag,
  recycled when they leave the frame.
- **Bulb strings:** small emissive spheres along a catenary between two poles.
- **Glint sweep:** a thin emissive plane sliding along a rail in about 30 frames on its word.
- **Hot metal:** a red base with an emissive map, intensity 2 to 4, ramped over the heating beat. Keep a grey copy
  for "cold".
- **Gunfire light:** a point light and a flash sprite at `[1.0, 0.5, 0.1]` on `frame % 3`.
- **Cutaway:** `material.clippingPlanes` on the outer part, with the inner parts modelled.
- **Gauge:** a bezel, a `CanvasTexture` face, a needle turning with the value, and a readout redrawn each frame.
- **Chips, timers, countdown digits, shout words:** a flat 2D overlay over the 3D picture, in the caption font
  (Archivo Black), placed at the top.
- **Motion blur on whips:** a camera key takes `blur` (`src/engine/camera/takes_api.ts`).

**Watch the cost.** Use instancing for anything with more than 10 copies. A still must render inside the 240 s
timeout of `./ricks stills`. A frame that takes more than about 20 s makes a 60 s video take hours.

## The checklist for every still and the render

- [ ] 3+ dressed depth layers; 15+ kinds of objects in a wide, 6+ behind a close face.
- [ ] Outdoors, 3+ things moving by themselves; indoors, 1+.
- [ ] Public places with 10+ extras; vehicles with 8+ riders who ride with them and do not all move alike.
- [ ] Hero props with trim, a pattern and a second colour; no plain flat colour on a big surface.
- [ ] The idea the voice explains is visible as a thing in the world. When it explains how something works: a chip,
      gauge or cutaway on its word.
- [ ] An effect on every action word.
- [ ] The camera moves; a ride-along or fly-through where the story allows; the last frame meets frame 0.
- [ ] The face the voice is about is still clear and big, and nothing busy sits in the caption band.
