"""tools/check_blank.py: a flat frame with only a caption fails, a busy frame passes"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from check_blank import H, MIN_SHARE, W, score  # noqa: E402


def test_flat_frame_with_caption_band_is_blank() -> None:
    g = np.full((H, W), 190.0)
    g[int(H * 0.68):int(H * 0.74), 40:140] = np.tile([255.0, 20.0], 50)   # caption-like stripes in one band
    assert score(g) < MIN_SHARE


def test_detailed_frame_passes() -> None:
    rng = np.random.default_rng(1)
    g = rng.uniform(0, 255, (H, W))
    assert score(g) > 0.9
