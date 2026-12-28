# 37. Learnings from a shot-for-shot rebuild study

A 74 s reference Short was rebuilt shot for shot over eleven rounds, judged by seven role critics. This page keeps
what carries over to any new video. Reusable code from the study is in `src/engine/stick/` and
`src/engine/kits/pirate/`.

How to read it:

- **These are principles, not laws.** Each says what to aim for, why, how to check it and when not to apply it. If a
  beat needs the opposite, do the opposite on purpose and write down why.
- **Numbers are starting points measured on one reference:** a fast, bright, comic 3D Short with hard-edged toon
  paint at 30 fps. Values marked `(ref: ...)` are that reference's. Measure your own reference before you adopt one.

## Part A. Craft, by role

### A1. Director: story clarity in every frame

1. **One subject per frame, and nothing louder than it.** On a phone the eye lands on the highest contrast first.
   *Check:* at about 160 px wide, the first thing you see is the face or the story object. *Not when:* the shot is a
   planned reveal.
2. **Every spoken verb gets a visible act, on its word.** A verb with no act is a dead patch. *Check:* underline the
   verbs in the script; write the frame and the body part for each.
3. **Show the cause before the effect.** A puff or flash with no visible push, hit or spark reads as random.
   *Check:* the causing pose is on screen in the frames before every effect.
4. **The payoff frame is the biggest.** Pulling away on the punchline deflates it. *Check:* the subject is not
   smaller on the payoff frame than earlier in the shot. *Not when:* the gag is a reveal of scale.
5. **Faces to the audience, bodies to the work.** We read feeling from eyes and mouth. *Check:* both eyes and the
   mouth are visible on each key pose, unless hiding them is the joke.
6. **A group is individuals.** Three people doing one move at once read as one lifeless shape. *Check:* per group
   shot, one line per person (when, what, which face), plus one who is different or late.
7. **Plant what pays off.** The final gag lands harder if its object was seen clearly early. *Check:* find the
   first clear appearance of the last image's object.

### A2. Cinematographer: where the lens is and how it moves

1. **Every camera position and move has a reason** ([11](11_MOTIVATED_CAMERA_AND_PROPS.md)). *Check:* for each
   move, write in a few words what it reveals or stresses, and its start and end size.
2. **Holds still breathe.** A locked frame in a lively Short reads as a freeze. Use a slow push, drift or float
   toward what the line is about. *Not when:* stillness is the beat; then keep the people alive inside it (D1).
3. **A whip is a journey of several frames, with something in the middle frames.** A one-frame jump reads as a
   glitch. *Check:* step through each whip; every frame shows something nameable, and the speed rises then falls.
   `(ref: 7-9 frames; this kit now uses 12-25, see 44 E2)`
4. **Land in the composition.** A whip that lands and then re-frames looks like a correction. *Check:* the first
   sharp frame after a move works as a still.
5. **Keep the horizon or wall line low on a tall frame.** A high horizon wastes the top and squeezes the faces.
   `(ref: 35-45 % from the top)` *Not when:* top-down or high-angle story shots.
6. **Three-quarter beats square-on.** A turned object shows depth and two faces. *Not when:* a frontal gag, a sign
   that must be read, a symmetrical standoff.
7. **Arrive wide enough to say where we are, then go in.** A new place opened on a close-up disorients.
8. **The lens never enters a thing.** A camera inside a barrel, head or mast gives black or garbage frames.
   *Check:* sample the camera path every frame for near objects.
9. **A foreground object near the lens adds depth,** but only where the story names the object. A random blob is
   clutter.

### A3. Production designer: what the world is made of

1. **One model per story object, used everywhere.** The viewer tracks *the* object. Build it once with its surface
   marks and scale it; cut variants (wedge, stack, broken) from the same model.
2. **Size props for the gag, not for the floor plan.** *Check:* measure the prop against the head in the reference
   frame, not in world metres.
3. **Surface patterns name the material, and need contrast.** Long planks read as wood; short staggered boards read
   as bricks. A smooth low-contrast wall also makes a correct camera move look dead.
4. **Damage and cloth are objects with a dose.** A crack is a thin dark gap with a lit edge, in the surface's own
   colours. Lines look like pencil; overdone cracks look like holes.
5. **In a bright toon style, nothing pure black or mirror-gloss.** It reads as a hole or a glitch. Use dark grey,
   satin, one broad highlight. *Not when:* the style is graphic or noir.
6. **Thin, dark rigging never crosses a face.**
7. **Decide what sits behind the head.** A wall edge, mast or horizon through a head at the chin or eye line is the
   most common framing fault. Move the set, not the actor.
8. **Watch hats and big heads.** Oversized heads swallow hands raised to the face, and held props can sit inside the
   head outline. *Check:* test raised arms, held props and hats on each character at final size before animating.

### A4. Character animator: bodies that act

*This was the biggest gap in the study and the biggest gain once fixed.*

1. **Every contact is three moments: reach, contact, give.** The hand arrives first, the prop is held for exactly
   the contact frames, and the body answers. A prop that moves without a hand breaks belief.
2. **Feet own the ground; hips carry the weight.** Plant feet as world points (`footL` / `footR` in
   `src/engine/stick/rig.tsx`) and solve the hips from them. Sliding feet look weightless.
3. **Anticipation, action, follow-through.** The wind-up goes opposite to the move and lasts about as long.
4. **Nothing is frozen.** Use moving holds: a breath, a blink, an eye dart, a weight shift. `(ref: never still
   longer than about 6 frames; a slower style can hold longer)`
5. **Effort shows in pulses.** "Hard" or "stuck" reads only through repeated tries that grow.
6. **Faces change on the words; eyes lead the head.** A small opposite expression just before a change sells it.
7. **Turned, bent, uneven.** A square-on, symmetric, arms-down pose looks like a mannequin. Give a spine lean, a
   head tilt, uneven limbs, and a reason for each hand.
8. **Confidence is stillness.** The one in control moves less than everyone else in the frame.
9. **Size the acting to the shot.** Small in frame means body acting; close means face acting.

### A5. Lighting and colour

1. **Measure colour, do not eyeball it.** A sampled hex against the reference's hex settles in one round what
   guessing does not settle in three.
2. **Flat toon paint carries its own shade colour.** Light, bloom and tone mapping pull saturated hues to pastel
   and shade to grey. Use a two-tone material (a lit and a shade colour) on signature surfaces only (`twoTone`,
   `faceMat` in `src/engine/stick/rig.tsx`). *Watch:* too much shade colour turns a face away from the sun all cyan.
3. **Effects that are matter do not glow.** Smoke, dust and foam are matte and take the set's colours. Only fire,
   sparks and flashes emit.
4. **A flash is a white shape that grows and decays, not a bright frame.** An opaque white core, colour only at the
   edge, a few frames of growth, a decay, the surroundings dropping toward silhouette.
5. **Keep a dark mass and fixed anchors.** Lock anchor colours per set (sky, sea, floor) and sample every shot
   against them.
6. **Correct in half steps and re-measure.** Move half the gap, render, measure again.

### A6. Editor: time, cuts, captions

1. **Keep timing in frames, and read it back from the render.** Times in seconds round differently.
2. **Every hard cut is planned; anything else that jumps is a fault.** *Check:* a frame-change plot shows every
   one-frame spike; each must be a planned cut or flash.
3. **A dissolve is a real tool; use it on purpose.** Two layers, each with its own staging. The incoming shot opens
   on a clean frame.
4. **Caption grouping is part of the rhythm.** Group by the spoken phrase and land the punch word on its own card.
5. **Life between the beats is the real gap.** Eases that park the camera at each beat, keys that halve a whip's
   speed and holds with no inner motion make a video feel dead after every beat is right. Removing stops helps more
   than adding motion. Aim for your reference's median frame change, not above it (`tools/check_motion.py`).

### A7. VFX: effects with a cause, a size and an age

1. **Effects come out of their cause and travel away from it.** Dust comes out of the cannon on each thump; it does
   not appear in the air.
2. **More force means more emission, not a bigger blob.** Each hit adds its own burst.
3. **Smoke has ages: lumps, drift, haze.** Many small soft lumps, then thinning, then a haze that crosses the cut.
4. **Never cover the actor the effect is about.**
5. **One recipe per effect for the whole film.**
6. **Write effect sizes as numbers** (percent of the frame width, count, hex) and check them beside the reference
   frame at the same timestamp. "Bigger" overshoots.

## Part B. Process and tooling

### B1. Judging work

1. **Judge with a panel of production roles, not one score.** Director, cinematographer, production designer,
   character animator, lighting and colour, editor, VFX. One judge averages everything into "looks okay"; a role
   critic finds what its craft sees. `tools/critic_brief.md` is the brief; `tools/critic_merge.py` merges the
   reports.
2. **Keep the same judge across rounds.** Scores compare only when the model and the brief are the same. Decide up
   front what happens if the judge is unavailable.
3. **Give critics frames that show motion, not only stills.** Contact sheets every 0.5 s cannot show animation. Use
   every real frame.
4. **Ask each critic to re-check its own last report.** Otherwise workers chase a critic's mistake for a round.
5. **The human eye outranks the panel.** Show a side-by-side to the user early.
6. **Pick a gate that can be reached and measured.** A high SSIM against a hand-built rebuild is a ceiling, not a
   fault: use SSIM as a guide only. Estimate the number of rounds before committing to "every role 9 or more".

### B2. Measuring instead of guessing

1. **Every-frame strips:** yours on top and the reference below, one strip per second, every frame. The single most
   useful review picture (`tools/sheet.sh` tiles frames).
2. **Per-frame motion** (`tools/check_motion.py`): the median change, the calm share and one-frame jumps. A list of
   the exact dead frames fixes what "keep it moving" does not. It barely sees camera moves over plain surfaces, so it
   is a guide, not a judge.
3. **Seam checks:** look for camera jumps at shot joins, and allow-list the planned cuts.
4. **Sizes, colours and timings as numbers.** Head width as a share of the frame, sampled hex, frame numbers.

### B3. Running parallel workers

1. **Split by contiguous shot ranges; each worker edits only its own shot files in its own copy.** Shared files
   belong to the coordinator.
2. **Seams belong to both neighbours.** A camera key that ends one shot starts the next. A change to a shared
   component must reach every copy that uses it at once.
3. **Workers need their own frame review loop:** render the range, make strips, measure, fix.
4. **Share one render lock when resources are tight** (a `mkdir` lock). Parallel renders can fill the disk.
5. **Clear the bundle cache for range renders** (`--bundle-cache=false`). A stale bundle silently shows an old shot.
6. **The brief carries the why, not just the list.** Workers fix causes when told why a thing looks wrong.

### B4. Resource hygiene

- Check free disk before each render (`./ricks render` needs 3.5 GB) and delete your own intermediates after use.
- If `node_modules` goes missing, run `npm ci`. Read a failing render's real error before retrying.
- Model usage limits exist. Plan what happens if the judge model stops mid-round.

## Part C. Engine and code pitfalls

1. **Never put a comment after code on the same line** in TSX or JS built by scripts. A trailing `// ...` can
   swallow the rest of a later-joined line, and the line still typechecks. Put comments on their own line.
2. **One-sided grade cards can face away from the lens.** `Matrix4.lookAt` aims a plane's back at the camera, so a
   one-sided material is culled and the grade does nothing. Use double-sided cards and check on a render.
3. **Lens overlays must use this frame's camera.** `useThree().camera` still holds the last frame's pose at a cut.
   Set `LENS` from the computed camera before scenes draw and place overlays with `lensPose()`
   (`src/engine/stick/lens.tsx`).
4. **Render order and depth decide whether a glow shows.** A backdrop at a higher render order paints over a glow.
5. **The IK rig is checkable in code.** Build the same transform chain and read where the foot lands before blaming
   the rig. Usually the pose's target is out of reach.
6. **Global look changes ripple.** A cap colour or limb thickness shows in every shot. Change it between rounds, in
   one place, and tell every worker.

## Part D. Tensions and things that are not rules

### D1. Where the critics disagreed (both can be right)

- **"Before a hit the picture is nearly dead" vs "no hold is ever still".** The calm before a hit is still on
  purpose (camera still, people alive); an ordinary hold drifts. Write in the plan which kind each hold is.
- **"A dark foreground object in most holds" vs "nothing louder than the face".** A foreground is depth only when
  it is a story object, and darker and softer than the subject.
- **"Turn everything three-quarter" vs symmetric gags.** Three-quarter is the default, not a law.

### D2. Over-corrections to watch for

Almost every second-round fix overshot: cracks went from thin lines to black voids, dust from lamp-bright to too
dark, a framing from 25 % too tight to 30 % too wide, a dead shot to an over-moving one. **Fix half the measured
gap, re-measure, and keep a target-versus-measured table per shot.**

### D3. Things that should NOT become rules

- **Numbers from one reference** (head widths, whip lengths, caption height, a motion median).
- **A fixed worker split.** It depends on the shot count and the machine.
- **Two-tone face materials.** They match a flat toon look; a softer, lit style may want real light.
- **"Every frame must move."** True for an energetic style. Decide per video.
- **Seven roles.** Choose roles for the craft the video depends on; a sound or story critic may matter more.

## Part E. Short checklist for a new video

1. **Before building:** pick the reference; measure its sizes, colours, cut frames and motion median; name the hero
   props and build each once.
2. **Before animating:** per beat, write the verb and its act, the cause pose, the payoff frame, who faces where,
   and which holds are still on purpose.
3. **While building:** plant feet; give each contact a reach, contact and give; keep every character alive; make
   effects come out of their cause.
4. **Every pass:** every-frame strips against the reference; the motion measure; sampled colours; half steps.
5. **Judging:** a role panel with the same judge every round, frames that show motion, the user early, a gate that
   can be reached.
