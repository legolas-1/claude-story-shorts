"""Clean whisper word timings for captions: merge split numbers ("12" ",000" -> "12,000"; "1" ".25" -> "1.25")
and apply exact text fixes. usage: python3 fix_words.py <words.json> ['old=>new' ...]"""
import json, sys, re
path, fixes = sys.argv[1], dict(a.split('=>', 1) for a in sys.argv[2:])
out = []
for w in json.load(open(path)):
    if out and re.match(r'^[.,]\d', w['w']) and re.search(r'\d$', out[-1]['w']):
        out[-1] = {**out[-1], 'w': out[-1]['w'] + w['w'], 'e': w['e']}
    else:
        out.append(dict(w))
out = [{**w, 'w': fixes.get(w['w'], w['w'])} for w in out]
json.dump(out, open(path, 'w')); print(' '.join(w['w'] for w in out))
