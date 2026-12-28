"""The set spec (kit-docs 32, process step 3): before the look sheet, one page per set listing every part,
its material and its light, and at least 15 things that move, each with the code that moves it.

    .venv/bin/python tools/setspec.py <video> [code folder ...]

Reads src/videos/<video>/SETS.md. Each set is a `## Set: <name>` section with a `Light:` line, a table
`| Part | Material | Light |` (at least 3 rows) and a `Moving:` list, one thing per line, `- birds over the church: `Birds``
(the code name in backticks). A moving thing passes when its code name is found in the video's code (its folder, its
_look sample, engine/kits, engine/fx) on a line, or within two lines of one, that uses the clock (t, f, lf, rt, frame,
time, age, useCurrentFrame). Prints one line per set and ends `SETSPEC: PASS` or `SETSPEC: FAIL`.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

RICKS = Path(__file__).resolve().parents[1]
VIDEOS = RICKS / "src" / "videos"
FILE = "SETS.md"
MIN_MOVING = 15
MIN_PARTS = 3
CLOCK = re.compile(r"\b(t|f|lf|rt|frame|time|age|useCurrentFrame)\b")
SET_HEAD = re.compile(r"^##\s+Set:\s*(.+?)\s*$")
CODE_NAME = re.compile(r"`([A-Za-z_][A-Za-z0-9_.]*)`")
ITEM = re.compile(r"^(-|\d+\.)\s+")
SEPARATOR = re.compile(r"^[\s:|-]+$")
CODE_SUFFIXES = (".ts", ".tsx")


def _section(name: str, lines: list[str]) -> dict:
    light, parts, moving, in_moving = "", [], [], False
    for raw in lines:
        line = raw.strip()
        if not light and line.startswith("Light:"):
            light = line[len("Light:"):].strip()
        if line.startswith("|") and not SEPARATOR.match(line):
            cells = [c.strip() for c in line.strip("|").split("|")]
            if len(cells) == 3 and all(cells) and cells[0].lower() != "part":
                parts.append((cells[0], cells[1], cells[2]))
        if line.startswith("Moving:"):
            in_moving = True
            continue
        if in_moving and ITEM.match(line):
            text = ITEM.sub("", line, count=1)
            m = CODE_NAME.search(text)
            moving.append((text, m.group(1) if m else ""))
    return {"name": name, "light": light, "parts": parts, "moving": moving}


def parse(text: str) -> list[dict]:
    """The sets of SETS.md: name, light, parts [(part, material, light)], moving [(text, code name)]."""
    sets: list[dict] = []
    name, body = None, []
    for line in text.splitlines():
        m = SET_HEAD.match(line.strip())
        if m:
            if name is not None:
                sets.append(_section(name, body))
            name, body = m.group(1), []
        elif name is not None:
            body.append(line)
    if name is not None:
        sets.append(_section(name, body))
    return sets


def code_lines(folders: list[Path]) -> list[list[str]]:
    files = []
    for folder in folders:
        if folder.is_dir():
            for p in sorted(folder.rglob("*")):
                if p.suffix in CODE_SUFFIXES and p.is_file():
                    files.append(p.read_text(errors="ignore").splitlines())
    return files


def animated(name: str, files: list[list[str]]) -> tuple[bool, bool]:
    """(the name is in the code, a line at or within two lines of it uses the clock)."""
    word = re.compile(r"(?<![A-Za-z0-9_])" + re.escape(name) + r"(?![A-Za-z0-9_])")
    found = False
    for lines in files:
        for i, line in enumerate(lines):
            if word.search(line):
                found = True
                if any(CLOCK.search(near) for near in lines[max(0, i - 2): i + 3]):
                    return True, True
    return found, False


def problems(sets: list[dict], files: list[list[str]] | None) -> tuple[list[str], list[str]]:
    """(one report line per set, failures). With files None the code is not searched (names only)."""
    if not sets:
        return [], ["SETS.md has no `## Set: <name>` section"]
    report, failures = [], []
    for s in sets:
        name = s["name"]
        if not s["light"]:
            failures.append(f"{name}: no `Light:` line")
        if len(s["parts"]) < MIN_PARTS:
            failures.append(f"{name}: {len(s['parts'])} parts in the table, want at least {MIN_PARTS} "
                            f"(part, material, light)")
        ok = 0
        for text, code in s["moving"]:
            if files is None:
                ok += bool(code)
                continue
            if not code:
                failures.append(f"{name}: moving thing without its code name in backticks: {text}")
                continue
            found, moves = animated(code, files)
            if not found:
                failures.append(f"{name}: `{code}` ({text}) is not in the code")
            elif not moves:
                failures.append(f"{name}: `{code}` ({text}) is in the code but nothing near it uses the clock")
            else:
                ok += 1
        if ok < MIN_MOVING:
            failures.append(f"{name}: {ok} moving things the code animates, want at least {MIN_MOVING} "
                            f"({len(s['moving'])} listed)")
        how = "named" if files is None else "animated in code"
        report.append(f"set {name}: {len(s['parts'])} parts, {len(s['moving'])} moving listed, {ok} {how}")
    return report, failures


def folders_for(video: str, extra: list[str]) -> list[Path]:
    return [VIDEOS / video, VIDEOS / f"{video}_look", RICKS / "src" / "engine" / "kits",
            RICKS / "src" / "engine" / "fx", *[Path(e) for e in extra]]


def main(argv: list[str]) -> int:
    if not argv or argv[0] in ("-h", "--help"):
        print(__doc__)
        return 2
    video = argv[0]
    path = VIDEOS / video / FILE
    if not path.is_file():
        print(f"SETSPEC: FAIL src/videos/{video}/{FILE} is missing: one page per set, parts, material, light and "
              f"at least {MIN_MOVING} moving things (kit-docs 32)")
        return 1
    sets = parse(path.read_text())
    report, failures = problems(sets, code_lines(folders_for(video, argv[1:])))
    for line in report:
        print(line)
    for f in failures:
        print(f"FAIL  {f}")
    print(f"SETSPEC: {'PASS' if not failures else 'FAIL'}  {len(sets)} set(s), {len(failures)} problem(s)")
    return 0 if not failures else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
