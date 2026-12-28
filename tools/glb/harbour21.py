"""harbour21.py: cut and recolour the nine Sketchfab downloads for the harbour of video 21 (the upside-down cannon).

Run from ricks/:  .venv/bin/python tools/glb/harbour21.py [name ...]     (names: RECIPES below; 'preview' renders the sheet)
Reads the uncut downloads in models_src/sketchfab/kits/harbour21/<folder>/<folder>.glb (untrusted data: only parsed, nothing in them runs),
cuts triangles with meshoptimizer (simplify.mjs), and writes small GLBs to public/models/kits/harbour21/. The look: bright
flat colours, no shine - every part is one flat glTF material (no textures, no normal/roughness/metal maps, metal 0,
roughness 1), materials named by role ('hull', 'glass'...) so the kit can find them; one node per role. Metres, y up,
the model's front along +x, centred on x/z with its bottom on y 0. manifest.json beside the models holds each file's
size, triangles and notes (yard heights, deck, bed height...). Credits in public/models/CREDITS.md."""
from __future__ import annotations
import json, math, os, subprocess, sys, tempfile
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import glbio  # noqa: E402
from glbio import Part, Mat  # noqa: E402
from models import ROOT, src, cut, arr, hsv, lum, place, ground, keep_tris, tri_uv_colour, components  # noqa: E402

OUT = os.path.join(ROOT, 'public', 'models', 'kits', 'harbour21')
MANIFEST = os.path.join(OUT, 'manifest.json')
PREVIEW = os.path.join(ROOT, 'out', '21_models_preview.jpg')


# ---------------------------------------------------------------- helpers
def lin(h: str) -> list[float]:
    """#rrggbb (sRGB) -> a linear glTF baseColorFactor, so three.js and Blender show the hex itself"""
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return [round(float(v), 5) for v in c] + [1.0]


def face_normals(p: Part) -> np.ndarray:
    t = p.pos[p.idx]
    n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)


def vertex_normals(pos: np.ndarray, idx: np.ndarray) -> np.ndarray:
    t = pos[idx]
    fn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])  # area weighted
    n = np.zeros_like(pos)
    for k in range(3):
        np.add.at(n, idx[:, k], fn)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)


def merge(name: str, parts: list[Part]) -> Part:
    """one part from many (no UVs: the colour is the material's); normals kept, made where a part has none"""
    pos, nrm, idx, off = [], [], [], 0
    for p in parts:
        pos.append(p.pos)
        nrm.append(p.nrm if p.nrm is not None else vertex_normals(p.pos, p.idx))
        idx.append(p.idx + off)
        off += len(p.pos)
    return Part(name, np.concatenate(pos), np.concatenate(nrm), None, np.concatenate(idx), 0)


def split(p: Part, roles: np.ndarray) -> dict[str, Part]:
    """per-triangle role names -> one compact part per role"""
    return {r: keep_tris(p, roles == r) for r in np.unique(roles) if r}


def flat(groups: dict[str, list[Part]], colours: dict[str, str]) -> tuple[list[Part], list[Mat]]:
    """one node and one flat material per role, in the order of colours"""
    parts, mats = [], []
    for role, col in colours.items():
        ps = [p for p in groups.get(role, []) if len(p.idx)]
        if not ps:
            continue
        q = merge(role, ps)
        q.mat = len(mats)
        mats.append(Mat(role, None, lin(col), True))
        parts.append(q)
    return parts, mats


def weld(p: Part, digits: int = 5) -> Part:
    """merge vertices at the same position (no UVs or normals kept) and drop the triangles that collapse"""
    _, first, inv = np.unique(np.round(p.pos, digits), axis=0, return_index=True, return_inverse=True)
    idx = inv.ravel()[p.idx]
    ok = (idx[:, 0] != idx[:, 1]) & (idx[:, 1] != idx[:, 2]) & (idx[:, 0] != idx[:, 2])
    return glbio.compact(Part(p.name, p.pos[first], None, None, idx[ok], p.mat))


def crease_normals(p: Part, angle: float = 40.0) -> Part:
    """smooth normals that break at edges sharper than angle (deg): each corner gets the area-weighted normals of the
    faces round its vertex that lie within angle of its own face; corners with the same vertex and normal are shared"""
    t = p.pos[p.idx]
    fa = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    fn = fa / (np.linalg.norm(fa, axis=1, keepdims=True) + 1e-12)
    cos = math.cos(math.radians(angle))
    order = np.argsort(p.idx.ravel(), kind='stable')
    corners_v = p.idx.ravel()[order]
    starts = np.searchsorted(corners_v, np.arange(len(p.pos)))
    ends = np.searchsorted(corners_v, np.arange(len(p.pos)), side='right')
    cn = np.zeros((len(p.idx) * 3, 3))
    for v in range(len(p.pos)):
        cs = order[starts[v]:ends[v]]  # corner ids round vertex v
        if not len(cs):
            continue
        f = cs // 3
        near = (fn[f] @ fn[f].T) >= cos
        cn[cs] = near.astype(float) @ fa[f]
    cn /= np.linalg.norm(cn, axis=1, keepdims=True) + 1e-12
    key = np.c_[p.idx.ravel(), np.round(cn, 3)]
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    vid = p.idx.ravel()[first]
    return Part(p.name, p.pos[vid], cn[first], None, inv.ravel().reshape(-1, 3), p.mat)


def reduce(parts: list[Part], ratios: dict[str, float], error: float = 0.01) -> list[Part]:
    """weld each part, cut it with simplify.mjs (ratios by part name, '*' for any), then crease normals. The downloads
    are flat-shaded (every face has its own vertices), which meshoptimizer cannot collapse until they are welded."""
    tmp = tempfile.mkdtemp()
    welded = [weld(p) for p in parts]
    for i, p in enumerate(welded):
        p.mat = 0
    glbio.write(os.path.join(tmp, 'in.glb'), welded, [Mat('m')])
    json.dump({**{f'={k}' if k != '*' else '*': v for k, v in ratios.items()}, '_error': error},
              open(os.path.join(tmp, 'rules.json'), 'w'))
    subprocess.run(['node', os.path.join(os.path.dirname(__file__), 'simplify.mjs'), os.path.join(tmp, 'in.glb'),
                    os.path.join(tmp, 'out.glb'), os.path.join(tmp, 'rules.json')], check=True)
    cut_parts, _ = glbio.read(os.path.join(tmp, 'out.glb'))
    res = []
    for old, q in zip(parts, cut_parts):
        q = crease_normals(glbio.compact(q))
        q.mat, q.name = old.mat, old.name
        res.append(q)
    return res


def group(roles_parts: list[dict[str, Part]]) -> dict[str, list[Part]]:
    g: dict[str, list[Part]] = {}
    for d in roles_parts:
        for r, p in d.items():
            g.setdefault(r, []).append(p)
    return g


def transform(parts: list[Part], scale: float = 1.0, rot_y: float = 0.0) -> list[Part]:
    """scale and turn (about y) every part, then centre the group on x/z with its bottom on y 0"""
    return ground([place(p, scale, rot_y) for p in parts])


def rot_x(p: Part, a: float) -> Part:
    c, s = math.cos(a), math.sin(a)
    r = np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
    return Part(p.name, p.pos @ r.T, None if p.nrm is None else p.nrm @ r.T, p.uv, p.idx, p.mat)


def rot_z(p: Part, a: float) -> Part:
    c, s = math.cos(a), math.sin(a)
    r = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
    return Part(p.name, p.pos @ r.T, None if p.nrm is None else p.nrm @ r.T, p.uv, p.idx, p.mat)


def bbox(parts: list[Part]) -> tuple[np.ndarray, np.ndarray]:
    allp = np.concatenate([p.pos for p in parts])
    return allp.min(0), allp.max(0)


def save(name: str, parts: list[Part], mats: list[Mat], notes: dict | None = None) -> None:
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name)
    glbio.write(path, parts, mats)
    lo, hi = bbox(parts)
    tris = int(sum(len(p.idx) for p in parts))
    entry = {'size_m': [round(float(v), 3) for v in hi - lo], 'triangles': tris,
             'nodes': {p.name: int(len(p.idx)) for p in parts}, 'kB': os.path.getsize(path) // 1024}
    if notes:
        entry['notes'] = notes
    man = json.load(open(MANIFEST)) if os.path.exists(MANIFEST) else {}
    man[name] = entry
    json.dump(dict(sorted(man.items())), open(MANIFEST, 'w'), indent=2)
    print(f'wrote {os.path.relpath(path, ROOT)}: {tris} triangles, size {(hi - lo).round(2)} m, {entry["kB"]} kB;',
          ', '.join(f'{k}:{v}' for k, v in entry['nodes'].items()))
    if notes:
        print('  notes', json.dumps(notes))


# ---------------------------------------------------------------- 1. the ship
SHIP_DROP = ('Sphere_Sky', 'Bird', 'Fish', 'Sea+Land', 'Island', 'Haengkoeje', 'TopArm', 'TravelShip', 'WaterClose',
             'Cloud', 'Cube.021', 'Cube.035', 'VRFloor', 'Plane_Flag', 'Sail', 'Head_AAA', 'ShipDetails.006', 'Net_0')
SHIP_MASTS = ('Mast_AAA_0', 'MastFront_AAA_0', 'ShipDetails.005_AAA_0')
SHIP_COLOURS = {'hull': '#8a5a32', 'wale': '#f2c037', 'deck': '#c99a5a', 'mast': '#6b4428', 'trim': '#b8452e',
                'wood': '#b9743c', 'rope': '#c9a46a', 'iron': '#2a2c30', 'glass': '#a9cdf0', 'gold': '#f2c037',
                'green': '#2fb36a', 'cream': '#f4ead2'}
# the 6 x 10 palette atlas (material_2) cell -> role: (row, col) from the top left
SHIP_CELLS = {**{(r, c): 'cream' for r in (0, 1) for c in range(6)}, (6, 0): 'skin', (7, 2): 'cream', (7, 3): 'cream',
              (7, 4): 'skin', (7, 5): 'skin', (2, 0): 'glass', (4, 3): 'glass', (4, 4): 'glass', (2, 2): 'dark',
              (2, 4): 'gold', (3, 0): 'gold', (3, 1): 'gold', (4, 1): 'green', (4, 2): 'green',
              **{(r, c): 'dark' for r in (5,) for c in range(5)}, (6, 4): 'dark', (6, 5): 'dark', (5, 5): 'red',
              (8, 1): 'red', (8, 2): 'red', (8, 3): 'red', (8, 0): 'tan', **{(9, c): 'tan' for c in range(6)},
              (4, 0): 'grey', (6, 1): 'grey', (6, 2): 'grey', (6, 3): 'grey', (7, 0): 'grey', (7, 1): 'grey',
              (8, 4): 'grey', (8, 5): 'grey'}


def ship_cells(p: Part) -> np.ndarray:
    uv = p.uv[p.idx].mean(1)
    cu = np.clip((uv[:, 0] % 1 * 6).astype(int), 0, 5)
    cv = np.clip((uv[:, 1] % 1 * 10).astype(int), 0, 9)
    return np.array([SHIP_CELLS.get((int(r), int(c)), 'grey') for r, c in zip(cv, cu)])


def square_yards(p: Part) -> tuple[Part, float, list]:
    """turn a mast part about its own vertical axis so its yards lie square across the ship (the download braces them
    ~15 deg); returns the part, the turn (deg) and the yards' (y centre, half length) in file units"""
    comp = components(p)
    yards, mast = [], None
    for k in np.unique(comp):
        v = p.pos[p.idx[comp == k]].reshape(-1, 3)
        ext = v.max(0) - v.min(0)
        if ext[1] < 0.5 and np.hypot(ext[0], ext[2]) > 3:
            yards.append(v)
        elif mast is None or ext[1] > mast[1][1] - mast[0][1]:
            mast = (v.min(0), v.max(0), v)
    allv = np.concatenate(yards)[:, [0, 2]]
    xz = allv - allv.mean(0)
    w, vec = np.linalg.eigh(xz.T @ xz)
    d = vec[:, np.argmax(w)]
    ang = math.atan2(d[1], d[0])
    if ang > math.pi / 2:
        ang -= math.pi
    elif ang < -math.pi / 2:
        ang += math.pi
    pivot = mast[2].mean(0)
    q = place(place(p, offset=(-pivot[0], 0, -pivot[2])), 1.0, ang)
    q = place(q, offset=(pivot[0], 0, pivot[2]))
    info = [(float(y[:, 1].mean()), float(np.hypot(*(y.max(0) - y.min(0))[[0, 2]]) / 2)) for y in yards]
    return q, math.degrees(ang), sorted(info)


SHIP_RATIOS = {'mast': 0.4, 'iron': 0.3, 'wood': 0.4, 'trim': 0.5, 'deck': 0.6, 'rope': 0.5, 'green': 0.3,
               'gold': 0.6, 'cream': 0.6}


def deck_levels(deck: Part, step: float = 2.0) -> list[dict]:
    """the walking deck along the ship: for each 2 m slice of x, the height (0.1 m bins) with the most up-facing deck
    area and the highest such floor with >= 1 m2"""
    t = deck.pos[deck.idx]
    fa = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    area = np.linalg.norm(fa, axis=1) / 2
    up = fa[:, 1] / (2 * area + 1e-12) > 0.9
    c = t.mean(1)
    res = []
    for x0 in np.arange(np.floor(c[up, 0].min() / step) * step, c[up, 0].max(), step):
        m = up & (c[:, 0] >= x0) & (c[:, 0] < x0 + step)
        if area[m].sum() < 1.0:
            continue
        bins = np.round(c[m, 1], 1)
        per = {float(y): float(area[m][bins == y].sum()) for y in np.unique(bins)}
        top = max((y for y, a_ in per.items() if a_ >= 1.0), default=max(per, key=per.get))
        res.append({'x': [round(float(x0), 1), round(float(x0 + step), 1)], 'main_y': max(per, key=per.get), 'top_y': top})
    return res


def hull_shell(parts: list[Part]) -> tuple[np.ndarray, np.ndarray]:
    """the hull base (the biggest loose piece of the big mesh): its half beam |x| per 0.25 file-unit z slice"""
    p = max((q for q in parts if q.name == 'ShipDetails_AAA_0'), key=lambda q: len(q.idx))
    comp = components(p)
    keys, n = np.unique(comp, return_counts=True)
    v = p.pos[p.idx[comp == keys[np.argmax(n)]]].reshape(-1, 3)
    zs = np.arange(v[:, 2].min(), v[:, 2].max() + 0.25, 0.25)
    hb = np.array([np.abs(v[np.abs(v[:, 2] - z) < 0.4, 0]).max(initial=0.0) for z in zs])
    return zs, hb


def on_shell(v: np.ndarray, shell: tuple[np.ndarray, np.ndarray], margin: float = 0.45) -> bool:
    """a piece lies on the outer skin when most of its vertices sit within margin of the hull's half beam (or on the
    transom)"""
    zs, hb = shell
    beam = np.interp(v[:, 2], zs, hb)
    side = np.abs(v[:, 0]) > beam - margin
    stern = v[:, 2] < zs[0] + 2 * margin  # the transom planks face aft
    return bool(np.mean(side | stern) > 0.6)


def ship() -> None:
    """the pirate ship's hull, decks, masts, yards, rails, cabins and rigging; the sea, island, sky, birds, people, sails
    and flag dropped, the yards squared, ~25k triangles, recoloured flat; hull 30 m, bow +x, keel on y 0"""
    parts, _ = glbio.read(src('ship_lord00120'))
    parts = [p for p in parts if not any(d in p.name for d in SHIP_DROP)]
    roles_parts, yards, turns = [], {}, {}
    shell = hull_shell(parts)
    hull_len = None
    for p in parts:
        c = p.pos[p.idx].mean(1)
        p = keep_tris(p, (np.abs(c[:, 0]) < 12) & (np.abs(c[:, 2]) < 25))  # a far landmark rides in the big mesh
        if not len(p.idx):
            continue
        if p.name in SHIP_MASTS:
            p, turn, info = square_yards(p)
            mz = float(p.pos[:, 2].mean())
            turns[p.name], yards[p.name] = turn, (mz, info)
            roles_parts.append({'mast': p})
            continue
        if p.name.startswith('Garner'):
            roles_parts.append({'rope': p})
            continue
        cell = ship_cells(p)
        comp = components(p)
        up = face_normals(p)[:, 1] > 0.75
        roles = np.full(len(p.idx), '', dtype=object)
        sizes = np.bincount(np.unique(comp, return_inverse=True)[1].ravel())
        keys = np.unique(comp)
        hull_key = keys[np.argmax(sizes)] if p.name == 'ShipDetails_AAA_0' and sizes.max() > 2000 else None
        for k in keys:
            m = comp == k
            v = p.pos[p.idx[m]].reshape(-1, 3)
            ext = v.max(0) - v.min(0)
            cm = cell[m]
            if (cm == 'skin').any():
                continue  # the sleeping pirate on the main deck
            if np.sort(ext)[1] < 0.25 and ext.max() > 2.5 and (cm == 'grey').mean() > 0.5:
                if ext[0] < 1.0:
                    roles[m] = 'rope'  # a stay on the centreline (the braces off to the side are dropped)
                continue
            if ext[2] > 25 and ext[1] < 1.6 and (cm == 'red').mean() > 0.5:
                roles[m] = 'wale'
                continue
            if k == hull_key:
                hull_len = float(ext[2])
                r = np.where(np.isin(cm, ('red',)), 'trim', 'hull')
                r = np.where(np.isin(cm, ('dark', 'tan')) & up[m], 'deck', r)
                roles[m] = r
                continue
            if (cm == 'tan').mean() > 0.5 and up[m].mean() < 0.3 and on_shell(v, shell):
                roles[m] = np.where(cm == 'red', 'trim', 'hull')  # the outer plank strakes laid over the hull shell
                continue
            if ext[2] > 6 and ext[1] < 1.2 and ext[0] < 1.0 and v[:, 1].min() > 2.5:
                roles[m] = 'mast'  # the bowsprit
                continue
            r = np.select([cm == 'dark', cm == 'red', cm == 'tan', cm == 'grey', cm == 'glass', cm == 'gold',
                           cm == 'green', cm == 'cream'],
                          ['mast', 'trim', 'wood', 'iron', 'glass', 'gold', 'green', 'cream'], 'wood').astype(object)
            r = np.where(np.isin(cm, ('dark', 'tan')) & up[m], 'deck', r)
            roles[m] = r
        roles_parts.append(split(p, roles))
    g = group(roles_parts)
    s = 30.0 / hull_len
    lo0, _ = bbox([q for v in g.values() for q in v])
    flat_parts, mats = flat(g, SHIP_COLOURS)
    flat_parts = reduce(flat_parts, SHIP_RATIOS)
    placed = [place(q, s, math.pi / 2) for q in flat_parts]  # file +z (the bow) -> +x
    lo, hi = bbox(placed)
    off = np.array([-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2])
    placed = [place(q, offset=off) for q in placed]

    def to_y(y: float) -> float:
        return round((y - lo0[1]) * s, 2)

    def to_x(z: float) -> float:
        return round(z * s + off[0], 2)
    hull = next(q for q in placed if q.name == 'hull')
    hy = hull.pos[:, 1]
    widths = [(float(y), float(np.ptp(hull.pos[(hy > y - 0.1) & (hy < y + 0.1), 2])) if ((hy > y - 0.1) & (hy < y + 0.1)).any() else 0.0)
              for y in np.arange(0.1, 3.0, 0.1)]
    wmax = max(w for _, w in widths)
    widen = next(y for y, w in widths if w > 0.9 * wmax)
    names = {'MastFront_AAA_0': 'fore', 'Mast_AAA_0': 'main', 'ShipDetails.005_AAA_0': 'mizzen'}
    masts = {names[k]: {'x': to_x(mz), 'yards': [{'y': to_y(y), 'half_span': round(h * s, 2)} for y, h in info],
                        'top_y': None} for k, (mz, info) in yards.items()}
    mast_part = next(q for q in placed if q.name == 'mast')
    for k, v in masts.items():
        near = np.abs(mast_part.pos[:, 0] - v['x']) < 0.6
        v['top_y'] = round(float(mast_part.pos[near, 1].max()), 2)
    hull_x = hull.pos[:, 0]
    notes = {'frame': 'bow +x, keel bottom on y 0, centred on the whole bbox (bowsprit included), file scale x%.3f' % s,
             'hull_x_range': [round(float(hull_x.min()), 2), round(float(hull_x.max()), 2)],
             'hull_beam_m': round(float(np.ptp(hull.pos[:, 2])), 2),
             'deck_y_main': to_y(1.42),
             'waterline_y_suggested': to_y(0.0), 'hull_widens_at_y': round(widen, 2),
             'masts': dict(sorted(masts.items(), key=lambda kv: -kv[1]['x'])),
             'yards_squared_deg': {names[k]: round(v, 1) for k, v in turns.items()},
             'dropped': 'sea, island, sky, clouds, birds, fish, far ships, water plane, the animation, captain + '
                        'fishing pirate + sleeping pirate (with his head), all sails, the flag, the side braces, a '
                        'yellow lantern card, the hammock. No skull emblem found in the download (the flag is a '
                        'VR-showcase logo, the sails plain grey).'}
    deck = next(q for q in placed if q.name == 'deck')
    notes['deck_by_x'] = deck_levels(deck)
    save('ship.glb', placed, mats, notes)



# ---------------------------------------------------------------- 2. rowboats
ROWBOAT_HULLS = {'orange': '#ff7a24', 'green': '#2fb36a', 'yellow': '#ffcf2a', 'purple': '#8a4fd8'}


def rowboat() -> None:
    """four recoloured rowboats, 4 m long, bow +x, keel on y 0 (the oar blades dip ~5 cm below it, into the water):
    the 6-column palette's planks (in and out) in the boat colour, the gunwale rim cream, thwarts and oars warm wood,
    oarlocks iron"""
    parts, _ = glbio.read(src('rowboat_muyaya'))
    boat = next(p for p in parts if p.name.startswith('Boat'))
    col = np.clip((boat.uv[boat.idx].mean(1)[:, 0] % 1 * 6).astype(int), 0, 5)
    comp = components(boat)
    rim = np.zeros(len(boat.idx), bool)
    for k in np.unique(comp[col == 1]):  # the light-wood column holds the gunwale rim (runs the whole length) and thwarts
        m = (comp == k) & (col == 1)
        if np.ptp(boat.pos[boat.idx[m]].reshape(-1, 3)[:, 0]) > 0.6 * np.ptp(boat.pos[:, 0]):
            rim |= m
    roles = np.where(col == 1, np.where(rim, 'rim', 'thwart'), np.where(col == 2, 'iron', 'hull')).astype(object)
    g = group([split(boat, roles), {'oars': merge('oars', [p for p in parts if p.name.startswith('paddle')])}])
    lo, hi = boat.pos.min(0), boat.pos.max(0)
    s = 4.0 / (hi[0] - lo[0])
    keel = lo[1]
    for name, hull in ROWBOAT_HULLS.items():
        fp, mats = flat(g, {'hull': hull, 'rim': '#f4ead2', 'thwart': '#b07a42', 'oars': '#b07a42', 'iron': '#2a2c30'})
        fp = [place(q, s, math.pi) for q in fp]  # the pointed bow is at -x in the file
        blo, bhi = bbox(fp)
        off = (-(blo[0] + bhi[0]) / 2, -keel * s, -(blo[2] + bhi[2]) / 2)
        fp = [place(q, offset=off) for q in fp]
        hull_part = next(q for q in fp if q.name == 'hull')
        notes = {'frame': 'bow +x, keel on y 0, centred on the bbox with the oars out',
                 'hull_size_m': [round(float(v), 2) for v in np.ptp(hull_part.pos, 0)],
                 'gunwale_y': round(float(hull_part.pos[:, 1].max()), 2),
                 'oar_blades_min_y': round(float(bbox(fp)[0][1]), 2)}
        save(f'rowboat_{name}.glb', fp, mats, notes)


# ---------------------------------------------------------------- 3. the cart
CART_RAILS = ('cube.004', 'cube.005', 'cube.007', 'cube.008', 'cube.009', 'cube.010', 'cube.013')
CART_IRON = ('cube.020', 'Cylinder.002')


def cart() -> None:
    """the two-wheeled cart, its barrels off, 2.4 m long overall (shafts to +x), wheels on y 0: warm wood bed, shafts and
    wheels, darker side rails and stakes, iron tyres, hub pins and axle brackets"""
    parts, mats = glbio.read(src('cart_unalaltindag'))
    a = arr(mats[0].image)
    roles_parts = []
    for p in parts:
        if 'barrel' in p.name:
            continue
        base = p.name.split('_low')[0]
        if base in CART_RAILS:
            roles_parts.append({'rails': p})
        elif base in CART_IRON:
            roles_parts.append({'iron': p})
        elif base == 'Cylinder.004':  # a wheel: the grey band of the map is its iron tyre
            h = hsv(tri_uv_colour(p, a)[None])[0]
            roles_parts.append(split(p, np.where(h[:, 1] < 0.25, 'tyres', 'wood').astype(object)))
        else:
            roles_parts.append({'wood': p})
    g = group(roles_parts)
    lo, hi = bbox([q for v in g.values() for q in v])
    s = 2.4 / (hi[2] - lo[2])
    fp, mats = flat(g, {'wood': '#c4884a', 'rails': '#8a5a32', 'tyres': '#2a2a30', 'iron': '#2a2a30'})
    fp = transform(fp, s, math.pi / 2)  # the shafts point to file +z
    bed = max(float(p.pos[:, 1].max()) for p in parts if p.name.split('_low')[0] in
              ('cube.014', 'cube.015', 'cube.016', 'cube.017', 'cube.018', 'cube.019'))
    bed_y = (bed - lo[1]) * s
    beds = [place(p, s, math.pi / 2) for p in parts if p.name.split('_low')[0] in ('cube.014', 'cube.019', 'cube.018')]
    tyre = next(q for q in fp if q.name == 'tyres')
    notes = {'frame': 'shafts +x, wheels on y 0, centred on the bbox (shafts included)',
             'bed_top_y': round(bed_y, 3), 'wheel_diameter_m': round(float(np.ptp(tyre.pos[:, 1])), 2),
             'bed_x_span_m': round(float(np.ptp(np.concatenate([b.pos for b in beds])[:, 0])), 2),
             'note': '2.4 m is the whole cart with its shafts; the plank bed alone is shorter (bed_x_span_m)'}
    save('cart.glb', fp, mats, notes)


# ---------------------------------------------------------------- 4. the street lamp
def lamp() -> None:
    """the street lamp, 3.6 m tall, ~1.5k triangles: near-black iron, the panes a separate warm 'glass' material"""
    parts, mats = glbio.read(src('lamp_fameproductions'))
    p = parts[0]
    c = tri_uv_colour(p, arr(mats[0].image))
    h = hsv(c[None])[0]
    roles = np.where((h[:, 2] > 0.72) & (h[:, 1] < 0.15), 'glass', 'iron').astype(object)
    fp, mats = flat(group([split(p, roles)]), {'iron': '#20222a', 'glass': '#ffd98a'})
    fp = reduce(fp, {'iron': 0.47, 'glass': 1.0}, 0.01)
    lo, hi = bbox(fp)
    fp = transform(fp, 3.6 / (hi[1] - lo[1]))
    glass = next(q for q in fp if q.name == 'glass')
    notes = {'frame': 'post on y 0, centred', 'glass_y': [round(float(glass.pos[:, 1].min()), 2), round(float(glass.pos[:, 1].max()), 2)]}
    save('lamp.glb', fp, mats, notes)


# ---------------------------------------------------------------- 5. the anchor
def anchor() -> None:
    """the anchor, 1.5 m tall, standing on its crown, flat near-black iron (a rust tint would need vertex colours or a
    map; left flat). The flat profile lies in the y-z plane (0.14 m thick in x)"""
    parts, _ = glbio.read(src('anchor_tepidgames'))
    fp, mats = flat({'iron': parts}, {'iron': '#2a2c30'})
    lo, hi = bbox(fp)
    fp = transform(fp, 1.5 / (hi[1] - lo[1]))
    save('anchor.glb', fp, mats, {'frame': 'upright, crown on y 0, arms spread along z, ring at the top'})


# ---------------------------------------------------------------- 6. the binoculars
def binoculars() -> None:
    """the binoculars, 0.18 m wide, objectives to +x (the file has them to -x): body navy, eyecups, focus wheel and
    pins brass (the file's yellow objective hoods and brown eyepiece tubes), lenses pale blue; the hanging strap, strap loops and lens covers dropped"""
    parts, mats = glbio.read(src('binoculars_willhenniker'))
    a = arr(mats[0].image)
    rp = []
    for p in parts:
        if p.name.startswith(('Strap', 'Covers')):
            continue
        if p.name.startswith('Binoculars'):
            h = hsv(tri_uv_colour(p, a)[None])[0]
            body = (h[:, 0] > 100) & (h[:, 0] < 220)  # the green covering; the yellow hoods and brown eyepieces: brass
            rp.append(split(p, np.where(body, 'body', 'brass').astype(object)))
        elif p.name.startswith('Lens'):
            rp.append({'lens': p})
        else:
            rp.append({'brass': p})
    g = group(rp)
    lo, hi = bbox([q for v in g.values() for q in v])
    fp, mats = flat(g, {'body': '#24407a', 'brass': '#d9a441', 'lens': '#a9cdf0'})
    fp = transform(fp, 0.18 / (hi[2] - lo[2]), math.pi)
    lens = next(q for q in fp if q.name == 'lens')
    save('binoculars.glb', fp, mats, {'forward_axis': '+x (objective lenses at +x, eyecups at -x)',
                                      'lens_x': round(float(lens.pos[:, 0].mean()), 3),
                                      'frame': 'barrels along x, side by side along z, centred, bottom on y 0'})


# ---------------------------------------------------------------- 7. the bicycle
BIKE_FRAME = ('Object002', 'Object003', 'Object004', 'Object005', 'Object006', 'Object007', 'Object008', 'Object009',
              'Object033', 'Object034', 'Cylinder036')
BIKE_WHEELS = ('Object014', 'Object054')


def bicycle() -> None:
    """the bicycle, 1.75 m long, front wheel to +x, upright on its tyres: frame and fork teal, tyres near-black, saddle
    brown, handlebar silver with dark grips, spokes, rims, chain, cranks and pedals silver"""
    parts, _ = glbio.read(src('bicycle_tolotedesign'))
    rp = []
    for p in parts:
        base = p.name.split('__')[0]
        if base in BIKE_FRAME:
            rp.append({'frame': p})
        elif base == 'Object010':
            rp.append({'saddle': p})
        elif base in BIKE_WHEELS:
            lo, hi = p.pos.min(0), p.pos.max(0)
            c = (lo + hi) / 2
            t = p.pos[p.idx].mean(1)
            r = np.hypot(t[:, 1] - c[1], t[:, 2] - c[2])
            rp.append(split(p, np.where(r > (hi[1] - lo[1]) / 2 - 3.1, 'tyres', 'metal').astype(object)))
        elif base == 'Cylinder037':
            t = p.pos[p.idx].mean(1)
            mid = (p.pos[:, 0].min() + p.pos[:, 0].max()) / 2
            rp.append(split(p, np.where(np.abs(t[:, 0] - mid) > 19, 'tyres', 'metal').astype(object)))
        else:
            rp.append({'metal': p})
    g = group(rp)
    lo, hi = bbox([q for v in g.values() for q in v])
    fp, mats = flat(g, {'frame': '#1fb3a8', 'tyres': '#1d1d22', 'saddle': '#7a4a2a', 'metal': '#c9ccd3'})
    fp = transform(fp, 1.75 / (hi[2] - lo[2]), math.pi / 2)  # the front wheel is at file +z
    save('bicycle.glb', fp, mats, {'frame': 'front wheel +x, tyres on y 0, centred', 'note': 'grips share the tyre material'})


# ---------------------------------------------------------------- 8. the barrel
def barrel() -> None:
    """the cartoon barrel, 0.9 m tall, its ground disc dropped: staves and lids warm wood, hoops dark plum iron"""
    parts, mats = glbio.read(src('barrel_brysew'))
    p = next(q for q in parts if q.name == 'Object_0')
    c = tri_uv_colour(p, arr(mats[p.mat].image))
    side = np.abs(face_normals(p)[:, 1]) < 0.35  # the lids' dark grain lines are not hoops
    t = p.pos[p.idx].mean(1)
    ax = (p.pos.min(0) + p.pos.max(0)) / 2
    r = np.hypot(t[:, 0] - ax[0], t[:, 2] - ax[2])
    outer = r > 0.8 * r.max()  # a dark crack on the lid's inner wall is not a hoop either
    roles = np.where((lum(c) < 75) & side & outer, 'hoops', 'staves').astype(object)
    fp, mats = flat(group([split(p, roles)]), {'staves': '#b9743c', 'hoops': '#3e2c3a'})
    lo, hi = bbox(fp)
    fp = transform(fp, 0.9 / (hi[1] - lo[1]))
    save('barrel.glb', fp, mats, {'frame': 'upright, centred, bottom on y 0'})


# ---------------------------------------------------------------- 9. the rope coil
def rope() -> None:
    """the rope coil, 0.7 m across, flat hemp"""
    parts, _ = glbio.read(src('rope_avramania'))
    fp, mats = flat({'rope': parts}, {'rope': '#d8b878'})
    lo, hi = bbox(fp)
    fp = transform(fp, 0.7 / max(hi[0] - lo[0], hi[2] - lo[2]))
    save('rope.glb', fp, mats, {'frame': 'lying flat, centred, bottom on y 0; the loose end trails out of the coil'})



# ---------------------------------------------------------------- the contact sheet
def preview(views: tuple[str, ...] = ('34',), out: str = PREVIEW, extra: tuple = (('ship.glb', 'side'),)) -> None:
    """render every GLB in harbour21/ with Blender (harbour21_preview.py: orthographic, flat studio light) and lay them
    out on one labelled sheet with each model's size and triangles from the manifest"""
    from PIL import Image, ImageDraw, ImageFont
    names = sorted(f for f in os.listdir(OUT) if f.endswith('.glb'))
    tmp = tempfile.mkdtemp()
    args = [f'{n[:-4]}={os.path.join(OUT, n)}' for n in names]
    script = os.path.join(os.path.dirname(__file__), 'harbour21_preview.py')
    subprocess.run(['blender', '-b', '--factory-startup', '-P', script, '--', tmp, ','.join(views), *args], check=True,
                   stdout=subprocess.DEVNULL)
    tiles = [(n, v) for n in names for v in views]
    for n, v in extra:  # the ship is small at 3/4: add its broadside
        if n in names and (n, v) not in tiles:
            subprocess.run(['blender', '-b', '--factory-startup', '-P', script, '--', tmp, v, f'{n[:-4]}={os.path.join(OUT, n)}'],
                           check=True, stdout=subprocess.DEVNULL)
            tiles.append((n, v))
    man = json.load(open(MANIFEST))
    tw, th, cols = 480, 360, 4
    rows = (len(tiles) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * tw, rows * (th + 40)), 'white')
    d = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 17)
    except OSError:
        font = ImageFont.load_default()
    for i, (n, v) in enumerate(tiles):
        x, y = (i % cols) * tw, (i // cols) * (th + 40)
        sheet.paste(Image.open(os.path.join(tmp, f'{n[:-4]}_{v}.png')).convert('RGB').resize((tw, th), Image.LANCZOS), (x, y + 40))
        e = man.get(n, {})
        size = ' x '.join(f'{c:.2f}' for c in e.get('size_m', []))
        d.text((x + 8, y + 2), f'{n}  ({v})', fill='black', font=font)
        d.text((x + 8, y + 21), f'{size} m, {e.get("triangles", "?")} tris', fill='#555555', font=font)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sheet.save(out, 'JPEG', quality=88)
    print('wrote', os.path.relpath(out, ROOT))


RECIPES = {'ship': ship, 'rowboat': rowboat, 'cart': cart, 'lamp': lamp, 'anchor': anchor, 'binoculars': binoculars,
           'bicycle': bicycle, 'barrel': barrel, 'rope': rope}
TOOLS = {'preview': preview}

if __name__ == '__main__':
    for k in (sys.argv[1:] or [*RECIPES, 'preview']):
        print('==', k)
        {**RECIPES, **TOOLS}[k]()
