# Agent team: prompts to copy

Run the agents in parallel. Each edits only its own files. The main session merges, and waits for every agent before
it ends its turn.

## Research round (read-only)
> Spawn 4 agents in parallel on a lighter model. One reads `kit-docs/references/04_SHAPE_GUIDE.md`, one
> `03_CAMERA_GRAMMAR.md`, one `02_STORY_FORMULA.md`, one `kit-docs/library/environments/ENVIRONMENTS.md`. Each returns
> the 3 most important rules for this video, one line each. Show all 12 in one table.

## Fix round (one problem each)
- **Characters:** "Compare our characters with the shape guide. Fix proportions, outlines, poses and joints. Edit only
  `src/engine/chars/` and `src/engine/chars_full/`."
- **World:** "Make the set rich and specific (props, signs, textures) so the main object is the most detailed thing.
  Edit only `src/engine/kits/`."
- **Logic:** "List every frame where a person walks through a person, wall, shelf or car, a hand is not on the handle
  it should hold, or something floats or sinks. Fix the staging only (`stage.ts`)."

## Director (strongest model)
> Read the script, `03_CAMERA_GRAMMAR.md` and `11_MOTIVATED_CAMERA_AND_PROPS.md`. Write a shot list: for every line,
> who stands where, the camera position and size, which word the camera pushes in on, and where it travels instead of
> cutting. No heads cut off, no subject blocked, no camera inside walls. Then write it in the video's `takes.ts` and
> run `./ricks check <video>`.

## Judge (every round)
> Spawn one judge agent. It reads `kit-docs/RULES_BASE.md`, the video's `RULES.md`, the shot list and the contact
> sheets, and scores the video 1 to 10 for characters, world, light, camera, logic and overall, with one short reason
> each, as a table.

Then you decide which points to fix. Cartoon magic is allowed.
