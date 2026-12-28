// snowfall.py in three.js: 4800 small balls in a box that rides with the lens; each keeps its place in the world, falls
// and sways at its own speed, wraps round inside the box, and fades at the box's faces, close to the lens and far away.
import * as THREE from 'three/webgpu';
import { attribute, float, vec3, clamp, mix, positionView, length } from 'three/tsl';
const N = 4800, BOX = [30, 30, 14], AHEAD = 11, LIFT = 3, FADE = 2.5, FALL = [0.42, 0.7], AMP = [0.08, 0.2], HZ = [0.18, 0.4], WIND = [0.12, 0.05], SIZE = [0.011, 0.024];
export function makeSnow(visible, nearOnly) {
  let s = 22; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const lerp = ([a, b]) => a + (b - a) * rnd();
  const fl = Array.from({ length: N }, () => ({ p: BOX.map((b) => rnd() * b), fall: lerp(FALL), amp: lerp(AMP), hz: lerp(HZ), ph: rnd() * 6.2832, r: lerp(SIZE) }));
  const g = new THREE.IcosahedronGeometry(1, 1), edge = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute('edge', edge);
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  const ramp = (x, a, b) => clamp(x.sub(a).div(b - a), 0, 1), d = length(positionView);
  m.colorNode = vec3(...new THREE.Color(0xf3f7ff).toArray()).mul(1.35);
  m.opacityNode = ramp(d, 0.45, 1.1).mul(ramp(d, 17, 27).oneMinus()).mul(attribute('edge', 'float')).mul(mix(float(1), ramp(d, 12.5, 14).oneMinus(), nearOnly)).mul(0.88).mul(visible);
  const mesh = new THREE.InstancedMesh(g, m, N); mesh.frustumCulled = false; const M = new THREE.Matrix4();
  return { mesh, update(t, cam) {
    const c = [cam[12] - cam[8] * AHEAD, cam[13] - cam[9] * AHEAD, cam[14] - cam[10] * AHEAD + LIFT];
    fl.forEach((f, i) => {
      const a = t * f.hz * 6.2832 + f.ph, w = [f.p[0] + t * WIND[0] + Math.sin(a) * f.amp, f.p[1] + t * WIND[1] + Math.cos(a * 0.77) * f.amp, f.p[2] - t * f.fall];
      let e = 1e9; const q = w.map((x, k) => { let u = (x - c[k]) / BOX[k] + 0.5; u -= Math.floor(u); const r = (u - 0.5) * BOX[k]; e = Math.min(e, BOX[k] / 2 - Math.abs(r)); return c[k] + r; });
      M.makeScale(f.r, f.r, f.r).setPosition(...q); mesh.setMatrixAt(i, M); edge.array[i] = Math.min(1, Math.max(0, e / FADE));
    });
    mesh.instanceMatrix.needsUpdate = true; edge.needsUpdate = true;
  } };
}
