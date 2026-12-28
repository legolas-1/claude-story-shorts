# 23 — Contact effects and a camera that rides

`22_VISUAL_RICHNESS.md` says how to make the world full. This document says how to make it **react**: what happens
on screen when two things touch, and how the camera gets from one thing to the next. Read it with
`09_ALWAYS_MOVING_CAMERA.md`, `11_MOTIVATED_CAMERA_AND_PROPS.md` and 22. The gates still win over every rule here.

## 1. The measure

`tools/check_motion.py` reads every frame of a render and prints how much the picture changes from frame to frame.
A lively picture gets its change from three things: an effect on every contact, a camera that travels with a moving
thing, and frames filled by the subject. Targets are in section 6.

## 2. Timings worth copying

- **A dust or smoke burst:** 5 to 8 cloud balls that pop to full size in 3 frames, then drift and shrink. About 20
  frames in all.
- **A hit:** a ring and a star on the hit frame. The ring grows for 10 frames and fades; 8 to 10 chips fly out and
  fall. The thing that hit stays stuck for the rest of the shot.
- **Sparks:** a fan of 20 to 40 streaks for 10 frames.
- **A camera travel** that follows a moving thing takes 6 to 12 frames and blurs the whole frame.
- **Framing:** sizes alternate (an object very close, then people, then a wide). In close shots the hero's head is
  30 to 60 % of the frame's width.

## 3. The rules

1. **Contact chain.** Every contact the voice or the picture shows gets all five parts:
   - anticipation, 2 to 4 frames (a wind-up, a lean);
   - the hit frame: a star and a growing ring at the contact point;
   - debris: dust puffs, chips or sparks that fit the material (table below);
   - follow-through: a wobble, a recoil or a squash of the thing that is hit. The camera does not kick (the NOKICK
     gate); give the camera key `punch: true` instead;
   - residue that stays: a crack, a dent, the stuck object, lingering smoke.
2. **Nothing moves without a trace.** Feet, hooves and wheels on dirt raise a puff at every step or turn. Fast
   things leave a puff trail or streaks. Engines puff exhaust. Breath steams in the cold. Flying things draw their
   path.
3. **Residue is continuity.** What a hit leaves stays in every later shot of that place: the crack, the dust on the
   coat, the hat on the wrong head. Keep it in the video's shared state (a file such as `cues.ts` in
   `src/videos/21_upside_down_cannon`), not in one shot.
4. **Ride, don't cut.** When the story goes from A to B and something moves from A to B (a thrown thing, a rolling
   thing, a rope, a pointing arm, a look), the camera follows that thing and lands on B. A hard cut is for a shock.
   A change of place with nothing to ride is hidden in a whip (`jump` on the whip key, see
   `45_SZ_LOOK_SWITCH.md`). Aim for at most one hard cut every 4 s.
5. **A new framing every 0.5 to 1.2 s,** never the same size twice in a row. No framing holds longer than 2 s.
6. **Fill the frame.**
   - In anything closer than a wide, the subject is at least half the frame's height.
   - In a wide, the camera is at knee height (pitch 0 to 8 degrees) so the far layer fills the top. The ground is
     at most a third of the frame, and it is dressed (22).
   - Use a crane view (pitch over 20 degrees) only when the ground itself is the subject: a queue, a crack, a row
     of cars.
   - Every second shot has a foreground thing cut by the frame edge.
7. **Detail in three sizes.** Every hero prop and every big set piece has a big shape, middle parts and small parts
   (nails, rings, buckets, handles, straps). A crowd of things is one model repeated into the depth, with one big
   emblem or colour that reads from far away.
8. **Faces change on the beat.** No face keeps one expression for more than 1.5 s on screen. Every hit gets a
   reaction from everyone who can see it, within 6 frames. Hits squash and stretch the body they land on.
9. **Light events.** A big hit flashes the frame for 2 to 5 frames (`FLASHES` in the video's `takes.ts`). Fire,
   sparks and lamps light the ground near them. Keep the colour script of `19_LIGHT_V10.md`.
10. **The effect is on the word.** The hit frame lands on the action word, within 2 frames.

### Which effect for which contact

| Contact | Hit frame | Debris | Residue |
|---|---|---|---|
| Foot, hoof, wheel on dirt or gravel | none | `StepDust`: one tan puff per step | a short dust trail |
| A heavy thing lands or stamps | `Impact` ring | `Puff` x 2-3, `Chips` of the ground | `Cracks` on hard ground |
| A hard thing hits wood | `Impact` star + ring | `Chips` (wood colour) | the thing stays stuck, or a dent |
| Metal on metal, a flint, a fuse | `Impact` star | `Sparks` | a glow pool |
| A slap, a punch, a kick | a frame flash + `Impact` | `Puff` where the victim lands | `Stars` round the head |
| A camera flash, a gun | a frame flash | `Puff` (flash powder smoke), `Sparks` | smoke that lingers |
| An engine running | none | `Exhaust`: dark puffs from the pipe | none |
| A fast pass close by | none | `StepDust` trail | settling dust |
| Cold air | none | a small `Puff` at the mouth or nostril | none |
| A surprise | `Impact` star by the head | none | none |

## 4. The kit's pieces (`src/engine/fx/fx.tsx`)

All are pure functions of the voice clock and a seed, so stills, renders and the flicker gate agree. Place them in
the video's `SetAfter` (it gets the camera position, for the pieces that face the camera).

| Piece | What it draws | Main props |
|---|---|---|
| `Puff` | one burst of soft cloud balls with no ink line that pop, swell and fade (about 0.7 s); `alpha` sets the density | `p`, `age`, `n`, `size`, `col`, `dir`, `seed` |
| `StepDust` | a puff at every step along a moving thing's path | `at(t)`, `t`, `from`, `to`, `every`, `size` |
| `Impact` | a star and a growing ring that face the camera (about 0.35 s) | `p`, `age`, `cam`, `size`, `col`, `ring` |
| `Chips` | bits that fly out, spin and fall | `p`, `age`, `n`, `col`, `speed`, `floor` |
| `Sparks` | a fan of bright streaks (about 0.4 s) | `p`, `age`, `n`, `dir`, `col` |
| `Cracks` | jagged cracks on the ground that grow and stay | `p`, `k`, `r`, `seed` |
| `Stars` | stars circling a dazed head | `p`, `age`, `cam`, `dur` |
| `Exhaust` | dark puffs from a running engine's pipe | `at(t)`, `t`, `from`, `to` |
| `Birds` | a few birds crossing the sky, each on its own phase | `area`, `t`, `n`, `seed` |
| `ChimneySmoke` | slow puffs rising from a chimney | `p`, `t`, `seed` |
| `Snowfall` | flakes falling through a box around the action | `centre`, `t`, `n` |

`age` is seconds since the effect's moment: `t - T('shot', 'word')`. A piece draws nothing before 0 or after its
life, so it can stay mounted.

### Staging lessons

- **A 9:16 frame holds things in depth, not side by side.** A car, a rope and two horses in a row are 6 m wide.
  Seen from the side they are a strip across the middle with bare ground below. Stand ahead of the nearest thing
  and look back along the line (yaw 65 to 80, pitch 12 to 16). Anchor the key on one compact prop at the near end
  (`'prop:<name>'`, size `FS`), not on the whole group: a deep group box puts the camera inside its nearest member.
- **Frame a row of people along the row** (yaw 35 to 55, group `CU`): four faces stacked in depth, not four small
  figures across a street.
- **Ride the moving thing.** A car passing a horse is a key on the car's driver from behind his shoulder (`MS`),
  then a cut to the horse it spooked. A car that crosses between the lens and the subject fills the frame with its
  driver's head (the FGBLOCK gate).
- **Dust and smoke are soft.** Inked, shaded balls read as eggs on the road and boulders in front of a face. A cloud
  over a person stays below the chin (`alpha` about 0.4).
- **A hit mark near the lens is small.** `Impact` is sized in metres: 0.2 with `ring={false}` for a contact within
  3 m of the camera, 0.4 to 0.5 only for one seen from far.
- **A fast move keeps its speed in the world.** A prop box does not move, so a key on a prop of a rolling car is
  right for one moment only. Key on a person riding it, or keep the thing at walking speed while the camera is on
  its prop.
- **A hold orbits.** Every second in which the camera only pushes in is a calm second. Set `CAMERA.arcDrift` to 10
  and give each hold over 1.5 s its own `arc` (10 to 14 degrees) and a `push` of 1.08 to 1.10, so the background
  slides behind the subject. A wide that opens a place is a ride (`dur` 3 s or more toward the subject), not a held
  wide. With `leadFrac` 0.47 a travel runs from `at - 0.47 * dur` to `at + 0.53 * dur`: time `at` from that.
- **A painted backdrop is unlit.** `MOOD` darkens lit things only, so a dusk sky stays bright and the render's mood
  range fails. A night beat needs a night backdrop (for example `AlpBackdrop sky="night"`).
- **Seconds and frames.** `T(shot, word)` is in seconds and `W(shot, word)` is in frames (both in
  `src/engine/core/clock.ts`). Camera keys take seconds.

## 5. How to plan it

In the script file's richness plan (22), add one line per beat:

```
Contacts: hooves on gravel (StepDust, whole beat) | rope snaps taut on "pull" (Impact + Puff at the knot, car jerks)
Ride: along the rope from the horses to the bumper on "pull"
```

Then, for every beat:

1. List what touches what. Give each contact its chain from the table.
2. Find the thing that moves toward the next subject, and ride it.
3. Check the sizes alternate and nothing holds over 2 s.
4. Put the residue in the video's shared state (rule 3).

## 6. The check

- `.venv/bin/python tools/check_motion.py out/<video>_<label>.mp4` prints the picture change per frame.
  `./ricks render` also runs it at the end. Targets for a render: median change at least 8 grey levels, calm frames
  (change under 2.5) at most 12 %. It is a measure, not a gate: a slow sad beat may be calm on purpose.
- By eye, on the contact sheets:
  - [ ] every contact has its hit frame, debris and residue;
  - [ ] every step, wheel and engine leaves a trace;
  - [ ] the residue is still there in later shots of the place;
  - [ ] no framing holds over 2 s, and no two in a row are the same size;
  - [ ] the ground is under a third of every wide, and the subject is at least half the height of every other shot;
  - [ ] no face holds one expression over 1.5 s.
