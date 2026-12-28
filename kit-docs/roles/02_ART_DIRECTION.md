# Art direction

For whoever owns the overall look of a Short: what to take from reference Shorts, bright busy sets, colour fields,
the hero colour and the looks that do not work. Read it before the look sheet of a new video. Light settings are in
[04_LIGHTING](04_LIGHTING.md), surfaces in [05_MATERIALS_AND_TEXTURES](05_MATERIALS_AND_TEXTURES.md). Base rules:
[RULES_BASE](../RULES_BASE.md). A video's own rules (`src/videos/<video>/RULES.md`) win over this guide for that video.
Rule numbers are fixed: other documents point at them.

## A. What makes the look

1. **Lighting and staging decide the look.** The kit already gives you the story shape, flat white-head characters,
   captions, voice speed and camera motion.
2. **Build a visual order:** one sharp, lit, outlined, colourful hero in front of a soft, calm, unlined, lit world.
   Why: when every pixel has the same sharpness, line and saturation, the eye has nowhere to land.
3. **Make one thing obvious in every frame:** a white head against a darker or more coloured field, the odd object
   close on its word, and light that changes when the story turns.
4. **Copy principles only.** Never copy another creator's characters, flags, logos, gags, signature items, captions
   or drawings.
5. **Keep the kit's cast** (the card cast in `src/engine/chars_card`,
   [42](../references/42_CHARACTERS_V16.md)). A new video restyles only clothes, hats and one signature piece per
   main character. (B22, B66)
6. **A look idea taken from a reference is a proposal.** It becomes a rule only after you approve it on a sheet
   (rule 41).

## B. Bright, busy, story-true worlds

7. **Every beat is a bright day with a visible light source** (low sun, long shadows, sun shafts through windows).
   No night and no grey stretch. (B42)
8. **A video's own rule can bend rule 7 when you approve it.** Video 21's storm stretch is dark and cool under
   practical lights, then returns to a bright warm day ([V6](../../src/videos/21_upside_down_cannon/RULES.md)).
9. **Busy with story-true life:** people at work behind, at least 10 extras in a public place, something moving in
   every shot. The cast lineup stands inside a real set, never on a plain floor or wall. Why: an empty frame does not
   say where the people are. See also rule 46. (B14)
10. **Two ways to be rich:** a full world for every story, plus a busy explainer layer when the script explains.
    ([22](../references/22_VISUAL_RICHNESS.md))
11. **Rich is not cluttered: keep quiet areas.** A big object is either rich in parts (when it is the subject) or
    calm in surface (when it is a wall behind the hero), never both.
12. **Model three things well:** the people, the 1-2 props the sentence is about, and the surface the action plays
    on. Everything else is simple shapes with a drawn pattern.
13. **One drawing style for the whole set.** Do not mix photo textures, toon people, flat vector cards and stamped
    copies of one cloud.

## C. Colour

14. **Two or three big saturated colour fields per set.** No rainbow props and no loud patterns. Check: BUSY in
    `./ricks light`. (B46)
15. **A neutral field (stone, plaster, sky) covers about 20 % of a day frame.** Cream counts as calm, not as a colour.
16. **Real-world colours on real objects** (aged bronze, weathered wood, mid-grey cast iron, stone, plaster), never
    a toy yellow. (B18, [30](../references/30_BLENDER_PIPELINE.md), [35](../references/35_STYLIZED_MATERIALS.md))
17. **A bright part loses saturation.** Never lift a prop by brightening its own colour. Why: it reads as paint, not
    light.
18. **Every day frame has a warm and a cool mass of at least 20 % each.** A blue sky with white clouds counts; a grey
    sky does not. (B47)
19. **No orange grade over the whole picture.** Golden hour is one scene, not the whole day.
20. **Write the colour script first:** a light per beat, at least 2 temperature turns, so the light tells that the
    story has turned. ([04_LIGHTING](04_LIGHTING.md) rule 11, B43)
21. **A deep sky with white clouds, and make sure the sky shows:** the far range stays under a quarter of the sky's
    height, clouds at two heights. ([25](../references/25_SURFACES_AND_OUTLINES.md))
22. **Country flags are drawn right, or use a sign with words.** Why: a white card with a red dot reads as Japan's
    flag. ([11](../references/11_MOTIVATED_CAMERA_AND_PROPS.md))
23. **No real brands, logos, landmarks or real people's likenesses.** Use made-up period brands, generic castles and
    buildings, and made-up portrait faces drawn like the cast.
    ([11](../references/11_MOTIVATED_CAMERA_AND_PROPS.md), [10](../references/10_LOOK_V7_ROOMS.md))

## D. The hero colour

24. **The hero wears the most saturated colour, in a hue no set uses,** findable in a frame 90 px wide. Why: a brown
    hero in a brown world is lost. (B47)
25. **One loud colour only works when the rest is quiet:** deep costumes for everyone else, extras without pure
    primary colours.
26. **A video may set its own costume rule.** Video 21 uses simple bright colours for every costume, a different
    dress for every role and a bright red cap on the hero
    ([V13](../../src/videos/21_upside_down_cannon/RULES.md)).
27. **Every role has one recognisable hat that reads at a glance**
    ([V8](../../src/videos/21_upside_down_cannon/RULES.md)).

## E. Looks that do not work

28. **Do not trace generated drawings into vector characters.** The cast is built in three.js.
29. **No ink line on the whole set.** Only people and story props carry a line.
    ([25](../references/25_SURFACES_AND_OUTLINES.md), B19)
30. (Retired: covered by rule 7.)
31. (Retired.)
32. (Retired.)
33. **Do not render whole scenes in Blender.** Blender builds the objects and the set; three.js draws the frames.
    ([30](../references/30_BLENDER_PIPELINE.md), [41](../references/41_BLENDER_SET_KIT.md))
34. **A night, when a video's own rule allows one, is blue with warm lamps** ([04_LIGHTING](04_LIGHTING.md)
    rule 23), never all blue.

## F. Process for the look

35. **A look sheet comes before any video,** after the story and before the voice. Nothing is built until you
    approve it. (B54)
36. **Taste picks come from a numbered option sheet.** Do not ask again for a pick already made.
37. **Put every look improvement into the shared engine** (`src/engine`), not into one video's copy.
    ([01](../references/01_WORKFLOW.md), [12](../references/12_MAKING_A_VIDEO.md))

## G. One subject, no black, measured colour

From rebuilding one fast, bright, comic Short shot for shot
([37](../references/37_LEARNINGS_FROM_A_REBUILD_STUDY.md)).

38. **One subject per frame, and nothing louder than it.** Look at each key frame about 160 px wide: the first thing
    seen is the face or the story object. Not when the shot is a planned reveal. Why: on a phone the eye lands on the
    highest contrast first. (37 A1.1)
39. **In a bright toon style nothing is pure black or mirror-gloss:** dark grey, satin, one broad highlight, the
    cast's ink line. Not for a graphic or noir style. Why: pure black reads as a hole or a glitch. (37 A3.5)
40. **Colour is measured, never eyeballed.** Sample the hex, compare it with the target, and lock the anchor colours
    (sky, sea, ground) per set. Why: colours drift between shots until they are locked. (37 A5.1, A5.5)

## H. Sheets, palette and frame 0

41. **Show look choices as one side-by-side sheet before any video or look change:** "now" and 2-3 options on the
    same frames, plus full-size stills. You pick from pictures. (B69)
42. **The cast palette is earthy and muted; the hero alone wears the loud colour** (a hue no other character or set
    uses). Secondary accents are 25-35 % less saturated. Dark clothes are lifted 0.5-0.8 stops so arms separate from
    the body. Lit faces are warm cream (about #F5E5CC); face shadows are dusty blue-grey (about #A3ACCA), never
    saturated periwinkle. Why: a loud side character out-shouts the hero. (B66)
43. **Clothes match the scene.** Pick each character's colours against their own set and period, draw them as one
    cast sheet, and have a critic agent review it before the build. You approve the sheet.
44. **Frame 0's hierarchy: the hero and the odd object lead.** In character shots the main character fills 45-60 %
    of the frame's height and no side character is bigger.
45. **Weather stays off faces and the hero object:** a light particle count, no big flakes over a face or the hero
    prop, no stray dark specks. Why: snow over a close-up hides what the shot is about. (B67)

## I. Rich places and few pure colours

Detail: [44](../references/44_LEARNINGS_FROM_VIDEO_23.md) sections C and F.

46. **A rich shore, street or yard, built from real pieces.** A public place has its real business in it: a proper
    counter shop with its one-word sign, a queue, goods, a second thing going on behind. No bare ground: dress the
    lower third of a wide with low flat pieces. (44 C5)
47. **Few pure colours:** people and props sit under full saturation, and near-black stays about 1 % of the frame.
    Check: `tools/check_sz.py` and `./ricks light`; see [04_LIGHTING](04_LIGHTING.md) section J. (44 F5)

## When rules clash

- **Saturation.** Big saturated fields are fine when you keep a neutral field (rule 15) and one loud accent
  (rule 25). `GRADE_V12` ([04_LIGHTING](04_LIGHTING.md) rule 42) lowers saturation and is opt-in.
- **Hero hue.** Rule 24 is the default; a video's own rule (rule 26) wins for that video.
