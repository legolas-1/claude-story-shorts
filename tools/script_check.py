"""Code checks on a script file (scripts/NN_slug.md): length, hook, twists, staging lines, prize and callback.

Usage: .venv/bin/python tools/script_check.py scripts/NN_slug.md   (./ricks script <file>)
Exit 0 when the script passes, 1 when it has problems. The rules are in scripts/GUIDE.md.
"""
from __future__ import annotations

import difflib
import re
import sys
from pathlib import Path

SHOT_LINE = re.compile(r"^\[(\w+)\]\s+(.+)$")

TAG = re.compile(r"\[[^\]]*\]\s*")

WORDS = (90, 235)

def _words(text: str) -> list[str]:
    return [w for w in (re.sub(r"[^a-z0-9']", "", t.lower()) for t in text.split()) if w]

HEDGES = re.compile(r"\b(the story goes|legend (says|has it)|as legend|reportedly|allegedly|supposedly|some say|"
                    r"it is said|they say|rumou?r has it|according to (legend|some))\b", re.I)

CRUDE = re.compile(r"\b(pee|peed|pees|peeing|piss\w*|poop\w*|urin\w*|fart\w*|crotch\w*|naked|nude|underwear|"
                   r"vomit\w*|puk(e|es|ed|ing)|snot|boogers?|diarrh\w*|privates)\b", re.I)

GIVEAWAY = re.compile(r"\b(pretend\w*|faking|fake[sd]? (it|being)|acting like|act like|on purpose|deliberately|secretly|"
                      r"plays? dumb|playing dumb|plays? the fool|playing the fool|(his|her|their) (plan|trick|scheme)|"
                      r"little did|but really|smarter than)\b", re.I)

TURN_SHOTS = ("turn", "reveal", "twist", "payoff", "real")

MAX_YEARS, MAX_NUMBERS = 1, 5

YEAR = re.compile(r"\b1[0-9]{3}s?\b|\b20[0-9]{2}s?\b")

NUMBER = re.compile(r"(?<![\w.])\$?\d[\d,]*(\.\d+)?%?(?![\w])")

def story_rule_problems(script: str) -> list[str]:
    """GUIDE section 5c on script.txt: a twist given away before the turn, crude gags, hedging, too many numbers."""
    beats = [(m.group(1), m.group(2)) for m in map(SHOT_LINE.match, (ln.strip() for ln in script.splitlines())) if m]
    if not beats:
        return []
    problems: list[str] = []
    turn = next((i for i, (shot, _) in enumerate(beats) if shot.lower().startswith(TURN_SHOTS)), round(len(beats) * 0.6))
    early = [f"[{shot}] '{m.group(0)}'" for shot, text in beats[:turn] for m in [GIVEAWAY.search(text)] if m]
    if early:
        problems.append("the twist is given away before the turn (GUIDE 5c rule 1): " + "; ".join(early) +
                        ". Until the turn the viewer must believe the act is as stupid as it looks: no line may say or "
                        "hint that the hero is faking, has a plan or a reason")
    text = " ".join(t for _, t in beats)
    crude = sorted({m.group(0).lower() for m in CRUDE.finditer(text)})
    if crude:
        problems.append("crude gag (GUIDE 5c rule 2): " + ", ".join(crude) + ". No toilet, body or undressing jokes: "
                        "the joke comes from the situation and the faces")
    hedges = sorted({m.group(0).lower() for m in HEDGES.finditer(text)})
    if hedges:
        problems.append("hedging in the voice (GUIDE 5c rule 3): " + ", ".join(hedges) + ". Say only what is "
                        "documented, as fact; a detail that needs a hedge is a myth: drop it, or pick a better story")
    years, numbers = YEAR.findall(text), NUMBER.findall(text)
    if len(years) > MAX_YEARS or len(numbers) > MAX_NUMBERS:
        problems.append(f"too dry (GUIDE 5c rule 4): {len(years)} years and {len(numbers)} numbers in the voice; at most "
                        f"{MAX_YEARS} year and {MAX_NUMBERS} numbers, each one shown on screen")
    return problems

def script_problems(script: str, tts: str) -> list[str]:
    """What is wrong with script.txt (captions) and script_tts.txt (what the voice reads), for Claude to fix."""
    problems: list[str] = []
    lines = [ln.strip() for ln in script.splitlines() if ln.strip()]
    tts_lines = [ln.strip() for ln in tts.splitlines() if ln.strip()]
    bad = [ln[:60] for ln in lines if not SHOT_LINE.match(ln)]
    if bad:
        problems.append("every script.txt line must start with its shot name, e.g. [hook] ...: " + "; ".join(bad))
    shots = [m.group(1) for m in map(SHOT_LINE.match, lines) if m]
    if len(set(shots)) != len(shots):
        problems.append("two beats share a shot name in script.txt: " + ", ".join(sorted({s for s in shots if shots.count(s) > 1})))
    tts_shots = [m.group(1) for m in map(SHOT_LINE.match, tts_lines) if m]
    if tts_shots != shots:
        problems.append(f"script_tts.txt must have the same shot lines in the same order as script.txt "
                        f"(script: {shots}, tts: {tts_shots})")
    spoken = _words(" ".join(TAG.sub(" ", ln) for ln in tts_lines))
    shown = _words(" ".join(TAG.sub(" ", ln) for ln in lines))
    if spoken != shown:
        diff = [d for d in difflib.ndiff(shown, spoken) if d[:1] in "+-"][:8]
        problems.append("script_tts.txt must say exactly the words of script.txt (only tags added): " + " ".join(diff))
    if not WORDS[0] <= len(shown) <= WORDS[1]:
        problems.append(f"the script has {len(shown)} words; it must have {WORDS[0]}-{WORDS[1]} (about {round(WORDS[0] / 3.1)}-{round(WORDS[1] / 3.1)} s)")
    return problems + story_rule_problems(script)

def shot_lines(script: str) -> dict[str, str]:
    """{shot name: the line's words} of a script file, in order."""
    found: dict[str, str] = {}
    for line in script.splitlines():
        m = SHOT_LINE.match(line.strip())
        if m:
            found[m.group(1)] = m.group(2).strip()
    return found

def word_count(script: str) -> int:
    return len(_words(TAG.sub(" ", script)))

TWIST_LINE = re.compile(r"^\**Twist ([12])\**:\**[ \t]*\S", re.M)

def twist_problems(story: str, video: str) -> list[str]:
    """GUIDE section 6: every script has a hook and two twists, named in the story file's header."""
    named = {m.group(1) for m in TWIST_LINE.finditer(story)}
    missing = [f"Twist {n}:" for n in ("1", "2") if n not in named]
    if not missing:
        return []
    return [f"scripts/{video}.md must name both twists in its header ({' and '.join(missing)} missing): every script "
            f"has a hook and two twists (GUIDE section 6). Twist 1 comes at the turn; twist 2 is a second, separate "
            f"surprise in the last beat, not twist 1 said again"]

HEADER_LINE = re.compile(r"^\**(Frame 0|Odd object|Effects)\**:\**[ \t]*(\S.*)$", re.M)

CUE = re.compile(r"[\"“]([^\"”]+)[\"”]\s*\[(\w+)\]")

TOON_KINDS = ("flush", "steam", "sweat", "pop")

EFFECTS = (2, 4)

ODD_OBJECT_BEATS = 2

def _says(line: str, word: str) -> bool:
    return bool(re.search(r"(?<!\w)" + re.escape(word.lower()) + r"(?!\w)", line.lower()))

def _cue_problem(what: str, text: str, beats: dict[str, str], first: int | None = None) -> str:
    """What is wrong with one `"word" [shot]` cue, "" when nothing is."""
    m = CUE.search(text)
    if not m:
        return f'{what} needs its word in quotes and its shot in brackets, e.g. `"broken" [hook]`: {text[:80]}'
    word, shot = m.group(1).strip(), m.group(2)
    if shot not in beats:
        return f"{what}: there is no [{shot}] line in script.txt"
    if first is not None and shot not in list(beats)[:first]:
        return f"{what} must be in the first {first} beats, not [{shot}]"
    if not _says(beats[shot], word):
        return f'{what}: [{shot}] does not say "{word}"'
    return ""

def staging_problems(story: str, script: str, video: str) -> list[str]:
    """Kit-docs 20: the story file's header names what frame 0 shows, the odd object
    and the word of its close-up, and 2-4 punch words for the cartoon effects, so Build stages them on those words."""
    found = {m.group(1): m.group(2).strip() for m in HEADER_LINE.finditer(story)}
    missing = [f"{name}:" for name in ("Frame 0", "Odd object", "Effects") if name not in found]
    if missing:
        return [f"scripts/{video}.md must name {', '.join(missing)} in its header (GUIDE section 10): `Frame 0:` the "
                f"hook's act as one picture with the danger or the stake in view; `Odd object:` the story's odd thing "
                f'and the word of its close-up, e.g. `the broken cane chair, "broken" [hook]`; `Effects:` 2-4 punch '
                f'words, e.g. `sweat on "worse" [worse]; pop on "chairs" [turn]` (flush, steam, sweat or pop, on the '
                f"person the voice is about, one every 6-8 s at most)"]
    beats = shot_lines(script)
    problems = [p for p in [_cue_problem("Odd object", found["Odd object"], beats, ODD_OBJECT_BEATS)] if p]
    cues = [c.strip() for c in found["Effects"].split(";") if c.strip()]
    if not EFFECTS[0] <= len(cues) <= EFFECTS[1]:
        problems.append(f"Effects: name {EFFECTS[0]}-{EFFECTS[1]} punch words separated by `;`, not {len(cues)}")
    for cue in cues:
        kind = next((k for k in TOON_KINDS if re.search(rf"\b{k}\b", cue.lower())), "")
        problem = (_cue_problem(f"Effects ({cue[:40]})", cue, beats) if kind else
                   f"Effects ({cue[:40]}): say which effect, one of {', '.join(TOON_KINDS)}")
        if problem:
            problems.append(problem)
    return problems

DUEL_LINE = re.compile(r"^\**(Prize|Callback)\**:\**[ \t]*(\S.*)$", re.M)

QUOTED = re.compile(r"[\"“]([^\"”]+)[\"”]")

SHOT_NAME = re.compile(r"\[(\w+)\]")

PRIZE_BEATS = 2

CONTEST_BEATS = 2

CALLBACK_LAST = 2

CONTEST = ("race", "races", "bet", "bets", "wager", "contest", "duel", "showdown", "competition", "tournament")

def _plain(text: str) -> str:
    return text.replace("’", "'").replace("‘", "'")

def _callback_problems(text: str, beats: dict[str, str]) -> list[str]:
    """`Callback: "the joke" [first beat] [the beat it comes back in]`: said in both, the second one near the end."""
    quoted, shots, order = QUOTED.search(text), SHOT_NAME.findall(text), list(beats)
    if not quoted or len(shots) != 2:
        return [f'Callback needs the joke\'s words in quotes and the two beats that say them, e.g. `"Trains don\'t '
                f'swim" [rival] [payoff]`: {text[:80]}']
    words = quoted.group(1).strip()
    unknown = [f"Callback: there is no [{s}] line in script.txt" for s in shots if s not in beats]
    if unknown:
        return unknown
    problems = [f'Callback: [{s}] does not say "{words}"' for s in shots if not _says(_plain(beats[s]), _plain(words))]
    first, second = (order.index(s) for s in shots)
    if second <= first:
        problems.append(f"Callback: the joke is made in [{shots[0]}] and comes back later, in another beat, not in "
                        f"[{shots[1]}]")
    elif shots[1] not in order[-CALLBACK_LAST:]:
        problems.append(f"Callback: the joke comes back in the last {CALLBACK_LAST} beats (the payback), not in "
                        f"[{shots[1]}]")
    return problems

def _contest_problem(beats: dict[str, str]) -> str:
    """A contest the script names must be set up in the first beats: the viewer hears the rule before the race."""
    for i, (shot, line) in enumerate(beats.items()):
        word = next((w for w in CONTEST if _says(line, w)), "")
        if not word:
            continue
        if i < CONTEST_BEATS:
            return ""
        return (f'the {word} is first named in [{shot}] ("{word}"): say in the first {CONTEST_BEATS} beats what is '
                f"fought over and how it is decided, then let it happen (kit-docs 44 A2)")
    return ""

def duel_problems(story: str, script: str, video: str) -> list[str]:
    """Kit-docs 44 A2 and A7: the header names the prize with the word that says it in the
    first two beats, and the rival's joke with the two beats that say it (the second in the last two beats). A race,
    bet or contest in the script is named in the first two beats."""
    found = {m.group(1): m.group(2).strip() for m in DUEL_LINE.finditer(story)}
    beats = shot_lines(script)
    contest = [p for p in [_contest_problem(beats)] if p]
    missing = [f"{name}:" for name in ("Prize", "Callback") if name not in found]
    if missing:
        return [f"scripts/{video}.md must name {', '.join(missing)} in its header (kit-docs 44, GUIDE section 4d): "
                f'`Prize:` what is fought over and the word that says it in the first two beats, e.g. `the ticket '
                f'booth, "booth" [rule]`; `Callback:` the rival\'s joke in quotes, the beat that makes it and the '
                f'beat near the end where it comes back, e.g. `"Trains don\'t swim" [rival] [payoff]`'] + contest
    prize = [p for p in [_cue_problem("Prize", found["Prize"], beats, PRIZE_BEATS)] if p]
    return prize + _callback_problems(found["Callback"], beats) + contest


WORDS_PER_SECOND = 3.4       # the kit's voice at speed 1.2
VOICE_BLOCK = re.compile(r"^## Voice script.*?^```[a-z]*\n(.*?)^```", re.S | re.M)


def voice_script(story: str) -> str:
    """The voice script of a story file: the code block under '## Voice script', else its [shot] lines."""
    block = VOICE_BLOCK.search(story)
    if block:
        return block.group(1)
    return "\n".join(ln for ln in story.splitlines() if SHOT_LINE.match(ln.strip()))


def check(path: Path) -> list[str]:
    story = path.read_text(encoding="utf-8")
    script = voice_script(story)
    if not script.strip():
        return [f"no voice script in {path}: add a '## Voice script' section with one [shot] line per beat"]
    name = path.stem
    problems = (script_problems(script, script) + twist_problems(story, name)
                + staging_problems(story, script, name) + duel_problems(story, script, name))
    count = word_count(script)
    beats = list(shot_lines(script))
    turn = next((i for i, b in enumerate(beats) if b.startswith(TURN_SHOTS)), None)
    line = f"{count} words, about {count / WORDS_PER_SECOND:.0f} s"
    if turn is not None:
        before = word_count("\n".join(script.strip().splitlines()[:turn]))
        line += f"; the turn starts at {100 * before / max(count, 1):.0f} % (twist 1 should land at 65-75 %)"
    print(f"SCRIPT {path.name}: {line}")
    return problems


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print("usage: tools/script_check.py scripts/NN_slug.md", file=sys.stderr)
        return 2
    path = Path(argv[1])
    if not path.is_file():
        print(f"no such file: {path}", file=sys.stderr)
        return 2
    problems = check(path)
    for p in problems:
        print(f"  - {p}")
    print(f"SCRIPT: {'PASS' if not problems else 'FAIL'} ({len(problems)} problem{'s' if len(problems) != 1 else ''})")
    return 0 if not problems else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
