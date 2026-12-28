# Lighting and colour grade

For whoever writes a video's `src/videos/<video>/look.ts`: the colour script, sun and lamps, the grade, haze, depth
blur and bloom, and the light checks. The code calls the default light LIGHT v10; flags named `..._V12` and
`..._V13` are opt-in per video. Base rules: [RULES_BASE](../RULES_BASE.md) B42-B48 and B72. Rule numbers are
fixed: other documents point at them.

## A. The method

1. **A number, a comparison, a fix.** Measure about 20 reference frames and 20 of your own with code
   (`tools/colour_stats.py`, `tools/check_light.py`), fix only the column with the biggest difference, then measure
   again. Never ask "what is missing?". ([08](../references/08_PREMIUM_LIGHT.md))
2. **Ask for the cause, not just the fix.** Why: a light bug patched without its cause comes back in another shot.
3. **Compare day and sunset scenes separately.** After every light change check close-ups, crowds, left-facing
   characters, signs and pavements.

## B. The base light

4. **Warm key, cool fill.** Day and golden keep the warm sun; sky fill and ambient are `#a6b2e6` / `#aeb8e2` at
   0.7-0.75. Why: an orange shadow side looks flat. `RICKS_EXP=v9 ./ricks render <video> <label>` renders the older
   light for comparison. ([19](../references/19_LIGHT_V10.md), [07](../references/07_BASIC_LIGHT.md))
5. **A white head is the brightest thing near it.** Walls behind heads are darker or coloured, never pale cream.
   Check: BG in `./ricks light`. (B47)
6. **No white halo behind heads.** The engine darkens what lies 1.15-2x the focus distance behind the subject by up
   to 30 %, heads excluded (`field` in `src/engine/look/look.ts`).
7. **One lamp rig per room** through `INTERIOR_AT(f)` (`lampGain`, `fillGain`), never a real point light per lamp.
   Why: point lights are slow and recompile the shaders.
8. **A lamp-lit room gets a lamp you can see, fitted to the room:** a pale room less lamp, a dark room more lamp
   and fill. Why: a full lamp in a pale room washes the wall out.
9. **At night the world goes blue and heads stay white:** characters take 0.15 of the night tint.
10. **Do not lower the top of the grade curve or tint the highlights warm.** Why: heads turn cream-grey.

## C. The colour script

11. **Write the colour script first, at the top of `look.ts`:** one light per beat (`TOD` 'day', 'golden',
    'workshop' or 'indoor'; `MOOD` 0 to 1; `INTERIOR_AT`), changing on the turns, with at least 2 temperature turns
    and 2 kinds of light. Check: `SCRIPT` in `./ricks check`. (B43)
12. **Every beat is a bright day with a visible source** (low sun, long shadows, warm rim, sun shafts through
    windows). No night and no grey stretch. (B42)
13. **When the bright day leaves too little cool, loosen the check rather than add cool light:**
    `export const LIGHT_LIMITS = {bg: 0.62, busy: 0.05};` in `look.ts`, plus `cool: 0.05` where needed. (B44)
14. **A video's own rule may bring back a dark stretch when you approve it.** Video 21 has a storm lit by a
    lighthouse, lanterns and lightning, then bright sun for the why line
    ([V6](../../src/videos/21_upside_down_cannon/RULES.md)).
15. **The mood range needs both ends.** Painted skies are unlit, so a night beat needs a night backdrop (for
    example `AlpBackdrop sky="night"`) with `MOOD` 0.95-1; `EV_AT(f)` lifts the brightest beat.
16. **A flashback grade:** export `FLASHBACK = (f) => 0..1`. It blends toward sepia; normal colour returns on the
    first present shot.
17. **Grade shifts (day to night, calm to danger) land on a cut or a whip,** or slide over 14 frames during a move.
    No slow drifts.

## D. Sun, lamps and night

18. **One sun, low: 20-30 degrees above the horizon, lighting people from the side.** Never overhead.
    ([V12](../../src/videos/21_upside_down_cannon/RULES.md))
19. **Set the sun per shot with `SUN_OFF(f)`:** low across the frame outdoors, over the camera's shoulder on
    reverses, through the windows indoors. ([26](../references/26_NAPOLEONIC_KIT.md))
20. **Keep the window wall in frame indoors.** The light needs a visible source.
21. **`SunBeams` with `k` 0.15** (0.32 blows out a face). **`SunGlow`** is a hard disc about 10 degrees up with
    nothing in front of it.
22. **`LampLight` and `Lantern` at `power` 1-3;** headlamps throw a warm pool. Why: power 9-13 turns night into day.
23. **A night has two colours and its lamps:** blue on at most 60 % of the coloured pixels, warm on at least 30 %,
    at least 2 lamps with pools, faces near white on the lit side, and red stays red near a lamp.
24. **A night room keeps a small bulb (lamp 0.2), uses `TOD` 'indoor' and a cool wall.**
25. **Flames and other glowing things are unlit** (`MeshBasicMaterial`, no tone mapping). Why: a lit flame washes
    out to pale pink.
26. **The engine lights warm colours much brighter and oranger than the hex suggests.** Check a still.

## E. Shadows

27. **Shadows lose saturation and turn cool,** never orange on orange. How deep they are is rule 52.
28. **The sun's shadow box covers the whole frame** and moves only in whole shadow-map texels
    (`snapToShadowTexels`). Why: shadow edges shimmer otherwise.
29. **No screen-space noise in anything that shades the world:** a fixed 9x9 filter
    (`src/engine/look/shadowFilter.ts`) and AO at full resolution. Why: noisy shadows flicker under people.
30. **Thin casters (under about 5 cm: rails, bars, mullions, wires) get `sh={false}`.** Why: they flicker.
31. **Seat people on a dark contact ellipse; SSAO radius 0.3 m.** Export `SEAT_V12 = true` to turn it on. Why: a
    0.9 m radius leaves a pale box round the feet (find it with exp `ao=0` and `aodbg=1`).
32. **Light shafts drawn as planes are off** (exp `shaft` brings them back). Why: they cross faces in close shots.

## F. Depth blur, haze, sky and bloom

33. **Faces and wides are sharp.** Blur behind people is at most 6 px at MS, 8 px at CU and 12 px on night lamps;
    DEPTH at most 12. `export const BLUR_V12 = true;` sets this blur (`cInfScale` 0.3, `farStart` 1.3, cap 8 px);
    `depth_max` in `LIGHT_LIMITS` sets the upper limit of the check. See rule 51. (B48)
34. **Keep a busy background quiet by design, not by blur.** Blur is the last 20 % of separation.
35. **Distance fades:** darks lift and contrast falls with distance; far haze is a tint toward the horizon colour
    with nothing near-black. `HAZE_V13` is opt-in. ([30](../references/30_BLENDER_PIPELINE.md))
36. **A painted sky:** a gradient plus soft three-tone clouds, no outline (`SKY_V13`, opt-in).
37. **Bloom only on real lights, gold, hot metal and the sun** (threshold 0.92). Costumes never bloom. Why: a
    milky glow puts a halo on anything slightly bright.
38. **Film grain (`LOOK_NOISE`) is on in a plain render.** Why: a slow sky gradient bands in 8 bits. The finish of
    rule 51 has no grain; if a sky bands there, say so at the review instead of turning grain back on.
39. **A big hit flashes the frame for 2-5 frames; fire, sparks and lamps light the ground near them.** The shape of
    a flash is rule 47.
40. **`export const LAMP_GLOWS = false;` in a story without street lamps.** Why: the glows hang in the sky as
    blurred suns.

## G. Grade (opt-in)

41. **Give the picture a white point:** gain 1/0.94 after tone mapping, top of curve 1.0, head highlights at least
    0.98. Turn it on with `export const GRADE_V12 = true;` or exp `g12`.
42. **Stop adding saturation:** with `GRADE_V12` the grade's saturation is about [0.80, 1.10, 0.85] and vibrance
    0.12, with none above luma 0.8.
43. **Targets, not checks:** exposure follows threat, white balance follows place, saturation runs opposite to
    brightness, and the payoff gets the widest contrast.

## H. The light check

44. **`./ricks light <video> [label]`** reads the stills, or the render `out/<video>_<label>.mp4`. It fails BG over
    0.53 (aim at 0.45), DEPTH under 4.5 (or over `depth_max` when set), COOL under 0.12 and BUSY over 0.032. On a
    render the colour script must also show a cool stretch, a warm stretch and a mood range. `LIGHT_LIMITS` in
    `look.ts` overrides a limit for one video. The check has a ceiling but no floor: make sure by eye that stills
    do not get darker from round to round.

## I. Toon shade, flashes and lens cards

From rebuilding one fast, bright, comic Short shot for shot
([37](../references/37_LEARNINGS_FROM_A_REBUILD_STUDY.md)).

45. **In a flat toon look, signature surfaces carry their own shade colour:** a two-tone material picks the lit or
    the shade colour by the direct light (`twoTone`, `faceMat` in `src/engine/stick/rig.tsx`). Keep the shade share
    partial (65 %, not 100 %). Not for a softly lit style. Why: light, bloom and tone mapping pull a hot colour to
    pastel, and a full-colour shade tints a whole turned face. (37 A5.2)
46. **Effects that are matter do not glow:** smoke, dust and foam are matte in the set's colours; only fire, sparks
    and flashes emit. (37 A5.3)
47. **A flash is a white shape that grows and decays:** an opaque core with colour only at the edge, the
    surroundings dropping toward silhouette. Never a full-frame wash. (37 A5.4)
48. **Lens cards (grade, veil, wipe) are double-sided and placed from this frame's camera**
    (`src/engine/stick/lens.tsx`: `LENS`, `lensPose`, `Grade`). Check every full-screen card on a render. Why: a
    one-sided card can face away and grade nothing. (37 C2, C3)
49. **Render order decides whether a glow shows.** A backdrop drawn later can paint over a glow card. (37 C4)

## J. The picture finish (`SZ`)

These five rules are switched on by one line in the video's `look.ts`: `export const SZ = true;` (the template has
it). They work only in the Blender set render, which a video with a `blender_set.json` gets
([41](../references/41_BLENDER_SET_KIT.md), [45](../references/45_SZ_LOOK_SWITCH.md)); a plain render
cannot reach these numbers. Do not fake them with a round blur or a contrast curve. A set's own values go in
`look_sz` and `composite_sz` of its `set.json`. `tools/check_sz.py` measures the targets and only reports. Detail:
[44](../references/44_LEARNINGS_FROM_VIDEO_23.md) section F.

50. **Motion blur on everything that moves:** each moving pixel smears along its own path by about half of what it
    travels in a frame (shutter 0.5). The tracked subject stays sharp; captions and labels are never blurred. (44 F1)
51. **Sharp and clean:** a light sharpen after the picture is put together (edge ring 8-14 % of a hard step), deep
    focus on every wide, lens blur only on a few still close-ups (at most 8 px), no grain. (44 F2)
52. **Deep shadows in the sky's colour:** lit ground is 1.9-3.9 times brighter than its shade; the shade keeps its
    blue (shade over lit about 0.2-0.3 red, 0.7-1.0 blue); a thin dark contact line under everything that stands;
    the darkest 1 % of the frame near luma 8-17, filled with colour, not black. A plain render's shade is only
    about 0.55-0.60 of the lit luma; `tools/check_sz.py shade` shows the gap. (44 F3, B72)
53. **The far distance is paler and flatter than the near, and highlights roll off:** at most about 0.5 % of the
    frame at luma 250 or more, the sun back to sky level within 100-130 px, water glare broken into small glints.
    (44 F4)
54. **Few pure colours:** people and props sit under full saturation; near-black stays about 1 % of the frame.
    Check: `tools/check_sz.py` and `./ricks light`. (44 F5)
