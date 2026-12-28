// 23 beat hook, the opening act's numbers and props: the nut, the spanner (eight clicks, the drop), the chock (the kick)
// and the builder's body for them (a real kneel: hips down, one knee on the sand, his feet on their own marks). Pure
// functions of the frame, so the hands, the props and the checks agree. Frames are film frames (the plan's table).
import React from 'react';
import type * as THREE from 'three';
import {T} from '../../../engine/core/clock';
import {groundY} from '../../../engine/kits/seaside/shore';
import {cardJoints, DIMS16, type CardJointsIn} from '../../../engine/chars_card/pose';
import {carPoint} from '../layout';
import {act, cl, inReach, lerp3, letGo, freeHand, sm, INVENTOR, type PersonO, type V3} from './kit';
import {Chock, GroundShade, Impact, Puff, Spanner, spannerGrip, Sparks} from './lib';
import {HexBolt, HexNut, Steel, SteelWrench} from './tools23';

const DEG = Math.PI / 180;
/** eased 0..1 between two frames */
export const fr01 = (f: number, a: number, b: number) => sm((f - a) / (b - a));

// ---------------------------------------------------------------- the act's frames
/** the eight clicks, the dead stop, the smirk, the spanner's landing, the kick's contact */
export const CLICKS = [8, 9, 11, 12, 14, 15, 17, 18], STOP = 19, SMIRK = 21, LET_GO = 29, LAND = 35, KICK = 40;
/** he steps back up the sand while the camera is up on the car, clear of the wheels' picture; then walks down after his train */
const DROVE = Math.round(T('hook', 'drove') * 30), SEA = Math.round(T('hook', 'sea') * 30), BACK0 = 52, BACK1 = 90, RUN0 = DROVE + 12, RUN1 = SEA + 16;

// ---------------------------------------------------------------- the spanner
/** the last nut, on the outer face of the front truck (its face stands at x 2.12), and how much bigger his spanner is */
export const NUT: V3 = [2.19, groundY(-0.42) + 0.565, -0.468];
const SPAN_S = 1.35, CLICK = 10.5, A0 = 40;
/** the handle's angle over the level, degrees, pointing to the sea side where he kneels */
export const spanDeg = (f: number) => A0 + 1.5 * fr01(f, 3, 6) * (1 - fr01(f, 6, 7)) - CLICK * CLICKS.reduce((n, c) => n + cl(f - c + 1), 0);
/** the same pull without the clicks' steps: his body follows it, only the hands jerk with the handle */
const bodyDeg = (f: number) => A0 - CLICK * CLICKS.length * cl((f - CLICKS[0] + 0.5) / (STOP - CLICKS[0] + 0.5));
/** the lib's spanner hangs down -y with its flat to z: turned so the flat faces the lens (+x) and the handle points to -z */
const spanRot = (deg: number): V3 => [(90 + deg) * DEG, Math.PI / 2, 0];
const LIE: V3 = [2.86, groundY(-0.6) + 0.035, -0.6];
export function spannerAt(f: number): {p: V3; rot: V3} {
  const rot = spanRot(spanDeg(f));
  if (f <= LET_GO) return {p: NUT, rot};
  const u = cl((f - LET_GO) / (LAND - LET_GO)), hop = f > LAND ? 0.05 * Math.max(0, Math.sin(Math.PI * cl((f - LAND) / 4))) : 0;
  return {p: [NUT[0] + (LIE[0] - NUT[0]) * u, NUT[1] + (LIE[1] - NUT[1]) * u * u + hop, NUT[2] + (LIE[2] - NUT[2]) * u], rot: [rot[0] + (-Math.PI / 2 - rot[0]) * u, rot[1] * (1 - u), 0.9 * u]};
}
const grips = (f: number) => { const s = spannerAt(Math.min(f, LET_GO)); return {near: spannerGrip(s.p, s.rot, 0.302 / SPAN_S, SPAN_S), far: spannerGrip(s.p, s.rot, 0.4 / SPAN_S, SPAN_S)}; };

/** where the nut is once the car rolls (its own frame carries it), and the car's pitch down the bank */
const onCar = (f: number): V3 => { const a = carPoint(0, 1.7, 0, -2.6), b = carPoint(f, 1.7, 0, -2.6); return [NUT[0] + b[0] - a[0], NUT[1] + b[1] - a[1], NUT[2] + b[2] - a[2]]; };
const carPitch = (f: number): number => { const a = carPoint(f, 0, 0, -2.6), b = carPoint(f, 0, 0, 2.6); return -Math.atan2(b[1] - a[1], b[2] - a[2]); };

// ---------------------------------------------------------------- the chock
/** under the front truck's outer wheel on its sea side, on the shoulder of the stone block */
const CHOCK: V3 = [2.14, groundY(-1.42) + 0.27, -1.42];
export function chockAt(f: number): {p: V3; rot: V3} | null {
  const a = Math.max(0, f - KICK) / 30;
  if (a > 0.95) return null;   // it has dropped into the shallows, under the picture by then
  return {p: [CHOCK[0] + 1.1 * a, CHOCK[1] + 3.6 * a - 4.9 * a * a, CHOCK[2] - 4.6 * a], rot: [-9 * a, Math.PI / 2, 4 * a]};
}

// ---------------------------------------------------------------- the builder
const KNEEL_P: V3 = [2.45, 0, -1.089], KICK_P: V3 = [2.56, 0, -1.02], SIDE_P: V3 = [3.7, 0, 0.35], SHORE_P: V3 = [5.0, 0, -2.1];
const onSand = (p: V3): V3 => [p[0], groundY(p[2]), p[2]];
/** his body along the pull, found by a search over the pose (both hands inside the arms' reach, the head clear of the
 *  spanner on the picture): [handle's angle, hips' drop, lean, sideways roll, hips' slide] */
const PULL: [number, number, number, number, number][] = [[40, -0.13, -0.032, -0.138, -0.108], [12, -0.153, -0.038, -0.124, 0.003], [-16, -0.207, 0.004, -0.123, 0.006], [-44, -0.21, 0.101, -0.122, -0.087]];
const pullAt = (deg: number): number[] => { const x = cl(deg, -44, 40), i = Math.min(2, PULL.findIndex((k, n) => n < 3 && x >= PULL[n + 1][0])), a = PULL[i], b = PULL[i + 1], u = (a[0] - x) / (a[0] - b[0]);
  return a.map((v, k) => v + (b[k] - v) * u); };
const YAW0 = 0.369, YAW_KICK = 1.45, YAW_WATCH = -2.3, YAW_WALK = 2.63;
/** a floor point in his own frame (x to his right hand's side, z ahead) */
const own = (p: V3, yaw: number, x: number, z: number, up = 0): V3 => { const q: V3 = [p[0] + x * Math.cos(yaw) + z * Math.sin(yaw), 0, p[2] - x * Math.sin(yaw) + z * Math.cos(yaw)]; return [q[0], groundY(q[2]) + up, q[2]]; };

export function builderAt(f: number): {p: V3; o: PersonO} {
  const t = f / 30, up = fr01(f, 31, 36), run = cl((f - RUN0) / (RUN1 - RUN0));
  const back = fr01(f, BACK0, BACK1), flat = f < BACK0 ? lerp3(KNEEL_P, KICK_P, up) : f < RUN0 ? lerp3(KICK_P, SIDE_P, back) : lerp3(SIDE_P, SHORE_P, run), p = onSand(flat);
  const yaw = f < BACK0 ? YAW0 + (YAW_KICK - YAW0) * up : f < RUN0 ? YAW_KICK - 0.75 * fr01(f, BACK0, BACK0 + 8) + (YAW_WATCH - YAW_KICK + 0.75) * fr01(f, BACK1 - 6, BACK1 + 4) : YAW_WATCH + (YAW_WALK - YAW_WATCH) * fr01(f, RUN0, RUN0 + 8);
  const base: PersonO = {face: yaw, gaze: f < LET_GO + 3 ? [5, 1, 1.5] : 'cam', ...act(t, [[0, 'tie', 'angry'], [SMIRK / 30, 'tie', 'smirk'], [33 / 30, 'hips', 'smirk'], [KICK / 30, 'hips', 'grin'], [BACK0 / 30, 'walk', 'grin'], [BACK1 / 30, 'hips', 'grin'], [RUN0 / 30, 'walk', 'grin'], [RUN1 / 30, 'cheer', 'grin']])};
  if (f >= 47) return {p, o: base};
  // the pull: his weight goes down with the handle in one smooth move, and settles after the dead stop
  const [, drop, tip, side, slide] = pullAt(bodyDeg(f)), jolt = f >= STOP ? Math.max(0, 1 - (f - STOP) / 6) * cl(f - STOP + 1) : 0;
  const bob = (drop + 0.012 * jolt) * (1 - up), lean = (tip + 0.035 * jolt) * (1 - up), roll = (side - 0.025 * jolt) * (1 - up), shift = slide * (1 - up);
  // the kick, to his right: the foot drawn in and back (36-38), through the chock on KICK, carried on, set down
  const kickK = fr01(f, 36, 38) * (1 - fr01(f, 43, 46));
  const standL = own(p, yaw, -0.08, 0.032), standR = own(p, yaw, 0.08, 0.032);
  const cocked = own(p, yaw, -0.02, 0.1, 0.2), hit: V3 = [CHOCK[0] + 0.12, CHOCK[1] + 0.13, CHOCK[2] + 0.12], past: V3 = [hit[0] + 0.12, hit[1] + 0.14, hit[2] - 0.02];
  const kickFoot = f < 38 ? lerp3(standR, cocked, fr01(f, 36, 38)) : f < KICK ? lerp3(cocked, hit, cl((f - 38) / 2) ** 1.5) : f < 43 ? lerp3(hit, past, cl((f - KICK) / 2)) : lerp3(past, standR, fr01(f, 43, 46));
  const feet = {L: lerp3(own(KNEEL_P, YAW0, -0.08, 0.21), standL, up), R: f < 36 ? lerp3(own(KNEEL_P, YAW0, 0.08, -0.2, 0.03), standR, up) : kickFoot};
  const mix = (a: V3, b: V3, k: number): V3 => lerp3(a, b, k);
  const arms = f >= 35 ? {hL: mix([-0.28, 0.4, -0.02], [-0.44, 0.92, 0.12], kickK), hR: mix([0.28, 0.4, -0.02], [0.4, 0.66, 0.2], kickK)} : {};
  const o: PersonO = {...base, feet, track: {bob, lean: lean + 0.05 * kickK, roll: roll - 0.3 * kickK, shift, hopY: 0, ...arms}};
  if (f >= LET_GO + 6) return {p, o};
  const g = grips(f), hold = (side: 'L' | 'R', at: V3) => letGo(t, (LET_GO + 1) / 30, inReach(INVENTOR, p, o, f, side, at), () => freeHand(INVENTOR, p, o, f, side));
  const L = hold('L', g.near), R = hold('R', g.far);
  return {p, o: {...o, grab: {...(L ? {L} : {}), ...(R ? {R} : {})}}};
}
/** how far each hand is from its place on the handle (metres): the check reads it, 0 while he holds */
export const handGap = (f: number): [number, number] => { const {p, o} = builderAt(f), g = grips(f), j = cardJoints({card: INVENTOR, p, ...o} as unknown as CardJointsIn, f, [9, 1, p[2]], DIMS16);
  const d = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); return [d(j.hL, g.near), d(j.hR, g.far)]; };

// ---------------------------------------------------------------- drawn
/** the clicks that throw a spark, and the way it flies: off the nut, toward the lens and down */
const SPARK_ON = [8, 11, 14, 17];
export const ActProps: React.FC<{f: number; cam: THREE.Vector3}> = ({f, cam}) => {
  const s = spannerAt(f), c = chockAt(f), nutOut: V3 = [NUT[0] + 0.07, NUT[1], NUT[2]];
  return <>
    {/* the foot's iron plate with the nut on it: bolted to the truck, so both leave with the car. The nut turns with the
        wrench's jaw and stays as the last click left it */}
    <group position={onCar(f)} rotation={[carPitch(f) - carPitch(0), 0, 0]}>
      {/* the truck's own blue-black iron, as deep as the gap to the housing, so it is a part of the truck and no loose card */}
      <mesh position={[-0.133, 0.1, 0]} castShadow><boxGeometry args={[0.2, 0.36, 0.17]} />{col('#141a27', 0.55, 0.3)}</mesh>
      {[-0.045, 0.045].map((z) => <HexBolt key={z} p={[-0.095, 0.235, z]} rot={[0, 0, -Math.PI / 2]} s={0.9} />)}
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.019 * SPAN_S, 0.019 * SPAN_S, 0.1, 20]} /><Steel color="#7d828c" rough={0.4} /></mesh>
      <HexNut rot={spanRot(spanDeg(Math.min(f, LET_GO)))} s={SPAN_S} />
    </group>
    <Spanner p={s.p} rot={s.rot} s={SPAN_S} />
    <Workbench />
    {f >= LAND && <GroundShade p={[LIE[0], LIE[1] - 0.025, LIE[2]]} w={0.9} d={0.5} />}
    {c && <Chock p={c.p} rot={c.rot} s={1.1} />}
    {SPARK_ON.map((k) => <Sparks key={k} p={nutOut} age={(f - k) / 30} n={9} size={0.42} life={0.13} dir={[0.8, 0.5, 0.2]} seed={k} />)}
    <Impact p={nutOut} age={(f - STOP) / 30} cam={cam} size={0.34} />
    <Puff p={LIE} age={(f - LAND) / 30} size={0.26} n={7} seed={5} />
    <Impact p={[CHOCK[0] + 0.1, CHOCK[1] + 0.14, CHOCK[2] + 0.12]} age={(f - KICK) / 30} cam={cam} size={0.36} />
    <Puff p={[CHOCK[0], CHOCK[1] - 0.05, CHOCK[2]]} age={(f - KICK) / 30} size={0.3} n={7} dir={[0.4, 0.3, -1]} seed={9} />
  </>;
};

// ---------------------------------------------------------------- his things on the sand
const col = (c: string, rough = 0.7, metal = 0) => <meshStandardMaterial color={c} roughness={rough} metalness={metal} />;
const at = (x: number, z: number, up = 0): V3 => [x, groundY(z) + up, z];
const Bx: React.FC<{p: V3; s: V3; c: string; r?: V3; metal?: number}> = ({p, s, c, r, metal}) => <mesh position={p} rotation={r} castShadow><boxGeometry args={s} />{col(c, metal ? 0.35 : 0.75, metal)}</mesh>;
/** the spare nuts and bolts on the cloth, [x, z, turn]: they lie on their flats, a little bigger than the one he does up */
const LOOSE_S = 1.45, CLOTH_NUTS: V3[] = [[-0.16, -0.21, 0.3], [-0.02, -0.135, 1.1], [-0.17, 0.2, 0.7]], CLOTH_BOLTS: V3[] = [[-0.17, 0, 1.2], [-0.02, 0.24, -0.5], [0.14, -0.23, 0.6]];
/** the front of the opening picture: an open tool box, a striped cloth with spare nuts, bolts and a hammer, a coil of rope,
 *  an oil can, shells. Low and flat, so nothing covers him, and no bare sand lies under the captions */
export const Workbench: React.FC = () => <>
  <GroundShade p={at(3.32, -1.5, 0.012)} w={1.0} d={0.8} /><GroundShade p={at(3.3, -0.98, 0.01)} w={1.1} d={1.1} />
  <group position={at(3.3, -1.52)} rotation={[0, 0.25, 0]} userData={{inkHero: true}}>
    <Bx p={[0, 0.1, 0]} s={[0.26, 0.2, 0.44]} c="#2f7f86" /><Bx p={[-0.17, 0.25, 0]} s={[0.03, 0.22, 0.44]} c="#3a939b" r={[0, 0, 0.5]} />
    <Bx p={[0, 0.205, 0]} s={[0.21, 0.01, 0.39]} c="#1f3a40" />
    <SteelWrench p={[0.03, 0.36, -0.08]} rot={[0.35, Math.PI / 2, 0]} s={0.55} />
    <mesh position={[-0.03, 0.27, 0.1]} rotation={[-0.5, 0, 0]} castShadow><capsuleGeometry args={[0.024, 0.16, 6, 16]} />{col('#8a5a30', 0.6)}</mesh>
  </group>
  <group position={at(3.3, -0.98, 0.012)} rotation={[-0.149, 0.12, 0]} userData={{inkHero: true}}>
    {[0, 1, 2, 3, 4].map((i) => <Bx key={i} p={[0, 0, (i - 2) * 0.13]} s={[0.54, 0.016, 0.13]} c={i % 2 ? '#c8463c' : '#f4ead2'} />)}
    {/* the hammer: a turned ash handle, a steel head */}
    <group position={[0.1, 0.04, 0.02]} rotation={[0, 0.5, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><capsuleGeometry args={[0.019, 0.38, 6, 16]} />{col('#b57b43', 0.6)}</mesh>
      <mesh position={[0, 0.012, 0.18]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.034, 0.034, 0.15, 28]} /><Steel /></mesh>
      {[-0.062, 0.062].map((x) => <mesh key={x} position={[x, 0.012, 0.18]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.045, 0.045, 0.045, 28]} /><Steel color="#a4a8b0" /></mesh>)}
    </group>
    {CLOTH_NUTS.map(([x, z, a]) => <HexNut key={`n${x}`} p={[x, 0.008 + 0.0215 * LOOSE_S, z]} rot={[Math.PI / 2, 0, a]} s={LOOSE_S} />)}
    {CLOTH_BOLTS.map(([x, z, a]) => <HexBolt key={`b${x}`} p={[x, 0.008 + 0.026 * LOOSE_S, z]} rot={[Math.PI / 2, 0, a]} s={LOOSE_S} />)}
  </group>
  <group position={at(3.42, -0.42, 0.03)} userData={{inkHero: true}}>
    {[0.17, 0.13, 0.15].map((r, i) => <mesh key={i} position={[0, i * 0.042, 0]} rotation={[Math.PI / 2, 0, i]}><torusGeometry args={[r, 0.027, 8, 24]} />{col('#c9a468', 0.95)}</mesh>)}
  </group>
  <group position={at(2.98, -1.72)} userData={{inkHero: true}}>
    <mesh position={[0, 0.07, 0]} castShadow><cylinderGeometry args={[0.075, 0.085, 0.14, 16]} />{col('#c23b34', 0.4, 0.2)}</mesh>
    <mesh position={[0, 0.17, 0]}><coneGeometry args={[0.075, 0.08, 16]} />{col('#c23b34', 0.4, 0.2)}</mesh>
    <mesh position={[0.07, 0.24, 0]} rotation={[0, 0, -0.7]}><cylinderGeometry args={[0.009, 0.014, 0.2, 8]} />{col('#a9b4bf', 0.3, 0.8)}</mesh>
  </group>
  {/* down the sand to the water, for the wide pictures: a net spread to dry with its cork floats, weed at the tide's edge */}
  <group position={at(4.5, -2.5, 0.03)} rotation={[-0.149, 0.3, 0]} userData={{inkHero: true}}>
    {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => <React.Fragment key={i}><Bx p={[i * 0.17, 0, 0.03 * (i % 2)]} s={[0.018, 0.012, 1.4]} c="#3f6f66" r={[0, 0.04 * (i % 3), 0]} /><Bx p={[0.03 * (i % 2), 0.008, i * 0.17]} s={[1.4, 0.012, 0.018]} c="#3f6f66" r={[0, 0.04 * (i % 3), 0]} /></React.Fragment>)}
    {[-3, -1.8, -0.6, 0.6, 1.8, 3].map((i) => <mesh key={'c' + i} position={[0.78, 0.05, i * 0.24]} scale={[0.075, 0.06, 0.075]}><sphereGeometry args={[1, 14, 10]} />{col(i > 0 === i % 1 < 0 ? '#c8463c' : '#e3c07a', 0.8)}</mesh>)}
  </group>
  {[[4.3, -3.9, 0.3], [6.4, -4.2, 1.1], [7.0, -3.3, 2.0], [5.8, -2.6, 0.8], [3.7, -3.3, 2.6]].map(([x, z, a], i) => <group key={'w' + i} position={at(x, z, 0.015)} rotation={[-0.149, a, 0]} userData={{inkHero: true}}>
    {[-2, -1, 0, 1, 2].map((k) => <Bx key={k} p={[0.09 * k, 0.006 * k + 0.014, 0.05 * Math.sin(k * 2 + i)]} s={[0.05, 0.014, 0.5 - 0.06 * Math.abs(k)]} c={k % 2 ? '#5d6b2c' : '#74803a'} r={[0, 0.28 * k, 0]} />)}</group>)}
  {[[3.05, -0.72], [3.58, -1.25], [3.55, -0.68], [2.85, -1.38], [3.62, -1.75]].map(([x, z], i) => <mesh key={'sh' + i} position={at(x, z, 0.012)} rotation={[0, i * 1.3, 0]} scale={[0.045, 0.024, 0.036]} userData={{inkHero: true}}><sphereGeometry args={[1, 12, 8]} />{col(i % 2 ? '#f6d9cf' : '#fbf3e4', 0.6)}</mesh>)}
</>;
