# Premium light

What makes the picture look premium is mostly light. Everything on this page is already in the code; it is here so
you can tune it, or redo it for another style.

## The method
A number, then a comparison, then a prompt. Do not ask Claude what is missing.
1. Take about 20 frames of the reference Shorts and about 20 of yours. Day and sunset scenes separately.
2. Ask Claude to measure both with code: brightness, shadow area, colour saturation, contrast, line thickness,
   character shapes. One table, and name the column with the biggest difference.
3. Fix only that column, render, measure again. Keep every version.

Targets from the reference Shorts: average brightness about 62 of 100, about 23 % of the frame in shadow, saturation
about 45 %.

## The two light tiers

| Tier | What you get | Use it for |
|---|---|---|
| **Lite** | sun shadows across the whole frame, darker mids with a soft highlight roll-off, no milky glow, colours that do not burn in the sun, rich sunsets, soft shadow edges | quick previews |
| **Full** | Lite plus face shading that follows the sun every frame, brush-like line weight, slab eyebrows, solid black glasses | every still and render made with `./ricks` |

`REMOTION_LOOK=full` picks Full; it swaps `src/engine/chars` for `src/engine/chars_full` (`remotion.config.ts`).
`./ricks stills` and `./ricks render` use Full. Lite is what a plain `remotion` command gets, for example
`VIDEO=<video> npm run preview`.

## The steps, with a prompt for each
1. **The whole scene casts shadows.** Buildings throw long shadows: the bottom of the frame falls into shade, the
   middle is lit like a stage, and the eye goes to the character. The sun's shadow box must cover the whole view
   (`LOOK_PREM.shadow.extent` in `look.ts`).
   > Only 8 % of my frame is in shadow; the target is about 23 %. Make the sun's shadows cover the whole frame. The
   > bottom of the frame falls into shade, the middle stays lit. Measure again after every change.
2. **No milky haze, no burnt sun.** Only real lights glow (a lamp, a window). Brick stays red, wood stays orange, sign
   text stays readable.
   > There is a milky haze over the picture. Let only the brightest highlights glow. Sunny areas keep their colour.
   > Bring the average brightness close to the target and measure again.
3. **Faces are balls, not discs.** White in the middle, softly darker toward the edge and the chin, on the side away
   from the sun. A painted-on crescent looks fake when the camera moves, so the shade is worked out every frame from
   the sun, the camera and the character. The shade is a soft warm grey, never purple.
4. **Rich sunsets.** Deep orange, dark violet, an energetic sky. Keep the haze far, the sun a deep orange, and stop the
   sky light from turning everything pink.
5. **Lines vary.** An outline is heavier toward the lower right and thinner at the upper left, in a warm brown-black
   ink. See `04_SHAPE_GUIDE.md` section 5.
6. **Eyebrows and glasses.** Brows are heavy slabs whose angle carries the expression. Glasses are bold and black.

## Ask for the cause, not only the fix
Two faults that looked like light problems were something else:
- Characters facing left are a mirrored copy, and the face shading must recognise that copy (`chars_full/rig.tsx`).
- Half of a face turning dark in a crowd came from the contact-shadow (AO) pass, not the face shading. AO skips the
  white faces.

A prompt that works: "Do not change any values. Find out why the shading never reaches this character, show me the
exact cause, then fix it."

## Checks after every light change
- Measure 20 frames again against the targets. `./ricks light <video>` gives the kit's own numbers (`06_CHECKS.md`).
- Look at close-ups, crowds, left-facing characters, signs (readable?) and sunlit ground (burnt white?).
- Before and after: render the same shot twice and compare the same moment side by side.
