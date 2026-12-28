// 23 beats/race_props: the race beat's own things: the spectators' rowing boat, the swimming cow, the net floats of the
// counted test and the bubbles over the man under water. Each stands on the water at its p. Owner: the race beat.
import React from 'react';
import * as THREE from 'three';
import type {V3} from './kit';
import {signMat} from '../../../engine/kits/seaside/paint';
import {FoamDisc, Ring} from './water';

const INKED = {inkHero: true};
const Mat: React.FC<{c: string; double?: boolean}> = ({c, double}) => <meshStandardMaterial color={c} roughness={0.75} side={double ? THREE.DoubleSide : THREE.FrontSide} />;

const BOAT = {len: 4.4, half: 0.78, up: 0.5, down: 0.28};
const boatHalf = (u: number) => BOAT.half * Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.6), 0.62);
const boatRim = (u: number) => BOAT.up + 0.22 * u * u;
let boatGeo: {hull: THREE.BufferGeometry; rims: THREE.TubeGeometry[]} | null = null;
/** the hull as a loft of half-round ribs along x, and a gunwale tube down each side */
function boatShape(): {hull: THREE.BufferGeometry; rims: THREE.TubeGeometry[]} {
  const N = 28, M = 12, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) { const u = -1 + 2 * i / N, w = boatHalf(u), top = boatRim(u), low = -BOAT.down + 0.3 * u ** 4;
    for (let j = 0; j <= M; j++) { const a = Math.PI * j / M; pos.push(u * BOAT.len / 2, top - (top - low) * Math.sin(a) ** 0.7, w * Math.cos(a)); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const hull = new THREE.BufferGeometry(); hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hull.setIndex(idx); hull.computeVertexNormals();
  const rims = [1, -1].map((s) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length: 25}, (_, i) => { const u = -1 + i / 12; return new THREE.Vector3(u * BOAT.len / 2, boatRim(u), s * boatHalf(u)); })), 48, 0.045, 8));
  return {hull, rims};
}
/** a clinker rowing boat, 4.4 m long along its own x, afloat with its waterline at p */
export const RowBoat: React.FC<{p: V3; yaw?: number; roll?: number; col?: string}> = ({p, yaw = 0, roll = 0, col = '#3f8f86'}) => { boatGeo ??= boatShape();
  return <group position={p} rotation={[0, yaw, 0]}><group rotation={[roll, 0, 0]} userData={INKED}>
    <mesh geometry={boatGeo.hull} castShadow><Mat c={col} double /></mesh>
    {boatGeo.rims.map((g, i) => <mesh key={i} geometry={g}><Mat c="#f3e6c8" /></mesh>)}
    {[-0.9, 0.15, 1.15].map((x) => <mesh key={x} position={[x, 0.3, 0]}><boxGeometry args={[0.26, 0.05, 1.36 * boatHalf(x * 2 / BOAT.len) / BOAT.half]} /><Mat c="#b98a55" /></mesh>)}
  </group></group>; };

const Ball: React.FC<{p: V3; s: V3; c: string; rot?: V3}> = ({p, s, c, rot}) => <mesh position={p} scale={s} rotation={rot}><sphereGeometry args={[1, 24, 18]} /><Mat c={c} /></mesh>;
/** a cow swimming toward +x with only her back and her sleepy head out of the water; p: on the water at her shoulder */
export const SwimCow: React.FC<{p: V3; yaw?: number; t: number; s?: number}> = ({p, yaw = 0, t, s = 1}) => { const nod = 0.05 * Math.sin(t * 3), chew = 0.03 * Math.sin(t * 4);
  const W = '#f7f1e6', D = '#3a2c30', PINK = '#eeaaa0', HORN = '#e2cf9c';
  return <><group position={p} rotation={[0, yaw, 0]} scale={s}>
    <group userData={INKED}><Ball p={[-0.85, -0.12, 0]} s={[1.0, 0.42, 0.45]} c={W} /></group>
    <Ball p={[-1.15, 0.03, 0.12]} s={[0.36, 0.285, 0.34]} c={D} /><Ball p={[-0.42, 0.02, -0.14]} s={[0.26, 0.26, 0.3]} c={D} />
    <group position={[0.28, 0.42 + nod, 0]} rotation={[0, 0, nod]}>
      <group userData={INKED}>
        <Ball p={[-0.2, -0.24, 0]} s={[0.3, 0.42, 0.24]} rot={[0, 0, 0.6]} c={W} />
        <Ball p={[0, 0.05, 0]} s={[0.3, 0.31, 0.29]} c={W} />
        <Ball p={[0.24, -0.12 + chew * 0.4, 0]} s={[0.2, 0.18, 0.25]} c={PINK} />
        {[1, -1].map((k) => <React.Fragment key={k}><Ball p={[-0.06, 0.18, k * 0.4]} s={[0.07, 0.1, 0.2]} rot={[k * 0.35, 0, 0]} c={k > 0 ? D : W} />
          <mesh position={[-0.04, 0.42, k * 0.2]} rotation={[k * 0.45, 0, 0]}><coneGeometry args={[0.055, 0.24, 12]} /><Mat c={HORN} /></mesh></React.Fragment>)}
      </group>
      <Ball p={[0.06, 0.12, 0.13]} s={[0.24, 0.2, 0.17]} c={D} />
      {[1, -1].map((k) => <React.Fragment key={k}><Ball p={[0.245, 0.13, k * 0.13]} s={[0.05, 0.08, 0.075]} c="#ffffff" /><Ball p={[0.287, 0.1, k * 0.125]} s={[0.02, 0.04, 0.036]} c="#1d1620" />
        <Ball p={[0.25, 0.175, k * 0.13]} s={[0.062, 0.05, 0.088]} c={k > 0 ? D : W} /><Ball p={[0.425, -0.08, k * 0.09]} s={[0.02, 0.035, 0.028]} c="#8c4a4a" /></React.Fragment>)}
    </group></group>
    <FoamDisc p={p} r={0.9 * s} k={0.7} />{[0, 0.5].map((o) => <Ring key={o} p={p} age={(t + o) % 1} r0={0.5} r1={1.5 * s} life={1} />)}</>; };

/** a string of cork net floats on the water from a to b, bobbing */
export const Floats: React.FC<{a: V3; b: V3; t: number; n?: number}> = ({a, b, t, n = 9}) => { const at = (i: number): V3 => { const u = i / (n - 1); return [a[0] + (b[0] - a[0]) * u, a[1] + 0.03 + 0.03 * Math.sin(t * 2.3 + i * 1.1), a[2] + (b[2] - a[2]) * u + 0.18 * Math.sin(i * 1.3)]; };
  return <group userData={INKED}>{Array.from({length: n}, (_, i) => <mesh key={i} position={at(i)} castShadow><sphereGeometry args={[i % 4 === 1 ? 0.17 : 0.1, 16, 12]} /><Mat c={i % 4 === 1 ? '#f2c53d' : '#b9824a'} /></mesh>)}
    <mesh><tubeGeometry args={[new THREE.CatmullRomCurve3(Array.from({length: n}, (_, i) => new THREE.Vector3(...at(i)))), 40, 0.018, 6]} /><Mat c="#e9dcc0" /></mesh></group>; };

/** a gull sitting on a red buoy; p: on the water */
export const GullBuoy: React.FC<{p: V3; t: number}> = ({p, t}) => <group position={[p[0], p[1] + 0.03 * Math.sin(t * 2.1), p[2]]} rotation={[0.06 * Math.sin(t * 1.7), -0.5, 0.05 * Math.sin(t * 2.3)]} userData={INKED}>
  <Ball p={[0, 0.06, 0]} s={[0.24, 0.2, 0.24]} c="#d92b2b" /><mesh position={[0, 0.27, 0]}><cylinderGeometry args={[0.05, 0.07, 0.12, 12]} /><Mat c="#f6f3ea" /></mesh>
  <Ball p={[0, 0.43, 0]} s={[0.2, 0.12, 0.12]} rot={[0, 0, 0.2]} c="#fbf8f0" /><Ball p={[-0.08, 0.46, 0]} s={[0.2, 0.08, 0.125]} rot={[0, 0, 0.1]} c="#9aa6b2" />
  <group position={[0.17, 0.57, 0]} rotation={[0, 0.5 * Math.sin(t * 1.1), 0]}><Ball p={[0, 0, 0]} s={[0.085, 0.085, 0.08]} c="#fbf8f0" />
    <mesh position={[0.12, -0.015, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.028, 0.11, 10]} /><Mat c="#f2b53d" /></mesh>{[1, -1].map((k) => <Ball key={k} p={[0.045, 0.025, k * 0.066]} s={[0.015, 0.018, 0.012]} c="#1d1620" />)}</group>
</group>;

const HEAP: [V3, V3][] = [[[0, 0, 0], [1.25, 1.75, 0.8]], [[-0.95, 0, 0.35], [1.0, 1.45, 0.65]], [[0.85, 0, -0.45], [0.95, 1.4, 0.85]], [[0.45, 0, 0.55], [0.8, 1.1, 0.55]], [[-1.9, 0, 0.6], [0.9, 0.95, 0.55]]];
/** the wet sand her bow heaps up in front of itself, k 0 to 1 its growth; p: its middle on the sand */
export const SandHeap: React.FC<{p: V3; k: number}> = ({p, k}) => (k <= 0 ? null : <group position={p} scale={[0.6 + 0.4 * k, k, 0.6 + 0.4 * k]} userData={INKED}>
  {HEAP.map(([q, s], i) => <Ball key={i} p={q} s={s} c={i % 2 ? '#cfa96f' : '#d8b67c'} />)}
  {Array.from({length: 26}, (_, i) => { const [q, s] = HEAP[i % HEAP.length], a = i * 2.4, e = 0.5 + 0.9 * ((i * 0.37) % 1), r = 0.035 + 0.045 * ((i * 0.61) % 1);
    return <Ball key={'c' + i} p={[q[0] + s[0] * Math.cos(a) * Math.cos(e), s[1] * Math.sin(e), q[2] + s[2] * Math.abs(Math.sin(a)) * Math.cos(e)]} s={[r * 1.2, r * 0.8, r]} c={i % 3 ? '#c9a267' : '#e0c188'} />; })}</group>);

/** the breath of somebody under water: round bubbles that come up at p, swell and burst */
export const Bubbles: React.FC<{p: V3; t: number}> = ({p, t}) => <group userData={INKED}>{Array.from({length: 5}, (_, i) => { const u = (t * 1.5 + i * 0.37) % 1, r = 0.05 + 0.06 * Math.sin(Math.PI * u);
  return <mesh key={i} position={[p[0] + 0.3 * Math.sin(i * 2.4), p[1] + 0.02, p[2] + 0.12 * Math.cos(i * 3.1)]} scale={u > 0.9 ? 0.001 : r}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#dff6fb" roughness={0.1} transparent opacity={0.85} /></mesh>; })}</group>;

/** the race's depth pole: a stripe a foot from its foot p on the bed, the even feet numbered, and 6 (what she needs) on a
 *  yellow band with a bigger yellow plate */
export const MarkedPole: React.FC<{p: V3; ft: number; r: number}> = ({p, ft, r}) => { const FOOT = 0.3048;
  return <group position={p} userData={INKED}>
    {Array.from({length: ft}, (_, i) => <mesh key={i} position={[0, (i + 0.5) * FOOT, 0]} castShadow><cylinderGeometry args={[r, r, FOOT, 18]} /><Mat c={i % 2 ? '#f6f3ea' : '#d92b2b'} /></mesh>)}
    {[2, 4, 6, 8, 10].map((n) => { const s = n === 6 ? 0.42 : 0.27; return <mesh key={'n' + n} position={[0, n * FOOT, r + 0.02]} material={signMat('racepole_' + n, [String(n)], n === 6 ? '#ffd23e' : '#fbf3df', '#2a1f1c', 128, 128)}><boxGeometry args={[s, s, 0.02]} /></mesh>; })}
    <mesh position={[0, 6 * FOOT, 0]}><cylinderGeometry args={[r * 1.12, r * 1.12, 0.12, 18]} /><Mat c="#ffd23e" /></mesh>
    <mesh position={[0, ft * FOOT + r * 0.7, 0]}><sphereGeometry args={[r * 1.3, 16, 12]} /><Mat c="#d92b2b" /></mesh>
  </group>; };
