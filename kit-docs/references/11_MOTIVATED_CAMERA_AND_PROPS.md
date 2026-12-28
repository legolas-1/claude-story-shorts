# Motivated camera, word props and real-looking stock

Rules for every video. They sit on top of `09_ALWAYS_MOVING_CAMERA.md` (the camera still moves all the time) and
`10_LOOK_V7_ROOMS.md` (rooms and look). The example is `src/videos/12_receipt`.

## 1. Every move has a reason
The camera keeps moving, but every travel, roll and whip comes from the story:
- A travel goes **to the thing the voice names on that word** (section 3), or to the user who speaks or reacts.
- A roll comes on a reaction or a turn of the story (a laugh, a shock, "missing").
- A hit (a ring, a slam, a ding) shakes the thing that is hit, and the key gets `punch: true` (read with the `SZ`
  look switch on, as in the template). A camera kick fails the `NOKICK` gate in a new video
  (`44_LEARNINGS_FROM_VIDEO_23.md` E3). `12_receipt` has no `rules.json`, so that gate only warns there, and it uses
  `KICKS`.
- The slow push (creep) inside a hold is fine; it always goes one way.
- No move only to keep things moving. If a key has no word or action to land on, hold with the creep.

Write the reason in the take's `why`, for example: up to his No. 1 award on "sells".

A word that needs a very different view (a pocket seen down the counter aisle) gets a cut on that word, not a long
orbit: a 100 degree swing passes through a face. The same holds for a reaction right after a close prop shot: cut to
the face, do not travel past the other person's head.

## 2. No shake that the story did not ask for
- **No lurch at a cut.** The subject smoothing stays inside the take (`camera.ts` `smoothed`), and starts from the
  current frame's subjects.
- **Never half-follow a bounce.** A take on a person who hops uses `track: 32` (a slow subject average), so the camera
  does not bob with them. `bounceLandings(seed, f0, f1)` in `engine/chars/bounce.ts` gives the landing frames; give
  the user a fixed `seed` so they are known (`CLERK_SEED` in `12_receipt/layout.ts`). In a new video nobody bounces
  fast at all: the `BOUNCE` gate fails it (`44_LEARNINGS_FROM_VIDEO_23.md` D1).

The `SHAKE` hard gate (`engine/check/check_shake.ts`) watches how the framed point moves on screen. It fails when the
point reverses direction twice or more inside 1 s and comes back more than 6 px (on a 1920 px high frame). Kicks and
whips are excused. To run it alone:
`VIDEO=<video> npx tsx --tsconfig src/videos/<video>/tsconfig.json src/engine/check/check_shake.ts`; add
`SHAKE_RANGE=a-b` to print the score of each frame from a to b.

## 3. Word props: when the voice names a thing, it is in the scene and the camera goes to it
- Read the script for every concrete noun or picture word (dollar, drawer, door, clock, calendar, weather, sign,
  award, pocket). Each becomes a real object **in the set**, not an overlay or a cut-away card.
- The camera travels to it on that word (the travel peaks on the word), framed with the user who acts on it when
  possible, then goes back to the people.
- The object shows the story's state: the clock runs from nine to twelve while the guard sleeps, the calendar flips
  to FRIDAY on "By Friday", the drawer is nearly empty on "always short".
- Weather, time and place words: the camera moves up or across to a window, a clock or a sign that shows it.
- Frame a small prop with the user (`['prop:drawer', 'goldman']`, `'MS'`) or on its own at `'WS'`. A tiny prop alone
  at `'MS'` puts the camera so close that the next travel passes through a face (`CROPMV`) or into the counter
  (`CAMIN`).
- Register each prop as a camera subject in the video's `PROPS` in `takes.ts` (centre and half size).
- **Follow a moving thing; do not cut to each word.** Inside one run of sentences about one action, use at most one
  cut. Follow the mover with one key per moment (one prop box per key, since boxes are fixed), then ease back on the
  next word so the reaction joins the same shot. Stand the people who react where the follow and the ease-back find
  them, not beside the mover's path.
- **A moving prop never reaches the camera.** When a thing moves while someone talks about it, every key frames the
  thing where it is at that word together with the user, and the user stands on the camera side of its path, so
  it passes behind them. Give it a box in `PROP_BOXES` (`06_CHECKS.md`): the gate fails the camera inside it or
  within 0.6 m.
- **Held props stay above the ground.** Place a held prop from the holder's hand, lift it so its bottom clears the
  highest ground under it by about 10 cm, and push it a little toward the camera so it hangs in front of the holder,
  not through them. Its `PROP_BOXES` box catches any dip (`FLOOR`).

`12_receipt` shows all of this: its sign, award, drawer, dollar, register keys, door clock and desk calendar.

## 4. Stock looks like real goods: the branded goods kit
Shelves hold **made-up brands**, each with its own name, colours, picture, lettering and price:
`engine/kits/room/labels.ts` (21 brands in `BRANDS`) and `engine/kits/room/products.tsx` (`Goods`, `ShelfStock`).
- Real shapes per kind: cans with a lid and a label band, jars with a fill colour, bottles with shoulder, neck and
  cap, sacks, boxes with a printed front.
- Shelves are planned like a shop: each row holds one aisle, brands in blocks of 2 to 5 facings, a price tag on the
  shelf edge under each block.
- Never a row of one generic shape in random colours. `StockShelf` uses this kit by default.
- Do not use real brand names or logos.

## 5. Signs and labels fit their surface
A sign taped to an object fits inside that object's face: an opaque, inked card on the face, all words inside its
edges. Size the card from the face (a 0.44 x 0.26 m register front takes a 0.40 x 0.14 m card) and make the text fit
the card (`fit` shrinks it). Cut-out cards (`alphaTest`) draw no ink and do not hide the ink lines behind them, so do
not use them where they overlap other geometry.

## 6. No two faces in the same plane
Two faces that share a plane flicker (z-fighting) as the camera moves. Make every touching part step: uprights 1 to
2 cm proud, plinth set back, top board overhanging, the shelf lip a separate thin strip. Run `./ricks flicker <video>`
after set, ink, shadow, material or camera changes. It does not catch every z-fight, so look at stills of shelves and
counters too.

## 7. One take, not a run of cuts
The `PACE` gate fails three picture changes inside 2.0 s (`06_CHECKS.md`). To stage a list of things the voice runs
through quickly:
- One take that travels from the first thing to the last, then at most one cut on the next idea.
- Each travel to a new subject lasts at least 1.0 s. No `pullpush` to reveal a new subject: it reads as two pictures.
- A push in and an ease back out on the same subject is one picture.
- Put things the camera must show together close together in the set. Stacked, they fill the tall frame; 2 m apart,
  one becomes a small shape in a corner under bare wall.
- A person who reacts in the next key stands where the current key already frames them whole, or fully out of it;
  never half across the edge while the camera travels to them (`CROPMV`).
- Words a beat apart (about 0.8 s) leave no room for a 1 s travel each. Hold one framing that holds two of them, then
  make one longer travel that lands before the next word ends.
- Two things 9 m apart framed together look like toys in a huge yard: travel to the far one alone. A wide shot from
  the side can see past the end of the set; look at its stills.

## 8. Held props rest beside the head, in the hand
- A long tool at rest goes on the shoulder beside the head, the blade or head behind and outward, never across the
  face. The rig's `shoulder` field puts the arm there; lean the handle away from the head.
- A raised paddle, card or letter is in a raised hand: the rig's `handUp` field lifts the arm beside the head, and
  the prop hangs from that hand.
- Give every long held prop a `HELD_LINES` entry (`06_CHECKS.md`), so the gate catches a handle through the head.
- A card the voice is about is big enough to read in a medium shot (0.6 m, not 0.36 m), and the user next to it
  stands to its side as the camera sees it, not in front of it.
- Pose a held prop in the holder's own frame (the direction they face the camera), not in the world, and keep it 5
  to 6 cm behind the hand, away from the lens. People are drawn turned to the camera, so a prop fixed in the world
  crosses the face from the next camera angle.
- After the action the prop goes back to rest. When the holder is far and off-centre in a wide shot, put the tool
  down instead of holding it.

## 9. A raised card or flag reads as the right country
A card or flag that stands for a country is that country's flag drawn right (for India, `tricolour()` in
`kits/india/paint.ts`), or a sign with words (STOP). Never a plain colour field with one mark that matches another
country's flag: a white card with a red dot reads as Japan.

## 10. Who someone is, shown where it is true
A line that says who someone is or what they plan shows them where that is true. "He's a Paris furniture dealer"
is shown in his Paris shop (name board, chairs on show with prices), not in the yard where the story found him, and
the plan is an action there. Build that place, even for 3 s.

## 11. Following someone who walks: `track: 40`
Use `track: 40` (the subject smoothed over about 1.33 s either side) on every key that follows a person walking,
climbing or running. With `track: 20` the walk's small up-and-down reaches the camera and shadow edges flicker under
it. Keep 20 for people who stand.
