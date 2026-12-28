# Story and script

For the writer: whoever finds the idea, checks the facts and writes the story file, `script.txt` and `script_tts.txt`.
The one-page base rules are [RULES_BASE](../RULES_BASE.md) B1-B11, B65 and B71. The full guide with examples and the
file format is [scripts/GUIDE.md](../../scripts/GUIDE.md) (called GUIDE below). Check a story file with
`./ricks script scripts/NN_slug.md`. Rule numbers are fixed: other documents point at them.

## A. The formula

1. **Use the formula.** Line 1 is someone doing something that sounds crazy. People laugh and it keeps getting bigger.
   The real reason comes at the turn. At the end the laughers get exactly what they laughed at. The current shape of it
   is section J. (GUIDE §4c, §4d; B1)
2. **The reason comes at the turn, not after the hook.** "You see," may open it but is not required. No background
   bridge after the hook; line 2 is rule 52.
3. **Every script has a hook and two twists, named in the header** (`Twist 1:`, `Twist 2:`). Twist 1 is at the turn,
   65-75 % in. Twist 2 is in the last beat: a new fact or flip, never twist 1 again. Check: `./ricks script` fails
   without both lines and prints where the turn starts. (GUIDE §6, B4)
4. **Twist 2 is karma of the exact kind when it fits:** the laughers end up with the very thing they laughed at.
5. **Show the climax working before the mechanism is said.**
6. **Every odd act in the middle is a new picture of a new act,** never a line of explanation.
7. **Chain beats with "but" and "so", never "and then".** A line that changes place or time starts with its story
   word (But, So, Then, Now, Meanwhile). Why: each beat must cause the next, and the picture changes on that word.
   (GUIDE §5, B7)
8. **The real mechanism is short:** one or two short sentences (rule 56), at most about 4 s, shown as one picture.
   Why: a long explanation near the end loses viewers. (B9)
9. **The why line can get a picture from another scale:** a cutaway, or a comparison with an everyday thing.
10. **The last line reuses the hook's words with a new meaning, or flips who was the fool.** No goodbye, no
    "subscribe". How the picture ends is rule 58. (GUIDE §6)

## B. The hook (0-3 s)

11. **One sentence, at most 15 words:** He, She or They, one simple act, one everyday object. No reason, name, year,
    place or question. (GUIDE §4, B2)
12. **The act must make the user look stupid.**
13. (Replaced by rule 52.)
14. **No name or year in the first 10 s.** Why: a name or a date this early is where most viewers leave.
15. **The hook is frame 0.** Name it in the header as `Frame 0:` (the act with its danger in one picture). If the hook
    has no danger that fits the same picture, sharpen the hook.
16. **Name the odd object and its close-up word** (`Odd object:`, said in the first two beats) **and 2-4 punch words**
    (`Effects:` flush, steam, sweat or pop; at most one per 6-8 s). Check: `./ricks script`. (B8)

## C. Mistakes that make a bad story

17. **Never give the twist away before the turn.** No line may hint the act is smart (faking, a plan, a trick, a
    reason). Check: `./ricks script`. (GUIDE §5c, B5)
18. **No crude gags** (pee, poop, farts, undressing, vomit, snot). Check: `./ricks script`.
19. **No hedging in the voice** ("the story goes", "reportedly", "legend says"). A detail that needs a hedge is a
    myth: drop it. Check: `./ricks script`.
20. **Not dry: at most one year and five numbers, each shown on screen.** Why: feelings and pictures carry a Short,
    not dates. Check: `./ricks script`.
21. **The hero is an ordinary person,** not a king. Why: viewers root for an underdog.

## D. Length and tightness

22. **45-60 s, about 150-205 words** at the voice's speed 1.2 (about 3.4 words a second). `./ricks script` accepts
    90-235 words. Every sentence moves the story; every other one brings something new. (B6)
23. (Retired.)
24. **Length is not the enemy; a list of facts is.** A story that keeps turning holds people.
25. **One idea per sentence, 4-14 words.** Exact small numbers beat statistics. Every sentence is something the camera
    can show. (GUIDE §5)
26. **Every line is a physical act.** For each line write the literal picture, the same thing ten times bigger, and
    what it does to three bystanders. Build the bigger ones. Why: a picture that only repeats the sentence is flat.
27. **A line that says who someone is or what they plan shows them where that is true** (a Paris dealer is seen in
    Paris). ([11](../references/11_MOTIVATED_CAMERA_AND_PROPS.md))

## E. Truth labels and sources

28. **Every fact has 2 sources, one strong** (newspaper, museum, court record, official body). Wikipedia alone is not
    enough. (GUIDE §7, B10)
29. **Say which kind of story it is in the `Truth:` line:** true story; made-up story around a real thing; true story
    with made-up side characters; or "from a Reddit post, not confirmed". List the made-up parts under `## Made up`.
30. **No invented quotes, acts or results for real named people.** Never change dates, numbers or outcomes.
31. **Do not copy another creator's invented plot.** Only the real trick and why it works may be reused.
32. **Real stories beat what-ifs. Use simple objects** (ice, boxes, carts, signs, food, boats); never an animal as
    the main thing. A machine may be the main thing (rule 51). Why: animals are hard to model and animate well. (B11)
33. **Period kits carry their own naming notes.** Japan and Georgian stories use real names; India keeps buyers and
    officials unnamed unless a source names them; signs the viewer must read are in English.
    ([14](../references/14_JAPAN_KIT.md), [15](../references/15_GEORGIAN_KIT.md), [16](../references/16_INDIA_KIT.md))

## F. Finding an idea nobody has made

34. **Never pick from memory or listicles.** Why: every famous "everyone laughed" story already has many Shorts.
35. **Start from leads:** `./ricks scout leads` (Wikipedia "Did you know" hooks plus odd news). Then dig in archives,
    court records, books and Reddit write-ups. (GUIDE §8)
36. **Crowd-check every candidate:** `./ricks scout crowd "words" ...`. Skip TAKEN (a Short over 100k views in the
    last 3 months) and CROWDED (5 or more in the last month). Read the printed titles: the count can miss.
37. **Reddit:** a post is one person's word. If news confirms it, tell it as true. Otherwise label it made-up, retell
    it in your own words and leave out usernames and identifying details. (GUIDE §7)
38. (Retired: it was about a tool that is not in this kit.)
39. **Never retell a story that already has a well-known Short.** Rule 36 finds them. (GUIDE §8)

## G. The files

41. **The story file `scripts/NN_slug.md`** follows GUIDE §10: title, twists, Frame 0, Odd object, Effects, Prize,
    Callback, Source, Length, Truth, the voice script, picture notes with the light of each beat, facts and sources.
42. **`src/videos/<video>/script.txt`** has one line per beat starting with its shot name (`[hook] ...`), numbers as
    digits the way Whisper writes them. **`script_tts.txt`** is what the voice reads: the same lines, numbers as
    words, a delivery tag on the first line, CAPS on at most 3-5 words. (GUIDE §9,
    [10_VOICE_SOUND_MUSIC](10_VOICE_SOUND_MUSIC.md))
43. **Write the production table with the story** (`production.json`: a row per beat, every gag tied to a word).
    Why: a new voice take re-times everything from one file. Check: `./ricks production <video>`.
    ([32](../references/32_PROCESS_RULES_AND_CHECKS.md), B55)
44. **A separate reviewer judges every script before it is shown to you:** a fresh Claude session or sub-agent that
    reads only the script. ([32](../references/32_PROCESS_RULES_AND_CHECKS.md))
45. **Run the GUIDE §11 checklist** before a script is done.

## H. Plants and payoffs

46. **Plant what pays off:** the object of the last gag is seen clearly early. Why: a final gag only lands when the
    viewer already knows the thing. ([37 A1.7](../references/37_LEARNINGS_FROM_A_REBUILD_STUDY.md))

## I. The hook, the middle and named companies

47. **Line 1 ends on the odd word, and its verb shows the odd thing** ("... and it freezes every single minute"),
    never on a plain place noun. Why: a hook that ends on its dullest word hides what is odd.
48. **At most three mockery beats in a row without something new** (a new act, place, object or person who acts).
    Why: a stretch where nothing new happens is where viewers swipe.
49. **A twist that names a real company or product is staged as who did what to whom, with a visible time jump:**
    the company copies, the old owner gets paid; "decades later" is a new place in new light. Never one person alone
    with the product. Why: otherwise it reads as "he bought one".
50. **The title's promise lives in the first line, not in the last beat.** A fact told only in the last seconds (a
    company, a lawsuit) is twist 2, never what the title sells.
    ([12_CHANNELS_PACKAGING_UPLOAD](12_CHANNELS_PACKAGING_UPLOAD.md) rule 24)

## J. The duel shape and clear lines

This is the shape to write now; where it differs from sections A to D, it wins. Detail and checks:
[44](../references/44_LEARNINGS_FROM_VIDEO_23.md) sections A and B, and GUIDE §4d.

51. **Line 1 is one person changing a good thing by hand:** one odd, unnecessary act on a brand-new or perfectly good
    machine or object, done with their own hands. The sentence names the act, not its result. A machine may be the
    hero; get its model from BlenderKit or Meshy. Why: an opening on a result or a wide place is hard to follow.
52. **Line 2 says the rule of the game and the prize in one sentence** (what is fought over, who wants it, how it is
    decided), **and both are in the picture.** The header names `Prize:`. The prize is lettering or a prop in the
    scene, up before its word. A contest word (race, bet, duel) is said in the first two beats. Check: `./ricks script`.
53. **One rival, with the normal, better-looking thing, and one joke.** The rival arrives in one camera move and
    jokes once about the hero's thing. Why: without the rival's machine early there is no contest to watch.
54. **The hero does not answer, and loses first:** a held flat face and one blink, then a first loss the viewer can
    see (a prize changing hands, a sign hung on the wreck). Why: it makes the ending a payback.
55. **The test is counted in three steps, and each number says what it measures** ("Mile one: the water is ten feet
    deep. Mile two: five feet. Mile three: two."). Each number stands beside something that shows its size.
56. **Say the cause before the effect, in plain words.** When something stops, breaks or turns, the sentence before
    gives the reason. The reason at the turn is two short sentences a child could repeat; better still, a thing from
    home shown in three steps (the home thing, a simple mark, the real machine).
57. **The rival is beaten by his own advantage, and his joke comes back** as words or as an object in the last
    exchange. The header names `Callback:`: the joke's words are said twice, the second time in the last two beats.
    The loser sees his mistake and is sad before he begs. Check: `./ricks script`.
58. **The ending settles both people and stops on a picture.** After the payback, one closing turn (twist 2) says
    what became of the rival and the hero and ends on a phrase the script planted earlier. Then about 20 silent
    frames on a held face. No summary, no goodbye.
59. **Every word is one a ten-year-old knows.** No trade or story-craft words ("stake", "wager", "tender").
60. **Every line has a job the viewer can name.** Cut or rewrite a line that only sets a scene, or whose point needs
    the next line.
61. **No jump between two lines: a reaction comes after its cause is said** (the rival looks at the hero's machine,
    then drops his pipe).
62. **A law, rule or custom is named and explained in the same sentence:** whose it is and what it says.
63. **Words on signs and in quotes are in the order people say them** ("Scrap iron for sale", "Then comes race day").
64. **A joke is a prop gag that pays off later, not a one-off.** Replace a weak joke; do not keep it.
65. **A revise shows what changed, not the whole script again:** each changed line, before and after.
