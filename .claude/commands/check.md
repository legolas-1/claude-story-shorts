---
description: Run every code check on a video and look at the stills
argument-hint: <NN_short_name>
---
Check the video: $ARGUMENTS

1. `./ricks check <video>`: typecheck and every gate. It must end `GATES: PASS hard=0`. Fix the video's files and run it again; read the soft warnings too.
2. `./ricks flicker <video>`: every window must be `ok`.
3. `./ricks stills <video>`: one still early and late in every shot and a contact sheet in `out/<video>_stills/`. Open the stills and look at each one: faces visible, props where the voice names them, signs readable, no empty wall.
4. `./ricks walls <video>` until `WALLS: PASS`.
5. Tell the user what failed, what you fixed and what still needs their eye. Do not say a check passed unless you ran it and saw it pass.
