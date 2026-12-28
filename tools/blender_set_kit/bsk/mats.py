"""Material and ground helpers for a set's set.py, built only from nodes the three.js exporter translates
(tools/threejs_set/README.md): image maps with a mapping scale, a normal map, noise-driven variation, Principled BSDF.

  pbr(name, diffuse, normal=None, rough=0.8, scale=1.0, metal=0.0)   a photo / Poly Haven material (public/textures)
  plain(name, colour, rough=0.6, metal=0.0, vary=0.12)              a colour with a soft noise variation (never flat)
  metal(name, colour, rough=0.25)                                   a shining metal (metallic 1, low roughness)
  ground(T, name, size, mat, y=0.0)                                 a flat ground square under THREE (three.js units)
"""
from __future__ import annotations

import os

import bpy

from .th import TEX_DIR, hex_lin, mesh_from


def _new(name: str) -> tuple[bpy.types.Material, bpy.types.NodeTree, bpy.types.ShaderNode]:
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    return m, nt, p


def _image(path: str, colour: bool) -> bpy.types.Image:
    full = path if os.path.isabs(path) else os.path.join(TEX_DIR, path)
    if not os.path.isfile(full):
        raise FileNotFoundError(f"no texture {full}")
    im = bpy.data.images.load(full, check_existing=True)
    im.colorspace_settings.name = "sRGB" if colour else "Non-Color"
    return im


def pbr(name: str, diffuse: str, normal: str | None = None, rough: float = 0.8, scale: float = 1.0,
        metal: float = 0.0, bump: float = 1.0) -> bpy.types.Material:
    """an image material; `scale` repeats the map that many times per UV unit (ground() gives 1 UV unit per metre)"""
    m, nt, p = _new(name)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale, scale)
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    col = nt.nodes.new("ShaderNodeTexImage")
    col.image = _image(diffuse, True)
    nt.links.new(mp.outputs["Vector"], col.inputs["Vector"])
    nt.links.new(col.outputs["Color"], p.inputs["Base Color"])
    if normal:
        nm = nt.nodes.new("ShaderNodeTexImage")
        nm.image = _image(normal, False)
        nt.links.new(mp.outputs["Vector"], nm.inputs["Vector"])
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = bump
        nt.links.new(nm.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], p.inputs["Normal"])
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    return m


def plain(name: str, colour: str, rough: float = 0.6, metal: float = 0.0, vary: float = 0.12, scale: float = 3.0) -> bpy.types.Material:
    """a colour that is never flat: a soft noise moves it +-vary in value"""
    m, nt, p = _new(name)
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale
    rng = nt.nodes.new("ShaderNodeMapRange")
    rng.inputs["To Min"].default_value, rng.inputs["To Max"].default_value = 1 - vary, 1 + vary
    nt.links.new(nz.outputs["Fac"], rng.inputs["Value"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
    mix.inputs[0].default_value = 1.0
    mix.inputs[6].default_value = (*hex_lin(colour), 1.0)
    nt.links.new(rng.outputs["Result"], mix.inputs[7])
    nt.links.new(mix.outputs[2], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    return m


def metal(name: str, colour: str, rough: float = 0.25) -> bpy.types.Material:
    """name it for its metal (brass_..., iron_..., steel_...): the quality pass and the METAL check read the name"""
    return plain(name, colour, rough=rough, metal=1.0, vary=0.06, scale=8.0)


def ground(T: bpy.types.Object, name: str, size: float, mat: bpy.types.Material, y: float = 0.0,
           centre: tuple[float, float] = (0.0, 0.0)) -> bpy.types.Object:
    """a ground square (size m) at height y under THREE, UVs 1 per metre"""
    h, (cx, cz) = size / 2, centre
    verts = [(cx - h, y, cz - h), (cx + h, y, cz - h), (cx + h, y, cz + h), (cx - h, y, cz + h)]
    ob = mesh_from(name, verts, [(0, 3, 2, 1)], T, mat)
    uv = ob.data.uv_layers.new(name="UVMap")
    for loop in ob.data.loops:
        x, _, z = verts[loop.vertex_index]
        uv.data[loop.index].uv = (x - cx + h, z - cz + h)
    return ob
