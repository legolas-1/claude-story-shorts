"""glbio: read a GLB into world-space parts and write a small, flat GLB back.

read(path) -> (parts, mats): one Part per mesh primitive under the default scene, its node transforms baked in (y up, the
file's units), and the materials' base colour images (PIL) and factors. write(path, parts, mats) writes one node per part
(no transforms), positions/normals/uv0/uint32 indices only, and each material's colour map as a JPEG - no normal,
roughness or metal maps. Used by models.py to cut the Sketchfab downloads for the kit."""
from __future__ import annotations
import io, json, struct
from dataclasses import dataclass, field
import numpy as np
from PIL import Image

CT = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


@dataclass
class Part:
    name: str
    pos: np.ndarray            # (n, 3) float
    nrm: np.ndarray | None     # (n, 3) float
    uv: np.ndarray | None      # (n, 2) float
    idx: np.ndarray            # (m, 3) int
    mat: int                   # index into mats


@dataclass
class Mat:
    name: str
    image: Image.Image | None = None
    color: list = field(default_factory=lambda: [1.0, 1.0, 1.0, 1.0])
    double: bool = False


def _quat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def _local(n):
    if 'matrix' in n:
        return np.array(n['matrix'], dtype=np.float64).reshape(4, 4).T
    m = np.eye(4)
    m[:3, :3] = _quat(n.get('rotation', [0, 0, 0, 1])) * np.array(n.get('scale', [1, 1, 1]))
    m[:3, 3] = n.get('translation', [0, 0, 0])
    return m


def read(path: str) -> tuple[list[Part], list[Mat]]:
    b = open(path, 'rb').read()
    jl = struct.unpack_from('<I', b, 12)[0]
    j = json.loads(b[20:20 + jl])
    bin_ = b[28 + jl:]

    def acc(i):
        a = j['accessors'][i]
        v = j['bufferViews'][a['bufferView']]
        n, t = NC[a['type']], np.dtype(CT[a['componentType']])
        st = v.get('byteStride', n * t.itemsize)
        off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        raw = np.frombuffer(bin_, np.uint8, st * (a['count'] - 1) + n * t.itemsize, off)
        arr = np.lib.stride_tricks.as_strided(raw, (a['count'], n * t.itemsize), (st, 1)).copy().view(t).reshape(a['count'], n)
        return arr.astype(np.float64) if t == np.float32 else arr.astype(np.int64)

    def image(ti):
        src = j['textures'][ti]['source']
        im = j['images'][src]
        v = j['bufferViews'][im['bufferView']]
        o = v.get('byteOffset', 0)
        return Image.open(io.BytesIO(bin_[o:o + v['byteLength']])).convert('RGB')

    mats = []
    for m in j.get('materials', []):
        pb = m.get('pbrMetallicRoughness', {})
        t = pb.get('baseColorTexture')
        sg = m.get('extensions', {}).get('KHR_materials_pbrSpecularGlossiness', {})
        if t is None and 'diffuseTexture' in sg:
            t = sg['diffuseTexture']
        mats.append(Mat(m.get('name', ''), image(t['index']) if t else None,
                        list(pb.get('baseColorFactor', sg.get('diffuseFactor', [1, 1, 1, 1]))), bool(m.get('doubleSided'))))
    if not mats:
        mats.append(Mat('default'))

    parts: list[Part] = []

    def walk(ni, parent):
        n = j['nodes'][ni]
        m4 = parent @ _local(n)
        if 'mesh' in n:
            me = j['meshes'][n['mesh']]
            nm3 = np.linalg.inv(m4[:3, :3]).T
            for k, p in enumerate(me['primitives']):
                at = p['attributes']
                pos = acc(at['POSITION'])
                pos = (np.c_[pos, np.ones(len(pos))] @ m4.T)[:, :3]
                nrm = None
                if 'NORMAL' in at:
                    nrm = acc(at['NORMAL']) @ nm3.T
                    nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-12
                uv = acc(at['TEXCOORD_0']) if 'TEXCOORD_0' in at else None
                idx = acc(p['indices']).reshape(-1, 3) if 'indices' in p else np.arange(len(pos)).reshape(-1, 3)
                if np.linalg.det(m4[:3, :3]) < 0:
                    idx = idx[:, ::-1]
                name = me.get('name') or n.get('name') or f'mesh{n["mesh"]}'
                parts.append(Part(name + (f'#{k}' if len(me['primitives']) > 1 else ''), pos, nrm, uv, idx, p.get('material', 0)))
        for c in n.get('children', []):
            walk(c, m4)

    for r in j['scenes'][j.get('scene', 0)]['nodes']:
        walk(r, np.eye(4))
    return parts, mats


def compact(p: Part) -> Part:
    """drop vertices no triangle uses (after a cut or a triangle filter)"""
    used = np.unique(p.idx)
    remap = np.full(len(p.pos), -1, np.int64)
    remap[used] = np.arange(len(used))
    return Part(p.name, p.pos[used], None if p.nrm is None else p.nrm[used], None if p.uv is None else p.uv[used], remap[p.idx], p.mat)


def write(path: str, parts: list[Part], mats: list[Mat], quality: int = 86) -> None:
    blobs: list[bytes] = []
    views, accs = [], []
    off = 0

    def add(data: bytes, target=None):
        nonlocal off
        pad = (4 - len(data) % 4) % 4
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
        if target:
            v['target'] = target
        views.append(v)
        blobs.append(data + b'\0' * pad)
        off += len(data) + pad
        return len(views) - 1

    def add_acc(arr: np.ndarray, typ: str, ctype: int, target, minmax=False):
        a = {'bufferView': add(arr.tobytes(), target), 'componentType': ctype, 'count': int(len(arr)), 'type': typ}
        if minmax:
            a['min'] = arr.min(0).tolist()
            a['max'] = arr.max(0).tolist()
        accs.append(a)
        return len(accs) - 1

    images, textures, materials = [], [], []
    for m in mats:
        mat = {'name': m.name, 'pbrMetallicRoughness': {'baseColorFactor': m.color, 'metallicFactor': 0.0, 'roughnessFactor': 1.0}}
        if m.double:
            mat['doubleSided'] = True
        if m.image is not None:
            buf = io.BytesIO()
            m.image.convert('RGB').save(buf, 'JPEG', quality=quality)
            images.append({'bufferView': add(buf.getvalue()), 'mimeType': 'image/jpeg'})
            textures.append({'source': len(images) - 1})
            mat['pbrMetallicRoughness']['baseColorTexture'] = {'index': len(textures) - 1}
        materials.append(mat)

    meshes, nodes = [], []
    for p in parts:
        at = {'POSITION': add_acc(p.pos.astype(np.float32), 'VEC3', 5126, 34962, True)}
        if p.nrm is not None:
            at['NORMAL'] = add_acc(p.nrm.astype(np.float32), 'VEC3', 5126, 34962)
        if p.uv is not None:
            at['TEXCOORD_0'] = add_acc(p.uv.astype(np.float32), 'VEC2', 5126, 34962)
        ind = add_acc(p.idx.astype(np.uint32).ravel(), 'SCALAR', 5125, 34963)
        meshes.append({'name': p.name, 'primitives': [{'attributes': at, 'indices': ind, 'material': p.mat}]})
        nodes.append({'name': p.name, 'mesh': len(meshes) - 1})

    j = {'asset': {'version': '2.0', 'generator': 'ricks tools/glb/glbio.py'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}],
         'nodes': nodes, 'meshes': meshes, 'materials': materials, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': off}]}
    if images:
        j['images'], j['textures'] = images, textures
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    binc = b''.join(blobs)
    out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(binc)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(binc), 0x004E4942) + binc
    open(path, 'wb').write(out)
