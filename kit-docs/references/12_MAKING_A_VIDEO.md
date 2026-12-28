# Making a video, step by step

The whole order of work for one Short, from an empty folder to a finished mp4. Every step is a `./ricks` command run
from the repo root; `./ricks` with no arguments lists them all. In Claude Code each step also has a slash command.

| Step | Command | Slash command |
|---|---|---|
| 0. Set up | `./setup.sh` | `/setup` |
| 1. Story and script | `./ricks script`, `./ricks new` | `/story`, `/script`, `/new-video` |
| 2. Voice and word times | `./ricks voice`, `./ricks words` | `/voice` |
| 3. Build the scene | (Claude writes code) | `/build` |
| 4. Check | `./ricks check`, `flicker`, `stills`, `walls`, `surfaces` | `/check` |
| 5. Render and watch | `./ricks render` | `/render` |
| 6. Review and fix | `./ricks rule add` | |
| 7. Sound and the finished file | `./ricks sound` | `/sound` |

`/make-short <idea>` runs all of it and stops for your OK at each stage.

A video is named `NN_name`: two digits, an underscore, then lower-case letters, digits and underscores, for example
`13_tire_chalk`. Its code lives in `src/videos/<video>/`, its voice in `public/<video>/`, its renders in `out/`.
Three finished examples ship with the kit: `12_receipt` (one room, code only), `21_upside_down_cannon` (a harbour
with models) and `23_sea_train_long_legs` (a seaside town, Meshy models, acting from a mannequin sheet). `FOLDERS.md`
maps the repo.

## 0. Set up (once)
- You need Node 20 or newer, Python 3.10 or newer and ffmpeg. `./setup.sh` checks them, installs the packages into
  `node_modules` and `.venv`, and makes `.env` from `.env.example`.
- Put your ElevenLabs API key in `.env` (`ELEVENLABS_API_KEY=`). `ELEVENLABS_VOICE_ID=` is optional: another voice.
- `./ricks setup` shows what is still missing and the free disk space.
- Blender is needed only for `./ricks blender`, `./ricks blenderset` and `./ricks meshy`.
- Without bash: `python run.py` covers the picture steps (it never records a voice); its header lists them.

The rules for every video are `kit-docs/RULES_BASE.md` plus the video's own `RULES.md`
(`32_PROCESS_RULES_AND_CHECKS.md`).

## 1. Story and script
1. **Find a story.** `./ricks scout leads` lists story leads; `./ricks scout crowd "words"` shows how many Shorts
   already tell a story. Check every fact in two sources.
2. **Write the story file** `scripts/NN_name.md` with `scripts/GUIDE.md` (section 10 is the file format). Its header
   names what the build stages: `Frame 0:` (the hook's act as one picture, with the danger in view), `Odd object:`
   (the thing and the word of its close-up), `Effects:` (2 to 4 punch words), `Twist 1:`, `Twist 2:`, `Prize:`,
   `Callback:`. Model: `scripts/21_upside_down_cannon.md`.
3. **Check it:** `./ricks script scripts/NN_name.md` until it prints `SCRIPT: PASS`.
4. **Make the video folder:** `./ricks new NN_name`. It copies `src/videos/_template` (`stage.ts`, `takes.ts`,
   `set.tsx`, `look.ts`, `solids.ts`, a placeholder `timeline.ts`, `tsconfig.json`), makes `public/NN_name/`, and
   writes `rules.json` and `RULES.md`, which turn on the process gates (`06_CHECKS.md`).
5. **Write `src/videos/<video>/script.txt`:** one line per beat, each starting with its shot name:
   `[hook] He tapes a sign to his own cash register: No receipt? Your groceries are FREE.`
   Captions come from this file.
6. **Write `script_tts.txt`** beside it: the same lines and words, with delivery tags after the shot name where they
   help: `[hook] [excited, talking fast] He tapes a sign ...`. Only the voice reads this file.
7. **Write the production table** `production.json`: one row per beat, every gag tied to a word of its line
   (`tools/production.py` shows the format). `./ricks production <video>` checks it against `script.txt`.

## 2. Voice and word times
- `./ricks voice <video>` records `public/<video>/take1.mp3` from `script_tts.txt` (model `eleven_v4`, stability 0.5,
  style 0, speed 1.2) and makes `voice.wav` from it (-14 LUFS, 48 kHz mono). It spends ElevenLabs credits: about 0.4
  credit per character, tags included. Other options go after `--`, for example `-- --speed 1.1`.
- Another take: `./ricks voice <video> 2`. Pick one: `./ricks use-take <video> 2`.
- Your own recording: save it as `public/<video>/take1.mp3`, then `./ricks use-take <video> 1`.
- Never change pitch or pace afterwards in code; it sounds squeezed. Fix a wrong pace at the source: the speed
  setting, the tags or the text.
- `./ricks words <video>` times every word with Whisper and writes `words.json` and `timeline.ts` (words, captions,
  shot starts). Read the printed words: Whisper splits some ("A sleep") and mishears names. Fix them without
  listening again: `./ricks words <video> --keep --fix "A sleep=>Asleep"`.

## 3. Build the scene (Claude writes code)
Read the story file and `timeline.ts`, and study one of the examples first.

**Objects first** (`30_BLENDER_PIPELINE.md`). List every object the script and its picture notes name or need. Reuse
what the library has (`./ricks blender list`, `public/models/blender/index.json`); model a missing one in
`tools/blender/lib_objects.py` and bake it with `./ricks blender <name>`. Write the list as
`src/videos/<video>/objects.json` (`name`, `named`, `source`: library or made). To draw library objects, export
`BLENDER_LIB = true` from `look.ts` and use `BlendModel` from `src/engine/kits/napoleonic/blend.tsx`.

**The set spec.** Write `SETS.md`: per set a `Light:` line, its parts with material and light, and at least 15
things that move. `./ricks setspec <video>` checks it (`tools/setspec.py` shows the format).

**Then the video's files** in `src/videos/<video>/`, reusing `src/engine`:

| File | Holds |
|---|---|
| `stage.ts` | who does what on which word: walk, sit, laugh, point, faces; cartoon effects in `TOONS` |
| `takes.ts` | the camera: `TAKES` with one key per word that motivates a move, `PROPS` the camera can frame, `CAMERA` |
| `set.tsx` | the place and its props; `AUDIO` |
| `look.ts` | the colour script, one light per beat: `TOD`, `MOOD`, `INTERIOR_AT` (`19_LIGHT_V10.md`) |
| `solids.ts` | the boxes people walk around (`SOLIDS`, `LOGIC_SOLIDS`), `PROP_BOXES`, `HELD_LINES`, `GATE_WAIVERS` |
| your own, as needed | `12_receipt` adds `layout.ts` (where everything stands), `rooms.tsx`, `props.tsx`, `textures.ts` |

- **Turn the voice on:** set `AUDIO.voice` to `'<video>/voice.wav'` in `set.tsx`. The template has `null`, which
  renders silent.
- Cue everything on words: `T(shot, word)` gives the second a word is spoken; write `T(shot, word, n)` when the shot
  says the word more than once (the `CUE` gate).
- A prop that moves or changes hands gets one function that both `set.tsx` and `PROP_BOXES` call, so the gates check
  the place that renders.
- Every thing the voice names is in the set, and the camera goes to it on that word
  (`11_MOTIVATED_CAMERA_AND_PROPS.md`).
- Stage the story header: the first key is the `Frame 0:` act; a CU or ECU push to the odd object on its word; one
  `TOONS` entry per punch word, with the face at MCU or closer.
- Write the colour script first. Walls behind heads are darker or coloured, never pale cream.
- Always apply `09_ALWAYS_MOVING_CAMERA.md`, `10_LOOK_V7_ROOMS.md`, `11_MOTIVATED_CAMERA_AND_PROPS.md` and
  `19_LIGHT_V10.md`.
- An improvement that helps any video goes into `src/engine/`, not into the video folder.

To look at the scene live: `VIDEO=<video> REMOTION_LOOK=full npm run studio`.

## 4. Check (code first, eyes second)
1. `./ricks check <video>`: the typecheck, then every gate. It must end `GATES: PASS hard=0`. Fix the video's files
   (or the engine, when a gate is wrong) and run it again. Read the warnings too, `FRAME0`, `HERO` and `DISSWORD`
   among them.
2. `./ricks flicker <video>` (or with frames: `./ricks flicker <video> 290 470`): every window `ok`. Run it after any
   ink, shadow, material or camera change.
3. `./ricks stills <video>`: Full-light stills early and late in every shot, in `out/<video>_stills/`, with a
   contact sheet `sheet.jpg`, then the `LIGHT` lines. Look at every still: signs inside their surface, no face
   hidden, props where the voice names them. Put a still on each cartoon effect (`./ricks stills <video> <frames>`).
4. `./ricks walls <video>` until `WALLS: PASS`.
5. `./ricks surfaces <video>` until `SURFACES: PASS`.

What each gate and `LIGHT` line means, and how to fix it: `06_CHECKS.md`.

## 5. Render and watch
- `./ricks render <video> v1` writes `out/<video>_v1.mp4` at half size (540 x 960) and `out/<video>_v1_sheet.png`,
  one frame a second. It needs 3.5 GB of free disk to start, and stops itself if the disk falls under 1.2 GB. It
  takes several minutes. It ends with `EXIT ok <file>`, after the light check and a motion measure of the file.
- Watch the whole video and the sheet before you call it done. `./ricks lookalike <video> v1` fails two seconds in
  a row that look alike.
- Keep every version: `v1`, `v2`, ...

## 6. Review and fix
- Each note becomes a numbered rule of the video: `./ricks rule add <video> "text" --check NAME --source "note on v1"`
  (`./ricks rule names` lists the check names). Then fix it in the video's files or the engine, go back to step 4 and
  render the next version.
- When a note names a fault a gate passed, first make the gate fail on the old version, then fix, then see it pass.
  A fix the gate never failed on is not proven.
- After a new voice take, run `./ricks words` and re-read `timeline.ts` before fixing anything: the word times and
  shot starts moved, and every take and stage beat is checked against the new times first.

## 7. Sound and the finished file
1. Render the approved version at full size (1080 x 1920): `./ricks render <video> v1 --full`. This replaces the
   half-size `out/<video>_v1.mp4`; to keep both, render it as `v1full`, which the sound step picks up by itself.
2. Put your own music in `music/` and effects in `sfx/` (each folder's README says how). No sound ships with the kit.
3. `./ricks sound <video> v1` writes mixes to listen to, `out/<video>_v1_mix<k>.wav`: one per music track (the first
   two) and a louder bed of the first. The voice is untouched, the music sits 27 LU under it, effects land on their
   words, and the whole mix is at -14 LUFS.
4. `./ricks sound <video> v1 --pick <k>` puts the picked mix on the picture: `out/<video>_v1_final.mp4`. That is the
   finished video.
5. `./ricks sound <video> v1 --review` instead lays the voice and effects, with no music, on the render for a review.

`./ricks status <video>` shows which steps are done. `./ricks archive <video>` lists what it would move from `out/`
into `out/videos/<video>/`; add `--apply` to move it.

The kit never uploads: publishing the mp4 is yours to do. A video that shows a CC BY model needs its credit line
from `public/models/CREDITS.md`.
