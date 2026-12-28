# Shape guide: cut-out characters and the toon set

Scope: silhouettes, angles, proportions and line weight. Not colour, light or detail level.

Rule zero: keep things simple and stylised. Change the shape of a part; never add parts.

This page covers the cut-out cast in `src/engine/chars` (Lite) and `src/engine/chars_full` (Full). The card cast
(`src/engine/chars_card`) is in `42_CHARACTERS_V16.md`. Sizes are relative to head width (HW).

## 1. The target look

| Feature | Target |
|---|---|
| head | a near-round ball, widest just below the centre, often sheared or tilted 3 to 8 degrees |
| head to body | body 0.75 to 0.9 HW wide, no neck, the head overlaps the body |
| torso | a long capsule or bean, firm shoulders, belly side rounder than the back |
| outline | dark warm brown, heavier on the lower edge, round ends |
| eyes | black ovals or lidded half-ovals, about 0.3 HW apart |
| mouth | small (10 to 15 % HW), often off-level or off-centre |
| hats | oversized, tilted 5 to 15 degrees |
| hands and feet | ball hands (about 12 % HW), feet as tiny wedges |
| props | chunky simple solids that lean forward |

Brows, hair, limbs and prop shapes: the rules below.

## 2. Rules: characters
1. **A head is a ball with a jaw, never a plain circle.** Each character's values are in the `SHAPES` table: width
   0.98 to 1.05, height 0.96 to 1.0, superellipse exponent `sq` 2.0 to 2.45 (2 = round, higher = squarer jaw), `jaw`
   -0.06 to +0.14 (negative narrows to the chin), shear `sk` up to 0.04 either way.
2. **Every character has a shape signature** in `SHAPES`: dumpling, round egg, square jaw, soft pear, ball. Two
   neighbours in a shot do not share a head family.
3. **One torso sack per outfit family** (`sackFor`): suit = trapezoid with firm shoulders and squared hem; dress =
   A-line with narrow round shoulders and a flared hem; overalls = broad barrel; vest = long capsule; kid = round pod.
   Front view leans a little per character (`lean`); side view has a fuller belly than back.
4. **Outline:** 13.5 mm on head, body and hats (about 2.8 % HW); limbs thinner. Never a thin uniform "vector" line on
   a big shape. See section 5.
5. **Tapers.** Brows, smiles, frowns, closed eyes and hair strands are brush strokes, thick in the middle or at the
   inner end. Limbs taper to the hand or foot (`LIMB_W`): thigh 32 to 28 mm, shin 28 to 23, upper arm 27 to 23,
   forearm 23 to 19; widths match at the joints.
6. **Points and notches, not scallops.** Hair parts are sharp V notches placed off-centre, fringes end in pointed
   locks, sideburns and napes are pointed, bob ends flick outward.
7. **Hats sit askew** (`tilt` in `SHAPES`, up to 0.22 rad either way). Brims are lenses with lifted pointed tips;
   crowns taper inward; caps puff forward over a pointed peak.
8. **Asymmetry budget:** at most 3 asymmetric cues per character (for example head shear, hat tilt and a side part).
   Stiff characters such as a cop or a preacher stay upright: symmetry is characterisation too.
9. **Shoes are wedges:** square heel, tapered toe tipping up (side); a small trapezoid widening to the toe (front).
10. **Faces:** features stay small and high-contrast. No nose. The mouth may sit a few millimetres off-level.

## 3. Rules: props and set (shape only, same part count)
1. Posts are never straight: the top radius is 0.55 to 0.6 of the bottom. Add a flared foot only where a base already
   exists (`taper` and `flare` in `kits/downtown/street.tsx`; `TAPER`, `FLARE`, `BUCKET` in `kits/downtown/town.tsx`).
2. Containers have attitude: a hydrant barrel tapers up, a bin flares out like a bucket, a mailbox stays boxy.
3. Vehicles lean forward: a raked windshield (about 35 degrees from vertical), a roof crowned toward the back, a hood
   dipping to the grille, a rounded tail. Still one extruded silhouette, no doors.
4. Corners: big set boxes keep hard edges; small hero props get a bevel or round of at least 6 % of their size.
5. Do not add trim, panels, bolts or extra meshes to make something look designed. Change the silhouette.

## 4. Where it lives
- `charparts.ts` in `src/engine/chars` and `src/engine/chars_full`: `SHAPES`, the skeleton `SK`, `headPts`,
  `sackPts`, `sackFor`, `LIMB_W`, the ink (`brush`, `inkUnder`, `installInk`, `inkRibbon`) and one painter per part
  (`headTex`, `bodyTex`, `hatTex`, `browsTex`, `eyesTex`, `mouthTex`, `limbTex`, `footTex`, ...).
- `rig.tsx` in the same folders: the pose (`computePose`), gaze and seats.
- `src/engine/kits/downtown/street.tsx` and `town.tsx`: the car silhouette and the tapered posts.
- The cast, one row per character: `kit-docs/library/characters/CHARACTERS.md`.

## 5. Line weight
Target: no line is a uniform vector stroke.

| Line | Thin | Thick | Where |
|---|---|---|---|
| head and body outline | 2 % HW | 5 % HW | thick on the lower side, under hat brims and hair edges; thin on the upper side and at sharp corners |
| hat brim | 1.5 % | 4.5 % | lower edge heavy, top edge thin, tips pointed |
| eyelid bars, mouth | 0.4 % at the tips | 2.4 % at the belly | both ends taper |
| clothing folds, buttons, seams | 0.6 % | 1.2 % | never as heavy as the silhouette |
| limbs | near uniform | | slight taper only |

How the code does it (`chars_full/charparts.ts`):
1. `installInk` replaces every stroke on a part texture with a filled ribbon built from the recorded path
   (`inkRibbon`). Strokes used as geometry (dashed lines, `rawInk` sections such as limb sticks) are left alone.
2. Closed outlines get their weight from `INK_W`: the heavy side points to the lower right of the screen
   (`ang` 55 degrees) and does not flip when a character faces the other way. The width runs from `min` 1.25 to `max`
   1.9 times the line width, an even, bold line. Experiment keys: `inkmin=`, `inkmax=`.
3. Open thin lines (up to 9.5 mm) are widest about 40 % along and end in points.
4. `brush()` (brows, mouths, happy eyes, strands) peaks at 42 % along. Brows are 26 mm at the inner end, 25 mm in the
   middle and 17 mm at the tip, with round ends (28 mm inner when angry).
5. The path and the width are smoothed along the line, with one slow 3.5 % wobble. See `10_LOOK_V7_ROOMS.md`
   section 2.

## 6. Faces and proportions

| Rule | Value | Where |
|---|---|---|
| head colour | every head is `FACE` `#fdf9f6` and stays near white in every light | `FACE`, `headTex`; rig `tintOf`, `isFace` |
| head shape | a white ball: `SK.RX` 0.258, `SK.RY` 0.252, shaped by `SHAPES` | `SK`, `SHAPES` |
| head to body | narrow body: shoulders `SK.SX` 0.135, hips `SK.HX` 0.06 | `bodyDims`, `SK` |
| legs and arms | thigh and shin 0.18 m each (about 0.8 head heights); arms 0.215 and 0.20 m, so hands hang at the hip line. `LEG_DROP` 0.23 m is exported for seats and props sized to longer legs | `SK`, `LEG_DROP` |
| brows | always drawn, close to the eyes; `flat` tilts inner-end-down (deadpan) | `browsTex` |
| eyes | default `lid`: a tall black oval with a flat upper lid bar | `eyesTex` |
| gaze | `gaze` on a person is a world point or `'cam'`. The eyes shift, the face turns (0.55 x the gaze) and the head rolls (-0.13 x the gaze, in radians). With no gaze, `autoGaze` aims at the nearest partner within 4 m, else a prop within 2.5 m. Look at the camera only when addressing the viewer | rig `computePose`; `autoGaze` in `core/staging.ts` |
| mouths | small and asymmetric by default. Teeth and a big open mouth only in the peak expressions `rage`, `fake`, `shock`, `grin` | `EXPR`, `mouthTex` |
| hair | under a hat the side hair stops high. From the back: a dark cap with a rounded hairline, white ears and nape below | `hairFront2`, `hairSideBack`, `headTex` |
| seats | a seated person's hips sit at 0.5 m (`SEAT_HIP`), legs dangling; a car seat comes from `seatOf` | rig; `core/staging.ts` |
