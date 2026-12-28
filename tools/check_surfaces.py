"""Surface check (2026-12-12, kit-docs 25: how surfaces and objects are drawn).

Three things a script can measure on blur-free stills (exp dof=0), two of them against a reference still of the same frame:

  SETINK      how much of the picture is ink line on the set. The frame as it is, against the same frame with the line
              only on things marked userData.inkHero (exp inkhero): a pixel the first is darker in by more than INK_STEP
              is a line on scenery. People draw their own line and story props are marked, so neither counts. The
              references draw no line on the set (kit-docs 17 line 157, 25 section 2).
  GROUNDMARK  how loud the ground's pattern is. In the band under the captions the slow light is taken out (a box blur
              of MARK_BLUR of the width) and each cell's spread of what is left (95th - 5th percentile of luminance,
              over the cell's mean) is measured; the picture's value is the median cell, so legs and wheels crossing
              the band do not decide it. It catches dense two-tone patterns (dark-gapped cobbles, polka dots).
  GROUNDRIM   how many small dark rings the ground has: ink-rimmed pebbles, hoof prints and clover leaves drawn as
              outlines, which GROUNDMARK cannot tell from a plank deck. In the same band (at half size) the pixels 20 %
              darker than their surroundings are grouped; a group 1-8 % of the width across that is mostly hollow with
              a light middle and dark on all four sides of it, standing alone (no other dark mark within 3 px of its box), is a ring. The value is rings
              per 100,000 pixels of band. Seams are long, nail dots are solid and paving joints touch their
              neighbours, so none of them counts.
  GROUNDED    how much of the lower picture is darkened by contact shade. The frame against the same frame without it
              (exp nocontact): a pixel darker by more than SHADE_STEP counts. A picture where nothing at all darkens
              (under GROUNDED_NONE) has no feet, hooves or wheels on visible ground - a close-up - and is skipped
              ("n/a"), so a set whose standing things have no shade at all in a wide shot must be caught on a still
              that also shows a person's feet.

    check_surfaces.py <stills dir> <hero-ink dir> <no-contact dir>   the three sets ./ricks surfaces renders (same file names)
    check_surfaces.py --ground <picture> ...                         GROUNDMARK and GROUNDRIM alone, on any pictures (reference frames)

Prints one line per picture and a summary; exits 1 when any picture fails a gate.
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

INK_STEP = 0.10        # luminance (0-1) the ink pass must take off a pixel to count as line
SETINK_MAX = 0.5       # % of the picture: 19 v2 road 1.7, village 4.5, night pass 0.9; with the set unlined 0.0
BAND_TOP = 0.78        # the ground band starts under the captions (they sit at 0.66-0.73 of the height)
MARK_BLUR = 0.03       # box blur radius as a share of the width: light pools and cast shadows are slower than this
CELLS_X, CELLS_Y = 8, 3
GROUNDMARK_MAX = 0.80  # reference decks 0.58-0.74 (seams and all); 19 v2 cobbles 1.13, gravel 0.67, snow 0.35; setts 0.50
SHADE_STEP = 0.08      # relative darkening that counts as shade
LOWER = 0.55           # GROUNDED looks at the picture below this height
GROUNDED_MIN = 1.5     # % of the lower picture: 19 v2 road 0.6 and pass 0.1 (horses, car: no shade), village 2.2 (people)
GROUNDED_NONE = 0.03   # under this nothing stands on visible ground (a close-up): not judged
RIM_DARK = 0.20        # a rim pixel is this much darker than the blurred picture round it
RIM_MIN, RIM_MAX = 5, 44   # a ring's size in half-size pixels (1-8 % of a 1080 wide picture)
RIM_NEAR = 0.25        # other dark marks within 3 px of the ring's box, as a share of the ring: more = paving, not a rim
GROUNDRIM_MAX = 3.0    # rings per 100k band pixels: 19 v2 gravel 32 and 38; 15 reference frames of 5 Shorts 0-1.8; the
                       # ink-free ground 0. Sparse or broken rims slip through (19 v2 snow prints 0.9, the reference Shorts' night
                       # pebbles 1.8): those stay a review rule


def lum(path: Path) -> np.ndarray:
    a = np.asarray(Image.open(path).convert("RGB"), dtype=np.float32) / 255.0
    return 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]


def ground_mark(path: Path) -> float:
    """median over the ground band's cells of (p95 - p5) / mean of the luminance with the slow light removed"""
    im = Image.open(path).convert("L")
    w, h = im.size
    soft = im.filter(ImageFilter.BoxBlur(max(2, round(MARK_BLUR * w))))
    full, slow = np.asarray(im, dtype=np.float32) / 255.0, np.asarray(soft, dtype=np.float32) / 255.0
    y0 = round(BAND_TOP * h)
    high, base = (full - slow)[y0:], slow[y0:]
    ch, cw = high.shape[0] // CELLS_Y, w // CELLS_X
    vals = []
    for j in range(CELLS_Y):
        for i in range(CELLS_X):
            cell = high[j * ch:(j + 1) * ch, i * cw:(i + 1) * cw]
            mean = float(base[j * ch:(j + 1) * ch, i * cw:(i + 1) * cw].mean())
            p5, p95 = np.percentile(cell, [5, 95])
            vals.append(float(p95 - p5) / max(mean, 0.04))
    return float(np.median(vals))


def ground_rim(path: Path) -> float:
    """small hollow dark rings per 100,000 pixels of the ground band (half size)"""
    im = Image.open(path).convert("L")
    if im.size[0] != 1080:
        im = im.resize((1080, round(im.size[1] * 1080 / im.size[0])), Image.LANCZOS)
    w, h = im.size
    y0 = round(BAND_TOP * h)
    im = im.crop((0, y0, w, h)).resize((w // 2, (h - y0) // 2), Image.BOX)
    full = np.asarray(im, dtype=np.float32) / 255.0
    slow = np.asarray(im.filter(ImageFilter.BoxBlur(8)), dtype=np.float32) / 255.0
    mask = full < slow * (1 - RIM_DARK)
    hh, ww = mask.shape
    seen = np.zeros((hh, ww), bool)
    rings = 0
    for sy, sx in zip(*np.nonzero(mask)):
        if seen[sy, sx]:
            continue
        seen[sy, sx] = True
        stack, ys, xs = [(sy, sx)], [sy], [sx]
        while stack:
            y, x = stack.pop()
            for yy in (y - 1, y, y + 1):
                for xx in (x - 1, x, x + 1):
                    if 0 <= yy < hh and 0 <= xx < ww and mask[yy, xx] and not seen[yy, xx]:
                        seen[yy, xx] = True
                        stack.append((yy, xx))
                        ys.append(yy)
                        xs.append(xx)
        bw, bh = max(xs) - min(xs) + 1, max(ys) - min(ys) + 1
        cy, cx = (max(ys) + min(ys)) // 2, (max(xs) + min(xs)) // 2
        hollow = len(ys) >= 6 and len(ys) / (bw * bh) < 0.6 and not mask[cy, cx]
        # closed: dark above, below, left and right of the middle (a grass tuft drawn as a V is open at the top)
        hollow = hollow and bool(mask[min(ys):cy, cx].any() and mask[cy + 1:max(ys) + 1, cx].any()
                                 and mask[cy, min(xs):cx].any() and mask[cy, cx + 1:max(xs) + 1].any())
        if hollow and RIM_MIN <= bw <= RIM_MAX and RIM_MIN - 1 <= bh <= RIM_MAX:
            # a rim stands alone on a plain field; a paving joint has other joints right beside it
            y0, y1, x0, x1 = max(0, min(ys) - 3), min(hh, max(ys) + 4), max(0, min(xs) - 3), min(ww, max(xs) + 4)
            around = int(mask[y0:y1, x0:x1].sum()) - len(ys)
            if around <= RIM_NEAR * len(ys):
                rings += 1
    return rings / (hh * ww) * 1e5


def set_ink(base: Path, hero: Path) -> float:
    return float(((lum(hero) - lum(base)) > INK_STEP).mean() * 100)


def grounded(base: Path, nocontact: Path) -> float:
    a, b = lum(base), lum(nocontact)
    y0 = round(LOWER * a.shape[0])
    return float((((b - a) / np.maximum(b, 0.02)) > SHADE_STEP)[y0:].mean() * 100)


def main(argv: list[str]) -> int:
    if len(argv) >= 2 and argv[0] == "--ground":
        for p in argv[1:]:
            print(f"{Path(p).name:28s} GROUNDMARK {ground_mark(Path(p)):.2f}   GROUNDRIM {ground_rim(Path(p)):5.1f}")
        return 0
    if len(argv) != 3:
        print(__doc__)
        return 2
    stills, hero, nocon = (Path(a) for a in argv)
    names = sorted(p.name for p in stills.glob("f*.jpg"))
    if not names:
        print(f"no stills in {stills}")
        return 2
    bad = 0
    for n in names:
        if not (hero / n).exists() or not (nocon / n).exists():
            print(f"{n}: missing in {hero} or {nocon}")
            return 2
        ink, mark, shade = set_ink(stills / n, hero / n), ground_mark(stills / n), grounded(stills / n, nocon / n)
        rim = ground_rim(stills / n)
        close = shade < GROUNDED_NONE
        fails = [k for k, hit in (("SETINK", ink > SETINK_MAX), ("GROUNDMARK", mark > GROUNDMARK_MAX), ("GROUNDRIM", rim > GROUNDRIM_MAX),
                                  ("GROUNDED", not close and shade < GROUNDED_MIN)) if hit]
        bad += bool(fails)
        shade_txt = "  n/a  " if close else f"{shade:5.1f} %"
        print(f"{n:14s} set ink {ink:4.1f} %   ground mark {mark:.2f}   ground rims {rim:5.1f}   contact shade {shade_txt}   {' '.join(fails) or 'ok'}")
    print(f"SURFACES: {'FAIL' if bad else 'PASS'}  {bad} of {len(names)} pictures fail (set ink <= {SETINK_MAX} %, "
          f"ground mark <= {GROUNDMARK_MAX}, ground rims <= {GROUNDRIM_MAX}, contact shade >= {GROUNDED_MIN} % or none in view)")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
