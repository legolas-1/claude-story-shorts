// 23 beat storm, its own pieces: the breaking wave that knocks the car over, and the captain's sign on its way up on to
// the wreck's leg. Pure functions of the frame.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {T} from '../../../engine/core/clock';
import {carPoint, levelAt, carAt} from '../layout';
import {cl, sm, type V3} from './kit';

const F = (t: number) => Math.round(t * 30);
export const FR = {knocks: F(T('storm', 'knocks')), flat: F(T('storm', 'flat')), hangs: F(T('storm', 'hangs')), sign: F(T('storm', 'sign'))};

// ---------------------------------------------------------------- the wave
/** its section across the crest: [metres behind the lip as a share of its height, height as a share]: a long back, the
 *  crest, the lip that hangs over, the hollow face */
const SECTION: [number, number][] = [[1.5, -0.05], [1.05, 0.2], [0.68, 0.52], [0.36, 0.82], [0.08, 0.98], [-0.2, 1.0], [-0.44, 0.9], [-0.55, 0.74], [-0.46, 0.68], [-0.24, 0.66], [-0.06, 0.5], [0.0, 0.28], [-0.1, 0.08], [-0.26, -0.05]];
const ALONG = 28, LIP = 6;
/** where the wave is: its lip's x, its height; it meets the car's legs on "knocks" and is spent as the car lies flat */
export const waveAt = (f: number): {x: number; h: number} => {
  const d = f - FR.knocks;
  return {x: 2.2 - 0.46 * d + (d > 0 ? 0.008 * d * d : 0), h: 4.6 * sm((d + 34) / 22) * (1 - sm((d - 5) / 19))};
};
const WAVE_Z = -11.2, HALF_W = 8.4;
/** a roller that rears, curls and runs west along the beach into the car: slate water, paler where the light comes
 *  through the lip, lumps of foam on the lip and at its foot */
export const Wave: React.FC<{f: number}> = ({f}) => {
  const {x, h} = waveAt(f), n = SECTION.length;
  const {geo, water, foam, ball} = useMemo(() => {
    const g = new THREE.BufferGeometry(), idx: number[] = [], col: number[] = [], deep = new THREE.Color('#2f6673'), lip = new THREE.Color('#9fd3cf'), c = new THREE.Color();
    for (let i = 0; i <= ALONG; i++) for (let k = 0; k < n; k++) { c.copy(deep).lerp(lip, sm((SECTION[k][1] - 0.35) / 0.65)); col.push(c.r, c.g, c.b);
      if (i < ALONG && k < n - 1) { const a = i * n + k; idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((ALONG + 1) * n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    return {geo: g, water: new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.28, metalness: 0, side: THREE.DoubleSide, emissive: '#1d4650', emissiveIntensity: 0.35}),
      foam: new THREE.MeshLambertMaterial({color: '#f2f9fb', emissive: '#7f98a6', emissiveIntensity: 0.6}), ball: new THREE.SphereGeometry(1, 12, 9)};
  }, [n]);
  if (h < 0.06) return null;
  const lvl = levelAt(f), pt = (v: number, k: number): V3 => {   // v: -1 (out at sea) .. 1 (the beach end), the ends lower and trailing
    const e = Math.pow(Math.max(0, Math.cos(v * Math.PI / 2)), 0.6), hh = h * e * (1 + 0.1 * Math.sin(v * 7 + f * 0.12));
    return [x + 2.6 * v * v + SECTION[k][0] * hh, lvl + SECTION[k][1] * hh, WAVE_Z + v * HALF_W]; };
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i <= ALONG; i++) for (let k = 0; k < n; k++) pos.setXYZ(i * n + k, ...pt(2 * i / ALONG - 1, k));
  pos.needsUpdate = true; geo.computeVertexNormals();
  const lump = (i: number, count: number, k: number, r: number, key: string) => {
    const v = 1.9 * (i + 0.5) / count - 0.95, q = pt(v, k), w = Math.sin(i * 12.9) * 0.5 + 0.5, s = r * h * (0.6 + 0.7 * w) * (1 + 0.15 * Math.sin(f * 0.6 + i));
    return <mesh key={key + i} geometry={ball} material={foam} position={[q[0] - 0.05, q[1] + 0.1 * w * h * (k === LIP ? 1 : 0), q[2]]} scale={[s, s * 0.8, s * 1.2]} />; };
  return <group userData={{inkHero: true}}>
    <mesh geometry={geo} material={water} frustumCulled={false} castShadow />
    {Array.from({length: 34}, (_, i) => lump(i, 34, LIP, 0.09, 'l'))}
    {Array.from({length: 26}, (_, i) => lump(i, 26, n - 1, 0.1, 'b'))}
  </group>;
};

/** the squall over this lens: a dark slate pall far behind the cliffs, lighter low down, that puts the blue sky and its
 *  sunny clouds out (the set's own bank of cloud stands to seaward, off to the left of a lens that looks east) */
export const Pall: React.FC<{eye: V3; at: V3}> = ({eye, at}) => {
  const {geo, mat} = useMemo(() => {
    const g = new THREE.PlaneGeometry(900, 700, 1, 12), y = g.attributes.position as THREE.BufferAttribute, col: number[] = [], low = new THREE.Color('#8493a3'), high = new THREE.Color('#3b475a'), c = new THREE.Color();
    for (let i = 0; i < y.count; i++) { c.copy(low).lerp(high, sm((y.getY(i) + 40) / 190)); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return {geo: g, mat: new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.88, depthWrite: false, fog: false})};
  }, []);
  const a = Math.atan2(eye[0] - at[0], eye[2] - at[2]), D = 370;
  return <mesh geometry={geo} material={mat} position={[eye[0] - Math.sin(a) * D, 0, eye[2] - Math.cos(a) * D]} rotation={[0, a, 0]} renderOrder={-10} frustumCulled={false} />;
};

/** a wooden fish crate, 0.66 x 0.54 m and h tall: weathered boards with gaps, corner posts, nails, a lid of four boards */
const BOARDS = ['#76675a', '#6a5b4e', '#7f7062', '#706152'];
const Wood: React.FC<{c: string}> = ({c}) => <meshStandardMaterial color={c} roughness={0.95} />;
export const Crate: React.FC<{p: V3; yaw: number; h: number}> = ({p, yaw, h}) => { const n = Math.max(2, Math.round((h - 0.04) / 0.13)), step = (h - 0.04) / n; return (<group position={p} rotation={[0, yaw, 0]} userData={{inkHero: true}}>
  <mesh position={[0, (h - 0.04) / 2, 0]}><boxGeometry args={[0.58, h - 0.05, 0.46]} /><Wood c="#2b241e" /></mesh>
  {Array.from({length: n}, (_, i) => <mesh key={i} position={[0, step * (i + 0.5), 0]} castShadow><boxGeometry args={[0.62, step * 0.84, 0.5]} /><Wood c={BOARDS[(i * 3 + 1) % 4]} /></mesh>)}
  {[-0.28, 0.28].map((x) => <group key={x}><mesh position={[x, (h - 0.04) / 2, 0]}><boxGeometry args={[0.055, h - 0.04, 0.53]} /><Wood c="#594c40" /></mesh>
    {Array.from({length: n}, (_, i) => <mesh key={i} position={[x, step * (i + 0.5), 0.267]}><sphereGeometry args={[0.007, 8, 6]} /><meshStandardMaterial color="#2c2c30" metalness={0.6} roughness={0.5} /></mesh>)}</group>)}
  {[0, 1, 2, 3].map((i) => <mesh key={'l' + i} position={[0, h - 0.02, -0.2025 + i * 0.135]} castShadow><boxGeometry args={[0.66, 0.035, 0.127]} /><Wood c={BOARDS[i]} /></mesh>)}
</group>); };
/** his open tool box, 0.3 m long: green tin, a wooden carrying bar, two handles standing in it */
export const ToolBox: React.FC<{p: V3; yaw: number}> = ({p, yaw}) => (<group position={p} rotation={[0, yaw, 0]} scale={0.85} userData={{inkHero: true}}>
  <mesh position={[0, 0.07, 0]} castShadow><boxGeometry args={[0.36, 0.14, 0.18]} /><meshStandardMaterial color="#2f5148" roughness={0.45} metalness={0.35} /></mesh>
  <mesh position={[0, 0.142, 0]}><boxGeometry args={[0.37, 0.012, 0.19]} /><meshStandardMaterial color="#203a33" roughness={0.45} metalness={0.35} /></mesh>
  {[-0.17, 0.17].map((x) => <mesh key={x} position={[x, 0.17, 0]}><boxGeometry args={[0.02, 0.1, 0.04]} /><meshStandardMaterial color="#203a33" roughness={0.45} metalness={0.35} /></mesh>)}
  <mesh position={[0, 0.215, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.011, 0.011, 0.36, 10]} /><Wood c="#8a7355" /></mesh>
  {[[-0.07, 0.25], [0.06, -0.2]].map(([x, a]) => <mesh key={x} position={[x, 0.17, 0.03]} rotation={[0, 0, a]}><cylinderGeometry args={[0.012, 0.015, 0.14, 10]} /><Wood c="#94794f" /></mesh>)}
</group>);

// ---------------------------------------------------------------- the sign
/** the board as he hangs it here, bigger than life so its words read on a phone (0.93 x 0.63 m) */
export const SIGN_S = 1.5;
/** its loop drops over the iron tube on "hangs"; his hand stays on the board until "sign" */
export const HOOK = FR.hangs + 2, LET_GO = FR.sign + 2;
/** the board's turn: its face to the lens on the beach */
export const SIGN_YAW = 0.45;
const LEG_R = 0.085, LOOP = 0.3 * SIGN_S, UP_LEG = 1.5;
/** the top of the wreck's upper rear leg, 0.84 m up from its foot (the leg runs from 1.7, 0.66, 2.6 to 1.45, legs, 2.3
 *  in the car's frame, train.tsx): over the beach side of the surf, clear of the wheel truck */
const tubeAt = (f: number): V3 => { const L = carAt(f).legs, k = (UP_LEG - 0.66) / (L - 0.66), q = carPoint(f, 1.7 - 0.25 * k, UP_LEG, 2.6 - 0.3 * k); return [q[0], q[1] + LEG_R, q[2]]; };
/** toward the lens and to the right of it, flat on the ground: the frame the people round the sign are placed in */
export const TO_LENS2: [number, number] = [Math.sin(SIGN_YAW), Math.cos(SIGN_YAW)], TO_RIGHT: [number, number] = [Math.cos(SIGN_YAW), -Math.sin(SIGN_YAW)];
/** the loop's middle and the board's turn: lifted up from the captain's chest, over the tube, then hanging; one slow
 *  swing (1.4 s) that dies away when he lets go */
export function signAt(f: number): {p: V3; rot: V3} {
  const d = (f - LET_GO) / 30, a = d > 0 ? 0.13 * Math.exp(-1.5 * d) * Math.sin(4.5 * d) : 0, q = tubeAt(f);
  const hung: V3 = [q[0], q[1] - LOOP * Math.cos(a), q[2] - LOOP * Math.sin(a)];
  if (f >= HOOK) return {p: hung, rot: [a, SIGN_YAW, 0]};
  const u = sm(cl((f - (HOOK - 16)) / 11)), drop = sm(cl((f - (HOOK - 4)) / 4)), up = -0.36 + 0.44 * u - 0.08 * drop, out = 0.26 * (1 - 0.5 * u - 0.5 * drop);
  return {p: [hung[0] + TO_LENS2[0] * out, hung[1] + up, hung[2] + TO_LENS2[1] * out], rot: [0.1 * (1 - u), SIGN_YAW, 0.07 * (1 - drop)]};
}
/** a point of the board in the world: x to its right, y up from the loop's middle (metres at scale 1) */
export const onSign = (f: number, x: number, y: number): V3 => { const s = signAt(f), v = new THREE.Vector3(x * SIGN_S, y * SIGN_S, 0.02).applyEuler(new THREE.Euler(...s.rot)); return [s.p[0] + v.x, s.p[1] + v.y, s.p[2] + v.z]; };
