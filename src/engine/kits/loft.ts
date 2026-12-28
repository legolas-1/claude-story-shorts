// LOFT (2026-12-12): one smooth skin over a row of cross-sections, for forms that boxes, spheres and cylinders cannot
// make: a horse's barrel running into its haunch, a neck, a leg with a knee, a bonnet, a mudguard that sweeps over a
// wheel and on into a running board. The path lies in the x-y plane (the side view); every section is symmetric in z.
//
//   loft(rings, along, around)   rings = [x, y, h, w, top?, sq?] from one end of the form to the other
//   teardrop()                   a lock of hair: round near the top, a point at the bottom (unit: 1 long, hangs down -y)
import * as THREE from 'three';

/** one cross-section: its centre (x, y) in the side plane; h = half-size along the path's normal (in the side plane,
 *  90 degrees left of the direction of travel); w = half-size along z. top (default 1) narrows the half on the normal's
 *  side (a pear: narrow spine, wide belly). sq (default 2) is the superellipse power: 2 = an ellipse, 6 = a rounded box. */
export type Ring = [x: number, y: number, h: number, w: number, top?: number, sq?: number];

const cr = (a: number, b: number, c: number, d: number, t: number) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const pw = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);

/** the skin over `rings` (Catmull-Rom between them, `along` steps per span, `around` steps round each section), closed
 *  at both ends. u runs along the path, v round the section (0 at the normal's side). */
export function loft(rings: Ring[], along = 6, around = 20): THREE.BufferGeometry {
  const n = rings.length, at = (i: number) => rings[Math.max(0, Math.min(n - 1, i))];
  const sample = (f: number): number[] => { const i = Math.min(n - 2, Math.floor(f)), t = f - i, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    return [0, 1, 2, 3, 4, 5].map((k) => { const dv = k === 4 ? 1 : 2; return cr(a[k] ?? dv, b[k] ?? dv, c[k] ?? dv, d[k] ?? dv, t); }); };
  const steps = (n - 1) * along, pos: number[] = [], uv: number[] = [], idx: number[] = [], row = around + 1;
  for (let s = 0; s <= steps; s++) {
    const f = s / along, [x, y, h, w, top, sq] = sample(f), p0 = sample(Math.max(0, f - 0.02)), p1 = sample(Math.min(n - 1, f + 0.02));
    const tx = p1[0] - p0[0], ty = p1[1] - p0[1], tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl, e = 2 / Math.max(2, sq);
    for (let j = 0; j <= around; j++) {
      const th = (j / around) * Math.PI * 2, a = pw(Math.cos(th), e), b = pw(Math.sin(th), e), narrow = 1 - (1 - top) * Math.pow(Math.max(0, a), 1.3);
      pos.push(x + nx * Math.max(0, h) * a, y + ny * Math.max(0, h) * a, Math.max(0, w) * b * narrow); uv.push(s / steps, j / around);
    }
  }
  for (let s = 0; s < steps; s++) for (let j = 0; j < around; j++) { const a = s * row + j, b = a + 1, c = a + row, d = c + 1; idx.push(a, b, c, b, d, c); }
  const c0 = pos.length / 3; pos.push(rings[0][0], rings[0][1], 0); uv.push(0, 0.5);
  const c1 = c0 + 1; pos.push(rings[n - 1][0], rings[n - 1][1], 0); uv.push(1, 0.5);
  for (let j = 0; j < around; j++) { idx.push(c0, j + 1, j); idx.push(c1, steps * row + j, steps * row + j + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  // the first and last vertex of every section are the same point: give them one normal, or the seam shows as a crease
  const nrm = g.getAttribute('normal') as THREE.BufferAttribute;
  for (let s = 0; s <= steps; s++) { const a = s * row, b = a + around, x = nrm.getX(a) + nrm.getX(b), y = nrm.getY(a) + nrm.getY(b), z = nrm.getZ(a) + nrm.getZ(b), l = Math.hypot(x, y, z) || 1;
    nrm.setXYZ(a, x / l, y / l, z / l); nrm.setXYZ(b, x / l, y / l, z / l); }
  return g;
}

let tear: THREE.BufferGeometry | null = null;
/** a lock of hair, 1 long, hanging down -y from the origin, widest (radius 0.5) a third of the way down */
export function teardrop(): THREE.BufferGeometry {
  if (!tear) { const pts: THREE.Vector2[] = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(1.3 * Math.sqrt(t) * (1 - t), -t)); }
    tear = new THREE.LatheGeometry(pts.reverse(), 14); }
  return tear;
}
