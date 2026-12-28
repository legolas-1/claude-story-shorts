# Camera grammar

How the camera behaves in the reference Shorts this kit is modelled on (1080 x 1920, 30 fps, about 65 s each), as
numbers to aim for. The targets a render is checked against are in `09_ALWAYS_MOVING_CAMERA.md`; the reason for each
move is in `11_MOTIVATED_CAMERA_AND_PROPS.md`.

## 1. Method
(Retired. The measuring scripts are not part of the kit.) One lesson stays: a fast camera move and a 3 to 6 frame
dissolve both look like a cut to a simple detector. Check by eye before you trust a cut count.

## 2. The grammar in numbers

| Measure | Reference Shorts |
|---|---|
| true hard cuts | about 1 per video |
| short cross-dissolves (3 to 6 frames) | 11 to 17 per video, at changes of place or time |
| average shot length | 3.4 to 5.0 s (mean 4.2 s) |
| camera moving faster than 10 % of the frame width a second | 73 to 83 % of the time |
| any drift (over 2 %/s) | 96 to 100 % of the time |
| distinct moves | about one every 2.2 s |
| move types | push-in 53 %, pull-back 22 %, tilt or crane 13 %, pan, truck or arc 12 % |
| median move length | 1.1 to 1.5 s |
| median hold between moves | about 0.4 s, and the hold still creeps |
| speed peak inside a move | about 40 % of the way through: soft start, longer settle |

What the moves do:
- **Push-in is the default.** It lands on the narration word, so the subject is reached on its noun or verb.
- **Pull-back is a reveal.** It is often fast and swings onto the next subject.
- **Subject to subject is travel, not a cut:** a push or pull combined with an arc or a pan.
- **Follow the action:** tilt down with a thing that falls or pours, then pan or pull back to the next subject.
- **Ease:** a move ramps up in about 0.3 s and settles more slowly. No linear moves, no hard stops. Fast moves carry
  motion blur.
- **Hidden cuts** (a whip through the sky, an object passing the lens) appear only where the staging has to change.
- **Hard cuts are rare:** into a reaction on the last word of a set-up, or on a switch of mood.
- Alternate push and pull. Do not push twice in a row on the same subject.

## 3. Patterns worth copying
1. **Three subjects in 3 s, one camera.** Open on a person, push fast onto the object the voice names, creep on it,
   then whip-pull back to the wide room on the next phrase. Cut once, to the reaction.
2. **Reveal by pulling back.** From a close-up, a quick pull-back shows a second person at the frame edge. Keep
   pulling and arc so the background swings in, then push in on the face for the reaction. No cut.
3. **Follow, then find.** Tilt down with the action to where it lands, pan and pull back to the far subject, then one
   long push-in to it that eases out. One take of 5 s holds four moves.
4. **Creep that turns into a push.** A slow creep on the hero object for several seconds speeds up into a push and a
   crane down to the detail the voice names.

## 4. Automatic counts
(Retired.)

## 5. Rules for the kit's camera
The camera is written as `TAKES` in `src/videos/<video>/takes.ts` and run by `src/engine/camera/camera.ts`.
- Aim for an average shot of about 4 s. Edit only at a change of place or time, or on a punchline.
- Inside a take, travel between people on the word: push in on the speaker, pull back with an arc or a pan to the
  next one. Ease so the speed peaks about 40 % of the way through.
- Never hold still. Creep or drift the camera all the time, at roughly 10 to 40 % of the frame a second.
- Changes of scene are short dissolves (`CAMERA.dissolve`, in frames) or a whip that hides the change, not bare cuts.
  See `09_ALWAYS_MOVING_CAMERA.md` section 5.

## 6. First use
(Retired.)
