# Materials, textures and outlines

For whoever surfaces a video: which things carry an ink line, ground and wall textures, wood, snow, cloth, shine on
metal, photo textures and flicker-safe detail. Modelling and baking objects is in
[06_3D_MODELS_CHATGPT_BLENDER](06_3D_MODELS_CHATGPT_BLENDER.md). Base rules: [RULES_BASE](../RULES_BASE.md) B18-B20.

An `exp` name is a look switch for one render: `RICKS_EXP=nosurf ./ricks render <video> <label>`.

## A. Lines

1. **A line only on people and story props. The set, ground and sky carry none** (`NOINK` layer for sky, clouds, sea
   and smoke). Why: a set that wears the people's line turns person and place into one flat panel. Switch `SURF` in
   `src/engine/look/look.ts`; exp `nosurf` draws the old line on everything. Check: `./ricks surfaces <video>`. [25], B19
2. **A story prop carries one 4.5 px line (at 1080 wide) round the whole thing, none between its parts.** Give its
   group `userData` of `ONE_HERO` (`inkGroup` + `inkHero`, `src/engine/kits/shade.tsx`). [25]
3. **People's line is 2.5-3.2 % of the head width (about 0.7 % of the frame width) and shrinks with distance.** [25]
4. **Thin things (strands, spokes) use `userData.inkFine`: half width.** Why: a full line turns a 1 cm part into a
   black thorn. [21]
5. **Large Blender story objects (guns, barrels, a cart) need no line: their dark side is the line**
   (`userData.inkOff`). Rivets and bands sit inside the object's `inkGroup`, never a line round each rivet. [30]
6. **The character outline is even and bold (1.25-1.9 x the line width), smoothed, with one slow 3.5 % wobble.** [10]
7. **Ink is drawn at 2x size with 4 jittered renders** (`supersample: 2, jitter: 4` in `src/engine/look/ink.ts`), with
   alpha-to-coverage on cut-outs. Why: lines that snap to whole pixels crawl when the camera moves. [10]
8. **Cut-out cards are on `NOINK` and do not hide ink behind them.** Keep inked parts out from behind a card. [10], [11]
9. (Built in: the ink pass draws a skinned model's line in its posed shape.)

## B. Ground and walls

10. **The ground is the quietest texture in the shot.** A mark is a change of tone, never a dark rim; no regular grid;
    a direction into the distance; no `RINK` stroke in a ground painter. Gates in `./ricks surfaces`: `GROUNDMARK`
    (at most 0.80) and `GROUNDRIM` (at most 3.0 rings per 100k pixels of the ground band). [25]
11. **Contact shade under everything that stands** (people, horses, wheels, posts): about 0.72x the lit colour with a
    0.3x core within a foot-length, same hue, never grey (`GroundShade`, `src/engine/kits/shade.tsx`). Gate `GROUNDED`
    (at least 1.5 % of the lower picture). [25]
12. **Walls are material (plaster `mottled`, boards, brick) plus light, not patterned paper,** unless the story needs
    the pattern. [10]
13. **Wood needs grain and walls need texture, never plain clean colour.** [26], [22]
14. **Floors in front of the characters: large grain, low contrast, visible seams, no fine photo grain.**
15. **Planks:** boards differ by about 8 %, seams are about 35 % darker (`planks()` contrast about 0.5). Separate
    boards with gaps read as wood; one sheet reads as orange plastic. Never so dark that contact shade cannot show. [25]
16. **Paint grounds and decks with blue at 0.25 or more,** so a cool fill can show in their shadow.

## C. The material library

17. Painted textures: `planks()` in `src/engine/kits/room/paint.ts`, `rope()` in `src/engine/kits/alpine/paint.ts`, the
    rest in `src/engine/kits/alpine/surfaces.ts`. [25]

    | Material | Painter | Base colour and limits |
    | --- | --- | --- |
    | Wood planks | `planks()` | #bf8a4a, boards 8 % apart |
    | Stone, cobble | `setts`, `stonesSoft` | `setts` #a89a86, warm tone joints, no ink |
    | Dirt road | `dirtRoad` | two soft ruts, stones in three sizes, no rim |
    | Grass | `meadowSoft` | #6f8a3e |
    | Plaster | `plasterSoft` | #e6dccb with a darker damp foot |
    | Rope | `rope()` | use as is |

18. **Snow is never pure white and never grey:** drift shadows go toward blue (#8ca4d6); a day scene gets a warm key,
    not a bluer texture. [25], [35]
19. **Sea:** one hue that gets lighter and paler with distance; three close near tones, no line; marks in three sizes;
    foam and spray at every waterline. See rule 43. [25]
20. **Cloth:** costume details in the cloth's own darker colour, flat gold buttons. Where a video turns body light on
    (`BODY_V13`), a sheen on the lit edge just inside the outline: narrow on leather, wide on wool, at most 0.60.
21. **Hero props get trim, a pattern and a second colour.** See rule 42. [22], B20

## D. Shine: metal and rubber

22. **Satin, not glossy:** one broad pale band that follows the form, paler and less saturated than the base; no
    mirror reflection, no white dot. Built as `lookMetal`, on when the video's `look.ts` exports `METAL_V13 = true`
    (exp `metal13` / `nometal13`).
23. **Never three.js `RoomEnvironment` or a photo HDRI on glossy materials.** Why: real reflections put the room into
    the object and the flat cartoon read is gone.
24. **Metal colours are real:** brass #98753b-#b38f41, copper #944e1d, steel #646055-#91938d, cast iron mid-grey (mid
    #565449, highlight #b9b09a), never black and never a toy yellow. Bronze is toned (#a8a096) so its baked map does
    not read as yellow paint. B18, [35]
25. **Blender materials are mapped by name** (`engineMat`, `src/engine/kits/napoleonic/blend.tsx`): `bronze` and
    `copper` at metalness 0.5 or more become `lookMetal`; iron, steel, brass and gilt stay toon with a gloss, their
    colour lifted 1.6x / 1.15x so they do not go black when backlit; other materials get a gloss only under roughness
    0.5. Clearcoat and sheen extensions are ignored. [30]
26. **Metal on a character** (trumpet, badge, buttons): two flat tones about 1.7 apart, no specular.
27. (Pilot, not in the engine: a dark warm reflection map with one tall warm softbox, on metal and rubber only. [35])
28. **A video's own rules can change shine:** V14 in
    [video 21's RULES.md](../../src/videos/21_upside_down_cannon/RULES.md) takes it off dresses and hats and keeps the
    face's lit-ball shine.

## E. Photo textures and Blender bakes

29. **CC0 Poly Haven photo grounds and wheel wood are opt-in per video:** `PHOTO = true` in the video's `look.ts` (exp
    `photo` / `nophoto`). The list is `PHOTO_MATS` in `src/engine/look/photo.ts`; sources are in
    `public/textures/README_polyhaven.md`.
30. **Photo scans need taming:** cobble bump 0.5 (0.06-0.15 on aprons) with the colour map softened; grass tinted
    #9fd46a to hide dead leaves; dirt toned toward grey. Why: full bump trips `GROUNDRIM`. [21], [26]
31. **Baked colour is the material's own colour times edge wear, capped at about 0.89 sRGB** (`CAP_LIN`,
    `tools/blender/bake_glb.py`). Normal maps only where a material has a bump; roughness maps only where roughness
    varies. Why: white paper must stay darker than the paper-white heads. [30]
32. **A downloaded model loses its normal map:** `tools/glb/glbio.py` keeps only each material's colour map.

## F. Flicker-safe detail

33. **Draw thin lines (grout, stripes, wires, anything under about 2 px) into mipmapped textures,** not geometry. Why:
    sub-pixel geometry shimmers even with anti-aliasing. [10]
34. **Rivets as geometry only on props that come within a medium shot; wires as ribbons at least 2 px wide.**
35. **No two faces share a plane:** every touching part steps 1-2 cm. Why: shared planes flicker (z-fighting). [11]
36. **Run `./ricks flicker <video>` after any ink, shadow, material or camera change, and `./ricks surfaces <video>`
    until it prints `SURFACES: PASS`.** [12], B58

## G. Pattern and damage

37. **A surface pattern names the material and needs contrast:** long planks read as wood, short staggered boards as
    bricks. Why: a smooth, low-contrast wall makes a correct camera move look dead. [37]
38. **Damage has a dose:** a crack is a thin dark gap with a lit edge, in the surface's own colours; never a pencil
    line, never a black void. Cloth is one material with a soft hem. [37]

## H. Surfaces that read at phone size

39. **Every big surface carries a texture you can read at phone size:** floor planks, cabin wood, rock with snow lying
    on it. Metal reads as metal: metallic 0.85 or more, roughness 0.32 or less, one broad moving highlight. [39]
40. **Starting colours (re-measure per video, B64):** wood #CE9259 in light and #563529 in shade; snow #E9E3D5 sunlit
    and #A5AEC3 in shade, roughness about 0.42, never white plastic.
41. **Gold, brass and polished story props get a shine that moves on their beat** (a highlight sweep as the prop or
    the light turns). Why: a still gold prop reads as yellow plastic.

## I. Real, clean and sharp

42. **Tools and hardware seen close are real metal models,** never code-drawn blocks:
    [06 rule 48](06_3D_MODELS_CHATGPT_BLENDER.md). [44]
43. **Water and ground are clean and joined once:** no patches, weed or stripes on open water unless the story names
    them; one shoreline, never a second line of water along the beach; moving water and effects never pass through a
    building or a prop (move the camera or the set). [44]
44. **Sharp and clean:** a light sharpen after the picture is put together (edge ring 8-14 % of a hard step), deep
    focus on every wide, no grain. It is built into the Blender set render behind the `SZ` switch ([45]). Check:
    `.venv/bin/python tools/check_sz.py frame <image|mp4>`. [44]
45. **Far surfaces are paler and flatter than near ones (haze), and highlights roll off:** at most about 0.5 % of the
    frame at luma 250 or more; water glare is broken into small glints. Check: `tools/check_sz.py frame` (clipped
    share) and `box` (glare inside a box). [44]

[10]: ../references/10_LOOK_V7_ROOMS.md
[11]: ../references/11_MOTIVATED_CAMERA_AND_PROPS.md
[12]: ../references/12_MAKING_A_VIDEO.md
[21]: ../references/21_ALPINE_KIT.md
[22]: ../references/22_VISUAL_RICHNESS.md
[25]: ../references/25_SURFACES_AND_OUTLINES.md
[26]: ../references/26_NAPOLEONIC_KIT.md
[30]: ../references/30_BLENDER_PIPELINE.md
[35]: ../references/35_STYLIZED_MATERIALS.md
[37]: ../references/37_LEARNINGS_FROM_A_REBUILD_STUDY.md
[39]: ../references/39_MESHY_LOOK_LEARNINGS.md
[44]: ../references/44_LEARNINGS_FROM_VIDEO_23.md
[45]: ../references/45_SZ_LOOK_SWITCH.md
