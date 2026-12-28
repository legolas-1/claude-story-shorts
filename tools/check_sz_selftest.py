"""Self-test of the SZ switch's composite (tools/blender_set_kit/bsk/composite.py, config.py) and of check_sz.py's
measures, on small pictures made here with Pillow: no render, no Blender, no browser.

    .venv/bin/python -I tools/check_sz_selftest.py          (or pytest tools/check_sz_selftest.py)

Prints one line per test and "SELFTEST: PASS" / "SELFTEST: FAIL n"; exit 1 on a failure.
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import tempfile
import traceback

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "blender_set_kit"))

import check_sz  # noqa: E402
from bsk import composite, config  # noqa: E402

W, H = 216, 384                      # a 9:16 picture, small
# the order's own tests run on the study's plain values (black point 14, no lift of any kind, the sharpen as Pillow
# gives it); the dark-safe contrast, the two lifts and the sharpen's kept darks have their own tests below
SZ_VALUES = {**config.SET_DEFAULTS["composite"], **config.SET_DEFAULTS["composite_sz"],
             "black": 14, "lift": 0, "people_lift": 0, "sharpen": [1.0, 100, 0], "sharpen_keep": None}


def args(tmp: str, **over) -> argparse.Namespace:
    base = {"set_dir": os.path.join(tmp, "bg"), "layer_dir": "", "out_dir": os.path.join(tmp, "out"), "layer_name": "element-%d.png",
            "size": (W, H), "sub": 0, "captions": "", "captions_name": "element-%d.png"}
    for d in ("bg", "out", "layer", "caps"):
        os.makedirs(os.path.join(tmp, d), exist_ok=True)
    return argparse.Namespace(**{**base, **over})


def save_set(tmp: str, fr: int, im: Image.Image) -> None:
    im.save(os.path.join(tmp, "bg", f"f{fr:05d}.jpg"), quality=100, subsampling=0)


def flat(colour: tuple[int, int, int]) -> Image.Image:
    return Image.new("RGB", (W, H), colour)


def px(im: Image.Image) -> np.ndarray:
    return np.asarray(im.convert("RGB"), np.float32)


def values(**over) -> dict:
    return {**SZ_VALUES, **over}


# ---------------------------------------------------------------- config
def make_set(tmp: str, extra: dict | None = None, frames: int = 2) -> str:
    folder = os.path.join(tmp, "set")
    os.makedirs(os.path.join(folder, "data"), exist_ok=True)
    with open(os.path.join(folder, "set.json"), "w") as f:
        json.dump({"video": "v", "blend": "v.blend", **(extra or {})}, f)
    with open(os.path.join(folder, "places.json"), "w") as f:
        json.dump({"default": "day", "places": {"day": {}}}, f)
    take = {"total": frames, "frames": [{"f": i, "shot": "a", "cam": {"blur": 9.0}} for i in range(frames)]}
    with open(os.path.join(folder, "data", "take.json"), "w") as f:
        json.dump(take, f)
    return folder


def test_config_switch_off_is_the_set_as_it_was() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        folder = make_set(tmp, {"look_over": {"amb_val": 1.1}, "look_sz": {"amb_val": 0.8}, "composite_sz": {"bloom": 0.3}})
        off = config.load_set(folder, sz=False)
        assert off["sz"] is False
        assert off["look_over"] == {"amb_val": 1.1}
        assert off["composite"] == config.SET_DEFAULTS["composite"]
        assert off["blend_file"] == "v.blend"


def test_config_switch_on_lays_the_sz_values_over() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        folder = make_set(tmp, {"look_over": {"amb_val": 1.1, "amb_sat": 0.6}, "look_sz": {"amb_val": 0.8}, "composite_sz": {"bloom": 0.3}})
        on = config.load_set(folder, sz=True)
        assert on["sz"] is True
        assert on["look_over"] == {"amb_val": 0.8, "amb_sat": 0.6}
        assert on["composite"]["bloom"] == 0.3 and on["composite"]["black"] == 0 and on["composite"]["sat"] == 1.0
        assert on["composite"]["lift"] == 0 and on["composite"]["people_lift"] == 5 and on["composite"]["sharpen_keep"] == [12, 48]
        assert on["composite"]["contrast"] == 1.04          # the set's own contrast stays


def test_config_kept_before_files_are_used_only_with_the_switch_off() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        folder = make_set(tmp)
        assert config.take_file(folder, sz=False).endswith("take.json")        # no kept copy: the one file
        for name in ("v.sz0.blend", os.path.join("data", "take.sz0.json")):
            with open(os.path.join(folder, name), "w") as f:
                f.write('{"total": 1, "frames": [{"f": 0, "cam": {}}]}')
        assert config.take_file(folder, sz=False).endswith("take.sz0.json")
        assert config.take_file(folder, sz=True).endswith("take.json")
        assert config.load_set(folder, sz=False)["blend_file"] == "v.sz0.blend"
        assert config.load_set(folder, sz=True)["blend_file"] == "v.blend"
        assert config.load_take(folder, sz=False)["total"] == 1 and config.load_take(folder, sz=True)["total"] == 2


def test_the_switch_is_off_unless_the_story_or_the_environment_asks() -> None:
    """kit rule since the port (2026-12-27): an older video renders as it did; a story opts in with a line in look.ts"""
    keep = {k: os.environ.get(k) for k in ("SZ", "REMOTION_SZ")}
    videos, flag = config.VIDEOS, config.SZ_ON
    with tempfile.TemporaryDirectory() as tmp:
        try:
            config.VIDEOS = tmp
            for name, text in (("old", "export const TOD = [[0, 'day']];\n"), ("new", "export const SZ = true;\n"),
                               ("typed", "export const SZ: boolean = true;\n"), ("no", "export const SZ = false;\n"),
                               ("comment", "// export const SZ = true;\n")):
                os.makedirs(os.path.join(tmp, name))
                with open(os.path.join(tmp, name, "look.ts"), "w") as fh:
                    fh.write(text)
            os.environ.pop("SZ", None)
            got = {n: config.story_sz(n) for n in ("old", "new", "typed", "no", "comment", "missing")}
            assert got == {"old": False, "new": True, "typed": True, "no": False, "comment": False, "missing": False}, got
            os.environ["SZ"] = "0"
            assert config.story_sz("new") is False                     # the environment wins: a "before" render
            os.environ["SZ"] = "1"
            assert config.story_sz("old") is True
            os.environ.pop("SZ", None)
            folder = make_set(tmp, {"video": "new", "look_sz": {"amb_val": 0.8}})
            on = config.load_set(folder)                               # no sz given: the video's own switch
            assert on["sz"] is True and on["look_over"] == {"amb_val": 0.8}
            assert os.environ["SZ"] == "1" and os.environ["REMOTION_SZ"] == "1" and config.SZ_ON is True   # handed on
            folder = make_set(os.path.join(tmp, "b"), {"video": "old", "look_sz": {"amb_val": 0.8}})
            off = config.load_set(folder)      # a second video in one process: the first one's answer is not its override
            assert off["sz"] is False and off["look_over"] == {} and os.environ["SZ"] == "0"
        finally:
            config.VIDEOS, config.SZ_ON = videos, flag
            config._USER_SZ.clear()
            for k, v in keep.items():
                if v is None:
                    os.environ.pop(k, None)
                else:
                    os.environ[k] = v


# ---------------------------------------------------------------- the composite's pieces
def test_black_point_formula() -> None:
    v = composite.black_point(np.array([0.0, 14.0, 134.5, 255.0], np.float32), 14.0)
    assert np.allclose(v, [0.0, 0.0, 127.5, 255.0], atol=1e-3)


def test_vignette_formula() -> None:
    m = composite.vignette_mask(1080, 1920, 0.34, 0.5)[..., 0]
    half_diag = 0.5 * (1080 ** 2 + 1920 ** 2) ** 0.5
    assert abs(m[960, 540] - 1.0) < 1e-6
    assert abs(m[960, 1079] - 1.0) < 1e-6                                  # edge middle: r 0.49, under 0.5
    assert abs(m[0, 0] - (1 - 0.34 * (np.hypot(539.5, 959.5) / half_diag - 0.5))) < 1e-5
    assert 0.829 < m[0, 0] < 0.832                                         # 0.83 at the corners
    assert abs(m[0, 540] - (1 - 0.34 * (959.5 / half_diag - 0.5))) < 1e-4  # top middle 0.874
    assert m.min() >= 0.829 and m.max() <= 1.0


def test_people_mean_is_premultiplied() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        paths = []
        for j in range(4):                                  # an opaque red square on 2 of 4 pictures, clear elsewhere
            im = Image.new("RGBA", (W, H), (0, 255, 0, 0))  # the clear pixels hold green: it must not leak in
            if j < 2:
                ImageDraw.Draw(im).rectangle([50, 50, 99, 99], fill=(255, 0, 0, 255))
            p = os.path.join(tmp, f"element-{j}.png")
            im.save(p)
            paths.append(p)
        pm, alpha = composite.people_mean(paths, (W, H))
        assert np.allclose(pm[70, 70], [127.5, 0, 0], atol=0.01) and abs(alpha[70, 70, 0] - 0.5) < 1e-4
        assert np.allclose(pm[10, 10], [0, 0, 0]) and alpha[10, 10, 0] == 0
        out = pm + np.full((H, W, 3), [0, 0, 200], np.float32) * (1 - alpha)
        assert np.allclose(out[70, 70], [127.5, 0, 100], atol=0.01)       # half red over blue, no green fringe


def test_picture_path_finds_any_zero_padding() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        for name in ("element-08.png", "element-9.png", "element-0010.png", "other-11.png"):
            with open(os.path.join(tmp, name), "w") as f:
                f.write("x")
        assert composite.picture_path(tmp, "element-%02d.png", 8).endswith("element-08.png")
        assert composite.picture_path(tmp, "element-%02d.png", 9).endswith("element-9.png")
        assert composite.picture_path(tmp, "element-%d.png", 10).endswith("element-0010.png")
        assert composite.picture_path(tmp, "element-%02d.png", 11).endswith("element-11.png")   # not there: the plain name
        assert not os.path.exists(composite.picture_path(tmp, "element-%02d.png", 11))


def test_missing_sub_frame_stops() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        try:
            composite.people_mean([os.path.join(tmp, "element-0.png")], (W, H))
        except SystemExit as err:
            assert "missing layer frame" in str(err)
        else:
            raise AssertionError("a missing sub-frame picture must stop the composite")


# ---------------------------------------------------------------- the whole order
def test_set_alone_black_point_contrast_vignette() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        a = args(tmp)
        save_set(tmp, 0, flat((134, 134, 134)))
        out = px(composite.picture_sz(0, a, values(bloom=0, sharpen=[1.0, 0, 0]), False))
        # (134 - 14) x 255 / 241 = 126.97; contrast 1.04 about 128 leaves 127 where it is; centre mask 1
        assert np.allclose(out[H // 2, W // 2], 127, atol=1)
        corner = 127 * (1 - 0.34 * 0.5)
        assert np.allclose(out[0, 0], corner, atol=1.5)


def test_contrast_has_a_fixed_pivot_and_leaves_the_darks_alone() -> None:
    grey = np.array([[[8.0] * 3, [12.0] * 3, [36.0] * 3, [128.0] * 3, [228.0] * 3]], np.float32)
    out = composite.contrast_sz(grey, 1.04, 128, (12, 60))[0, :, 0]
    assert out[0] == 8 and out[1] == 12                       # under the toe: untouched
    assert 34.0 < out[2] < 36.0                               # in the toe: part of 36 - 3.68
    assert out[3] == 128 and abs(out[4] - 232.0) < 1e-3       # the pivot stays, 228 + 0.04 x 100
    assert composite.contrast_sz(grey, 1.0, 128, (12, 60)) is grey


def test_lift_raises_black_and_keeps_white() -> None:
    out = composite.lift_sz(np.array([0.0, 10.7, 255.0], np.float32), 2.0)
    assert abs(out[0] - 2.0) < 1e-4 and abs(out[1] - 12.616) < 1e-2 and abs(out[2] - 255.0) < 1e-3


def test_sharpen_keeps_the_darks_and_still_rings_on_the_bright_side() -> None:
    im = Image.new("RGB", (W, H), (10, 10, 10))
    ImageDraw.Draw(im).rectangle([W // 2, 0, W, H], fill=(180, 180, 180))          # a dark field against a light one
    ImageDraw.Draw(im).rectangle([0, H // 2, W // 2 - 1, H], fill=(100, 100, 100))  # and a mid grey against it lower down
    plain = px(composite.sharpen_sz(im, [1.0, 85, 0], None))[..., 0]
    kept = px(composite.sharpen_sz(im, [1.0, 85, 0], (12, 48)))[..., 0]
    edge = W // 2
    assert plain[50, edge - 4:edge].min() < 5                 # Pillow alone pushes the dark side under its level
    assert kept[50, edge - 4:edge].min() == 10                # kept: luma 10 is under 12, nothing is taken away
    assert kept[50, edge:edge + 4].max() > 190 and np.array_equal(kept[50, edge:], plain[50, edge:])   # the bright side rings
    assert kept[300, edge - 4:edge].min() < 97                # a mid grey (over 48) undershoots as before
    assert np.array_equal(kept[300], plain[300])


def test_the_composite_with_the_set_values_keeps_a_dark_frame_level() -> None:
    """the kit's own values: a frame at luma 14 next to a light field comes out at 14 + the lift, not lower"""
    with tempfile.TemporaryDirectory() as tmp:
        a = args(tmp)
        bg = flat((14, 14, 14))
        ImageDraw.Draw(bg).rectangle([W // 2, 0, W, H], fill=(200, 200, 200))
        save_set(tmp, 0, bg)
        k = dict(config.SET_DEFAULTS["composite"], **config.SET_DEFAULTS["composite_sz"])
        out = px(composite.picture_sz(0, a, {**k, "vignette": 0}, False))[..., 0]
        want = k["lift"] + 14 * (255 - k["lift"]) / 255
        assert abs(out[H // 2, 20] - want) < 1.01
        assert out[H // 2, W // 2 - 6:W // 2].min() >= want - 1.5    # no undershoot next to the edge (JPEG ripple aside)
        assert out[H // 2, W // 2:W // 2 + 4].max() > 208            # the light side still rings


def test_people_lift_raises_the_ink_and_leaves_the_set() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        a = args(tmp, layer_dir=os.path.join(tmp, "layer"))
        save_set(tmp, 0, flat((10, 10, 10)))
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        d.rectangle([20, 20, 80, 80], fill=(0, 0, 0, 255))            # ink
        d.rectangle([100, 20, 160, 80], fill=(255, 255, 255, 255))    # a face
        d.rectangle([20, 120, 80, 180], fill=(0, 0, 0, 128))          # half-clear ink over the set
        layer.save(os.path.join(tmp, "layer", "element-0.png"))
        k = values(bloom=0, black=0, vignette=0, contrast=1.0, sharpen=[1.0, 0, 0], people_lift=5)
        out = px(composite.picture_sz(0, a, k, False))[..., 0]
        assert abs(out[50, 50] - 5) <= 1 and abs(out[50, 130] - 255) <= 1          # black up by 5, white stays
        assert abs(out[300, 100] - 10) <= 1                                         # the set alone: untouched
        assert abs(out[150, 50] - (5 * 128 / 255 + 10 * 127 / 255)) <= 1.2          # by its alpha where half clear
        plain = px(composite.picture_sz(0, a, {**k, "people_lift": 0}, False))[..., 0]
        assert abs(plain[50, 50]) <= 1


def test_saturation_is_left_alone_with_the_switch_on() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        a = args(tmp)
        save_set(tmp, 0, flat((200, 120, 60)))
        out = px(composite.picture_sz(0, a, values(bloom=0, black=0, vignette=0, contrast=1.0, sharpen=[1.0, 0, 0]), False))
        assert np.allclose(out[H // 2, W // 2], [200, 120, 60], atol=1.5)


def people_pictures(tmp: str, fr: int, k: int, box: tuple[int, int, int, int], colour: tuple[int, int, int], shift: int = 0) -> None:
    for j in range(k):
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(im).rectangle([box[0] + j * shift, box[1], box[2] + j * shift, box[3]], fill=(*colour, 255))
        im.save(os.path.join(tmp, "layer", f"element-{fr * k + j}.png"))


def test_vignette_sits_under_the_people() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        a = args(tmp, layer_dir=os.path.join(tmp, "layer"), sub=4)
        save_set(tmp, 1, flat((134, 134, 134)))
        people_pictures(tmp, 1, 4, (0, 0, 30, 30), (240, 240, 240))       # a pale card in the top-left corner
        out = px(composite.picture_sz(1, a, values(bloom=0, sharpen=[1.0, 0, 0]), False))
        assert np.allclose(out[5, 5], 240, atol=0.6)                       # the user is not darkened
        assert out[5, W - 5, 0] < 127 * 0.86                               # the set in the other corner is


def test_sub_frames_blur_a_moving_thing_and_keep_a_still_one() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        a = args(tmp, layer_dir=os.path.join(tmp, "layer"), sub=4)
        save_set(tmp, 0, flat((14, 14, 14)))
        people_pictures(tmp, 0, 4, (40, 100, 79, 139), (200, 200, 200), shift=10)   # moves 10 px a picture
        out = px(composite.picture_sz(0, a, values(bloom=0, vignette=0, sharpen=[1.0, 0, 0]), False))
        row = out[120, :, 0]
        assert np.allclose(row[75], 200, atol=1) and np.allclose(row[45], 50, atol=1) and np.allclose(row[55], 100, atol=1)
        assert np.allclose(row[85], 150, atol=1) and np.allclose(row[105], 50, atol=1) and row[125] < 1


def test_sharpen_rings_the_picture_and_not_the_caption() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        a = args(tmp, captions=os.path.join(tmp, "caps"))
        bg = flat((60, 60, 60))
        ImageDraw.Draw(bg).rectangle([W // 2, 0, W, H], fill=(180, 180, 180))      # a hard edge at x = 108
        save_set(tmp, 0, bg)
        cap = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(cap)
        d.rectangle([40, 300, 107, 340], fill=(100, 100, 100, 255))                # a caption with its own hard edge
        d.rectangle([108, 300, 170, 340], fill=(252, 252, 252, 255))
        cap.save(os.path.join(tmp, "caps", "element-0.png"))
        k = values(bloom=0, black=0, vignette=0, contrast=1.0)
        out = px(composite.picture_sz(0, a, k, False))[..., 0]
        soft = px(composite.picture_sz(0, a, {**k, "sharpen": [1.0, 0, 0]}, False))[..., 0]
        assert out[100, 108:112].max() > 185 and out[100, 104:108].min() < 55      # overshoot and undershoot at the edge
        assert np.allclose(soft[100, 110], 180, atol=1.5) and np.allclose(out[100, 150], 180, atol=1.5)
        assert np.array_equal(out[310:330, 40:108], np.full((20, 68), 100.0))      # the caption is exactly its own picture
        assert np.array_equal(out[310:330, 108:171], np.full((20, 63), 252.0))


def test_bloom_gives_pure_white_a_halo_and_leaves_a_face_alone() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        a = args(tmp, layer_dir=os.path.join(tmp, "layer"), sub=1)
        save_set(tmp, 0, flat((80, 80, 80)))
        save_set(tmp, 1, flat((80, 80, 80)))
        people_pictures(tmp, 0, 1, (80, 150, 139, 209), (255, 255, 255))           # a pure white effect
        people_pictures(tmp, 1, 1, (80, 150, 139, 209), (250, 250, 250))           # a face at luma 250
        k = values(black=0, vignette=0, contrast=1.0, sharpen=[1.0, 0, 0], bloom_at="all")
        star, face = (px(composite.picture_sz(f, a, k, False))[..., 0] for f in (0, 1))
        assert star[180, 140] > 80 + 10 and star[180, 142] > 80 + 4                 # a glow just outside the white
        assert star[180, 139 + 25] <= 81                                            # gone 25 px out (at this small size)
        assert np.allclose(face[180, 142], 80, atol=0.6) and np.allclose(face[180, 110], 250, atol=0.6)
        on_set = px(composite.picture_sz(0, a, {**k, "bloom_at": "set"}, False))[..., 0]
        assert np.allclose(on_set[180, 142], 80, atol=0.6)                          # "set": the people's white does not glow


def test_bloom_is_read_before_the_vignette() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        a = args(tmp)
        bg = flat((80, 80, 80))
        ImageDraw.Draw(bg).ellipse([0, 0, 40, 40], fill=(255, 255, 255))            # a sun in the corner
        save_set(tmp, 0, bg)
        k = values(black=0, contrast=1.0, sharpen=[1.0, 0, 0])
        with_glow = px(composite.picture_sz(0, a, k, False))[..., 0]
        without = px(composite.picture_sz(0, a, {**k, "bloom": 0}, False))[..., 0]
        assert without[8, 8] < 255 * 0.86                                            # the vignette dims the corner sun
        assert with_glow[20, 43] > without[20, 43] + 5                              # and it still glows


def test_the_take_blur_is_ignored() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        folder = make_set(tmp, {"composite_sz": {"bloom": 0, "black": 0, "vignette": 0, "sharpen": [1.0, 0, 0]}, "composite": {"contrast": 1.0}})
        a = args(tmp)
        bg = flat((60, 60, 60))
        ImageDraw.Draw(bg).rectangle([W // 2, 0, W, H], fill=(180, 180, 180))
        save_set(tmp, 0, bg)
        env = {**os.environ, "SZ": "1"}
        code = ("import sys; sys.path.insert(0, sys.argv[1]); from bsk.composite import main; main(sys.argv[2], sys.argv[3:])")
        cmd = [sys.executable, "-I", "-c", code, os.path.join(HERE, "blender_set_kit"), folder, a.set_dir, "", a.out_dir,
               "--frames", "0", "--size", f"{W}x{H}", "--jobs", "1"]
        r = subprocess.run(cmd, env=env, capture_output=True, text=True)
        assert r.returncode == 0, r.stderr
        out = px(Image.open(os.path.join(a.out_dir, "f00000.jpg")))[..., 0]
        assert out[100, 107] < 70 and out[100, 108] > 170                           # the take says blur 9: still a hard edge
        off = subprocess.run(cmd, env={**os.environ, "SZ": "0"}, capture_output=True, text=True)
        assert off.returncode == 0, off.stderr
        old = px(Image.open(os.path.join(a.out_dir, "f00000.jpg")))[..., 0]
        assert 80 < old[100, 107] < 160                                             # SZ=0: the old whip blur is back
        bad = subprocess.run([*cmd, "--sub", "4"], env={**os.environ, "SZ": "0"}, capture_output=True, text=True)
        assert bad.returncode != 0 and "SZ" in bad.stderr


def test_main_with_sub_frames_and_captions_writes_the_frames() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        folder = make_set(tmp)
        a = args(tmp)
        for f in (0, 1):
            save_set(tmp, f, flat((134, 134, 134)))
            people_pictures(tmp, f, 2, (40, 100, 79, 139), (200, 30, 30))
            Image.new("RGBA", (W, H), (0, 0, 0, 0)).save(os.path.join(tmp, "caps", f"element-{f:04d}.png"))
        code = ("import sys; sys.path.insert(0, sys.argv[1]); from bsk.composite import main; main(sys.argv[2], sys.argv[3:])")
        cmd = [sys.executable, "-I", "-c", code, os.path.join(HERE, "blender_set_kit"), folder, a.set_dir, os.path.join(tmp, "layer"), a.out_dir,
               "--frames", "0,1", "--size", f"{W}x{H}", "--layer-name", "element-%d.png", "--sub", "2",
               "--captions", os.path.join(tmp, "caps"), "--captions-name", "element-%04d.png"]
        r = subprocess.run(cmd, env={**os.environ, "SZ": "1"}, capture_output=True, text=True)
        assert r.returncode == 0, r.stderr
        assert "2 sub-frames" in r.stdout
        assert sorted(os.listdir(a.out_dir)) == ["f00000.jpg", "f00001.jpg"]
        os.remove(os.path.join(tmp, "caps", "element-0001.png"))
        r = subprocess.run([*cmd, "--jobs", "1"], env={**os.environ, "SZ": "1"}, capture_output=True, text=True)
        assert r.returncode != 0 and "missing captions frame" in r.stderr


def test_the_set_folder_shim_composites_with_workers() -> None:
    """the shim runs main() at import: workers must not import it again (a process pool hung here)"""
    with tempfile.TemporaryDirectory() as tmp:
        root = os.path.join(tmp, "ricks")
        os.makedirs(os.path.join(root, "tools"))
        os.symlink(os.path.join(HERE, "blender_set_kit"), os.path.join(root, "tools", "blender_set_kit"))
        os.makedirs(os.path.join(root, "sets"))
        folder = make_set(os.path.join(root, "sets"), frames=6)             # .../sets/set
        with open(os.path.join(HERE, "blender_set_kit", "templates", "composite.py")) as f:
            shim = f.read()
        with open(os.path.join(folder, "composite.py"), "w") as f:
            f.write(shim)
        a = args(tmp)
        for fr in range(6):
            save_set(tmp, fr, flat((134, 134, 134)))
        cmd = [sys.executable, "-I", os.path.join(folder, "composite.py"), a.set_dir, "", a.out_dir, "--size", f"{W}x{H}", "--jobs", "3"]
        r = subprocess.run(cmd, env={**os.environ, "SZ": "1"}, capture_output=True, text=True, timeout=120)
        assert r.returncode == 0, r.stderr
        assert len(os.listdir(a.out_dir)) == 6


# ---------------------------------------------------------------- check_sz.py's measures
def test_measure_black_point_and_grain() -> None:
    rgb = np.full((1920, 1080, 3), 100, np.float32)
    rgb[:192] = 10                                                                  # 10 % of the rows at luma 10
    lum = check_sz.luma(rgb)
    p = check_sz.percentiles(lum)
    assert abs(p["p1"] - 10) < 0.01 and abs(p["p50"] - 100) < 0.01
    assert check_sz.flat12(lum) < 1e-3
    dark = np.full((1920, 1080), 100.0, np.float32)
    dark[:192] = 5.0                                          # 192 of the 1700 rows outside the captions' band
    assert abs(check_sz.share_under(dark) - 100 * 192 / 1700) < 0.01
    assert check_sz.share_under(np.full((1920, 1080), 12.0, np.float32)) == 0.0     # 12 itself is not under 12
    noisy = lum + np.random.default_rng(1).normal(0, 2.0, lum.shape).astype(np.float32)
    assert 1.5 < check_sz.flat12(noisy) < 2.2


def edge_picture(sharpen: int) -> np.ndarray:
    im = Image.new("L", (400, 200), 60)
    ImageDraw.Draw(im).rectangle([200, 0, 400, 200], fill=200)
    im = im.filter(ImageFilter.GaussianBlur(0.6))                                    # a rendered edge is 1-2 px wide
    if sharpen:
        im = im.filter(ImageFilter.UnsharpMask(radius=1.0, percent=sharpen, threshold=0))
    return np.asarray(im, np.float32)


def test_measure_ring_sees_the_sharpen() -> None:
    plain, sharp = check_sz.ring(edge_picture(0)), check_sz.ring(edge_picture(100))
    assert plain["edges"] == 100 and sharp["edges"] == 100                           # one edge on every second row
    assert plain["over_median"] < 1.0
    assert 4.0 < sharp["over_median"] < 30.0 and sharp["under_median"] > 4.0
    assert check_sz.ring(edge_picture(150))["over_median"] > sharp["over_median"]


def test_mp4_frames_are_read_exactly() -> None:
    """a grey of 14 and of 128 come back from an H.264 file (TV range, as render.sh encodes) as 14 and 128"""
    import shutil
    import subprocess
    if not shutil.which("ffmpeg"):
        return
    with tempfile.TemporaryDirectory() as tmp:
        rgb = np.full((384, 216, 3), 128, np.uint8)
        rgb[:192] = 14
        Image.fromarray(rgb).save(os.path.join(tmp, "f00000.jpg"), quality=100, subsampling=0)
        mp4 = os.path.join(tmp, "v.mp4")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", "30", "-i", os.path.join(tmp, "f%05d.jpg"), "-vf",
                        "scale=in_range=pc:out_range=tv", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-color_range", "tv",
                        "-crf", "14", mp4], check=True)
        (_, got), = check_sz.pictures(mp4, [0], tmp)
        assert abs(float(got[40:150].mean()) - 14) < 0.6 and abs(float(got[230:340].mean()) - 128) < 0.6


def test_measure_caption_white() -> None:
    rgb = np.full((1920, 1080, 3), 90, np.float32)
    rgb[1300:1400, 150:900] = 252
    c = check_sz.caption_white(rgb, (120, 960), (1240, 1460))
    assert c["bands"] >= 6 and c["low"] == 252 and c["high"] == 252
    rgb[1300:1400, 150:400] = 245                                                    # a vignette over the caption's end
    c = check_sz.caption_white(rgb, (120, 960), (1240, 1460))
    assert c["low"] < 251


def test_measure_shade_over_lit() -> None:
    rgb = np.zeros((200, 200, 3), np.float32)
    rgb[:, :100] = (200, 180, 140)
    rgb[:, 100:] = (50, 72, 119)
    s = check_sz.shade_over_lit(rgb, (10, 90, 10, 190), (110, 190, 10, 190))
    assert abs(s["r"] - 0.25) < 1e-3 and abs(s["g"] - 0.4) < 1e-3 and abs(s["b"] - 0.85) < 1e-3
    assert 2.0 < s["lit_over_shade"] < 3.0


def test_measure_sun_fall_off() -> None:
    y, x = np.mgrid[0:600, 0:600]
    d = np.hypot(x - 300, y - 250)
    lum = 150 + 105 * np.exp(-(d / 45.0) ** 2)                                       # a glow of about 80 px on sky 150
    rgb = np.stack([lum, lum, lum], axis=2).astype(np.float32)
    s = check_sz.sun_fall_off(rgb, None)
    assert abs(s["x"] - 300) <= 2 and abs(s["y"] - 250) <= 2
    assert abs(s["sky"] - 150) < 1 and 70 <= s["back"] <= 100
    wide = 150 + 105 * np.exp(-(d / 120.0) ** 2)
    assert check_sz.sun_fall_off(np.stack([wide] * 3, axis=2).astype(np.float32), (300, 250))["back"] > 130


def test_measure_halo_and_box() -> None:
    im = Image.new("L", (400, 400), 70)
    ImageDraw.Draw(im).ellipse([170, 170, 230, 230], fill=255)
    rgb = np.stack([np.asarray(im, np.float32)] * 3, axis=2)
    assert check_sz.halo(rgb, (200, 200))["back"] <= 6                               # no glow
    glow = np.asarray(im.filter(ImageFilter.GaussianBlur(10)), np.float32)
    lit = np.maximum(np.asarray(im, np.float32), 70 + (glow - 70) * 0.8)
    h = check_sz.halo(np.stack([lit] * 3, axis=2), (200, 200))
    assert 8 <= h["back"] <= 40
    assert abs(check_sz.share_at(rgb, (170, 230, 170, 230), 250) - 100 * np.pi * 30.5 ** 2 / 60 ** 2) < 4


def run() -> int:
    tests = [(n, f) for n, f in sorted(globals().items()) if n.startswith("test_") and callable(f)]
    bad = 0
    for name, fn in tests:
        try:
            fn()
            print(f"ok    {name}")
        except Exception:  # noqa: BLE001 - a self-test reports every failure
            bad += 1
            print(f"FAIL  {name}\n{traceback.format_exc()}")
    print(f"SELFTEST: {'PASS' if not bad else f'FAIL {bad}'} ({len(tests)} tests)")
    return 1 if bad else 0


if __name__ == "__main__":
    raise SystemExit(run())
