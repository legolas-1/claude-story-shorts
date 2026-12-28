---
description: Write the story file and voice script for one Short, then run the code checks
argument-hint: <story idea or picked story>
---
Write the script for this story: $ARGUMENTS

1. Read `scripts/GUIDE.md` in full and `kit-docs/roles/01_STORY_AND_SCRIPT.md`. Look at `scripts/21_upside_down_cannon.md` as the model for the file layout.
2. Pick the next free number: `ls scripts` and `ls src/videos`. The file is `scripts/NN_short_name.md` (lower case, underscores).
3. Write the story file: title and other titles, `Type:`, `Twist 1:`, `Twist 2:`, `Frame 0:`, `Odd object:`, `Effects:`, `Prize:`, `Callback:`, `Source:`, `Length:`, `Truth:` (what is real, what is made up), then `## Voice script` (one `[shot]` line per beat in a code block), `## Picture notes` (one line per beat) and `## Facts and sources`.
4. Length: 150 to 205 words (45 to 60 seconds). A hook that shows one person doing one odd thing to one object. Two twists. No hedging words, no crude jokes.
5. Run `./ricks script scripts/NN_short_name.md`. Fix every problem it prints and run it again until it says `SCRIPT: PASS`.
6. Show the user the voice script, the two twists and the list of made-up parts. Wait for their OK before `/new-video`.
