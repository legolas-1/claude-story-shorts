# Script guide

How to write the title and the 45-60 s script of an animated Short made with this kit. Check a story file with
`./ricks script scripts/NN_slug.md`. The writer's short rule list is
[kit-docs/roles/01_STORY_AND_SCRIPT.md](../kit-docs/roles/01_STORY_AND_SCRIPT.md).

- Section numbers are fixed: tools and other documents point at them (§4d, §5c, §10).
- §4d is the shape to write now. Where an older section differs from it, §4d wins.
- Two scripts ship as examples: [21_upside_down_cannon.md](21_upside_down_cannon.md) (the §4c shape) and
  [12_receipt_sign.md](12_receipt_sign.md) (written under earlier rules; its note says so).

## 1. What these Shorts are

- **Content.** Funny or surprising things that really happened: loopholes and odd deals, promotions that backfired,
  dumb crimes, odd laws and bans, freebies that became the product, "why do we still..." explainers. A made-up little
  story wrapped around a real thing is also fine (§7).
- **Tone.** Excited and a bit cheeky, never mean. The viewer ends up thinking "wait, really?"
- **Original.** Many channels share this look. Your edge is your own topics, your own jokes and checked facts (§8).

## 2. What fits the animation

Pick stories that can happen in a world the kit already has (`src/engine/kits/`). A new world needs a set build
first ([kit-docs 41](../kit-docs/references/41_BLENDER_SET_KIT.md)).

| Kit | World | Good for |
|---|---|---|
| `grocery` | 1930s corner grocery: shelves, counter, door, cart | Shop deals, coupons, promotions, products |
| `downtown` | 1930s street: cars, parking meters, shop fronts | Crimes, cops, mail, parades, crowds, traffic |
| `room` | Dressed rooms and a showroom | Shops, offices, sales |
| `streetcar` | 1902 streetcar, rails, snow and rain | Travel, cities, winter stories |
| `japan` | Edo Japan, 1600s (kit-docs 14) | Lords, samurai, castle intrigue |
| `georgian` | England, 1760s: moor, road, horses and carts (kit-docs 15) | Stories in 1700s England |
| `india` | Chandigarh: indoor and outdoor sets (kit-docs 16) | Modern India, trade and auction stories |
| `alpine` | Switzerland, 1900-1925: valley, early car (kit-docs 21) | The old Alps, early motoring |
| `napoleonic` | Vienna, 1805: bridge, gun bank, court (kit-docs 26) | Soldiers, bluffs, courts |
| `seaside` | Victorian seaside town: shore, town, train (kit-docs 40) | Beaches, piers, rides |
| `pirate` | A ship's deck, sea, galleons (no shipped video uses it yet) | Ships and sea fights |

Video 21 has a harbour quay of its own (`src/videos/21_upside_down_cannon/`). Signs, papers, forms and boards are
built per story.

- **Characters:** young man and woman, man, woman, old man, grandma, kid, clerk (`goldman`), baker, banker, cop,
  nurse, teacher, preacher, rancher, mechanic, paperboy, two shoppers. Period kits add their own casts.
- **Avoid:** places no kit has (space, for example); animals as main characters; famous real landmarks; gore, and
  deaths played for laughs.
- **Best eras:** 1890s-1990s America and Britain, plus the period kits. The cartoon style reads as "old days".

## 3. Titles

**Evidence.** A [vidIQ study of 4M+ videos](https://vidiq.com/research/youtube-title-formulas-study/): "Turning X
into Y" titles got more than 3x average views, "Banned / illegal" more than 2x, "How X did a surprising thing"
nearly 2x, titles ending in a question 0.82x. An
[analysis of 10k trending Shorts](https://www.tunepocket.com/youtube-shorts-video-titles/): 8 words and 51 characters
on average.

1. **Length.** 4-8 words, 25-50 characters, in Title Case. No hashtags; at most one emoji (usually none).
2. **Patterns that work:**
   - `The [Thing] That [Odd Result]`: The Sign That Turned Shoppers Into Spies.
   - `Why [Odd Practice]`: Why They Buried Cannons Upside Down.
   - `Turning [Small] Into [Huge]`: He Turned Pudding Into Free Flights.
   - `The [Thing] That Was Banned / Illegal`: The Year America Banned Sliced Bread.
   - `The [Person] Who [Odd Act]` and `How [Small Thing] [Did Big Thing]`.
3. **Stack two frames** when it still reads in one glance: "He Turned 25¢ Cups Into 1.25M Miles".
4. **Never use "you won't believe", and never put the twist in the title.** A title may end in a question mark; a
   statement is the safer pick when both read as well.
5. **The title promises the hook.** The first spoken line delivers what the title says within 2 s, but not in the same words:
   "Why They Buried Cannons Upside Down" against "He drags an old cannon onto the dock and buries it upside down."

## 4. Hooks: the first sentence, 0-3 s

**Evidence.** [OpusClip](https://www.opus.pro/blog/youtube-shorts-hook-formulas),
[Subscribr](https://subscribr.ai/youtube-strategy/scripting-youtube-shorts-engagement) and
[Social Media Examiner](https://www.socialmediaexaminer.com/youtube-shorts-hooks-and-curiosity-loops-that-explode-your-views/)
agree: the first 1-3 s decide whether people stay, and starting mid-action with a contradiction works best. These
are vendor blogs: direction, not proof.

1. **One sentence, at most 15 words.** Plain words a 10-year-old understands at first hearing. No year, no "once
   upon a time", no question.
2. **Default: one simple act that sounds absurd, or that everyone knows is a stupid thing to do.**
   - One person (He, She or They), one act, one everyday object. No name, year or place.
   - The act is simple enough to picture at once: taping a sign, burying a cannon. Not a plan, a deal or a situation.
   - Give no reason and no hint of the twist. The "why" is the whole video.
   - Examples: "He tapes a sign to his own cash register: No receipt? Your groceries are FREE." "He drags an old
     cannon onto the dock and buries it upside down." "She sues the city over a piece of chalk."
3. **Other types, only when no absurd act fits:**
   - Payoff first: "This guy turned $3,000 of pudding into 1.25 million airline miles."
   - Paradox: "This company gave away free flights, and it cost them 48 million pounds."
   - Bold claim: "There's a way to tell a human made up a number."
4. **Put a concrete object in the hook.** The picture shows the act in the same second. **The hook is frame 0:** one
   picture of the act with the danger or the stake in view, named in the header as `Frame 0:`. If the hook has no
   danger or stake that fits the same picture, sharpen the hook.
5. **The hook is half of the loop.** The last line answers it or echoes it (§6).

## 4b. What holds viewers

1. **The best hook is an absurd act with an object** (§4).
2. **A year or a name in the first 10 s costs the most viewers.** So does a background line ("Back then...") right
   after the hook. If a name matters, say it once, after the turn.
3. **Explaining loses people at the end.** Say the mechanism in one or two short sentences (at most about 4 s),
   through one picture, then the twist.
4. **Length is not the problem.** A story that keeps turning holds people; a list of facts does not.
5. **Hold back the motive until about 70 % of the way through.**
6. **The last line reuses the hook's words with a new meaning, or flips who was the fool.**
7. **One concrete picture explains the idea,** not a paragraph.

## 4c. The karma formula

Script 21 is written this way. §4d sharpens it and wins where the two differ.

- **Hook:** someone does something that sounds completely crazy (§4).
- **Mockery:** people laugh, and each beat makes it bigger (more, again, worse).
- **The turn:** the real reason comes out (twist 1), at the turn and not right after the hook.
- **Twist 2 is karma of the exact kind:** the laughers end up with the very thing they laughed at (they buy the ice,
  they push the cart, they tie up to the cannon).
- Real stories beat what-ifs. Simple objects; never an animal as the main thing. Bright places with many colours.
- Reddit suits this shape (malicious-compliance and revenge stories); label an unconfirmed one made-up (§7).

## 4d. The hand-made-machine duel, and clear lines

The shape to write now. The why of each point: [kit-docs 44](../kit-docs/references/44_LEARNINGS_FROM_VIDEO_23.md)
sections A and B.

**The shape**
1. **Line 1: one person changes a brand-new or perfectly good thing by hand.** The sentence names the act, not its
   result: "He put his brand-new train on legs as tall as a house." Frame 0 shows the hands doing it. The thing may
   be a machine.
2. **Line 2: the rule of the game and the prize, in one sentence.** What is fought over, who wants it, how it is
   decided: "Only one ride can sell tickets on this beach, and two men want the ticket booth. So the town sets a
   race: first to the next bay keeps it." A race, bet or contest is named here, never first when it happens. The
   prize is lettering or a prop in the scene.
3. **One rival, with the normal, better-looking thing, and one joke** about the hero's ("Trains don't swim, boy!").
4. **The hero does not answer, and loses first,** where the viewer can see it (a prize changing hands, a sign hung
   on the wreck).
5. **The test is counted in three steps, and each number says what it measures:** "Mile one: the water is ten feet
   deep. Mile two: five feet. Mile three: two."
6. **Cause before effect.** The line before something stops, breaks or turns says why: "The tide is going out. The
   water is too low now, and the steamer sticks in the sand."
7. **The reason is one or two short sentences a child could repeat,** best a comparison with a thing from home: "A
   boat needs deep water to float. A train only needs ground to stand on." "You see," may open it but is not required.
8. **The rival is beaten by his own advantage, and his joke comes back** as words or as an object. He sees his
   mistake and is sad before he begs.
9. **The ending settles both people and stops on a picture.** One closing turn (twist 2) says what became of the
   rival and the hero; the last words are a phrase the script planted earlier ("Slow as a cow."). No summary, no
   goodbye.

**Clear lines**
- Every word is one a ten-year-old knows. No "stake", "wager", "tender".
- Every line has a job the viewer can name. Cut or rewrite a line that only sets a scene, or needs the next line.
- No jump between two lines: a reaction comes after its cause is said (he looks at the train on legs, then drops
  his pipe).
- A law, rule or custom is named and explained in the same sentence ("this is England, and the law says anything
  that carries people through the sea is a ship").
- Words on signs and in quotes are in the order people say them: "Scrap iron for sale", "Then comes race day".
- A joke is a prop gag that pays off later. Replace a weak joke.
- On a revise, change only the lines the notes touch and show each changed line before and after.

**Header lines `./ricks script` checks:** `Prize: the ticket booth, "booth" [rule]` (the word is said in the first
two beats) and `Callback: "Trains don't swim" [rival] [payoff]` (the joke's words, the beat that makes it, and the
beat among the last two that says it again). A race, bet or contest must be named in the first two beats.

## 5. Script shape for 45-60 s (150-205 words)

The kit's voice at speed 1.2 reads about 3.4 words a second: 150 words is about 44 s, 205 words about 60 s.
`./ricks script` accepts 90-235 words.

A word budget for a script of about 60 s. In the duel shape (§4d), beats 2-5 hold the rule and prize, the rival's
joke, the first loss and the counted test.

| Beat | Time | Words | Job |
|---|---|---|---|
| 1 Hook | 0-4 s | 10-15 | The strange act (§4) |
| 2 Rule and prize | 4-12 s | 23-40 | What is fought over and how it is decided, with one exact number. No name or year |
| 3 Plan | 10-22 s | 35-45 | What the hero does, growing in threes ("one store, then ten, then every store in town") |
| 4 Mockery | 22-32 s | 25-35 | "But..." It gets worse. Put in a jeer line |
| 5 Fake-out | 32-40 s | 20-30 | It looks like it failed: nothing happens, the rival gloats |
| 6 Turn = twist 1 | 40-52 s | 30-40 | "So..." It works, or the stupid act was smart, shown on screen |
| 7 Reveal | 52-58 s | 10-15 | The real mechanism through one picture (§4b) |
| 8 Twist 2 | last 4-8 s | 10-25 | A second, separate surprise (§6); the last line loops to the hook |

- **Chain beats with "but" and "so", never "and then".** A line that moves to a new place or time starts with its
  story word (But, So, Then, Now, Meanwhile): the picture changes on that word.
- **One odd object and 2-4 punch words.** The odd thing is said in the first two beats and gets a close-up on its
  word. The punch words are where a face reacts; each gets a cartoon effect: flush (the face fills with a colour),
  steam, sweat or pop (eyes). At most one every 6-8 s, on the user the voice is about. Name both in the header.
- **One idea per sentence,** 4-14 words. Short punchy lines: "Store after store."
- **Exact small numbers beat statistics:** "every ten barcodes", "53 cents", "eight miles an hour".
- **Show, don't explain.** Every sentence is something the camera can show: a sign, a stamp, a scoreboard, a face.
- **Numbers are words in the voice script** ("five hundred") **and digits in the timing script** ($3,000; 1.25), the
  way Whisper writes them.

## 5b. Patterns that work

1. **The hook is one simple act that sounds absurd or plainly stupid** (§4).
2. (Replaced by §4d: line 2 is the rule and the prize; "You see," belongs at the turn.)
3. **The underdog is mocked.** Jeers are plain lines with no "he said": "Guns that can't shoot. Genius!" In the duel
   shape it is one rival and one joke.
4. **A fake-out in the middle.** The viewer thinks the plan failed.
5. **Present tense and filmable details.** Every line is a picture.
6. **The real mechanism comes late,** after the story has paid off.
7. **Short sentences,** about 11-13 words on average, each doing one job.
8. **Three kinds of ending:** a cut-off loop (the last line stops mid-sentence and flows into the first), a direct
   question to the viewer, or a dark twist (rarely: no deaths played for laughs).
9. **Title forms:** "The [Object] That...", "Why [paradox]", "What the X Really Meant", "What If...".

Copy shapes, never stories (§8).

## 5c. Four mistakes that make a bad story

`./ricks script` checks all four. Have a separate reviewer who reads only the script check them too.

1. **Never give the twist away before the turn.** Until the turn, the viewer must believe the act is exactly as
   stupid as it looks. No line may say or hint that the hero is pretending, faking, playing dumb, has a plan, a trick
   or a reason, or is secretly smart.
   - Bad: line 4 says "he starts acting like a fool", so by second 15 everyone knows he is faking.
   - Good: the buried cannons look useless until the storm (script 21).
2. **No crude gags.** No pee, poop, farts, private parts, undressing, vomit or snot. Jokes come from the situation,
   the faces and the props, even when a crude anecdote is true.
3. **No hedging in the voice.** No "the story goes", "legend says", "reportedly", "supposedly", "some say". Say only
   what is documented, as fact. A detail that needs a hedge is a myth: drop it. A story whose key act rests only on
   legend is not a true story: pick another one.
4. **Not dry.** At most one year and five numbers in the whole voice, each one something the camera shows (a price
   tag, a scoreboard). No year in the hook.

Also: the hero is an ordinary person (a clerk, a farmer, a kid, a cook), not a king. Viewers root for an underdog.

## 6. Twists that work

**Every script has a hook and two twists,** named in the header as `Twist 1:` and `Twist 2:` with their type from
the list below. `./ricks script` fails a file without both lines.
- **Twist 1** comes at the turn, about 65-75 % of the way in: the act that looked stupid works, or its hidden reason
  comes out.
- **Twist 2** comes in the last beat: a new fact or a new flip, not twist 1 said again. In script 21 the rope on the
  cannon holds the ship (twist 1); then ports run out of old guns and foundries cast new posts shaped like cannons
  (twist 2). Hold its material back: do not spend it in the middle.

Twist types:

1. **They changed the rules because of him.** The Post Office banned mailing kids; the Mint stopped the coin deal.
2. **It was completely legal.** Everyone thought it was a scam, and it wasn't.
3. **The joke became real,** or the freebie became the product.
4. **The twist beyond the twist.** One more surprising true fact after the payoff.
5. **Callback loop.** The last line repeats the hook's key word with a new meaning, so a replay feels seamless.
6. **Karma.** The people who laughed pay, or are left speechless.
7. **Cut-off loop.** The last sentence stops half-way, and the hook finishes it.
8. **Viewer question.** End on one short question to the viewer. At most one script in five.

**Loop tip** ([vidIQ on looping](https://vidiq.com/blog/post/double-youtube-watch-time-looping-shorts)): end on a
picture and a line that lead straight back into the first frame. No "subscribe", no goodbye. Hold the last picture
for about 20 silent frames after the last word.

## 7. Truth rules (non-negotiable)

- **Sources.** Every fact needs 2 sources, at least one strong: a newspaper, museum, court record or official body.
  Wikipedia alone is not enough.
- **News:** two outlets that reported it themselves, not one copying the other.
- **Books:** non-fiction, memoirs, histories. Name the book and page in Facts, and find one more source for the key
  act and the twists.
- **Reddit and forums:** a post is one person's word, not a source. If news or a record confirms it, tell it as a
  true story with those as the sources. If nothing does, it is a made-up story around a real thing: the `Truth:`
  line says `from a Reddit post, not confirmed`, the voice tells it plainly (no "a Redditor says"), and a
  description, if the video has one, says it is based on a Reddit post. Retell it in your own words and leave out
  usernames, real names, workplaces and anything that would identify a private person.
- **No invented quotes from real people.** Generic crowd lines are fine as narration.
- **Myths.** If a popular detail cannot be confirmed, drop it.
- **Living people.** Nothing mocking or private. Stick to what they said in public.
- **Fiction.** A made-up story is fine when it is wrapped around a real thing (a made-up dock worker and a real kind
  of mooring post). The real part needs 2 sources; it is usually the reveal. Made-up people get no names of real
  people and no real town, company or date. Never mix fiction into a true story about real, named people. The
  `Truth:` line says `true story` or `made-up story around a real thing`.
- **Made-up side characters in a true story,** only when you ask for a fictional twist. Allowed: an invented,
  unnamed side character (a loud trader, a rival), their jeers, a bet and their comic fate, played out around the
  real events. Never: invented acts, words or results of the real named person; changed dates, numbers or outcomes;
  a made-up detail in the reveal or the true twist. The `Truth:` line says `true story with made-up side
  characters`, and `## Made up` lists every made-up part.

## 8. Already taken: do not retell

Do not pick from memory or from "weird history" list articles. Every famous odd story already has several Shorts;
a story found on a listicle is already made.

1. **Start from leads.** `./ricks scout leads --months 12 --out <file>` collects Wikipedia's "Did you know" hooks
   (short, sourced, surprising facts; only the story-like ones are kept) and odd news from the last 30 days. A hook
   alone is not a source: follow its article's references (§7).
2. **Dig by hand where others do not:** old newspapers ([Chronicling America](https://chroniclingamerica.loc.gov/),
   Trove for Australia), court opinions (CourtListener, Justia), local news, non-fiction books and memoirs, and
   Reddit (r/MaliciousCompliance, r/pettyrevenge, r/TalesFromRetail, r/AskHistorians) through news write-ups or your
   own browser.
3. **Keep a lead only if it has the shape:** a hook a viewer gets at first hearing, two twists (§6), and it fits the
   sets (§2).
4. **Crowd-check every candidate before writing:** `./ricks scout crowd "words" "other words"`, with two or three
   phrasings a Short title would use.
   - **TAKEN** (a Short over 100k views from the last 3 months): skip.
   - **CROWDED** (5 or more Shorts from the last month): skip, unless your twist 2 is one none of them tell.
   - **OPEN:** go.
   - Read the titles it prints. It counts Shorts by the words in their titles, so it can miss one.

The topic alone will not make a Short stand out. You win on a hook understood at first hearing, a second twist the
others miss, real jokes in the pictures, and the look and the voice.

## 9. Voice and timing notes

- **Two script files** in `src/videos/<video>/`. `script_tts.txt` is what the voice reads: `[excited, talking fast]`
  on the first line only, and CAPS on 3-5 words at most, because CAPS slow the voice down. `script.txt` is the
  timing copy, with Whisper's number forms and the `[shot]` tags.
- **Write to the ear.** No brackets, no abbreviations, no "etc." Read every line out loud once.

## 10. Per-script file format

Each script is `scripts/NN_slug.md`:

```
# NN — Title (main pick)
Other titles: two more
Type: loophole | backfire | dumb crime | odd law | origin | explainer
Twist 1: (type from §6) what the first surprise is
Twist 2: (type from §6) what the second surprise is
Frame 0: the hook's act as one picture, with the danger or the stake in view
Odd object: the odd thing and the word of its close-up, e.g. the broken cane chair, "broken" [hook] (first two beats)
Effects: 2-4 punch words, e.g. sweat on "worse" [worse]; pop on "chairs" [turn] (flush, steam, sweat or pop)
Prize: what is fought over and the word that says it, e.g. the ticket booth, "booth" [rule] (first two beats)
Callback: the rival's joke and its two beats, e.g. "Trains don't swim" [rival] [payoff] (the second among the last two)
Source: news | book | Reddit or forum | archive, with the link or the book
Length: N words ≈ N s
Truth: true story | made-up story around a real thing (§7)
Sets / characters / props:

## Voice script  ([shot] tags + text, numbers as words)
## Picture notes  (one line per shot: what the camera shows, and the light of the beat: day, golden, lamp-lit room, night; the light turns on the twists, kit-docs 19)
## Facts and sources  (each fact, then its links; what was left out and why)
## Made up  (every made-up part, when the story has any)
```

What `./ricks script` needs from this file:
- The voice script is a code block under `## Voice script`, one line per beat: `[shot] text`. A shot name is one
  word and is used once.
- The turn beat's name starts with `turn`, `reveal`, `twist`, `payoff` or `real`: the check for a twist given away
  early reads every beat before it.
- `Effects:` cues are separated by `;`. Each names its kind, its word in quotes and its shot in brackets.

## 11. Checklist before a script is done

- [ ] `./ricks script scripts/NN_slug.md` ends with `SCRIPT: PASS`.
- [ ] Title: 4-8 words, no twist in it (§3).
- [ ] Hook: one plain sentence of at most 15 words, one absurd act with one object, no reason, no hint (§4).
- [ ] Shape: the nine points and the clear lines of §4d; 150-205 words; beats joined with "but" and "so" (§5).
- [ ] Twists: twist 1 at the turn, twist 2 in the last beat as a separate surprise; the last line leads back toward
      the hook (§6).
- [ ] §5c: the twist stays hidden until the turn; no crude gags; no hedging; at most one year and five numbers; no
      name or year in the first 10 s.
- [ ] Truth: every fact has 2 sources; no invented quotes, no myths; the `Truth:` line says what kind of story it
      is (§7).
- [ ] The topic is not TAKEN or CROWDED (§8), and every sentence can be shown with the kit's sets and characters (§2).
- [ ] Header: `Frame 0:`, `Odd object:`, `Effects:`, `Prize:` and `Callback:` are filled in; lines that change the
      place start with a story word; `## Picture notes` give each beat its light (§10).
