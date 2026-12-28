# Camera

For the director and camera operator: whoever writes `src/videos/<video>/takes.ts`, picks framings, moves and whips,
and reads the camera gates. Base rules: [RULES_BASE](../RULES_BASE.md) B31-B41 and B63. Joins are covered from the
edit side in [09_EFFECTS_AND_EDIT](09_EFFECTS_AND_EDIT.md). Rule numbers are fixed: other documents point at them.

A key in `takes.ts` is `K(at, subject, size, az, el, fov, {options})`: `az` is the camera's direction round the
subject and `el` its height angle, in degrees. Sizes are `ECU CU MCU MS FS WS EWS`. The types and every option are in
`src/engine/camera/takes_api.ts`; `src/videos/_template/takes.ts` is the starting point.

## A. The camera is always moving, for a reason

1. **The camera never parks: a hold creeps or orbits.** Targets: moving over 10 %/s on at least 70 % of frames,
   median speed at least 20 %/s, no slow stretch over 1.5 s unless the picture itself moves. Why: a parked camera
   with hard cuts feels like a slideshow. Check: rule 43. ([09](../references/09_ALWAYS_MOVING_CAMERA.md), B34)
2. **Every travel and roll has a reason and lands on a word or an action.** A travel goes to what the voice names or
   to who speaks or reacts; a roll comes on a reaction or a turn. With nothing to land on, hold with the creep. Write
   the reason in the take's `why`. See rule 59; hits are rule 61.
   ([11](../references/11_MOTIVATED_CAMERA_AND_PROPS.md), B33)
3. **A move takes at least 16 frames and turns at most 2 degrees a frame.** Why: faster reads as "the camera moved
   too fast". (B34)
4. **Moves ease.** Speed peaks 40-55 % of the way through, with a longer ease-out. Median move 1.0-1.5 s; 4-5 moves
   per 10 s, each landing on its narration word. In `CAMERA` set `dur` 1.0-1.4 and `leadFrac` about 0.45.
5. **Push-in is the default move (about half); pull-back is a reveal (about a fifth).** Push and pull swap every
   2-3 s. Never push twice in a row on the same subject. ([03](../references/03_CAMERA_GRAMMAR.md))
6. **A hold orbits.** Set `CAMERA.arcDrift` to 10 and give each hold over 1.5 s its own `arc` of 10-14 degrees and a
   `push` of 1.08-1.10. A creep alone is not a move: add whips and short shots too.
   ([23](../references/23_CONTACT_EFFECTS_AND_RIDING_CAMERA.md))
7. **Dutch roll:** on reaction or punch keys set `roll` 8-15 degrees and level it on the next key. Use it on at least
   1 move in 3.
8. **The `CAMERA` knobs are per video:** export `CAMERA: CamStyle` from `takes.ts` (the template has it). On a short
   hold a `push` of 1.06-1.07 is enough; more merges two moves into one slide. The first key after a cut needs
   `smooth: 0`.
9. **When the camera must be slow, keep something big moving in the frame** (walkers, a crowd, papers, water).

## B. Ride, don't cut

10. **When something moves from A to B, the camera travels with it.** A change of time or place is a whip (rule 60).
    Any other cut sits in the breath 1-10 frames before a line. (B39)
11. **Ride a moving thing by keying on a person riding it** (the driver from behind the shoulder, `MS`), or keep it
    at walking speed while the camera is on its prop box. Why: a prop box does not move, so a key on a rolling car is
    right for one moment only.
12. **At least one ride-along when the story has a vehicle, and one fly-through linking two places with no cut.**
    ([22](../references/22_VISUAL_RICHNESS.md))
13. **Ride the thrown thing.** In video 21 the apple core carries the camera back to the dock, the whole port
    behind it ([V3](../../src/videos/21_upside_down_cannon/RULES.md)).
14. **Follow a moving thing instead of cutting to each word.** At most one cut per run of sentences about one action.
15. **A moving prop never reaches the camera.** The user stands on the camera side of its path.
16. **Show a list of things in one travelling take.** Each travel to a new subject takes at least 1.0 s. Never use
    `pullpush` to reveal a new subject. Check: `PACE`.
17. **A word that needs a very different view gets a cut, not a long orbit;** a reaction right after a close prop
    shot cuts to the face. Why: a 100-degree swing passes through faces. See rules 59 and 60.

## C. Framing and shot sizes

18. **A new framing every 0.5-1.2 s, reached by a move inside a scene** (rule 59), never the same size twice in a
    row, none held over 2 s. At least a third of the shots run under 1 s; a 9-15 frame reaction or insert follows
    every big line. (B35)
19. **One framing of one person at most twice a video.**
20. **With a speaking or reacting person, people fill at least half the frame's height;** groups overlap in depth;
    no face is hidden or cut. (B36)
21. **Faces big.** The `FACES` line of `./ricks check` shows a median of at least 30 % of the width. The hero's
    head is at least 30 % in close-ups, about 60 % on the punch, and at least 50 % in a climax face ECU. Check: `SMALL`.
22. **Wides at knee height (`el` 0-8), bare ground at most 30 % of the frame.** Go above 20 degrees only when the
    ground is the subject. (B37)
23. **A 9:16 frame holds things in depth, not side by side.** Stand ahead of the nearest thing and look back along
    the line (`az` 65-80, `el` 12-16); anchor on one compact prop at the near end.
24. **Every second shot has a foreground thing cut by the frame edge,** never between the lens and a speaking face.
    Check: `FGBLOCK`. (B37)
25. **Each video has one top-down shot, one tilted shot (15-20 degrees), one face ECU and one view from inside or
    behind a prop.** (B38)
26. **Show the world from every side:** reverse angles whose background shows the whole place
    ([V2](../../src/videos/21_upside_down_cannon/RULES.md)).
27. **Eye-catching:** every shot pushes hard to a close-up or pulls far out, at least a 2x change in framing size
    within a shot or ride ([V1](../../src/videos/21_upside_down_cannon/RULES.md)).
28. **Small props:** frame a small prop with a person (`['prop:drawer', 'goldman']`, `'MS'`) or alone at `'WS'`,
    never a tiny prop alone at `'MS'`. Register each prop in `PROPS`; a set prop's subject is `'prop:name'` (a bare
    name is read as a person). Why: the next travel passes through a face or into the set. Check: `CROPMV`, `CAMIN`.
29. **Never put the camera among people for a tight prop shot.** Why: a face drags past the lens.
30. **A close-up of a vehicle part is a fixed point: stop the vehicle for that beat.**

## D. Frame 0, the odd object, the last shot

31. **Frame 0 is the act already under way:** the main face about a third of the width, the danger in the same
    picture and sharp (`dof` about 6). The subject at least doubles in size in the first 15 frames; the first hit
    lands by frame 25. See rule 57. Check: `FRAME0`. (B31)
32. **The odd object gets a CU or ECU whip push on its word in the first 1-2 s** (`ecu: true`; keep strong blur for
    this push, not for frame 0). Check: `HERO`. (B32)
33. **The last shot lands on frame 0's framing where the story allows.** Why: a loop that drifts to another angle
    does not close. (B41)

## E. Whips, hits and bounces

34. **A whip pans off in the direction of travel and on from the same side,** routed up and over, never through a
    hull or a house. Its length and speed are rule 60.
35. (Replaced by rule 61.)
36. **Never half-follow a bounce:** set `track: 32` on the key so the camera stays steady. No kick on the landings
    (rule 61). Check: `SHAKE`.
37. **`track: 40` on keys that follow a walker or runner; `track: 20` for people who stand.** Why: a chase flickers
    at 20 and passes at 40.

## F. Lens blur

38. **Every face and every wide is sharp.** Blur behind people is at most 6 px at MS and 8 px at CU (at 1080 wide);
    DEPTH at most 12. Check: `./ricks light`. (B48, [04_LIGHTING](04_LIGHTING.md) rule 33)
39. **A whip inside one place gets no added blur,** or at most 2-3 px on the middle frame. A whip that hides a
    change of time or place is blurred (rule 60).
40. **Blur only behind a close-up.** The subject is never out of focus during a travel.

## G. Planning and tools

41. **Write the shot list before the camera work:** who stands where, the word each move lands on, where the camera
    travels instead of cutting. ([01](../references/01_WORKFLOW.md), [05](../references/05_AGENT_TEAM.md))
42. **Cue keys on words.** In `takes.ts`, `T(shot, word)` gives the word's time in seconds; in `stage.ts`,
    `w(shot, word)` gives frames. A travel starts `lead` seconds before its key's `at` (by default
    `CAMERA.leadFrac` x `dur`), so its speed peak lands on the word.
43. **Dry-run the camera:** `npx tsx --tsconfig src/videos/<video>/tsconfig.json src/engine/check/camspeed.ts`
    (about 2 s, no render). It prints each number of rule 1 and rule 4 beside its target; trust its "speed peak
    inside planned travels" line.
44. **Camera gates** (`./ricks check <video>`): `CAMIN`, `CAMFACE`, `CROP`, `CROPMV`, `OCCL`, `SHAKE`, `FGBLOCK`,
    `TAKES`, `PACE`, `CUE`, `WHIPLEN`, `NOKICK`; warnings `EDGEMV`, `SMALL`, `FRAME0`, `HERO`, `DISSWORD`. What each
    tests: [11_CHECKS_AND_CRITICS](11_CHECKS_AND_CRITICS.md) and [06](../references/06_CHECKS.md).

## H. Holds, whips and landings

From rebuilding one fast, bright, comic Short shot for shot
([37](../references/37_LEARNINGS_FROM_A_REBUILD_STUDY.md)). Numbers measured on one reference are re-measured
for the next.

45. **Holds breathe** (a slow push, drift or float toward what the line is about) **unless stillness is the beat**
    (the calm before a hit, a deadpan). The plan names which kind each hold is, and people stay alive inside a still
    frame. Why: a locked frame in a lively Short reads as a freeze. (37 A2.2, B63)
46. **A whip is a journey.** Step through it frame by frame: every middle frame shows something nameable, and the
    speed rises then falls. Why: a one-frame jump reads as a cut; a whip across nothing reads as lost. (37 A2.3)
47. **Land in the composition:** the first sharp frame after a move works as a still. Why: a whip that lands and
    then re-frames looks like a correction. (37 A2.4)
48. **The payoff frame is the biggest in its shot.** Not when the gag is a reveal of scale. (37 A1.4)
49. **Keep the horizon or wall line low on 9:16 standing shots** (around or below a third of the height). Not for
    top-down or high-angle story shots. Why: a high horizon spends the frame on floor and squeezes faces. (37 A2.5)
50. **Arrive wide enough to say where we are, then go in.** Why: a new place opened on a close-up disorients.
51. **The lens never enters a thing.** Sample the camera path every frame for near objects. Why: a camera inside a
    barrel, a head or a mast gives black frames. Check: `CAMIN`, `CAMFACE`. (37 A2.8)
52. **A foreground object near the lens only when the story names it,** darker and softer than the subject. (37 A2.9)

## I. Reveals and time jumps

53. **The biggest reveal is never the calmest shot.** A twist gets a push, an orbit or a whip into it, not a
    dissolve and a slow drift. (B65)
54. **A time jump leaves from and lands on the hero object,** into a new place with new light, so "decades later"
    is seen, not only said. The join is a whip (rule 60).

## J. One move per scene, whips, no shake

Detail and checks: [44](../references/44_LEARNINGS_FROM_VIDEO_23.md) sections A, C, E and F. The whip and punch
code runs when the video's `look.ts` has `export const SZ = true;` (the template has it;
[45](../references/45_SZ_LOOK_SWITCH.md)).

55. **The first shot shows the act of line 1:** one person changing a good thing with their own hands. Not its
    result, and not a wide of the place. (44 A1)
56. **The rival arrives in one camera move,** with the ordinary, shinier machine in the same move. (44 A3)
57. **The opening is a hands-on act, under way on frame 0 and finished in under three seconds.** The tool is on the
    part on frame 0 and the act is done by about frame 80. The worker is 0.4-0.6 of the frame's height with the part
    beside his hands. The camera moves once the act is done, to show the result. Check: `FRAME0`. (44 C1)
58. **One hero machine reads as one.** Nothing in the frame may look like a second copy of the hero object while
    the camera travels. (44 C6)
59. **Inside a scene the camera is one continuous move that goes to each named thing on its word and comes back**
    (a push to the wheels on "four wheels", a pull to the two men on "two men"). A long sentence is one move, not
    several pictures. Check: `CUE`. (44 E1)
60. **A change of time or place is hidden in a blurred whip, never a bare cut and never a white frame.** The whip
    runs 12-25 frames (18 by default: 3-5 frames up, a peak of at most 200 px a frame, the rest slowing). The place
    changes on the frame after the rise, and the landing is sharp only once the move has stopped. A post or wall
    passing the lens does the same job. In `takes.ts` give the whip key `jump: 1` (the camera turns right) or `-1`
    and keep both places in one take; `peak` sets its top speed. With the switch off, set `CAMERA.whipDur` to 0.6
    and start a new take marked `hard` on the whip. Check: `WHIPLEN`. (44 E2, B39)
61. **The thing shakes, never the camera.** A hit, a slam or a stuck engine moves the object and what stands on it.
    The camera answers with one fast eased move at most: `punch: true` on the key. Leave `KICKS` empty. Check:
    `NOKICK`, `SHAKE`. (44 E3, B25)
62. **The hero of a shot is the machine with its people in or on it** (35-55 % of the frame's height), people whole
    or hidden by the set, never cut at the shins. In the opening the lead is at least a third of the frame's height.
    Do not export `FRAMING` to make faces smaller. Check: `CROP`. (44 E4, B36)
63. **Motion blur on everything that moves:** each moving pixel smears along its own path by about half of what it
    travels in a frame (shutter 0.5). The tracked subject stays sharp; captions and labels are never blurred. It
    is made in the Blender set render with `SZ` on; never fake it with a round blur. Measure with
    `tools/check_sz.py`. (44 F1, B48)
