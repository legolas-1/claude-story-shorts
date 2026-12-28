"""An estimated timeline.ts BEFORE the voice is recorded, on the production table's own clock.

    .venv/bin/python tools/production_timeline.py <video> [--beats hook,laugh]

Writes src/videos/<video>/timeline.ts from script.txt with the same estimate tools/production.py prints in
production.md ("est." frames): 3.1 words a second, 0.35 s between beats. So a gag cued in the code as T(beat, word)
lands on the frame its row shows in production.md, until `./ricks words` replaces this file with the real voice.

--beats builds the timeline for the first beats only (they must be the script's first beats, in order): the video's
length is then the start of the first beat left out, so the gates, the stills and a render cover what is built and
nothing else. Run it again without --beats (or with more beats) as later beats are built.

Captions: 1-3 words, a break after punctuation (as engine/tools/timeline.py does for the real voice).
Standard library only.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from production import BEAT_PAUSE, FPS, VIDEOS, WORDS_PER_SECOND, beats_of

PUNCT = re.compile(r"[,.?!;:][\"”]?$")
CAP_WORDS = 3


def estimate(beats: list[tuple[str, list[str]]]) -> tuple[list[list], dict[str, float], float]:
    """Every word [text, start, end], each beat's start in seconds, and the end of the last beat's pause."""
    words: list[list] = []
    starts: dict[str, float] = {}
    step, t = 1 / WORDS_PER_SECOND, 0.0
    for name, ws in beats:
        starts[name] = round(t, 3)
        for w in ws:
            words.append([w, round(t, 3), round(t + step, 3)])
            t += step
        t += BEAT_PAUSE
    return words, starts, round(t, 3)


def captions(words: list[list]) -> list[list[int]]:
    caps, i = [], 0
    while i < len(words):
        j = i
        while j + 1 < len(words) and j - i < CAP_WORDS - 1 and not PUNCT.search(words[j][0]):
            j += 1
        caps.append([i, j])
        i = j + 1
    return caps


def render(video: str, words: list[list], starts: dict[str, float], end: float, left_out: list[str]) -> str:
    note = (f"Built so far: {', '.join(starts)}; left out: {', '.join(left_out)}. "
            if left_out else f"All {len(starts)} beats. ")
    dump = json.dumps
    return f"""// ESTIMATED timeline (no voice yet), on the production table's clock: {WORDS_PER_SECOND} words a second, {BEAT_PAUSE} s between
// beats, so T(beat, word) lands on the "est." frame of its row in production.md. {note}
// Made by tools/production_timeline.py {video}; `./ricks words {video}` replaces it with the real voice.
export const FPS = {FPS};
export const WORDS: [string, number, number][] = {dump(words)};
export const CAPS: [number, number][] = {dump(captions(words))};
export const SHOT_START: Record<string, number> = {dump({k: round(v * FPS) for k, v in starts.items()})};
export const SHOT_REAL: Record<string, number> = {dump(starts)};
export const WORDS_REAL = WORDS;
export const END_REAL = {end};
export const VOICE_END = {end};
export const OLD_TOTAL = Math.ceil(VOICE_END * {FPS});
export const WARP: [number, number][] = [[0, 0], [{end}, {end}]];
export const warp = (t: number) => t;
"""


def main(argv: list[str]) -> int:
    if not argv or argv[0].startswith("-"):
        print(__doc__)
        return 2
    video = argv[0]
    script = VIDEOS / video / "script.txt"
    if not script.is_file():
        print(f"TIMELINE: FAIL no src/videos/{video}/script.txt")
        return 1
    beats = beats_of(script.read_text())
    if not beats:
        print("TIMELINE: FAIL script.txt has no [beat] lines")
        return 1
    keep = len(beats)
    if "--beats" in argv:
        at = argv.index("--beats")
        wanted = argv[at + 1].split(",") if at + 1 < len(argv) else []
        names = [b for b, _ in beats]
        if not wanted or wanted != names[:len(wanted)]:
            print(f"TIMELINE: FAIL --beats must be the script's first beats in order ({', '.join(names)})")
            return 1
        keep = len(wanted)
    words, starts, end = estimate(beats[:keep])
    left_out = [b for b, _ in beats[keep:]]
    (VIDEOS / video / "timeline.ts").write_text(render(video, words, starts, end, left_out))
    print(f"src/videos/{video}/timeline.ts: {len(words)} words, {len(starts)} beats, {end} s ({round(end * FPS)} frames), "
          f"estimated" + (f"; left out: {', '.join(left_out)}" if left_out else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
