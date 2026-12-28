# Packaging and upload

For whoever packages and uploads a finished Short: title, thumbnail frame, description, credit lines, the YouTube
form and the file to upload. Base rules: [RULES_BASE](../RULES_BASE.md) B60, B61 and B68.

The kit has no upload command. You (or Claude in your own browser) upload the file on YouTube. Claude uploads or
publishes only when you ask for it.

## A. Channel

1. **Upload to the channel the user names.** Ask when you do not know it.
2. (Retired.)
3. (Retired.)
4. **Brand and channel art are the user's choice.**

## B. Titles

5. **Offer 3 titles of 4-8 words, 25-50 characters, Title Case.** No "you won't believe". Never give away the twist.
   [GUIDE §3](../../scripts/GUIDE.md), [B60](../RULES_BASE.md)
6. **Patterns that work:** "The [Person] Who [Odd Act]", "How [Small Thing] [Did Big Thing]", "Turning [Small] Into
   [Huge]", "The [Thing] That Was Banned", "Why [Odd Practice]". Stack two when it still reads at a glance.
7. **The title promises the hook. The first line delivers it within 2 s,** in different words.
8. **Aim under about 38 characters,** so the title fits two lines in the Shorts feed and is not cut off.
9. **Write a search title only where there is real demand.** Check search suggestions and trends first; most stories
   have none.

## C. Thumbnail and first frame

10. **In the Shorts feed the first frame and the first second are the thumbnail.** The chosen still matters on the
    channel page, in search and on shelves. Frame 0 is never black
    ([09_EFFECTS_AND_EDIT](09_EFFECTS_AND_EDIT.md)).
11. **The thumbnail frame shows the title's odd object whole, big and centred on a simple daylight field, with no
    extra text.** Test it squinted (blurred to 18x32 px) and in grey.
12. **A good thumbnail is a side effect of clean frames.**

## D. Description

13. **The description is the user's choice.** The kit's default is none: no text, no hashtags, no links. Ask once and
    keep to the answer. [B60](../RULES_BASE.md)
14. **A video that shows a CC BY model carries its exact credit line** from
    [public/models/CREDITS.md](../../public/models/CREDITS.md), whatever rule 13 says. This covers the harbour models
    of the 21 example and the models behind `HORSE_GLB` and `SCENE_GLB` in a video's `look.ts`. The kit's own Blender
    models need no credit. Check the licence of your own music and effects.
15. **Made-up parts:** the story file lists them (`Truth:` and `## Made up`). A description that calls the story true
    names its made-up parts. [GUIDE §7](../../scripts/GUIDE.md)
16. **Length words match the video.** Do not write "under a minute" for a 71 s video.

## E. The YouTube form

17. **The user answers the audience, altered-content and paid-promotion questions.** They are the user's statements,
    so ask; do not guess.
18. **Private unless the user says otherwise.** Give them the link. [B61](../RULES_BASE.md)

## F. The upload

19. (Replaced by rule 27.) `./ricks upload-copy <video> <label>` still makes an HEVC copy under 10 MB
    (`out/<video>_<label>_upload.mp4`). Use it to send a preview, not to upload.
20. **After saving, check the details page:** channel, title, description, visibility, file name.
21. **Upload only on the user's word, once.** Do not retry by yourself. Never upload a test copy unasked.

## G. Reading the numbers

22. **Read the channel's analytics in the user's own browser,** where they are signed in.
23. **What retention curves of Shorts made with this kit taught:** a hook that shows an absurd act holds viewers best;
    a name or year in the first 10 s loses the most; explaining at the end loses people; length is not the problem.
    [GUIDE §4b](../../scripts/GUIDE.md)

## H. The title panel

24. **Write 10-12 candidates of five kinds:** "Why [group] [odd thing]" with people as the group, a paradox, the
    story's running-joke word, "The [Object] That ...", and one plain search title. Five reviewers (viral packager,
    target viewer, copywriter, sceptic, search) score each 1-10. The best three by average go to the user. A title
    about something that only appears at the end splits the panel: avoid it.
25. **Public only on the user's own words for that video.**

## I. The user's title and the file

26. **A title may be the user's own words and may end in a question mark.** The panel still offers three. A title that
    makes a viewer ask why beats a correct but dull one.
27. **Upload the original full-size render, never a smaller copy:** `out/<video>_<label>_final.mp4` from
    `./ricks sound ... --pick`. If your upload tool takes small files only, send the file in parts, join them and
    compare a checksum before it goes to YouTube. [44 I5](../references/44_LEARNINGS_FROM_VIDEO_23.md)

## Note

YouTube's rules on mass-produced, repetitive content apply to any template channel: each Short needs its own real
story and explanation.
