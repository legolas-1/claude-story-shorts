"""Make the look sheet and the Blender-vs-old comparison for video 20 (run with .venv/bin/python).

    .venv/bin/python tools/blender/v20_sheet.py
    -> out/20_blender_sheet.jpg (3x3, labelled) and out/20_blender_vs_old.jpg (old engine stills above, Blender below)
"""
from __future__ import annotations

import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
STILLS = os.path.join(ROOT, 'out', '20_blender_stills')
OLD = os.path.join(ROOT, 'out', '20_napoleon_bridge_bluff_look_stills')
ORDER = ['hook', 'aim', 'mock', 'worse', 'fake', 'turn', 'reveal', 'twist', 'loop']
# Blender beat -> the old engine's look still of the same set (out/20_napoleon_bridge_bluff_look_stills/sheet.jpg)
CMP = {'hook': 'f00015.jpg', 'aim': 'f00135.jpg', 'worse': 'f00075.jpg', 'twist': 'f00255.jpg'}
TW, TH = 360, 640


def font(size: int):
    for p in ('/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/System/Library/Fonts/Helvetica.ttc'):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def label(im: Image.Image, text: str) -> None:
    d = ImageDraw.Draw(im)
    f = font(26)
    d.rectangle((0, 0, im.width, 40), fill=(20, 20, 24))
    d.text((12, 6), text, fill=(245, 240, 230), font=f)


def tile(path: str, text: str) -> Image.Image:
    im = Image.open(path).convert('RGB').resize((TW, TH), Image.LANCZOS)
    label(im, text)
    return im


def sheet() -> str:
    out = Image.new('RGB', (TW * 3 + 16, TH * 3 + 16), (12, 12, 14))
    for i, b in enumerate(ORDER):
        t = tile(os.path.join(STILLS, f'{i + 1:02d}_{b}.jpg'), f'{i + 1:02d} {b}')
        out.paste(t, (4 + (i % 3) * (TW + 4), 4 + (i // 3) * (TH + 4)))
    p = os.path.join(ROOT, 'out', '20_blender_sheet.jpg')
    out.save(p, quality=90)
    return p


def compare() -> str:
    out = Image.new('RGB', (TW * len(CMP) + 4 * (len(CMP) + 1), TH * 2 + 12), (12, 12, 14))
    for i, b in enumerate(CMP):
        n = ORDER.index(b) + 1
        out.paste(tile(os.path.join(OLD, CMP[b]), f'three.js: {b}'), (4 + i * (TW + 4), 4))
        out.paste(tile(os.path.join(STILLS, f'{n:02d}_{b}.jpg'), f'Blender: {b}'), (4 + i * (TW + 4), TH + 8))
    p = os.path.join(ROOT, 'out', '20_blender_vs_old.jpg')
    out.save(p, quality=90)
    return p


if __name__ == '__main__':
    print(sheet())
    print(compare())
