---
description: Add music and sound effects to a rendered video
argument-hint: <NN_short_name> <label>
---
Mix the sound for: $ARGUMENTS

1. Music comes from the user's own files in `music/`, effects from `sfx/` (see the README in each folder). If `music/` is empty, tell the user to add a track they are allowed to publish, and stop.
2. `./ricks sound <video> <label>` writes one mix per music track (`out/<video>_<label>_mix<k>.wav`). Tell the user which file is which track and let them listen.
3. After they pick: `./ricks sound <video> <label> --pick <k>` writes `out/<video>_<label>_final.mp4`.
4. For a review copy with the voice and effects but no music: `./ricks sound <video> <label> --review`.
