# Working in this repo

This is a kit for making animated story Shorts with code: three.js scenes rendered by Remotion, driven by the
`./ricks` command. The user is often not technical. Explain steps in plain words and do the work for them.

## Read first

- `kit-docs/SKILL.md`: what the kit holds and which document to read for which job.
- `kit-docs/RULES_BASE.md`: the base rules every video follows, each with its check.
- `scripts/GUIDE.md`: how to write a script.
- `kit-docs/references/12_MAKING_A_VIDEO.md`: the order of work for one video.

## How to work

- Every step is a `./ricks` sub-command (run `./ricks` to list them). Use it instead of calling tools directly.
- The usual order: `/story`, `/script`, `/new-video`, `/voice`, `/build`, `/check`, `/render`, `/sound`
  (the files in `.claude/commands/`). `/make-short` runs them all with a stop for the user's OK after each stage.
- Reuse before you build: the cast in `kit-docs/library/characters/`, the story-world kits in `src/engine/kits/`,
  the model library (`./ricks blender list`), the example videos in `src/videos/`.
- A change that helps every video goes in `src/engine/`. A video's own files stay in `src/videos/<video>/`.
- Check with code before you look: `./ricks check <video>` must end `GATES: PASS hard=0`. Then look at the stills.
- Test renders are half size (`./ricks render <video> <label>`); add `--full` only for the final one.
  Run renders in the background and keep at least 6 GB of disk free.

## Always

- Ask before spending the user's money or credits: `./ricks voice` uses ElevenLabs credits.
- Never print, read aloud or commit `.env`. Never ask the user to paste a key into the chat.
- Never upload or publish a video. Hand the finished file to the user.
- Ask before using any music, sound, picture or model that is not already in the repo, and note its licence.
  A video that shows a CC BY model needs the credit line from `public/models/CREDITS.md`.
- Stories are true: check each fact in two sources you open. Say plainly what is made up and what is not verified.
- Report honestly: say which checks ran and passed, which failed, and which you did not run.
- People in the picture never bounce or hop fast. The camera always has a reason to move.
