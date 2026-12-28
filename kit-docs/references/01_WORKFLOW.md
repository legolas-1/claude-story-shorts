# Workflow: the four steps

The method behind the kit. The commands for one video are in `12_MAKING_A_VIDEO.md`.

## Step 1. Give Claude references
- Collect 5 to 10 Shorts in the style you want.
- Ask Claude to measure them with code, not to describe them: cuts and camera moves, camera speed, colour and
  brightness, caption size and place, loudness, words per second, where the hook ends.
- Check a few numbers by eye. A cut detector counts a fast camera move as a cut.
- Turn the measurements into written rules (`02_STORY_FORMULA.md`, `03_CAMERA_GRAMMAR.md`, `04_SHAPE_GUIDE.md`).

## Step 2. One agent per problem
- One agent each for characters, world, light and colour, logic, and camera. Prompts: `05_AGENT_TEAM.md`.
- Each agent edits only its own files. The main session merges, and collects every agent's result before it ends.
- Use a lighter model for simple jobs and the strongest model for hard, precise ones.

## Step 3. A director, then code checks
- Before any camera work, a director agent writes the shot list: who stands where, where the camera goes, which word
  it pushes in on, and where it travels instead of cutting.
- Check with code on every frame: `./ricks check <video>` (`06_CHECKS.md`). No render while a hard gate fails.
- Compare versions with numbers, not impressions.

## Step 4. You are the judge
- Run a judge agent each round, then decide yourself. Fix what a viewer would notice. Cartoon magic is allowed.
- Watch the whole video and its contact sheet before you call it done. A few stills hide sinking props and a camera
  inside a face.

## Habits
- Render on your own computer: `./ricks render <video> <label>`.
- Keep every version (`v1`, `v2`, ...). One day the new one is worse.
- Put every improvement that helps any video into `src/engine/`, not into one video's folder.
