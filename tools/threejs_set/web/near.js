// The nearest thing a camera sees, for the near blur cap (page.js, query ncap; the reference Shorts phase R3, 2026-12-23).
// A lens low over the sand (0.19 m) focused at 3.4 m smears the foreground over 60 px and more: the far blur circle is
// capped by the shot size (page.js farCap), the near one was not. One lens has one radius, so the near cap is met by
// closing the lens until the nearest seen point blurs over no more than the cap; the far blur then falls below its cap.
// Nearest = the ground's triangles under a grid of rays over the picture, and sample points of the boxes of small
// standing things. Moving things (people's proxies, gulls, the train) and the water are not counted.
import * as THREE from 'three/webgpu';

const GROUND = /^ground_/, WATER = /^water_|sea|foam/i, BIG = 400;   // a footprint over 400 m2 is land, not a thing
const COLS = 9, ROWS = 16;                                           // rays over the picture

/**
 * @param {object} o
 * @param {object} o.data scene.json
 * @param {ArrayBuffer} o.geo geo.bin
 * @param {THREE.Matrix4} o.CONV Blender world to three.js world
 * @returns {(mw: THREE.Matrix4, fov: number, aspect: number, near: number) => number} the nearest seen view depth in
 *   metres (Infinity when nothing is found)
 */
export function nearestSeen({ data, geo, CONV }) {
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), v = new THREE.Vector3();
  const tris = [], pts = [];
  for (const o of data.objects) {
    if (!o.cam || o.moving) continue;
    const d = data.meshes[o.mesh]; if (!d) continue;
    M.multiplyMatrices(CONV, M2.fromArray(o.m));
    if (GROUND.test(o.name)) {
      const vb = new Float32Array(geo, d.v[0], d.v[1]), ib = new Uint32Array(geo, d.i[0], d.i[1]);
      for (let t = 0; t + 2 < ib.length; t += 3) tris.push([0, 1, 2].map((j) => v.fromArray(vb, ib[t + j] * 10).applyMatrix4(M).clone()));
      continue;
    }
    if (WATER.test(o.name) || (o.mats || []).some((m) => m && WATER.test(m))) continue;
    const box = [];
    for (let c = 0; c < 27; c++) {
      const f = [c % 3, Math.floor(c / 3) % 3, Math.floor(c / 9)].map((q) => q / 2);
      box.push(new THREE.Vector3(d.min[0] + (d.max[0] - d.min[0]) * f[0], d.min[1] + (d.max[1] - d.min[1]) * f[1], d.min[2] + (d.max[2] - d.min[2]) * f[2]).applyMatrix4(M));
    }
    const xs = box.map((p) => p.x), zs = box.map((p) => p.z);
    if ((Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs)) > BIG) continue;
    pts.push(...box);
  }
  const inv = new THREE.Matrix4(), org = new THREE.Vector3(), dir = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(),
    pv = new THREE.Vector3(), tv = new THREE.Vector3(), qv = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), back = new THREE.Vector3();
  return (mw, fov, aspect, near) => {
    const ty = Math.tan(fov * Math.PI / 360), tx = ty * aspect; let best = Infinity;
    inv.copy(mw).invert();
    for (const p of pts) {
      v.copy(p).applyMatrix4(inv); const z = -v.z;
      if (z > near && z < best && Math.abs(v.x) <= z * tx && Math.abs(v.y) <= z * ty) best = z;
    }
    org.setFromMatrixPosition(mw); mw.extractBasis(right, up, back);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const sx = (c / (COLS - 1) * 2 - 1) * tx, sy = (r / (ROWS - 1) * 2 - 1) * ty;      // view-space direction with depth 1
      dir.copy(right).multiplyScalar(sx).addScaledVector(up, sy).addScaledVector(back, -1);
      for (const [a, b, cc] of tris) {                                                    // Moller-Trumbore, both sides
        e1.subVectors(b, a); e2.subVectors(cc, a); pv.crossVectors(dir, e2); const det = e1.dot(pv); if (Math.abs(det) < 1e-12) continue;
        tv.subVectors(org, a); const u = tv.dot(pv) / det; if (u < 0 || u > 1) continue;
        qv.crossVectors(tv, e1); const w = dir.dot(qv) / det; if (w < 0 || u + w > 1) continue;
        const z = e2.dot(qv) / det;                                                       // dir has depth 1, so the ray's parameter is the view depth
        if (z > near && z < best) best = z;
      }
    }
    return best;
  };
}
