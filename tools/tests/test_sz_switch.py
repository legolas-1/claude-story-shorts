"""The look switch (kit-docs 45) is read in three places that must agree: the engine (src/engine/look/sz.ts, covered
by ./ricks selftest), the shell (tools/sz_switch.sh) and the Blender set kit (bsk/config.py). Off unless the story's
look.ts has the line or the environment says so."""
from __future__ import annotations

import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

RICKS = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RICKS / "tools" / "blender_set_kit"))
from bsk import config  # noqa: E402

LOOKS = {"old": "export const TOD = [[0, 'day']];\n", "new": "export const SZ = true;\n",
         "typed": "export const SZ: boolean = true;\n", "no": "export const SZ = false;\n",
         "comment": "// export const SZ = true;\n"}
WANT = {"old": False, "new": True, "typed": True, "no": False, "comment": False, "missing": False}


def shell(kit: Path, video: str, sz: str | None) -> str:
    env = {k: v for k, v in os.environ.items() if k not in ("SZ", "REMOTION_SZ")}
    env["RICKS"] = str(kit)
    if sz is not None:
        env["SZ"] = sz
    said = subprocess.run(["bash", "-c", f'. "{RICKS}/tools/sz_switch.sh"; sz_export "$1"; echo "$SZ $REMOTION_SZ"', "x", video],
                          env=env, capture_output=True, text=True, check=True)
    return said.stdout.strip()


class SzSwitch(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.kit = Path(folder.name)
        for name, text in LOOKS.items():
            video = self.kit / "src" / "videos" / name
            video.mkdir(parents=True)
            (video / "look.ts").write_text(text)
        clean = {k: v for k, v in os.environ.items() if k not in ("SZ", "REMOTION_SZ")}
        for patch in (mock.patch.dict(os.environ, clean, clear=True), mock.patch.object(config, "SZ_ON", False),
                      mock.patch.object(config, "_USER_SZ", []),
                      mock.patch.object(config, "VIDEOS", str(self.kit / "src" / "videos"))):
            patch.start()
            self.addCleanup(patch.stop)

    def test_the_shell_reads_the_storys_line_and_the_environment_wins(self):
        self.assertEqual({v: shell(self.kit, v, None) for v in WANT}, {v: ("1 1" if on else "0 0") for v, on in WANT.items()})
        self.assertEqual(shell(self.kit, "new", "0"), "0 0")
        self.assertEqual(shell(self.kit, "old", "1"), "1 1")
        self.assertEqual(shell(self.kit, "new", "yes"), "1 1")   # only 0 and 1 are an answer; anything else asks the story

    def test_the_set_kit_gives_the_same_answer_as_the_shell(self):
        self.assertEqual({v: config.story_sz(v) for v in WANT}, WANT)
        os.environ["SZ"] = "0"
        self.assertIs(config.story_sz("new"), False)
        os.environ["SZ"] = "1"
        self.assertIs(config.story_sz("old"), True)

    def test_a_second_video_in_one_process_is_not_overridden_by_the_first(self):
        self.assertIs(config.use_sz(config.story_sz("new")), True)
        self.assertEqual(os.environ["SZ"], "1")                  # handed on to its tools
        self.assertIs(config.story_sz("old"), False)             # the first video's answer is not the user's override
        with mock.patch.object(config, "_USER_SZ", []):
            os.environ["SZ"] = "0"
            config.use_sz(config.story_sz("new"))
            self.assertIs(config.story_sz("typed"), False)       # the user's SZ=0 still wins for every video

    def test_the_template_has_the_look_on_and_older_videos_do_not(self):
        self.assertEqual(shell(RICKS, "_template", None), "1 1")
        self.assertEqual(shell(RICKS, "21_upside_down_cannon", None), "0 0")

    def test_the_wrapper_hands_an_override_to_remotion_bundles(self):
        self.assertIn('case "${SZ:-}" in 0|1) export SZ REMOTION_SZ="$SZ" ;; esac', (RICKS / "ricks").read_text())
        engine = (RICKS / "src" / "engine" / "look" / "sz.ts").read_text()
        for part in ("process.env.REMOTION_SZ", "STORY_LOOK", "SZ === true"):
            self.assertIn(part, engine)


if __name__ == "__main__":
    unittest.main()
