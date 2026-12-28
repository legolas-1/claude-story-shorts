"""tools/pose_dots.py on synthetic sheets drawn here: a JPEG with off-pure dot colours and grey borders, and an SVG
with group transforms and named fills. Run: .venv/bin/python -I -m unittest discover -s tools/tests"""
from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import pose_dots  # noqa: E402

CW, CH, COLS, ROWS = 200, 240, 6, 5
# off-pure colours, as ChatGPT draws them
COL = {"head": (236, 22, 30), "body": (18, 30, 228), "handL": (30, 178, 40), "handR": (246, 206, 20),
       "footL": (20, 196, 238), "footR": (232, 24, 226)}
REL = {"head": (0, -62), "body": (0, 0), "handL": (40, 10), "handR": (-40, 10), "footL": (16, 70), "footR": (-16, 70)}


def pose_offsets(k: int) -> dict[str, tuple[int, int]]:
    """cell k: the hands rise with k, so every cell differs"""
    o = dict(REL)
    o["handL"] = (40, 10 - 2 * k)
    o["handR"] = (-40 - k, 10)
    return o


def draw_png(path: Path, skip: tuple[int, str] | None = None) -> None:
    im = Image.new("RGB", (CW * COLS, CH * ROWS), "white")
    dr = ImageDraw.Draw(im)
    for c in range(COLS + 1):
        dr.line([(min(c * CW, CW * COLS - 1), 0), (min(c * CW, CW * COLS - 1), CH * ROWS)], fill=(170, 170, 170), width=2)
    for r in range(ROWS + 1):
        dr.line([(0, min(r * CH, CH * ROWS - 1)), (CW * COLS, min(r * CH, CH * ROWS - 1))], fill=(170, 170, 170), width=2)
    for k in range(COLS * ROWS):
        r, c = divmod(k, COLS)
        cx, cy = c * CW + 100, r * CH + 130
        dr.text((c * CW + 6, r * CH + 4), str(k + 1), fill=(0, 0, 0))
        dr.ellipse([cx - 30, cy - 95, cx + 30, cy - 35], outline=(40, 40, 40), width=3)   # the bean's head outline
        for j, (dx, dy) in pose_offsets(k).items():
            if skip == (k, j):
                continue
            x, y = cx + dx, cy + dy
            dr.ellipse([x - 5, y - 5, x + 5, y + 5], fill=COL[j])
    im.save(path, quality=70)   # JPEG noise


def svg_text() -> str:
    parts = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200"><rect width="1200" height="1200" fill="white"/>']
    for c in range(COLS + 1):
        parts.append(f'<path d="M{c * CW} 0v1200" fill="none" stroke="#aaa"/>')
    for r in range(ROWS + 1):
        parts.append(f'<path d="M0 {r * CH}h1200" fill="none" stroke="#aaa"/>')
    names = {"head": "red", "body": "blue", "handL": "lime", "handR": "yellow", "footL": "cyan", "footR": "magenta"}
    for k in range(COLS * ROWS):
        r, c = divmod(k, COLS)
        parts.append(f'<g transform="translate({c * CW} {r * CH})">')
        for j, (dx, dy) in pose_offsets(k).items():
            # the hands sit inside a nested rotated group: rotate(90) about the origin maps (x, y) to (-y, x)
            if j == "handL":
                parts.append(f'<g transform="translate({100 + dx} {130 + dy}) rotate(90)"><ellipse cx="0" cy="0" rx="6" ry="4" fill="{names[j]}"/></g>')
            else:
                parts.append(f'<ellipse cx="{100 + dx}" cy="{130 + dy}" rx="6" ry="6" fill="{names[j]}"/>')
        parts.append("</g>")
    parts.append("</svg>")
    return "".join(parts)


class PoseDotsTest(unittest.TestCase):
    def check(self, res: dict, tol: float) -> None:
        ref = res["refHeight"]
        self.assertAlmostEqual(ref, 132, delta=3)   # head (-62) to foot (+70)
        for k, p in enumerate(res["poses"]):
            for j, (dx, dy) in pose_offsets(k).items():
                if j in p["missing"]:
                    continue
                x, y = p["joints"][j]
                self.assertAlmostEqual(x, dx / ref, delta=tol, msg=f"cell {k + 1} {j} x")
                self.assertAlmostEqual(y, -dy / ref, delta=tol, msg=f"cell {k + 1} {j} y")

    def test_jpeg_sheet(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "sheet.jpg"
            draw_png(p, skip=(7, "footR"))
            sheet = pose_dots.read_sheet(p)
            self.assertEqual(sheet["grid"], "found")
            res = pose_dots.poses_of(sheet)
            self.assertEqual(res["missing"], [{"n": 8, "joints": ["footR"]}])
            self.check(res, 0.02)
            sheet["path"] = str(p)
            pose_dots.overlay(sheet, res, Path(d) / "ov.png")
            self.assertTrue((Path(d) / "ov.png").stat().st_size > 1000)

    def test_svg_sheet(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "sheet.svg"
            p.write_text(svg_text())
            self.assertEqual(pose_dots.main([str(p), "--out", str(Path(d) / "o.json"), "--overlay", str(Path(d) / "o.png")]), 0)
            res = json.loads((Path(d) / "o.json").read_text())
            self.assertEqual(res["grid"], "drawn")
            self.assertEqual(res["missing"], [])
            self.check(res, 0.001)

    def test_svg_refuses_entities(self) -> None:
        with self.assertRaises(ValueError):
            pose_dots.svg_dots('<!DOCTYPE x [<!ENTITY a "b">]><svg xmlns="http://www.w3.org/2000/svg"/>')

    def test_colours(self) -> None:
        self.assertEqual(pose_dots.joint_of_rgb(1.0, 0.85, 0.0), "handR")
        self.assertEqual(pose_dots.joint_of_rgb(0.0, 0.75, 0.0), "handL")
        self.assertIsNone(pose_dots.joint_of_rgb(0.6, 0.6, 0.6))
        self.assertIsNone(pose_dots.joint_of_rgb(0.1, 0.05, 0.05))


if __name__ == "__main__":
    unittest.main()
