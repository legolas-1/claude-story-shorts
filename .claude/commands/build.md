---
description: Build the scenes of a video in code (sets, people, camera, light)
argument-hint: <NN_short_name>
---
Build the picture for: $ARGUMENTS

1. Read `kit-docs/SKILL.md`, `kit-docs/RULES_BASE.md` and `kit-docs/references/12_MAKING_A_VIDEO.md`. Open the role guides in `kit-docs/roles/` that the story needs (sets, camera, light, acting).
2. Read the story file in `scripts/` and the word times in `src/videos/<video>/timeline.ts`.
3. Study a finished example before writing code: `src/videos/21_upside_down_cannon/` (models and a harbour set), `src/videos/23_sea_train_long_legs/` (a seaside town with Meshy models) or `src/videos/12_receipt/` (code-only, one room).
4. Reuse first: the cast in `kit-docs/library/characters/`, the story-world kits in `src/engine/kits/`, and the model library (`./ricks blender list`). Make something new only when the story needs it, in the same style.
5. Write the video's files in `src/videos/<video>/`: `stage.ts` (who does what on which word), `takes.ts` (the camera), `set.tsx` (the place and props), `look.ts` (light and colour per beat), `solids.ts` (the boxes people walk around). Everything the voice names is in the set, and the camera goes to it on that word.
6. Turn the voice on: in `set.tsx` set `AUDIO.voice` to `'<video>/voice.wav'`. The template has `null`, which renders a silent video.
7. Offer these three when the story needs them, and say what each one needs from the user:
   - an object the kit does not have: a model from Meshy (`kit-docs/references/39_MESHY_LOOK_LEARNINGS.md` section 2; a Meshy account, and Blender to import it);
   - a movement the kit does not have: a mannequin sheet from ChatGPT (`kit-docs/references/46_MANNEQUIN_SHEET.md`; a ChatGPT account);
   - a richer picture: the whole set in Blender (`kit-docs/references/41_BLENDER_SET_KIT.md`; Blender, Google Chrome, 6 GB of free disk, and about an hour for a full render). Only when the user asks for Blender.
8. Put changes that help every video in `src/engine/`, never private copies in the video folder.
9. Run `/check <video>` and fix until it passes.
