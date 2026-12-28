// CHAR v14 (kit-docs 30, CHAR v14 section): rubber-hose ink arms, as on the ski-plane reference's characters. One
// smooth black tube of even width from the shoulder through the elbow to the wrist (a quadratic Bezier that passes
// through the elbow), with round ends. Drawn in the arm's own space: the shoulder at the origin, the upper arm hanging
// down UA, the forearm turned by the elbow angle. Pure black, unlit, out of the ink pass (it is ink already).
// Width: 8.5 mm in the world, but never thinner on screen than MIN_PX at 1080 wide (wide shots), like the head outline.
// Over a dark coat the stroke gets a thin light rim in a lighter tone of the coat, so it separates from the cloth.
import React from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';

const NOINK = 3;
/** the arm stroke's radius (m): a little over the head outline's width, about 3 % of the head's width across */
export const HOSE_R = 0.0085;
/** the stroke's smallest width on screen (px of a 1080 x 1920 frame) */
const MIN_PX = 5.5;
/** the light rim's width on screen (px), each side */
const RIM_PX = 1.4;
// no depth write: the screen-space AO reads depth only, and an arm (or hand) in the depth buffer threw grey AO smudges
// on the face and the coat right behind it. Drawn late (renderOrder) and depth-tested, so it still hides behind
// whatever is in front of it.
const INK_MAT = new THREE.MeshBasicMaterial({color: '#0d0b0c', toneMapped: false, depthWrite: false});
const rimMats = new Map<string, THREE.MeshBasicMaterial>();
const rimMat = (col: string) => {
  let m = rimMats.get(col);
  if (!m) { m = new THREE.MeshBasicMaterial({color: col, depthWrite: false}); rimMats.set(col, m); }
  return m;
};
const ends = new Map<number, THREE.SphereGeometry>();
const endGeo = (r: number) => { let g = ends.get(r); if (!g) { g = new THREE.SphereGeometry(r, 12, 8); ends.set(r, g); } return g; };
const cache = new Map<string, THREE.BufferGeometry>();
const q = (v: number, k = 100) => Math.round(v * k) / k;

/** wrist position in the arm's space for an elbow angle a1 (radians, already signed) */
export function wristOf(a1: number, ua: number, fa: number): [number, number] {
  return [fa * Math.sin(a1), -ua - fa * Math.cos(a1)];
}

function hoseGeometry(a1: number, ua: number, fa: number, r: number): THREE.BufferGeometry {
  const key = `${q(a1)}:${q(ua, 1000)}:${q(fa, 1000)}:${r}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const [wx, wy] = wristOf(q(a1), ua, fa);
  const ex = 0, ey = -ua;
  // the control point that makes the curve pass through the elbow at t = 0.5
  const cx = 2 * ex - wx / 2, cy = 2 * ey - wy / 2;
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(cx, cy, 0), new THREE.Vector3(wx, wy, 0));
  const g = new THREE.TubeGeometry(curve, 24, r, 10, false);
  cache.set(key, g);
  return g;
}

/** the whole arm (upper arm and forearm) as one hose. a1 = the signed elbow angle; dist = camera to the character (m);
 *  s = the rig's scale (the hose is drawn inside it); rim = a light tone for dark coats (none when undefined) */
export const HoseArm: React.FC<{a1: number; ua: number; fa: number; ro?: number; dist: number; s: number; rim?: string}> = ({a1, ua, fa, ro = 10, dist, s, rim}) => {
  const cam = useThree((st) => st.camera) as THREE.PerspectiveCamera, h = useThree((st) => st.size.height);
  // world metres per frame pixel at this distance, in a 1920-high frame
  const mpp = (2 * Math.max(0.3, dist) * Math.tan(THREE.MathUtils.degToRad((cam.fov ?? 30) / 2))) / Math.max(1, h) * (h / 1920);
  const r = Math.round(Math.max(HOSE_R, (MIN_PX / 2) * mpp) / s * 2000) / 2000;
  const rr = Math.round((r + RIM_PX * mpp / s) * 2000) / 2000;
  const [wx, wy] = wristOf(q(a1), ua, fa);
  const geo = hoseGeometry(a1, ua, fa, r);
  return (
    <group>
      <mesh geometry={geo} material={INK_MAT} layers={NOINK} renderOrder={ro} />
      <mesh geometry={endGeo(r)} material={INK_MAT} layers={NOINK} renderOrder={ro} />
      <mesh geometry={endGeo(r)} material={INK_MAT} position={[wx, wy, 0]} layers={NOINK} renderOrder={ro} />
      {rim && <group position={[0, 0, -0.002]}>
        <mesh geometry={hoseGeometry(a1, ua, fa, rr)} material={rimMat(rim)} layers={NOINK} renderOrder={ro - 0.5} />
        <mesh geometry={endGeo(rr)} material={rimMat(rim)} layers={NOINK} renderOrder={ro - 0.5} />
        <mesh geometry={endGeo(rr)} material={rimMat(rim)} position={[wx, wy, 0]} layers={NOINK} renderOrder={ro - 0.5} />
      </group>}
    </group>);
};
