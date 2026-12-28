---
description: Make a whole Short from an idea, step by step, stopping for your OK at each stage
argument-hint: <story idea, or "find me a story about ...">
---
Make a Short from this: $ARGUMENTS

Work through these stages in order. After each stage, show the user the result in a few lines and wait for their OK before the next one.

1. **Ready?** Run `./ricks setup`. If anything is missing, do `/setup` first.
2. **Story.** If the user gave a finished story, check its facts in two sources and run `./ricks scout crowd "..."`. If they gave a topic, follow `/story`.
3. **Script.** Follow `/script`. Stop for the user's OK on the voice script.
4. **Folder.** Follow `/new-video`.
5. **Voice.** Follow `/voice`. This spends ElevenLabs credits: ask first.
6. **Build.** Follow `/build`.
7. **Check.** Follow `/check` until every gate passes.
8. **Render.** Follow `/render`: half size first, full size after the user has seen it.
9. **Sound.** Follow `/sound`.

Rules for the whole job: read `kit-docs/SKILL.md` first. Tell the truth about what was checked and what was not. Never upload or publish anything; hand the finished mp4 to the user.
