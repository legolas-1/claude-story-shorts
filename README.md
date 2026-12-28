# Claude Story Shorts

Make short cartoon story videos (vertical, about a minute) on your own computer. You type an idea. Claude does the
rest and hands you a video file.

![Four frames from a Short made with this kit: a boy fits wheels to a train on stilts, a beach with a ticket booth, two rivals, the train standing over the sand](docs/showcase.jpg)

*Frames from "Why he needs legs for his train ?", a Short made with this kit for the YouTube channel Huh, Really.
The whole video is included as an example.*

## What it does

1. You give Claude a story idea, or ask it to find one.
2. Claude writes the script.
3. A narrator's voice reads it.
4. Claude builds the scenes: cartoon people in a 3D world.
5. Claude checks the result and makes the video file.

No AI video generator is used. Every frame is drawn by code, so you can ask Claude to change anything: a face, a
camera move, a colour, a line of the script.

## What you need

| Thing | Why | Where to get it |
|---|---|---|
| A Mac | Linux should work; Windows is untested | |
| [Claude Code](https://claude.com/claude-code) | it writes the script and builds the scenes | |
| [Node.js](https://nodejs.org) 20 or newer | draws the video | the installer on their site |
| Python 3.10 or newer | word timing and sound | [python.org](https://www.python.org/downloads/) |
| ffmpeg | handles sound and video files | type `brew install ffmpeg` in Terminal |
| An [ElevenLabs](https://elevenlabs.io) key | the narrator's voice | their site; or record your own voice |
| About 6 GB of free disk space | | |

Not sure what you have? Do the first step below and it will tell you what is missing.

## Set it up (once)

Open the Terminal app and paste these three lines, one at a time:

```bash
git clone https://github.com/legolas-1/claude-story-shorts.git
```

```bash
cd claude-story-shorts
```

```bash
./setup.sh
```

The last one checks your computer, installs what the kit needs into this folder, and lists anything missing.

Then add your voice key: open the file `.env` in this folder with any text editor, paste your ElevenLabs key after
`ELEVENLABS_API_KEY=`, and save. Never paste the key into a chat.

## Make your first video

Start Claude in the same folder:

```bash
claude
```

Then type your idea:

```
/make-short the man who buried cannons upside down on a dock
```

Claude works in stages (story, script, voice, scenes, checks, video) and stops after each one to ask if you are
happy. Say what you want changed in plain words. The finished video lands in the `out` folder.

Want to see a finished one first? Type: `render the cannon example as a test`.

## What you can type to Claude

| Type this | What happens |
|---|---|
| `/make-short <your idea>` | the whole job, from idea to video, one stage at a time |
| `/setup` | checks your computer and says in plain words what is missing |
| `/story <topic>` | finds true, rare stories nobody has made yet |
| `/script <story>` | writes the script and checks it |
| `/voice` | records the narrator |
| `/build` | builds the scenes |
| `/check` | checks the video for mistakes |
| `/render` | makes the video file |
| `/sound` | adds your music and sound effects |

You can also just talk to it: "make the captain angrier", "the opening is slow", "zoom in on the wheels".

## Coming from the tutorial video?

Here is where to find each step of the video. The normal way builds the scene in code. The other steps are extra, so
ask Claude for them:

| In the video | How to get it | Guide |
|---|---|---|
| 3D objects from Meshy | "Write me a Meshy prompt for the train." Make it on [meshy.ai](https://www.meshy.ai), download the GLB file, then: "Import the train." | [the prompt and the steps](kit-docs/references/39_MESHY_LOOK_LEARNINGS.md) |
| The scene in Blender | "Build the set in Blender." Needs Blender, Google Chrome and 6 GB of free disk | [Blender sets](kit-docs/references/41_BLENDER_SET_KIT.md) |
| The grey mannequin sheet | "Make a mannequin sheet for his laugh." You paste the prompt into ChatGPT | [the prompt and the steps](kit-docs/references/46_MANNEQUIN_SHEET.md) |
| Rendering in small chunks | happens by itself for a scene made in Blender | |
| A story from Reddit | copy the post and give it to `/make-short` | |
| Music and small sounds | not included: put your own in the `music` and `sfx` folders | |

## The examples

Four finished videos come with the kit. Ask Claude to open, render or explain any of them.

| Example | What it shows |
|---|---|
| The starter | the smallest video that works |
| The receipt | one room, a grocery store, built only from code |
| The upside-down cannon | a harbour built from 3D models |
| The sea train | a whole seaside town; the video in the picture above |

Learn from them and change them. Please do not upload them as your own videos.

## Voice, music and 3D models

- **Voice.** The narrator comes from ElevenLabs and uses your credits there. You can pick another ElevenLabs voice,
  or record your own: ask Claude how.
- **Music and sound effects.** None are included. Put files you are allowed to publish in the `music` and `sfx`
  folders.
- **3D models.** The included ones are free to use. Some need a credit line when you publish; the list is in
  [CREDITS.md](CREDITS.md). A model you download yourself has its own rules: read them before you publish.

## Good to know

- **The picture at the top** comes from a higher-quality render that needs Blender and one large file that is too
  big to include. The sea train example still renders without it, with flatter lighting and plainer scenery.
  Rebuilding the large file from the included scripts has not been tested.
- **How long a render takes:** the cannon example took about 5 minutes at test size on a Mac with an Apple chip, from a
  fresh download. If a render fails, tell Claude what the screen says.
- **A brand-new video fails its checks at first.** That is normal: it still holds placeholder scenes until Claude
  builds yours.

## If something goes wrong

| You see | Do this |
|---|---|
| lines starting with `MISS` | run `./setup.sh` again, or type `/setup` to Claude |
| `ELEVENLABS_API_KEY is not set` | paste your key into the `.env` file |
| a check crashes straight away | your Node.js is too old: install version 20 or newer |
| a render will not start, or stops early | free some disk space; it needs about 4 GB free |

Anything else: copy what the screen says and give it to Claude.

<details>
<summary><b>For developers</b></summary>

Built with three.js, React Three Fiber and Remotion, in TypeScript, with Python tools for timing, checks and sound.
Everything Claude does goes through one command, `./ricks`. Run it with no arguments to list every step.

```
idea -> story file -> voice script -> voice + word times -> scenes in code -> checks -> render -> sound
```

| Command | Result |
|---|---|
| `./ricks setup` | what is installed and what is missing |
| `./ricks script <story file>` | checks a script: length, hook, twists |
| `./ricks new <video>` | a new video folder from the template |
| `./ricks voice <video>` | records the narrator |
| `./ricks words <video>` | times every word |
| `./ricks check <video>` | type check and every rule check |
| `./ricks stills <video>` | one picture per shot |
| `./ricks render <video> <label>` | the video file, half size (add `--full` for 1080 x 1920) |
| `./ricks sound <video> <label>` | mixes in your music |

| Folder | Holds |
|---|---|
| `.claude/commands/` | the Claude commands, as small text files you can edit |
| `.claude/skills/` | the skill entry, which Claude finds by itself |
| `kit-docs/` | the rulebook Claude reads; start at `kit-docs/SKILL.md` |
| `scripts/` | story files, and a guide to scripts people watch to the end |
| `src/engine/` | shared code: characters, worlds, camera, light, effects, checks |
| `src/videos/` | one folder per video |
| `public/` | models, textures and each video's voice |
| `tools/` | the tools behind `./ricks` |

More: [the folder guide](FOLDERS.md) and [the full walk-through](kit-docs/references/12_MAKING_A_VIDEO.md).

Two notes on the examples. They were published before some of today's rule checks, so those checks are switched
off for them, each with its reason written in the example. And a video whose set was built in Blender renders
through Blender's route when its Blender file is there; put `RICKS_SET_RENDER=0` before the render command to use the
normal route anyway.

</details>

## Licences

- **Code and documents:** [MITNC-1.1](LICENSE), short for "MIT + No Capture". You can use, change, share and sell them,
  also for paid work. It shuts out one group: AI companies that block research in their public models but not in their
  own, or that give their best models only to chosen partners. The exact rules are in the file. It is not an OSI open
  source licence.
- **Using the kit with an AI tool** such as Claude Code is allowed: section 2(d) of the licence.
- **Parts made by others** (code from a starter kit, models, textures) keep their own licences: see
  [CREDITS.md](CREDITS.md).
- **Remotion**, which makes the video file, has its own licence: free for individuals and small teams, paid for larger
  companies. Read [remotion.dev/license](https://www.remotion.dev/license) before commercial use.

Made by Arpit Sharma.
