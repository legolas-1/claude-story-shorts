// Seaside kit (kit-docs 40): the sea train, a tram saloon on four tall thin legs that runs on rails laid on the seabed
// (the story's odd object and hero prop; the story animates it). Local frame: y 0 = the rail tops, x across, z along,
// the front at -z. The car body is the Meshy model (hull, glazed saloon, upper deck under a striped canopy, lifeboat,
// lifebelts, bell). Ours, in code, because the story moves or grows them: four wheel trucks, four shiny iron legs with
// ties and cross braces, the chalk marks, the foam rings, a pennant and (when the story says) the Meshy ship's wheel.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BOX, CYL, lam, paint, foam, signMat, type V3} from './paint';
import {Rod, PennantCloth, groundY, RAIL_GAUGE, RAIL_TOP, COAST_Z, SHELF_Y} from './shore';
import {richStd} from '../preload';
import {Meshy, REAL, SEASIDE_MODELS} from './meshy';

/** the wheel truck at each foot (the Meshy model: a riveted navy iron housing over four spoked steel wheels, a socket
 *  on top for the leg; 1.6 m long, 1.14 m high): the turn that lays its wheels along the rails, its wheels' bottom and
 *  its socket's top in the car's frame (its wheels straddle the rail and stand on the stone blocks) */
const TRUCK = {yaw: Math.PI / 2, base: -0.45, top: 0.66};
/** half the wheelbase (the feet stand at z +-FOOT_Z) and the deck's half sizes */
export const FOOT_Z = 2.6, DECK_W = 3.9, DECK_L = 6.8;
/** how far up the legs the tie ring sits (0 foot .. 1 top): the legs are bare below it */
const KNEE = 0.6;
/** the car frame's base above the ground: its wheels (0.3 m) stand on the rail's top */
const WHEEL_UP = RAIL_TOP + 0.27;
export type SeaTrainP = {
  z: number;            // where its middle stands along the rails
  x?: number;
  legs?: number;        // the legs' height (m): 5.6 as first built, 6.6 rebuilt "with even longer legs"
  t: number;            // seconds: pennant, bell, valance, wheels
  roll?: number;        // metres rolled (kept for the story's bookkeeping: the Meshy truck's wheels sit half in their housing and do not turn)
  tip?: number;         // 0 upright .. 1 knocked on its side to +x (the storm); negative = to -x
  sway?: number;        // radians: the car swaying on its thin legs
  wheel?: boolean;      // the ship's wheel fitted at the front (the loop)
  marks?: boolean;      // three chalk marks on the front leg (knee, waist, chest)
  notice?: string[];    // a notice nailed to the saloon's front
  level?: number;       // the sea level, for the foam rings round the legs (absent = none)
  coast?: boolean;      // on the level coast line (shore.tsx COAST_Z): z is then its place ALONG the coast (world x), heading east
  sink?: number;        // metres the car stands lower: on the coast line its rails in a trench under the sea, so a high tide
                        // covers half its legs; knocked over, the wreck settled into the surf (video 23 stills review)
};
/** the Meshy body's floors above the leg tops (m): the end platforms of the main deck, the upper deck under the canopy */
export const BODY = {deck: 0.55, top: 3.05};
/** the height of the main deck's floor above the rails */
export const deckY = (legs = 5.6): number => legs + BODY.deck;
/** the upper deck's floor above the rails */
export const topDeckY = (legs = 5.6): number => legs + BODY.top;
/** the car's pose on the rails at z: its base height and its pitch down the bank */
export function trainPose(z: number): {y: number; pitch: number} {
  const yf = groundY(z - FOOT_Z), yr = groundY(z + FOOT_Z);
  return {y: (yf + yr) / 2 + WHEEL_UP, pitch: -Math.atan2(yr - yf, 2 * FOOT_Z)};
}
/** a point of the car's own frame in the world (upright car) */
export function trainPoint(p: SeaTrainP, local: V3): V3 {
  if (p.coast) return [p.z - local[2], SHELF_Y + WHEEL_UP - (p.sink ?? 0) + local[1], COAST_Z + local[0]];   // heading east: the car's front (-z) is world +x
  const {y, pitch} = trainPose(p.z), c = Math.cos(pitch), s = Math.sin(pitch);
  return [(p.x ?? 0) + local[0], y - (p.sink ?? 0) + local[1] * c - local[2] * s, p.z + local[1] * s + local[2] * c];
}

/** a ship's wheel on its stand (the Meshy model: varnished spokes, a brass hub and ring; 1.25 m high), origin at its foot */
export const ShipWheel: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => <Meshy k="wheel" p={p} rotY={rotY} shade={[1.2, 0.8]} />;

/** the Meshy body: its long side is the model's x, so it is turned to lie along the rails; its height in metres */
const BODY_YAW = Math.PI / 2, BODY_H = 1.525 * REAL.train;
export const SeaTrain: React.FC<SeaTrainP> = (p) => {
  const {x = 0, legs = 5.6, t, tip = 0, sway = 0, wheel = false, marks = false, notice, level, coast = false} = p;
  const z = coast ? 0 : p.z;
  // the stilt legs are ours (the story makes them grow): shiny painted iron that mirrors the sky like the Meshy metal
  const iron = richStd('ssLegIron', () => new THREE.MeshStandardMaterial({color: '#5b6672', metalness: 1, roughness: 0.28, envMapIntensity: 1.3}));
  const ring = useMemo(() => new THREE.MeshBasicMaterial({map: paint('legFoamTex', 256, 32, foam, [2, 1]), transparent: true, depthWrite: false, opacity: 0.8, side: THREE.DoubleSide}), []);
  const pose = coast ? {y: SHELF_Y + WHEEL_UP, pitch: 0} : trainPose(z), y = pose.y - (p.sink ?? 0), pitch = pose.pitch, D = deckY(legs), hw = RAIL_GAUGE / 2, tw = hw - 0.25, tz = FOOT_Z - 0.3;
  const feet: V3[] = [[-hw, TRUCK.top, -FOOT_Z], [hw, TRUCK.top, -FOOT_Z], [-hw, TRUCK.top, FOOT_Z], [hw, TRUCK.top, FOOT_Z]];
  const tops: V3[] = [[-tw, legs, -tz], [tw, legs, -tz], [-tw, legs, tz], [tw, legs, tz]];
  const at = (i: number, k: number): V3 => [0, 1, 2].map((j) => feet[i][j] + (tops[i][j] - feet[i][j]) * k) as V3;
  const carFlag = 0.3 * Math.sin(t * 2.2);   // the pennant swings in the wind (its cloth ripples: PennantCloth)
  const side = tip < 0 ? -1 : 1;   // it falls to +x (tip > 0) or to -x (tip < 0), turning on that side's wheels
  return (<group position={coast ? [p.z, 0, COAST_Z] : [x, 0, 0]} rotation={[0, coast ? -Math.PI / 2 : 0, 0]}><group position={[side * hw, y - 0.27, z]} rotation={[0, 0, -tip * 1.42]}><group position={[-side * hw, 0.27, 0]} rotation={[pitch, 0, sway]} userData={{inkHero: true}}>
    {/* the four wheel trucks */}
    {feet.map((f, i) => <Meshy key={'f' + i} k="truck" p={[f[0], TRUCK.base, f[2]]} rotY={TRUCK.yaw} />)}
    {/* the legs: thin iron tubes, tied and cross-braced */}
    {feet.map((_, i) => <Rod key={'l' + i} a={feet[i]} b={tops[i]} r={0.085} m={iron} />)}
    {/* one tie ring at the knees and thin tie rods crossed above it only: below the knees the four legs stand bare
        and skinny in the sea (the story's "four skinny legs"; a full lattice read as a scaffold tower) */}
    {[[0, 1], [2, 3], [0, 2], [1, 3]].map(([a, b], i) => <group key={'b' + i}>
      <Rod a={at(a, KNEE)} b={at(b, KNEE)} r={0.04} m={iron} />
      <Rod a={at(a, KNEE)} b={at(b, 0.97)} r={0.018} m={iron} sh={false} /><Rod a={at(b, KNEE)} b={at(a, 0.97)} r={0.018} m={iron} sh={false} />
    </group>)}
    {/* cast collars at the knees and under the car */}
    {feet.map((_, i) => [KNEE, 0.97].map((k) => <mesh key={'c' + i + k} geometry={CYL} material={iron} position={at(i, k)} scale={[0.14, 0.16, 0.14]} />))}
    {/* the chalk marks on the front leg: knee, waist, chest */}
    {marks && [1, 3].map((leg) => [0.8, 1.3, 1.8].map((h, i) => <mesh key={'m' + leg + i} geometry={CYL} material={lam('ssChalkMark', {color: '#ffffff', emissive: '#bbbbbb'})} position={at(leg, (h - TRUCK.top) / (legs - TRUCK.top))} scale={[0.11, 0.09, 0.11]} />))}
    {/* foam rings where the legs stand in the sea */}
    {level !== undefined && tip === 0 && feet.map((f, i) => { const ly = level - y - 0.0, k = (ly - feet[i][1]) / (legs - TRUCK.top); if (k < 0 || k > 1) return null; const q = at(i, k), legFoam = 0.75 + 0.2 * Math.sin(t * 2.4 + i);   // the rings breathe with the swell
      return <mesh key={'r' + i} material={ring} position={[q[0], ly + 0.04, f[2] + (q[2] - f[2])]} rotation={[-Math.PI / 2, 0, t * 0.4 + i]} scale={legFoam}><ringGeometry args={[0.12, 0.6, 20]} /></mesh>; })}
    {/* an iron frame tying the leg tops, the Meshy car body bolted on it (its long side along the rails) */}
    {[[0, 1], [2, 3], [0, 2], [1, 3]].map(([a, b], i) => <Rod key={'fr' + i} a={tops[a]} b={tops[b]} r={0.09} m={iron} />)}
    <Meshy k="train" p={[0, legs, 0]} rotY={BODY_YAW} />
    {/* the pennant at the front */}
    <mesh geometry={CYL} material={iron} position={[0, legs + BODY_H + 0.7, -DECK_L / 2 + 0.6]} scale={[0.03, 1.4, 0.03]} />
    <group position={[0.02, legs + BODY_H + 1.15, -DECK_L / 2 + 0.6]} rotation={[0, carFlag, 0]} scale={[1.3, 0.5, 1]} userData={{inkOff: true}}><PennantCloth t={t} col="#2f9fb8" amp={0.16} /></group>
    {notice && <mesh geometry={BOX} material={signMat('ssNotice' + notice.join(''), notice, '#fff6dc', '#2a2a30', 256, 256)} position={[0, D + 1.2, -DECK_L / 2 - 0.03]} scale={[0.8, 0.8, 0.02]} />}
    {wheel && <ShipWheel p={[0, D, -DECK_L / 2 + 0.55]} />}
  </group></group></group>);
};

// ---------------------------------------------------------------- the same car as data (the Blender set kit, kit-docs 41)
const m4 = (p: V3, r: V3) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1));
/** the world place of the frame SeaTrain draws its parts in (the three nested groups above), as a position and an
 *  Euler XYZ turn: a Blender set keys its car group with it every frame */
export function trainFrame(p: Omit<SeaTrainP, 't' | 'level'>): {p: V3; r: V3} {
  const {x = 0, tip = 0, sway = 0, coast = false} = p, z = coast ? 0 : p.z;
  const pose = coast ? {y: SHELF_Y + WHEEL_UP, pitch: 0} : trainPose(z), y = pose.y - (p.sink ?? 0), pitch = pose.pitch, hw = RAIL_GAUGE / 2, side = tip < 0 ? -1 : 1;
  const m = m4(coast ? [p.z, 0, COAST_Z] : [x, 0, 0], [0, coast ? -Math.PI / 2 : 0, 0])
    .multiply(m4([side * hw, y - 0.27, z], [0, 0, -tip * 1.42])).multiply(m4([-side * hw, 0.27, 0], [pitch, 0, sway]));
  const pos = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  m.decompose(pos, q, s);
  const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
  return {p: [pos.x, pos.y, pos.z], r: [e.x, e.y, e.z]};
}
/** the car's parts in its own frame, as SeaTrain draws them: the Meshy models (key, place, turn), the iron rods
 *  [from, to, radius] and the cast collars, for a Blender set */
export function trainParts(legs = 5.6): {meshy: {k: string; file: string; s: number; p: V3; rotY: number}[]; rods: [V3, V3, number][]; collars: V3[]; pole: [V3, V3]} {
  const file = (k: string) => (SEASIDE_MODELS[k] as {file: string}).file;
  const hw = RAIL_GAUGE / 2, tw = hw - 0.25, tz = FOOT_Z - 0.3;
  const feet: V3[] = [[-hw, TRUCK.top, -FOOT_Z], [hw, TRUCK.top, -FOOT_Z], [-hw, TRUCK.top, FOOT_Z], [hw, TRUCK.top, FOOT_Z]];
  const tops: V3[] = [[-tw, legs, -tz], [tw, legs, -tz], [-tw, legs, tz], [tw, legs, tz]];
  const at = (i: number, k: number): V3 => [0, 1, 2].map((j) => feet[i][j] + (tops[i][j] - feet[i][j]) * k) as V3;
  const pairs = [[0, 1], [2, 3], [0, 2], [1, 3]];
  const rods: [V3, V3, number][] = [
    ...feet.map((f, i): [V3, V3, number] => [f, tops[i], 0.085]),
    ...pairs.flatMap(([a, b]): [V3, V3, number][] => [[at(a, KNEE), at(b, KNEE), 0.04], [at(a, KNEE), at(b, 0.97), 0.018], [at(b, KNEE), at(a, 0.97), 0.018]]),
    ...pairs.map(([a, b]): [V3, V3, number] => [tops[a], tops[b], 0.09]),
  ];
  return {meshy: [...feet.map((f) => ({k: 'truck', file: file('truck'), s: REAL.truck, p: [f[0], TRUCK.base, f[2]] as V3, rotY: TRUCK.yaw})),
    {k: 'train', file: file('train'), s: REAL.train, p: [0, legs, 0], rotY: BODY_YAW}],
    rods, collars: feet.flatMap((_, i) => [at(i, KNEE), at(i, 0.97)]),
    pole: [[0, legs + BODY_H, -DECK_L / 2 + 0.6], [0, legs + BODY_H + 1.4, -DECK_L / 2 + 0.6]]};
}
