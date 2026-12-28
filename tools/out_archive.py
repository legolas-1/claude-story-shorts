"""out_archive.py: keep out/ tidy (2026-12-16).

The kit's tools write flat into out/ while a video is being made (out/<video>_<label>.mp4, out/<video>_stills/ ...).
When a video is finished, archive it: its files move into out/videos/<video>/ and every doc path that names them is
rewritten. `organize` sorted the whole folder once (studies, look tests, demos, logs).

    .venv/bin/python tools/out_archive.py archive <video> [--apply]    (./ricks archive <video>)
    .venv/bin/python tools/out_archive.py organize [--apply]
    .venv/bin/python tools/out_archive.py docs [--apply]                rewrite doc paths from the move log only

Every move is appended to out/MOVES.tsv (old<TAB>new), so docs can be fixed later and nothing is lost. Dry run
without --apply. Never deletes anything.
"""
from __future__ import annotations

import os
import re
import shutil
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
REPO = ROOT
OUT = os.path.join(ROOT, 'out')
LOG = os.path.join(OUT, 'MOVES.tsv')
DOC_DIRS = ['kit-docs', 'src/videos', 'reviews', 'scripts', 'public']
DOC_EXT = ('.md', '.txt', '.json')

# a numbered prefix belongs to the main video with that number (look tests and side studies go with it)
VIDEO_OF = {'12': '12_receipt', '17': '17_blind_jack_metcalf_england', '18': '18_chandigarh_chairs_junk_fortune',
            '19': '19_canton_where_horses_towed', '20': '20_napoleon_bridge_bluff', '21': '21_upside_down_cannon'}


def kind_of(name: str) -> str | None:
    """the folder under out/ an unnumbered entry belongs in (None = leave it)"""
    if name in ('videos', 'studies', 'look_tests', 'demos', 'logs', 'MOVES.tsv', 'README.md', '.DS_Store', '_reorg_check', 'look'):
        return None
    if name.startswith('.'):
        return None                      # a running render's temp files
    if name.startswith(('study_', 'astra', 'sketchfab_', 'horse_trial', 'photo_trial', 'trellis_trial', 'smooth_tests',
                        'outline_before_after', 'stylized')):
        return 'studies'
    if name.startswith(('look', 'check', 'sheets')) or name.startswith('render_look'):
        return 'look_tests'
    if name.startswith(('_japan_demo', 'example_still')):
        return 'demos'
    if name.endswith('.log'):
        return 'logs'
    return None


def plan_organize() -> list[tuple[str, str]]:
    moves = []
    for name in sorted(os.listdir(OUT)):
        m = re.match(r'^(\d+)_', name)
        if m and m.group(1) in VIDEO_OF:
            moves.append((name, f'videos/{VIDEO_OF[m.group(1)]}/{name}'))
            continue
        k = kind_of(name)
        if k:
            moves.append((name, f'{k}/{name}'))
    return moves


def plan_archive(video: str) -> list[tuple[str, str]]:
    if not os.path.isdir(os.path.join(ROOT, 'src', 'videos', video)):
        raise SystemExit(f'no video {video} in src/videos')
    return [(n, f'videos/{video}/{n}') for n in sorted(os.listdir(OUT)) if n.startswith(video + '_') or n == video]


def do_moves(moves: list[tuple[str, str]], apply: bool) -> None:
    for old, new in moves:
        if os.path.exists(os.path.join(OUT, new)):
            raise SystemExit(f'target exists, refusing: out/{new}')
    for old, new in moves:
        print(f'move  out/{old}  ->  out/{new}')
        if apply:
            os.makedirs(os.path.dirname(os.path.join(OUT, new)), exist_ok=True)
            shutil.move(os.path.join(OUT, old), os.path.join(OUT, new))
            with open(LOG, 'a') as f:
                f.write(f'{old}\t{new}\n')
    print(f'{"moved" if apply else "would move"} {len(moves)} entries')


def fix_docs(apply: bool) -> None:
    """rewrite out/<old> to out/<new> in the docs, for every logged move (longest names first)"""
    if not os.path.isfile(LOG):
        print('no move log yet')
        return
    pairs = [tuple(line.rstrip('\n').split('\t')) for line in open(LOG) if '\t' in line]
    pairs.sort(key=lambda p: -len(p[0]))
    pats = [(re.compile(r'(?<![\w/.-])out/' + re.escape(o) + r'(?=$|[^\w.-]|/|\.(?!\w))'), 'out/' + n) for o, n in pairs]
    changed = 0
    for d in DOC_DIRS:
        for base, dirs, files in os.walk(os.path.join(REPO, d)):
            dirs[:] = [x for x in dirs if x not in ('node_modules', '__pycache__')]
            for fn in files:
                if not fn.endswith(DOC_EXT):
                    continue
                p = os.path.join(base, fn)
                try:
                    s = open(p, encoding='utf-8').read()
                except (UnicodeDecodeError, OSError):
                    continue
                t = s
                for rx, rep in pats:
                    t = rx.sub(rep, t)
                if t != s:
                    changed += 1
                    print(f'docs  {os.path.relpath(p, REPO)}')
                    if apply:
                        open(p, 'w', encoding='utf-8').write(t)
    print(f'{"rewrote" if apply else "would rewrite"} out/ paths in {changed} files')


def main(argv: list[str]) -> None:
    apply = '--apply' in argv
    args = [a for a in argv if not a.startswith('--')]
    if not args:
        raise SystemExit(__doc__)
    if args[0] == 'organize':
        do_moves(plan_organize(), apply)
        fix_docs(apply)
    elif args[0] == 'archive' and len(args) == 2:
        do_moves(plan_archive(args[1]), apply)
        fix_docs(apply)
    elif args[0] == 'docs':
        fix_docs(apply)
    else:
        raise SystemExit(__doc__)


if __name__ == '__main__':
    main(sys.argv[1:])
