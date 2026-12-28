// 23 beat payoff's own props: the captain's sign from the moment it leaves the car's hook, and the deck locker he stands
// on. The kit's ScrapSign is one stiff piece under a wide ring: it cannot bend over the shoulders, and in the air its
// thin ring read as a thing apart from the board. Here the sign is ONE piece all the way: the board (SCRAP IRON over
// FOR SALE) with a rope tied through its two top corners. Loose (in the hand, in the air) the rope stands flat over the
// board and the sign turns about its own middle; worn, the rope lies round the neck. karma.tsx draws it too: he wears
// it until he is hired.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {signMat} from '../../../engine/kits/seaside/paint';
import {SIGN_S} from '../world';
import type {V3} from './kit';

export const BOARD_W = 0.62 * SIGN_S, BOARD_H = 0.42 * SIGN_S;
/** the board's top edge and its distance ahead, in the wearer's frame (y up from his feet) */
const TOP: V3 = [0, 0.74, 0.22];
const HOLE = 0.27, ROPE = '#b38a52';
/** the rope's way round the neck in the wearer's frame: from one top corner over the shoulder, behind the neck, back */
const LOOP: V3[] = [[-HOLE, TOP[1] - 0.04, TOP[2]], [-0.17, 0.85, 0.15], [-0.1, 0.915, 0], [0, 0.93, -0.1], [0.1, 0.915, 0], [0.17, 0.85, 0.15], [HOLE, TOP[1] - 0.04, TOP[2]]];
/** the sign's own middle (the loose sign turns about it) and the top of its rope, in the same frame */
export const SIGN_MID: V3 = [0, 0.52, TOP[2]], LOOP_TOP = 0.93;
/** the paper strip the builder slaps across the board, and its tilt there */
export const TILT = 0.13;
export const HiredStrip: React.FC = () => (<mesh castShadow material={signMat('hired23', ['HIRED'], '#fffaf0', '#1f6b3a', 768, 298)}><boxGeometry args={[0.98, 0.38, 0.012]} /></mesh>);
/** round: 0 = the rope stands flat over the board (loose) .. 1 = it lies round a neck; swing: radians, + = the board's
 *  foot swings out; hired: 0 none .. 1 the strip "HIRED" lies across the board (it lands from a little above its size) */
const Parts: React.FC<{swing: number; hired: number; round: number}> = ({swing, hired, round}) => {
  const rope = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(LOOP.map(([x, y, z]) => new THREE.Vector3(x, y, TOP[2] + (z - TOP[2]) * round))), 40, 0.018, 8), [round]);
  return (<>
    <mesh geometry={rope}><meshStandardMaterial color={ROPE} roughness={0.9} /></mesh>
    <group position={TOP} rotation={[-0.06 - swing, 0, 0]}>
      <mesh position={[0, -BOARD_H / 2, 0]} castShadow material={signMat('scrapworn23b', ['SCRAP IRON', 'FOR SALE'], '#f3e6c4', '#b2342c', 768, 528)}><boxGeometry args={[BOARD_W, BOARD_H, 0.025]} /></mesh>
      <mesh position={[0, -BOARD_H / 2, -0.014]}><boxGeometry args={[BOARD_W + 0.04, BOARD_H + 0.04, 0.012]} /><meshStandardMaterial color="#7a5a36" roughness={0.85} /></mesh>
      {hired > 0 && <group position={[0, -BOARD_H / 2, 0.03]} rotation={[0, 0, TILT]} scale={1.2 - 0.2 * hired}><HiredStrip /></group>}
    </group>
  </>);
};
type WornP = {p: V3; face: number; swing?: number; hired?: number};
/** round the neck. p: the wearer's feet; face: his turn; swing and hired as above */
export const WornSign: React.FC<WornP> = ({p, face, swing = 0, hired = 0}) => (
  <group position={p} rotation={[0, face, 0]} userData={{inkHero: true}}><Parts swing={swing} hired={hired} round={1} /></group>);
type LooseP = {mid: V3; q: THREE.Quaternion; swing?: number; round?: number};
/** off the neck (on the hook, in the hand, in the air): mid = its middle in the world, q = its turn (the board's face is
 *  its +z, its rope its +y) */
export const LooseSign: React.FC<LooseP> = ({mid, q, swing = 0, round = 0}) => (
  <group position={mid} quaternion={q} userData={{inkHero: true}}>
    <group position={[-SIGN_MID[0], -SIGN_MID[1], -SIGN_MID[2]]}><Parts swing={swing} hired={0} round={round} /></group>
  </group>);
/** the deck locker at the steamer's land rail (from the deck itself the bulwark hides a man to the chin). p: the middle
 *  of its foot; rot: the deck's own tilt; h: its height */
export const Locker: React.FC<{p: V3; rot: V3; h: number}> = ({p, rot, h}) => (<group position={p} rotation={rot} userData={{inkHero: true}}>
  <mesh position={[0, h / 2, 0]} castShadow><boxGeometry args={[0.95, h, 0.62]} /><meshStandardMaterial color="#8a5f3a" roughness={0.8} /></mesh>
  <mesh position={[0, h + 0.015, 0]} castShadow><boxGeometry args={[1.0, 0.03, 0.67]} /><meshStandardMaterial color="#a9784a" roughness={0.75} /></mesh>
</group>);
