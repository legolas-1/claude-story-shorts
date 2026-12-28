// Alpine kit (2026-12-12, first used by 19_canton_where_horses_towed): a Swiss mountain canton around 1900-1925, in the
// room kit's manner (metres; the engine's ink pass draws the outlines; materials cached by key). Sized for the
// short-legged cast (a grown man is ~1.35 m to the top of his head). Horses and farm carts come from the Georgian kit
// (engine/kits/georgian/moor.tsx Horse, Cart).
//   AlpGround    meadow / snow / cobbles / road (gravel) / asphalt;  AlpBackdrop  sky + snow peaks + pine slopes (day,
//                golden, dusk), clouds drifting with t
//   MotorCar     an early open touring car facing local +x: spoked wheels, brass radiator and lamps, a starting crank at
//                the front (frost 0..1 whitens it), a big steering wheel, bulb horn, folded hood; spin turns the wheels
//   TowRope      a twisted hemp rope from a to b with a sag (detailed texture for the close-up)
//   HorseCollar  a padded leather collar for a Horse at the same p / rotY (the tow rope ties to its hame ring)
//   Chalet       a log chalet facing +z: stone base, log walls, gable roof with deep eaves, shuttered windows with
//                geranium boxes, a balcony; Church  white church with a pointed spire and a clock;  Fountain  a stone trough
//   Pine, Signpost (arrow boards with a texture), Barrier (a striped border pole, open 0..1), SentryBox, NoticeBoard
//   BoxCamera    a photographer's wooden box camera on a tripod with a black cloth;  BallotBox  a wooden ballot box
//   ModernCar    a small modern hatchback facing +x;  DustCloud  a cloud of road dust (k 0..1 grows it)
// A floor item's p is the ground point under its centre; rotY turns it about y.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {SCENE_GLB, GlbPine} from './sketchfab';
import {Piece, Glow as SkyGlow, Sprite, toon, solid, shiny, lit, tiled} from '../room/room';
import {glow} from '../room/paint';
import {WallClock} from '../room/room';
import {stones, plaster} from '../japan/paint';
import {roadBed, clouds} from '../georgian/paint';
import {meadow, snow, cobbles, asphalt, alpSky, rope, shingles, logs, type AlpSky} from './paint';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {dirtRoad, setts, snowSoft, meadowSoft, logsSoft, boardsSoft, stonesSoft, plasterSoft, needles, honeycomb, poleStripes, alpSkyClear} from './surfaces';
import {XV, SURF} from '../../look/look';
import {usePhotoTextures, photoParams, type PhotoMat} from '../../look/photo';
import {GroundShade, ONE} from '../shade';
import {HarnessFine} from '../georgian/horse';
import {MotorCarFine, type CarScheme} from './car';
export {GroundShade} from '../shade';

/** SURFACES v11 (kit-docs 25, look.ts SURF): ground, walls and sky painted as materials without ink (surfaces.ts) */
const logWall = (col: string, v = 0) => (SURF ? logsSoft(col, v) : logs(col));
const stoneFace = (col: string) => (SURF ? stonesSoft(col) : stones(col));
/** a box with rounded edges, w x h x d metres (cached; use with s = [1, 1, 1]) */
const rbs = new Map<string, THREE.BufferGeometry>();
const rbox = (w: number, h: number, d: number, r: number) => { const k = `${w},${h},${d},${r}`; let g = rbs.get(k); if (!g) { g = new RoundedBoxGeometry(w, h, d, 3, r); rbs.set(k, g); } return g; };
const S1: V3 = [1, 1, 1];

type V3 = [number, number, number];
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 22);
const CYL8 = new THREE.CylinderGeometry(1, 1, 1, 8);
const SPH = new THREE.SphereGeometry(1, 18, 12);
const CONE = new THREE.ConeGeometry(1, 1, 16);
const CONE4 = new THREE.ConeGeometry(1, 1, 4);
const PLANE = new THREE.PlaneGeometry(1, 1);
const RING = new THREE.TorusGeometry(1, 0.12, 10, 28);
/** a triangular prism (gable end): base 1 wide at y 0, apex at y 1, depth 1 along z (centred) */
const GABLE = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: 1, bevelEnabled: false}); g.translate(0, 0, -0.5); return g; })();
const GX: V3 = [0, 0, Math.PI / 2];   // a cylinder lying along x
const GZ: V3 = [Math.PI / 2, 0, 0];   // a cylinder lying along z
const BRASS = '#c9a24a', IRON = '#2e2c30', WOOD = '#7a5232', WOOD_D = '#4a3222';
const UP = new THREE.Vector3(0, 1, 0);

// ---------------------------------------------------------------- ground and sky
export type AlpGroundKind = 'meadow' | 'snow' | 'cobbles' | 'road' | 'asphalt';
/** w x d metres of ground centred at p (top at p[1]); road kinds run along x */
export const AlpGround: React.FC<{p: V3; w: number; d: number; kind?: AlpGroundKind}> = ({p, w, d, kind = 'meadow'}) => {
  const photoTex = usePhotoTextures();
  const m = useMemo(() => {
    const k = `ag${kind}${w}${d}${SURF}`;
    // exp 'photo' (2026-12-13): CC0 photo-scanned ground with a normal map the toon ramp lights (look/photo.ts)
    const photo: Partial<Record<AlpGroundKind, PhotoMat>> = {cobbles: 'cobbles', road: 'dirt', meadow: 'grass', snow: 'snow'};
    const pm = photo[kind];
    // the grass scan has dead leaves in it and reads brown under the warm key: a green tint pulls it back to a meadow
    // the cobbles' bump is halved: at full strength the shaded joints ring single stones and the SURFACES rim gate
    // reads them as ink-rimmed marks (2026-12-13 trial, frames 569/733)
    if (photoTex && pm) return toon(k + 'photo', {...photoParams(photoTex, pm, w, d, pm === 'cobbles' ? 0.5 : 1), ...(pm === 'grass' ? {color: '#9fd46a'} : {})});
    if (SURF) {
      if (kind === 'snow') return toon(k, {map: tiled(snowSoft(), w / 2, d / 2)});
      if (kind === 'cobbles') return toon(k, {map: tiled(setts(), w / 2, d / 2)});
      if (kind === 'road') return toon(k, {map: tiled(dirtRoad(), w / 2, d / 2)});
      if (kind === 'meadow') return toon(k, {map: tiled(meadowSoft(), w / 2, d / 2)});
    }
    if (kind === 'snow') return toon(k, {map: tiled(snow(), w / 2, d / 2)});
    if (kind === 'cobbles') return toon(k, {map: tiled(cobbles(), w, d)});
    if (kind === 'road') return toon(k, {map: tiled(roadBed('#b09a78'), w, d)});
    if (kind === 'asphalt') return toon(k, {map: tiled(asphalt(), w / 2, d / 2)});
    return toon(k, {map: tiled(meadow(), w / 2, d / 2)});
  }, [kind, w, d, photoTex]);
  return <Piece m={m} p={[p[0], p[1] - 0.05, p[2]]} s={[w, 0.1, d]} sh={false} />;
};
const skyMats = new Map<string, THREE.Material>();
/** the far alpine backdrop: unlit planes facing +z (put it 25+ m behind); t = seconds (the clouds drift with it) */
export const AlpBackdrop: React.FC<{p: V3; rotY?: number; w?: number; h?: number; sky?: AlpSky; t?: number}> = ({p, rotY = 0, w = 90, h = 45, sky = 'day', t = 0}) => {
  const m = useMemo(() => { const k = 'asky' + sky + SURF; let x = skyMats.get(k); if (!x) { x = new THREE.MeshBasicMaterial({map: SURF ? alpSkyClear(sky) : alpSky(sky), fog: false}); skyMats.set(k, x); } return x; }, [sky]);
  const bandH = h * 0.18, rep = Math.max(1, Math.round(w / (bandH * 4)));
  const cm = useMemo(() => new THREE.MeshBasicMaterial({map: tiled(clouds(sky === 'dusk' || sky === 'night'), rep, 1), transparent: true, depthWrite: false, fog: false,
    color: sky === 'night' ? '#4a5a8c' : sky === 'dusk' ? '#9aaccc' : sky === 'golden' ? '#ffe2c0' : '#ffffff'}), [sky, rep]);
  (cm.map as THREE.Texture).offset.x = (t * 0.0022 + p[0] * 0.01) % 1;
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m} g={PLANE} p={[0, h / 2 - h * 0.22, 0]} s={[w, h, 1]} sh={false} />
    <SkyGlow m={cm} p={[0, h * 0.5, 0.3]} s={[w, bandH, 1]} />
  </group>);
};

// ---------------------------------------------------------------- night lamps
const poolMats = new Map<string, THREE.Material>();
/** a warm lamp for a night scene (kit-docs 24 section 6, 25): a point light, a glow at the flame and a pool of light on
 *  the ground (pool = its centre and size in metres). A night frame wants two of these in view. Keep the power low
 *  (2-4): at 9-13 the first try turned the night into day and bleached the snow and the border board. */
export const LampLight: React.FC<{p: V3; col?: string; power?: number; reach?: number; size?: number; pool?: {p: V3; w: number; d: number; a?: number}}> = ({p, col = '#ffc46a', power = 10, reach = 6, size = 0.7, pool}) => {
  const pm = useMemo(() => { const k = col + (pool?.a ?? 0.5); let m = poolMats.get(k);
    if (!m) { m = new THREE.MeshBasicMaterial({map: glow(), color: col, transparent: true, opacity: pool?.a ?? 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false}); poolMats.set(k, m); } return m; }, [col, pool?.a]);
  return (<group>
    <pointLight position={p} intensity={power} distance={reach} decay={1.5} color={col} />
    <Sprite p={p} size={size} col={col} opacity={0.6} />
    {pool && <mesh geometry={PLANE} material={pm} position={[pool.p[0], pool.p[1] + 0.02, pool.p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[pool.w, pool.d, 1]} layers={3} renderOrder={2} />}
  </group>);
};
/** a storm lantern: an iron cage round a lit glass, hung at p (its top); lights the ground under it */
export const Lantern: React.FC<{p: V3; power?: number; pool?: number}> = ({p, power = 2.4, pool = 3.2}) => (<group>
  <group position={p}>
    <Piece m={solid(IRON)} g={RING} p={[0, 0.04, 0]} s={[0.035, 0.035, 0.035]} sh={false} />
    <Piece m={solid(IRON)} g={CONE} p={[0, -0.03, 0]} s={[0.075, 0.06, 0.075]} sh={false} />
    <Piece m={lit('#ffe6a8', '#ffb84a')} g={CYL} p={[0, -0.14, 0]} s={[0.055, 0.16, 0.055]} sh={false} />
    {[0, 1, 2, 3].map((k) => <Piece key={k} m={solid(IRON)} p={[Math.cos(k * Math.PI / 2) * 0.06, -0.14, Math.sin(k * Math.PI / 2) * 0.06]} s={[0.008, 0.17, 0.008]} sh={false} />)}
    <Piece m={solid(IRON)} g={CYL} p={[0, -0.235, 0]} s={[0.07, 0.03, 0.07]} sh={false} />
  </group>
  <LampLight p={[p[0], p[1] - 0.14, p[2]]} col="#ffb84a" power={power} reach={5} size={0.7} pool={{p: [p[0], 0, p[2]], w: pool, d: pool, a: 0.3}} />
</group>);

// ---------------------------------------------------------------- the motor car
/** one spoked car wheel in the x-y plane (axle along z): a round dark tyre, cream wooden rim and spokes, brass hub cap */
const CarWheel: React.FC<{p: V3; R: number; spin: number; side: number}> = ({p, R, spin, side}) => (
  <group position={p} rotation={[0, 0, -spin]}>
    <Piece m={solid('#232022')} g={RING} p={[0, 0, 0]} s={[R * 0.89, R * 0.89, 0.4]} />
    <Piece m={solid('#e8dcc0')} g={CYL} p={[0, 0, side * 0.012]} s={[R * 0.78, 0.07, R * 0.78]} r={GZ} />
    <Piece m={solid('#3a2622')} g={CYL} p={[0, 0, side * 0.03]} s={[R * 0.66, 0.05, R * 0.66]} r={GZ} sh={false} />
    {[0, 1, 2, 3, 4, 5].map((k) => <Piece key={k} m={solid('#e8dcc0')} p={[0, 0, side * 0.04]} s={[R * 1.34, 0.035, 0.03]} r={[0, 0, k * Math.PI / 6]} sh={false} />)}
    <Piece m={shiny(BRASS)} g={CYL} p={[0, 0, side * 0.06]} s={[0.07, 0.07, 0.07]} r={GZ} />
    <Piece m={shiny(BRASS)} g={SPH} p={[0, 0, side * 0.1]} s={[0.04, 0.04, 0.03]} sh={false} />
  </group>
);
/** a mudguard: one curved sweep over a wheel (an arc of a ring in the x-y plane, 0.19 wide along z, bevelled) */
const FENDER = (() => { const ro = 0.47, ri = 0.435, a0 = -0.42, a1 = Math.PI + 0.3, sh = new THREE.Shape();
  sh.absarc(0, 0, ro, a0, a1, false); sh.absarc(0, 0, ri, a1, a0, true); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, {depth: 0.17, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 20}); g.translate(0, 0, -0.085); return g; })();
/** sw: the ignition switch's lever, 0 = ON (the default), 1 = OFF */
export type MotorCarP = {p: V3; rotY?: number; spin?: number; col?: string; frost?: number; bob?: number; lamps?: number; sw?: number};
/** CAR_SEAT: the driver sits with sit at p[1] = car p[1] + CAR_SEAT, x = car x + CAR_DRIVER_X (local), z on the right */
export const CAR_SEAT = 0.2, CAR_DRIVER_X = -0.2, CAR_DRIVER_Z = 0.2, CAR_NOSE = 1.12, CAR_LEN = 2.3;
/** an early open touring car facing local +x, ~2.3 m long: wheels R 0.34; the crank sticks out of the front at y 0.4.
 *  Built in three sizes (kit-docs 25 section 9): the big forms are rounded (tub, bonnet, one curved mudguard per wheel);
 *  the middle parts are the radiator shell with its core, lamps with a rim and a lens, buttoned seats, the folded hood;
 *  the fine marks are bonnet rivets, a gold pinstripe, a maker's plate. One ink line round the whole car.
 *  lamps 0..1 lights the headlamps: a glow at each lens, a warm pool on the road ahead, light on what stands in front. */
/** CAR: 1 (the default) = the coach-built tourer of ./car.tsx in maroon with ivory wheels (2026-12-12); 2 = the same
 *  in yellow with black leather; 3 = in blue with red wheels; 0 = the first car (rounded boxes), kept for comparisons.
 *  A car given its own col keeps it. */
const CAR = XV('car', 1);
const CAR_LOOKS: Record<number, {col: string; scheme: Partial<CarScheme>}> = {
  1: {col: '#3a1b1e', scheme: {}},
  2: {col: '#a87a1c', scheme: {wheel: '#a87a1c', hide: '#2a2220', stripe: '#1d1a1c', canvas: '#3a3432'}},
  3: {col: '#1e3558', scheme: {wheel: '#8a2420', hide: '#5a2420', stripe: '#e6d6ae'}},
};
export const MotorCar: React.FC<MotorCarP> = (q) => {
  if (CAR <= 0) return <MotorCarOld {...q} />;
  const lamps = q.lamps ?? 0, bob = q.bob ?? 0, k = CAR_LOOKS[CAR] ?? CAR_LOOKS[1];
  return (<MotorCarFine {...q} col={q.col ?? k.col} scheme={q.col ? {} : k.scheme}>
    {lamps > 0 && <LampLight p={[1.75, 0.75, 0]} col="#ffd27a" power={3.2 * lamps} reach={6} size={0.01} pool={{p: [2.7, -bob, 0], w: 4.4, d: 2.6, a: 0.26 * lamps}} />}
    {lamps > 0 && <pointLight position={[0.3, 1.3, 0]} intensity={0.9 * lamps} distance={3.2} decay={1.5} color="#ffc890" />}
  </MotorCarFine>);
};
const MotorCarOld: React.FC<MotorCarP> = ({p, rotY = 0, spin = 0, col = '#5a2228', frost = 0, bob = 0, lamps = 0}) => {
  const body = shiny(col), dark = solid('#241e20'), brass = shiny(BRASS), R = 0.34, seat = solid('#3a2420'), gold = solid('#d8b45c');
  const crank = shiny(frost > 0.5 ? '#e8f0f8' : '#5a5a62');
  const core = useMemo(() => toon('acore', {map: honeycomb()}), []);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <GroundShade p={[0, 0, 0]} w={2.9} d={1.7} />
    <group position={[0, bob, 0]} userData={ONE}>
    {[[0.72, 1], [0.72, -1], [-0.72, 1], [-0.72, -1]].map(([x, s]) => <CarWheel key={`${x}${s}`} p={[x, R, s * 0.54]} R={R} spin={spin} side={s} />)}
    {/* frame, running boards with a brass edge, one curved mudguard over each wheel */}
    <Piece m={dark} g={rbox(2.1, 0.08, 0.66, 0.02)} p={[0, 0.4, 0]} s={S1} />
    {[-1, 1].map((s) => <group key={'rb' + s}>
      <Piece m={dark} g={rbox(0.82, 0.035, 0.2, 0.012)} p={[0, 0.36, s * 0.56]} s={S1} sh={false} />
      <Piece m={gold} p={[0, 0.363, s * 0.662]} s={[0.8, 0.02, 0.008]} sh={false} />
    </group>)}
    {[[0.72, 1], [0.72, -1], [-0.72, 1], [-0.72, -1]].map(([x, s]) => <Piece key={`g${x}${s}`} m={body} g={FENDER} p={[x, R, s * 0.54]} s={[x > 0 ? 1 : -1, 1, 1]} sh={false} />)}
    {/* the open tub: floor, rounded sides with a leather roll along the top, a rounded back, buttoned seats */}
    <Piece m={body} g={rbox(1.3, 0.07, 0.9, 0.025)} p={[-0.45, 0.46, 0]} s={S1} />
    {[-1, 1].map((s) => <group key={'sd' + s}>
      <Piece m={body} g={rbox(1.32, 0.38, 0.06, 0.028)} p={[-0.45, 0.64, s * 0.44]} s={S1} />
      <Piece m={seat} g={CYL} p={[-0.45, 0.835, s * 0.44]} s={[0.032, 1.28, 0.032]} r={GX} sh={false} />
      <Piece m={gold} p={[-0.45, 0.735, s * 0.472]} s={[1.16, 0.012, 0.004]} sh={false} />
      <Piece m={gold} p={[-0.45, 0.52, s * 0.472]} s={[1.16, 0.008, 0.004]} sh={false} />
    </group>)}
    <Piece m={body} g={rbox(0.09, 0.54, 0.92, 0.04)} p={[-1.08, 0.72, 0]} s={S1} />
    <Piece m={seat} g={CYL} p={[-1.08, 0.995, 0]} s={[0.034, 0.9, 0.034]} r={GZ} sh={false} />
    {[-0.85, -0.2].map((x) => <group key={'st' + x}>
      <Piece m={seat} g={rbox(0.38, 0.12, 0.8, 0.05)} p={[x, 0.6, 0]} s={S1} />
      <group position={[x - 0.2, 0.84, 0]} rotation={[0, 0, 0.12]}>
        <Piece m={seat} g={rbox(0.12, 0.44, 0.8, 0.05)} p={[0, 0, 0]} s={S1} />
        {[-0.27, -0.09, 0.09, 0.27].map((z) => [-0.08, 0.1].map((y) => <Piece key={`${z}${y}`} m={dark} g={SPH} p={[0.062, y, z]} s={[0.012, 0.018, 0.018]} sh={false} />))}
      </group>
    </group>)}
    {/* dashboard, a round-topped bonnet with a brass hinge, louvres and a row of rivets, the maker's plate */}
    <Piece m={solid(WOOD)} g={rbox(0.06, 0.32, 0.88, 0.02)} p={[0.24, 0.72, 0]} s={S1} />
    <Piece m={body} g={rbox(0.68, 0.36, 0.6, 0.11)} p={[0.6, 0.62, 0]} s={S1} />
    <Piece m={brass} p={[0.6, 0.802, 0]} s={[0.66, 0.008, 0.022]} sh={false} />
    {[0.42, 0.52, 0.62, 0.72].map((x) => [-1, 1].map((s) => <Piece key={`l${x}${s}`} m={dark} p={[x, 0.63, s * 0.302]} s={[0.035, 0.15, 0.006]} sh={false} />))}
    {[0.32, 0.42, 0.52, 0.62, 0.72, 0.82].map((x) => [-1, 1].map((s) => <Piece key={`rv${x}${s}`} m={brass} g={SPH} p={[x, 0.5, s * 0.3]} s={[0.011, 0.011, 0.008]} sh={false} />))}
    {[-1, 1].map((s) => <Piece key={'mp' + s} m={brass} p={[0.33, 0.74, s * 0.301]} s={[0.09, 0.04, 0.004]} sh={false} />)}
    {/* the radiator: a rounded brass shell, a honeycomb core, a filler cap */}
    <Piece m={brass} g={rbox(0.08, 0.46, 0.62, 0.035)} p={[0.95, 0.63, 0]} s={S1} />
    <Piece m={core} p={[0.985, 0.62, 0]} s={[0.014, 0.34, 0.5]} sh={false} />
    <Piece m={brass} g={CYL} p={[0.95, 0.885, 0]} s={[0.035, 0.06, 0.035]} />
    <Piece m={brass} g={SPH} p={[0.95, 0.925, 0]} s={[0.04, 0.02, 0.04]} sh={false} />
    {/* brass headlamps: a drum, a rim, a glass lens with a highlight, a bracket */}
    {[-1, 1].map((s) => <group key={'hl' + s}>
      <Piece m={brass} g={CYL} p={[1.04, 0.78, s * 0.36]} s={[0.1, 0.16, 0.1]} r={GX} />
      <Piece m={brass} g={SPH} p={[0.96, 0.78, s * 0.36]} s={[0.05, 0.095, 0.095]} sh={false} />
      <Piece m={brass} g={RING} p={[1.12, 0.78, s * 0.36]} s={[0.1, 0.1, 0.1]} r={[0, Math.PI / 2, 0]} sh={false} />
      <Piece m={lamps > 0 ? lit('#fff6d8', '#ffd27a') : lit('#fff4d8', '#8a7a50')} g={SPH} p={[1.118, 0.78, s * 0.36]} s={[0.022, 0.088, 0.088]} sh={false} />
      {lamps > 0 && <Sprite p={[1.16, 0.78, s * 0.36]} size={0.55 * lamps} col="#ffd27a" opacity={0.7} />}
      <Piece m={lit('#ffffff', '#c8c0a0')} g={SPH} p={[1.138, 0.81, s * 0.36 - 0.03]} s={[0.006, 0.022, 0.03]} sh={false} />
      <Piece m={brass} p={[0.98, 0.69, s * 0.36]} s={[0.05, 0.08, 0.03]} />
    </group>)}
    {lamps > 0 && <LampLight p={[1.75, 0.75, 0]} col="#ffd27a" power={3.2 * lamps} reach={6} size={0.01} pool={{p: [2.7, -bob, 0], w: 4.4, d: 2.6, a: 0.26 * lamps}} />}
    {lamps > 0 && <pointLight position={[0.3, 1.3, 0]} intensity={0.9 * lamps} distance={3.2} decay={1.5} color="#ffc890" />}
    {/* the starting crank at the front, low: a shaft out of the radiator and a handle bent up */}
    <Piece m={crank} g={CYL} p={[1.07, 0.4, 0]} s={[0.018, 0.16, 0.018]} r={GX} />
    <Piece m={crank} p={[1.15, 0.46, 0]} s={[0.03, 0.14, 0.03]} />
    <Piece m={crank} g={CYL} p={[1.15, 0.53, 0.04]} s={[0.022, 0.1, 0.022]} r={GZ} />
    {frost > 0 && <Piece m={solid('#f4f8fc')} g={SPH} p={[1.15, 0.555, 0.0]} s={[0.04 * frost, 0.012, 0.05]} sh={false} />}
    {/* steering column and wheel (driver on the right), bulb horn, the folded hood strapped down behind the back seat */}
    {/* wheel low at his chest so it never crosses his mouth from a low camera (19 v1 stills) */}
    <Piece m={dark} g={CYL} p={[0.12, 0.76, CAR_DRIVER_Z]} s={[0.02, 0.44, 0.02]} r={[0, 0, 0.9]} />
    <Piece m={solid(WOOD_D)} g={RING} p={[0.0, 0.9, CAR_DRIVER_Z]} s={[0.16, 0.16, 0.16]} r={[0, Math.PI / 2, 0.9]} />
    <Piece m={brass} g={CONE} p={[0.32, 0.92, 0.5]} s={[0.05, 0.22, 0.05]} r={[0, 0, -1.4]} />
    <Piece m={solid('#1e1a1a')} g={SPH} p={[0.2, 0.92, 0.5]} s={[0.05, 0.05, 0.05]} />
    <Piece m={solid('#2a2624')} g={CYL} p={[-1.2, 0.9, 0]} s={[0.1, 0.86, 0.1]} r={GZ} />
    <Piece m={solid('#2a2624')} g={CYL} p={[-1.24, 0.99, 0]} s={[0.07, 0.84, 0.07]} r={GZ} sh={false} />
    {[-0.26, 0.26].map((z) => <Piece key={'hs' + z} m={solid('#6a4a30')} g={RING} p={[-1.21, 0.93, z]} s={[0.125, 0.14, 0.1]} sh={false} />)}
    </group>
  </group>);
};
/** a hemp tow rope from a to b sagging `sag` m at the middle (two pieces), radius r */
export const TowRope: React.FC<{a: V3; b: V3; sag?: number; r?: number}> = ({a, b, sag = 0.08, r = 0.022}) => {
  const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2];
  // one material per rope length (to 0.1 m), so the twist keeps its pitch along every rope (shared textures are cloned)
  const mat = (len: number) => { const n = Math.max(1, Math.round(len * 10)); return toon('arope' + n, {map: tiled(rope(), 1, n)}); };
  const seg = (p: V3, q: V3, k: string) => {
    const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), len = Math.max(0.01, d.length());
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    return <Piece key={k} m={mat(len)} g={CYL} p={[(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]} s={[r, len + r, r]} r={[e.x, e.y, e.z]} />;
  };
  const m = mat(0.1);
  return <group>{seg(a, mid, 'a')}{seg(mid, b, 'b')}<Piece m={m} g={SPH} p={mid} s={[r, r, r]} sh={false} /></group>;
};
/** where a Horse's collar ring sits (local to the horse: p + rotated [HAME_X, HAME_Y, 0]) */
export const HAME_X = 0.6, HAME_Y = 1.0;
/** a padded collar around a Horse's neck base (same p / rotY as the horse), with a brass hame ring each side */
export const HorseCollar: React.FC<{p: V3; rotY?: number; rear?: number}> = (q) => XV('horse', 1) > 0 ? <HarnessFine {...q} hameX={HAME_X} hameY={HAME_Y} /> : <HorseCollarOld {...q} />;
const HorseCollarOld: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <group position={[HAME_X - 0.02, HAME_Y, 0]} rotation={[0, Math.PI / 2, -0.55]}>
      <Piece m={solid('#3a2420')} g={RING} p={[0, 0, 0]} s={[0.15, 0.2, 0.22]} />
    </group>
    {[-1, 1].map((s) => <Piece key={s} m={shiny(BRASS)} g={RING} p={[HAME_X, HAME_Y - 0.06, s * 0.15]} s={[0.035, 0.035, 0.035]} sh={false} />)}
  </group>
);

// ---------------------------------------------------------------- village buildings
/** a window with a white frame, two shutters, a geranium box (facing +z, p = the window's centre) */
const ChaletWindow: React.FC<{p: V3; shutter: string}> = ({p, shutter}) => (
  <group position={p}>
    {/* dark grey-blue glass and no green leaves: saturated blue panes and green specks in every window made a street
        of chalets BUSY (19 v1, kit-docs 20 big colour fields) */}
    <Piece m={lit('#2e3440', '#1c2028')} p={[0, 0, 0.01]} s={[0.5, 0.62, 0.02]} sh={false} />
    <Piece m={solid('#f2ead8')} p={[0, 0, 0.03]} s={[0.04, 0.62, 0.03]} sh={false} />
    <Piece m={solid('#f2ead8')} p={[0, 0.06, 0.03]} s={[0.5, 0.035, 0.03]} sh={false} />
    {[[0, 0.33], [0, -0.33]].map(([x, y], i) => <Piece key={i} m={solid('#f2ead8')} p={[x, y, 0.03]} s={[0.6, 0.06, 0.05]} />)}
    {[-1, 1].map((s) => <Piece key={s} m={solid(shutter)} p={[s * 0.42, 0, 0.04]} s={[0.26, 0.66, 0.04]} />)}
    {[-1, 1].map((s) => [-0.2, 0, 0.2].map((y) => <Piece key={`${s}${y}`} m={solid('#2a1d18')} p={[s * 0.42, y, 0.065]} s={[0.2, 0.025, 0.01]} sh={false} />))}
    <Piece m={solid(WOOD_D)} p={[0, -0.42, 0.12]} s={[0.62, 0.14, 0.2]} />
    {[-0.24, -0.12, 0, 0.12, 0.24].map((x, i) => <Piece key={'f' + i} m={solid(i % 2 ? '#c8302a' : '#e04a3a')} g={SPH} p={[x, -0.3, 0.14]} s={[0.07, 0.06, 0.07]} sh={false} />)}
  </group>
);
/** a soft shadow band down a wall from its top edge (under eaves and balconies): w x h metres facing +z, no ink */
let eaveMat: THREE.MeshBasicMaterial | null = null;
const EaveShade: React.FC<{p: V3; w: number; h: number}> = ({p, w, h}) => {
  const m = useMemo(() => {
    if (!eaveMat) { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d')!;
      const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(30,14,10,.5)'); gr.addColorStop(1, 'rgba(30,14,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
      eaveMat = new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false}); }
    return eaveMat; }, []);
  if (!SURF) return null;
  return <SkyGlow m={m} p={[p[0], p[1] - h / 2, p[2]]} s={[w, h, 1]} />;
};
/** a log chalet facing +z (w wide along x, d deep, eaves at h): a ground floor, a timber upper floor, a gable roof (ridge
 *  along z) with deep eaves, shuttered windows with geraniums, a balcony across the first floor, a door with a carved
 *  lintel, a bench. style varies the walls so a street is not one texture (kit-docs 25 section 9): 0 = stone base,
 *  round logs, a boarded gable; 1 = limewashed base, upright boards; 2 = stone base, darker squared logs. By default it
 *  follows from the chalet's place and size. Log ends cross at the front corners of the log styles. */
export const Chalet: React.FC<{p: V3; rotY?: number; w?: number; d?: number; h?: number; wood?: string; shutter?: string; roof?: string; style?: 0 | 1 | 2}> = ({p, rotY = 0, w = 5, d = 4.5, h = 3.6, wood = '#7a4a2a', shutter = '#3f6a3a', roof = '#4a3226', style}) => {
  const st = SURF ? style ?? (Math.abs(Math.round(p[0] * 3 + w * 7)) % 3) : 0, logsOn = st !== 1;
  const m = useMemo(() => {
    const up = (a: number, b: number) => (st === 1 ? tiled(boardsSoft(wood), a, b) : tiled(logWall(wood, st), a, b));
    return {
      base: st === 1 ? toon(`acp${w}${d}`, {map: tiled(plasterSoft(), w / 2, 0.55)}) : toon(`acb${w}${d}${SURF}`, {map: tiled(stoneFace('#b4aea0'), w / 1.5, 1.1 / 1.5)}),
      wall: toon(`acw${wood}${w}${h}${SURF}${st}`, {map: up(w, h - 1.1)}),
      side: toon(`acs${wood}${d}${h}${SURF}${st}`, {map: up(d, h - 1.1)}),
      gable: toon(`acg${wood}${w}${SURF}${st}`, {map: SURF && st !== 2 ? tiled(boardsSoft(wood), w, w * 0.5) : tiled(logWall(wood, st), w, w * 0.5)}),
      roof: toon(`acr${roof}${d}`, {map: tiled(shingles(roof), d + 1.4, 3)}),
      end: solid('#c9a070'), bench: toon('acbench', {map: tiled(boardsSoft('#8a5a36', true), 1, 0.4)}),
    }; }, [w, d, h, wood, roof, st]);
  const rise = w * 0.32, slope = Math.atan2(rise, w / 2), len = Math.hypot(w / 2, rise) + 0.85, nLog = Math.round((h - 1.1) * 5);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m.base} p={[0, 0.55, 0]} s={[w, 1.1, d]} />
    <Piece m={m.wall} p={[0, 1.1 + (h - 1.1) / 2, d / 2 - 0.01]} s={[w, h - 1.1, 0.02]} sh={false} />
    <Piece m={m.side} p={[0, 1.1 + (h - 1.1) / 2, 0]} s={[w - 0.02, h - 1.1, d - 0.04]} />
    <Piece m={m.gable} g={GABLE} p={[0, h, 0]} s={[w, rise, d]} />
    {[-1, 1].map((s) => <Piece key={s} m={m.roof} p={[s * (w / 4 + 0.18), h + rise / 2 + 0.05, 0]} s={[len, 0.12, d + 1.4]} r={[0, 0, -s * slope]} />)}
    <Piece m={solid('#3a2620')} p={[0, h + rise + 0.08, 0]} s={[0.2, 0.12, d + 1.45]} />
    {/* log ends crossing at the front corners: every other log runs past the corner, pale end grain showing */}
    {SURF && logsOn && [-1, 1].map((s) => Array.from({length: Math.ceil(nLog / 2)}, (_, i) => { const y = 1.1 + (i * 2 + 0.5) * 0.2; return y > h - 0.1 ? null : <group key={`${s}${i}`}>
      <Piece m={m.side} g={CYL8} p={[s * (w / 2 + 0.09), y, d / 2 - 0.12]} s={[0.095, 0.2, 0.095]} r={GX} />
      <Piece m={m.end} g={CYL8} p={[s * (w / 2 + 0.192), y, d / 2 - 0.12]} s={[0.07, 0.006, 0.07]} r={GX} sh={false} />
    </group>; }))}
    <EaveShade p={[0, h, d / 2 + 0.012]} w={w} h={0.55} />
    <EaveShade p={[0, 1.5, d / 2 + 0.012]} w={w} h={0.4} />
    {/* windows: two on the ground floor beside the door, three on the upper floor, one in the gable */}
    {[-w * 0.3, w * 0.3].map((x) => <ChaletWindow key={'g' + x} p={[x, 0.62, d / 2]} shutter={shutter} />)}
    {[-w * 0.3, 0, w * 0.3].map((x) => <ChaletWindow key={'u' + x} p={[x, 2.15, d / 2 + 0.01]} shutter={shutter} />)}
    <ChaletWindow p={[0, h + 0.55, d / 2 + 0.01]} shutter={shutter} />
    {/* the door, its carved lintel, a bench beside it */}
    <Piece m={solid('#5a3420')} p={[0, 0.5, d / 2 + 0.02]} s={[0.66, 1.0, 0.05]} />
    <Piece m={shiny(BRASS)} g={SPH} p={[0.22, 0.5, d / 2 + 0.06]} s={[0.025, 0.025, 0.025]} sh={false} />
    {SURF && <>
      <Piece m={m.bench} p={[0, 1.05, d / 2 + 0.035]} s={[0.86, 0.12, 0.05]} sh={false} />
      {[-0.2, 0, 0.2].map((x) => <Piece key={'ln' + x} m={solid('#4a2a1a')} g={SPH} p={[x, 1.05, d / 2 + 0.062]} s={[0.03, 0.03, 0.006]} sh={false} />)}
      <Piece m={m.bench} p={[w * 0.16 + 0.35, 0.3, d / 2 + 0.2]} s={[0.9, 0.05, 0.26]} />
      {[-0.36, 0.36].map((x) => <Piece key={'bl' + x} m={solid(WOOD_D)} p={[w * 0.16 + 0.35 + x, 0.14, d / 2 + 0.2]} s={[0.06, 0.28, 0.22]} />)}
    </>}
    {/* the balcony across the first floor: a floor, posts and fretted boards */}
    <Piece m={solid(WOOD_D)} p={[0, 1.55, d / 2 + 0.4]} s={[w + 0.1, 0.07, 0.8]} />
    <Piece m={solid(WOOD)} p={[0, 1.88, d / 2 + 0.78]} s={[w + 0.1, 0.06, 0.06]} />
    {Array.from({length: Math.round(w / 0.16)}, (_, i) => -w / 2 + 0.08 + i * 0.16).map((x, i) =>
      <Piece key={'b' + i} m={solid(i % 2 ? WOOD : '#8a5a36')} p={[x, 1.72, d / 2 + 0.78]} s={[0.1, 0.3, 0.025]} />)}
  </group>);
};
/** a white village church facing +z: nave, slate roof, a square tower at the front left with a clock and a tall spire */
export const Church: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => {
  const wall = useMemo(() => toon('achw' + SURF, {map: SURF ? tiled(plasterSoft('#efe8da'), 2, 2) : tiled(plaster(), 4, 4)}), []), slate = solid('#4a4e58');
  const W = 4.2, D = 7, H = 4.2, rise = 1.6, TW = 1.7, TH = 8;
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={wall} p={[0, H / 2, 0]} s={[W, H, D]} />
    <Piece m={wall} g={GABLE} p={[0, H, 0]} s={[W, rise, D]} />
    {[-1, 1].map((s) => <Piece key={s} m={slate} p={[s * (W / 4 + 0.1), H + rise / 2 + 0.03, 0]} s={[Math.hypot(W / 2, rise) + 0.3, 0.1, D + 0.4]} r={[0, 0, -s * Math.atan2(rise, W / 2)]} />)}
    {[-1.5, 0, 1.5].map((z) => [-1, 1].map((s) => <Piece key={`w${z}${s}`} m={lit('#3a4a6a', '#1e2a40')} p={[s * (W / 2 + 0.01), 2.2, z]} s={[0.02, 1.3, 0.5]} sh={false} />))}
    <Piece m={solid('#5a3420')} p={[0.6, 0.85, D / 2 + 0.02]} s={[0.9, 1.7, 0.05]} />
    <Piece m={lit('#3a4a6a', '#1e2a40')} g={CYL} p={[0.6, 2.9, D / 2 + 0.02]} s={[0.4, 0.03, 0.4]} r={GZ} sh={false} />
    <group position={[-W / 2 + TW / 2 - 0.3, 0, D / 2 - TW / 2 + 0.4]}>
      <Piece m={wall} p={[0, TH / 2, 0]} s={[TW, TH, TW]} />
      <Piece m={solid('#3a5a4a')} g={CONE4} p={[0, TH + 1.9, 0]} s={[TW * 0.78, 3.8, TW * 0.78]} r={[0, Math.PI / 4, 0]} />
      <Piece m={shiny(BRASS)} g={SPH} p={[0, TH + 3.9, 0]} s={[0.1, 0.1, 0.1]} />
      <Piece m={lit('#3a4a6a', '#1e2a40')} p={[0, TH - 1.3, TW / 2 + 0.01]} s={[0.5, 0.9, 0.02]} sh={false} />
      <WallClock p={[0, TH - 2.7, TW / 2]} r={0.42} hh={4} mm={50} rim="#c9a24a" />
    </group>
  </group>);
};
/** a stone village fountain: an octagonal trough of water and a column with a spout */
export const Fountain: React.FC<{p: V3}> = ({p}) => {
  const st = useMemo(() => toon('afst' + SURF, {map: tiled(stoneFace('#a8a294'), 2, 0.6)}), []);
  return (<group position={p}>
    <Piece m={st} g={CYL8} p={[0, 0.3, 0]} s={[0.95, 0.6, 0.95]} />
    <Piece m={lit('#5a8ab0', '#1e3a50')} g={CYL8} p={[0, 0.56, 0]} s={[0.82, 0.04, 0.82]} sh={false} />
    <Piece m={st} g={CYL8} p={[0, 0.95, 0]} s={[0.16, 1.4, 0.16]} />
    <Piece m={shiny(BRASS)} g={CYL} p={[0.18, 1.2, 0]} s={[0.02, 0.24, 0.02]} r={GX} />
    <Piece m={lit('#cfe4f2', '#6a8aa8')} g={CYL} p={[0.3, 0.88, 0]} s={[0.012, 0.6, 0.012]} sh={false} />
    <Piece m={solid('#3f6a3a')} g={SPH} p={[0, 1.72, 0]} s={[0.2, 0.12, 0.2]} />
  </group>);
};
/** one tier of spruce boughs: a cone (base at y -0.5, apex at +0.5) whose rim juts out and droops at every other
 *  point, so the tree's outline is ragged, not a stack of party hats */
const TIER = (() => { const n = 14, g = new THREE.ConeGeometry(1, 1, n, 1), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { if (q.getY(i) > -0.4) continue; const rad = Math.hypot(q.getX(i), q.getZ(i)); if (rad < 0.01) continue;
    const k = Math.round(Math.atan2(q.getZ(i), q.getX(i)) / (Math.PI * 2 / n)), out = (k & 1) === 0;
    q.setX(i, q.getX(i) * (out ? 1.0 : 0.66)); q.setZ(i, q.getZ(i) * (out ? 1.0 : 0.66)); q.setY(i, q.getY(i) - (out ? 0.2 : 0)); }
  g.computeVertexNormals(); return g; })();
/** the pine's style: 2 = ragged tiers with painted boughs (the default), 1 = smooth tiers with painted boughs,
 *  0 = four plain cones (the look before SURFACES v11). exp pine=0|1|2 picks one for a comparison. */
const PINE = SURF ? XV('pine', 2) : 0;
/** an alpine spruce (s = scale, 1 = ~3.2 m): a trunk and six tiers of boughs that shrink and lighten toward the top,
 *  each turned a little; the tree leans a degree or two and its height varies with where it stands. snow 0..1 lays
 *  snow on the boughs. */
export const Pine: React.FC<{p: V3; s?: number; col?: string; snow?: number}> = ({p, s = 1, col = '#2f5236', snow = 0}) => {
  // the Sketchfab pine (sketchfab.tsx) when the story asks for it; SCENE_GLB is fixed per render, so the hook order holds
  if (SCENE_GLB) return <GlbPine p={p} s={s} col={col} />;
  const m = useMemo(() => [0, 1, 2].map((k) => toon(`apine${col}${k}`, {map: tiled(needles(col), 3, 1), color: ['#e4e8dc', '#ffffff', '#f4ffdc'][k]})), [col]);
  if (PINE === 0) return (<group position={p} scale={s}>
    <Piece m={solid('#4a3222')} g={CYL} p={[0, 0.4, 0]} s={[0.1, 0.8, 0.1]} />
    {[[0.7, 1.1, 1.3], [1.35, 0.9, 1.1], [1.95, 0.7, 0.95], [2.5, 0.48, 0.85]].map(([y, r, h], i) =>
      <Piece key={i} m={solid(i % 2 ? col : '#36603e')} g={CONE} p={[0, y + h / 2, 0]} s={[r, h, r]} />)}
  </group>);
  const q = Math.abs(Math.sin(p[0] * 12.9898 + p[2] * 78.233) * 43758.5453) % 1, tall = 0.9 + q * 0.3, g = PINE === 2 ? TIER : CONE, n = 6;
  return (<group position={p} scale={[s, s * tall, s]} rotation={[(q - 0.5) * 0.06, q * 6, (q * 7 % 1 - 0.5) * 0.06]}>
    <Piece m={solid('#4a3222')} g={CYL} p={[0, 0.45, 0]} s={[0.09, 0.9, 0.09]} />
    {Array.from({length: n}, (_, i) => { const t = i / (n - 1), r = 1.12 - 0.78 * t, h = 1.0 - 0.3 * t, y = 0.62 + 2.05 * Math.pow(t, 0.9);
      return <group key={i} rotation={[0, i * 1.9 + q * 3, 0]}>
        <Piece m={m[i % 3]} g={g} p={[0, y + h / 2, 0]} s={[r, h, r]} />
        {snow > 0 && <Piece m={solid('#eef3fa')} g={g} p={[0, y + h / 2 + 0.05, 0]} s={[r * 0.74 * snow, h * 0.72, r * 0.74 * snow]} sh={false} />}
      </group>; })}
    <GroundShade p={[0, 0, 0]} w={1.9} d={1.9} a={0.75} />
  </group>);
};
/** a signpost: a post with a cap that leans a little, iron brackets, an older weathered board under the new one, nail
 *  heads, and the arrow board (tex = both arrows painted on one 2:1 board), board centre at y */
export const Signpost: React.FC<{p: V3; rotY?: number; tex: THREE.Texture; w?: number; h?: number; y?: number}> = ({p, rotY = 0, tex, w = 1.0, h = 0.5, y = 1.5}) => {
  const face = useMemo(() => toon('asign' + tex.uuid, {map: tex}), [tex]), top = y + h / 2 + 0.15;
  const post = useMemo(() => toon('asignpost', {map: tiled(boardsSoft(WOOD_D), 0.2, 2)}), []);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <GroundShade p={[0, 0, 0]} w={0.7} d={0.5} />
    <group rotation={[0, 0, SURF ? 0.035 : 0]}>
    <Piece m={SURF ? post : solid(WOOD_D)} p={[0, top / 2, -0.06]} s={[0.09, top, 0.09]} />
    <Piece m={solid(WOOD)} p={[0, y, -0.005]} s={[w + 0.04, h + 0.04, 0.03]} />
    <Piece m={face} g={PLANE} p={[0, y, 0.012]} s={[w, h, 1]} sh={false} />
    {SURF && <>
      <Piece m={solid('#3a2a20')} g={CONE4} p={[0, top + 0.05, -0.06]} s={[0.085, 0.1, 0.085]} r={[0, Math.PI / 4, 0]} />
      {[-1, 1].map((k) => <Piece key={'br' + k} m={solid(IRON)} p={[0, y + k * h * 0.3, -0.035]} s={[0.2, 0.035, 0.035]} sh={false} />)}
      {[-1, 1].map((kx) => [-1, 1].map((ky) => <Piece key={`n${kx}${ky}`} m={solid('#2a2220')} g={SPH} p={[kx * (w / 2 - 0.03), y + ky * (h / 2 - 0.03), 0.014]} s={[0.011, 0.011, 0.005]} sh={false} />))}
      <Piece m={solid('#8a7a68')} p={[0.04, y - h / 2 - 0.17, -0.01]} s={[w * 0.62, 0.15, 0.025]} r={[0, 0, -0.07]} />
      {[-1, 1].map((k) => <Piece key={'on' + k} m={solid('#2a2220')} g={SPH} p={[0.04 + k * 0.03, y - h / 2 - 0.17, 0.006]} s={[0.01, 0.01, 0.005]} sh={false} />)}
    </>}
    </group>
  </group>);
};
/** a border barrier across a road (w long along local x from the pivot post at p): a red-and-white pole with chipped
 *  paint on an iron pivot pin, a banded counterweight box, capped posts, a rest fork on the far post and a chain with a
 *  padlock; lifting by open 0..1 */
export const Barrier: React.FC<{p: V3; rotY?: number; w?: number; open?: number}> = ({p, rotY = 0, w = 3.6, open = 0}) => {
  const n = 9, seg = w / n, pole = useMemo(() => toon('apole' + n, {map: poleStripes(n)}), [n]), white = solid('#efe9da'), iron = solid(IRON);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <GroundShade p={[0, 0, 0]} w={0.6} d={0.6} /><GroundShade p={[w - 0.1, 0, 0]} w={0.5} d={0.5} />
    <Piece m={white} p={[0, 0.5, 0]} s={[0.16, 1.0, 0.16]} />
    <Piece m={white} p={[w - 0.1, 0.42, 0]} s={[0.1, 0.84, 0.1]} />
    {SURF && <>
      <Piece m={solid('#c0302a')} g={CONE4} p={[0, 1.06, 0]} s={[0.13, 0.12, 0.13]} r={[0, Math.PI / 4, 0]} />
      <Piece m={solid('#c0302a')} p={[0, 0.16, 0]} s={[0.17, 0.3, 0.17]} />
      <Piece m={iron} g={CYL} p={[0, 1.0, 0]} s={[0.022, 0.3, 0.022]} r={GZ} />
      {[-1, 1].map((k) => <Piece key={'fk' + k} m={iron} p={[w - 0.1, 0.9, k * 0.07]} s={[0.05, 0.16, 0.025]} />)}
      {[0, 1, 2, 3].map((k) => <Piece key={'ch' + k} m={iron} g={RING} p={[w - 0.1 + 0.07, 0.74 - k * 0.07, 0.06]} s={[0.022, 0.03, 0.022]} r={[0, k % 2 ? Math.PI / 2 : 0, 0]} sh={false} />)}
      <Piece m={shiny(BRASS)} p={[w - 0.1 + 0.07, 0.44, 0.06]} s={[0.06, 0.07, 0.03]} />
    </>}
    <group position={[0, 1.0, 0]} rotation={[0, 0, open * 1.3]}>
      {SURF ? <Piece m={pole} g={CYL} p={[w / 2, 0, 0]} s={[0.05, w, 0.05]} r={[0, 0, -Math.PI / 2]} />
        : Array.from({length: n}, (_, i) => <Piece key={i} m={solid(i % 2 ? '#f2ece0' : '#c0302a')} g={CYL} p={[(i + 0.5) * seg, 0, 0]} s={[0.05, seg, 0.05]} r={GX} />)}
      <Piece m={solid('#4a4a50')} p={[-0.35, 0, 0]} s={[0.3, 0.2, 0.14]} />
      {SURF && [-0.44, -0.26].map((x) => <Piece key={'bd' + x} m={iron} p={[x, 0, 0]} s={[0.03, 0.215, 0.155]} sh={false} />)}
    </group>
  </group>);
};
/** a border sentry box facing +z: striped corner posts, a pitched roof, a window */
export const SentryBox: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Piece m={solid('#d8cdb4')} p={[0, 1.05, -0.1]} s={[1.0, 2.1, 0.8]} />
    {[-1, 1].map((s) => [0, 1, 2, 3, 4, 5].map((k) => <Piece key={`${s}${k}`} m={solid(k % 2 ? '#f2ece0' : '#c0302a')} p={[s * 0.52, 0.18 + k * 0.35, 0.32]} s={[0.1, 0.35, 0.1]} />))}
    <Piece m={solid('#3a2a24')} p={[0, 2.2, 0]} s={[1.25, 0.12, 1.1]} r={[0.12, 0, 0]} />
    <Piece m={lit('#30466a', '#203050')} p={[0, 1.4, 0.31]} s={[0.5, 0.45, 0.02]} sh={false} />
    <Piece m={solid('#f2ead8')} p={[0, 1.4, 0.33]} s={[0.56, 0.05, 0.03]} sh={false} />
  </group>
);
/** a notice board on two posts facing +z (tex = the notice; w x h metres, match its aspect), board centre at height y */
export const NoticeBoard: React.FC<{p: V3; rotY?: number; tex: THREE.Texture; w?: number; h?: number; y?: number}> = ({p, rotY = 0, tex, w = 1.6, h = 0.8, y = 1.45}) => {
  const face = useMemo(() => toon('anb' + tex.uuid, {map: tex}), [tex]);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <GroundShade p={[0, 0, 0]} w={w + 0.5} d={0.6} />
    {[-1, 1].map((s) => <Piece key={s} m={solid(WOOD_D)} p={[s * (w / 2 - 0.08), (y + h / 2) / 2, -0.06]} s={[0.08, y + h / 2, 0.08]} />)}
    <Piece m={solid(WOOD)} p={[0, y, -0.005]} s={[w + 0.08, h + 0.08, 0.03]} />
    <Piece m={face} g={PLANE} p={[0, y, 0.012]} s={[w, h, 1]} sh={false} />
    <Piece m={solid('#3a2620')} p={[0, y + h / 2 + 0.09, 0.02]} s={[w + 0.24, 0.06, 0.16]} />
  </group>);
};

// ---------------------------------------------------------------- the photographer, the vote, the modern street
/** a wooden box camera on a tripod, its lens towards local +z; cloth 0..1 drapes the black cloth over its back (1 = over
 *  the photographer's head, who stands behind it at -z) */
export const BoxCamera: React.FC<{p: V3; rotY?: number; cloth?: number}> = ({p, rotY = 0, cloth = 1}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {[0, 2.1, 4.2].map((a, i) => <Piece key={i} m={solid(WOOD_D)} g={CYL} p={[Math.sin(a) * 0.14, 0.5, Math.cos(a) * 0.14]} s={[0.018, 1.04, 0.018]} r={[Math.cos(a) * 0.28, 0, -Math.sin(a) * 0.28]} />)}
    <Piece m={shiny('#8a5a30')} p={[0, 1.08, 0]} s={[0.3, 0.26, 0.34]} />
    {/* black bellows out to a big brass lens (19_canton v2 review: the small lens did not read at a group-shot distance) */}
    <Piece m={solid('#1e1a1c')} p={[0, 1.08, 0.24]} s={[0.22, 0.2, 0.16]} />
    <Piece m={shiny(BRASS)} g={CYL} p={[0, 1.08, 0.38]} s={[0.085, 0.14, 0.085]} r={GZ} />
    <Piece m={lit('#40506a', '#1e2a40')} g={CYL} p={[0, 1.08, 0.452]} s={[0.065, 0.006, 0.065]} r={GZ} sh={false} />
    {/* the black focusing cloth over the back, hanging down to the photographer's chest when he is under it */}
    <Piece m={solid('#141214')} p={[0, 1.22 - 0.12 * (1 - cloth), -0.2]} s={[0.4, 0.14, 0.12]} />
    <Piece m={solid('#141214')} p={[0, 1.02 - 0.1 * (1 - cloth), -0.27]} s={[0.44, 0.28 + 0.22 * cloth, 0.06]} r={[0.12, 0, 0]} />
  </group>
);
/** a wooden ballot box with a slot and a brass lock (p = floor or table point under it) */
export const BallotBox: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny('#6a3a22')} p={[0, 0.2, 0]} s={[0.5, 0.4, 0.36]} />
    <Piece m={solid('#2a1d18')} p={[0, 0.402, 0]} s={[0.24, 0.006, 0.03]} sh={false} />
    <Piece m={shiny(BRASS)} p={[0, 0.24, 0.185]} s={[0.07, 0.09, 0.012]} sh={false} />
    <Piece m={solid('#8a5a36')} p={[0, 0.4, 0]} s={[0.54, 0.03, 0.4]} />
  </group>
);
/** a small modern hatchback facing +x (~2.3 m long) */
export const ModernCar: React.FC<{p: V3; rotY?: number; col?: string}> = ({p, rotY = 0, col = '#2f5a9a'}) => {
  const b = shiny(col), glass = lit('#2a3a50', '#101820'), blk = solid('#1e1c1e');
  return (<group position={p} rotation={[0, rotY, 0]} userData={ONE}>
    <GroundShade p={[0, 0, 0]} w={3.4} d={1.9} />
    {[[0.75, 1], [0.75, -1], [-0.72, 1], [-0.72, -1]].map(([x, s]) => <group key={`${x}${s}`}>
      <Piece m={blk} g={CYL} p={[x, 0.26, s * 0.62]} s={[0.26, 0.16, 0.26]} r={GZ} />
      <Piece m={shiny('#b8bcc4')} g={CYL} p={[x, 0.26, s * 0.71]} s={[0.15, 0.02, 0.15]} r={GZ} sh={false} />
    </group>)}
    <Piece m={b} g={rbox(2.3, 0.5, 1.3, 0.12)} p={[0, 0.55, 0]} s={S1} />
    <Piece m={b} g={rbox(1.4, 0.46, 1.2, 0.14)} p={[-0.2, 0.98, 0]} s={S1} />
    <Piece m={glass} p={[0.52, 1.0, 0]} s={[0.04, 0.34, 1.1]} r={[0, 0, -0.5]} sh={false} />
    {[-1, 1].map((s) => <Piece key={'w' + s} m={glass} p={[-0.2, 1.02, s * 0.605]} s={[1.2, 0.3, 0.01]} sh={false} />)}
    {[-1, 1].map((s) => <Piece key={'h' + s} m={lit('#fff4d8', '#9a8a60')} p={[1.155, 0.62, s * 0.45]} s={[0.01, 0.12, 0.22]} sh={false} />)}
    {[-1, 1].map((s) => <Piece key={'t' + s} m={lit('#e04a3a', '#6a1a12')} p={[-1.155, 0.66, s * 0.48]} s={[0.01, 0.14, 0.16]} sh={false} />)}
    <Piece m={blk} p={[1.16, 0.38, 0]} s={[0.04, 0.14, 1.3]} />
  </group>);
};
/** a cloud of road dust: puffs that grow and rise with k (0..1), seeded */
const DUST = new THREE.MeshLambertMaterial({color: '#cdbf9f', transparent: true, opacity: 0.5, depthWrite: false});
export const DustCloud: React.FC<{p: V3; k: number; seed?: number}> = ({p, k, seed = 1}) => {
  if (k <= 0) return null;
  // a haze of many small see-through puffs (19 v1: seven solid lit spheres read as a pile of eggs)
  return (<group position={p}>
    {Array.from({length: 16}, (_, i) => { const a = i * 2.4 + seed, r = (0.15 + 0.85 * ((i * 53) % 7) / 7) * (0.3 + 0.9 * k), s = (0.1 + 0.14 * ((i * 29) % 5) / 5) * (0.6 + 0.8 * k);
      return <Piece key={i} m={DUST} g={SPH} p={[Math.cos(a) * r, s + 1.1 * k * ((i * 37) % 5) / 5, Math.sin(a) * r * 0.7]} s={[s * 1.3, s, s * 1.3]} sh={false} />; })}
  </group>);
};
