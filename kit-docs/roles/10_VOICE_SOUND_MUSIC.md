# Voice, sound and music

For whoever records the narrator, times the words and mixes the sound. Base rules:
[RULES_BASE](../RULES_BASE.md) B49-B53, B68. Slash commands: `/voice`, `/sound`.

No music and no effects ship with the kit: put your own in `music/` and `sfx/` (each has a README).

## A. The voice

1. **`./ricks voice <video>` records `src/videos/<video>/script_tts.txt`** with ElevenLabs `eleven_v4` (stability
   0.5, style 0, speed 1.2) and makes `public/<video>/voice.wav` at -14 LUFS, 48 kHz mono. The key is
   `ELEVENLABS_API_KEY` in `.env`; the voice is the `CLANCY` id in `ricks`. Take 2: `./ricks voice <video> 2`; back to
   take 1: `./ricks use-take <video> 1`. Other settings go after `--` (`-- --speed 1.1`). Record before the build.
2. **Never change the voice's pitch or pace in code** (no asetrate, atempo, rubberband, time-stretch): it sounds
   squeezed. Clean-up only (denoise, EQ, compression, limiting, loudness). Fix pace at the source: speed, tags, text.
3. **`script_tts.txt`:** delivery tags only on the first line (`[excited, talking fast]`), CAPS on at most 3-5 words
   (CAPS slow the voice), numbers as words, no brackets or abbreviations. Read every line out loud once.
   [GUIDE §9](../../scripts/GUIDE.md)
4. **At speed 1.2 the voice reads about 3.4 words a second:** 45-60 s is about 150-205 words.
5. **Check your ElevenLabs credits first.** When measured, a take cost about 0.4 credit per character: 500-600 for a
   71 s Short.
6. **Voice from frame 0:** no intro, no outro, no call to action.

## B. Word timing

7. **`./ricks words <video>` times every word** (faster-whisper `small.en`, on your computer) and writes
   `timeline.ts`. Read the printed words; fix splits and misheard names without listening again:
   `./ricks words <video> --keep --fix "A sleep=>Asleep"`.
8. **`script.txt` writes numbers as digits,** the way Whisper hears them, so the timing matches.
9. **After a re-record, re-read `timeline.ts` and every cue.** `./ricks words` re-times the production table too.
10. **The model downloads once.** `RICKS_WHISPER_MODEL=base.en` picks a smaller one.

## C. The sound step (after the render)

11. **The mix:** the voice untouched, a music bed that ducks under it, effects only on their events, all at -14 LUFS
    with true peak at most -1 dBTP.
12. **`./ricks sound <video> <label> [--under 27]`** writes the options `out/<video>_<label>_mix<k>.wav`;
    **`--pick <k>`** puts one on the picture as `out/<video>_<label>_final.mp4`.
13. **Let the user hear the options first:** the first two tracks at the set level, and the first track louder
    (24 LU under).
14. **The voice is never changed in the mix:** one gain for the whole mix, then a limiter at -1.5 dBFS.

## D. Music

15. **Put tracks you may publish in `music/`** and note where each came from. `RICKS_MUSIC_TRACKS="a,b"` picks tracks
    by file name without the extension.
16. **The bed sits 27 LU under the voice.** A playful, sneaky (pizzicato) track suits these stories.
17. **Ducking:** the bed holds while the voice speaks and comes up 6 dB in pauses of 1 s or more (0.25 s ramps); it
    fades in over 0.5 s and out over the 1.5 s after the voice ends.

## E. Effects

18. **Effects only on their events** (contacts, hits, whips): real recorded sounds, no generic thud or pen, about
    16 dB under the voice's speech level.
19. **Placed by code:** each `sfx` of `production.json` on its word; `air_woosh` on every camera whip
    (`RICKS_WHIP_MERGE=0.5`: one woosh per whip); `deep_hit` on camera kicks of strength 1.0 or more with no table
    sound within 0.3 s. `TOONS` effects get none. Whips and kicks are read from `out/<video>_events.json`: run
    `./ricks check <video>` first.
20. **Every sound name needs its file `sfx/<name>.wav`.** `./ricks sound` skips a missing one with a note, and `./ricks production <video> check` fails it once `sfx/` holds effects. The
    21 example uses `mech_move`, `deep_hit`, `crowd_laugh`, `gear_tap` and `cloth_slide`.

## F. Checks

21. **`./ricks sound` ends `SOUND: FAIL`** when a mix is more than 1 LU off -14 LUFS, its true peak is over -1 dBTP,
    or the bed is more than 2 LU off its level.
22. **A reviewer can measure sound but not hear it.** The user judges the music and effects by ear.

## G. Before upload

23. **No upload without a music bed the user picked,** unless they ask for voice only.
24. **Cut dead air between sentences to about 0.15-0.2 s on the take.** Keep the pauses that land a joke (after a
    punch line, after the reveal). Never touch speed or pitch.

## H. Contact sound and review

25. **Every contact has a recorded sound on its exact frame:** metal on metal for tools and machines, with quick ticks
    under the voice while something turns or is screwed (a spanner: a click every 1-2 frames, a dead stop on one
    frame). The strongest hit of the video is the breaking point.
26. **A sound is never cut off.** Crowd, laughter and room sounds fade out over about a second and cross a join.
27. **The user reviews with sound:** `./ricks sound <video> <label> --review` lays the voice and the effects, without
    music, on `out/<video>_<label>.mp4`. For one chunk add `--picture FILE --start S` (S: the second of the voice
    where the clip starts).
28. **A thing the voice names by its sound is heard** (an animal, a bell, a horn).
29. **Record a paid take only when the user says so,** after they have seen each changed script line, before and
    after.
