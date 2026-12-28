# Effects and edit

For whoever adds effects and cuts the video: contact effects and their chains, cartoon `TOONS` effects, particles,
timing every gag to its word, whips and cuts, captions, frame 0 and the ending. Base rules:
[RULES_BASE](../RULES_BASE.md) B25-B31, B39-B41, B53, B55, B62. Camera moves are in [03_CAMERA](03_CAMERA.md).

## A. Everything is timed to a word

1. **One production table before the build:** `src/videos/<video>/production.json`, a row per beat with `beat`,
   `gag`, `on` (the word it lands on, plus `n` when the line says that word more than once), `camera`, `effects` and
   `sfx`. `./ricks production <video> [check|md|times]` checks it and writes `production.md` with the frames;
   `./ricks words <video>` re-times it from the real voice. Why: a re-recorded word moves its gag and nothing else
   needs editing. [32], B55
2. **Cue a gag in code with the same key, `T(shot, word)`; a word said twice in a shot is `T(shot, word, n)`.** Gates
   `CUE` and `TAKES` (a take that starts at or before the take ahead of it never shows). [12]
3. **After a re-record, re-read `timeline.ts` and recheck every take and beat.** [12], B53
4. **The hit frame lands on its action word, within 2 frames.** [23]
5. **One visual gag per sentence that works with the sound off.**
6. **Something new and visible at least every 2.5 s** (a cut, a travel, a whip, a flash, a `TOONS` effect, a new act,
   a gag). Gate `NOVELTY`. [32], B40

## B. Contact effects

7. **Every contact (step, wheel, hoof, blow, landing) gets its chain:** a 3-6 frame wind-up, the hit frame (star,
   ring) on the word, a burst that fits the material, a face reacting within 6 frames, a residue. An effect with no
   visible cause and no reacting face is not built. The camera does not kick (rule 50). See rule 51. [23], B25, B26
8. **Nothing moves without a trace:** steps and wheels on dirt raise a puff, engines puff, breath steams in the cold,
   spray at every hoof and wheel in snow. [23], [25]
9. **Residue is continuity:** what a hit leaves stays in every later shot of that place. [23]
10. **Use the effect pieces in `src/engine/fx/fx.tsx`:** `Puff`, `StepDust`, `Exhaust`, `Impact`, `Chips`, `Sparks`,
    `Cracks`, `Stars`, `Birds`, `ChimneySmoke`, `Snowfall`. Each is a pure function of the voice clock plus a seed,
    placed in `SetAfter`, with `age = t - T('shot', 'word')`. Which piece goes with which touch: [23].
11. **Sizes:** an effect that matters is at least 15 % of the width at its peak, a climax at least 60 %, nothing
    under 5 %. Why: small see-through effects do not read on a phone. B29
12. **An act worth showing comes 3-4 times, 8 frames apart, each burst 1.4x the last.**
13. **The biggest hit:** a flash (its length: rule 51) with the people in full colour over it, a 1.6x stretch for 3
    frames, cracks from the flash frame.
14. (Retired: pointed at a document that is not shipped.)
15. **Example (video 21, `set.tsx`):** a dust ring when a cannon drops, a wood crack and splinters when the post
    tears, spray on the slam, an impact star on the bonk, a rope-burn puff on "snaps".

## C. Cartoon effects (TOONS) and particles

16. **`TOONS` in `stage.ts`** (code: `src/engine/core/toon.ts`), one entry per effect, `{who, kind, t: T(shot, word)}`:
    `flush` (the face fills with a colour from the chin up in 0.22 s), `steam` (puffs from both sides of the head),
    `sweat` (drops fly off the head), `pop` (eyes out to 1.9x in 0.07 s). They make the words come true ("his face
    goes purple"). The base cast draws them in a `./ricks render`; the card cast does not.
17. **One `TOONS` effect per punch word, on the user the voice is about, with the face at a medium close-up or
    closer, at most one every 6-8 s.** Why: in a medium shot the drops are a few pixels. B29
18. **Motes in every exterior and lit interior shot of medium size or closer:** 20-30, 2-8 px, white, no outline,
    fixed in the room 0.5-4 m from the lens (`Motes`, `Embers`, `Drift`, `Glints` in `src/engine/fx/air.tsx`; exp
    `noair`).
19. **Beat bursts follow the story** (sparks, foam, chaff only where the story has them), start 2 frames after
    contact and are gone in 8-10.
20. **Sky life is coloured objects at least 60 px; birds in focus or not at all.** Why: blurred birds read as dirt on
    the lens.
21. **The explainer layer** (when the script explains): dark pills on their word at the top of the frame, never in
    the caption band or on a face; counters and gauges hold on the spoken number. [22]

## D. Joins

22. **Ride, don't cut:** when something moves from A to B the camera travels with it. A dust or effect cloud that
    fills the frame can carry a join. A change of time or place follows rule 49. [23], B39
23. (Replaced by rule 49.) The older 0.2 s dissolve on a story word still exists as `CAMERA.dissolve` in `takes.ts`;
    gate `DISSWORD` warns when a dissolve starts more than 0.2 s from a word.
24. **List every whip in `WHIPS` in `takes.ts`.** Why: `./ricks check` writes that list to
    `out/<video>_events.json` and `./ricks sound` puts a woosh on each; a whip with no sound reads as a glitch.
25. **A big line gets a chain of 2-3 reaction shots, 9-15 frames each, joined by whips.**
26. **Hard cuts only on hits and words;** everything else is a ride. See rule 49.

## E. Frame 0 and the end

27. **Frame 0 is the act already under way, the danger in view, the first hit by frame 25.** Gates `FRAME0`, `HERO`.
    See rule 47. B31
28. **Frame 0 must not be black:** a black first frame flashes on every loop. Check: `./ricks blank <video> <label>`.
29. **The last shot returns to frame 0's place where the story allows; no goodbye.** How long it holds: rule 46. B41

## F. Captions

30. **Captions come from `script.txt` through `timeline.ts`:** word-synced, bold white with a dark outline, centred
    near 70 % of the height, never over a face. The plain render shows 1-3 lowercase words (`Caption` in
    `src/engine/render/Video.tsx`); rule 52 is the target, drawn by the Blender set render under the `SZ` switch.
    Export `CAPTION_Y(f)` from `takes.ts` to move a caption off a face.
31. **Extra text lives inside the world** (a headline, a sign, a label), not as an overlay.
32. **Captions keep the script's case for names and CAPS words.** The `SZ` captions do (`CAPS_SZ` in `timeline.ts`);
    the plain render lowercases every card.

## G. Edit review

33. **Watch the whole video and its one-frame-a-second sheet; two look-alike seconds in a row are rebuilt.**
    `./ricks lookalike <video> <label>` fails two neighbours with SSIM over 0.70. [32], B59
34. **Motion measure:** `.venv/bin/python tools/check_motion.py <render.mp4>`. Targets: median picture change at
    least 8 grey levels, calm frames at most 12 %. A measure, not a gate. [23], B40

## H. Effect recipes and timing

35. **Effects come out of their cause and travel away from it, and more force means more bursts, not a bigger
    blob:** dust comes out of the cannon on each thump, and each thump adds its own. See rule 51. [37], B62
36. **Smoke has ages:** many small soft lumps, then thinning, then a haze that crosses the cut. Why: a cloud that
    ends as big balls looks like solid foam. [37]
37. **Never cover the actor the effect is about.** Why: dust over the hero's eyes hides the reaction the effect exists
    for. [37]
38. **One recipe per effect for the whole film,** with sizes written as numbers (share of the width, count, hex).
    Why: six kinds of smoke look like six films. [37]
39. **Timing lives in frames and is read back from the render.** Why: times in seconds round differently and put
    caption cards 1-3 frames off. [37]
40. **Every hard cut is planned; any other one-frame spike is a fault.** `tools/check_motion.py` counts them as "hard
    jumps". Why: a camera that jumps in one frame where a whip was meant reads as a bad cut. [37]
41. **A dissolve is two layers** (`dissolveWindows`, `dissolveAlpha` in `src/engine/stick/lens.tsx`): each layer
    keeps its own staging, and the incoming shot opens on a clean frame, never inside a head. See rule 49. [37]
42. **Caption grouping is rhythm:** group by the spoken phrase and give the punch word its own card. Why: which words
    share a card changes how a joke plays. [37]
43. **Life between the beats: remove stops before adding motion.** Aim for your reference's median frame change,
    not above it (`tools/check_motion.py`). Why: eases that park the camera, a reversing orbit and dead holds pull
    the median down, and over-moving is a fault too. [37]

## I. Story marks, whips, captions and labels

44. **The prize and the rule of the game are in the picture in line 2,** up before their word:
    [07 rule 43](07_SETS_AND_KITS.md). [44]
45. **A counted test shows each number beside something that shows its size,** and each number says what it measures
    (ten feet deep, then five, then two). [44]
46. **The ending stops on a picture:** after the planted last phrase, about 20 silent frames on a held face. No
    summary and no goodbye. Why: a cut straight after the last word feels abrupt. [44], B41
47. **The opening is a hands-on act, already under way on frame 0 and done by about frame 80**
    ([08 rule 53](08_CHARACTERS_AND_ACTING.md)). The camera moves once the act is done, to show the result. Gate
    `FRAME0`. [44], B31
48. **Signs read the right way round on every frame they can be read:** [07 rule 48](07_SETS_AND_KITS.md). [44],
    B21
49. **A change of time or place is hidden in a blurred whip, never a bare cut and never a white frame.** The whip
    runs 12-25 frames (18 by default: 3-5 frames up, a peak of at most 200 px a frame, the rest slowing); the place
    changes on the frame after the rise; the landing frame is sharp only once the move has stopped. A post or wall
    passing across the lens does the same job. In `takes.ts`: a whip key with `jump` (and `peak`). Gate `WHIPLEN`.
    [44], B39
50. **The thing shakes, never the camera:** a hit, a slam or a stuck engine moves the object and what stands on it;
    the camera answers with one fast eased move at most (`punch: true` on the key). Gates `NOKICK`, `SHAKE`. [44], B25
51. **Effects are lit, soft and come out of their cause:** smoke, steam and dust take the scene's light and have soft
    edges; a splash is a cone, then stretched drops with one white dot, then rings on the water; a hit flash lasts
    1-2 frames. Something small is alive in nearly every frame (steam, smoke, gulls, flags). [44]
52. **Captions are 1-2 words in sentence case, pop in, and never cover a face or a prop's lettering.** Each card is
    drawn at 1.16, 1.08, then 1.00 of its size on its first three frames, up to 3 frames before its word, on a calm
    part of the picture. [44], [45]
53. **Counted things and claims get a label in the scene:** it pops in over 6 frames (0.67, 1.03, 1.15, 1.12, 1.05,
    1.00), leaves in 3, is tied to its object by a thin line, and a counter changes its number in one frame. Big
    claims go up before their words. [44]

[12]: ../references/12_MAKING_A_VIDEO.md
[22]: ../references/22_VISUAL_RICHNESS.md
[23]: ../references/23_CONTACT_EFFECTS_AND_RIDING_CAMERA.md
[25]: ../references/25_SURFACES_AND_OUTLINES.md
[32]: ../references/32_PROCESS_RULES_AND_CHECKS.md
[37]: ../references/37_LEARNINGS_FROM_A_REBUILD_STUDY.md
[44]: ../references/44_LEARNINGS_FROM_VIDEO_23.md
[45]: ../references/45_SZ_LOOK_SWITCH.md
