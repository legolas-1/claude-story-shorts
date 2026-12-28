# 32. The process: numbered rules, a production table, a set spec, checks, a separate judge, a sound step

How a video is kept on track: rules you can test, and checks that run on code, not on taste.

## The process in eight lines

1. **Numbered rules with tests.** [`RULES_BASE.md`](../RULES_BASE.md) is one page of rules for every video (B1,
   B2 ...), each with its check. A video's own rules are V1, V2 ... in `src/videos/<video>/rules.json`, written out
   as `RULES.md`; they win over the base. The builder and the judge read these two. The longer documents are
   references a rule points to.
2. **Every note becomes a rule.** After a review, write each lesson down with
   `./ricks rule add <video> "..." --check <name> --source "note on vN"`. A fix round that adds no rule repeats the
   mistake.
3. **One production table** (`production.json`): one row per beat or shot. Every gag is tied to a word of its beat
   (`on`, and `n` when the line says the word twice), with its camera, effects and sound (`sfx`). `./ricks words`
   re-times `production.md` from the real voice. The code cues the same key, `T(beat, word, n)`
   (`src/engine/core/clock.ts`), so a new voice take moves every gag with its word.
4. **A set spec before the look sheet** (`SETS.md`): per set, every part with its material and light, and at least
   15 things that move, each with the code name that moves it.
5. **Acting.** Nobody holds still over 12 frames (STILL). Every gesture has three beats, keyed with `seq3`
   (THREEBEAT). Something new happens at least every 2.5 s (NOVELTY). Two look-alike seconds in a row are rebuilt
   (LOOKALIKE).
6. **One builds, another judges.** The session that built the video does not judge it. A separate reviewer (a fresh
   Claude session or a sub-agent) checks the stills and the render against RULES_BASE and RULES.md and answers with
   one fix list: at most 12 lines, rule number first. See [roles/11](../roles/11_CHECKS_AND_CRITICS.md).
7. **Half-size tests, full-size final.** `./ricks render <video> vN` renders 540 x 960. Render the approved version
   again with `--full` as `vNfull`.
8. **Sound.** The voice is never changed. A music bed sits 27 LU under it and ducks while it speaks. Recorded
   effects play only on their events. The mix is -14 LUFS with a true peak of at most -1 dBTP. Listen to 2-3 options
   first.

A video runs the process when its `rules.json` has `"process": 1`. `./ricks new` sets that up for every new video
(not for a `_look` sample). Without `rules.json` the process gates only warn.

## Commands

| Command | Does |
|---|---|
| `./ricks rule init <video>` | turns the process on (`rules.json` and `RULES.md`) |
| `./ricks rule set-check <video> V3 STILL` | names the check that tests a rule |
| `./ricks rule list <video>`, `md <video>`, `names`, `base` | the list; `RULES.md` again; the check names; a parse check of RULES_BASE |
| `./ricks production <video> [check\|md\|times]` | the table against `script.txt`; `production.md` with frames; gag times as JSON |
| `./ricks sound <video> <label> [--under 27]` | 2-3 mixes to listen to: `out/<video>_<label>_mix<k>.wav` |
| `./ricks sound <video> <label> --pick <k>` | the picked mix on the full-size picture: `out/<video>_<label>_final.mp4` |
| `./ricks sound <video> <label> --review` | voice and effects, no music, laid on the render you review |

`./ricks check <video>` also writes `out/<video>_events.json`, which the sound step reads.

## Checks and thresholds

| Check | Run by | Measures | Fails when |
|---|---|---|---|
| STILL | `./ricks check` (`src/engine/check/process.ts`) | each visible person whose face is at least 3 % of the frame width: head, hands, feet and hips in screen pixels, plus blink, mouth, act and expression | no point moves 0.5 px and nothing changes for more than 12 frames |
| NOVELTY | `./ricks check` | events: cuts, dissolves, camera travels, kicks, whips, flashes, a person starting a new act or coming into view, production-table gags | a gap over 2.5 s, counted to the end of the video |
| THREEBEAT | `./ricks check` | a visible person starting an act other than idle or walking | the user is not keyed with `seq3` |
| LOOKALIKE | `./ricks lookalike` (`tools/check_lookalike.py`) | one frame a second at 72 x 128 grey, caption band left out; SSIM of each second with the next | SSIM over 0.70 |
| PRODUCTION | `./ricks production` (`tools/production.py`) | every beat has a row; every `on` word is in its beat's line; `n` is set for a repeated word | any problem |
| SETSPEC | `./ricks setspec` (`tools/setspec.py`) | per set: a Light line, 3 or more part rows, 15 or more moving things whose code name is in the video's code or the engine, next to a use of the clock | any problem |
| sound | `./ricks sound` (`tools/sound.py`) | loudness and true peak of each mix; how far the bed sits under the voice | the mix is off -14 LUFS by over 1 LU, the true peak is over -1 dBTP, or the bed is more than 2 LU off its level |

`RICKS_STILL_PX=2 ./ricks check <video>` raises the STILL threshold. Use it for a calibration run only.

### Three beats (`src/engine/core/beats.ts`)

`seq3(lf, marks)` takes the same marks as `seq` and flags the user `beat: true`. The rig then blends the old pose
into the new one in three beats: back 15 % of the move (anticipation), past the new pose by 12 % (action), then a
settle. The gesture takes 18 frames and starts 4 frames before the mark, so the action lands on the word.

## Calibration

- **STILL at 0.5 px, 12 frames.** The rig's idle breath, sway, glances and blinks keep every visible person moving,
  so a person who trips this gate was really frozen by the staging.
- **LOOKALIKE at 0.70.** The kit's own renders sit at a median SSIM of 0.15-0.20 with a maximum of 0.51-0.72; the
  best reference Shorts never pass 0.57. So 0.70 flags a pair that is the same picture twice.
- **THREEBEAT** fails on any video that was not keyed with `seq3`.

## The sound step

- **Music.** Put your own tracks in `music/` (see `music/README.md`). `./ricks sound` stops with a message when the
  folder is empty.
- **Options.** Each track 27 LU under the voice, plus the first track 24 LU under (a louder bed). `--under N`
  changes the level.
- **Ducking.** The bed holds its level while the voice speaks and comes up 6 dB in pauses of 1 s or more (0.25 s
  ramps). It fades in over 0.5 s and out over 1.5 s after the last word.
- **Effects.** Put `.wav` files in `sfx/` (see `sfx/README.md`). A table row's `sfx` plays `sfx/<name>.wav` on its
  word. `air_woosh` plays on every camera whip, `deep_hit` on a camera kick of strength 1.0 or more when no table
  sound is within 0.3 s. Each effect sits 16 dB under the voice. A missing file is skipped with a message.
- **One gain.** No pitch, pace or filter on the voice. The whole mix gets one gain, then a limiter at -1.5 dBFS.
