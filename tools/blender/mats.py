"""Shader materials for the Blender-built videos (v20 on): real colours, EEVEE, no baking.

Every set and prop material ends in the shared HAZE node group, which fades a surface toward the haze colour with its
distance from the camera (atmospheric perspective, doc 29 Part 3). A render script changes the haze of a beat by
editing the group's named nodes (haze_col, haze_start, haze_end, haze_max); every material follows.

People get cloth (Principled sheen plus a lit-edge band, doc 29 Part 2), skin with a face decal (faces.py) and the
inverted-hull outline (add_outline). Sets and props never get an outline (doc 25).
"""
from __future__ import annotations

import bpy

from common import hex_lin

INK = '#1c1316'            # the outline and the stick limbs (doc 29: brown-black #29171d at the line's core)


# ---------------------------------------------------------------- node plumbing
def N(nt, kind: str, inputs: dict | None = None, **props):
    """New node of kind; inputs maps socket name or index to a constant or an output socket to link."""
    nd = nt.nodes.new(kind)
    for k, v in props.items():
        setattr(nd, k, v)
    for k, v in (inputs or {}).items():
        sock = nd.inputs[k]
        if isinstance(v, bpy.types.NodeSocket):
            nt.links.new(v, sock)
        else:
            sock.default_value = v
    return nd


def rgba(h: str, a: float = 1.0):
    return (*hex_lin(h), a)


def math_op(nt, op: str, a, b=0.0, c=None, clamp=False):
    ins = {0: a, 1: b} if c is None else {0: a, 1: b, 2: c}
    return N(nt, 'ShaderNodeMath', ins, operation=op, use_clamp=clamp).outputs[0]


def mix_col(nt, fac, a, b, blend='MIX'):
    """Colour mix: a where fac = 0, b where fac = 1. a and b are hex strings, RGBA tuples or sockets."""
    nd = N(nt, 'ShaderNodeMix', data_type='RGBA', blend_type=blend)
    for sock, v in ((nd.inputs[0], fac), (nd.inputs[6], a), (nd.inputs[7], b)):
        if isinstance(v, bpy.types.NodeSocket):
            nt.links.new(v, sock)
        else:
            sock.default_value = rgba(v) if isinstance(v, str) else v
    return nd.outputs[2]


def smooth(nt, x, lo, hi):
    return N(nt, 'ShaderNodeMapRange', {'Value': x, 'From Min': lo, 'From Max': hi}, interpolation_type='SMOOTHSTEP'
             ).outputs[0]


def coord(nt, kind='Object', scale=(1, 1, 1)):
    tc = N(nt, 'ShaderNodeTexCoord')
    if scale == (1, 1, 1):
        return tc.outputs[kind]
    return N(nt, 'ShaderNodeMapping', {'Vector': tc.outputs[kind], 'Scale': scale}).outputs[0]


def sep(nt, vec):
    s = N(nt, 'ShaderNodeSeparateXYZ', {0: vec})
    return s.outputs[0], s.outputs[1], s.outputs[2]


def noise(nt, vec, scale=1.0, detail=3.0, rough=0.5, distort=0.0):
    return N(nt, 'ShaderNodeTexNoise', {'Vector': vec, 'Scale': scale, 'Detail': detail, 'Roughness': rough,
                                         'Distortion': distort}).outputs['Fac']


def attr(nt, name: str):
    return N(nt, 'ShaderNodeAttribute', attribute_name=name).outputs['Fac']


def ao_darken(nt, col, amount=0.45, dist=0.4):
    """col * mix(1 - amount, 1, AO): contact and crevice darkening (EEVEE horizon scan)."""
    ao = N(nt, 'ShaderNodeAmbientOcclusion', {'Distance': dist}, samples=8).outputs['AO']
    f = N(nt, 'ShaderNodeMapRange', {'Value': ao, 'To Min': 1 - amount, 'To Max': 1.0}).outputs[0]
    return mix_col(nt, 1.0, col, N(nt, 'ShaderNodeCombineColor', {0: f, 1: f, 2: f}).outputs[0], 'MULTIPLY')


# ---------------------------------------------------------------- haze
def haze_group() -> bpy.types.NodeTree:
    ng = bpy.data.node_groups.get('HAZE')
    if ng:
        return ng
    ng = bpy.data.node_groups.new('HAZE', 'ShaderNodeTree')
    ng.interface.new_socket(name='Shader', in_out='INPUT', socket_type='NodeSocketShader')
    ng.interface.new_socket(name='Shader', in_out='OUTPUT', socket_type='NodeSocketShader')
    gi = N(ng, 'NodeGroupInput')
    go = N(ng, 'NodeGroupOutput')
    cam = N(ng, 'ShaderNodeCameraData')
    st = N(ng, 'ShaderNodeValue', name='haze_start')
    st.outputs[0].default_value = 35.0
    en = N(ng, 'ShaderNodeValue', name='haze_end')
    en.outputs[0].default_value = 520.0
    mx = N(ng, 'ShaderNodeValue', name='haze_max')
    mx.outputs[0].default_value = 0.82
    col = N(ng, 'ShaderNodeRGB', name='haze_col')
    col.outputs[0].default_value = rgba('#b4c6d4')
    rng = N(ng, 'ShaderNodeMapRange', {'Value': cam.outputs['View Distance'], 'From Min': st.outputs[0],
                                        'From Max': en.outputs[0]}, clamp=True)
    sq = math_op(ng, 'POWER', rng.outputs[0], 0.7)
    fac = math_op(ng, 'MULTIPLY', sq, mx.outputs[0])
    em = N(ng, 'ShaderNodeEmission', {'Color': col.outputs[0], 'Strength': 1.0})
    ms = N(ng, 'ShaderNodeMixShader', {0: fac, 1: gi.outputs[0], 2: em.outputs[0]})
    ng.links.new(ms.outputs[0], go.inputs[0])
    return ng


def set_haze(color: str, start: float, end: float, max_fac: float) -> None:
    ng = haze_group()
    ng.nodes['haze_col'].outputs[0].default_value = rgba(color)
    ng.nodes['haze_start'].outputs[0].default_value = start
    ng.nodes['haze_end'].outputs[0].default_value = end
    ng.nodes['haze_max'].outputs[0].default_value = max_fac


# ---------------------------------------------------------------- material shells
def new_mat(name: str):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    return mat, nt


def finish(mat, nt, shader, haze=True):
    out = N(nt, 'ShaderNodeOutputMaterial')
    if haze:
        g = N(nt, 'ShaderNodeGroup')
        g.node_tree = haze_group()
        nt.links.new(shader, g.inputs[0])
        shader = g.outputs[0]
    nt.links.new(shader, out.inputs['Surface'])
    return mat


def bsdf(nt, color, rough=0.6, metal=0.0, spec=0.4, sheen=0.0, sheen_rough=0.4, sheen_tint=(1, 1, 1, 1),
         coat=0.0, normal=None, emit=None, emit_strength=0.0):
    nd = N(nt, 'ShaderNodeBsdfPrincipled', {'Roughness': rough, 'Metallic': metal, 'Specular IOR Level': spec,
                                             'Sheen Weight': sheen, 'Sheen Roughness': sheen_rough,
                                             'Sheen Tint': sheen_tint, 'Coat Weight': coat})
    if isinstance(color, bpy.types.NodeSocket):
        nt.links.new(color, nd.inputs['Base Color'])
    else:
        nd.inputs['Base Color'].default_value = rgba(color) if isinstance(color, str) else color
    if normal is not None:
        nt.links.new(normal, nd.inputs['Normal'])
    if emit is not None:
        nd.inputs['Emission Color'].default_value = rgba(emit)
        nd.inputs['Emission Strength'].default_value = emit_strength
    return nd.outputs[0]


def bump(nt, height, strength=0.3, dist=0.01):
    return N(nt, 'ShaderNodeBump', {'Height': height, 'Strength': strength, 'Distance': dist}).outputs['Normal']


_CACHE: dict[str, bpy.types.Material] = {}


def cached(key: str, make):
    if key not in _CACHE or _CACHE[key].name not in bpy.data.materials:
        _CACHE[key] = make()
    return _CACHE[key]


# ---------------------------------------------------------------- surface library (real colours)
def plain(name: str, color: str, rough=0.7, metal=0.0, spec=0.4, ao=0.35, grain=0.0, grain_scale=8.0, haze=True,
          sheen=0.0):
    """A painted or natural surface: colour x faint mottle x AO."""
    def make():
        mat, nt = new_mat(name)
        col = rgba(color)
        c = col
        if grain > 0:
            n = noise(nt, coord(nt), grain_scale, 4.0)
            f = N(nt, 'ShaderNodeMapRange', {'Value': n, 'From Min': 0.3, 'From Max': 0.7,
                                             'To Min': 1 - grain, 'To Max': 1 + grain}).outputs[0]
            c = mix_col(nt, 1.0, col, N(nt, 'ShaderNodeCombineColor', {0: f, 1: f, 2: f}).outputs[0], 'MULTIPLY')
        if ao > 0:
            c = ao_darken(nt, c, ao)
        return finish(mat, nt, bsdf(nt, c, rough, metal, spec, sheen=sheen), haze)
    return cached(name, make)


def wood(name: str, light: str, dark: str, axis='X', scale=1.0, rough=0.78, ao=0.5, var=False, streak=0.55):
    """Weathered wood: long streaks along axis (the grain), two real colours, per-piece variation ('var')."""
    def make():
        mat, nt = new_mat(name)
        s = {'X': (0.6, 9.0, 9.0), 'Y': (9.0, 0.6, 9.0), 'Z': (9.0, 9.0, 0.6)}[axis]
        v = coord(nt, 'Object', tuple(k * scale for k in s))
        n1 = noise(nt, v, 1.6, 6.0, 0.6, 0.4)
        f = smooth(nt, n1, 0.5 - streak / 2, 0.5 + streak / 2)
        c = mix_col(nt, f, dark, light)
        if var:
            a = attr(nt, 'var')
            c = mix_col(nt, 1.0, c, N(nt, 'ShaderNodeCombineColor', {0: a, 1: a, 2: a}).outputs[0], 'MULTIPLY')
        n2 = noise(nt, coord(nt, 'Object', tuple(k * scale * 3 for k in s)), 2.0, 2.0)
        c = ao_darken(nt, c, ao, 0.3)
        return finish(mat, nt, bsdf(nt, c, rough, spec=0.3, normal=bump(nt, n2, 0.15, 0.004)))
    return cached(name, make)


def metal(name: str, base: str, patina: str | None = None, rough=0.38, metallic=1.0, patina_amt=0.35, scale=6.0):
    """Satin metal (doc 27 Part 3, doc 29): a broad pale band from the light, no ink, optional patina mottle."""
    def make():
        mat, nt = new_mat(name)
        c = rgba(base)
        r = rough
        if patina:
            n = noise(nt, coord(nt), scale, 5.0, 0.55, 0.2)
            f = smooth(nt, n, 0.55 - patina_amt * 0.3, 0.75)
            c = mix_col(nt, f, base, patina)
            r = N(nt, 'ShaderNodeMapRange', {'Value': f, 'To Min': rough, 'To Max': min(0.9, rough + 0.3)}).outputs[0]
        c = ao_darken(nt, c, 0.45, 0.2)
        return finish(mat, nt, bsdf(nt, c, r, metallic, 0.5))
    return cached(name, make)


def emissive(name: str, color: str, strength=4.0, haze=False):
    def make():
        mat, nt = new_mat(name)
        return finish(mat, nt, N(nt, 'ShaderNodeEmission', {'Color': rgba(color), 'Strength': strength}).outputs[0],
                      haze)
    return cached(name, make)


def flame(name='flame'):
    """A torch or candle flame: emissive, hot white core to orange tip along local Z (object space)."""
    def make():
        mat, nt = new_mat(name)
        _, _, z = sep(nt, coord(nt, 'Object'))
        f = smooth(nt, z, 0.0, 0.25)
        c = mix_col(nt, f, '#ffd889', '#ff6410')
        em = N(nt, 'ShaderNodeEmission', {'Color': c, 'Strength': 3.2}).outputs[0]
        mat.surface_render_method = 'DITHERED'
        return finish(mat, nt, em, False)
    return cached(name, make)


def straw(name='straw'):
    """Natural pale gold straw: fine streaks along local Z of each bundle, greyed (doc 27: no loud yellow)."""
    def make():
        mat, nt = new_mat(name)
        v = coord(nt, 'Object', (40.0, 40.0, 1.2))
        n = noise(nt, v, 3.0, 4.0, 0.6)
        f = smooth(nt, n, 0.32, 0.68)
        c = mix_col(nt, f, '#8c7448', '#cdb57e')
        c = ao_darken(nt, c, 0.6, 0.25)
        n2 = noise(nt, coord(nt, 'Object', (90.0, 90.0, 4.0)), 4.0, 2.0)
        return finish(mat, nt, bsdf(nt, c, 0.75, spec=0.35, sheen=0.4, sheen_tint=rgba('#fff4d8'),
                                     normal=bump(nt, n2, 0.5, 0.01)))
    return cached(name, make)


def water(name='danube'):
    """Grey-blue river: two tones in long current streaks, a soft sky sheen, small ripples."""
    def make():
        mat, nt = new_mat(name)
        v = coord(nt, 'Object', (0.03, 0.25, 1.0))
        n = noise(nt, v, 1.0, 4.0, 0.55, 0.6)
        f = smooth(nt, n, 0.4, 0.62)
        c = mix_col(nt, f, '#3f5a66', '#5f7c88')
        r = noise(nt, coord(nt, 'Object', (0.9, 2.4, 1.0)), 1.0, 3.0)
        return finish(mat, nt, bsdf(nt, c, 0.16, spec=0.5, normal=bump(nt, r, 0.12, 0.05)))
    return cached(name, make)


def ground(name: str, earth: str, grass: str, scale=0.25, grass_amt=0.5):
    """Trodden earth with grass patches (world-space XY)."""
    def make():
        mat, nt = new_mat(name)
        v = coord(nt, 'Object', (scale, scale, scale))
        n = noise(nt, v, 1.0, 5.0, 0.6, 0.3)
        f = smooth(nt, n, 0.62 - grass_amt * 0.3, 0.66 - grass_amt * 0.3 + 0.12)
        c = mix_col(nt, f, earth, grass)
        n2 = noise(nt, coord(nt, 'Object', (scale * 12, scale * 12, scale * 12)), 1.0, 3.0)
        g = N(nt, 'ShaderNodeMapRange', {'Value': n2, 'To Min': 0.86, 'To Max': 1.08}).outputs[0]
        c = mix_col(nt, 1.0, c, N(nt, 'ShaderNodeCombineColor', {0: g, 1: g, 2: g}).outputs[0], 'MULTIPLY')
        c = ao_darken(nt, c, 0.55, 0.6)
        return finish(mat, nt, bsdf(nt, c, 0.92, spec=0.25, normal=bump(nt, n2, 0.25, 0.02)))
    return cached(name, make)


def stripes(name: str, a: str, b: str, period=0.25, axis='Z', diag=0.0, rough=0.6):
    """Painted stripes (the black and yellow sentry box, flags); diag tilts them."""
    def make():
        mat, nt = new_mat(name)
        x, y, z = sep(nt, coord(nt, 'Object'))
        base = {'X': x, 'Y': y, 'Z': z}[axis]
        if diag:
            base = math_op(nt, 'ADD', base, math_op(nt, 'MULTIPLY', x if axis != 'X' else z, diag))
        w = math_op(nt, 'FRACT', math_op(nt, 'DIVIDE', base, period))
        f = math_op(nt, 'GREATER_THAN', w, 0.5)
        c = ao_darken(nt, mix_col(nt, f, a, b), 0.4)
        return finish(mat, nt, bsdf(nt, c, rough, spec=0.35))
    return cached(name, make)


# ---------------------------------------------------------------- people
def outline_mat():
    def make():
        mat, nt = new_mat('ink_outline')
        mat.use_backface_culling = True
        mat.use_backface_culling_shadow = True
        return finish(mat, nt, N(nt, 'ShaderNodeEmission', {'Color': rgba(INK), 'Strength': 1.0}).outputs[0], False)
    return cached('ink_outline', make)


def ink():
    """Stick limbs, hands and shoes: the ink colour, a little satin so they turn."""
    return plain('ink_limb', '#231a1c', rough=0.45, ao=0.0, haze=False, spec=0.5)


def add_outline(ob: bpy.types.Object, thickness: float = 0.016) -> None:
    """Inverted hull: a solidify shell grown outward with flipped normals in the ink material, back faces culled,
    so only the rim around the silhouette shows (doc 29: the line on people only)."""
    me = ob.data
    if outline_mat().name not in [m.name for m in me.materials if m]:
        me.materials.append(outline_mat())
    idx = [m.name for m in me.materials].index(outline_mat().name)
    mod = ob.modifiers.new('outline', 'SOLIDIFY')
    mod.thickness = thickness
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.use_rim = False
    mod.use_even_offset = True
    mod.material_offset = idx
    mod.material_offset_rim = idx


def lit_band(nt, base_col, width=0.45, gain=0.55):
    """The sheen band of doc 29: brightest just inside the silhouette on the lit side, paler and less saturated.
    Returns an emission shader to add on top of the cloth BSDF."""
    lw = N(nt, 'ShaderNodeLayerWeight', {'Blend': width}).outputs['Facing']
    edge = smooth(nt, lw, 0.35, 0.95)
    dif = N(nt, 'ShaderNodeBsdfDiffuse', {'Color': (1, 1, 1, 1)}).outputs[0]
    lit = N(nt, 'ShaderNodeShaderToRGB', {0: dif}).outputs['Color']
    lum = N(nt, 'ShaderNodeRGBToBW', {0: lit}).outputs[0]
    litm = smooth(nt, lum, 0.35, 1.1)
    fac = math_op(nt, 'MULTIPLY', edge, litm)
    pale = mix_col(nt, 0.55, base_col, '#f4ead8')
    strength = math_op(nt, 'MULTIPLY', fac, gain)
    return N(nt, 'ShaderNodeEmission', {'Color': pale, 'Strength': strength}).outputs[0]


def cloth(name: str, color, rough=0.62, sheen=0.7, band=0.5, normal=None):
    """Costume cloth: Principled with sheen, plus the lit-edge band. color may be a hex or a colour socket builder
    fn(nt) -> socket (for panel masks)."""
    def make():
        mat, nt = new_mat(name)
        c = color(nt) if callable(color) else rgba(color)
        sh = bsdf(nt, c, rough, spec=0.35, sheen=sheen, sheen_rough=0.35, sheen_tint=rgba('#fff6e8'),
                  normal=normal(nt) if normal else None)
        if band > 0:
            sh = N(nt, 'ShaderNodeAddShader', {0: sh, 1: lit_band(nt, c, gain=band)}).outputs[0]
        return finish(mat, nt, sh, False)
    return cached(name, make)
