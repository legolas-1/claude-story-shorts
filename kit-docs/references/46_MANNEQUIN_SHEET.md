# 46. Movement from a mannequin sheet

Use this when a person has to do something the kit has no ready gesture for: a fumble, a balancing act, a big
laugh. You let ChatGPT draw the movement as a sheet of small grey figures, and the kit turns the sheet into the
movement of your character. You need any ChatGPT account.

Look at the ready gestures first (`kit-docs/library/characters/CHARACTERS.md`): waving, laughing, pointing, walking
and many more need no sheet.

## 1. Get the sheet from ChatGPT

Paste the text below into ChatGPT. Change the two lines in CAPITALS at the end: who it is, and what happens in which
pose. Claude can write those two lines for you: tell it the moment in your script.

```text
You are a senior character animator. Reply with ONE complete SVG file in a single code block and no other text. It is
an animator's pose sheet of a grey jointed artist's mannequin acting one continuous action in 24 key poses.

SHEET: width 1800, height 1200, white ground, 6 columns x 4 rows of 300 x 300 cells, time order left to right then top
to bottom, a thin #cccccc border on each cell, the cell number 1-24 in small grey text in the cell's top-left corner.
Same scale in every cell and the same floor line 270 px below the cell top.

FIGURE: a mannequin about 215 px tall when standing, seen from the front, built only from simple grey shapes: round
head #9a9a9a radius 34, bean-shaped torso #8a8a8a, each upper arm, forearm, thigh and shin a separate straight <line>
with stroke-linecap round, stroke-width 14, stroke #777777, small round hands #666666 and small oval feet. The bones
keep their length in every cell: upper arm 46 px, forearm 44 px, thigh 34 px, shin 34 px. Elbows and knees really bend.

JOINT DOTS: on every pose draw exactly six solid circles of radius 6 with no stroke, last in the cell so nothing hides
them: head centre fill #FF0000, belly centre #0000FF, the figure's own left hand #00C000, its own right hand #FFD800,
its left foot #00D0FF, its right foot #FF00FF. Its own left is on the right side of the picture. Use these six colours
for nothing else.

Use real animation principles: anticipation before each big move, arcs for the hands, weight shifts in the hips and
feet, no symmetric poses. Make every pose clearly different from its neighbours and make the 24 poses read as one
smooth motion.

WHO: A STOUT OLD SEA CAPTAIN.
THE ACTION, about 4 seconds: POSES 1-6 HE LEANS BACK AND LAUGHS, HIS RIGHT HAND ON HIS BELLY. POSES 7-10 HIS PIPE
SLIPS AND HE GRABS AT IT WITH BOTH HANDS. POSES 11-12 HE CATCHES IT LOW, KNEES BENT. POSES 13-18 HE STRAIGHTENS UP.
POSES 19-24 HE POINTS TO HIS LEFT AND HOLDS IT.
```

Save the answer as an `.svg` file in your video's folder, for example `src/videos/30_my_story/laugh.svg`. Look at it in
a browser: the poses must read as one movement. If they do not, tell ChatGPT which pose is wrong.

A picture (PNG or JPG) of such a sheet works too, as long as the six dots have these colours.

## 2. Turn it into numbers

```bash
.venv/bin/python -I tools/pose_dots.py src/videos/30_my_story/laugh.svg --rows 4 --ts src/videos/30_my_story/poses_laugh.ts
```

It must say `24/24 cells complete`. `--rows 4` matters: without it the tool expects 5 rows. When a dot is missing, the
line names the pose and the joint, and `laugh_overlay.png` marks it: ask ChatGPT to fix that pose.

## 3. Put it on a person

Copy `src/videos/23_sea_train_long_legs/posetrack.ts` into your video's folder. Then, in `stage.ts`, say on which
second each important pose lands. Tie the seconds to spoken words, so the movement hits with the voice:

```ts
import type {CardLook, CardP} from '../../engine/chars_card/card';
import {makeTrack, trackKey} from './posetrack';
import {SHEET as LAUGH} from './poses_laugh';

const CAPTAIN: CardLook = {name: 'captain', coat: '#2b56c4', trim: '#f2b632', pants: '#1f3a8a', hat: 'captain'};
// [pose number, second]: at least the first and the last pose; add one for every pose that must hit a word
const laugh = makeTrack({sheet: LAUGH, view: 'front', anchors: [[1, 2.0], [12, 3.4], [21, 4.6], [24, 5.2]]});

// inside stage(f): the person as usual, plus `track`
const who: CardP = {card: CAPTAIN, who: 'man', p: [0, 0, 8], cact: 'idle', expr: 'happy'};
P.push({...who, track: trackKey(laugh, f / 30, who, f, 0) ?? undefined} as unknown as PersonP);
```

- It works on the card people (a person with a `card:` look), not on the older `who: 'youngman'` figures.
- `view: 'side'` with `facing: 1` or `-1` is for a figure drawn from the side.
- Outside the anchors the person goes back to the normal gesture (`cact`) by itself, over 6 frames.
- `hop: false` keeps the feet where the story puts them, for a person who rides or climbs something.

A finished use: the captain's laugh in the sea train example (`captrack.ts`, `poses_captain_laugh.ts`). His sheet also
had dots on the shoulders and elbows, so it has its own reader; six dots are enough for most moves.

## 4. Check it

Run `./ricks check <video>` (the `BOUNCE` gate fails a movement that is too fast) and look at a few stills in the
middle of the move: `./ricks stills <video> 90 100 110`.
