"""Read the joint dots of a pose sheet (kit-docs 46: the ChatGPT prompt that draws one, and how to use the result).

    .venv/bin/python -I tools/pose_dots.py <sheet.svg|png|jpg> [--out poses.json] [--overlay overlay.png]
                                           [--bg preview.png] [--cols 6] [--rows 5]

A sheet: 30 poses of one bean figure in a 6 x 5 grid (left to right, top to bottom = time order), six dots per cell:
head red, body (belly) blue, the figure's own left hand green (lime), right hand yellow, left foot cyan, right foot
magenta. SVG first (ChatGPT draws the sheets as exact SVG): every <ellipse>/<circle> with one of the six fills, group
transforms applied, put in its cell by position. A PNG/JPG is read by colour: each pixel's hue/saturation/value is
matched to the nearest of the six dot colours (so off-pure colours and JPEG noise still count), and the biggest blob of
each colour in a cell is that joint.

Output JSON, per pose: each joint's position relative to the body dot, divided by the sheet's standing height (the
median head-to-lowest-foot height of all cells, so a crouch reads as a crouch), y up; `h` = this cell's own
head-to-foot height over that, `lift` = how far the lowest foot is above the sheet's floor line (same unit), and a
`missing` list. A top-level `missing` lists every cell with a dot it could not find. The overlay PNG marks what was
found (a ring per dot in its colour, the joint's letter, a red cross over a cell with a missing dot).

The sheet is untrusted data: the SVG is parsed as XML only (no DOCTYPE or entities accepted), never rendered.
"""
from __future__ import annotations

import argparse
import colorsys
import json
import math
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

JOINTS = ["head", "body", "handL", "handR", "footL", "footR"]
# the dot colours of kit-docs 46: hue in degrees (and the RGB the overlay draws them in)
HUE = {"head": 0.0, "handR": 51.0, "handL": 120.0, "footL": 191.0, "body": 240.0, "footR": 300.0}
RGB = {"head": (255, 0, 0), "body": (0, 0, 255), "handL": (0, 192, 0), "handR": (255, 216, 0),
       "footL": (0, 208, 255), "footR": (255, 0, 255)}
HUE_TOL = 24.0                # degrees: a colour further than this from every dot colour is not a dot
SAT_MIN, VAL_MIN = 0.5, 0.35  # dots are flat strong colours; ink, grey props and the white ground are not
LETTER = {"head": "H", "body": "B", "handL": "l", "handR": "r", "footL": "L", "footR": "R"}
NAMED = {"red": "#ff0000", "blue": "#0000ff", "lime": "#00ff00", "green": "#008000", "yellow": "#ffff00",
         "cyan": "#00ffff", "aqua": "#00ffff", "magenta": "#ff00ff", "fuchsia": "#ff00ff", "gold": "#ffd700"}


# ---------------------------------------------------------------- colours
def joint_of_rgb(r: float, g: float, b: float) -> str | None:
    """the joint a colour (0..1 channels) belongs to, or None"""
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    if s < SAT_MIN or v < VAL_MIN:
        return None
    hd = h * 360.0
    best, dist = None, HUE_TOL
    for j, hj in HUE.items():
        d = abs((hd - hj + 180.0) % 360.0 - 180.0)
        if d <= dist:
            best, dist = j, d
    return best


def parse_colour(txt: str | None) -> tuple[float, float, float] | None:
    if not txt:
        return None
    t = txt.strip().lower()
    t = NAMED.get(t, t)
    m = re.fullmatch(r"#([0-9a-f]{3}|[0-9a-f]{6})", t)
    if m:
        hx = m.group(1)
        if len(hx) == 3:
            hx = "".join(c * 2 for c in hx)
        return tuple(int(hx[i:i + 2], 16) / 255.0 for i in (0, 2, 4))  # type: ignore[return-value]
    m = re.fullmatch(r"rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)", t)
    if m:
        return tuple(int(x) / 255.0 for x in m.groups())  # type: ignore[return-value]
    return None


# ---------------------------------------------------------------- SVG
Affine = tuple[float, float, float, float, float, float]   # a b c d e f: x' = a x + c y + e, y' = b x + d y + f
ID: Affine = (1, 0, 0, 1, 0, 0)


def mul(m: Affine, n: Affine) -> Affine:
    a, b, c, d, e, f = m
    a2, b2, c2, d2, e2, f2 = n
    return (a * a2 + c * b2, b * a2 + d * b2, a * c2 + c * d2, b * c2 + d * d2, a * e2 + c * f2 + e, b * e2 + d * f2 + f)


def parse_transform(t: str | None) -> Affine:
    m: Affine = ID
    if not t:
        return m
    for name, args in re.findall(r"(\w+)\s*\(([^)]*)\)", t):
        v = [float(x) for x in re.split(r"[\s,]+", args.strip()) if x]
        if name == "translate":
            n: Affine = (1, 0, 0, 1, v[0], v[1] if len(v) > 1 else 0.0)
        elif name == "scale":
            n = (v[0], 0, 0, v[1] if len(v) > 1 else v[0], 0, 0)
        elif name == "rotate":
            a = math.radians(v[0])
            n = (math.cos(a), math.sin(a), -math.sin(a), math.cos(a), 0, 0)
            if len(v) == 3:
                n = mul(mul((1, 0, 0, 1, v[1], v[2]), n), (1, 0, 0, 1, -v[1], -v[2]))
        elif name == "matrix":
            n = tuple(v[:6])  # type: ignore[assignment]
        elif name == "skewX":
            n = (1, 0, math.tan(math.radians(v[0])), 1, 0, 0)
        elif name == "skewY":
            n = (1, math.tan(math.radians(v[0])), 0, 1, 0, 0)
        else:
            continue
        m = mul(m, n)
    return m


def style_fill(el: ET.Element) -> str | None:
    st = el.get("style") or ""
    m = re.search(r"fill\s*:\s*([^;]+)", st)
    return m.group(1) if m else el.get("fill")


def svg_dots(text: str) -> tuple[list[dict], tuple[float, float], list[float], list[float]]:
    """every coloured dot of an SVG sheet: [{joint, x, y, area}], the viewBox size, and grid lines (x, y) if drawn"""
    if re.search(r"<!(DOCTYPE|ENTITY)", text, re.I):
        raise ValueError("the SVG has a DOCTYPE or ENTITY: refused (untrusted file)")
    root = ET.fromstring(text)
    tag = lambda e: e.tag.split("}")[-1]
    vb = [float(x) for x in re.split(r"[\s,]+", (root.get("viewBox") or "").strip()) if x]
    size = (vb[2], vb[3]) if len(vb) == 4 else (float(root.get("width", 0)), float(root.get("height", 0)))
    dots: list[dict] = []
    vlines: list[float] = []
    hlines: list[float] = []

    def walk(el: ET.Element, m: Affine, fill: str | None):
        m = mul(m, parse_transform(el.get("transform")))
        fill = style_fill(el) or fill
        t = tag(el)
        if t in ("ellipse", "circle"):
            cx, cy = float(el.get("cx", 0)), float(el.get("cy", 0))
            rx = float(el.get("rx", el.get("r", 0)))
            ry = float(el.get("ry", el.get("r", 0)))
            rgb = parse_colour(fill)
            j = joint_of_rgb(*rgb) if rgb else None
            if j:
                a, b, c, d, e, f = m
                dots.append({"joint": j, "x": a * cx + c * cy + e, "y": b * cx + d * cy + f,
                             "area": math.pi * rx * ry * abs(a * d - b * c)})
        elif t in ("path", "line") and m == ID:
            # full-length grid lines: "M x 0 v H" or "M 0 y h W" (or <line>)
            d = el.get("d") or ""
            mv = re.fullmatch(r"\s*M\s*([\d.]+)[\s,]+0\s*v\s*([\d.]+)\s*", d)
            mh = re.fullmatch(r"\s*M\s*0[\s,]+([\d.]+)\s*h\s*([\d.]+)\s*", d)
            if mv and size[1] and float(mv.group(2)) >= 0.95 * size[1]:
                vlines.append(float(mv.group(1)))
            if mh and size[0] and float(mh.group(2)) >= 0.95 * size[0]:
                hlines.append(float(mh.group(1)))
        for ch in el:
            walk(ch, m, fill)

    walk(root, ID, None)
    return dots, size, sorted(set(vlines)), sorted(set(hlines))


# ---------------------------------------------------------------- PNG / JPG
def classify_image(img: Image.Image) -> np.ndarray:
    """per pixel: the index of its joint in JOINTS, or -1"""
    hsv = np.asarray(img.convert("RGB").convert("HSV"), dtype=np.float32)
    h, s, v = hsv[..., 0] * 360.0 / 255.0, hsv[..., 1] / 255.0, hsv[..., 2] / 255.0
    lab = np.full(h.shape, -1, np.int8)
    best = np.full(h.shape, HUE_TOL + 1, np.float32)
    for i, j in enumerate(JOINTS):
        d = np.abs((h - HUE[j] + 180.0) % 360.0 - 180.0)
        take = (d <= HUE_TOL) & (d < best)
        lab[take] = i
        best[take] = d[take]
    lab[(s < SAT_MIN) | (v < VAL_MIN)] = -1
    return lab


def grid_lines(img: Image.Image, n: int, axis: int) -> list[float] | None:
    """n+1 grey border lines along an axis (0: vertical lines, x positions), or None"""
    a = np.asarray(img.convert("RGB"), dtype=np.float32)
    mx, mn = a.max(axis=2), a.min(axis=2)
    grey = ((mx - mn) < 18) & (mx > 90) & (mx < 225)
    prof = grey.mean(axis=0 if axis == 0 else 1)   # vertical lines: the share of grey down each column
    size = prof.shape[0]
    cand = np.where(prof > 0.5)[0]
    if len(cand) == 0:
        return None
    groups, cur = [], [cand[0]]
    for x in cand[1:]:
        if x - cur[-1] <= 2:
            cur.append(x)
        else:
            groups.append(cur)
            cur = [x]
    groups.append(cur)
    pos = [float(np.mean(g)) for g in groups]
    step = size / n
    out = []
    for k in range(n + 1):
        near = [p for p in pos if abs(p - k * step) < step * 0.12]
        out.append(min(near, key=lambda p: abs(p - k * step)) if near else None)
    inner = [p for p in out[1:-1] if p is not None]
    if len(inner) < n - 1:
        return None
    out[0] = out[0] if out[0] is not None else 0.0
    out[-1] = out[-1] if out[-1] is not None else float(size)
    return out  # type: ignore[return-value]


def blobs(mask: np.ndarray) -> list[tuple[int, float, float]]:
    """connected blobs (4-neighbour) of a boolean mask: (pixel count, centre x, centre y)"""
    seen = np.zeros_like(mask, bool)
    out = []
    H, W = mask.shape
    for y0, x0 in zip(*np.nonzero(mask)):
        if seen[y0, x0]:
            continue
        stack, xs, ys = [(y0, x0)], [], []
        seen[y0, x0] = True
        while stack:
            y, x = stack.pop()
            xs.append(x)
            ys.append(y)
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < H and 0 <= xx < W and mask[yy, xx] and not seen[yy, xx]:
                    seen[yy, xx] = True
                    stack.append((yy, xx))
        out.append((len(xs), float(np.mean(xs)) + 0.5, float(np.mean(ys)) + 0.5))
    return out


def image_dots(img: Image.Image, xs: list[float], ys: list[float]) -> list[dict]:
    lab = classify_image(img)
    dots = []
    min_px = max(4, int(((xs[1] - xs[0]) * 0.012) ** 2))   # specks of anti-aliasing are not dots
    for r in range(len(ys) - 1):
        for c in range(len(xs) - 1):
            x0, x1, y0, y1 = int(xs[c]), int(xs[c + 1]), int(ys[r]), int(ys[r + 1])
            cell = lab[y0:y1, x0:x1]
            for i, j in enumerate(JOINTS):
                for n, bx, by in blobs(cell == i):
                    if n >= min_px:
                        dots.append({"joint": j, "x": x0 + bx, "y": y0 + by, "area": float(n)})
    return dots


# ---------------------------------------------------------------- cells and poses
def even(size: float, n: int) -> list[float]:
    return [size * k / n for k in range(n + 1)]


def read_sheet(path: Path, cols: int = 6, rows: int = 5) -> dict:
    if path.suffix.lower() == ".svg":
        dots, size, vl, hl = svg_dots(path.read_text(encoding="utf-8"))
        xs = vl if len(vl) == cols + 1 else even(size[0], cols)
        ys = hl if len(hl) == rows + 1 else even(size[1], rows)
        src, grid = "svg", "drawn" if (len(vl) == cols + 1 and len(hl) == rows + 1) else "even"
    else:
        img = Image.open(path)
        size = (float(img.width), float(img.height))
        gx, gy = grid_lines(img, cols, 0), grid_lines(img, rows, 1)
        xs, ys = gx or even(size[0], cols), gy or even(size[1], rows)
        dots = image_dots(img, xs, ys)
        src, grid = "image", "found" if (gx and gy) else "even"
    cells: list[dict[str, dict]] = [dict() for _ in range(cols * rows)]
    for d in dots:
        c = next((k for k in range(cols) if xs[k] <= d["x"] < xs[k + 1]), None)
        r = next((k for k in range(rows) if ys[k] <= d["y"] < ys[k + 1]), None)
        if c is None or r is None:
            continue
        cell = cells[r * cols + c]
        if d["joint"] not in cell or d["area"] > cell[d["joint"]]["area"]:   # the biggest blob of a colour
            cell[d["joint"]] = d
    return {"source": src, "grid": grid, "size": size, "xs": xs, "ys": ys, "cols": cols, "rows": rows, "cells": cells}


def poses_of(sheet: dict) -> dict:
    cols, ys, xs = sheet["cols"], sheet["ys"], sheet["xs"]
    heights, floors = [], []
    for k, cell in enumerate(sheet["cells"]):
        feet = [cell[j]["y"] for j in ("footL", "footR") if j in cell]
        if "head" in cell and feet:
            heights.append(max(feet) - cell["head"]["y"])
            floors.append(max(feet) - ys[k // cols])
    ref = float(np.median(heights)) if heights else 1.0
    floor = float(np.percentile(floors, 90)) if floors else None   # the floor line, from the cell top: most poses stand on it
    poses, missing = [], []
    for k, cell in enumerate(sheet["cells"]):
        miss = [j for j in JOINTS if j not in cell]
        pose: dict = {"n": k + 1, "cell": [k // cols, k % cols], "missing": miss}
        if "body" in cell:
            b = cell["body"]
            pose["joints"] = {j: [round((cell[j]["x"] - b["x"]) / ref, 4), round((b["y"] - cell[j]["y"]) / ref, 4)]
                              for j in JOINTS if j in cell}
        feet = [cell[j]["y"] for j in ("footL", "footR") if j in cell]
        if "head" in cell and feet:
            pose["h"] = round((max(feet) - cell["head"]["y"]) / ref, 4)
        if feet and floor is not None:
            pose["lift"] = round(max(0.0, (ys[k // cols] + floor) - max(feet)) / ref, 4)
        if "body" in cell and floor is not None:
            pose["bellyH"] = round(((ys[k // cols] + floor) - cell["body"]["y"]) / ref, 4)
        poses.append(pose)
        if miss:
            missing.append({"n": k + 1, "joints": miss})
    return {"source": sheet["source"], "grid": sheet["grid"], "refHeight": round(ref, 3),
            "floorFromCellTop": None if floor is None else round(floor, 3), "poses": poses, "missing": missing}


def overlay(sheet: dict, res: dict, out: Path, bg: Path | None = None) -> None:
    W, H = sheet["size"]
    scale = 1600.0 / max(W, H)
    if bg and bg.exists():
        im = Image.open(bg).convert("RGB")
        scale = im.width / W
    elif sheet["source"] == "image":
        im = Image.open(sheet["path"]).convert("RGB")
        scale = 1.0
    else:
        im = Image.new("RGB", (int(W * scale), int(H * scale)), "white")
    im = Image.blend(im, Image.new("RGB", im.size, "white"), 0.45)
    dr = ImageDraw.Draw(im)
    for x in sheet["xs"]:
        dr.line([(x * scale, 0), (x * scale, H * scale)], fill=(150, 150, 150), width=1)
    for y in sheet["ys"]:
        dr.line([(0, y * scale), (W * scale, y * scale)], fill=(150, 150, 150), width=1)
    cw = (sheet["xs"][1] - sheet["xs"][0]) * scale
    rad = max(5, cw * 0.035)
    for k, cell in enumerate(sheet["cells"]):
        for j, d in cell.items():
            x, y = d["x"] * scale, d["y"] * scale
            dr.ellipse([x - rad, y - rad, x + rad, y + rad], outline=RGB[j], width=3)
            dr.text((x + rad + 1, y - rad), LETTER[j], fill=(0, 0, 0))
        if "body" in cell:
            b = cell["body"]
            for j in ("head", "handL", "handR", "footL", "footR"):
                if j in cell:
                    dr.line([(b["x"] * scale, b["y"] * scale), (cell[j]["x"] * scale, cell[j]["y"] * scale)], fill=RGB[j], width=1)
        r, c = divmod(k, sheet["cols"])
        x0, y0 = sheet["xs"][c] * scale, sheet["ys"][r] * scale
        miss = res["poses"][k]["missing"]
        dr.text((x0 + 4, y0 + 4), f"{k + 1}" + (" MISSING " + ",".join(miss) if miss else ""), fill=(200, 0, 0) if miss else (0, 0, 0))
        if miss:
            x1, y1 = sheet["xs"][c + 1] * scale, sheet["ys"][r + 1] * scale
            dr.line([(x0, y0), (x1, y1)], fill=(220, 0, 0), width=3)
            dr.line([(x0, y1), (x1, y0)], fill=(220, 0, 0), width=3)
        if res["floorFromCellTop"] is not None:
            fy = (sheet["ys"][r] + res["floorFromCellTop"]) * scale
            dr.line([(x0 + 2, fy), (x0 + cw - 2, fy)], fill=(120, 120, 255), width=1)
    im.save(out)


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("sheet")
    ap.add_argument("--out")
    ap.add_argument("--overlay")
    ap.add_argument("--bg", help="a picture of the sheet to draw the overlay on (an SVG is not rendered)")
    ap.add_argument("--ts", help="also write the poses as a TypeScript module (export const SHEET), for the staging")
    ap.add_argument("--cols", type=int, default=6)
    ap.add_argument("--rows", type=int, default=5)
    a = ap.parse_args(argv)
    p = Path(a.sheet)
    sheet = read_sheet(p, a.cols, a.rows)
    sheet["path"] = str(p) if sheet["source"] == "image" else ""
    res = poses_of(sheet)
    res["sheet"] = p.stem
    out = Path(a.out) if a.out else p.with_name(p.stem + "_poses.json")
    out.write_text(json.dumps(res, indent=1))
    if a.ts:
        Path(a.ts).write_text("// GENERATED by tools/pose_dots.py from " + p.name + ": the joint dots of each drawn pose (belly-relative, "
                              "standing height 1, y up). Do not edit; re-run the tool.\n"
                              "import type {Sheet} from './posetrack';\nexport const SHEET: Sheet = " + json.dumps(res) + ";\n")
    ov = Path(a.overlay) if a.overlay else p.with_name(p.stem + "_overlay.png")
    bg = Path(a.bg) if a.bg else (p.with_name(p.stem + "_preview.png") if p.suffix.lower() == ".svg" else None)
    overlay(sheet, res, ov, bg)
    n_ok = sum(1 for q in res["poses"] if not q["missing"])
    print(f"{p.name}: {res['source']} grid {res['grid']}, {n_ok}/{len(res['poses'])} cells complete, "
          f"ref height {res['refHeight']}, missing: " + ("; ".join(f"cell {m['n']} {','.join(m['joints'])}" for m in res["missing"]) or "none"))
    print(f"  -> {out}  {ov}")
    return 0 if not res["missing"] else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
