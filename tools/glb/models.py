"""models.py: cut the eleven Sketchfab downloads for the Napoleonic kit (video 20) into public/models.

Run from ricks/:  .venv/bin/python tools/glb/models.py [name ...]
Reads the uncut downloads in models_src/sketchfab/<kind>/<folder>/<folder>.glb (kept out of the bundle), cuts triangles with
meshoptimizer (simplify.mjs, index buffer only), and writes small flat GLBs (glbio.write: colour map only, as JPEG, no
normal, roughness or metal maps) or plain colour maps for the tiling textures. Every part is moved to metres with its
own frame (named in each recipe) so the kit places it with no wrapper nodes. All models are CC BY 4.0 - credits in
public/models/CREDITS.md."""
from __future__ import annotations
import json, math, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
import glbio  # noqa: E402
from glbio import Part, Mat  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC, OUT = os.path.join(ROOT, 'models_src'), os.path.join(ROOT, 'public', 'models')


# ---------------------------------------------------------------- helpers
# where each download's outputs live in public/ :
# texture packs write into public/textures/<kind>/, models into public/models/<kind>/<folder>/
OUT_DIRS = {
    'woodpack_pasindu': 'textures/wood', 'bridgekit_simplepolygon': 'textures/wood', 'woodfloor_jenny77': 'textures/floor',
    'plaster_remidoes': 'textures/wall',
    'barrels_riper': 'models/props/barrels_riper', 'cannon_menofmena': 'models/props/cannon_menofmena',
    'chandelier_vyacheslav': 'models/props/chandelier_vyacheslav', 'medievalprops_richmond': 'models/props/medievalprops_richmond',
    'hay_polyone': 'models/props/hay_polyone', 'house_milekhin': 'models/buildings/house_milekhin',
    'townhouses_xsaevy': 'models/buildings/townhouses_xsaevy', 'horse_maxdesign': 'models/animals/horse_maxdesign',
}
RENAME = {('woodfloor_jenny77', 'floor.jpg'): 'wood_floor.jpg', ('barrels_riper', 'barrel_hoop.jpg'): '../../../textures/metal/barrel_hoop.jpg'}
TEX = os.path.join(ROOT, 'public', 'textures')


def src(folder: str) -> str:
    """the uncut download: models_src/sketchfab/<kind>/[kit/]<folder>/<folder>.glb"""
    for base, dirs, _ in os.walk(os.path.join(SRC, 'sketchfab')):
        if folder in dirs:
            return os.path.join(base, folder, folder + '.glb')
    raise FileNotFoundError(f'no download folder {folder} under models_src/sketchfab')


def out(folder: str, name: str) -> str:
    d = os.path.join(ROOT, 'public', OUT_DIRS.get(folder, os.path.join('models', folder)))
    path = os.path.normpath(os.path.join(d, RENAME.get((folder, name), name)))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    return path


def cut(folder: str, rules: dict) -> str:
    """simplify.mjs on the download; returns the path of the cut (still uncompacted) file"""
    tmp = tempfile.mkdtemp()
    rp, op = os.path.join(tmp, 'rules.json'), os.path.join(tmp, 'cut.glb')
    json.dump(rules, open(rp, 'w'))
    subprocess.run(['node', os.path.join(os.path.dirname(__file__), 'simplify.mjs'), src(folder), op, rp], check=True)
    return op


def hexrgb(h: str) -> np.ndarray:
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float64)


def arr(im: Image.Image) -> np.ndarray:
    return np.asarray(im.convert('RGB')).astype(np.float64)


def img(a: np.ndarray) -> Image.Image:
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def lum(a: np.ndarray) -> np.ndarray:
    return a @ np.array([0.299, 0.587, 0.114])


def tint(a: np.ndarray, col: str, k: float, mask: np.ndarray | None = None, lo: float = 0.0, hi: float = 9.0) -> np.ndarray:
    """recolour to col keeping the light-dark detail at strength k: out = col * (1 + k (L / mean L - 1)), clipped to
    [lo, hi] times col; only where mask (all pixels when None)"""
    L = lum(a)
    m = np.ones(L.shape, bool) if mask is None else mask
    n = L / max(L[m].mean(), 1e-6)
    f = np.clip(1 + k * (n - 1), lo, hi)
    res = a.copy()
    res[m] = (hexrgb(col)[None, :] * f[m][:, None])
    return res


def hsv(a: np.ndarray) -> np.ndarray:
    """h in degrees, s and v in 0-1"""
    h = np.asarray(img(a).convert('HSV')).astype(np.float64)
    return np.stack([h[..., 0] * 360 / 255, h[..., 1] / 255, h[..., 2] / 255], -1)


def flatten(a: np.ndarray, size: int = 5, blur: float = 1.2) -> np.ndarray:
    """the 'flattened colour map': a median filter folds fine noise into broad areas, a light blur softens their edges"""
    return arr(img(a).filter(ImageFilter.MedianFilter(size)).filter(ImageFilter.GaussianBlur(blur)))


def resize(im: Image.Image, n: int) -> Image.Image:
    return im if im.size[0] <= n else im.resize((n, n), Image.LANCZOS)


def place(p: Part, scale: float = 1.0, rot_y: float = 0.0, offset=(0.0, 0.0, 0.0)) -> Part:
    """scale, then turn about y (radians, right-handed), then move"""
    c, s = math.cos(rot_y), math.sin(rot_y)
    r = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    pos = (p.pos * scale) @ r.T + np.array(offset)
    nrm = None if p.nrm is None else p.nrm @ r.T
    return Part(p.name, pos, nrm, p.uv, p.idx, p.mat)


def ground(parts: list[Part], mode: str = 'bottom') -> list[Part]:
    """move the group so its footprint centre is at x = z = 0 and its bottom (or top, for a hanging piece) at y = 0"""
    allp = np.concatenate([p.pos for p in parts])
    lo, hi = allp.min(0), allp.max(0)
    off = (-(lo[0] + hi[0]) / 2, -(lo[1] if mode == 'bottom' else hi[1]), -(lo[2] + hi[2]) / 2)
    return [place(p, offset=off) for p in parts]


def keep_tris(p: Part, keep: np.ndarray) -> Part:
    return glbio.compact(Part(p.name, p.pos, p.nrm, p.uv, p.idx[keep], p.mat))


def tri_uv_colour(p: Part, a: np.ndarray) -> np.ndarray:
    """the colour map under each triangle's UV centroid"""
    uv = p.uv[p.idx].mean(1)
    h, w = a.shape[:2]
    return a[np.clip(((uv[:, 1] % 1) * h).astype(int), 0, h - 1), np.clip(((uv[:, 0] % 1) * w).astype(int), 0, w - 1)]


def components(p: Part) -> np.ndarray:
    """the connected loose part of each triangle (vertices joined by position, so UV seams do not split a part)"""
    _, inv = np.unique(np.round(p.pos, 4), axis=0, return_inverse=True)
    inv = inv.ravel()
    par = np.arange(inv.max() + 1)

    def find(a: int) -> int:
        while par[a] != a:
            par[a] = par[par[a]]
            a = par[a]
        return a
    for tri in inv[p.idx]:
        for u, v in ((tri[0], tri[1]), (tri[1], tri[2])):
            ru, rv = find(u), find(v)
            if ru != rv:
                par[ru] = rv
    return np.array([find(inv[t[0]]) for t in p.idx])


def save_jpg(a: np.ndarray, path: str, q: int = 88) -> None:
    img(a).save(path, 'JPEG', quality=q)
    print('wrote', os.path.relpath(path, ROOT))


def report(path: str, parts: list[Part]) -> None:
    allp = np.concatenate([p.pos for p in parts])
    print(f'wrote {os.path.relpath(path, ROOT)}: {sum(len(p.idx) for p in parts)} triangles, size {(allp.max(0) - allp.min(0)).round(2)} m,',
          f'{os.path.getsize(path) // 1024} kB; parts', ', '.join(f'{p.name}:{len(p.idx)}' for p in parts))


# ---------------------------------------------------------------- tiling textures (colour maps only)
def wood_textures() -> None:
    """deck boards (woodpack planks, honey), the court floor + wainscot (woodfloor, honey, soft seams), the bridge's
    rails, posts and bents (the bridge kit's plank band, chocolate)"""
    _, mats = glbio.read(src('woodpack_pasindu'))
    a = arr(mats[0].image)
    for i, (x0, x1) in enumerate([(10, 496), (528, 1014)]):  # the two long planks on the sheet's top row
        crop = flatten(a[8:298, x0:x1], 3, 0.6)
        save_jpg(tint(crop, '#bf8a4a', 0.85, lo=0.55, hi=1.25), out('woodpack_pasindu', f'plank{i}.jpg'))
        # GRADE v12 palette (kit-docs 27): weathered grey boards, the neutral field of a bridge frame
        save_jpg(tint(crop, '#9c968c', 0.85, lo=0.55, hi=1.25), out('woodpack_pasindu', f'plank{i}_grey.jpg'))
    _, mats = glbio.read(src('woodfloor_jenny77'))
    a = flatten(arr(mats[0].image), 3, 0.6)
    # the seams are near black: k 0.4 puts them ~35 % under the honey boards, the grain stays within a few per cent
    save_jpg(tint(a, '#bf8a4a', 0.4, lo=0.65, hi=1.15), out('woodfloor_jenny77', 'floor.jpg'))
    _, mats = glbio.read(src('bridgekit_simplepolygon'))
    a = flatten(arr(mats[0].image)[384:1020, :], 3, 0.6)  # the horizontal plank band under the end-grain row
    save_jpg(tint(a, '#b5743a', 0.85, lo=0.6, hi=1.25), out('bridgekit_simplepolygon', 'beam.jpg'))
    save_jpg(tint(a, '#7a726a', 0.85, lo=0.6, hi=1.25), out('bridgekit_simplepolygon', 'beam_grey.jpg'))


def plaster_textures() -> None:
    """the trim sheet's plaster, not tileable (the kit mirrors its repeat): court red, the guardhouse's Habsburg yellow and a
    white (GRADE v12 palette),
    trowel marks kept within 8 % of the base colour"""
    _, mats = glbio.read(src('plaster_remidoes'))
    a = flatten(arr(mats[0].image), 3, 1.0)
    for name, col in (('red', '#a8262a'), ('yellow', '#e2b84e'), ('white', '#ece8e0')):
        save_jpg(tint(a, col, 0.9, lo=0.92, hi=1.08), out('plaster_remidoes', f'plaster_{name}.jpg'))


# ---------------------------------------------------------------- props
def hay() -> None:
    """one tied straw roll (frame: long axis x, centred, bottom on y 0) and the haystack (centred, bottom on y 0), in m"""
    parts, mats = glbio.read(src('hay_polyone'))
    roll = next(p for p in parts if 'HayRoll_Straw01' in p.name)
    stack = next(p for p in parts if 'HayCock' in p.name)
    # the roll lies turned in the file: its long axis (the xz direction of greatest spread) goes onto x
    xz = roll.pos[:, [0, 2]] - roll.pos[:, [0, 2]].mean(0)
    w, v = np.linalg.eigh(xz.T @ xz)
    ax = v[:, np.argmax(w)]
    roll = place(roll, 1.0, math.atan2(ax[1], ax[0]))
    roll = ground([roll])[0]
    roll.name = 'roll'
    stack = ground([stack])[0]
    stack.name = 'stack'
    a = flatten(arr(mats[0].image), 3, 0.8)
    m = Mat('straw', resize(img(tint(a, '#e8b93c', 0.8, lo=0.55, hi=1.3)), 1024))
    roll.mat = stack.mat = 0
    path = out('hay_polyone', 'hay.glb')
    glbio.write(path, [roll, stack], [m])
    report(path, [roll, stack])


def barrel() -> None:
    """one barrel cut to ~1.2k triangles, 1 m tall (frame: axis y, centred, bottom on y 0); the bung lug cut off, the
    grape emblem painted out with the plain lid, the hoop studs dropped, staves #b9743c, hoops dark iron"""
    parts, mats = glbio.read(cut('barrels_riper', {'=barrel_low_Material_0': 0.33}))
    p = next(q for q in parts if q.name == 'barrel_low_Material_0')
    # the ring handle on the side: the loose parts of 20+ triangles whose centre stands out past 1.3 m from the axis
    # (the axis: the centre of the bottom rim); the hoop studs are loose parts too, but of < 20 triangles after the cut
    comp = components(p)
    y0, y1 = p.pos[:, 1].min(), p.pos[:, 1].max()
    foot = p.pos[p.pos[:, 1] < y0 + 0.05 * (y1 - y0)]
    axis = (foot.min(0) + foot.max(0)) / 2
    drop = np.zeros(len(p.idx), bool)
    for k in np.unique(comp):
        m = comp == k
        ctr = p.pos[p.idx[m]].reshape(-1, 3).mean(0)
        if np.hypot(ctr[0] - axis[0], ctr[2] - axis[2]) > 1.3:
            drop |= m  # the handle (20+ triangles) and the hoop studs (the cut squashes them into spikes)
    p = keep_tris(p, ~drop)
    lo, hi = p.pos.min(0), p.pos.max(0)
    p = ground([place(p, 1.0 / (hi[1] - lo[1]))])[0]
    p.name = 'barrel'
    a = arr(mats[0].image)
    # paint out the grape emblem: the plain planked lid (centre 723, 429) copied over the emblem lid (224, 870)
    yy, xx = np.mgrid[-92:93, -92:93]
    disc = xx ** 2 + yy ** 2 <= 92 ** 2
    patch = a[429 - 92:429 + 93, 723 - 92:723 + 93]
    tgt = a[870 - 92:870 + 93, 224 - 92:224 + 93]
    tgt[disc] = patch[disc]
    h = hsv(a)
    wood = (h[..., 1] > 0.22) & (h[..., 0] < 60)
    a = tint(a, '#b9743c', 0.75, wood, lo=0.45, hi=1.35)
    a = tint(a, '#3e3c42', 0.6, ~wood, lo=0.5, hi=1.4)
    m = Mat('barrel', resize(img(flatten(a, 3, 0.6)), 1024))
    p.mat = 0
    path = out('barrels_riper', 'barrel.glb')
    glbio.write(path, [p], [m])
    report(path, [p])


# the cannon's 71 meshes by what they are (Object_N = mesh N), from a labelled preview of the download
CANNON_BRONZE = [0, 31]
CANNON_BORE = [11]
CANNON_SPOKES = [10, 51]
CANNON_WOOD = [1, 2, 54, 6, 53, 13, 24, 26, 27, 28, 32, 37]
CANNON_AMMO = list(range(57, 71))


def cannon() -> None:
    """the framed gun on the bank, ~6k triangles, the loose ammunition dropped; parts named bronze_/wood_/iron_/bore_/
    spokes_ so the kit colours them (the download has no texture). Frame like the kit Cannon: muzzle along +x, the axle
    on x = 0 along z, wheels on y = 0, wheel 1.12 m across"""
    rules = {f'=Object_{i}': 0.12 for i in (0, 3, 56, 14, 16, 18, 34, 44, 47, 49, 50, 31, 28, 21, 6, 53, 4, 52, 9, 36)}
    rules['*'] = 0.5
    parts, _ = glbio.read(cut('cannon_menofmena', rules))
    keep = []
    for p in parts:
        i = int(p.name.split('_')[1])
        if i in CANNON_AMMO:
            continue
        kind = 'bronze' if i in CANNON_BRONZE else 'bore' if i in CANNON_BORE else 'spokes' if i in CANNON_SPOKES else 'wood' if i in CANNON_WOOD else 'iron'
        p = glbio.compact(p)
        p.name = f'{kind}_{i}'
        p.uv, p.mat = None, 0
        keep.append(p)
    # the muzzle points to -z in the file, the axle is at z -1.12, the wheels' foot at y -1.04
    s = 1.12 / 2.03
    keep = [place(place(p, offset=(0, 1.04, 1.12)), s, -math.pi / 2) for p in keep]
    path = out('cannon_menofmena', 'cannon.glb')
    glbio.write(path, keep, [Mat('cannon', None, [1, 1, 1, 1], True)])
    report(path, keep)


def townhouses() -> None:
    """the two townhouses, cut as far as meshoptimizer goes without breaking the facades (~5-7k each; a sloppy cut to
    2.5k tore the UV seams) (frame: facade to +z, footprint centred, foot on y 0, file metres): the
    pink one cream, the blue-purple roofs and the glass mansard red tile, the striped awning cut off, the shop window
    painted over with wall"""
    parts, mats = glbio.read(cut('townhouses_xsaevy', {'=Object_0': 0.43, '=Object_1': 0.33}))
    res = []
    for p in parts:
        a = arr(mats[p.mat].image)
        h = hsv(a)
        col = tri_uv_colour(p, a)
        ch = hsv(col[None, :, :])[0]
        y = p.pos[p.idx].mean(1)[:, 1]
        awning = (ch[:, 0] > 70) & (ch[:, 0] < 150) & (ch[:, 1] > 0.45) & (y < 3.4) & (y > 2.0)
        awning |= (ch[:, 1] < 0.08) & (ch[:, 2] > 0.85) & (y < 3.4) & (y > 2.4) & (p.pos[p.idx].mean(1)[:, 2] > 0.3)
        p = keep_tris(p, ~awning)
        pink = (h[..., 1] > 0.15) & (h[..., 1] < 0.5) & ((h[..., 0] > 320) | (h[..., 0] < 12)) & (h[..., 2] > 0.5)
        roof = (h[..., 0] > 215) & (h[..., 0] < 290) & (h[..., 1] > 0.2)
        a = tint(a, '#efdcb0', 0.6, pink, lo=0.85, hi=1.1)
        a = tint(a, '#b8452e', 0.7, roof, lo=0.7, hi=1.2)
        # the shop window (the dark pane low on the pink house) gets the wall's texel
        if p.name == 'Object_1':
            tc = tri_uv_colour(p, a)
            yy = p.pos[p.idx].mean(1)[:, 1]
            dark = (lum(tc) < 40) & (yy < 2.6) & (yy > 0.3)
            wall_uv = np.argwhere(pink)
            wv = wall_uv[len(wall_uv) // 2]
            uv = p.uv.copy()
            for t in np.where(dark)[0]:
                uv[p.idx[t]] = [(wv[1] + 0.5) / a.shape[1], (wv[0] + 0.5) / a.shape[0]]
            p.uv = uv
        mats[p.mat].image = resize(img(a), 512)
        res.append(p)
    # each house on its own footprint
    out_parts = []
    for p, name in zip(res, ('yellow', 'cream')):
        q = ground([p])[0]
        q.name = name
        out_parts.append(q)
    path = out('townhouses_xsaevy', 'townhouses.glb')
    glbio.write(path, out_parts, [Mat(m.name, m.image) for m in mats])
    report(path, out_parts)


def inn() -> None:
    """the riverside inn, ~5k triangles (frame: gable facade to +z, centred, foot on y 0, file metres), its turret and
    the arched bridge to it cut off, colours +30 % saturation, the roof #d8452a"""
    parts, mats = glbio.read(cut('house_milekhin', {'*': 0.36}))
    p = parts[0]
    x = p.pos[p.idx].mean(1)[:, 0]
    p = keep_tris(p, x > INN_CUT_X)
    p = ground([p])[0]
    p.name = 'inn'
    a = arr(mats[0].image)
    h = hsv(a)
    hs = np.asarray(img(a).convert('HSV')).astype(np.float64)
    hs[..., 1] = np.clip(hs[..., 1] * 1.3, 0, 255)
    a = arr(Image.fromarray(hs.astype(np.uint8), 'HSV'))
    roof = ((h[..., 0] < 25) | (h[..., 0] > 340)) & (h[..., 1] > 0.25) & (h[..., 2] > 0.2)
    a = tint(a, '#d8452a', 0.7, roof, lo=0.6, hi=1.25)
    m = Mat('inn', resize(img(flatten(a, 3, 0.5)), 1024))
    p.mat = 0
    path = out('house_milekhin', 'inn.glb')
    glbio.write(path, [p], [m])
    report(path, [p])


INN_CUT_X = -5.3


def chandelier() -> None:
    """the brass chandelier, ~3k triangles (frame: hangs from its ceiling cup at y 0, centred, 1 m tall), gold #d9a441,
    the candles unlit wax"""
    parts, mats = glbio.read(cut('chandelier_vyacheslav', {'*': 0.32}))
    p = parts[0]
    lo, hi = p.pos.min(0), p.pos.max(0)
    p = ground([place(p, 1.0 / (hi[1] - lo[1]))], 'top')[0]
    p.name = 'chandelier'
    a = arr(mats[0].image)
    h = hsv(a)
    brass = h[..., 1] > 0.3
    a = tint(a, '#d9a441', 0.6, brass, lo=0.7, hi=1.2)
    a = tint(a, '#f2e8d0', 0.3, ~brass, lo=0.85, hi=1.1)
    m = Mat('chandelier', resize(img(a), 512))
    p.mat = 0
    path = out('chandelier_vyacheslav', 'chandelier.glb')
    glbio.write(path, [p], [m])
    report(path, [p])


MEDIEVAL_KEEP = {'MESH_Wagon_MAT_TrimSheet_Wood_0': 'handcart', 'MESH_Fence_01_MAT_TrimSheet_Wood_0': 'fence',
                 'MESH_Crate_01_MAT_TrimSheet_Wood_0': 'crate', 'MESH_BarrelAndCrates_MAT_TrimSheet_Wood_0': 'stack',
                 'MESH_HayBaleStack_01_MAT_Props_Straw_0': 'bales'}


def medieval() -> None:
    """bank clutter: the handcart, a fence, a crate, a barrel-and-crates stack and a bale stack (each centred, foot on
    y 0, metres; the handcart's shafts along +x as in the file), the wood trim sheet toned toward the kit's wood"""
    parts, mats = glbio.read(cut('medievalprops_richmond', {'MESH_Wagon': 0.5, 'MESH_BarrelAndCrates': 0.5}))
    res = []
    for p in parts:
        if p.name not in MEDIEVAL_KEEP:
            continue
        q = ground([p])[0]
        q.name = MEDIEVAL_KEEP[p.name]
        res.append(q)
    used = sorted({p.mat for p in res})
    remap = {m: i for i, m in enumerate(used)}
    new_mats = []
    for m in used:
        a = arr(mats[m].image)
        if 'Wood' in mats[m].name:
            h = hsv(a)
            a = tint(a, '#9a7656', 0.85, (h[..., 1] > 0.25), lo=0.5, hi=1.35)
        elif 'Straw' in mats[m].name:
            a = tint(a, '#e2b448', 0.8, lo=0.55, hi=1.3)
        new_mats.append(Mat(mats[m].name, resize(img(a), 1024)))
    for p in res:
        p.mat = remap[p.mat]
    path = out('medievalprops_richmond', 'props.glb')
    glbio.write(path, res, new_mats)
    report(path, res)


def leaf_detail() -> None:
    """a grey leaf-detail map for the poplar crowns, from the CC0 Poly Haven leafy_grass scan already on disk (public/
    textures): its light-dark pattern only, mean ~0.86, so a crown's own colour multiplies it"""
    a = arr(Image.open(os.path.join(TEX, 'ground', 'leafy_grass_diff.jpg')).resize((512, 512), Image.LANCZOS))
    g = tint(a, '#dcdcdc', 0.75, lo=0.55, hi=1.16)
    save_jpg(g, os.path.join(TEX, 'foliage', 'leaf_detail.jpg'))


def barrel_hoops() -> None:
    """DETAIL v12 (kit-docs 28): the cut barrel's texture with a pale edge along the top of each iron hoop (the hoop
    strip is u 0-135 px of the 1024 map: the lower hoop's top edge at u 3, the upper hoop's at u 97), for GlbBarrel
    finish. Painted on the map so the light sits on the hoops themselves, not on a separate ring."""
    _, mats = glbio.read(out('barrels_riper', 'barrel.glb'))
    a = arr(mats[0].image).copy()
    edge = hexrgb('#a4a6b2')
    for u0, u1 in ((0, 9), (88, 98)):
        a[:, u0:u1] = a[:, u0:u1] * 0.25 + edge * 0.75
    save_jpg(a, out('barrels_riper', 'barrel_hoop.jpg'), q=92)


def calm_floors() -> None:
    """DETAIL v12 (kit-docs 28 rule 4: the floor in front of the characters under 6 detail units): the grey deck boards
    and the CC0 dirt with a quarter of the grain contrast and the fine grain folded into broad areas. The kit doubles
    the boards' tile length, so the grain is larger as well."""
    _, mats = glbio.read(src('woodpack_pasindu'))
    a = arr(mats[0].image)
    for i, (x0, x1) in enumerate([(10, 496), (528, 1014)]):
        # 0.14 of the grain (0.22 left the close guards shot at 9.6 detail units, the wide bridge at 6.0)
        crop = flatten(a[8:298, x0:x1], 7, 3.5)
        save_jpg(tint(crop, '#9c968c', 0.14, lo=0.9, hi=1.08), out('woodpack_pasindu', f'plank{i}_calm.jpg'))
    # the dirt scan tiles; blur with wrap-around so it still tiles, then a quarter of its contrast round the mean
    d = arr(Image.open(os.path.join(TEX, 'ground', 'dirt_floor_diff.jpg')))
    n = d.shape[0]
    big = np.tile(d, (3, 3, 1))
    big = arr(img(big).filter(ImageFilter.GaussianBlur(n / 160)))[n:2 * n, n:2 * n]
    m = big.reshape(-1, 3).mean(0)
    calm = m + 0.25 * (big - m)
    path = os.path.join(TEX, 'ground', 'dirt_floor_calm.jpg')
    save_jpg(calm, path)
    print('wrote', os.path.relpath(path, ROOT))


RECIPES = {'leaf': leaf_detail, 'wood': wood_textures, 'plaster': plaster_textures, 'hay': hay, 'barrel': barrel, 'cannon': cannon,
           'townhouses': townhouses, 'inn': inn, 'chandelier': chandelier, 'medieval': medieval, 'calm': calm_floors, 'hoops': barrel_hoops}

if __name__ == '__main__':
    for k in (sys.argv[1:] or RECIPES):
        print('==', k)
        RECIPES[k]()
