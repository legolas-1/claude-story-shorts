# Where things go

```
.
├── ricks                  the one command: every step runs from here (./ricks lists them)
├── setup.sh               one-time install and check
├── run.py                 the picture steps in Python, for systems without bash (untested on Windows)
├── .claude/commands/      the Claude commands (/make-short, /script, /build ...)
├── .claude/skills/        the skill entry Claude finds by itself; it points to kit-docs/SKILL.md
├── kit-docs/
│   ├── SKILL.md           start here: what to read for which job
│   ├── RULES_BASE.md      the base rules, each with its check
│   ├── roles/             one guide per job: story, art, camera, light, materials, models, sets, acting ...
│   ├── references/        longer guides: the story-world kits, light, Blender, checks
│   └── library/           the ready characters and environments
├── docs/                  the pictures the README shows
├── sets/<NN_name>/        the scripts that build a video's Blender set (only for the Blender set render)
├── scripts/               story files NN_name.md, and GUIDE.md
├── src/
│   ├── engine/            shared code: camera, chars*, check (gates), core, fx, kits, look, render, stick, tools
│   └── videos/<NN_name>/  one folder per video (_template is the blank one)
├── public/                everything a video loads
│   ├── textures/          ground, floor, wall, wood, metal, foliage
│   ├── models/            blender/ (made by this kit, with index.json) and downloaded models by kind
│   └── <NN_name>/         a video's voice takes and voice.wav
├── tools/                 the Python and shell tools behind ./ricks (blender/, glb/, checks, sound, words)
├── music/, sfx/           your own music and sound effects (git-ignored)
└── out/                   renders (git-ignored)
```

Folders the tools make when you use them, all git-ignored: `.venv/`, `node_modules/`, `reviews/` (check logs),
`models_src/` (uncut downloads and working files), `sets/<video>/` (Blender sets).

## Rules for adding files

1. **A new video:** `./ricks new <NN_name>` makes `src/videos/<NN_name>/` and `public/<NN_name>/`.
2. **Textures** go in `public/textures/<surface>/`, named `<what>_diff.jpg` and `<what>_nor.jpg` for scanned maps or
   `<what>_stylized.jpg` for drawn ones. Add a row to `public/README.md`: path, what, source, licence, used by.
3. **Models this kit makes** are built by code in `tools/blender/` and exported with `./ricks blender <name>` to
   `public/models/blender/<name>.glb`. The entry in `index.json` is written for you.
4. **Downloaded models:** the cut file goes in `public/models/<kind>/<folder>/`, and a row with the maker, the licence
   and your changes goes in `public/models/CREDITS.md`. Check the licence allows sharing before you commit the file.
5. **Code paths:** load assets with `staticFile('textures/<surface>/<file>')` or
   `staticFile('models/<kind>/<folder>/<file>')`.
6. **Never commit** `.env`, music, sound effects, or other people's videos and frames.
