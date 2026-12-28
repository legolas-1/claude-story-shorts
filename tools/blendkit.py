"""Blendkit search and download through the public API (no account needed for free assets; Blender's own add-on can't
reach the web because Blender's "Allow Online Access" is off). Files land in models_src/blendkit/.

    python tools/blendkit.py search "station clock" [--n 8]
    python tools/blendkit.py get <asset id> <out name>        # the 2K-texture .blend, e.g. get 57ea... wall_clock_2k

Licences: prefer cc_zero, then royalty_free (YouTube use, no credit); skip CC BY and NC. Record every download in
models_src/blendkit/SOURCES.md.
"""
from __future__ import annotations

import argparse
import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

API = 'https://www.blendkit.com/api/v1'
UA = {'User-Agent': 'Mozilla/5.0'}
OUT = Path(__file__).resolve().parents[1] / 'models_src' / 'blendkit'
ZERO_SCENE = '00000000-0000-0000-0000-000000000000'


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def search(words: str, n: int = 8, asset_id: str = '') -> list[dict]:
    q = urllib.parse.quote_plus(f'{words} asset_type:model is_free:true')
    rows = []
    for r in fetch_json(f'{API}/search/?query={q}').get('results', []):
        if asset_id and r.get('id') != asset_id:
            continue
        author = r.get('author') if isinstance(r.get('author'), dict) else {}
        rows.append({'id': r.get('id'), 'name': r.get('name'), 'license': r.get('license'),
                     'author': author.get('fullName', ''), 'faces': (r.get('dictParameters') or {}).get('faceCount'),
                     'files': {f['fileType']: f['downloadUrl'] for f in r.get('files', [])}})
    return rows[:n] if not asset_id else rows


def get(asset_id: str, words: str, out_name: str, file_type: str = 'resolution_2K') -> Path:
    rows = search(words, n=50, asset_id=asset_id)
    if not rows:
        raise SystemExit(f'asset {asset_id} not found in a search for "{words}"')
    files = rows[0]['files']
    url = files.get(file_type) or files.get('blend')
    if not url:
        raise SystemExit(f'no {file_type} or blend file for {asset_id}: {sorted(files)}')
    path = fetch_json(f'{url}?scene_uuid={ZERO_SCENE}')['filePath']
    dest = OUT / f'{out_name}.blend'
    req = urllib.request.Request(path, headers=UA)
    with urllib.request.urlopen(req, timeout=600) as r, open(dest, 'wb') as f:
        while chunk := r.read(1 << 20):
            f.write(chunk)
    print(json.dumps({k: rows[0][k] for k in ('id', 'name', 'license', 'author', 'faces')} |
                     {'file': str(dest), 'bytes': dest.stat().st_size}))
    return dest


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest='cmd', required=True)
    s = sub.add_parser('search')
    s.add_argument('words')
    s.add_argument('--n', type=int, default=8)
    g = sub.add_parser('get')
    g.add_argument('asset_id')
    g.add_argument('out_name')
    g.add_argument('--words', default='', help='search words that find the asset (the API has no lookup by id)')
    a = ap.parse_args(argv)
    if a.cmd == 'search':
        for r in search(a.words, a.n):
            print(f"{r['name']} | {r['license']} | {r['author']} | {r['faces']} faces | {r['id']}")
        return 0
    get(a.asset_id, a.words or a.out_name.replace('_', ' '), a.out_name)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
