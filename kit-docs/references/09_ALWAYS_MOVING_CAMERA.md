# The always-moving camera

The camera in the reference Shorts never parks. This page gives the numbers to aim for, how to write takes that hit
them, and the `CAMERA` settings that make the engine do it. It builds on `03_CAMERA_GRAMMAR.md`. Every move still
needs a reason: `11_MOTIVATED_CAMERA_AND_PROPS.md`.

## 1. How camera speed is measured
- **Camera speed** = the shift of the frame centre plus |zoom - 1| x half the frame height, in % of the frame width
  per second, smoothed with a 5-frame median.
- **Moving** is faster than 10 %/s, **drift** faster than 2 %/s, **fast** faster than 60 %/s.
- A **move** is a run of moving frames at least 0.2 s long.
- It is a 2D measure of a 3D camera: parallax and things that move in the picture (trains, waves) raise it a little.

The kit measures this from the takes alone, with no render (section 5, "Dry run").

## 2. The numbers in the reference Shorts

| Measure | Reference range |
|---|---|
| camera moving (over 10 %/s) | 70 to 88 % of frames |
| median camera speed | 22 to 49 %/s |
| speed at the 25th percentile | 8 to 17 %/s |
| slow stretches (under 10 %/s) longer than 1 s | 1 to 7 per video |
| longest slow stretch | 1.3 to 2.6 s |
| distinct moves per 10 s | 4 to 5 |
| median move length | 1.3 to 1.4 s |
| median hold between moves | 0.2 to 0.5 s |
| where the speed peaks in a move | 40 to 55 % of the way through |
| moves on two axes at once | 20 to 57 % |
| moves with more than 2 degrees of roll | 40 to 74 % |
| zoom travel (push plus pull) | 32 to 47 %/s |
| hard cuts | 0 to 1 per video |
| dissolves of 3 to 6 frames | 9 to 18 per video |
| camera already moving 0.2 s after an edit | most edits |

Move types: push-in 49 %, pull-back 22 %, pan, truck or arc 19 %, tilt or crane 10 %.

What the numbers say:
- **The camera never parks.** Even the holds creep.
- **Moves are journeys, not snaps.** They last over a second and peak in the middle. A 0.4 s move that peaks in its
  first quarter reads as "still, jerk, still".
- **The camera breathes.** Push and pull swap every 2 to 3 s; sizes jump from a face to a wide shot inside one take.
- **Roll is part of the energy.** About half the moves change the Dutch angle, and level it again later.
- **Scenes change without bare cuts.** Edits are short dissolves placed during a move, so the new shot opens moving.

## 3. What the camera does, frame by frame
1. **One take, five subjects, no stop.** Open on a low full shot. A fast push-in with a 15 to 20 degree roll lands on
   the face and the thing the voice names. Creep for a second. A fast pull-back levels the roll and reveals a second
   person. An arc swings the background in while the camera pushes to MCU for the reaction, then pulls and arcs the
   other way to an over-the-shoulder two-shot. The speed goes fast, slow, fast for 7 s and never reaches zero.
2. **Travel with the characters, then fly through a door.** The shot opens already moving. The camera trucks beside
   two people as they walk, with desks sliding past close to the lens. One opens a door and the camera pushes through
   it into the next room, then eases out for a second onto the thing the voice names.
3. **Keep slow parts alive with world motion.** Whip off one subject, push toward a far one, dissolve. Where the
   camera creeps at under 20 %/s, something big in the picture is moving: waves, a crowd, lightning.

## 4. Why a camera sits still
Without `CAMERA` the engine keeps its first defaults, and they park the camera:
- **Holds barely creep.** A hold grows the framing by `(push - 1) x CREEP`, capped at 20 %. A push of 1.03 to 1.05
  over 2 to 3 s gives only 3 to 6 %/s.
- **Moves are too short.** The default travel is 0.8 s.
- **Too many takes.** Every take is a hard cut and opens on a near-still `settle` push.
- **Roll, crane and fov go unused.** The keys have `roll`, `roll1`, `crane` and `fov1`.

## 5. Targets, and how to hit them

| Measure | Target |
|---|---|
| moving (over 10 %/s) | at least 70 % of frames |
| median speed | at least 20 %/s |
| slow stretch (under 10 %/s) | none longer than 1.5 s, unless the picture itself moves |
| median move length | 1.0 to 1.5 s |
| speed peak in the move | 40 to 55 % of the way through, with a longer ease-out than ease-in |
| moves per 10 s | 4 to 5 (about one every 2.2 s, landing on the narration word) |
| push and pull | swap about every 2 to 3 s; push-in about half of the moves, pull-back about a fifth |
| roll | at least 1 move in 3 changes the Dutch angle by 5 to 20 degrees, and levels again later |
| hard cuts | at most 1 per 20 s; everything else is travel inside a take, a fly-through, a whip or a dissolve |

How to write takes:
- **Fewer, longer takes.** Merge beats that share a set into one take with 3 to 5 keys about 2 s apart. Change take
  only where the place changes.
- **Every key travels.** `dur` 1.0 to 1.4 and `lead` about 0.45 x `dur`, so the speed peak lands on the word. Pick
  `move` from `arc`, `pullpush` and `dolly`. Use `pan` and `whip` only to switch subjects fast.
- **Holds keep drifting.** A held key's `push` of 1.06 to 1.07 is enough with the settings below; higher values merge
  the moves into one long slide. Add an `arc` of 8 to 15 degrees or a `crane` so the creep has a sideways part.
- **Breathe in and out.** Alternate sizes (CU, then MS or FS, then MCU, then WS). Do not push twice in a row on the
  same subject.
- **Dutch angles.** On a reaction or punch key set `roll` 8 to 15 and level it on the next key.
- **Scene to scene.** End the take mid-move (a whip, or a push into a door, a window or an object) and start the next
  one already moving.
- **When the camera must be slow,** keep a big thing moving in the frame: a walker, a crowd, falling papers.
- **After a cut,** the first key of the take needs `smooth: 0`. Otherwise its first frame is averaged with the faster
  push that follows and comes out tighter than solved, which can push a face past the frame edge (`CROP`).

### The `CAMERA` settings
A video turns them on by exporting `CAMERA` from its `takes.ts`. The template already does:

```ts
import {type CamStyle} from '../../engine/camera/takes_api';
export const CAMERA: CamStyle = {creepCap: 0.4, arcDrift: 5, dur: 1.15, leadFrac: 0.47, holdEase: 'lin', settle: [0.14, 0.9],
  rollAnim: true, movePow: 1.0, settleEase: 'glide', dissolve: 6, whipDur: 0.6};
```

| Field | What it does | Without `CAMERA` |
|---|---|---|
| `creepCap` | the most a hold may grow the framing | 0.2 |
| `arcDrift` | sideways drift in degrees over a hold | 5 |
| `dur` | default travel time of a key, in seconds | 0.8 |
| `leadFrac` | the travel starts `leadFrac x dur` before the word, so the speed peak lands on it | a fixed 0.15 s |
| `holdEase` | easing of the hold creep; `'lin'` keeps it moving at the ends | in-out |
| `settle` | `[amount, seconds]` of the opening push of a take | [0.06, 0.45] |
| `rollAnim` | roll travels from the last key's roll to the new one, and from `roll` to `roll1` over the hold | roll steps |
| `movePow` | travel easing is smoothstep(u^movePow); 1.0 puts the speed peak about half way | 0.8 (peak about a third in) |
| `settleEase` | `'glide'`: the opening push starts at half speed and peaks half way | `'out'`: fastest on frame 1 |
| `dissolve` | a cross-dissolve of this many frames centred on every take start; a take with `hard: true` still cuts | 0 (hard cuts) |
| `whipDur` | default length of a whip key in seconds; the `WHIPLEN` gate wants 12 to 25 frames | 0.3 |

Exporting `CAMERA` also makes the `CROPMV`, `PACE` and `CUE` gates hard (`06_CHECKS.md`).

A dissolve draws a second 3D picture over the main one for those frames (`dissolveAt` in `camera.ts`, the `Scene`
layer in `render/Video.tsx`). Both pictures keep moving through the blend. In a new video a change of time or place
is hidden in a whip instead: see `44_LEARNINGS_FROM_VIDEO_23.md` E2 and `45_SZ_LOOK_SWITCH.md`.

### Dry run (no render, about 2 s)
`VIDEO=<video> npx tsx --tsconfig src/videos/<video>/tsconfig.json src/engine/check/camspeed.ts [--frames]`

It projects a grid of points through each frame's camera and prints every measure above next to its target. Read the
"speed peak inside planned travels" line, not "median speed-peak position": the first measures each planned travel
alone and is the reliable one. `--frames` also prints the speed of every frame as JSON.

### Mid-move framing gates (`check_framing.ts`)
- `CROPMV` (hard with `CAMERA`): someone the move travels to has a face parked across the frame edge (moving under
  2 % of the width a frame) for 6 frames or more; or a face grows past the size of the framing the move leaves or
  reaches, which means the camera passes too close.
- `EDGEMV` (warning): the same parked face for the take's other people, who leave or pass through the shot.

A face that slides out of a group shot while the camera pushes in is normal and is not flagged.

## 6. First test
(Retired.) One finding stays: the dry run reads about 8 points higher than a render for the share of moving frames.

## 7. Staging lessons from the second test
- A camera that stands among a group drags a face past the lens when it travels out. Split that beat into its own
  take, joined by a dissolve.
- Frame a person and a prop together from the prop's side. A tight shot of the prop alone can put the camera beside
  someone's head.
- A key that pulls back to two subjects far apart leaves one small in an empty wall. Frame one of them, with the
  other thing behind.
- A key with someone at the frame edge gets no push creep, or the creep pushes them off the edge.

## 8. Every move needs a reason
Keep the camera moving as above, but every travel, roll and whip lands on a word or an action. Rules and the `SHAKE`
gate: `11_MOTIVATED_CAMERA_AND_PROPS.md`.
