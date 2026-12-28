---
description: Render a video to an mp4
argument-hint: <NN_short_name> [label, e.g. v1]
---
Render: $ARGUMENTS

1. Make sure `/check` passed for this video, and that at least 6 GB of disk is free (`df -h .`).
2. Test render at half size first: `./ricks render <video> <label>`. It writes `out/<video>_<label>.mp4` and a contact sheet. A render takes several minutes: run it in the background and wait for it to finish.
   If the video has `src/videos/<video>/blender_set.json` but there is no `.blend` file in `sets/<video>/` (true for the shipped sea train example), it renders the normal way, with flatter light, and says so.
3. Open the contact sheet and check it against the script, beat by beat.
4. When the user is happy with the test, render full size: `./ricks render <video> <label> --full` (1080 x 1920). It replaces the half-size file of the same label.
5. Give the user the path of the mp4. Next step: `/sound <video> <label>`.
