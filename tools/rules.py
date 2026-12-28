"""Numbered rules with tests (kit-docs 32, process step 6: every note becomes a numbered rule).

    .venv/bin/python tools/rules.py init <video>                      rules.json (process on) + RULES.md
    .venv/bin/python tools/rules.py add <video> "text" [--check NAME] [--source "note on v2"]
    .venv/bin/python tools/rules.py set-check <video> <V#> <NAME>     the check of one rule
    .venv/bin/python tools/rules.py list <video>                      the video's rules, one per line
    .venv/bin/python tools/rules.py md <video>                        write RULES.md from rules.json again
    .venv/bin/python tools/rules.py process <video>                   prints 1 when the video runs the process gates
    .venv/bin/python tools/rules.py base                              checks kit-docs/RULES_BASE.md parses
    .venv/bin/python tools/rules.py names                             the check names a rule may name

The channel-wide rules are kit-docs/RULES_BASE.md (B1, B2 ...). A video's own rules live in
src/videos/<video>/rules.json and are written out as RULES.md (V1, V2 ...); they come on top of the base and win.
rules.json also carries `"process": 1`: the video runs the process gates (STILL, NOVELTY, THREEBEAT hard in
./ricks check, SETSPEC, PRODUCTION, LOOKALIKE). Older videos have no rules.json and are never failed by them.
Standard library only.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import date
from pathlib import Path

RICKS = Path(__file__).resolve().parents[1]
VIDEOS = RICKS / "src" / "videos"
BASE = RICKS / "kit-docs" / "RULES_BASE.md"
FILE, MD = "rules.json", "RULES.md"
PROCESS_VERSION = 1
TEXT_MAX = 400
# What a rule's check may name: the gates of ./ricks check, the kit's other checks, the steps' code checks, the judge
# (the separate reviewer, by eye on the frames) or the user.
GATES = ("LOGIC", "FLOOR", "CAMIN", "CAMFACE", "CROP", "CROPMV", "OCCL", "SHAKE", "FGBLOCK", "TAKES", "HELD", "PACE",
         "CUE", "SCRIPT", "SMALL", "FRAME0", "HERO", "DISSWORD", "STILL", "NOVELTY", "THREEBEAT", "BOUNCE", "WHIPLEN", "NOKICK")
TOOLS = ("camspeed", "flicker", "LIGHT", "WALLS", "SURFACES", "MOTION", "LOOKALIKE", "OBJECTS", "SETSPEC",
         "PRODUCTION", "SZ")
STEPS = ("story:words", "story:5c", "story:twists", "story:header", "package:description", "package:length",
         "sound:loudness", "sound:music_under", "sound:events", "package:panel", "upload:music", "story:duel")
CHECKS = GATES + TOOLS + STEPS + ("judge", "by eye")
BASE_ROW = re.compile(r"^\|\s*(B\d+)\s*\|(.+?)\|(.+?)\|(.+?)\|\s*$")


class RuleError(ValueError):
    """A rule or rules file that cannot be used; the message says why."""


def check_name(name: str) -> str:
    """The canonical spelling of a check name (case-insensitive for the gates); RuleError for an unknown one."""
    key = name.strip()
    for known in CHECKS:
        if key.lower() == known.lower():
            return known
    raise RuleError(f"unknown check {name!r}: use one of {', '.join(CHECKS)}")


def path_of(video: str) -> Path:
    if not re.fullmatch(r"\d{2}_[a-z0-9_]+", video):
        raise RuleError(f"video names look like 13_tire_chalk, not {video!r}")
    folder = VIDEOS / video
    if not folder.is_dir():
        raise RuleError(f"no src/videos/{video}")
    return folder / FILE


def load(video: str) -> dict:
    """The video's rules.json, or an empty, process-off set when it has none."""
    path = path_of(video)
    if not path.is_file():
        return {"process": 0, "rules": []}
    try:
        data = json.loads(path.read_text())
    except ValueError as err:
        raise RuleError(f"{path} is not JSON: {err}") from err
    if not isinstance(data, dict) or not isinstance(data.get("rules", []), list):
        raise RuleError(f"{path} must be an object with a rules list")
    return {"process": int(data.get("process", 0) or 0), "rules": list(data.get("rules", []))}


def markdown(video: str, data: dict) -> str:
    rows = [f"| V{r['n']} | {r['text']} | {r['source']} | {r['check']} |" for r in data["rules"]]
    body = rows or ["| - | (no rule of its own yet) | - | - |"]
    return "\n".join([
        f"# Rules of {video}",
        "",
        "The base rules in kit-docs/RULES_BASE.md (B1 ...) apply to this video. These come on top and win when "
        "they conflict. Written by `./ricks rule`; do not edit by hand (edit rules.json through the command).",
        "",
        "| # | Rule | From | Check |",
        "|---|---|---|---|",
        *body,
        "",
    ])


def save(video: str, data: dict) -> Path:
    path = path_of(video)
    path.write_text(json.dumps(data, indent=1) + "\n")
    (path.parent / MD).write_text(markdown(video, data))
    return path


def init(video: str) -> dict:
    """Turn the process on for a video (keeps its rules when it has some)."""
    data = load(video)
    data = {**data, "process": PROCESS_VERSION}
    save(video, data)
    return data


def add(video: str, text: str, check: str = "judge", source: str = "", today: str | None = None) -> dict:
    """Append one rule; returns it. The text is one line; the check must be a known name."""
    clean = " ".join(text.split())
    if not clean:
        raise RuleError("a rule needs its text")
    if len(clean) > TEXT_MAX:
        raise RuleError(f"keep a rule under {TEXT_MAX} characters (one or two lines)")
    data = load(video)
    rule = {"n": max((r["n"] for r in data["rules"]), default=0) + 1, "text": clean.replace("|", "/"),
            "source": " ".join(source.split()).replace("|", "/") or "the user's note",
            "check": check_name(check), "added": today or date.today().isoformat()}
    save(video, {**data, "process": data["process"] or PROCESS_VERSION, "rules": [*data["rules"], rule]})
    return rule


def set_check(video: str, number: str, check: str) -> dict:
    n = int(str(number).upper().removeprefix("V"))
    data = load(video)
    if not any(r["n"] == n for r in data["rules"]):
        raise RuleError(f"{video} has no rule V{n}")
    rules = [{**r, "check": check_name(check)} if r["n"] == n else r for r in data["rules"]]
    save(video, {**data, "rules": rules})
    return next(r for r in rules if r["n"] == n)


def process_on(video: str) -> bool:
    try:
        return load(video)["process"] >= PROCESS_VERSION
    except RuleError:
        return False


def base_rules(path: Path = BASE) -> list[dict]:
    """The base rules: [{"n": "B1", "text", "source", "check"}]; RuleError when a row names an unknown check."""
    rows = []
    for line in path.read_text().splitlines():
        m = BASE_ROW.match(line.strip())
        if not m:
            continue
        checks = [c.strip() for c in m.group(4).split(",") if c.strip()]
        for c in checks:
            check_name(c)
        rows.append({"n": m.group(1), "text": m.group(2).strip(), "source": m.group(3).strip(),
                     "check": ", ".join(checks)})
    if not rows:
        raise RuleError(f"{path} has no B rows")
    return rows


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ("init", "list", "md", "process"):
        sub.add_parser(name).add_argument("video")
    a = sub.add_parser("add")
    a.add_argument("video")
    a.add_argument("text")
    a.add_argument("--check", default="judge")
    a.add_argument("--source", default="")
    s = sub.add_parser("set-check")
    s.add_argument("video")
    s.add_argument("number")
    s.add_argument("check")
    sub.add_parser("base")
    sub.add_parser("names")
    args = ap.parse_args(argv)
    try:
        if args.cmd == "init":
            data = init(args.video)
            print(f"rules: {args.video} runs the process gates, {len(data['rules'])} rule(s) of its own")
        elif args.cmd == "add":
            r = add(args.video, args.text, args.check, args.source)
            print(f"V{r['n']} added to {args.video}: {r['text']} [{r['check']}]")
        elif args.cmd == "set-check":
            r = set_check(args.video, args.number, args.check)
            print(f"V{r['n']} check: {r['check']}")
        elif args.cmd == "list":
            for r in load(args.video)["rules"]:
                print(f"V{r['n']}  {r['check']:<12} {r['text']}  ({r['source']})")
        elif args.cmd == "md":
            print(save(args.video, load(args.video)).parent / MD)
        elif args.cmd == "process":
            print(1 if process_on(args.video) else 0)
        elif args.cmd == "base":
            print(f"RULES_BASE: {len(base_rules())} rules parse, every check is known")
        else:
            print("\n".join(CHECKS))
    except RuleError as err:
        print(f"rules: {err}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
