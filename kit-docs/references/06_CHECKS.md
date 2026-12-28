# Checks: run with code, on every frame, before every render

`./ricks check <video>` runs the typecheck and then every gate in `src/engine/check/gates.ts` (with `check_logic.ts`,
`check_framing.ts`, `check_shake.ts`, `process.ts` and `bounce.ts`). It must end `GATES: PASS hard=0`.

## Logic and framing (hard gates)

| Gate | Fails when |
|---|---|
| `LOGIC` | a person walks into or through another person, a car, a building, street furniture or a table, or a car goes through a car. The boxes come from `LOGIC_SOLIDS` in the video's `solids.ts` |
| `FLOOR` | a person, cart or car is more than 2 cm off the floor; a basket sinks into it; a moving or held prop goes more than 2 cm into the ground |
| `CAMIN` | the camera is inside set geometry, a car or a cart, under the floor, or within 0.6 m of a moving prop |
| `CAMFACE` | the camera is closer than 0.5 m to a head in view |
| `CROP` | the subject's face is cut by the frame edge (a key marked `ecu` is exempt) |
| `OCCL` | the subject is hidden behind the set, a car or a person for 5 frames or more |
| `FGBLOCK` | someone in the foreground covers the subject |
| `SHAKE` | the framed point reverses direction twice or more within 1 s and comes back more than 6 px. Kicks and whips are excused. See `11_MOTIVATED_CAMERA_AND_PROPS.md` section 2 |
| `TAKES` | a take never gets on screen because the next take starts at or before it (a word cue is wrong) |
| `HELD` | a held line (an axe handle, a paddle stick) crosses its holder's head, or the grip hand sits against the head |

Hard only for a video that exports `CAMERA` from `takes.ts` (a warning otherwise):

| Gate | Fails when |
|---|---|
| `CROPMV` | during a move, a face the move travels to sits across the frame edge for 6 frames or more, or a face fills the frame because the camera passes too close |
| `PACE` | three picture changes in a row span less than 2.0 s. A picture change is a cut, a dissolve, or a travel to a new subject that takes under 1.0 s or is a `pullpush` or a `whip`. A travel of 1.0 s or more stays one picture |
| `CUE` | a word cue `T(shot, word)` names a word the shot says more than once. Write `T(shot, word, n)` |

Hard only for a video whose `look.ts` exports `INTERIOR_AT` (the template does):

| Gate | Fails when |
|---|---|
| `SCRIPT` | the light changes temperature fewer than twice, or shows fewer than two kinds of light. See `19_LIGHT_V10.md` |

Hard only for a video with `rules.json` (every video made by `./ricks new`). See `32_PROCESS_RULES_AND_CHECKS.md` and
`44_LEARNINGS_FROM_VIDEO_23.md`:

| Gate | Fails when |
|---|---|
| `STILL` | a visible person holds perfectly still for more than 12 frames |
| `NOVELTY` | more than 2.5 s pass with nothing new (a cut, a travel, an act, an effect, a gag) |
| `THREEBEAT` | a gesture is not keyed with `seq3` (anticipation, action, settle) |
| `BOUNCE` | a person's body goes up and down faster than once a second |
| `WHIPLEN` | a whip key does not travel 12 to 25 frames |
| `NOKICK` | the camera kicks. The thing that is hit shakes, not the camera |

### What a video gives the gates
Optional exports from the video's `solids.ts`, read by `gates.ts`:
- `PROP_BOXES(frame, pts)`: one box for every prop that moves or is carried (a coat changing hands, an engine, a cart
  load). Place each box with the same function the set uses to draw the prop, so the check sees what renders.
- `HELD_LINES(frame, pts)`: one line for every long held prop, from the same function that draws it. The head oval is
  1.08 x the head and the line is tested at 24 points.
- `FLOOR_AT(x, z, frame)`: the ground height, for a raised road or a platform. Without it the floor is flat at 0.
- `GATE_WAIVERS`: `{key, kind, why}`. A waiver needs a written reason the human accepted.

## Framing (warnings)
Printed, never blocking: `EDGE`, `EDGEMV`, `OFFC` (subject off-centre), `SIZE`, `HANDS`, `FEET`, `HEADROOM`, `CAPT`
(a face under the caption), `SIGN`, `MISS`, and:
- `SMALL`: the biggest face is under 15 % of the frame width for more than 1.5 s. The `FACES` line reports the
  median (target at least 30 %).
- `FRAME0`: the first picture is wider than MCU and the biggest face is under 25 % of the width.
- `HERO`: no prop at CU or ECU in the first 3 s.
- `DISSWORD`: a dissolve more than 0.2 s from the start of a spoken word.

## Look (run after any set, ink, shadow, material or camera change)

| Command | Checks | Fails when |
|---|---|---|
| `./ricks flicker <video> [frames]` | lines and shadow edges that flicker while the camera moves, on 20-frame windows against a converged render with no shadows | a window is more than +10 % over the reference, or has a flicker spot |
| `./ricks stills <video> [frames]` | Full-light stills early and late in every shot, a contact sheet `out/<video>_stills/sheet.jpg`, then the light check | see `./ricks light` |
| `./ricks light <video> [label]` | the stills, or the render `out/<video>_<label>.mp4` | `BG` above 0.53 (aim 0.45): walls behind heads too light. `DEPTH` under 4.5: too little blur behind the speakers. `COOL` under 0.12: warm shadows. `BUSY` above 3.2 %: too many hues; calm the set to two or three colour fields. On a render also `SCRIPT`: no cool stretch, no warm stretch or no mood range |
| `./ricks walls <video> [frames]` | blur-free stills (exp `dof=0`) in `out/<video>_walls` | `BAREWALL`: one flat blank area of wall or ceiling (not sky) covers more than 15 % of the frame. Dress it (`10_LOOK_V7_ROOMS.md` section 9) until `WALLS: PASS`. With a label it checks a render and only warns, because lens blur hides dressing |
| `./ricks surfaces <video> [frames]` | blur-free stills three ways (as is, exp `inkhero`, exp `nocontact`) | `SETINK`: ink line on the set over 0.5 % of the frame (props marked `userData.inkHero` do not count). `GROUNDMARK`: ground pattern louder than 0.80. `GROUNDRIM`: more than 3 small dark rings per 100,000 ground pixels. `GROUNDED`: contact shade under 1.5 % of the lower frame. See `25_SURFACES_AND_OUTLINES.md` section 10 |
| `./ricks blank <video> [label]` | stills or a render every 0.5 s | `BLANK`: a frame with almost no detail (the camera inside an empty wall) |
| `./ricks lookalike <video> <label>` | one frame a second of a render | two seconds in a row look alike (SSIM over 0.70) |

To find the cause of a flicker, render the checked frames with one thing off:
`./ricks flicker <video> --exp=nosmap <frame>` (or `nocontact`, `ao=0`). The switch that makes the window pass is
the cause.

By eye on the stills: two faces in one plane (shelf fronts, counter tops), signs whose words run past their surface,
shelves filled with one generic shape.

## Rule
No render while a hard gate fails. A waiver only with a written reason the human accepted.
