#!/usr/bin/env python3
"""Merge one round of role-critic JSON files (kit-docs 36, the rebuild study).

    .venv/bin/python tools/critic_merge.py out/critic_r1 --round 1 --ssim out/cmp_r1/ssim.json

Reads every <role>.json in the folder (shape: tools/critic_brief.md). Writes there:
  scores.md    a shot x role table, each shot's lowest score (the gate is: every role >= 9 on every shot)
  learnings.md the learnings, grouped by role, written as doc 35 sections
  fixes.json   for every shot, every role's "wrong" and "fix" lines (the fix list for the next round)
Prints the summary: mean per role, the lowest shot, and how many shots pass.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

GATE = 9


def load(folder: Path) -> dict[str, dict]:
    out = {}
    for p in sorted(folder.glob('*.json')):
        if p.name in ('fixes.json',):
            continue
        try:
            d = json.loads(p.read_text())
        except json.JSONDecodeError as e:
            print(f'critic_merge: {p.name} is not valid JSON ({e}); skipped', file=sys.stderr)
            continue
        if 'shots' in d:
            out[p.stem] = d
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('folder')
    ap.add_argument('--round', type=int, required=True)
    ap.add_argument('--ssim')
    a = ap.parse_args()
    folder = Path(a.folder)
    critics = load(folder)
    if not critics:
        print('critic_merge: no critic files', file=sys.stderr)
        return 2
    roles = list(critics)
    shots = sorted({s['id'] for d in critics.values() for s in d['shots']})
    score = {r: {s['id']: s.get('score') for s in critics[r]['shots']} for r in roles}
    ssim = {}
    if a.ssim and Path(a.ssim).exists():
        ssim = {s['id']: s for s in json.loads(Path(a.ssim).read_text())['shots']}

    head = '| shot | ' + ' | '.join(r.replace('_', ' ') for r in roles) + ' | lowest | SSIM 90x160 |'
    md = [f'### Round {a.round} scores', '', head, '|' + '---|' * (len(roles) + 3)]
    passing = 0
    lows = []
    for sid in shots:
        vals = [score[r].get(sid) for r in roles]
        nums = [v for v in vals if isinstance(v, (int, float))]
        low = min(nums) if nums else None
        lows.append((low, sid))
        passing += bool(nums) and len(nums) == len(roles) and low >= GATE
        ss = f"{ssim[sid]['ssim_90']:.3f}" if sid in ssim else ''
        md.append(f'| {sid} | ' + ' | '.join('' if v is None else str(v) for v in vals) + f' | **{low}** | {ss} |')
    means = {r: sum(v for v in score[r].values() if isinstance(v, (int, float))) / max(1, len(score[r])) for r in roles}
    md += ['', 'Mean per role: ' + ', '.join(f'{r.replace("_", " ")} {m:.1f}' for r, m in means.items()),
           f'Shots passing the gate (every role >= {GATE}): {passing} of {len(shots)}.', '']
    (folder / 'scores.md').write_text('\n'.join(md) + '\n')

    lm = [f'### Round {a.round} learnings, by role', '']
    for r in roles:
        lm.append(f'#### {r.replace("_", " ").capitalize()}')
        lm.append('')
        for L in critics[r].get('learnings', []):
            lm.append(f"- **{L.get('topic', '')}.** Why the reference does it: {L.get('why_reference_does_it', '')} "
                      f"What would look bad: {L.get('what_would_look_bad', '')} "
                      f"What makes it stand out: {L.get('what_makes_it_stand_out', '')} "
                      f"Rule for new videos: {L.get('rule_for_new_videos', '')}")
        lm.append('')
    (folder / 'learnings.md').write_text('\n'.join(lm) + '\n')

    fixes = {sid: [] for sid in shots}
    for r in roles:
        for s in critics[r]['shots']:
            fixes.setdefault(s['id'], []).append({'role': r, 'score': s.get('score'), 'wrong': s.get('wrong', []), 'fix': s.get('fix', [])})
    (folder / 'fixes.json').write_text(json.dumps(fixes, indent=1))

    lows.sort(key=lambda x: (x[0] if x[0] is not None else -1))
    print(f'round {a.round}: {len(roles)} roles, {passing}/{len(shots)} shots pass; lowest {lows[0][1]} = {lows[0][0]}')
    print('means: ' + ', '.join(f'{r} {m:.1f}' for r, m in means.items()))
    return 0


if __name__ == '__main__':
    sys.exit(main())
