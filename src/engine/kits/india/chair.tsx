// India kit: the cane office chair of a 1950s Indian government city (teak frame, V-shaped legs on each side, woven
// cane seat and back, arm rails), sized for the short-legged cast like the room kit (seat top 0.45 m, back 0.86 m).
//   CaneChair   one chair; state 'whole' | 'broken' (torn cane, a snapped arm and a missing front leg) | 'bare' (frame,
//               no cane); p = floor point under its centre, front faces +z after rotY; flip = upside down (seat-on-seat)
//   ChairPile   chairs piled pair on pair (upright, then one upside down on its seat, then upright on its legs ...),
//               n of them shown (grow the pile by raising n); every chair stands on the one below
//   ChairHeap   a junk heap: a hand-placed jumble of whole, broken and bare chairs and loose legs; n = how many shown
//   Firewood    chopped chair legs and seat rails piled in a log stack; ChoppingBlock  a stump
//   LooseLeg    one snapped leg lying on the ground
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Piece, toon, shiny, tiled} from '../room/room';
import {cane, teakGrain} from './paint';
import {CHAIR, PAIR_H, HEAP_HALF} from './sizes';

type V3 = [number, number, number];
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 12);
const PLANE = new THREE.PlaneGeometry(1, 1);
const UP = new THREE.Vector3(0, 1, 0);
export const TEAK = '#8a4e26', TEAK_D = '#5e331a';
/** chair sizes (CHAIR, PAIR_H, HEAP_HALF) live in sizes.ts so the node-side checkers can read them */
export {CHAIR, PAIR_H, HEAP_HALF};
export type ChairState = 'whole' | 'broken' | 'bare';

/** a square teak bar from a to b (t = section) */
const Bar: React.FC<{a: V3; b: V3; t: number; m: THREE.Material}> = ({a, b, t, m}) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return <Piece m={m} g={BOX} p={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} s={[t, len, t]} r={[e.x, e.y, e.z]} />;
};

const useChairMats = () => useMemo(() => ({
  teak: shiny(TEAK), teakD: shiny(TEAK_D),
  cane: toon('india-cane-seat', {map: tiled(cane(), 3.6, 3.2), side: THREE.DoubleSide}),
  torn: toon('india-cane-torn', {map: cane(true), side: THREE.DoubleSide, alphaTest: 0.5}),
  // HERO (the reference Shorts study proposal 7): grained, oiled teak and a coarser, glossier weave that reads in macro
  heroTeak: toon('india-teak-hero', {map: teakGrain()}, 0.75), heroTeakD: toon('india-teak-hero-d', {map: teakGrain(), color: '#a7a7a7'}, 0.75),
  heroCane: toon('india-cane-hero', {map: tiled(cane(), 2.2, 2.0), side: THREE.DoubleSide}, 0.35),
}), []);

export type CaneChairP = {p: V3; rotY?: number; state?: ChairState; flip?: boolean; s?: number; tilt?: number; hero?: boolean};
/** one cane office chair (see the file head) */
export const CaneChair: React.FC<CaneChairP> = ({p, rotY = 0, state = 'whole', flip = false, s = 1, tilt = 0, hero = false}) => {
  const all = useChairMats(), {SEAT, TOP, HW, HD} = CHAIR, T = 0.034;
  const m = hero ? {...all, teak: all.heroTeak, teakD: all.heroTeakD, cane: all.heroCane} : all;   // hero: the macro chair
  const broken = state === 'broken';
  // upside down: turned over about x and lifted so the seat lies on the seat (or the leg ends) below
  const g: V3 = flip ? [p[0], p[1] + (SEAT + 0.005) * 2 * s, p[2]] : p;
  return (<group position={g} rotation={[0, rotY, 0]} scale={s}><group rotation={[flip ? Math.PI : 0, 0, tilt]}>
    {[-1, 1].map((sd) => { const x = sd * (HW - T / 2), noFront = broken && sd === 1;
      return (<group key={sd}>
        {/* the inverted V of legs under each side, meeting under the seat rail */}
        {noFront ? <Bar a={[x, SEAT - 0.24, 0.12]} b={[x, SEAT - 0.02, 0.02]} t={T} m={m.teakD} />
          : <Bar a={[x, 0, HD - 0.02]} b={[x, SEAT - 0.02, 0.02]} t={T} m={m.teak} />}
        <Bar a={[x, 0, -HD + 0.02]} b={[x, SEAT - 0.02, -0.02]} t={T} m={m.teak} />
        {/* back post leaning back, arm post at the front, arm rail joining them */}
        <Bar a={[x, SEAT - 0.03, -HD + 0.07]} b={[x, TOP, -HD - 0.03]} t={T} m={m.teak} />
        {!(broken && sd === -1) && <>
          <Bar a={[x, SEAT, HD - 0.05]} b={[x, SEAT + 0.18, HD - 0.07]} t={T * 0.9} m={m.teak} />
          <Piece m={m.teakD} g={BOX} p={[x, SEAT + 0.19, -0.02]} s={[0.05, 0.03, HD * 2 - 0.02]} r={[0.06, 0, 0]} />
        </>}
      </group>); })}
    {/* seat frame and its cane */}
    {[-1, 1].map((sd) => <Piece key={'r' + sd} m={m.teak} g={BOX} p={[0, SEAT - 0.025, sd * (HD - 0.04)]} s={[HW * 2, 0.05, 0.04]} />)}
    {[-1, 1].map((sd) => <Piece key={'s' + sd} m={m.teak} g={BOX} p={[sd * (HW - 0.02), SEAT - 0.025, 0]} s={[0.04, 0.05, HD * 2 - 0.04]} />)}
    {state !== 'bare' && <Piece m={broken ? m.torn : m.cane} g={PLANE} p={[0, SEAT - 0.012, 0]} s={[HW * 2 - 0.06, HD * 2 - 0.1, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />}
    {/* back: top and bottom rails between the posts, cane panel leaning back with them */}
    <group position={[0, (SEAT + TOP) / 2 + 0.04, -HD - 0.0]} rotation={[-0.22, 0, 0]}>
      <Piece m={m.teak} g={BOX} p={[0, 0.15, 0]} s={[HW * 2, 0.05, 0.035]} />
      <Piece m={m.teak} g={BOX} p={[0, -0.1, 0]} s={[HW * 2, 0.035, 0.03]} />
      {state !== 'bare' && <Piece m={broken ? m.torn : m.cane} g={PLANE} p={[0, 0.025, 0.004]} s={[HW * 2 - 0.06, 0.2, 1]} sh={false} />}
    </group>
  </group></group>);
};

export type PileItem = {x: number; z: number; yaw: number; state?: ChairState};
/** chairs piled pair on pair at one spot (the k-th chair: even = upright on the leg ends below, odd = upside down on
 *  the seat below); n = how many are shown */
export const ChairPile: React.FC<{p: V3; n: number; rotY?: number; states?: ChairState[]; s?: number}> = ({p, n, rotY = 0, states = [], s = 1}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {Array.from({length: Math.max(0, Math.floor(n))}, (_, k) =>
      <CaneChair key={k} p={[0, Math.floor(k / 2) * PAIR_H * s, 0]} flip={k % 2 === 1} state={states[k] ?? 'whole'} s={s} rotY={k % 4 === 2 ? 0.06 : k % 4 === 3 ? -0.05 : 0} />)}
  </group>
);

/** the hand-placed junk heap: [x, z, yaw, flipped-on-the-one-before, state] in a ~2.4 x 1.3 m footprint */
const HEAP: [number, number, number, boolean, ChairState][] = [
  [-0.75, -0.25, 0.3, false, 'broken'], [-0.75, -0.25, 0.3, true, 'bare'],
  [0.0, -0.45, -0.2, false, 'whole'], [0.0, -0.45, -0.2, true, 'broken'],
  [0.78, -0.2, 0.55, false, 'bare'], [0.78, -0.2, 0.55, true, 'whole'],
  [-0.35, 0.35, -0.6, false, 'whole'], [0.45, 0.4, 0.15, false, 'broken'],
  [-1.1, 0.4, 1.2, false, 'bare'], [1.15, 0.35, -0.9, false, 'whole'],
];
/** the junk heap (n = how many chairs are shown, in the order above) with loose legs lying around it */
export const ChairHeap: React.FC<{p: V3; n?: number; rotY?: number}> = ({p, n = HEAP.length, rotY = 0}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {HEAP.slice(0, n).map(([x, z, yaw, flip, state], i) => <CaneChair key={i} p={[x, 0, z]} rotY={yaw} flip={flip} state={state} />)}
    <LooseLeg p={[-0.2, 0, 0.85]} rotY={0.4} />
    <LooseLeg p={[0.9, 0, 0.8]} rotY={-1.1} />
    <LooseLeg p={[-1.3, 0, -0.1]} rotY={2.0} />
  </group>
);

/** one snapped chair leg lying on the ground */
export const LooseLeg: React.FC<{p: V3; rotY?: number; len?: number}> = ({p, rotY = 0, len = 0.4}) => {
  const m = useChairMats();
  return <Piece m={m.teak} g={BOX} p={[p[0], p[1] + 0.017, p[2]]} s={[len, 0.034, 0.034]} r={[0, rotY, 0]} />;
};

/** firewood: chopped legs and rails in a log stack (rows of 5, 4, 3 ...; n rows) about 0.6 m long */
export const Firewood: React.FC<{p: V3; rotY?: number; rows?: number}> = ({p, rotY = 0, rows = 3}) => {
  const m = useChairMats(), r = 0.045, out: React.ReactNode[] = [];
  for (let row = 0; row < rows; row++) for (let i = 0; i < 5 - row; i++) {
    const x = (i - (4 - row) / 2) * r * 2.05, y = r + row * r * 1.75, k = (row * 5 + i) % 3;
    out.push(k === 0
      ? <Piece key={`${row}-${i}`} m={m.teakD} g={BOX} p={[x, y, 0]} s={[r * 1.6, r * 1.6, 0.6]} r={[0, 0, 0.3 * i]} />
      : <Piece key={`${row}-${i}`} m={k === 1 ? m.teak : m.teakD} g={CYL} p={[x, y, (i % 2) * 0.04]} s={[r, 0.58, r]} r={[Math.PI / 2, 0, 0]} />);
  }
  return <group position={p} rotation={[0, rotY, 0]}>{out}</group>;
};

/** a chopping block: a sawn stump, top at 0.36 m */
export const ChoppingBlock: React.FC<{p: V3}> = ({p}) => (<group position={p}>
  <Piece m={shiny('#6e4a2e')} g={CYL} p={[0, 0.17, 0]} s={[0.24, 0.34, 0.24]} />
  <Piece m={shiny('#c8a070')} g={CYL} p={[0, 0.35, 0]} s={[0.22, 0.02, 0.22]} />
</group>);
