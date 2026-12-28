"""The set's look, run before every export (blender_set.json "pre"; made by ./ricks blenderset init; do not edit:
the look is set.json "look" / "look_over" and the optional look.py, the code tools/blender_set_kit/bsk/grade.py)."""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "tools", "blender_set_kit"))
from bsk import grade, th  # noqa: E402

th.use_set(HERE)
print(f"[grade] look {grade.run(HERE)}", flush=True)
