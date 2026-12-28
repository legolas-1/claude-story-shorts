# 45. The `SZ` look switch

One switch that turns on a cleaner, more cinematic finish: long blurred whips instead of cuts, no camera shake,
two-bone arms and legs, slower acting, lit effects and, in a Blender set render, true motion blur with deep shadows.
The rules behind it are in [44](44_LEARNINGS_FROM_VIDEO_23.md) sections D, E, F and G. This page says what the
switch is, what it changes and what it does not.

## 1. The switch

A video turns the look on with one line in its own `src/videos/<video>/look.ts`:

```ts
export const SZ = true;
```

`src/videos/_template/look.ts` has the line, so every new video starts with the look on. A video without the line
renders the older look.

| Who reads it | Where | Rule |
| --- | --- | --- |
| the engine (gates, Remotion) | `src/engine/look/sz.ts` (`SZ_ON`) | render props `{"sz": 1}` or `{"sz": 0}`; else `SZ=1` / `SZ=0` in the environment; else the video's line; else off |
| shell tools | `tools/sz_switch.sh` (`sz_of`, `sz_export`) | `SZ` in the environment; else the video's line; else off |
| `./ricks` | the top of the `ricks` script | passes `SZ` on as `REMOTION_SZ` too, the only name a Remotion bundle can see |
| the Blender set kit | `tools/blender_set_kit/bsk/config.py` (`story_sz`, `use_sz`, `load_set`) | the same |

Two things follow:

- `SZ=0 ./ricks render <video> <label>` gives the "before" picture of a video that has the look on. `SZ=1` tries
  the look on a video without touching its files.
- **Keep the line exactly as written, on a line of its own.** The shell and Python tools find it by its text, not
  by running the file. Any other spelling (inside a `/* */` block, `export {SZ}`, `= true && ...`) can make the
  engine and the tools disagree. To turn the look off, delete the line or write `false`.
- A video's `look.ts` must not import `src/engine/look/sz.ts` (the engine imports the video's look).

## 2. What it changes in every render

These parts are in the engine, so they work in a plain render and in a Blender set render.

| Part | With the switch on | Where |
| --- | --- | --- |
| Whip | 18 frames by default (at full speed by its fourth frame, then a long ease out); a pan on a tripod where the key before stood | `camera/camera.ts` |
| Change of place | a whip key with `jump: 1` (the camera turns right) or `-1` hides the cut inside one take; `peak` sets its top speed (default 180, at most 200 px a frame) | `Setup` in `camera/takes_api.ts` |
| Hit | `punch: true` on a key: the move is at full speed on its first frame and eases out. No camera kicks | `Setup.punch` |
| Staying on the tripod | `stand`, `keepFov` on a key | `Setup` |
| Arms and legs | two bones with a real elbow and knee, thinner limbs, a soft contact shadow under the feet | `chars_card/pose.ts` (`twoBone`, `cardLimbs`), `card.tsx` |
| Acts | wave, pat and the walk's bob are slower. (Laugh, cheer, jeer and chuckle are slow in every video, switch or not.) | `chars_card/pose.ts` |
| Laugh | three drawn mouth steps instead of a bobbing head | `laugh16` in `chars_card/face16.ts` |
| Pose tracks | a track may set `roll`, `shift`, `shrug`, `headRoll`, `bendMin`, `raw` | `PoseExtra` in `chars_card/pose.ts` |
| Puffs | dust and smoke take the light and the shade | `fx/fx.tsx` |
| Effects a video mounts itself | `Splash`, `FoamPatch`, `FoamRoll`, `SmokeTrail`, `Glint`, `Veil` | `fx/sz.tsx` |
| Hand-offs | eased 5 and 7 frame tables for a grab and a hand-off | `core/handoff.ts` |

Face sizes do not change with the switch (44 E4). A video may export `FRAMING` from its `takes.ts` to set its own;
the template does not.

## 3. What it changes only in a Blender set render

A video with `src/videos/<video>/blender_set.json` renders through `tools/threejs_set/render.sh`
([41](41_BLENDER_SET_KIT.md)). The picture finish lives there.

| Part | With the switch on | Setting |
| --- | --- | --- |
| Motion blur | the people layer is drawn 8 times a frame and the composite takes the mean (shutter 0.5); the tracked subject stays sharp | `RICKS_SZ_SUB` (8) |
| Captions | 1-2 words, at most 12 characters, drawn after the blur and the sharpen so they stay crisp | `CAPS_SZ` in `timeline.ts`; `python3 src/engine/tools/timeline.py --caps-sz <timeline.ts>` adds it to an older one |
| Shade, sky light, haze | the set's `look_sz` values go over `look_over` | `sets/<set>/set.json` |
| Finish | black point, contrast with a fixed pivot that leaves the darks alone, vignette, bloom, people lift, sharpen | `composite_sz` in `set.json` (defaults: `SET_DEFAULTS` in `bsk/config.py`) |
| The set page | its own options | `page_sz` in `set.json` (`sz=1&cam=take` reads the camera from the take) |
| Chunks | 50 frames instead of 100; set and people one after the other | `CHUNK`, `SZ_PARALLEL=1` |

Order of the composite: set, black point, grade, vignette, the mean of the sub-frame people pictures, bloom, lift,
sharpen, captions (`bsk/composite.py`).

Cost: eight people pictures a frame instead of one, so the people pass takes about eight times as long and the
scratch files are larger. The render still stops under 6 GB free (`MIN_FREE_GIB`).

## 4. What a plain render does with the switch on

A video without a Blender set has no sub-frame pictures, no composite and no set page. It gets section 2 and
nothing of section 3: no true motion blur, no sharpen, no haze, and 1-3 word captions.

So that a whip can still hide a change of place there, `render/Video.tsx` paints a whip blur with the switch on
(a key's `blur` sets its strength). **Look at your first plain render that uses a `jump` whip before you trust
it:** this fallback is simpler than the real motion blur.

## 5. How to check

- `./ricks selftest`: the acts never bounce, the BOUNCE and WHIPLEN maths, the switch rule and the two-bone arm,
  with the switch off and on; then the composite's own tests (`tools/check_sz_selftest.py`).
- `.venv/bin/python tools/check_sz.py frame <file>` measures a finished frame against the target numbers of
  44 F (black point, edge ring, grain, clipped share). `caption`, `shade`, `sun`, `box` and `halo` measure one thing
  each; the file's header lists their options. It is a report, not a gate.
- `./ricks check <video>`: with the switch on, WHIPLEN passes without a `dur` on the whip keys, and NOKICK still
  fails any entry in `KICKS`.

## 6. Known limits

- Two people with the same look move in step unless one passes its own `seed`.
- The plain render's whip blur (section 4) is a fallback.
