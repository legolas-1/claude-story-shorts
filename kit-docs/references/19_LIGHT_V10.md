# 19 — LIGHT v10: lit rooms, dark fields behind heads, a colour script, depth

LIGHT v10 is the engine's default light. Its aim: a white head is the brightest thing in its part of the frame,
shadows are cool, the background is softer than the subject, and the light changes with the story.
`RICKS_EXP=v9 ./ricks render <video> <label>` renders the look before v10, for a comparison.

## 1. The measures

`tools/check_light.py` measures every third frame of a render, or a set of stills, with the caption band left out.

| Measure | What it is | Fails |
|---|---|---|
| BG | median brightness of the frame without the white heads | above 0.53 (aim for 0.45 or under) |
| DEPTH | sharpest tiles over softest tiles | under 4.5 |
| COOL | share of dark pixels that are blue | under 0.12 |
| BUSY | share of neighbouring coloured pixels whose hues differ by more than 50 degrees | above 0.032 |
| SCRIPT (renders only) | over 3 s windows sliding by 1 s: a cool stretch, a warm stretch and a mood range | cool stretch above -0.10, warm stretch under +0.07, or brightness spread under 0.15 |

A video with a brighter look can loosen limits in its own `look.ts`:
`export const LIGHT_LIMITS = {bg: 0.62, busy: 0.05};`. Only the named keys change (`bg`, `depth`, `depth_max`,
`cool`, `busy`, `cool_stretch`, `warm_stretch`, `mood`).

## 2. What the engine does (`src/engine/look/look.ts`, `premium.ts`, `render/Video.tsx`)

- **Cool fill, warm key.** Day and golden keep the warm sun. The sky fill and ambient are blue (`#a6b2e6`,
  `#aeb8e2`) and 0.7 to 0.75 as strong, so the shadow side of a room goes blue-grey.
- **No white halo behind heads.**
- **Field darkening.** What lies behind the subject, from 1.15 to 2 times the focus distance, is darkened by up to
  30 %. Paper-white heads are left out, so a head never goes grey.
- **Depth blur.** The far blur starts at 1.05 times the focus distance and may grow to 32 px. The floor near the
  camera stays sharp.
- **Grade.** Shadows are pushed blue and mids are a little lower. The highlights are untouched, so heads stay white.
- **Night tint on characters** is 0.15 times the night amount: heads stay white at night and the world goes blue.
- **One lamp rig per room.** A video's `look.ts` may export `INTERIOR_AT(f)`. It returns the lamp rig for the room
  on screen at frame `f`, or `null` outside lamp-lit rooms, with `lampGain` and `fillGain` per room. The comment in
  `src/videos/_template/look.ts` shows the fields.

## 3. Rules for every new video

1. **Write the colour script first**, at the top of `look.ts`: one light per story beat, changing on the turns.
   Use `TOD` (`day`, `golden`, `workshop`, `indoor`), `MOOD` (night, 0 to 1) and `INTERIOR_AT` (lamp-lit rooms).
   - Plan at least two temperature turns (warm sun or lamp, neutral day, cool night) and two kinds of light.
   - Short cool beats are not enough for the pixel check. It needs about 8 s of strongly blue light in all: a
     night, a cold grey day (`MOOD` about 0.6), or blue walls in cool light.
   - The mood range needs a dark stretch and a bright one. A night place needs a night backdrop, because painted
     skies are unlit. `EV_AT(f)` in `look.ts` lifts the light for the brightest beat (for example 1.14).
   - A night room keeps its bulb small (lamp about 0.2), uses `TOD` `'indoor'` and has a cool wall colour (grey
     plaster, not beige). `'workshop'` shifts hues warm and the room stops reading as night.
2. **Walls behind heads are dark or coloured, never pale cream.** Use deep teal, sage, blue, damask red or wood.
   A pale wallpaper behind a white head measures about 0.70 on BG; teal, sage or blue measure 0.32 to 0.53.
3. **A lamp-lit room has a lamp you can see** (a hanging bulb, a chandelier, a desk lamp), and the lamp strength
   fits the room. A pale room takes less lamp (`lampGain` about 0.5). A dark red or wood room takes more lamp and
   fill (`lampGain` 3, `fillGain` 5), or it goes muddy.
4. **Make depth with the camera.** Put the camera low on some takes (chest height, looking up a little). In a few
   shots per video, put one foreground thing near the lens and off the faces: a chair back, a crate, a lamp.
5. **Walls are still dressed** (`10_LOOK_V7_ROOMS.md` section 9). The darker wall carries frames, shelves and signs.

## 4. Checks

- `./ricks check <video>`: the **SCRIPT** gate prints the light every 0.5 s (`LIGHT: 0.0 day | 3.5 lamp | ...`).
  It fails when there are fewer than two temperature turns or fewer than two kinds of light. It is a hard fail for
  a video whose `look.ts` exports `INTERIOR_AT` (the template does).
- `./ricks light <video> [label]`: the measures of section 1, on `out/<video>_<label>.mp4` or, with no label, on the
  last stills. `./ricks stills` and `./ricks render` also run it at the end and report it; they delete nothing.
- `./ricks walls <video>`: the bare-wall gate, on blur-free stills (exp `dof=0`), because lens blur hides set
  dressing on purpose. `./ricks walls <video> <label>` runs it on a render as a warning only.
  `tools/check_walls.py` counts an ink edge as a step of 18 % of the brighter neighbour, so dark rooms are judged
  like bright ones.

## 5. Tried and taken out

- Strong edge darkening of the light pool: dark frame corners and grey heads on close shots.
- A warm highlight tint and a lower top of the curve: cream-grey heads.
- The full lamp in a pale room: the wall washes out.
- A real point light for every lamp in a room: slow, and every light recompiles the shaders.
