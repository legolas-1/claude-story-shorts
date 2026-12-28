# Production ops

For whoever runs the machine: the `./ricks` command, the order of the steps, disk limits during renders, drawing
reference pictures in ChatGPT, and working habits. The order of work in detail:
[12_MAKING_A_VIDEO](../references/12_MAKING_A_VIDEO.md).

## A. The kit and the command

1. **The kit is one folder with one command.** It keeps its own `.env` (the ElevenLabs key), `.venv` and
   `node_modules`. Run `./setup.sh` once, then `./ricks setup` to check. Fix kit problems in the kit (engine, tools,
   documents).
2. **Commands** (`./ricks` alone prints them all): `setup`, `script`, `new`, `voice`, `use-take`, `words`, `check`,
   `flicker`, `stills`, `light`, `walls`, `surfaces`, `blank`, `render`, `sound`, `lookalike`, `upload-copy`, `status`,
   `archive`, `blender`, `blenderset`, `meshy`, `rule`, `production`, `setspec`, `selftest`, `scout`.
3. **`./ricks new <NN>_<name>` copies `src/videos/_template`** and writes `rules.json` with `"process": 1`, which
   makes the process gates hard for that video. A video without `rules.json` only gets warnings from them.
4. **Put every improvement that helps any video into `src/engine/`,** not the video folder.
5. **Try a look with an `exp` key first:** `RICKS_EXP=a+b ./ricks render <video> <label>`. A new look stays opt-in
   behind a story flag or an `exp` key until the user makes it the default, so other videos render as before.
6. **Keep every version (v1, v2, v3 ...).** One day the new one is worse.

## B. Order and stops

7. **Order, with the user's stops:** story (with `production.json`), look (`SETS.md` and a look sheet, approved), voice,
   build (then the gates), render at half size with review, sound (full size), package, upload. Never build before the
   look sheet is approved. [B54](../RULES_BASE.md)
8. (Retired.)
9. **Build with your strongest model at high effort; let a separate session or subagent be the judge.**
10. (Retired.)
11. (Retired.)
12. (Retired.)
13. **Build in one session,** not in parallel block agents: one builder remembers every file and the judge checks the
    whole sheet. Section G is the exception.

## C. Disk

14. **Free disk only inside the kit folder** (old renders in `out/`). Never delete, prune or shrink anything outside
    it, such as Docker data or another app's files, and never offer to. Ask before deleting any of the user's files.
15. **A render needs 3.5 GB free to start; a watchdog stops it under 1.2 GB.** Renders fill the disk through swap.
16. **`./ricks blender` refuses under 4 GB free.**
17. **Swap fills the disk.** Close heavy browser tabs once you are done with them, and pause under 3 GB free. A
    deleted file that an app still holds open keeps its space until the app restarts.
18. **Run one Blender job at a time.** Check `uptime` and the top processes before you give an ETA: other work shares
    the GPU.
19. **Delete pulled study frames after use and pull them again when needed.** Read frames one at a time; holding all
    of them in memory fills swap and disk.
20. **Ask before deleting renders.**

## D. ChatGPT pictures

Model references (turnarounds, material tiles) are drawn in ChatGPT:
[06_3D_MODELS_CHATGPT_BLENDER](06_3D_MODELS_CHATGPT_BLENDER.md).

21. **Draw in the user's ChatGPT through Claude in Chrome.** When the user marks redraws, draw them at once; never ask
    the user to upload pictures instead.
22. **Expect a picture limit.** A Plus plan stopped after 36 pictures in about an hour and reset about 3.5 h later.
    Draw the needed pictures first, keep redraws few, render while you wait.
23. **If one chat keeps refusing, open a new chat and attach the references again.** A long chat also drifts off
    style after about 60 pictures.
24. **Write an age line for anyone younger than the reference shows** ("she must look 38, not 25").
25. **Saving pictures, in order of preference:** (1) `fetch(img.src)` to a blob and click a made `<a download>`;
    (2) when Chrome allows one download per tab, put each blob in Cache Storage, join them into one file from one
    same-origin tab and split it locally on the PNG signature; (3) capture native-size zoom tiles and stitch them with
    ffmpeg. Return only sizes and counts from page scripts.
26. **Drawing through an image API is paid per picture and needs the user's approval.**

## E. Downloads and accounts

27. **Downloaded models (Sketchfab, Blendkit, Meshy) need the user's pick, sign-in and approval.** Note the licence and
    add the credit to `public/models/CREDITS.md`.
28. **No keys leave the machine:** never print, copy or zip `.env`.

## F. Working habits

29. **When you study a reference Short, measure every frame at 30 fps,** label eye estimates as estimates, keep the
    downloaded frames out of git and delete them once the findings are written. Every rule change from a study is a
    proposal until the user approves it.
30. (Retired.)
31. **Save usage:** read only the reference for the current step; never open a frame at full size; measure before
    looking; test at half size; at most two rounds per piece; do not touch what is approved.
    [38](../references/38_TOKEN_BUDGET.md)
32. **Agents:** one job and its own files per agent; the main session merges; lighter models for simple jobs, the
    strongest for hard ones; collect a spawned agent's result before you end the turn.
    [05](../references/05_AGENT_TEAM.md)
33. **Ask the user where to render.** Their own computer is much faster than a cloud sandbox.
34. **A full render of a 71 s Short took about 12 min** (two muted halves, the audio, a one-frame-a-second sheet). A
    still must render inside 240 s.
35. **Keep review notes and gate logs outside `out/`.**
36. **An exact copy of someone else's Short is a private study, never uploaded.**

## G. Parallel workers (a long shot-by-shot job only)

From a shot-for-shot rebuild: [37](../references/37_LEARNINGS_FROM_A_REBUILD_STUDY.md) B3-B4.

37. **Split by contiguous shot ranges.** Each worker edits only its own shot files in its own copy. The coordinator
    owns shared files and global look changes. A seam belongs to both neighbours. A change to an exported component is
    copied to the copies that depend on it at once. Two writers on one file overwrite each other.
38. **Each worker runs its own frame review loop, and its brief says why each fix is needed.** Stills alone miss
    motion faults, and bare fix lists make workers chase symptoms.
39. **Share one render lock when the machine is tight** (a `mkdir` lock, about two renders a round) and render ranges
    with `--bundle-cache=false`. A stale bundle costs a round.
40. **When a render fails, read its real error before you retry.** A vanished `node_modules` comes back with `npm ci`.

## H. Blender sets and long renders

41. **A video with a Blender set renders in three.js** (`src/videos/<video>/blender_set.json`, `tools/threejs_set`):
    Blender's materials live in WebGPU, about 2 s a frame at 1080 x 1920 and 32 samples on an M2, every version full
    size. [threejs_set README](../../tools/threejs_set/README.md)
42. **Long renders go in chunks that are each a playable part** (100 frames; 50 with the `SZ` switch). A stopped
    render goes on from its last part.
43. **A fix re-renders only the frames it touches.** `RICKS_SET_FRAMES=380-389 ./ricks render <video> <label>` renders
    one range of a Blender set video. A plain video has no range option: `./ricks render` renders it whole.
44. **Never edit a script while it runs** (`tools/render.sh`): bash reads the file as it goes.
45. **When free disk nears the 6 GB stop of a Blender set render, ask the user to close apps.** Lower the limit
    (`MIN_FREE_GIB`) only on the user's OK, for that one run.

## I. Reviews and revisions

46. **A revision shows what changed, not the whole script again:** each changed line, before and after.
47. **The user reviews with sound.** After a render run `./ricks sound <video> <label> --review`: it lays the voice and
    the effects, without music, on the file. For one chunk add `--picture FILE --start S`. The music is picked later.
48. **Render one chunk per script line and show each when it is done.** A note on one line re-renders that chunk only.
    Keep the chunk list with its frame ranges beside the render (see rule 43 for what the kit can render by range).
49. **The user's notes come by the second. Map each to its line and chunk first.**
50. **Record a paid voice take only when the user says so,** after they have seen the script changes (rule 46).
