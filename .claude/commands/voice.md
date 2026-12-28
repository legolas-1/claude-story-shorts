---
description: Record the narrator's voice and time every word
argument-hint: <NN_short_name> [take number]
---
Record the voice for: $ARGUMENTS

1. Recording spends the user's ElevenLabs credits. If they have not asked for a recording in this conversation, ask first.
2. Run `./ricks voice <video>` (a second take: `./ricks voice <video> 2`). It writes `public/<video>/take<N>.mp3` and `voice.wav`.
   No ElevenLabs key? The user can record themselves: save the file as `public/<video>/take1.mp3`, then run `./ricks use-take <video> 1`.
3. Run `./ricks words <video>`. It times every word and writes `timeline.ts`. Read the printed words: fix split or misheard words with `./ricks words <video> --fix "A sleep=>Asleep"`.
4. Report the length in seconds. Over 60 s: say so and ask whether to shorten the script. Never change the pitch or the speed of the recording in code.
