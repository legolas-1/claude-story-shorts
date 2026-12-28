# 38. Token budget: keeping Claude Code cheap on a video

Rules for anyone driving the kit with Claude Code. They cut token use by roughly 40-50 % per video without lowering
the result, because pictures are still looked at: once, and tiled.

## 1. Why a long session is expensive

Claude re-sends the whole conversation on every call. Cost grows with **calls x context size**, so one long session
costs far more than two short ones. In a measured build of one video:

- re-read context was 95-97 % of all tokens moved, and more than half of the cost;
- most of that was spent on calls made after the context had passed 300k tokens;
- what filled the context: Claude's own output and thinking (about 44 %), text tool results (about 35 %), images
  (about 7 %), fixed start-up context (about 15 %);
- one image costs about 1.6k tokens once, but it stays in the context for every later call.

## 2. The rules

1. **Hand off at about 300k tokens of context.** Stop, write down what is done and what is next in 10 lines, and
   start a fresh session from that note. This is the biggest saving.
2. **Keep a one-page `CONTEXT.md` in the video's folder**: the story in two lines, the files, the look flags that
   are on, the open notes. A new session reads it first instead of re-reading the story, rules and kit.
3. **Read only the part of a file you need.** Search for the line, then read a range. Never read these whole:
   `src/engine/chars_card/card.tsx`, `src/engine/camera/camera.ts`, `src/engine/chars_full/rig.tsx`,
   `src/engine/render/Video.tsx`, another video's `RULES.md`, or a session transcript.
4. **Edit, do not rewrite.** Change the lines that change. Rewriting a whole file sends all of it again as output.
5. **One sheet instead of many pictures.** Tile the frames you changed, beside the same frames before, with
   `tools/sheet.sh`, and read the sheet once. Open a full-size frame only to check one detail. Never read the same
   picture twice: write down what you saw.
6. **Do not poll.** Every status check re-sends the whole context. While a render runs, check at most once per
   5 minutes of work; no sleep loops of seconds.
7. **Run gates only where something changed.** `./ricks check`, `light`, `surfaces` and `walls` on this video only,
   and only when its code or the engine changed.
8. **Use the strongest model only where it pays.** A first build of a new look or scene needs the best model. A fix,
   a restyle, a timing change or a bug in an existing scene is done as well by a mid-size model. Listing files,
   estimating time and checking sheets against a list can go to a small model or a script. Use high effort, not the
   maximum, for mechanical steps.
9. **Short reports.** At most 15 lines: what changed (files), what was checked (sheet path), what is open. No code.

## 3. A brief for a build or fix sub-agent

```
Task: <one sentence, with the beat or frames>. Done when: <the check, e.g. a sheet of frames X, Y, Z shows ...>.
Context: read src/videos/<video>/CONTEXT.md first. Then only the part of a file you need. Never read card.tsx,
Video.tsx, kit-docs or another video's rules whole. Never read a session transcript.
Edit lines; do not rewrite whole files. No new files unless needed.
Pictures: make ONE sheet with tools/sheet.sh (the frames you changed and the same frames before) and read it once.
Gates: only on this video, only if its code or the engine changed.
Stop and hand back when your context passes about 300k tokens: what is done and what is next, in 10 lines.
Report: 15 lines at most: files changed, sheet path, what is open. No code.
```

## 4. The sheet tool

```
tools/sheet.sh <mp4 | folder | a.jpg,b.jpg> <out.jpg> [frames or seconds] [cols=4] [tile_w=270]
```

- From an mp4: frame numbers (`"0,45,128"`, 30 fps) or seconds (`"1.5s,4s"`). With none it takes 12 evenly spaced
  frames.
- From a folder: a glob pattern inside it (`"f00*.jpg"`). With none it takes every jpg and png.
- The sheet is capped at 1568 px on its long side. Twelve tiles cost one read of about 1.6k tokens instead of
  twelve reads.

`./ricks stills <video>` already writes a sheet: `out/<video>_stills/sheet.jpg`.
