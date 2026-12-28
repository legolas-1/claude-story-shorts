---
description: Create the video folder for a finished script
argument-hint: <NN_short_name>
---
Start the video `$ARGUMENTS` from its story file `scripts/$ARGUMENTS.md`.

1. Check `./ricks script scripts/$ARGUMENTS.md` says `SCRIPT: PASS`. If the story file is missing, stop and suggest `/script`.
2. Run `./ricks new $ARGUMENTS`. It copies `src/videos/_template` and makes `public/$ARGUMENTS/`.
3. Write `src/videos/$ARGUMENTS/script.txt`: the voice script, one line per beat, each starting with its shot name, for example `[hook] He tapes a sign to his own cash register.`
4. Write `src/videos/$ARGUMENTS/script_tts.txt`: the same lines and the same words, with delivery tags after the shot name where they help, for example `[hook] [excited, talking fast] He tapes ...`.
5. `./ricks check $ARGUMENTS` fails on a new video (`SCRIPT light`, `THREEBEAT`): the copy still holds the template's two placeholder shots. That is expected until `/build` replaces them.
6. Tell the user the next step is `/voice $ARGUMENTS`, which uses ElevenLabs credits.
