"""The light per place of this set, for tools/threejs_set/dump.py (made by ./ricks blenderset init; do not edit:
the light lives in places.json, the code in tools/blender_set_kit/bsk/places.py)."""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "tools", "blender_set_kit"))
from bsk.places import bind  # noqa: E402

lens_places, apply = bind(HERE)
