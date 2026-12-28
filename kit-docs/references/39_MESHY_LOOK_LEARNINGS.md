# 39. The Meshy look: generated 3D props, thin lines, a morning sun

Rules for using AI-generated 3D models (Meshy) as props and for the light, materials and set density that go with
them. They apply to sets built with the Blender set kit ([41](41_BLENDER_SET_KIT.md)) and to models loaded straight
into three.js ([40](40_SEASIDE_KIT.md) is an example).

The seaside kit's Meshy models ship in `public/models/meshy/23_sea_train_long_legs/` (see `CREDITS.md`). Models you
make yourself carry the licence of your own Meshy plan: check it before you share them.

## 1. Reference target

Judge a set against the best Shorts in your genre, not against your own older videos. What the good ones have:

- dense, textured set dressing;
- warm practical lights;
- a shallow depth of field;
- one hero prop per beat;
- a foreground layer framing the shot;
- something big behind the faces.

## 2. Props

- **Search BlenderKit first, then generate in Meshy what is missing.**
- **Meshy wins on texture** (painted, worn, believable surfaces), which matters most for a prop seen for a few
  seconds at 1080 x 1920. Make the image first, then the 3D model. Check that your plan allows downloads and
  commercial use.
- **What to type into Meshy.** Name the object and what it must NOT have, then its parts and colours, then always the
  same last sentence. One object per prompt; moving parts (wheels, legs) are separate models. The train body in the
  sea train example was made with this:

  > The body of a Victorian seaside tram car with NO legs and NO wheels: a two-deck cream and wine-red painted wooden
  > saloon with arched windows and gold pinstripes, a red and white striped canopy roof over an open upper deck with
  > white railings, a small white wooden lifeboat hanging on one side, red and white lifebelts on the railings, a brass
  > ship's bell at the front, a flat iron underframe at the bottom. Stylised 3D game asset, hand-painted textures,
  > slightly chunky toy-like proportions, bright saturated colours, clean silhouette, full object in view,
  > three-quarter view, plain light grey background, soft studio light.
- **Import with the kit.** Download the GLB, then run `./ricks meshy import <video> <name> [file.glb] [--tris N]`.
  - With no file it takes the newest `Meshy_AI_*.glb` in `~/Downloads`. The download stays there (50-120 MB): delete
    it yourself when the import looks right.
  - It keeps the textures at 2048 pixels at most, because the browser sometimes fails to read larger ones during a
    render. It cuts the mesh to at most 100,000 triangles (`--tris` changes that), grounds and centres
    it, and writes `models_src/meshy/<video>/<name>.glb` plus a line in `index.json` beside it.
  - It needs Blender on your PATH.
- **Raw models are far too heavy** (1-3 million triangles, 50-120 MB). At Shorts size nobody sees the cut.
- **Never replace a prop whose motion the story needs.** A generated clock has painted hands; if the story needs a
  hand to stop, keep the clock code-built. Swap only props that do not act.
- **In Blender, bake a decimation once** (make a new mesh from the object) before making linked copies. A Decimate
  modifier on a mesh with many linked copies is evaluated again for every copy and can hang a render.
- **Fitting a swapped prop:** fit by height, not by length. Rotate it when its long axis differs from the old
  prop's. Parent it to the old prop's parent so it still rides what the old one rode.
- **Cut-outs.** If the people layer still hides people behind the old prop's shape, the edge can be a few pixels
  off. Draw the same shape in both places ([41](41_BLENDER_SET_KIT.md) section 2).
- **Lettering never comes from the model:** it comes out garbled. Put signs on as code planes.

## 3. Ink lines

- **Thick lines look like a colouring book.** Keep the outline thin and the inside lines about half as wide.
- **Generated and scanned props get no lines at all.** Their painted texture already reads as an edge, and a line
  on a dense mesh draws every small fold. In a Blender set, leave them out of the `"ink"` `groups` in `set.json`;
  list a prop under `occlude` when it should still hide the lines behind it.
- **Line width is a taste call.** Before changing it, show three options beside the current one, over five shots,
  as one sheet.

## 4. Light

- **One low, warm, hard key.** A morning sun about 28 degrees up, colour `#ffc48a`, strength about 8.5.
- **A cool, weak fill** (`#9fb9ff`, about 0.55), so the shadow side stays blue and readable, not black.
- **A painted sky ramp:** warm near the horizon, deep blue overhead (`#f8e2c6`, `#8fbbe6`, `#2a5fae`), a warm glow
  round the sun, and light haze that turns far mountains blue.
- **The look is one named entry:** `LOOKS["morning"]` in `tools/blender_set_kit/bsk/grade.py`. Pick it with
  `"look": "morning"` in the set's `set.json`, so it can be switched off as a whole.

## 5. Materials and texture

- **A plank floor from one seamless tile must line up with the mesh boards.** Map the tile so each painted board
  lands on one mesh board. A tile mapped without this doubles the grain: painted gaps fight the mesh gaps. Add a
  small bump (0.5) from the same tile.
- **Metal must look like metal:** metallic 0.85 or more, roughness 0.32 or less. Lower values read as grey plastic.
- **Snow is not white plastic:** roughness about 0.42 and a faint blue-white (`#eef2f8`).

## 6. Design and set density

- **A foreground layer in every shot:** out-of-focus props in the lower corners; on shots looking up, one post at
  the frame's edge about 2.7 m from the lens. Place it per shot, from the shot's first frame.
- **The foreground never covers the hero object.** Put it on the side of the screen away from the hero.
- **Never a flat box as foreground.** Use real props; boxes read as mistakes.
- **Life in the set:** smoke from chimneys, footprints, background onlookers. Crude onlookers at the front of a
  shot are worse than none: keep them small and far, or model them properly.

## 7. Camera and depth of field

- **People must be as sharp or as soft as the set around them.** A sharp person far back on a blurred platform
  looks pasted on.
- The shipped set render does not blur people by distance. So keep people near the focus plane, or keep the set's
  blur small. Captions always stay sharp and go on last.
- **Do not exaggerate blur.** On an opening shot with the hero in focus, a blur of a few pixels is correct.

## 8. Process

- **Test on stills before any video.** Five frames, before and after, as one sheet (`./ricks blenderset frames`).
  A sheet takes minutes; a render takes about 2 s a frame.
- **Make every new look opt-in,** behind one switch, so the old picture is one switch away.
- **Disk.** The set render stops under 6 GB free (`MIN_FREE_GIB`). Do not lower it to squeeze a render in: a full
  disk loses the render. Generated models are big, so keep only the ones you use.
