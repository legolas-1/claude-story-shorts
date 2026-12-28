// Napoleonic kit court room (2026-12-13, first used by 20_napoleon_bridge_bluff): the lamp-lit Austrian court martial.
// Use it with the room kit's RoomShell, Frame, Window and BookShelf, the Georgian Table (a green cloth) and the India
// Chandelier. Story props (paper, seal, ink pot) go in the story's inkHero group.
//   JudgeChair     a high-backed chair facing +z (the judge sits in front of its back)
//   InkPot         a squat glass ink pot with a white quill standing in it
//   SentencePaper  the sentence sheet (paint.ts sentence) with a red wax seal at its lower right; tilt lifts it off the table
//   Candlestick    a brass candlestick with a burning candle (flame flickers with t)
//   Banner         a hanging black and yellow banner on the wall (faces +z)
//   CourtRoom      the room in daylight: floor, back and left walls, a ceiling, and a right (+x) wall of tall open windows
//                  the day sun streams through (it comes from +x+z), so the sun draws window patches on the floor and table
//   SunBeams       the visible beams from those windows down to the floor (additive, no ink)
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Piece, Glow, Sprite, toon, solid, shiny, lit, tiled} from '../room/room';
import {BLIB, CHAR14} from '../../look/look';
import {BlendModel, BlendSentence} from './blend';
import {wallTex, planks, type WallStyle} from '../room/paint';
import {LOOK_LIGHT} from '../../look/look';
import {NOINK} from '../../look/ink';
import {sentence} from './paint';
import {AU_BLACK, AU_YELLOW} from './bridge';

type V3 = [number, number, number];
const CYL = new THREE.CylinderGeometry(1, 1, 1, 20);
const SPH = new THREE.SphereGeometry(1, 16, 10);
const CONE = new THREE.ConeGeometry(1, 1, 12);
const PLANE = new THREE.PlaneGeometry(1, 1);

/** a high-backed chair facing +z: dark wood frame, a green leather back with gold nails along its top */
export const JudgeChair: React.FC<{p: V3; rotY?: number; h?: number; back?: string}> = ({p, rotY = 0, h = 1.3, back = '#2f6a4a'}) => BLIB
  ? <BlendModel name="court_chair" p={p} rotY={rotY} s={[1, h / 1.43, 1]} shade={CHAR14 ? [0.95, 0.9] : [0.65, 0.6]} />   // v14: the Blender judge chair (leather seat and back)
  : (
  <group position={p} rotation={[0, rotY, 0]}>
    <Piece m={solid('#3a2416')} p={[0, 0.42, 0]} s={[0.56, 0.06, 0.5]} />
    {[-1, 1].map((s) => <Piece key={s} m={solid('#3a2416')} p={[s * 0.25, h / 2, -0.24]} s={[0.07, h, 0.07]} />)}
    <Piece m={solid(back)} p={[0, 0.5 + (h - 0.5) / 2, -0.24]} s={[0.46, h - 0.62, 0.05]} />
    <Piece m={shiny('#d8a838')} p={[0, h - 0.06, -0.21]} s={[0.5, 0.05, 0.02]} sh={false} />
  </group>
);
/** a squat dark glass ink pot with a white quill leaning out of it */
export const InkPot: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny('#1e2a44')} g={CYL} p={[0, 0.03, 0]} s={[0.045, 0.06, 0.045]} />
    <Piece m={shiny('#1e2a44')} g={CYL} p={[0, 0.07, 0]} s={[0.022, 0.025, 0.022]} sh={false} />
    <Piece m={solid('#0e0c10')} g={CYL} p={[0, 0.083, 0]} s={[0.018, 0.004, 0.018]} sh={false} />
    <group position={[0, 0.06, 0]} rotation={[0, 0, -0.4]}>
      <Piece m={solid('#f6f2e8')} g={SPH} p={[0, 0.2, 0]} s={[0.035, 0.15, 0.006]} />
      <Piece m={solid('#d8d0c0')} g={CYL} p={[0, 0.12, 0.004]} s={[0.003, 0.3, 0.003]} sh={false} />
    </group>
  </group>
);
/** the sentence paper (w wide, 4:3 tall) lying on a surface at p, lifted toward +z by tilt (radians); a red seal at its foot */
export const SentencePaper: React.FC<{p: V3; rotY?: number; w?: number; tilt?: number}> = ({p, rotY = 0, w = 0.3, tilt = 0}) => {
  if (BLIB) return <BlendSentence p={p} rotY={rotY} w={w} tilt={tilt} />;
  const m = useMemo(() => toon('nsentencepaper', {map: sentence(), side: THREE.DoubleSide}), []);
  const h = w * 4 / 3;
  return (<group position={p} rotation={[0, rotY, 0]}>
    <group rotation={[-Math.PI / 2 + tilt, 0, 0]}>
      <mesh geometry={PLANE} material={m} position={[0, h / 2, 0.002]} scale={[w, h, 1]} receiveShadow />
      <Piece m={shiny('#c01e24')} g={CYL} p={[w * 0.28, h * 0.12, 0.008]} s={[w * 0.12, 0.012, w * 0.12]} r={[Math.PI / 2, 0, 0]} />
      <Piece m={solid('#8a1218')} g={SPH} p={[w * 0.28, h * 0.12, 0.014]} s={[w * 0.06, w * 0.06, 0.004]} sh={false} />
      <Piece m={solid('#c01e24')} p={[w * 0.36, h * 0.04, 0.006]} s={[w * 0.05, w * 0.2, 0.002]} r={[0, 0, 0.4]} sh={false} />
    </group>
  </group>);
};
/** a brass candlestick with a burning candle */
export const Candlestick: React.FC<{p: V3; t?: number; h?: number}> = ({p, t = 0, h = 0.34}) => {
  const m = useMemo(() => ({brass: shiny('#d0a040'), wax: solid('#f6efd8'), flame: lit('#ffd070', '#ffb030')}), []);
  const fl = 1 + 0.1 * Math.sin(t * 17 + p[0] * 3);
  return (<group position={p}>
    <Piece m={m.brass} g={CYL} p={[0, 0.012, 0]} s={[0.07, 0.024, 0.07]} />
    <Piece m={m.brass} g={CYL} p={[0, h * 0.4, 0]} s={[0.016, h * 0.8, 0.016]} />
    <Piece m={m.brass} g={CYL} p={[0, h * 0.8, 0]} s={[0.035, 0.02, 0.035]} sh={false} />
    <Piece m={m.wax} g={CYL} p={[0, h * 0.8 + 0.09, 0]} s={[0.018, 0.18, 0.018]} />
    <Glow m={m.flame} g={CONE} p={[0, h * 0.8 + 0.21 + 0.02 * fl, 0]} s={[0.018, 0.06 * fl, 0.018]} />
    <Sprite p={[0, h * 0.8 + 0.22, 0]} size={0.4} col="#ffc060" opacity={0.5} />
  </group>);
};
/** a hanging banner, black over yellow, on a gold rod (faces +z; p = the middle of the rod) */
export const Banner: React.FC<{p: V3; rotY?: number; w?: number; h?: number}> = ({p, rotY = 0, w = 0.7, h = 1.8}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny('#d8a838')} g={CYL} p={[0, 0, 0.03]} s={[0.018, w + 0.16, 0.018]} r={[0, 0, Math.PI / 2]} sh={false} />
    <Piece m={solid(AU_BLACK)} p={[0, -h / 4, 0.02]} s={[w, h / 2, 0.015]} sh={false} />
    <Piece m={solid(AU_YELLOW)} p={[0, -h * 0.75, 0.02]} s={[w, h / 2, 0.015]} sh={false} />
    <Piece m={solid(AU_YELLOW)} g={CONE} p={[0, -h - 0.08, 0.02]} s={[w / 2, 0.16, 0.01]} r={[0, 0, Math.PI]} sh={false} />
  </group>
);

/** the court room: x = centre, back wall inner face at z 0, w wide, d deep, h tall; windows: the z centres of the tall
 *  windows in the +x wall (each win wide, from sill to top) */
export const CourtRoom: React.FC<{x: number; w?: number; d?: number; h?: number; wall: WallStyle; floor: string; ceiling?: string;
  windows?: number[]; win?: number; sill?: number; top?: number}> = ({x, w = 9, d = 10, h = 4.2, wall, floor, ceiling = '#e8dcc4', windows = [1.6, 4.2, 6.8], win = 1.3, sill = 0.55, top = 3.85}) => {
  const m = useMemo(() => {
    const wt = wallTex(wall, h);
    return {back: toon(`ncwB${JSON.stringify(wall)}${w}${h}`, {map: tiled(wt, w, 1)}), side: toon(`ncwS${JSON.stringify(wall)}${d}${h}`, {map: tiled(wt, d, 1)}),
      floor: toon(`ncf${floor}${w}${d}`, {map: tiled(planks(floor, {n: 12}), (w + 2) / 2, (d + 4) / 2)}), ceil: solid(ceiling), frame: solid('#f2e6c8'), stone: solid('#d8ccb0')};
  }, [wall, floor, w, d, h, ceiling]);
  const R = x + w / 2 + 0.1, edges = windows.flatMap((z) => [z - win / 2, z + win / 2]);
  const piers: [number, number][] = []; { let z0 = -0.1; for (let i = 0; i < edges.length; i += 2) { piers.push([z0, edges[i]]); z0 = edges[i + 1]; } piers.push([z0, d + 1.5]); }
  return (<group>
    <Piece m={m.floor} p={[x, -0.05, (d + 4) / 2 - 0.5]} s={[w + 2, 0.1, d + 4]} sh={false} />
    <Piece m={m.back} p={[x, h / 2, -0.05]} s={[w + 0.2, h, 0.1]} />
    <Piece m={m.side} p={[x - w / 2 - 0.05, h / 2, d / 2]} s={[0.1, h, d]} />
    <Piece m={m.ceil} p={[x + 0.1, h + 0.05, d / 2 + 0.75]} s={[w + 0.4, 0.1, d + 1.5]} />
    {/* the window wall: piers between the windows, a sill under and a lintel over them, a mullion cross in each */}
    {piers.map(([a, b]) => <Piece key={a} m={m.side} p={[R, h / 2, (a + b) / 2]} s={[0.2, h, b - a]} />)}
    <Piece m={m.side} p={[R, sill / 2, d / 2 + 0.7]} s={[0.2, sill, d + 1.6]} />
    <Piece m={m.side} p={[R, (top + h) / 2, d / 2 + 0.7]} s={[0.2, h - top, d + 1.6]} />
    {windows.map((z) => <group key={z}>
      <Piece m={m.frame} p={[R, (sill + top) / 2, z]} s={[0.08, top - sill, 0.06]} sh={false} />
      <Piece m={m.frame} p={[R, sill + (top - sill) * 0.62, z]} s={[0.08, 0.06, win]} sh={false} />
      <Piece m={m.stone} p={[R - 0.16, sill - 0.03, z]} s={[0.2, 0.06, win + 0.1]} sh={false} />
    </group>)}
  </group>);
};

/** visible beams from window openings in the plane x = wx (each [z0, z1, y0, y1]) down to the floor along the sun; sun = the
 *  offset toward the sun the light uses (the video's SUN_OFF, else the look's day sunOff) */
export const SunBeams: React.FC<{wx: number; openings: [number, number, number, number][]; sun?: [number, number, number]; col?: string; k?: number}> = ({wx, openings, sun = LOOK_LIGHT.day.sunOff, col = '#ffd890', k = 0.5}) => {
  const {geo, mat} = useMemo(() => {
    const dir = new THREE.Vector3(...sun).normalize(), pos: number[] = [], cs: number[] = [], c0 = new THREE.Color(col).multiplyScalar(k), c1 = new THREE.Color(col).multiplyScalar(k * 0.15);
    const floorOf = (a: THREE.Vector3) => a.clone().addScaledVector(dir, -a.y / dir.y);
    for (const [z0, z1, y0, y1] of openings) {
      const A = [new THREE.Vector3(wx, y0, z0), new THREE.Vector3(wx, y0, z1), new THREE.Vector3(wx, y1, z1), new THREE.Vector3(wx, y1, z0)], B = A.map(floorOf);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, q = [A[i], A[j], B[j], A[i], B[j], B[i]], qc = [c0, c0, c1, c0, c1, c1];
        q.forEach((v) => pos.push(v.x, v.y, v.z)); qc.forEach((c) => cs.push(c.r, c.g, c.b)); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    return {geo: g, mat: new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false})};
  }, [wx, openings, sun, col, k]);
  return <mesh geometry={geo} material={mat} layers={NOINK} renderOrder={7} />;
};
