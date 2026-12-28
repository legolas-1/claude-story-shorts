"""The production table (kit-docs 32, process step 2): the whole Short as one table before anything is
built, one row per beat or shot, every gag tied to a WORD of its beat, not to a time.

    .venv/bin/python tools/production.py check <video>     the table against script.txt (exit 1 on a problem)
    .venv/bin/python tools/production.py md <video>        write production.md with the frames of every row
    .venv/bin/python tools/production.py times <video>     the gags' times as JSON (for the NOVELTY gate and Sound)

src/videos/<video>/production.json:

    {"rows": [{"beat": "hook", "gag": "he flips the engine switch off", "on": "switches", "n": 1,
               "camera": "MCU push to the switch", "effects": "a puff from the exhaust", "sfx": "gear_lock"}]}

  beat     the shot name of a script.txt line ([hook] ...); every line has at least one row
  gag      what the viewer sees, readable with the sound off
  on       the word of that line the gag lands on; n says which one when the line says it more than once (1, 2 ...)
  camera   the camera for the row; effects  the fx and TOONS of the row; sfx  a recorded sound's name (optional)

The frames come from the voice: with words.json (./ricks words) every row's frame is the frame of its word, so a new
take re-times the whole table from one file; before the voice they are estimated at 3.1 words a second ("est.").
In the scene code a row's gag is cued with the same key, T(beat, on, n), so the code moves with the words too.
Standard library only.
"""
from __future__ import annotations

import difflib
import json
import re
import sys
from pathlib import Path

RICKS = Path(__file__).resolve().parents[1]
VIDEOS = RICKS / "src" / "videos"
FILE, MD = "production.json", "production.md"
FPS = 30
WORDS_PER_SECOND = 3.1          # Clancy at speed 1.2 (12_receipt: 212 words in 71 s)
BEAT_PAUSE = 0.35               # seconds between beats in the estimate
SHOT_LINE = re.compile(r"^\[(\w+)\]\s+(.+)$")
TEXT_FIELDS = ("gag", "on")
CELL_MAX = 160


class TableError(ValueError):
    pass


def norm(word: str) -> str:
    return re.sub(r"[^a-z0-9']", "", word.lower())


def beats_of(script: str) -> list[tuple[str, list[str]]]:
    """[(shot, its words)] of script.txt, in order (delivery tags are not in script.txt)."""
    out = []
    for line in script.splitlines():
        m = SHOT_LINE.match(line.strip())
        if m:
            out.append((m.group(1), [w for w in m.group(2).split() if norm(w)]))
    return out


def load(video: str) -> list[dict]:
    path = VIDEOS / video / FILE
    if not path.is_file():
        raise TableError(f"src/videos/{video}/{FILE} is missing: write the production table (one row per beat, "
                         f"every gag on a word of its beat; kit-docs 32)")
    try:
        data = json.loads(path.read_text())
    except ValueError as err:
        raise TableError(f"{FILE} is not JSON: {err}") from err
    rows = data.get("rows") if isinstance(data, dict) else None
    if not isinstance(rows, list) or not rows:
        raise TableError(f"{FILE} needs a non-empty rows list")
    return rows


def problems(rows: list[dict], script: str, sounds: set[str] | None = None) -> list[str]:
    """What is wrong with the table against the script: unknown beats, a beat with no row, a gag word the line does
    not say, a repeated word without n, a missing gag, an unknown sound."""
    beats = dict(beats_of(script))
    found: list[str] = []
    for i, r in enumerate(rows, 1):
        if not isinstance(r, dict):
            found.append(f"row {i} is not an object")
            continue
        beat, on = str(r.get("beat", "")), norm(str(r.get("on", "")))
        missing = [k for k in ("beat", *TEXT_FIELDS) if not str(r.get(k, "")).strip()]
        if missing:
            found.append(f"row {i}: needs {', '.join(missing)}")
            continue
        long = [k for k in ("gag", "camera", "effects") if len(str(r.get(k, ""))) > CELL_MAX]
        if long:
            found.append(f"row {i} [{beat}]: keep {', '.join(long)} under {CELL_MAX} characters")
        if beat not in beats:
            found.append(f"row {i}: there is no [{beat}] line in script.txt")
            continue
        count = sum(1 for w in beats[beat] if norm(w) == on)
        n = r.get("n")
        if count == 0:
            found.append(f'row {i} [{beat}]: the line does not say "{r["on"]}" (a gag hangs on a word of its beat)')
        elif count > 1 and not (isinstance(n, int) and 1 <= n <= count):
            found.append(f'row {i} [{beat}]: "{r["on"]}" is said {count} times in the line: set n (1-{count})')
        elif n is not None and not (isinstance(n, int) and 1 <= n <= count):
            found.append(f'row {i} [{beat}]: n={n} but the line says "{r["on"]}" {count} time(s)')
        sfx = str(r.get("sfx", "") or "").strip()
        if sfx and sounds is not None and sfx not in sounds:
            found.append(f"row {i} [{beat}]: no recorded sound named {sfx!r} (the library: {', '.join(sorted(sounds))})")
    covered = {str(r.get("beat")) for r in rows if isinstance(r, dict)}
    found += [f"[{b}] has no row: every beat gets at least one gag" for b in beats if b not in covered]
    return found


def word_times(script: str, words: list[dict] | None) -> tuple[dict[tuple[str, int], float], bool]:
    """{(beat, index of the word in its line): start in seconds} and whether the times are real (words.json) or
    estimated. Heard words are matched to the script's words in order (Whisper may hear a word differently)."""
    beats = beats_of(script)
    flat = [(b, i, norm(w)) for b, ws in beats for i, w in enumerate(ws)]
    if not words:
        times, t = {}, 0.0
        for b, ws in beats:
            for i, _ in enumerate(ws):
                times[(b, i)] = round(t, 2)
                t += 1 / WORDS_PER_SECOND
            t += BEAT_PAUSE
        return times, False
    heard = [norm(w.get("w", "")) for w in words]
    sm = difflib.SequenceMatcher(a=[f[2] for f in flat], b=heard, autojunk=False)
    times: dict[tuple[str, int], float] = {}
    for a0, b0, size in sm.get_matching_blocks():
        for k in range(size):
            b, i, _ = flat[a0 + k]
            times[(b, i)] = float(words[b0 + k]["s"])
    last = 0.0     # a word Whisper heard differently takes the time of the word before it
    for b, i, _ in flat:
        if (b, i) in times:
            last = times[(b, i)]
        else:
            times[(b, i)] = last
    return times, True


def rows_timed(rows: list[dict], script: str, words: list[dict] | None) -> tuple[list[dict], bool]:
    """Every row with its gag frame and its beat's first frame."""
    beats = dict(beats_of(script))
    times, real = word_times(script, words)
    out = []
    for r in rows:
        beat, on, n = str(r.get("beat")), norm(str(r.get("on", ""))), int(r.get("n") or 1)
        ws = beats.get(beat, [])
        hits = [i for i, w in enumerate(ws) if norm(w) == on]
        idx = hits[n - 1] if len(hits) >= n else (hits[0] if hits else 0)
        t = times.get((beat, idx), 0.0)
        out.append({**r, "t": round(t, 2), "frame": round(t * FPS), "beat_frame": round(times.get((beat, 0), 0.0) * FPS)})
    return out, real


def words_of(video: str) -> list[dict] | None:
    path = VIDEOS / video / "words.json"
    try:
        return json.loads(path.read_text()) if path.is_file() else None
    except ValueError:
        return None


def markdown(video: str, timed: list[dict], real: bool, script: str) -> str:
    beats = dict(beats_of(script))
    mark = "" if real else " est."
    cell = lambda v: " ".join(str(v or "").split()).replace("|", "/") or "-"
    head = ("the frames come from the recorded voice (words.json)" if real else
            "the frames are estimated (3.1 words a second) until the voice is recorded; `./ricks words` re-times them")
    lines = [f"# Production table of {video}", "",
             f"One row per beat or shot; every gag hangs on a word of its beat, cued in the code as T(beat, word, n). "
             f"Written by `./ricks production {video}`; {head}.", "",
             "| # | Beat | From frame | Words | Gag (sound off) | On word | Frame | Camera | Effects | Sound |",
             "|---|---|---|---|---|---|---|---|---|---|"]
    for i, r in enumerate(timed, 1):
        words = " ".join(beats.get(str(r["beat"]), []))
        on = f'"{r["on"]}"' + (f" ({r['n']})" if r.get("n") else "")
        lines.append(f"| {i} | {r['beat']} | {r['beat_frame']}{mark} | {cell(words)} | {cell(r.get('gag'))} | {on} | "
                     f"{r['frame']}{mark} | {cell(r.get('camera'))} | {cell(r.get('effects'))} | {cell(r.get('sfx'))} |")
    return "\n".join(lines) + "\n"


def sound_names() -> set[str] | None:
    lib = RICKS / "sfx"
    names = {p.stem for p in lib.glob("*.wav")} if lib.is_dir() else set()
    return names or None   # no effects in sfx/ yet: the names are not checked


def main(argv: list[str]) -> int:
    if len(argv) != 2 or argv[0] not in ("check", "md", "times"):
        print(__doc__)
        return 2
    cmd, video = argv
    script_path = VIDEOS / video / "script.txt"
    if not script_path.is_file():
        print(f"PRODUCTION: FAIL no src/videos/{video}/script.txt")
        return 1
    script = script_path.read_text()
    try:
        rows = load(video)
    except TableError as err:
        print(f"PRODUCTION: FAIL {err}")
        return 1
    found = problems(rows, script, sound_names())
    if cmd == "check":
        for p in found:
            print(f"FAIL  {p}")
        beats = len(beats_of(script))
        print(f"PRODUCTION: {'PASS' if not found else 'FAIL'}  {len(rows)} rows for {beats} beats, "
              f"{len(found)} problem(s)")
        return 0 if not found else 1
    timed, real = rows_timed(rows, script, words_of(video))
    if cmd == "md":
        path = VIDEOS / video / MD
        path.write_text(markdown(video, timed, real, script))
        print(f"src/videos/{video}/{MD}: {len(timed)} rows, {'real' if real else 'estimated'} frames"
              + (f"; {len(found)} problem(s): run ./ricks production {video} check" if found else ""))
        return 0
    print(json.dumps([{"t": r["t"], "beat": r["beat"], "on": r["on"], "gag": r.get("gag", ""),
                       "sfx": r.get("sfx", "") or ""} for r in timed]))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
