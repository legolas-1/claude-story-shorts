# Checks and critics

For the reviewer: what each code gate catches, the judge and the role critics, how a note becomes a rule, and what
to verify before a render and an upload. The rule book is [RULES_BASE](../RULES_BASE.md) (B1 ...) plus each video's
`src/videos/<video>/RULES.md` (V1 ...), which wins a conflict. Slash command: `/check`.

## A. Principles

1. **Check with code on every frame, not by eye. No render while a hard gate fails.** A waiver needs a written reason
   the user accepted (`GATE_WAIVERS` in the video's `solids.ts`). [06](../references/06_CHECKS.md)
2. **Measure, don't describe:** numbers from code against the reference, then fix the biggest gap. Check a few numbers
   by eye too (a cut detector counts fast moves as cuts). [08](../references/08_PREMIUM_LIGHT.md)
3. **Watch the whole video before you say done:** a sheet every 0.5 s or so and the one-frame-a-second sheet. A few
   stills hide sunk props and cameras inside faces. [01](../references/01_WORKFLOW.md)
4. **Every note from the user becomes a numbered rule with the check that tests it:**
   `./ricks rule add <video> "text" --check <NAME> --source "note on v2"`. A later round then cannot undo the fix
   without a FAIL. [B57](../RULES_BASE.md), [32](../references/32_PROCESS_RULES_AND_CHECKS.md)
5. **When a note names a fault a gate passed, first make the gate fail on the old version,** then fix, then see it
   pass.
6. **Builder and judge read RULES_BASE and RULES.md.** The long documents are references a rule cites.
7. **Cartoon magic is allowed.** Reject "logic" complaints a viewer would not notice.

## B. The gates

8. **`./ricks check <video>` must end `GATES: PASS hard=0`.** Read the soft warnings. Fix the video's files, or the
   engine when a gate is wrong. [B58](../RULES_BASE.md)
9. **Logic and framing (hard):** `LOGIC` people or carts through people, walls or shelves; `FLOOR` something not on
   the floor (a prop more than 2 cm into the ground); `CROP`, `CROPMV` a face cut by the frame edge; `CAMIN` the
   camera inside the set or within 0.6 m of a moving prop; `CAMFACE` the camera within 0.5 m of a head;
   `OCCL`, `FGBLOCK` the subject hidden (`OCCL`: for 5 frames or more). [06](../references/06_CHECKS.md)
10. **`SHAKE` (hard):** the framed point reverses twice within 1 s and comes back more than 6 px, outside whips and
    kicks. [11](../references/11_MOTIVATED_CAMERA_AND_PROPS.md)
11. **`PACE`, `CUE`, `TAKES`, `HELD` (hard):** three picture changes inside 2 s; a cue on a word its shot says twice,
    without saying which; a take that never shows; a held thing crossing its holder's head. `CROPMV`, `PACE` and `CUE`
    are hard only when `takes.ts` exports `CAMERA`.
12. **Process gates, hard for a video with `rules.json`** (`./ricks new` makes one): `STILL` nobody still over 12
    frames; `NOVELTY` something new every 2.5 s; `THREEBEAT` acts keyed with `seq3`; `BOUNCE` a body going up and
    down faster than once a second (walking left out); `WHIPLEN` a whip that does not travel 12-25 frames; `NOKICK`
    any camera kick. `./ricks selftest` proves the bounce and whip maths.
    `./ricks lookalike <video> <label>` reads one frame a second of a render: two in a row with SSIM over 0.70 fail and
    are rebuilt. [32](../references/32_PROCESS_RULES_AND_CHECKS.md)
13. **Soft warnings:** `FRAME0` (first key wider than MCU, biggest face under 25 % of the width), `HERO` (no prop at
    CU or ECU in the first 3 s), `DISSWORD` (a dissolve more than 0.2 s from a word), `SMALL` (biggest face under 15 %
    for 1.5 s), `EDGEMV`.
14. **Flicker: `./ricks flicker <video> [frames]`** fails a 20-frame window more than 10 % over the converged
    reference. Run it after any ink, shadow, material, set or camera change, on the fastest moves. Find the cause by
    switching one thing off: `./ricks flicker <video> --exp=nosmap` (also `nocontact`, `ao=0`).
15. **Light: `./ricks light <video> [label]`** reports BG, DEPTH, COOL, BUSY and, on a render, the colour script. The
    `SCRIPT` gate in `./ricks check` is hard when `look.ts` exports `INTERIOR_AT`. Details:
    [04_LIGHTING](04_LIGHTING.md), [19](../references/19_LIGHT_V10.md)
16. **Walls: `./ricks walls <video>`** renders blur-free stills and fails `BAREWALL` when one bare wall area covers
    over 15 % of a frame. On a render (`./ricks walls <video> <label>`) it only warns, because lens blur hides
    dressing.
17. **Surfaces: `./ricks surfaces <video> [frames]`:** `SETINK` (set line over 0.5 % of the picture), `GROUNDMARK`
    (ground pattern over 0.80), `GROUNDRIM` (over 3 rings per 100k px), `GROUNDED` (contact shade under 1.5 %). Sparse
    rims slip through, so also look at the ground yourself. [25](../references/25_SURFACES_AND_OUTLINES.md)
18. **Process files:** `./ricks production <video> check` (every beat has a row, every `on` word is in its line, every `sfx` has a file once `sfx/` holds effects) and
    `./ricks setspec <video>` (each set has a `Light:` line, 3 or more parts and 15 or more moving things named in
    code). [32](../references/32_PROCESS_RULES_AND_CHECKS.md)
19. **Sound:** -14 LUFS within 1 LU, true peak at most -1 dBTP, bed within 2 LU of its level
    ([10_VOICE_SOUND_MUSIC](10_VOICE_SOUND_MUSIC.md) rule 21).
20. **Measures, not gates:** `tools/check_motion.py` (median change at least 8 grey levels, calm frames at most 12 %;
    printed after every render) and the camera dry run `src/engine/check/camspeed.ts`.
    [09](../references/09_ALWAYS_MOVING_CAMERA.md)
21. **By eye on the stills (no gate catches these):** two faces in one plane, sign words past their surface, shelves of
    one generic shape, props missing where the voice names them, hidden faces, z-fights the flicker gate missed.
    `./ricks stills <video>` makes the stills and a contact sheet.

## C. Builder and judge

22. **One model builds. A separate judge checks each block against RULES_BASE and RULES.md and sends back one fix
    list** (at most 12 lines, rule number first). At most two rounds a piece. [B56](../RULES_BASE.md)
23. **Spend the most care on frame 0 and the first look:** build them with your strongest model. Other scenes can be
    built by a cheaper model and reviewed by the strong one.
24. **Review three times:** after the build (stills), after the render (measured checks plus the frames) and after
    packaging. Notes go back to the builder. A frame review can miss shadow flicker: keep the flicker gate.
25. **Give critics the sheets and measurements, not your conclusions.**

## D. Role critics

26. **Judge a video with a panel of production roles** (director, cinematographer, production designer, character
    animator, lighting and colour, editor, effects and captions). Write each learning in that role's voice with the
    why: reasoning carries over to new stories, averaged numbers do not.
    [37 B1.1](../references/37_LEARNINGS_FROM_A_REBUILD_STUDY.md)
27. **For a shot-for-shot rebuild, done means every role scores at least 9 on every shot.** SSIM is a guide only
    (aim for at least 0.55 at 90x160). Estimate the rounds first (rule 44).
28. **Judge motion on every frame, never every second one:** camera angle and movement, small acting beats, hands,
    legs, body and face.
29. **Between rounds show the user the render and a side-by-side,** and put their issues into the next round with the
    critics'. If they say "keep going, do not ask me", run the rounds alone.
30. **Hero props, animals and vehicles get a read-only critic loop over stills before a full render.**
31. (Retired.)

## E. Before a render

32. **`GATES: PASS hard=0`, stills LIGHT all ok, WALLS and SURFACES pass; `./ricks flicker` after any ink, shadow,
    material or camera change.** [B58](../RULES_BASE.md)
33. **After a look change in the engine, every other video needs stills and `./ricks surfaces` before its next
    render.**
34. **Test renders at half size, the final with `--full`. Keep every version.**

## F. Before an upload

35. **Read the render review. Fix every timestamped note from the user and write it as a rule.**
36. **Frame 0 is not black, the loop closes, every beat reads with the sound off.**
    `./ricks blank <video> [label]` fails a frame with almost no detail.
37. **Package checks:** the description is what the user chose, with the exact credit line when a CC BY model is
    shown; titles of 4-8 words; length words match the video; made-up parts named.
    [12_CHANNELS_PACKAGING_UPLOAD](12_CHANNELS_PACKAGING_UPLOAD.md)
38. **After saving on YouTube, check the details page:** channel, title, description, visibility, file name.
39. **Never upload a test copy unasked.** [B61](../RULES_BASE.md)

## G. Where reviews live

40. **Keep reviews and gate logs outside `out/`,** with the video number first in the file name. `out/` holds renders.

## H. Critic rounds on a long job

From a shot-for-shot rebuild: [37](../references/37_LEARNINGS_FROM_A_REBUILD_STUDY.md).

41. **Keep the same judge model and brief across rounds,** and decide up front what happens if it is unavailable.
    Scores only compare like for like. Brief: `tools/critic_brief.md`; merge: `tools/critic_merge.py`.
42. **Critics get every-frame strips, not only 0.5 s sheets,** made of real frames only: a "60 fps" review of a 30 fps
    reference adds made-up frames.
43. **Ask each critic to re-check its own last report,** so workers do not chase a wrong note for a round.
44. **Pick a gate that can be reached and measured,** and estimate the rounds first. Mean SSIM 0.85 against a
    hand-built rebuild was out of reach; "every role at least 9" gained only 0.2-0.4 a round after round 5.
45. **Measure, then fix half the gap and re-measure,** with a target-against-measured table per shot (sizes as a share
    of the frame, sampled hex, frame numbers). Full-size fixes overshoot. [B64](../RULES_BASE.md)
46. **Before each render, scan for code after a `//` comment on the same line.** It is switched off, and the file
    still typechecks.
47. **Calibrate, do not copy.** Numbers from one reference, the worker split, the set of critic roles and "every frame
    must move" are choices per video, not rules.

## I. Review panels

48. **Review a cut with role critics against 2-3 reference Shorts at the same timestamps:** a hook writer, a retention
    editor and a visual director for the first 10 s and the twist, a strategist for the whole. Each answers with a
    second-by-second plan in numbers. The user picks the fixes.
49. **ChatGPT (or another model that reads images) as art critic:** send your frame sheet with the reference frames
    and ask for P1, P2, P3 fixes in numbers (hex, % of the frame, px at 1080). Apply only what the user approves.
50. **Look at every kind of shot in the finished file before calling a render done:** one frame per shot, and a sheet
    of every shot kind (diagram, close-up, wide) when the renderer changes. [B69](../RULES_BASE.md)

## J. Notes, frames and the newer checks

51. **The user's notes come by the second. Map each to its script line and its render chunk first**
    ([13_PRODUCTION_OPS](13_PRODUCTION_OPS.md) rule 48).
52. **"Every frame" means every frame:** one row per frame. A sample is called a sample before the work starts.
53. **The newer code checks:**
    - `story:duel` (`./ricks script <file>`): the header names `Prize:` and `Callback:` as B8 says, and a contest word
      (race, bet, duel ...) is first said in the first two beats.
    - `BOUNCE`, `WHIPLEN`, `NOKICK` (`src/engine/check/bounce.ts`): rule 12. A whip's length is `dur` on the key or
      `CAMERA.whipDur` (0.6 s in the template).
    - `tools/check_sz.py`: the picture-finish numbers of B48 and B72 on a frame or a render; a report, not a gate.

## Known gaps

- `SHAKE` excuses camera kicks; `NOKICK` fails them for a video with `rules.json`. No gate fails a dissolve at a place
  change: the reviewer looks for it ([B39](../RULES_BASE.md)).
- Only a Blender set render with the `SZ` switch on can reach the numbers `tools/check_sz.py` reports
  ([45](../references/45_SZ_LOOK_SWITCH.md)).
- `package:*`, `upload:*` and `OBJECTS` are check names without code in this kit: check those rules by hand.
