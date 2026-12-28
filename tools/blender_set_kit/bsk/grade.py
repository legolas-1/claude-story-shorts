"""The set kit's colour look (from video 22's grade.py, 2026-12-22): the sky the lens sees and the light the set gets,
the sun and fill, the haze, the sun's softness and the view transform. A set picks a look in set.json ("look") and may
change any value ("look_over"); a set's own look.py (optional, next to set.json) then sets its material tweaks with
apply(scene, values) (video 22's wood, snow, lamps...).

Looks:
  bright_day  the kit default (2026-12-22, the user: "lights perfect, colours bright"): a warm low sun, a deep
              saturated blue sky with small clouds, a cool sky fill near 2.5:1, a little more exposure than ref3
  ref3        video 22's pass-3 look, value for value (the template check rebuilds video 22 with it)
  morning     video 22's Meshy look light (kit-docs 39 section 4): a warmer, harder sun about 28 degrees up

Run before every export (blender_set.json "pre": the set's grade.py shim calls run(set folder)); build.py applies it at
the end of the build too, so the .blend opens with its look.

The SZ switch (config.SZ_ON, the reference Shorts study, kit-docs 43 section 22 changes 4 and 7): with it on, the set's
"look_sz" values go over the look (config.load_set). Video 23, as it stands after the sun moved behind the beach
camera (2026-12-23): amb_sat 0.7 to 0.8, amb_val 1.2 to 0.6 and the light from below the horizon #e9ecee to a warm
#e6dcc8. The below-horizon colour matters more than it looks: it lights every up-facing surface, the sand too (a
blue one, tried first, turned the train blue; a strong white one greys the shade). The sun halo's third term goes
0.9 to 0.3 and the glow #ffe8c4 to #f2dcc0 (a soft cream sun that is back at sky level about 50 px out). The fill, the exposure, the haze and the lens stay the look's own
here: the three.js page changes those under its own `sz` option. SZ=0 = the look as it was.
"""
from __future__ import annotations

import importlib.util
import math
import os
from typing import Any

import bpy

from .th import hex_lin

LOOKS: dict[str, dict[str, Any]] = {
    "ref3": {
        "sky": ("#dde7ee", "#8cb6d6", "#4a85bd"), "sky_mid": 0.3, "below": "#e6e8ea",
        "halo": (0.0, 0.0, 0.0, 0.0), "glow": "#fff3dc",
        "clouds": (1.4, 0.57, 0.63, 3.0, -2.3, 4.2),
        "amb_sat": 0.5, "amb_val": 1.15,
        "sun": ("#ffe1c0", 4.3), "fill": ("#dfe7ff", 1.7), "sun_angle": 1.6,
        "haze": ("#eef2f6", 0.0003),
        "view": ("Khronos PBR Neutral", "Medium Contrast", 0.05),
    },
}
LOOKS["bright_day"] = {**LOOKS["ref3"],
                       "sky": ("#e3eef6", "#7fb6e8", "#2f74c9"), "sky_mid": 0.32, "below": "#e9ecee",
                       "halo": (0.02, 0.08, 0.9, 50.0), "glow": "#ffe8c4",
                       "clouds": (1.4, 0.58, 0.64, 3.0, -2.3, 4.2),
                       "amb_sat": 0.7, "amb_val": 1.2,
                       "sun": ("#ffd6a6", 5.2), "fill": ("#cddcff", 1.6), "sun_angle": 1.4,
                       "haze": ("#eaf1fa", 0.00025),
                       "view": ("Khronos PBR Neutral", "Medium Contrast", 0.22)}
LOOKS["morning"] = {**LOOKS["ref3"],
                    "sky": ("#f8e2c6", "#8fbbe6", "#2a5fae"), "glow": "#ffd9a8", "halo": (0.03, 0.1, 1.0, 60.0),
                    "sun": ("#ffc48a", 8.5), "fill": ("#9fb9ff", 0.55), "sun_angle": 1.2,
                    "haze": ("#dfe9f7", 0.0006), "view": ("Khronos PBR Neutral", "Medium Contrast", 0.0)}


def look_values(name: str, over: dict | None = None) -> dict:
    if name not in LOOKS:
        raise SystemExit(f"look must be one of {sorted(LOOKS)}, not {name!r}")
    v = {**LOOKS[name]}
    for k, x in (over or {}).items():
        v[k] = tuple(x) if isinstance(x, list) else x
    return v


def _sky(world: bpy.types.World, v: dict) -> None:
    nt = world.node_tree
    ramp = next(n for n in nt.nodes if n.type == "VALTORGB")
    els = sorted(ramp.color_ramp.elements, key=lambda e: e.position)
    horizon, mid, zenith = els[0], els[1], els[-1]
    horizon.color = (*hex_lin(v["sky"][0]), 1.0)
    mid.color = (*hex_lin(v["sky"][1]), 1.0)
    mid.position = v["sky_mid"]
    zenith.color = (*hex_lin(v["sky"][2]), 1.0)
    glow = nt.nodes["SunGlow"]
    glow.inputs[7].default_value = (*hex_lin(v["glow"]), 1.0)
    below = glow.inputs[6].links[0].from_node          # the mix of snow light below the horizon and the ramp
    if below.name == "CloudMix":                       # clouds of an earlier apply sit in between (fixed 2026-12-17:
        below = below.inputs[6].links[0].from_node     # a switch from a clouds look missed the below-horizon colour)
    below.inputs[6].default_value = (*hex_lin(v["below"]), 1.0)
    # the four halo terms: MULTIPLY nodes fed by a POWER node, in the order world.py made them
    gains = [n for n in nt.nodes if n.type == "MATH" and n.operation == "MULTIPLY" and n.inputs[0].links
             and n.inputs[0].links[0].from_node.type == "MATH" and n.inputs[0].links[0].from_node.operation == "POWER"]
    gains.sort(key=lambda n: n.inputs[0].links[0].from_node.inputs[1].default_value)
    for n, g in zip(gains, v["halo"]):
        n.inputs[1].default_value = g
    _clouds(nt, glow, v.get("clouds"))
    _ambient(nt, v["amb_sat"], v["amb_val"])


def _clouds(nt: bpy.types.NodeTree, glow: bpy.types.ShaderNode, cov: tuple[float, ...] | None) -> None:
    """fair-weather clouds in the sky picture (the references always have them): noise on the sky dome flattened to a
    ceiling, white cores and grey-blue edges, thinning to nothing at the horizon. cov = (noise scale, from, to, detail[, shift x, shift y]):
    from..to is the noise value range that turns clear sky into full cloud. None = no clouds."""
    old = nt.nodes.get("CloudMix")
    if old is not None:                              # take out the clouds of an earlier apply
        nt.links.new(old.inputs[6].links[0].from_socket, glow.inputs[6])
        for n in list(nt.nodes):
            if n.name.startswith("Cloud"):
                nt.nodes.remove(n)
    if cov is None:
        return
    sky_out = glow.inputs[6].links[0].from_socket
    nrm = next(n for n in nt.nodes if n.type == "VECT_MATH" and n.operation == "NORMALIZE")
    sep = next(n for n in nt.nodes if n.type == "SEPXYZ")
    L = nt.links.new

    def N(kind: str) -> bpy.types.ShaderNode:
        n = nt.nodes.new(kind)
        n.name = f"Cloud{len(nt.nodes)}"
        return n
    zoff = N("ShaderNodeMath"); zoff.operation = "ADD"; zoff.inputs[1].default_value = 0.12
    L(sep.outputs["Z"], zoff.inputs[0])
    inv = N("ShaderNodeMath"); inv.operation = "DIVIDE"; inv.inputs[0].default_value = 1.0
    L(zoff.outputs[0], inv.inputs[1])
    flat = N("ShaderNodeVectorMath"); flat.operation = "SCALE"
    L(nrm.outputs[0], flat.inputs[0]); L(inv.outputs[0], flat.inputs["Scale"])
    shift = N("ShaderNodeVectorMath"); shift.operation = "ADD"      # moves the cloud pattern across the sky
    shift.inputs[1].default_value = (*(cov[4:6] if len(cov) > 4 else (0.0, 0.0)), 0.0)
    L(flat.outputs[0], shift.inputs[0])
    nz = N("ShaderNodeTexNoise"); nz.noise_dimensions = "3D"
    nz.inputs["Scale"].default_value = cov[0]
    nz.inputs["Detail"].default_value = cov[3]
    nz.inputs["Roughness"].default_value = 0.5
    L(shift.outputs[0], nz.inputs["Vector"])
    dens = N("ShaderNodeMapRange"); dens.interpolation_type = "SMOOTHSTEP"
    dens.inputs["From Min"].default_value, dens.inputs["From Max"].default_value = cov[1], cov[2]
    L(nz.outputs["Fac"], dens.inputs["Value"])
    fade = N("ShaderNodeMapRange")
    fade.inputs["From Min"].default_value, fade.inputs["From Max"].default_value = 0.0, 0.08
    L(sep.outputs["Z"], fade.inputs["Value"])
    mask = N("ShaderNodeMath"); mask.operation = "MULTIPLY"
    L(dens.outputs["Result"], mask.inputs[0]); L(fade.outputs["Result"], mask.inputs[1])
    core = N("ShaderNodeMapRange")
    core.inputs["From Min"].default_value, core.inputs["From Max"].default_value = cov[1], cov[2] + 0.12
    L(nz.outputs["Fac"], core.inputs["Value"])
    col = N("ShaderNodeMix"); col.data_type = "RGBA"
    col.inputs[6].default_value = (*hex_lin("#cdd7e2"), 1.0)
    col.inputs[7].default_value = (*hex_lin("#ffffff"), 1.0)
    L(core.outputs["Result"], col.inputs[0])
    mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.name = "CloudMix"
    L(mask.outputs[0], mix.inputs[0]); L(sky_out, mix.inputs[6]); L(col.outputs[2], mix.inputs[7])
    L(mix.outputs[2], glow.inputs[6])


def _ambient(nt: bpy.types.NodeTree, sat: float, val: float) -> None:
    """the camera sees the sky as it is; every other ray (the light the sky gives) sees it greyer and weaker"""
    bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
    old = nt.nodes.get("AmbientSplit")
    src = old.inputs[7].links[0].from_socket if old else bg.inputs["Color"].links[0].from_socket
    if old:
        for n in ("AmbientSplit", "AmbientHSV", "AmbientPath"):
            nt.nodes.remove(nt.nodes[n])
    if sat == 1.0 and val == 1.0:
        nt.links.new(src, bg.inputs["Color"])
        return
    hsv = nt.nodes.new("ShaderNodeHueSaturation"); hsv.name = "AmbientHSV"
    hsv.inputs["Saturation"].default_value = sat
    hsv.inputs["Value"].default_value = val
    nt.links.new(src, hsv.inputs["Color"])
    lp = nt.nodes.new("ShaderNodeLightPath"); lp.name = "AmbientPath"
    mix = nt.nodes.new("ShaderNodeMix"); mix.name = "AmbientSplit"; mix.data_type = "RGBA"
    nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs[0])
    nt.links.new(hsv.outputs[0], mix.inputs[6])
    nt.links.new(src, mix.inputs[7])
    nt.links.new(mix.outputs[2], bg.inputs["Color"])


def apply(scene: bpy.types.Scene, v: dict) -> None:
    """the kit's part of a look: sky, sun, fill, haze, softness, view"""
    _sky(scene.world, v)
    for lname, key in (("sun", "sun"), ("fill", "fill")):
        ld = bpy.data.lights[lname]
        ld.color = hex_lin(v[key][0])
        ld.energy = v[key][1]
    bpy.data.lights["sun"].angle = math.radians(v.get("sun_angle", 1.6))
    haze = bpy.data.materials.get("haze")
    if haze is not None:
        vol = next(n for n in haze.node_tree.nodes if n.bl_idname == "ShaderNodeVolumeScatter")
        vol.inputs["Color"].default_value = (*hex_lin(v["haze"][0]), 1.0)
        vol.inputs["Density"].default_value = v["haze"][1]
    vt, look, ev = v["view"]
    scene.view_settings.view_transform = vt
    scene.view_settings.look = look
    scene.view_settings.exposure = ev


def set_hook(folder: str):
    """the set's own look.py (apply(scene, values)), or None"""
    path = os.path.join(folder, "look.py")
    if not os.path.isfile(path):
        return None
    spec = importlib.util.spec_from_file_location("set_look", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def run(folder: str, scene: bpy.types.Scene | None = None) -> str:
    """the set's look (set.json look + look_over, + look_sz with the SZ switch on), then its look.py; returns the look's
    name, with " +sz" when look_sz values were laid over it"""
    from .config import load_set
    scene = scene or bpy.context.scene
    cfg = load_set(folder)
    v = look_values(cfg["look"], cfg.get("look_over"))
    apply(scene, v)
    hook = set_hook(folder)
    if hook is not None:
        hook.apply(scene, v)
    return cfg["look"] + (" +sz" if cfg["sz"] and cfg["look_sz"] else "")
