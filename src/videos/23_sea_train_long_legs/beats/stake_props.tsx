// 23 beats/stake_props: small life on the sand in front of the two rivals (stake and rival): a red crab that scuttles
// across, shells and starfish. Owner: the stake beat.
import React from 'react';
import {GroundShade} from '../../../engine/kits/shade';
import {groundAt} from '../layout';
import type {V3} from './kit';

const INKED = {inkHero: true};
const Ball: React.FC<{p: V3; s: V3; col: string}> = ({p, s, col}) => <mesh position={p} scale={s} castShadow><sphereGeometry args={[1, 18, 12]} /><meshStandardMaterial color={col} roughness={0.6} /></mesh>;
const Leg: React.FC<{side: number; z: number; lift: number}> = ({side, z, lift}) => <mesh position={[side * 0.13, 0.045 + lift, z]} rotation={[0, 0, side * -0.9]}>
  <cylinderGeometry args={[0.012, 0.008, 0.11, 8]} /><meshStandardMaterial color="#b8321f" roughness={0.6} /></mesh>;
/** A crab 0.35 m over the claws that walks sideways along its own x. p: its place (y is set on the sand); yaw: its turn; walk: metres walked */
export const Crab: React.FC<{p: V3; yaw: number; walk: number}> = ({p, yaw, walk}) => { const g = groundAt([p[0], 0, p[2]]), ph = walk * 40;
  return <>
    <GroundShade p={[g[0], g[1] + 0.012, g[2]]} w={0.5} d={0.4} />
    <group position={[g[0], g[1] + 0.012 * Math.abs(Math.sin(ph)), g[2]]} rotation={[0, yaw, 0]} userData={INKED}>
      <Ball p={[0, 0.09, 0]} s={[0.13, 0.065, 0.095]} col="#dc4a2c" />
      {[-1, 1].map((s) => <React.Fragment key={s}>
        <Ball p={[s * 0.16, 0.12 + 0.02 * Math.sin(ph + s), 0.09]} s={[0.055, 0.045, 0.04]} col="#dc4a2c" />
        <mesh position={[s * 0.045, 0.165, 0.05]}><cylinderGeometry args={[0.009, 0.009, 0.06, 8]} /><meshStandardMaterial color="#b8321f" /></mesh>
        <Ball p={[s * 0.045, 0.2, 0.05]} s={[0.02, 0.02, 0.02]} col="#1b1420" />
        {[-0.05, 0, 0.05].map((z, i) => <Leg key={i} side={s} z={z} lift={0.018 * Math.max(0, Math.sin(ph + i * 2.1 + s))} />)}
      </React.Fragment>)}
    </group></>; };
const star = Array.from({length: 5}, (_, i) => i * 2 * Math.PI / 5);
/** a starfish and shells lying on the sand round p */
export const SandLife: React.FC<{p: V3; seed?: number}> = ({p, seed = 0}) => { const at = (x: number, z: number): V3 => { const g = groundAt([p[0] + x, 0, p[2] + z]); return [g[0], g[1] + 0.02, g[2]]; };
  return <group userData={INKED}>
    <group position={at(0, 0)} rotation={[0, 0.4 + seed, 0]}>{star.map((a) => <group key={a} rotation={[0, a, 0]}><Ball p={[0.085, 0, 0]} s={[0.095, 0.025, 0.034]} col="#e58a3a" /></group>)}</group>
    {[[0.42, 0.2, '#f3e3d2'], [-0.36, 0.28, '#e9b9a8'], [0.2, -0.38, '#f6efe2']].map(([x, z, c], i) => <Ball key={i} p={at(x as number, z as number)} s={[0.06, 0.035, 0.05]} col={c as string} />)}
  </group>; };
/** a striped beach ball 0.36 m across, resting on the sand at p */
export const BeachBall: React.FC<{p: V3; turn?: number}> = ({p, turn = 0}) => { const g = groundAt([p[0], 0, p[2]]);
  return <><GroundShade p={[g[0], g[1] + 0.012, g[2]]} w={0.6} d={0.55} />
    <group position={[g[0], g[1] + 0.17, g[2]]} rotation={[0.5, turn, 0.35]} userData={INKED}>{Array.from({length: 6}, (_, i) => <mesh key={i} castShadow>
      <sphereGeometry args={[0.18, 8, 20, i * Math.PI / 3, Math.PI / 3]} /><meshStandardMaterial color={['#d92b2b', '#f6f3ea', '#2f8fc4'][i % 3]} roughness={0.45} /></mesh>)}</group></>; };
/** a child's tin bucket with its wooden spade stuck in the sand beside it */
export const BucketAndSpade: React.FC<{p: V3}> = ({p}) => { const g = groundAt([p[0], 0, p[2]]);
  return <><GroundShade p={[g[0], g[1] + 0.012, g[2]]} w={0.55} d={0.45} />
    <group position={g} userData={INKED}>
      <mesh position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[0.13, 0.095, 0.24, 20]} /><meshStandardMaterial color="#2f8fc4" roughness={0.45} /></mesh>
      <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.131, 0.126, 0.04, 20]} /><meshStandardMaterial color="#f4d24a" roughness={0.5} /></mesh>
      <mesh position={[0, 0.235, 0]}><cylinderGeometry args={[0.115, 0.115, 0.015, 20]} /><meshStandardMaterial color="#d9b777" roughness={0.95} /></mesh>
      <group position={[0.24, 0.19, -0.05]} rotation={[0, 0, -0.22]}>
        <mesh castShadow><cylinderGeometry args={[0.014, 0.014, 0.42, 10]} /><meshStandardMaterial color="#b98a52" roughness={0.8} /></mesh>
        <mesh position={[0, 0.21, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.014, 0.014, 0.12, 10]} /><meshStandardMaterial color="#b98a52" roughness={0.8} /></mesh>
        <mesh position={[0, -0.17, 0]}><boxGeometry args={[0.12, 0.14, 0.015]} /><meshStandardMaterial color="#d92b2b" roughness={0.5} /></mesh></group>
    </group></>; };
