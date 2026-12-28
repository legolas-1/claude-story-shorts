// Seaside kit (kit-docs 40): the props and the life of the seaside town. Set dressing carries no ink line (inkOff);
// the story's own props (the beach coach, the ticket board, the pipe) sit in inkHero groups. Everything that moves
// takes t (seconds), so the story's clock drives it.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {GroundShade} from '../shade';
import {ChimneySmoke} from '../../fx/fx';
import {BOX, CYL, BALL, lam, flat, paint, rnd, stripes, signMat, type V3} from './paint';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {Rod, PennantCloth} from './shore';
import {Meshy, BOAT_HUES, CHAIR_HUES, PARASOL_HUES, SAIL_HUES, REAL} from './meshy';

const QUIET = {inkOff: true}, HERO = {inkHero: true};
const BLACK = '#2b2d36';

/** a spoked cart wheel in its own xy plane (radius r) */
export const SpokeWheel: React.FC<{p: V3; r: number; col: string; spin?: number}> = ({p, r, col, spin = 0}) => (<group position={p} rotation={[0, Math.PI / 2, 0]}><group rotation={[0, 0, spin]}>
  <mesh material={flat(col)} castShadow><torusGeometry args={[r, r * 0.09, 8, 28]} /></mesh>
  {[0, 1, 2, 3, 4].map((i) => <mesh key={i} geometry={CYL} material={flat(col)} rotation={[0, 0, i * Math.PI / 5]} scale={[r * 0.045, r * 2, r * 0.045]} />)}
  <mesh geometry={CYL} material={flat(BLACK)} rotation={[Math.PI / 2, 0, 0]} scale={[r * 0.16, r * 0.3, r * 0.16]} />
</group></group>);

/** the captain's beach coach: a black and gold coach with a roof bench, its shafts on a trestle (it waits for the low
 *  tide; no horse in the picture), a LOW TIDE ONLY board on its side and, when sold, a SOLD OUT board on its door.
 *  Origin on the ground under its middle; it faces +x. Its windows span y 1.55..2.25. */
/** the Meshy coach in our frame: the turn that makes it face +x, half its width, where the boards hang */
export const COACH = {yaw: 0, halfW: 1.09, signX: 0, signY: 1.42, soldY: 2.0, roofY: 2.6};
const BOARD = new RoundedBoxGeometry(1.4, 0.44, 0.04, 2, 0.015);
/** the SOLD OUT board slapped onto its nail: a short damped rock in its first 0.6 s, then flat on the door (a
 *  board that kept swinging read as loose, stills review 2026-12-22; its edge crawled over the shadow: FLICKER) */
export const boardSettle = (age: number): number => (age >= 0 && age < 0.6 ? 0.12 * Math.exp(-6 * age) * Math.sin(18 * age) : 0);
export const BeachCoach: React.FC<{p: V3; rotY?: number; t: number; sold?: boolean; soldAge?: number; bob?: number}> = ({p, rotY = 0, t, sold = false, soldAge = 9, bob = 0}) => {
  const boardSwing = boardSettle(soldAge);
  return (<group position={[p[0], p[1] + bob, p[2]]} rotation={[0, rotY, 0]}>
    <Meshy k="coach" rotY={COACH.yaw} shade={[4.4, 2.6]} />
    {/* painted boards hung on its sides (lettering stays ours: a model's painted text comes out garbled) */}
    {[-1, 1].map((s) => <group key={s} position={[COACH.signX, 0, s * COACH.halfW]} rotation={[0, s > 0 ? 0 : Math.PI, 0]} userData={QUIET}>
      <mesh geometry={BOARD} material={signMat('lowtide', ['LOW TIDE', 'ONLY'], '#f6e7b8', BLACK, 256, 128)} position={[0, COACH.signY, 0]} castShadow />
      {sold && s > 0 && <group position={[0, COACH.soldY + 0.26, 0.03]} rotation={[0, 0, boardSwing]}><mesh geometry={BOARD} material={signMat('soldout', ['SOLD OUT'], '#fff6dc', '#2a2a30', 256, 96)} position={[0, -0.26, 0]} scale={[0.72, 0.82, 1]} castShadow /></group>}
    </group>)}
  </group>);
};

/** the Meshy poster board in model units: where its blank panel sits (middle height, size, how far its face stands
 *  out from the board's middle) */
export const POSTER = {y: 1.33, w: 1.52, h: 0.9, z: 0.05};
/** a poster board on two posts (the Meshy model at its real 2.6 m, times s) with our painted lettering on its panel
 *  (lettering stays ours: a model's painted text comes out garbled). Its face looks to +z. */
export const Hoarding: React.FC<{p: V3; rotY?: number; lines: string[]; bg?: string; ink?: string; s?: number}> = ({p, rotY = 0, lines, bg = '#f4d24a', ink = '#2b2d36', s = 1}) => {
  const u = REAL.board * s;
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Meshy k="board" s={s} shade={[2.6 * s, 0.9 * s]} />
    <mesh userData={QUIET} material={signMat('hoard' + lines.join('') + bg, lines, bg, ink, 384, 228)} position={[0, POSTER.y * u, POSTER.z * u]} scale={[POSTER.w * u, POSTER.h * u, 1]}><planeGeometry args={[1, 1]} /></mesh>
  </group>);
};
/** a small notice board stood on the sand (the same poster board at 1.8 m) */
export const ABoard: React.FC<{p: V3; rotY?: number; lines: string[]; bg?: string; ink?: string}> = ({p, rotY = 0, lines, bg = '#fff6dc', ink = '#8c2f3c'}) => (
  <Hoarding p={p} rotY={rotY} lines={lines} bg={bg} ink={ink} s={0.7} />);
/** the Meshy ticket kiosk in metres: where its blank board sits above the window, and its finial's top */
export const KIOSK = {signY: 2.2, signZ: 0.84, signW: 0.74, signH: 0.26, top: 3.42};
/** the ticket kiosk at the head of the rails (the Meshy model: striped roof, a brass-grilled window), TICKETS painted
 *  on its board, a pennant on its finial. Its window looks to +z. */
export const TicketHut: React.FC<{p: V3; rotY?: number; t: number}> = ({p, rotY = 0, t}) => {
  const hutPennant = 0.3 * Math.sin(t * 2.4);   // the pennant on the ticket kiosk swings in the wind
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Meshy k="kiosk" shade={[2.6, 2.6]} />
    <group userData={QUIET}>
      <mesh material={signMat('tickets', ['TICKETS'], '#8c2f3c', '#f6e7b8', 256, 96)} position={[0, KIOSK.signY, KIOSK.signZ]} scale={[KIOSK.signW, KIOSK.signH, 1]}><planeGeometry args={[1, 1]} /></mesh>
      <mesh geometry={CYL} material={flat('#f4efe4')} position={[0, KIOSK.top + 0.5, 0]} scale={[0.025, 1.0, 0.025]} />
      <group position={[0.015, KIOSK.top + 0.82, 0]} rotation={[0, hutPennant, 0]} scale={[0.8, 0.34, 1]}><PennantCloth t={t + 1.7} col="#f4c63a" amp={0.1} /></group>
    </group>
  </group>);
};

/** a clinker rowing boat (3.4 m): pulled up on the shingle, or afloat and bobbing */
export const Rowboat: React.FC<{p: V3; rotY?: number; v?: number; t: number; afloat?: boolean}> = ({p, rotY = 0, v = 0, t, afloat = false}) => {
  const boatBob = afloat ? 0.07 * Math.sin(t * 1.5 + p[0]) : 0, boatRock = afloat ? 0.08 * Math.sin(t * 1.1 + p[2]) : 0.1;   // afloat it bobs and rocks; ashore it lies heeled over
  // the Meshy boat (its long side is the model's x): afloat it sits a third of its side deep in the water
  return <Meshy k={'boat' + (v % BOAT_HUES.length)} p={[p[0], p[1] + boatBob - (afloat ? 0.3 : 0), p[2]]} rotY={rotY + Math.PI / 2} rot={[boatRock, 0, 0]} shade={afloat ? undefined : [3.8, 2.0]} />;
};
/** the Meshy fishing boat's turn that puts its bow to the east (its bow is at the model's -x), and how deep it floats */
const SAIL = {yaw: Math.PI, draught: 0.7};
/** far fishing boats under rust-red sails (the Meshy boat, 9 m; recoloured copies), sailing slowly along the horizon */
export const SailBoats: React.FC<{t: number; level: number; n?: number}> = ({t, level, n = 6}) => (<group userData={QUIET}>
  {Array.from({length: n}, (_, i) => { const sail = ((-120 + i * 47 + t * (0.5 + 0.3 * rnd(i))) % 280 + 280) % 280 - 140, z = -60 - rnd(i + 3) * 80;   // each boat sails east and comes round again
    return <Meshy key={i} k={'sail' + (i % SAIL_HUES.length)} p={[sail, level - SAIL.draught + 0.1 * Math.sin(t * 1.3 + i), z]} rotY={SAIL.yaw} rot={[0.05 * Math.sin(t * 0.9 + i), 0, 0]} s={0.85 + 0.4 * rnd(i + 5)} sh={false} />; })}
</group>);
/** gulls wheeling round a point (the Meshy gull, 1.3 m across its spread wings, its beak to the model's +z): each
 *  glides round, banking into its turn and levelling again */
export const Gulls: React.FC<{at: V3; t: number; n?: number; r?: number; size?: number}> = ({at, t, n = 5, r = 6, size = 1}) => (
  <group userData={QUIET}>{Array.from({length: n}, (_, i) => { const gull = t * (0.5 + 0.2 * rnd(i)) + i * 2.1, rr = r * (0.5 + 0.7 * rnd(i + 2)), bank = 0.3 + 0.2 * Math.sin(t * 1.6 + i * 1.7);   // each gull circles and banks
    return <Meshy key={i} k="gull" p={[at[0] + Math.cos(gull) * rr, at[1] + 1.2 * Math.sin(t * 0.8 + i) + i * 0.5, at[2] + Math.sin(gull) * rr * 0.6]} rotY={-gull} rot={[0.08 * Math.sin(t * 2.3 + i), 0, bank]} s={size} sh={false} />; })}</group>);
/** a diamond kite on a long string, swaying in the sea wind, its tail of bows trailing */
export const Kite: React.FC<{from: V3; t: number; col?: string; h?: number}> = ({from, t, col = '#f4d24a', h = 9}) => {
  const kite: V3 = [from[0] + 3 + 1.2 * Math.sin(t * 0.9), from[1] + h + 0.6 * Math.sin(t * 1.4), from[2] - 4 + 0.8 * Math.cos(t * 0.7)];   // the kite swings on the wind
  return (<group userData={QUIET}>
    <Rod a={from} b={kite} r={0.008} m={flat('#f4efe4')} sh={false} />
    <group position={kite} rotation={[0.5, 0.4 * Math.sin(t * 0.9), 0.2 * Math.sin(t * 1.4)]}>
      <mesh material={lam('ssKite' + col, {color: col, side: THREE.DoubleSide})} rotation={[0, 0, Math.PI / 4]} scale={[0.9, 0.9, 1]}><planeGeometry args={[1, 1]} /></mesh>
      {[1, 2, 3, 4].map((k) => <mesh key={k} geometry={BOX} material={flat(k % 2 ? '#3f9fd8' : '#ef7fa6')} position={[0.18 * Math.sin(t * 3 + k), -0.6 - k * 0.42, 0]} scale={[0.22, 0.1, 0.02]} />)}
    </group>
  </group>);
};
/** two striped deck chairs under a big beach parasol (the Meshy beach set; v picks one of its recoloured copies) */
export const BeachSet: React.FC<{p: V3; rotY?: number; v?: number}> = ({p, rotY = 0, v = 0}) => (
  <Meshy k={'chairs' + (v % CHAIR_HUES.length)} p={p} rotY={rotY} shade={[3.2, 3.2]} />);
/** which recoloured copy of the Meshy parasol a colour picks (pink as painted, yellow, turquoise) */
const PARASOL_OF: Record<string, number> = {'#ef7fa6': 0, '#f4d24a': 1, '#4bc0c8': 2};
/** a lady's parasol (the Meshy model: silk canopy, lace frill, cane handle; 1.05 m), held by its stick (origin at the
 *  hand, a hand's breadth above the handle), turning a little */
export const Parasol: React.FC<{p: V3; t: number; col: string; tilt?: number}> = ({p, t, col, tilt = 0.25}) => (<group position={p} rotation={[tilt, 0.6 * Math.sin(t * 0.8 + p[0]), 0.12]} userData={QUIET}>
  <Meshy k={'parasol' + (PARASOL_OF[col] ?? 0) % PARASOL_HUES.length} p={[0, -0.14, 0]} />
</group>);
/** a clay pipe (bowl and stem), a wisp of smoke from the bowl; the story moves and turns it. smoke false (opt-in,
 *  video 23): no wisp, for a pipe in the mouth, where the smoke rose across the cheek and read as a grey smear */
export const Pipe: React.FC<{p: V3; rot?: V3; t: number; s?: number; smoke?: boolean; stem?: number}> = ({p, rot = [0, 0, 0], t, s = 1, smoke = true, stem = 0.17}) => (<group position={p} rotation={rot} scale={s} userData={HERO}>
  <mesh geometry={CYL} material={flat('#6e4a30')} position={[0, 0.03, 0]} scale={[0.035, 0.07, 0.035]} />
  {/* stem (opt-in, video 23 with the look/sz switch): a longer stem, for a bowl that hangs clear of the face */}
  <mesh geometry={CYL} material={flat('#3a2a20')} position={[stem / 2, 0.012, 0]} rotation={[0, 0, Math.PI / 2 - 0.15]} scale={[0.01, stem, 0.01]} />
  {smoke && <ChimneySmoke p={[0, 0.1, 0]} t={t * 2} n={3} size={0.05} rise={0.4} drift={0.15} seed={4} />}
</group>);
/** fishing gear on the shingle: lobster pots, a net drying on poles, floats */
export const FishingGear: React.FC<{p: V3; rotY?: number; t: number}> = ({p, rotY = 0, t}) => {
  const netSway = 0.06 * Math.sin(t * 1.7);   // the drying net sways
  return (<group position={p} rotation={[0, rotY, 0]} userData={QUIET}>
    {[[0, 0], [0.75, 0.2], [0.35, 0.75]].map(([x, z], i) => <mesh key={i} material={flat('#b8935f')} position={[x, 0.22, z]} rotation={[0, i, Math.PI / 2]} castShadow><cylinderGeometry args={[0.24, 0.24, 0.6, 10, 1, false, 0, Math.PI]} /></mesh>)}
    {[-1.6, -3.4].map((x) => <mesh key={x} geometry={CYL} material={flat('#8a6240')} position={[x, 0.9, 0.2]} scale={[0.03, 1.8, 0.03]} castShadow />)}
    <mesh material={lam('ssNet', {color: '#4f8f8a', side: THREE.DoubleSide, transparent: true, opacity: 0.8})} position={[-2.5, 1.15, 0.2]} rotation={[netSway, 0, 0]}><planeGeometry args={[1.8, 1.1, 4, 2]} /></mesh>
    {[0, 1, 2, 3].map((i) => <mesh key={'fl' + i} geometry={BALL} material={flat(i % 2 ? '#f2a03a' : '#f4d24a')} position={[-1.9 - i * 0.4, 0.14, 0.9 + 0.2 * (i % 2)]} scale={0.13} castShadow />)}
  </group>);
};
/** slanting rain and spray for the squall (k 0..1), in a box round the camera */
export const Squall: React.FC<{t: number; k: number; cam: THREE.Vector3}> = ({t, k, cam}) => {
  // (stills review 2026-12-23, B12) streaks 2.5x as thick and nearly twice as many: at 0.012 m they were a pixel wide
  // and the storm stills showed no rain
  const m = useMemo(() => new THREE.MeshBasicMaterial({color: '#eef5ff', transparent: true, opacity: 0.55, depthWrite: false, fog: false}), []);
  if (k < 0.05) return null;
  return (<group userData={QUIET}>{Array.from({length: Math.round(170 * k)}, (_, i) => { const rain = ((rnd(i) * 9 - t * (11 + 5 * rnd(i + 1))) % 9 + 9) % 9;   // each streak falls and starts again
    return <mesh key={i} geometry={BOX} material={m} position={[cam.x - 9 + rnd(i + 2) * 18 + rain * 0.35, cam.y - 2.5 + rain, cam.z - 3 - rnd(i + 3) * 16]} rotation={[0, 0, -0.33]} scale={[0.03, 0.8 + rnd(i + 4) * 0.6, 0.03]} />; })}</group>);
};
/** breaking waves for the storm: white rollers that run up the bank one after the other (k 0..1) */
export const Breakers: React.FC<{t: number; level: number; k: number; x?: number; w?: number}> = ({t, level, k, x = 0, w = 60}) => {
  const white = useMemo(() => new THREE.MeshLambertMaterial({color: '#f4fbff', emissive: '#8fa6b8'}), []), green = flat('#3f8f96');
  if (k < 0.05) return null;
  return (<group userData={QUIET}>{[0, 1, 2].map((i) => { const breaker = (t * 0.32 + i / 3) % 1, z = -18 + breaker * 14, h = k * (0.3 + 0.55 * Math.sin(breaker * Math.PI));   // each roller runs in, rears and falls
    return <group key={i} position={[x + 3 * Math.sin(i * 2.4), level, z]}>
      <mesh geometry={CYL} material={green} rotation={[0, 0, Math.PI / 2]} scale={[h, w, h * 1.6]} />
      <mesh geometry={CYL} material={white} position={[0, h * 0.8, h * 0.9]} rotation={[0, 0, Math.PI / 2]} scale={[h * 0.3, w * 0.96, h * 0.45]} />
    </group>; })}</group>);
};
