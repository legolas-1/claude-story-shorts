"""Lays the people layer over the three.js set frames (blender_set.json "composite"; made by ./ricks blenderset init;
do not edit: the values are set.json "composite", the code tools/blender_set_kit/bsk/composite.py)."""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "tools", "blender_set_kit"))
from bsk.composite import main  # noqa: E402

main(HERE)
