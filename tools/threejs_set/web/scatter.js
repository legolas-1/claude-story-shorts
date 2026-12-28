// Small ground dressing for a set (the reference Shorts study 43, change 14; 2026-12-23): pebbles, shells, seaweed tufts and
// driftwood bits on the open ground the frames look at. Nothing here is in the .blend: the page (page.js, query
// `scatter`, part of `sz`) places it from the export alone, the same way on every run:
//   where     on objects named ground_*, above the highest sea level of the frames, in view (within 35 m) of at least
//             one of the frames `scf` (0-299), never under a standing piece of the set (its footprint; rails, tracks
//             and buffers with a wider margin), never where a person of the take stands
//   how many  one seeded candidate per 0.22 m cell of the world (so a camera change never reshuffles the beach); the
//             density is the one that puts `perView` (200) pieces in the middle wide view of those that hold ground
//   what      by the ground's height over the sea: a wrack line of seaweed, shells and pebbles in clumps just above
//             the water, a few pieces on the wet bank, pebbles in patches on the dry beach, more (and the driftwood)
//             at the foot of walls and piers
//   look      generated shapes in the set's own shingle material, colour times a per-piece tint (value and hue +-15 %),
//             sizes +-15 % round their kind's, nothing taller than 0.12 m; they cast and take shadows, no ink line
import * as THREE from 'three/webgpu';

export const SCATTER_MATERIAL = /shingle|pebble|gravel|sand/i;
const GROUND = /^ground_/, WATER = /^(water|sea)/i, RAIL = /(rail(?!ing)|track|buffer)/i;
const KEEP_NEAR = Number(new URLSearchParams(globalThis.location?.search || '').get('sckeep') ?? 1.3);   // sckeep=0.5: the keep-off before phase R3
const KEEP_OFF = { pebble: KEEP_NEAR, shell: KEEP_NEAR, weed: Math.max(2.0, KEEP_NEAR), wood: Math.max(2.0, KEEP_NEAR) };   // metres from any camera spot, by kind: 1.2 m clear (a pebble 0.4 m from the lens is 150 px wide) + 0.1 for the spots' rounding
const CELL = 0.22, RANGE = 35, VARY = 0.15;
// display colours per kind with their shares; the tint is this colour over the material's own base colour
const COLOURS = {
  pebble: [['#cdb78d', 0.34], ['#8f8c88', 0.28], ['#e8e4d8', 0.16], ['#5f5d61', 0.12], ['#9c6a44', 0.10]],
  shell: [['#efe6d6', 0.5], ['#e6c9b8', 0.25], ['#d9d3cb', 0.25]],
  weed: [['#6f6b2c', 0.45], ['#7d5a2e', 0.3], ['#58733a', 0.25]],   // lighter since the sun moved behind the lens (phase R3): in front light the dark ones were black stars
  wood: [['#b7a993', 0.5], ['#9d8c76', 0.25], ['#c6bba8', 0.25]],
};
const VARIANTS = { pebble: 3, shell: 1, weed: 2, wood: 2 };
// shares of pebble, shell, weed, wood by zone
const MIX = { wrack: [0.38, 0.27, 0.31, 0.04], wet: [0.60, 0.30, 0.09, 0.01], dry: [0.90, 0.045, 0.025, 0.03], foot: [0.80, 0.04, 0.06, 0.10] };
const KINDS = ['pebble', 'shell', 'weed', 'wood'];

const hash = (ix, iz, seed) => {
  let h = (Math.imul(ix, 0x27d4eb2d) ^ Math.imul(iz, 0x165667b1) ^ Math.imul(seed, 0x9e3779b1)) | 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0;
};
const mulberry = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (list, r) => { let a = 0; for (let i = 0; i < list.length; i++) { a += list[i]; if (r < a) return i; } return list.length - 1; };
// smooth value noise in 0..1 on a lattice of `period` metres: where the dry beach's pebbles gather
function patches(x, z, period, seed) {
  const gx = x / period, gz = z / period, ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
  const s = (t) => t * t * (3 - 2 * t), at = (a, b) => hash(a, b, seed + 101) / 4294967296;
  const top = at(ix, iz) + (at(ix + 1, iz) - at(ix, iz)) * s(fx), bot = at(ix, iz + 1) + (at(ix + 1, iz + 1) - at(ix, iz + 1)) * s(fx);
  return top + (bot - top) * s(fz);
}

// the base colour of a kit material (bsk/mats.plain: a colour times a noise), linear
function baseColour(graph) {
  for (const n of Object.values(graph?.nodes || {})) {
    if (n.type !== 'MIX') continue;
    const a = n.in.find((s) => s.n === 'A' && Array.isArray(s.v) && s.v.length === 4 && s.v[0] + s.v[1] + s.v[2] > 0);
    if (a) return a.v.slice(0, 3);
  }
  const b = Object.values(graph?.nodes || {}).find((n) => n.type === 'BSDF_PRINCIPLED')?.in.find((s) => s.n === 'Base Color');
  return b && Array.isArray(b.v) ? b.v.slice(0, 3) : [0.6, 0.5, 0.35];
}

/**
 * Where the pieces go. Pure data in, pure data out (no renderer), so it can be checked without a browser.
 * @param {object} o
 * @param {object} o.data scene.json of the export
 * @param {ArrayBuffer} o.geo geo.bin
 * @param {Float32Array|null} o.FM frames.bin (the moving objects' matrices per frame), NM objects a frame
 * @param {THREE.Matrix4} o.CONV Blender Z-up to three.js Y-up
 * @param {number[]} o.frames export frame indices the dressing is made for (the sea's highest level over them)
 * @param {{mw: THREE.Matrix4, fov: number, wide: boolean}[]} o.cams cameras of those frames (world matrix, vertical fov in degrees)
 * @param {number[][]} o.people places people stand at in those frames ([x, y, z], three.js)
 * @returns {{material: string, seed: number, kinds: Object<string, {count: number, m: Float32Array, tint: Float32Array}>, stats: object}|null}
 */
export function placeScatter({ data, geo, FM, NM, CONV, frames, cams, people = [], aspect = 9 / 16, seed = 23, perView = 200 }) {
  const material = Object.keys(data.materials).find((n) => SCATTER_MATERIAL.test(n));
  if (!material || !cams.length) return null;
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), v = new THREE.Vector3(), movingAt = new Map(data.moving.map((n, i) => [n, i]));
  const worldOf = (o, k) => (o.moving && FM && k !== null ? M.multiplyMatrices(CONV, M2.fromArray(FM, (k * NM + movingAt.get(o.name)) * 16)) : M.multiplyMatrices(CONV, M2.fromArray(o.m)));
  const boxOf = (o, k) => {
    const d = data.meshes[o.mesh], b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity }; worldOf(o, k);
    for (let c = 0; c < 8; c++) {
      v.set(c & 1 ? d.max[0] : d.min[0], c & 2 ? d.max[1] : d.min[1], c & 4 ? d.max[2] : d.min[2]).applyMatrix4(M);
      b.x0 = Math.min(b.x0, v.x); b.x1 = Math.max(b.x1, v.x); b.y0 = Math.min(b.y0, v.y); b.y1 = Math.max(b.y1, v.y); b.z0 = Math.min(b.z0, v.z); b.z1 = Math.max(b.z1, v.z);
    }
    return b;
  };
  const isWater = (o) => (o.mats || []).some((m) => m && WATER.test(m)) || WATER.test(o.name);

  // the ground's upward faces, in the world
  const tris = [];
  for (const o of data.objects) {
    if (!GROUND.test(o.name) || !o.cam || o.moving) continue;
    const d = data.meshes[o.mesh], vb = new Float32Array(geo, d.v[0], d.v[1]), ib = new Uint32Array(geo, d.i[0], d.i[1]); worldOf(o, null);
    for (let t = 0; t + 2 < ib.length; t += 3) {
      const p = [0, 1, 2].map((j) => v.fromArray(vb, ib[t + j] * 10).applyMatrix4(M).toArray());
      const ux = p[1][0] - p[0][0], uy = p[1][1] - p[0][1], uz = p[1][2] - p[0][2], wx = p[2][0] - p[0][0], wy = p[2][1] - p[0][1], wz = p[2][2] - p[0][2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const len = Math.hypot(nx, ny, nz);
      if (len < 1e-12) continue;
      nx /= len; ny /= len; nz /= len; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
      if (ny < 0.5) continue;   // sides and steep bevels hold nothing
      tris.push({ p, n: [nx, ny, nz], x0: Math.min(p[0][0], p[1][0], p[2][0]), x1: Math.max(p[0][0], p[1][0], p[2][0]), z0: Math.min(p[0][2], p[1][2], p[2][2]), z1: Math.max(p[0][2], p[1][2], p[2][2]) });
    }
  }
  if (!tris.length) return null;
  const heightAt = (x, z) => {
    let best = null;
    for (const t of tris) {
      if (x < t.x0 || x > t.x1 || z < t.z0 || z > t.z1) continue;
      const [a, b, c] = t.p, den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(den) < 1e-12) continue;
      const wa = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / den, wb = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / den, wc = 1 - wa - wb;
      if (wa < -1e-6 || wb < -1e-6 || wc < -1e-6) continue;
      const y = wa * a[1] + wb * b[1] + wc * c[1];
      if (!best || y > best.y) best = { y, n: t.n };
    }
    return best;
  };

  // the sea's highest level over the frames, and what stands on the ground
  let seaY = -Infinity;
  for (const o of data.objects) if (o.cam && isWater(o)) for (const k of o.moving && FM ? frames : [null]) seaY = Math.max(seaY, boxOf(o, k).y1);
  const blockers = [];
  for (const o of data.objects) {
    if (!o.cam || o.moving || GROUND.test(o.name) || isWater(o)) continue;
    const b = boxOf(o, null); if ((b.x1 - b.x0) * (b.z1 - b.z0) > 400) continue;   // land masses, not things
    blockers.push({ ...b, pad: (o.mats || []).some((m) => m && RAIL.test(m)) ? 0.25 : 0.1 });
  }
  const stood = new Set(), cellOf = (x) => Math.floor(x / CELL);
  for (const key of new Set(people.map((p) => `${Math.round(p[0] * 10)},${Math.round(p[2] * 10)}`))) {
    const [px, pz] = key.split(',').map((q) => Number(q) / 10), r = 0.45;
    for (let ix = cellOf(px - r); ix <= cellOf(px + r); ix++) for (let iz = cellOf(pz - r); iz <= cellOf(pz + r); iz++) stood.add(`${ix},${iz}`);
  }

  // cameras: a point is in view when it is in front, inside the picture and within RANGE
  const views = cams.map((c) => ({ inv: new THREE.Matrix4().copy(c.mw).invert().elements, ty: Math.tan(c.fov * Math.PI / 360), wide: c.wide, x: c.mw.elements[12], z: c.mw.elements[14] }));
  const sees = (w, x, y, z) => {
    const e = w.inv, cz = -(e[2] * x + e[6] * y + e[10] * z + e[14]); if (cz < 0.3 || cz > RANGE) return false;
    const cx = e[0] * x + e[4] * y + e[8] * z + e[12], cy = e[1] * x + e[5] * y + e[9] * z + e[13];
    return Math.abs(cy) <= cz * w.ty && Math.abs(cx) <= cz * w.ty * aspect;
  };
  const counted = views.some((w) => w.wide) ? views.map((w, j) => (w.wide ? j : -1)).filter((j) => j >= 0) : views.map((w, j) => j);
  const xs = views.map((w) => w.x), zs = views.map((w) => w.z);
  // where the camera stands (to 0.1 m): nothing large lies at the lens's feet, where one weed would fill a corner
  const spots = [...new Set(views.map((w) => `${Math.round(w.x * 10)},${Math.round(w.z * 10)}`))].map((k) => k.split(',').map((n) => Number(n) / 10));
  const lensGap = (x, z) => Math.min(...spots.map(([cx, cz]) => Math.hypot(x - cx, z - cz)));
  const ix0 = cellOf(Math.min(...xs) - RANGE), ix1 = cellOf(Math.max(...xs) + RANGE), iz0 = cellOf(Math.min(...zs) - RANGE), iz1 = cellOf(Math.max(...zs) + RANGE);

  // candidates: one per cell, everything about it from the cell's own hash
  const cand = [];
  for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
    if (stood.has(`${ix},${iz}`)) continue;
    const rnd = mulberry(hash(ix, iz, seed)), x = (ix + rnd()) * CELL, z = (iz + rnd()) * CELL, pri = rnd();
    const g = heightAt(x, z); if (!g) continue;
    const hs = g.y - seaY; if (hs < 0.07) continue;   // in the wash or under water
    const seen = []; let any = false;
    for (let j = 0; j < views.length; j++) if (sees(views[j], x, g.y, z)) { any = true; if (views[j].wide || counted.length === views.length) seen.push(j); }
    if (!any) continue;
    let blocked = false, foot = false;
    for (const b of blockers) {
      if (b.y0 > g.y + 0.35 || b.y1 < g.y + 0.02) continue;
      const dx = Math.max(b.x0 - x, 0, x - b.x1), dz = Math.max(b.z0 - z, 0, z - b.z1);
      if (dx <= b.pad && dz <= b.pad) { blocked = true; break; }
      if (dx * dx + dz * dz < 1.2 * 1.2) foot = true;
    }
    if (blocked) continue;
    const zone = hs < 0.32 ? 'wrack' : hs < 0.75 ? 'wet' : foot ? 'foot' : 'dry';
    const p = patches(x, z, 3.5, seed), weight = zone === 'wrack' ? 0.2 + 0.6 * patches(x, z, 2.2, seed + 7) : zone === 'wet' ? 0.22 : Math.min(1, (0.25 + 0.75 * p * p) * (foot ? 1.8 : 1));
    cand.push({ x, y: g.y, z, n: g.n, pri, weight, zone, seen, rnd, gap: lensGap(x, z) });
  }
  if (!cand.length) return null;

  // the density that puts perView pieces in the middle wide view (of those that hold ground: a view of sea or sky,
  // or a passing frame of a whip, does not count; one long look down the beach does not thin the rest)
  const tally = (D) => { const c = new Map(counted.map((j) => [j, 0])); for (const q of cand) if (q.pri < q.weight * D) for (const j of q.seen) c.set(j, c.get(j) + 1); return [...c.values()]; };
  const middle = (c) => { const o = [...c].sort((x, y) => x - y); return o.length ? o[o.length >> 1] : 0; };
  const room = tally(Infinity), typical = middle(room.filter((n) => n > 0)), holds = room.map((n) => n > 0 && n >= typical * 0.25);
  const held = (D) => tally(D).filter((_, i) => holds[i]);
  let lo = 0, hi = 1;
  for (let n = 0; n < 30; n++) { const mid = (lo + hi) / 2; if (middle(held(mid)) > perView) hi = mid; else lo = mid; }
  const D = hi, per = held(D).sort((x, y) => x - y);

  // the pieces
  const lists = {}; for (const k of KINDS) for (let i = 0; i < VARIANTS[k]; i++) lists[k + i] = { m: [], tint: [] };
  const col = new THREE.Color(), base = baseColour(data.materials[material]), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), nv = new THREE.Vector3(), e = new THREE.Euler();
  const vary = (r) => 1 + VARY * (2 * r - 1), byKind = Object.fromEntries(KINDS.map((k) => [k, 0]));
  let pieces = 0, tallest = 0;
  for (const c of cand) {
    if (!(c.pri < c.weight * D)) continue;
    const r = c.rnd, kind = KINDS[pick(MIX[c.zone], r())], variant = Math.floor(r() * VARIANTS[kind]), yaw = r() * Math.PI * 2, size = r(), a = r(), b = r();
    if (c.gap < KEEP_OFF[kind]) continue;
    const tone = COLOURS[kind][pick(COLOURS[kind].map((t) => t[1]), r())][0], value = vary(r()), hue = VARY * (2 * r() - 1) / 6, tilt = r();
    let y = c.y, high = 0;
    q.setFromUnitVectors(up, nv.set(...c.n));
    if (kind === 'pebble') {
      const rad = [0.018, 0.027, 0.04][pick([0.5, 0.35, 0.15], size)] * vary(a);
      s.set(rad * vary(b), rad, rad * vary(tilt)); y += rad * 0.2; high = rad * 0.9; e.set((tilt - 0.5) * 0.4, yaw, (b - 0.5) * 0.4, 'YXZ');
    } else if (kind === 'shell') {
      const rad = 0.028 * vary(a); s.setScalar(rad); y -= rad * 0.08; high = rad * 0.6; e.set((tilt - 0.5) * 0.8, yaw, (b - 0.5) * 0.5, 'YXZ');
    } else if (kind === 'weed') {
      const rad = (c.zone === 'wrack' ? 0.26 : 0.2) * vary(a); s.set(rad, rad * vary(b), rad); y += 0.004; high = rad * 0.4; e.set(0, yaw, 0, 'YXZ');
    } else {
      const len = [0.32, 0.55, 0.8][pick([0.5, 0.35, 0.15], size)] * vary(a), thick = 0.045 + 0.03 * b;
      s.set(len, thick, thick); y += thick * 0.3; high = thick * 0.85; e.set(0, yaw, (tilt - 0.5) * 0.1, 'YXZ');
    }
    q.multiply(q2.setFromEuler(e)); M.compose(v.set(c.x, y, c.z), q, s);
    const list = lists[kind + variant]; for (let j = 0; j < 16; j++) list.m.push(M.elements[j]);
    col.set(tone).offsetHSL(hue, 0, 0);
    list.tint.push(col.r * value / base[0], col.g * value / base[1], col.b * value / base[2]);
    pieces++; byKind[kind]++; tallest = Math.max(tallest, high);
  }
  const kinds = Object.fromEntries(Object.entries(lists).map(([k, l]) => [k, { count: l.tint.length / 3, m: new Float32Array(l.m), tint: new Float32Array(l.tint) }]));
  const round = (x) => Math.round(x * 1000) / 1000;
  return { material, seed, kinds, stats: { pieces, byKind, density: round(D), seaY: round(seaY), tallest: round(tallest), candidates: cand.length,
    perWideView: per.length ? { views: per.length, min: per[0], median: per[per.length >> 1], max: per[per.length - 1] } : null } };
}

/**
 * The pieces' shapes, unit size, lying on y = 0, with the attributes the set's materials read (position, normal, uv, pi).
 * @param {number} seed
 * @returns {Object<string, THREE.BufferGeometry>} pebble0-2, shell0, weed0-1, wood0-1
 */
export function scatterGeometries(seed = 23) {
  const out = {}, v = new THREE.Vector3();
  const finish = (g) => { g.setAttribute('pi', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
  for (let i = 0; i < VARIANTS.pebble; i++) {   // a worn, flattened stone: a lumpy sphere, smooth shaded
    const r = mulberry(hash(i, 1, seed)), g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, n = g.attributes.normal;
    const k = [0, 1].map(() => [r() * 4 - 2, r() * 4 - 2, r() * 4 - 2]), ph = [r() * 6.28, r() * 6.28], flat = 0.5 + r() * 0.2, long = 1 + r() * 0.35;
    for (let j = 0; j < p.count; j++) {
      v.fromBufferAttribute(p, j).normalize();
      const lump = 1 + 0.14 * Math.sin(v.x * k[0][0] + v.y * k[0][1] + v.z * k[0][2] + ph[0]) + 0.08 * Math.sin((v.x * k[1][0] + v.y * k[1][1] + v.z * k[1][2]) * 1.7 + ph[1]);
      p.setXYZ(j, v.x * lump * long, v.y * lump * flat, v.z * lump);
      v.set(v.x / long, v.y / flat, v.z).normalize(); n.setXYZ(j, v.x, v.y, v.z);
    }
    out[`pebble${i}`] = finish(g);
  }
  {   // a shell: a low ribbed dome
    const g = new THREE.SphereGeometry(1, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) { v.fromBufferAttribute(p, j); const rib = 1 + 0.05 * Math.cos(Math.atan2(v.z, v.x) * 7); p.setXYZ(j, v.x * rib, v.y * 0.5, v.z * rib * 0.8); }
    g.computeVertexNormals(); out.shell0 = finish(g);
  }
  for (let i = 0; i < VARIANTS.weed; i++) {   // a seaweed tuft: broad flat blades lying on the sand from one point (arched thin
    // blades read as a spider at full size, render of 2026-12-23)
    const r = mulberry(hash(i, 2, seed)), pos = [], uv = [], idx = [], blades = 4 + i, seg = 4, fan0 = r() * Math.PI * 2;   // a few strands in a fan of 200 degrees: a full ring of 8 read as a star (phase R3)
    for (let b = 0; b < blades; b++) {
      const a0 = fan0 + (b + r() * 0.8) / blades * Math.PI * 1.1, len = 0.4 + r() * 0.6, w0 = 0.15 + r() * 0.1, lift = 0.03 + r() * 0.04, curl = (r() - 0.5) * 1.8, first = pos.length / 3;
      for (let k = 0; k <= seg; k++) {
        const u = k / seg, rad = u * len, a = a0 + curl * u, h = Math.sin(u * Math.PI) * lift * (1 - u * 0.4) + 0.008, w = w0 * (0.55 + 0.45 * Math.sin(Math.min(1, u * 1.6) * Math.PI)) * (1 - u * 0.4);
        const cx = Math.cos(a) * rad, cz = Math.sin(a) * rad, sx = -Math.sin(a), sz = Math.cos(a);
        pos.push(cx - sx * w, h, cz - sz * w, cx + sx * w, h, cz + sz * w); uv.push(0, u, 1, u);
      }
      for (let k = 0; k < seg; k++) { const j = first + k * 2; idx.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals(); out[`weed${i}`] = finish(g);
  }
  for (let i = 0; i < VARIANTS.wood; i++) {   // driftwood: a worn, slightly bent stick lying along x
    const r = mulberry(hash(i, 3, seed)), g = new THREE.CylinderGeometry(0.5, 0.36 + r() * 0.1, 1, 8, 5), p = g.attributes.position, bend = 0.25 + r() * 0.35, ph = r() * 6.28;
    g.rotateZ(Math.PI / 2);
    for (let j = 0; j < p.count; j++) { v.fromBufferAttribute(p, j); const knot = 1 + 0.12 * Math.sin(v.x * 9 + ph); p.setXYZ(j, v.x, v.y * knot + bend * Math.sin((v.x + 0.5) * Math.PI) * 0.3, v.z * knot + bend * Math.sin((v.x + 0.5) * Math.PI)); }
    g.computeVertexNormals(); out[`wood${i}`] = finish(g);
  }
  return out;
}
