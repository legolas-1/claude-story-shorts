# Characters and acting

For whoever designs and animates the people: the cast look, faces and expressions, hats, poses, held props, the acts
and reactions that carry each line, and how big people are on screen. Base rules:
[RULES_BASE](../RULES_BASE.md) B22-B30, B36. Effects that follow an act are in
[09_EFFECTS_AND_EDIT](09_EFFECTS_AND_EDIT.md).

The kit has three ways to draw a person:

| Rig | Code | Use |
| --- | --- | --- |
| Base cast | `src/engine/chars`; `./ricks render` swaps in `src/engine/chars_full` | the default: `who: '<name>'` in `stage.ts` |
| Card cast | `src/engine/chars_card`, [42] | give a person a `card` look; video 21 does (`cast.ts`) |
| Stick rig | `src/engine/stick/rig.tsx` | opt-in full-body IK; the story draws it in `SetAfter` |

## A. The cast look

1. **Keep one cast: three.js heads, faces and expressions on the kit's bodies. A period story casts from its period
   kit** ([07 section E](07_SETS_AND_KITS.md)). B22
2. **White ball heads that stay white in every light** (`FACE` #fdf9f6, `toneMapped: false`); no nose; small,
   high-contrast features. Why: a head pops because the field behind it is darker, not because of shading. The card
   cast lights its heads as cream balls instead ([42]). [04]
3. **Shapes:** the head is an egg with a jaw, never a circle; each character has a shape signature; neighbours in a
   shot do not share a head family; at most 3 asymmetric cues; hats askew with pointed brim tips. [04]
4. **Bold face:** heavy round-ended brows (their angle carries the mood), deadpan lids, small off-level mouths. Under
   `CHAR_V14`, eyes are 1.3x and brows 1.5x. [10]
5. **Gaze:** faces are never dead-front. A resting 3/4 turn; look at the camera only while addressing the viewer. [04]
6. **`CHAR_V14 = true` in the video's `look.ts`** (exp `char14` / `nochar14`): the body is a 3D egg (`SackBody`)
   with the costume drawn per view; each arm is one smooth black tube never thinner than 5.5 px; small white mitten
   hands in four shapes; hats sit at 0.72-0.8 of the head radius so brows, eyes and some forehead always show. [30]
7. **Arms and hands stay out of the depth buffer.** Why: the ambient-occlusion pass draws a grey blob round a hand at
   the chin (exp `ao=0` shows it). [30]
8. (Built in: a disc behind each head card, `INK_OCCLUDER`, stops a 3D coat's outline showing through the face.)
9. **Costume colours:** muted, deep costumes for everyone but the hero (head to costume at least 5:1), one loud
   accent. A video's own rules can differ: V8 and V13 in
   [video 21's RULES.md](../../src/videos/21_upside_down_cannon/RULES.md) ask for simple bright colours, a different
   dress per role and one recognisable hat per role.
10. **One look per role;** vary a crowd with other looks. Never put the 1950s base cast in a period story.

## B. Size on screen

11. **With a speaking or reacting person, people fill at least half the frame height.** Groups overlap in depth with
    heads at different heights; never a row seen from far. B36
12. **Faces: median at least 30 % of the frame width.** The hero's head is at least 30 % in his close-ups; a climax
    reaction is at least 50 %. Soft check `SMALL`: the biggest face under 15 % for over 1.5 s. [10]
13. **Big faces on the punch (about 60 % of the width), and two-head dialogue with the listener reacting.**

## C. Nobody is a statue

14. **Nobody visible holds perfectly still over 12 frames:** a body changes pose at least every 20 frames, a face its
    expression at least every 30. Gate `STILL`. [32], B23
15. **Every gesture has three beats: a small move the other way, the action, a settle.** Key it with
    `seq3(lf, marks)` from `src/engine/core/beats.ts`: 18 frames, starting 4 frames before the mark. Gate
    `THREEBEAT`. [32], B24
16. **Animals keep ears, tails and eyes moving.** A rearing horse goes up in 4 frames, hangs 6, comes down in 4 and
    stamps.
17. **For full-body acting use the stick rig** (planted feet, pelvis, chest, look-at, glance, grip); its rules are in
    section G. [37]

## D. Acts and reactions

18. **Plan the act first; the effect follows.** Why: effects without the act that causes them and the face that
    answers do not read. B25
19. **Every line is a physical act; a speaker does something with a prop while talking.** B28
20. (Replaced by rule 56.)
21. **The world reacts:** everyone who can see a hit reacts within 6 frames; hits squash and stretch the body; a
    thrown or startled person leaves the ground. See rule 59. [23], B27
22. **The face fits the line on the frame its word is said.** Check every reaction shot for a face left over from the
    beat before. See rule 59.
23. **Act on the punch word, seen close:** brows held, mouth changing per syllable, eyes popping, the hero reacting
    behind.
24. **Every beat must read with the sound off.**
25. **Riders and carried things are children of the vehicle's group,** so they tilt and move with it. See rule 57. [22]
26. **Crowd poses loop with offsets of 3-10 frames and periods of 20-40 frames from the seed; 6-8 costume variants,
    3-4 expressions.** These loops are for arms, heads and props; the body's up-and-down follows rule 56. [22]

## E. Held props and staging

27. **Lift a held prop so its bottom clears the ground by about 10 cm, a little toward the camera.** Why: a hanging
    coat otherwise goes through the road. [11]
28. **A long tool at rest goes on the shoulder, blade behind and out, never across the face.** Pose it in the
    holder's own frame and give it a `HELD_LINES` entry in `solids.ts`. Gate `HELD`. [11]
29. **A card the voice is about is 0.6 m, with the user to its side.** [11]
30. **A person who reacts in the next key stands whole inside the current framing or fully out of it.** [11]
31. **Staging values:** `kneel: true` (set `p[1]` to the surface), riders turned about 20 degrees off the camera,
    drivers at `CAR_SEAT`, sitting hips (`sit`) at 0.5 m. [14], [15], [21]
32. **Characters change position only on cuts.** Keep a minimum distance from the lens to each card; a back-view
    card swaps in when the camera is behind a person.
33. **A sit must show the seat:** legs, contact and the thing sat on.

## F. Light on characters

34. **Heads stay the brightest thing near them;** the night tint on characters is only 0.15x. [19]
35. **Under `CHAR_V14` the head and body are lit like a ball from one side** (head lit to shade about 1.45). [30]
36. **Face shade is a soft warm grey or a light blue, never purple.** [08]
37. **Per-video example:** video 21's V14 takes shine off dresses and hats and keeps the face's lit-ball shine; its
    V11 puts an ink line on every costume detail, with weights varying by part.

## G. Acting with the whole body

38. **Every contact is reach, contact, give:** the hand arrives first, holds the prop for exactly the contact frames,
    and the body answers. A prop never moves without a hand and a body moving it. [37]
39. **Feet own the ground and hips carry the weight:** plant feet as world points and solve the hips from them
    (`footL` / `footR`, `hip`, `pelvis` in `src/engine/stick/rig.tsx`). Why: sliding feet and a tilting root look
    weightless. [37]
40. **The stick rig moves hands, legs, body and face almost like a real person:** leg IK with knees, hip and chest
    bends, `lookAt`, eyes that lead (`glance`), shrugs, grips from open hand to fist. Before blaming the rig, check
    the pose: usually its target is out of reach. [37]
41. **A group is individuals:** each person acts on their own beat, with one odd or late reaction. Why: three people
    moving as one read as one lifeless shape. [37]
42. **Effort shows in pulses:** a hard or stuck act is repeated tries that grow. [37]
43. **Faces change on the words and eyes lead the head.** A small opposite expression just before a change sells it.
    [37]
44. **Turned, bent, uneven poses with a reason for each hand;** faces to the audience, bodies to the work. Why: a
    square-on, symmetric, arms-down pose looks like a mannequin. [37]
45. **Energy is cast: the hero in control moves least in the frame** (still alive; rule 14 holds). Why: uniform
    energy flattens a scene. [37]
46. **Size the acting to the shot:** small in frame means body acting, close means face acting. [37]
47. **Test raised arms, held props and hats on each character at final size before animating.** Why: a big head can
    swallow a salute, and a low cap seen face-on can show its open shell as a black ring. [37]

## H. A steady cast

48. **Keep the last approved cast:** faces, expressions, acting and body proportions carry over, and a new video only
    restyles clothes, hats and props. Never rebuild bodies for one video. The head stays on the neck in every pose;
    check turns, bows and raised arms at final size.
49. **Acts land on their words; between acts, a calm hold that breathes** (B23 still holds), never a constant bounce
    or jitter. See rule 56.
50. **Each main character has one signature piece that reads at phone size** (a hat, a cap colour, a pocket watch),
    chosen from options on a sheet. Drop what does not read.

## I. Feeling, rhythm and scale

51. **The hero does not answer a joke: a held flat face and one blink.** Then the first loss is acted so the viewer
    can see it (a prize changing hands, a sign hung on the wreck). Why: it makes the ending a payback. [44]
52. **The feeling fits the line: a loser sees his mistake and is sad before he begs.** In the last exchange the
    rival's joke comes back as words or as an object. [44]
53. **The opening is a hands-on act, already under way on frame 0 and finished in under three seconds:** the tool is
    on the part on frame 0, every step has a cause and an answer, the act is done by about frame 80, and the worker
    is 0.4-0.6 of the frame height with the part beside his hands. Gate `FRAME0`. [44], B31
54. **What moves, moves like the real thing** (turning wheels, a wake, a flag in the wind):
    [07 rule 44](07_SETS_AND_KITS.md). [44]
55. **Lettering on clothes is plain:** a cap or badge carries one letter or one word, no punctuation marks. [44], B21
56. **Nobody bounces, hops or bobs fast.** A body bob is slow (a cycle of a second or more) and small; nobody leaves
    the ground to laugh or cheer. Laughing, cheering and jeering are done with an arm, a lean, the head, the mouth
    and a prop. Gate `BOUNCE`: a body cycle shorter than 30 frames, walking left out. [44], B28
57. **A person riding something keeps one steady rhythm.** The kit takes sway, breath and blink from the look's name,
    not from where the user stands, so a moving vehicle does not make them vibrate. Gate `BOUNCE`. [44]
58. **Plan arm acting on a grey mannequin sheet:** for a gesture the kit's acts do not have, draw the poses on a grey
    mannequin first (ChatGPT) and key the arms from it; `tools/pose_dots.py` reads the joint dots of a pose sheet.
    The prompt and every step: [46]. [44]
59. **The face fits what the user feels in that line and changes in one frame on the word, under a blink.** Groups
    react a few frames apart, never together. [44], B27
60. **The hero of a shot is the machine with its people in or on it** (35-55 % of the frame height). People are whole
    or hidden by the set, never cut at the shins. In the opening the lead is at least a third of the frame height.
    Gate `CROP`. [44], B36

Where rules clash: a video's own `RULES.md` wins on costume shine and colour; B23's 30 frames is the limit for a
held expression.

[04]: ../references/04_SHAPE_GUIDE.md
[08]: ../references/08_PREMIUM_LIGHT.md
[10]: ../references/10_LOOK_V7_ROOMS.md
[11]: ../references/11_MOTIVATED_CAMERA_AND_PROPS.md
[14]: ../references/14_JAPAN_KIT.md
[15]: ../references/15_GEORGIAN_KIT.md
[19]: ../references/19_LIGHT_V10.md
[21]: ../references/21_ALPINE_KIT.md
[22]: ../references/22_VISUAL_RICHNESS.md
[23]: ../references/23_CONTACT_EFFECTS_AND_RIDING_CAMERA.md
[30]: ../references/30_BLENDER_PIPELINE.md
[32]: ../references/32_PROCESS_RULES_AND_CHECKS.md
[37]: ../references/37_LEARNINGS_FROM_A_REBUILD_STUDY.md
[42]: ../references/42_CHARACTERS_V16.md
[44]: ../references/44_LEARNINGS_FROM_VIDEO_23.md
[46]: ../references/46_MANNEQUIN_SHEET.md
