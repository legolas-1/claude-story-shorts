# 42. CARD v16 characters and the sample recurring hero

CARD v16 is how the card cast (`src/engine/chars_card`) draws every person. It is the engine default for every
video. To render the older v15 cast, put `export const CARD_V16 = false;` in the video's `look.ts`, or render once
with `RICKS_EXP=card15 ./ricks render <video> <label>`.

## The rules, and why

1. **Heads are lit balls, never flat discs.** The head shader (`headMaterial16`) turns from a warm cream lit side
   (`#fbf0e0`) through a soft terminator to a shade side, with a warm bounce at the bottom and a pale rim on the lit
   edge. *Why:* a head lit from the lens reads as a white plate.

1b. **Faces are cream, never blue.** The head has its own key (`keyH`), more frontal than the body's, so the lit
   side covers about two thirds of the visible face. The shade colour is the skin times `#c3c9dc` (a soft cool grey),
   and the face never goes fully to shade (a warm floor of 0.18). Eyes, brows and mouth always sit on cream.
   *Why:* with a side key and a saturated blue shade, most faces read lavender.
   **Check:** `tools/face_colour`. Every face should measure hue 25-50, saturation under 0.25, blue share under 0.5;
   the tool flags a face whose hue is 190-260 or whose blue share is over 0.5.

   ```
   npx tsx --tsconfig src/videos/<video>/tsconfig.json tools/face_colour/heads.ts <frames> > h.json
   .venv/bin/python tools/face_colour/faces.py h.json <stills in the same order>
   ```

   For a still rendered with a camera override, set `CAM='{"p":[x,y,z],"l":[x,y,z],"fov":34}'` on the first command.

2. **One key for people, from one side of the screen.** Heads, bodies and hats take their light from `KEY_GLSL`:
   the side of the screen the face sun is on, from above and a little in front. *Why:* a lens-side face light keeps
   faces bright but kills the turn. A screen-side key keeps both, and everyone in a frame is lit from the same side.

3. **Small black eyes; the brows act.** Eyes are small solid ovals with no whites. They become a half-lidded "D", a
   `>` `<` squint, or closed arcs. White eyes with a pupil are for `shock` only. Brows are thick tapered slabs.
   Mouths are small and varied (smirk, line, smile, grumpy box of teeth, open shout, "o"). The table is `EXPR16` in
   `face16.ts`. *Why:* at phone size the brows and the eye shape carry the emotion; big round eyes all look equally
   startled.

4. **Nobody is bald under a hat.** Every person gets hair (`Hair16` in `parts16.tsx`): a scalp under the hat down to
   a hairline above the brows, spikes below the hat's edge at the sides and back. `hairStyle`: `'spiky'` (a spiky
   fringe, for the young), `'tufts'` (the default), `'bob'` (side locks and a back bob), `'none'`. Colour: the look's
   `hair`, else its moustache colour, else a dark brown. *Why:* hair tufts are half of a silhouette; a head under a
   hat with no hair looks like an egg in an egg cup.

5. **Slim capsule bodies on longer stick legs.** `DIMS16` in `pose.ts`: hips at 0.40 m, head radius 0.235 m on a
   short dark neck. Acts and pose tracks are keyed on the v15 body; `posePt` moves every hand to the same landmark of
   the new body. `fat` gives a rounder belly. *Why:* a chubby egg with buttons reads as a toy; slim torsos on long
   legs read as grown people.

6. **Clothes in layers.** Costume pieces: `waistcoat` (open in a V over the shirt, `vestCol`), `neckerchief`
   (`scarfCol`). `cuffs` gives thick trouser legs with turned-up cuffs. Boots are big, with an ink edge. Ink stays on
   people only.

7. **No beards.** v16 draws none, whatever the look says. Faces are told apart by moustaches, noses, brows, hair
   and hats.

8. **Moustaches are clean bold shapes** (`mousStyle` plus the `moustache` colour; drawn by `mous16` in `face16.ts`):
   `walrus` (big, droops over the upper lip), `handlebar` (curled tips), `pencil` (a thin line), `chevron` (a bushy
   wedge). Use one only on the types it fits.

9. **A hat for each type, modelled with thickness and an ink line** (`parts16.tsx`): an `officer` cap, a sou'wester,
   a flat cap, a `pompom` knit cap, a straw `boater`, a top hat, a wide `sunhat`, a round `sailorcap`. Bare heads
   get a full jagged `mop`. *Why:* the hat is the first thing that says who someone is at phone size. A peak must
   read as a peak, and nothing may hang over the eyes.

10. **An outfit for each type, so the silhouettes differ.** For example: a double-breasted coat with gold
   `epaulettes`; an olive `oilskin`; a striped jumper; a cream `cable` knit; a striped `blazer` with a `bowtie`; a
   `frock` coat to the knee (`cut: 'frock'`) open on a waistcoat (`frockfront`); a long dress (`cut: 'dress'`) with
   `puff` sleeves; a kid's `sailorsuit` collar. Bodies stay slim.

11. **Mitten hands.** Dark oval palms along the forearm with a thumb, not ink balls. Arms hang relaxed.

`src/engine/kits/seaside/cast.ts` is a full worked cast that uses every piece above.

## The sample recurring hero

A channel reads as one channel when the same hero comes back in every video. The kit ships one as a sample, in
`src/engine/kits/seaside/cast.ts`:

- `HUH_MARK`: the signature that never changes. A tangerine (`#ff7a1a`) peaked cap (`hat: 'huhcap'`) with a cream
  badge carrying a navy letter "H", and spiky dark hair.
- `HUH_HERO`: the full look. A warm white shirt under a slate-teal waistcoat, a brown belt, charcoal trousers with
  cream cuffs, dark boots.
- `huhHero({name: 'role', ...})`: the hero in a role. The role adds its own pieces; the cap and the hair always win.

**Make your own hero; do not publish with this one.** Copy the three definitions under new names and change:

- the mark's colour. Pick one loud colour and give it to nobody else in any cast. Tangerine works because it is
  the complement of blue skies and seas, so the eye finds the hero first even at thumbnail size;
- the hat and the badge. The letter "H" is drawn by `huhBadge` in `src/engine/chars_card/parts16.tsx`. Lettering on
  clothes is one letter or one word, with no punctuation
  ([44](44_LEARNINGS_FROM_VIDEO_23.md) C7);
- the clothes under it.

## Known limits

- Mitten hands do not curl round props: a grab puts the palm on the point.
- A hair bun shows as a bulge beside the head only from some angles.
- `cardJoints` (used by the camera checks) measures the v15 body unless the caller passes `DIMS16`.
