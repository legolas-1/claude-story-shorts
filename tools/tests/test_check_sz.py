"""tools/check_sz.py (kit-docs 44 F, the picture-finish measures of the reference Shorts study): deep blue shade passes
and grey shade fails, a crushed frame fails its black point, a blown box is counted."""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import check_sz  # noqa: E402

LIT, SHADE = (0, 100, 0, 100), (100, 200, 0, 100)       # x0, x1, y0, y1


def frame(lit: tuple[int, int, int], shade: tuple[int, int, int]) -> np.ndarray:
    rgb = np.zeros((100, 200, 3), dtype=np.float64)
    rgb[:, :100], rgb[:, 100:] = lit, shade
    return rgb


def test_deep_blue_shade_passes_every_shade_target() -> None:
    got = check_sz.shade_over_lit(frame((230, 205, 150), (55, 85, 135)), LIT, SHADE)
    for name, key in (("shade_r", "r"), ("shade_g", "g"), ("shade_b", "b"), ("lit_over_shade", "lit_over_shade")):
        assert check_sz.verdict(name, got[key]) == "PASS", (name, got)


def test_grey_shade_only_a_third_darker_fails() -> None:
    got = check_sz.shade_over_lit(frame((230, 205, 150), (175, 156, 114)), LIT, SHADE)   # our look before the study
    assert check_sz.verdict("lit_over_shade", got["lit_over_shade"]) == "FAIL"
    assert check_sz.verdict("shade_r", got["r"]) == "FAIL"


def test_the_black_point_and_the_blown_share_are_measured() -> None:
    lum = np.full((400, 400), 120.0)
    lum[:40] = 0.0                                             # a tenth of the frame crushed to black
    assert check_sz.percentiles(lum)["p1"] == 0.0 and check_sz.verdict("p1", 0.0) == "FAIL"
    assert check_sz.verdict("p1", 12.0) == "PASS"
    assert 10.0 < check_sz.share_under(lum) < 12.0          # 40 of the 354 rows outside the caption band
    rgb = np.full((100, 100, 3), 120.0)
    rgb[:50, :50] = 255.0
    assert abs(check_sz.share_at(rgb, (0, 100, 0, 100), 250) - 25.0) < 0.01
