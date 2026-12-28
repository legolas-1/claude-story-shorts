// Occlusion debug: for each frame, print the camera and each named person's face points (eyes, head),
// and which SET box the camera-to-face segment hits. Usage: occdbg.ts <who> <frame...>
import * as THREE from 'three';
import {camAt, oldF, charPts, findPerson} from '../camera/camera';
import {stage, velocities} from '../core/staging';
import {SOLIDS} from '@story/solids';

const [who, ...frames] = process.argv.slice(2);
const hit = (a: THREE.Vector3, b: THREE.Vector3, x: (typeof SOLIDS)[number]) => {
  for (let k = 1; k < 60; k++) { const p = a.clone().lerp(b, k / 60);
    if (p.x > x[0] && p.x < x[1] && p.y > x[2] && p.y < x[3] && p.z > x[4] && p.z < x[5]) return p; }
  return null;
};
const fmt = (v: THREE.Vector3) => v.toArray().map((n) => n.toFixed(2)).join(',');
for (const fr of frames.map(Number)) {
  const t = fr / 30, c = camAt(t), f = oldF(t), st = stage(f), vel = velocities(f, st), i = findPerson(st, who);
  if (i < 0) { console.log(fr, who, 'not on stage'); continue; }
  const q = charPts(st.people[i], f, c.p, vel[i]);
  const hits = [['eyes', q.eyes], ['head', q.head]].map(([n, v]) => {
    const b = SOLIDS.map((x) => [x[6], hit(c.p, v as THREE.Vector3, x)] as const).find(([, p]) => p);
    return `${n} ${fmt(v as THREE.Vector3)}${b ? ` HIT ${b[0]} at ${fmt(b[1]!)}` : ''}`; });
  console.log(fr, c.key, 'cam', fmt(c.p), '|', hits.join(' | '));
}
