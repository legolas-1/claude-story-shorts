// 23 where things fall on the picture, without a render: every person's feet and head, the steamer and the car in pixels
// of 1080 x 1920, at the frames asked for. From the clip23 folder:
//   FR=1114,1125 VIDEO=23_sea_train_long_legs npx tsx --tsconfig src/videos/23_sea_train_long_legs/tsconfig.json src/videos/23_sea_train_long_legs/where.ts
import * as THREE from 'three';
import {camAt, applyCam} from '../../engine/camera/camera';
import {stage} from './stage';
import {steamerPoint, carPoint, carAt, steamerAt, levelAt, depthAtSteamer} from './world';
import {partAt} from './look';
const C = new THREE.PerspectiveCamera(38, 9 / 16, 0.05, 450);
const px = (p: number[]) => { const v = new THREE.Vector3(...(p as [number,number,number])), d = v.clone().applyMatrix4(C.matrixWorldInverse).z; if (d > -0.05) return 'behind'; v.project(C); return `${Math.round((v.x + 1) * 540)},${Math.round((1 - v.y) * 960)}`; };
const fr = (process.env.FR ?? '0').split(',').map(Number);
for (const f of fr) {
  const c = camAt(f / 30); applyCam(C, c); C.updateMatrixWorld(true); C.updateProjectionMatrix();
  const s = steamerAt(f), k = carAt(f);
  console.log(`\nf${f} ${partAt(f)} lens ${C.position.toArray().map((x) => x.toFixed(1))} fov ${C.fov.toFixed(0)} level ${levelAt(f).toFixed(2)} depth ${(depthAtSteamer(f) / .3048).toFixed(1)}ft steamer x${s.p[0].toFixed(1)} y${s.p[1].toFixed(2)} v${s.speed.toFixed(1)} car ${k.z.toFixed(1)}`);
  for (const p of stage(f).people as any[]) { const h = 1.4 * (p.card?.scale ?? 1); console.log(`  ${p.who.padEnd(9)} feet ${px(p.p)} head ${px([p.p[0], p.p[1] + h, p.p[2]])}  at ${p.p.map((x: number) => x.toFixed(1))}`); }
  console.log(`  steamer bow ${px(steamerPoint(f, 7, 2, 0))} stern ${px(steamerPoint(f, -7, 2, 0))} funnel ${px(steamerPoint(f, 0, 8.7, 0))} | car front-base ${px(carPoint(f, 1.7, 0, -2.6))} rear-base ${px(carPoint(f, 1.7, 0, 2.6))} top ${px(carPoint(f, 0, k.legs + 5, 0))}`);
}
