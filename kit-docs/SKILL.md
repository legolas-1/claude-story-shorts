---
name: claude-story-shorts
description: Make animated story Shorts (cartoon people in a 3D world, 45-60 s, 9:16) with Claude Code, three.js and Remotion, driven by the ./ricks command. Use when someone wants to find a story, write the script, record the voice, build, check, render or mix a Short with this kit.
---

# Claude Story Shorts

The kit turns a true, odd story into a 45-60 s vertical Short: a narrator, cartoon people acting in a 3D set, a
camera that moves on the words. Claude writes the video as code in `src/videos/<video>/`; `./ricks` runs every step
and check. Setup: [../README.md](../README.md). Folders: [../FOLDERS.md](../FOLDERS.md).

## Order of work

Stop for the user's OK after the story, the script, the look and each render. `/make-short` runs the whole list.

| Step | Do | Command |
|---|---|---|
| 1 Setup | install; put the ElevenLabs key in `.env` | `./setup.sh`, `./ricks setup` (`/setup`) |
| 2 Story | find a true story nobody has made | `./ricks scout leads`, `./ricks scout crowd "words"` (`/story`) |
| 3 Script | write `scripts/NN_name.md` by `scripts/GUIDE.md` | `./ricks script scripts/NN_name.md` (`/script`) |
| 4 Folder | the video folder, `script.txt`, `script_tts.txt` | `./ricks new NN_name` (`/new-video`) |
| 5 Voice | record, then time every word | `./ricks voice`, `./ricks words` (`/voice`) |
| 6 Build | write `stage.ts`, `takes.ts`, `set.tsx`, `look.ts`, `solids.ts` | `./ricks blender list` (`/build`) |
| 7 Check | pass every gate, look at the stills | `./ricks check`, `flicker`, `stills`, `walls` (`/check`) |
| 8 Render | half size first, then full | `./ricks render <video> v1 [--full]` (`/render`) |
| 9 Sound | your music (`music/`) and effects (`sfx/`) | `./ricks sound <video> v1`, then `--pick <k>` (`/sound`) |

Always: read [RULES_BASE.md](RULES_BASE.md) before you build or judge. Check with code, not by eye. Reuse the cast,
kits and models first. Keep every version. Say what you did not check. Upload nothing unless asked.

## Documents

Read only what the step needs. Every name is a `.md` file under `kit-docs/`. The numbers have gaps: the missing ones were
working notes, and their rules are in the role guides. A comment in the code may still name one.

| File | Holds | Read when |
|---|---|---|
| RULES_BASE | the base rules B1 ..., each with its check | always |
| **roles/** | | |
| README | index of the role guides | picking a guide |
| 01_STORY_AND_SCRIPT | story shape, hook, twists, truth | writing a story |
| 02_ART_DIRECTION | colour, worlds, look sheet | making the look sheet |
| 03_CAMERA | camera moves, framing, frame 0 | writing `takes.ts` |
| 04_LIGHTING | light, shadows, colour script | writing `look.ts` |
| 05_MATERIALS_AND_TEXTURES | outlines, ground, materials | dressing surfaces |
| 06_3D_MODELS_CHATGPT_BLENDER | making and importing models | a new object |
| 07_SETS_AND_KITS | set spec, depth, life, kits | building a set |
| 08_CHARACTERS_AND_ACTING | cast, faces, gestures | casting, `stage.ts` |
| 09_EFFECTS_AND_EDIT | cues, contact effects, joins, captions | effects, timing |
| 10_VOICE_SOUND_MUSIC | voice, word timing, the mix | steps 5 and 9 |
| 11_CHECKS_AND_CRITICS | every gate, judge, critics | step 7, reviews |
| 12_CHANNELS_PACKAGING_UPLOAD | titles, thumbnail, description, credits | packaging |
| 13_PRODUCTION_OPS | commands, disk limits, habits | rendering, a full disk |
| **references/** | | |
| 01_WORKFLOW | the 4-step method, versions | first time |
| 02_STORY_FORMULA | hook, arc, ending, captions | writing a script |
| 03_CAMERA_GRAMMAR | measured camera rules | planning shots |
| 04_SHAPE_GUIDE | character shapes, line weight | editing characters |
| 05_AGENT_TEAM | prompts for an agent team | improving a version |
| 06_CHECKS | logic and framing checklists | before a render |
| 07_BASIC_LIGHT | simple light rules | lighting a scene |
| 08_PREMIUM_LIGHT | measure-and-compare light | improving the light |
| 09_ALWAYS_MOVING_CAMERA | camera motion targets, `CAMERA` knobs | writing `takes.ts` |
| 10_LOOK_V7_ROOMS | close faces, room kit, dressed rooms | building rooms |
| 11_MOTIVATED_CAMERA_AND_PROPS | moves with a reason, named things as props | takes, set dressing |
| 12_MAKING_A_VIDEO | the whole order with every command | making any video |
| 14_JAPAN_KIT | Edo Japan cast and sets | old Japan |
| 15_GEORGIAN_KIT | 1760s England cast, horse, cart, road | 1700s England |
| 16_INDIA_KIT | modern India cast, office, auction | modern India |
| 19_LIGHT_V10 | warm key, cool fill, dark fields behind heads | writing `look.ts` |
| 21_ALPINE_KIT | old Alps cast, motor car, horse, village | Alps, early motoring |
| 22_VISUAL_RICHNESS | full, living worlds: layers, counts, movers | dressing sets |
| 23_CONTACT_EFFECTS_AND_RIDING_CAMERA | contact chains, `fx.tsx`, riding camera | set, takes, stage |
| 25_SURFACES_AND_OUTLINES | where lines go, materials, ground | `./ricks surfaces` fails |
| 26_NAPOLEONIC_KIT | Vienna 1805 cast, bridge, cannons | Napoleonic stories |
| 30_BLENDER_PIPELINE | Blender objects and bodies as GLBs | any new object |
| 32_PROCESS_RULES_AND_CHECKS | production table, set spec, process gates | planning, checking |
| 35_STYLIZED_MATERIALS | ChatGPT material references to Blender | making materials |
| 37_LEARNINGS_FROM_A_REBUILD_STUDY | craft per role, judging, workers | a critic round |
| 38_TOKEN_BUDGET | where tokens go, how to save them | long sessions |
| 39_MESHY_LOOK_LEARNINGS | Meshy props, thin lines, morning sun | using Meshy models |
| 40_SEASIDE_KIT | Victorian seaside town and cast | seaside stories |
| 41_BLENDER_SET_KIT | sets built in Blender, `./ricks blenderset` | a Blender set |
| 42_CHARACTERS_V16 | the card cast and recurring hero | casting |
| 44_LEARNINGS_FROM_VIDEO_23 | script shape, opening, whips, finish, sound | before a new video |
| 45_SZ_LOOK_SWITCH | the `SZ` look switch | motion blur, deep shade |
| 46_MANNEQUIN_SHEET | the ChatGPT pose sheet: prompt, steps | a movement the kit does not have |
| **library/** | | |
| characters/CHARACTERS | 20 ready characters (`characters.json`) | casting |
| environments/ENVIRONMENTS | grocery, workshop, street, cars, props | building a set |
