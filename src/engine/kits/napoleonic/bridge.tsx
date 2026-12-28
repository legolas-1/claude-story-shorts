// Napoleonic kit outdoors (2026-12-13, first used by 20_napoleon_bridge_bluff): Vienna, November 1805 - the long wooden
// Tabor bridge over the Danube, rigged to burn, and the Austrian gun bank at its end. Room kit manner (metres; materials
// cached by key; SURFACES v11: set pieces carry no ink line, a story wraps its story props in an inkHero group).
// Sized for the short-legged cast (a grown man is ~1.35 m to the top of his head).
//   River        the bright blue Danube: an unlit-line water plane whose curl marks slide along x with t
//   BridgeDeck   the deck along z (z0 near end, z1 far end): planks across, stringers, rails, pile bents in the water
//   StrawBundle  a tied straw bundle lying along local x;  TarBarrel  an upright tar barrel, iron hoops, tar drips
//   Charge       the lashed charge: two straw bundles along local x with a tar barrel between them, roped down
//   Poplar       a columnar autumn poplar (gold / orange / yellow-green crown);  FarCity  the city strip far away
//   Bank         an earth bank: grass or road top at y 0, an earth face down to the water at its -z edge
//   Cannon       a field gun: bronze barrel, ochre carriage, two spoked wheels; local +x = the muzzle
//   SentryBox    the Austrian black and yellow chevron sentry box (faces +z);  AuFlag  black over yellow on a pole
//   Guardhouse   a small white guardhouse with a red roof;  ShotPile  a pyramid of iron balls
//   Torch        a torch held at a hand point, flame flickering with t;  Musket  from a butt point to a muzzle point
//   Kerchief     a white handkerchief hanging from a hand point (it faces the camera)
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Piece, Glow, Sprite, toon, solid, shiny, lit, tiled, metal} from '../room/room';
import {NOINK} from '../../look/ink';
import {boardsSoft} from '../alpine/surfaces';
import {AlpGround} from '../alpine/valley';
import {heather} from '../georgian/paint';
import {GroundShade} from '../shade';
import {glow} from '../room/paint';
import {river, skyline, chevrons, paintedSky, skyline13, SKY13_BELOW} from './paint';
import {HAZE13, HORIZON13, METAL13, BLIB} from '../../look/look';
import {BlendPoplar, BlendBarge, BlendSky, BlendModel, BlendTorch, BlendMusket, BlendKerchief, BlendSkyline} from './blend';

type V3 = [number, number, number];
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 20);
const SPH = new THREE.SphereGeometry(1, 18, 12);
const CONE = new THREE.ConeGeometry(1, 1, 14);
const PYR = new THREE.CylinderGeometry(0, 1, 1, 4);
const PLANE = new THREE.PlaneGeometry(1, 1);
const TORUS = new THREE.TorusGeometry(1, 0.09, 8, 32);
/** a barrel's bulging side: radius 1 at the middle, 0.84 at the ends, y -0.5..0.5 */
const STAVES = new THREE.LatheGeometry(Array.from({length: 9}, (_, i) => { const y = i / 8 - 0.5; return new THREE.Vector2(0.84 + 0.16 * Math.cos(Math.PI * y), y); }), 22);
const GX: V3 = [0, 0, Math.PI / 2];   // a cylinder lying along x
const GZ: V3 = [Math.PI / 2, 0, 0];   // a cylinder lying along z
export const NAP_WOOD = '#8a6446', NAP_WOOD_D = '#5a4030', NAP_IRON = '#2e2c30', NAP_ROPE = '#c9a868';
export const BRONZE = '#c8923a', AU_OCHRE = '#d8a830', AU_BLACK = '#24201f', AU_YELLOW = '#f0c028';

// ---------------------------------------------------------------- water, deck, banks
/** w x d metres of river at height y centred at p; the curls drift along +x with t (seconds) */
export const River: React.FC<{p: V3; w: number; d: number; t?: number; col?: string}> = ({p, w, d, t = 0, col = '#2b8bd6'}) => {
  const m = useMemo(() => toon(`nriver${col}${w}${d}`, {map: tiled(river(col), w / 2, d / 2)}), [col, w, d]);
  ((m as THREE.MeshToonMaterial).map as THREE.Texture).offset.x = (t * 0.05) % 1;
  return <mesh geometry={PLANE} material={m} position={p} rotation={[-Math.PI / 2, 0, 0]} scale={[w, d, 1]} layers={NOINK} receiveShadow />;
};

/** the bridge deck along z from z0 (near) to z1 (far) at x, top at y 0, w wide: rails both sides, piles every `bay` m */
export const BridgeDeck: React.FC<{x: number; z0: number; z1: number; w?: number; water?: number; bay?: number}> = ({x, z0, z1, w = 4.4, water = -1.6, bay = 8}) => {
  const L = z0 - z1, zc = (z0 + z1) / 2;
  const m = useMemo(() => ({
    deck: toon(`ndeck${w}${L}`, {map: tiled(boardsSoft('#a8906c', true), w, L)}),
    wood: solid(NAP_WOOD), dark: solid(NAP_WOOD_D), wet: solid('#3e2c22'),
  }), [w, L]);
  const posts: number[] = []; for (let z = z0 - 0.4; z > z1; z -= 2.5) posts.push(z);
  const bents: number[] = []; for (let z = z0 - 3; z > z1 + 1; z -= bay) bents.push(z);
  const piles = [-0.42, -0.14, 0.14, 0.42].map((k) => k * w);
  return (<group position={[x, 0, 0]}>
    <Piece m={m.deck} p={[0, -0.11, zc]} s={[w, 0.22, L]} />
    {[-1, 1].map((s) => <Piece key={'st' + s} m={m.dark} p={[s * (w / 2 - 0.25), -0.38, zc]} s={[0.26, 0.34, L]} sh={false} />)}
    {[-1, 1].map((s) => <group key={'r' + s}>
      {posts.map((z) => <Piece key={z} m={m.wood} p={[s * (w / 2 - 0.06), 0.5, z]} s={[0.1, 1.0, 0.1]} />)}
      <Piece m={m.wood} p={[s * (w / 2 - 0.06), 1.0, zc]} s={[0.12, 0.09, L]} />
      <Piece m={m.wood} p={[s * (w / 2 - 0.06), 0.55, zc]} s={[0.06, 0.07, L]} sh={false} />
    </group>)}
    {bents.map((z) => <group key={'b' + z}>
      <Piece m={m.dark} p={[0, -0.62, z]} s={[w + 0.6, 0.2, 0.32]} sh={false} />
      {piles.map((px) => <Piece key={px} m={m.wet} g={CYL} p={[px, (water - 0.6 - 0.62) / 2, z]} s={[0.15, -0.62 - water + 0.6, 0.15]} sh={false} />)}
      {[-1, 1].map((s) => <Piece key={s} m={m.dark} p={[0, (water - 0.62) / 2, z]} s={[0.08, Math.hypot(w * 0.84, -0.62 - water) , 0.08]} r={[0, 0, s * Math.atan2(w * 0.84, -0.62 - water)]} sh={false} />)}
    </group>)}
  </group>);
};

/** an earth bank w x d centred at p (top at p[1]): grass (or a road) on top, an earth face down `drop` m at its -z edge */
export const Bank: React.FC<{p: V3; w: number; d: number; drop?: number; road?: boolean; earth?: string}> = ({p, w, d, drop = 2.2, road = false, earth = '#9a7046'}) => (
  <group>
    <AlpGround p={p} w={w} d={d} kind={road ? 'road' : 'meadow'} />
    <Piece m={solid(earth)} p={[p[0], p[1] - 0.1 - drop / 2, p[2]]} s={[w, drop, d]} sh={false} />
  </group>
);

// ---------------------------------------------------------------- the charges
/** a tied straw bundle lying along local x (len m long, radius r) */
export const StrawBundle: React.FC<{p: V3; rotY?: number; len?: number; r?: number}> = ({p, rotY = 0, len = 1.0, r = 0.19}) => {
  const m = useMemo(() => ({side: toon('nstraw' + len, {map: tiled(heather('#c89a3c', '#ecc85a'), len / 0.5, 2)}),
    ends: toon('nstrawend', {map: tiled(heather('#a87a30', '#d8b048'), 0.6, 0.6)}), rope: solid(NAP_ROPE)}), [len]);
  return (<group position={[p[0], p[1] + r * 0.92, p[2]]} rotation={[0, rotY, 0]}>
    <Piece m={m.side} g={CYL} p={[0, 0, 0]} s={[r, len, r]} r={GX} />
    {[-0.3, 0, 0.3].map((k) => <Piece key={k} m={m.rope} g={CYL} p={[k * len, 0, 0]} s={[r * 1.05, 0.04, r * 1.05]} r={GX} sh={false} />)}
    {[-1, 1].map((s) => <Piece key={s} m={m.ends} g={CYL} p={[s * len / 2, 0, 0]} s={[r * 0.96, 0.03, r * 0.96]} r={GX} sh={false} />)}
  </group>);
};
/** an upright tar barrel (radius r, height h): black-brown glossy staves, iron hoops, a tarred lid and drips down its side */
export const TarBarrel: React.FC<{p: V3; rotY?: number; r?: number; h?: number}> = ({p, rotY = 0, r = 0.24, h = 0.62}) => {
  const m = useMemo(() => ({staves: shiny('#3a2a20'), hoop: shiny('#56504a'), tar: shiny('#141012'), lid: solid('#4a3626')}), []);
  return (<group position={[p[0], p[1] + h / 2, p[2]]} rotation={[0, rotY, 0]}>
    <Piece m={m.staves} g={STAVES} p={[0, 0, 0]} s={[r, h, r]} />
    {[-0.42, -0.2, 0.2, 0.42].map((k) => <Piece key={k} m={m.hoop} g={CYL} p={[0, k * h, 0]} s={[r * (0.87 + 0.15 * Math.cos(Math.PI * k)) + 0.006, 0.03, r * (0.87 + 0.15 * Math.cos(Math.PI * k)) + 0.006]} sh={false} />)}
    <Piece m={m.lid} g={CYL} p={[0, h / 2, 0]} s={[r * 0.84, 0.02, r * 0.84]} sh={false} />
    <Piece m={m.tar} g={SPH} p={[r * 0.15, h / 2 + 0.01, -r * 0.1]} s={[r * 0.5, 0.02, r * 0.4]} sh={false} />
    {[[0.4, 0.13], [1.5, 0.2], [2.4, 0.09], [3.6, 0.17], [5.0, 0.12]].map(([a, l]) => <Piece key={a} m={m.tar} g={SPH}
      p={[Math.sin(a) * r * 0.86, h / 2 - l, Math.cos(a) * r * 0.86]} s={[0.022, l, 0.022]} sh={false} />)}
  </group>);
};
/** the lashed charge: two straw bundles along local x either side of a tar barrel, a rope over them to two deck cleats */
export const Charge: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => {
  const rope = solid(NAP_ROPE);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <StrawBundle p={[-0.5, 0, 0.04]} rotY={0.05} len={0.9} />
    <StrawBundle p={[0.55, 0, -0.03]} rotY={-0.06} len={0.95} />
    <StrawBundle p={[0.05, 0.36, 0.02]} rotY={0.02} len={1.6} r={0.16} />
    <TarBarrel p={[0.05, 0, -0.44]} rotY={0.7} />
    {/* the lashing: a rope round the stack at each end, tied to an iron ring in the planks */}
    {[-0.62, 0.62].map((x) => <group key={x}>
      <Piece m={rope} g={TORUS} p={[x, 0.35, 0]} s={[0.215, 0.36, 0.1]} r={[0, Math.PI / 2, 0]} sh={false} />
      <Piece m={solid(NAP_IRON)} g={TORUS} p={[x, 0.01, 0.26]} s={[0.05, 0.05, 0.12]} r={[Math.PI / 2, 0, 0]} sh={false} />
    </group>)}
    <GroundShade p={[0, 0, -0.1]} w={2.0} d={1.3} a={0.8} />
  </group>);
};

// ---------------------------------------------------------------- the river banks and the far city
/** HAZE v13 (kit-docs 29 Part 3): one green-gold family instead of the rainbow (orange, red, pink, green) */
export const POPLAR_COLS = HAZE13 ? ['#b8a848', '#a8a040', '#bcb058', '#9c9c44', '#b09a48'] : ['#eab42a', '#e8782a', '#b4c43a', '#f0c83a', '#d8602a'];
/** a columnar poplar about 9 m tall at s 1: a trunk and a crown of stacked lobes in one autumn colour; `leaf` (a grey
 *  leaf-detail map, glb.tsx useNapTex().leaf) breaks the crowns into leaves */
export const Poplar: React.FC<{p: V3; s?: number; col?: string; seed?: number; leaf?: THREE.Texture}> = (props) =>
  BLIB ? <BlendPoplar p={props.p} s={props.s} seed={props.seed} haze={HAZE13 && props.p[2] < -60 ? 0.3 : 0} /> : <PoplarKit {...props} />;
const PoplarKit: React.FC<{p: V3; s?: number; col?: string; seed?: number; leaf?: THREE.Texture}> = ({p, s = 1, col = '#eab42a', seed = 0, leaf}) => {
  const m = useMemo(() => {
    const crown = (c: string) => (leaf ? toon(`npopleaf${c}`, {map: tiled(leaf, 2, 3), color: c}) : solid(c));
    return {trunk: solid('#5a4636'), a: crown(col), b: crown('#' + new THREE.Color(col).offsetHSL(0.015, 0, 0.09).getHexString()), c: crown('#' + new THREE.Color(col).offsetHSL(-0.01, 0, -0.08).getHexString())};
  }, [col, leaf]);
  const j = (k: number) => Math.sin(seed * 12.9 + k * 78.2) * 0.5;
  return (<group position={p} scale={s}>
    <Piece m={m.trunk} g={CYL} p={[0, 0.8, 0]} s={[0.14, 1.6, 0.14]} />
    <Piece m={m.a} g={SPH} p={[0, 5.0, 0]} s={[1.15, 4.1, 1.15]} />
    <Piece m={m.c} g={SPH} p={[0.55 + j(1) * 0.2, 3.6, 0.3]} s={[0.8, 2.0, 0.8]} sh={false} />
    <Piece m={m.b} g={SPH} p={[-0.5, 5.6 + j(2), -0.2]} s={[0.75, 2.2, 0.75]} sh={false} />
    <Piece m={m.b} g={SPH} p={[0.25, 7.6, 0.25]} s={[0.6, 1.7, 0.6]} sh={false} />
  </group>);
};
/** SKY v13 (kit-docs 29 Part 4): the painted sky dome (paint.ts paintedSky) round x, R m out, lit from the sun offset `sun`
 *  (world; its horizontal direction sets which side of every cloud is lit). Replaces GlbSkyDome and the cut-out clouds. */
const SKY13_GEO = new Map<number, THREE.SphereGeometry>();
export const PaintedSky: React.FC<{x?: number; z?: number; R?: number; sun: V3}> = ({x = 0, z = 0, R = 400, sun}) => {
  if (BLIB) return <BlendSky sun={sun} x={x} z={z} R={R} />;   // v14: the Blender-painted dome (sky.py, doc 29)
  const phi = Math.atan2(sun[2], -sun[0]);
  const m = useMemo(() => new THREE.MeshBasicMaterial({map: paintedSky(phi), side: THREE.BackSide, fog: false, depthWrite: false}), [phi]);
  let geo = SKY13_GEO.get(R);
  if (!geo) { geo = new THREE.SphereGeometry(R, 96, 32, 0, Math.PI * 2, 0, (90 + SKY13_BELOW) * Math.PI / 180); SKY13_GEO.set(R, geo); }
  return <mesh geometry={geo} material={m} position={[x, -2, z]} renderOrder={-10} layers={NOINK} />;
};
/** the far city: a cut-out strip w x h standing on the far bank at p, facing +z, hazed and out of the fog */
export const FarCity: React.FC<{p: V3; w?: number; h?: number; rotY?: number}> = ({p, w = 320, h = 80, rotY = 0}) => {
  // v14 second pass: the Blender skyline (St Stephen's spire, the great dome, palaces) in thin haze, not a flat slab
  if (BLIB) return <BlendSkyline p={p} rotY={rotY} />;
  // HAZE v13: the repainted strip in air (paint.ts skyline13)
  const m = useMemo(() => new THREE.MeshBasicMaterial({map: HAZE13 ? skyline13(HORIZON13) : skyline(), transparent: true, fog: false, depthWrite: false}), []);
  return <mesh geometry={PLANE} material={m} position={[p[0], p[1] + h / 2, p[2]]} rotation={[0, rotY, 0]} scale={[w, h, 1]} layers={NOINK} renderOrder={-5} />;
};

// ---------------------------------------------------------------- the Austrian gun bank
/** a field gun on its carriage, local +x = the muzzle; p = the ground under the axle */
export const Cannon: React.FC<{p: V3; rotY?: number; R?: number; s?: number}> = ({p, rotY = 0, R = 0.4, s: sc = 1}) => {
  const m = useMemo(() => ({bronze: shiny(BRONZE), wood: solid(AU_OCHRE), iron: shiny(NAP_IRON), bore: solid('#141012')}), []);
  const a = Math.atan2(R + 0.15 - 0.08, 1.35), by = R + 0.2;
  return (<group position={p} rotation={[0, rotY, 0]} scale={sc}>
    {[-1, 1].map((s) => <group key={s} position={[0, R, s * 0.37]}>
      <mesh geometry={TORUS} material={m.iron} scale={[R, R, R * 0.9]} castShadow />
      <mesh geometry={TORUS} material={m.wood} scale={[R * 0.9, R * 0.9, R * 0.75]} castShadow />
      <Piece m={m.wood} g={CYL} p={[0, 0, 0]} s={[0.075, 0.16, 0.075]} r={GZ} />
      {Array.from({length: 6}, (_, i) => <Piece key={i} m={m.wood} p={[0, 0, 0]} s={[0.035, R * 1.8, 0.035]} r={[0, 0, i * Math.PI / 6]} sh={false} />)}
    </group>)}
    <Piece m={m.iron} p={[0, R, 0]} s={[0.09, 0.09, 0.82]} sh={false} />
    {[-1, 1].map((s) => <Piece key={'ch' + s} m={m.wood} p={[-0.42, 0.08 + 0.725 * Math.sin(a) + 0.02, s * 0.15]} s={[1.45, 0.17, 0.07]} r={[0, 0, a]} />)}
    <Piece m={m.wood} p={[-0.5, 0.36, 0]} s={[0.12, 0.1, 0.3]} sh={false} />
    <Piece m={m.iron} p={[-1.08, 0.08, 0]} s={[0.12, 0.05, 0.34]} sh={false} />
    {/* the barrel: breech at -x, muzzle at +x */}
    <Piece m={m.bronze} g={CYL} p={[0.15, by, 0]} s={[0.1, 1.4, 0.1]} r={[0, 0, -Math.PI / 2]} />
    <Piece m={m.bronze} g={CYL} p={[0.82, by, 0]} s={[0.088, 0.07, 0.088]} r={[0, 0, -Math.PI / 2]} sh={false} />
    <Piece m={m.bronze} g={CYL} p={[-0.52, by, 0]} s={[0.128, 0.06, 0.128]} r={[0, 0, -Math.PI / 2]} sh={false} />
    <Piece m={m.bronze} g={SPH} p={[-0.62, by, 0]} s={[0.055, 0.055, 0.055]} sh={false} />
    <Piece m={m.bore} g={CYL} p={[0.858, by, 0]} s={[0.042, 0.01, 0.042]} r={[0, 0, -Math.PI / 2]} sh={false} />
    <GroundShade p={[-0.3, 0, 0]} w={1.9} d={1.1} a={0.7} />
  </group>);
};
/** the Austrian sentry box facing +z: chevron walls, a dark doorway, a pyramid roof */
export const SentryBox: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => {
  if (BLIB) return <BlendModel name="sentry_box" p={p} rotY={rotY} s={[0.95, 0.88, 0.95]} shade={[1.5, 1.3]} />;
  const m = useMemo(() => ({chev: toon('nchevbox', {map: tiled(chevrons(), 1, 2)}), dark: solid('#2a2420'), roof: solid('#3a2a24'), base: solid('#8a8478')}), []);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m.base} p={[0, 0.06, 0]} s={[1.05, 0.12, 0.95]} />
    <Piece m={m.chev} p={[0, 1.1, 0]} s={[0.95, 1.96, 0.85]} />
    <Piece m={m.dark} p={[0, 1.0, 0.4]} s={[0.6, 1.5, 0.08]} sh={false} />
    <Piece m={m.roof} g={PYR} p={[0, 2.32, 0]} s={[0.82, 0.5, 0.75]} r={[0, Math.PI / 4, 0]} />
    <GroundShade p={[0, 0, 0]} w={1.5} d={1.3} />
  </group>);
};
/** a flag of `cols` stripes (horizontal = top to bottom, vertical = from the pole out) waving with t, on a pole h m tall;
 *  the flag flies toward local +x */
export const Flag: React.FC<{p: V3; rotY?: number; h?: number; w?: number; fh?: number; cols: string[]; vertical?: boolean; t?: number; seed?: number}> = ({p, rotY = 0, h = 4.2, w = 1.5, fh = 0.96, cols, vertical = false, t = 0, seed = 0}) => {
  const N = 8, sw = w / N;
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={solid('#efe6d4')} g={CYL} p={[0, h / 2, 0]} s={[0.04, h, 0.04]} />
    <Piece m={shiny('#d8a838')} g={SPH} p={[0, h + 0.05, 0]} s={[0.07, 0.07, 0.07]} sh={false} />
    {Array.from({length: N}, (_, i) => {
      const u = (i + 0.5) / N, z = Math.sin(t * 5 + seed - i * 0.9) * 0.09 * u * 2, dy = -0.04 * u;
      const a = Math.cos(t * 5 + seed - i * 0.9) * 0.5 * u;
      return (<group key={i} position={[0.04 + (i + 0.5) * sw, h - fh / 2 + dy, z]} rotation={[0, a, 0]}>
        {vertical ? <Piece m={solid(cols[Math.min(cols.length - 1, Math.floor(u * cols.length))])} p={[0, 0, 0]} s={[sw * 1.04, fh, 0.02]} sh={i % 2 === 0} />
          : cols.map((c, k) => <Piece key={k} m={solid(c)} p={[0, fh / 2 - (k + 0.5) * fh / cols.length, 0]} s={[sw * 1.04, fh / cols.length, 0.02]} sh={i % 2 === 0} />)}
      </group>);
    })}
    <GroundShade p={[0, 0, 0]} w={0.5} d={0.5} />
  </group>);
};
/** the Habsburg flag, black over yellow */
export const AuFlag: React.FC<{p: V3; rotY?: number; h?: number; w?: number; fh?: number; t?: number; seed?: number}> = (q) => <Flag {...q} cols={[AU_BLACK, AU_YELLOW]} />;
/** the French tricolour (blue, white, red from the pole out) */
export const FrFlag: React.FC<{p: V3; rotY?: number; h?: number; w?: number; fh?: number; t?: number; seed?: number}> = (q) => <Flag {...q} cols={['#2a4aa8', '#f8f6f0', '#d0302a']} vertical />;
/** a small guardhouse facing +z: white walls, a red roof, a green door and two windows */
export const Guardhouse: React.FC<{p: V3; rotY?: number; w?: number; d?: number}> = ({p, rotY = 0, w = 4.2, d = 3.2}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Piece m={solid('#f2e6c8')} p={[0, 1.3, 0]} s={[w, 2.6, d]} />
    <Piece m={solid('#c8442a')} g={PYR} p={[0, 3.25, 0]} s={[w * 0.78, 1.3, d * 0.78]} r={[0, Math.PI / 4, 0]} />
    <Piece m={solid('#b85a3a')} p={[w * 0.28, 3.7, -d * 0.1]} s={[0.36, 1.1, 0.36]} />
    <Piece m={solid('#2f7a5a')} p={[0, 0.85, d / 2 + 0.02]} s={[0.8, 1.7, 0.05]} sh={false} />
    {[-1, 1].map((s) => <group key={s}>
      <Piece m={lit('#3a5a7a', '#1a2a3a')} p={[s * w * 0.3, 1.5, d / 2 + 0.02]} s={[0.6, 0.7, 0.04]} sh={false} />
      <Piece m={solid(AU_BLACK)} p={[s * (w * 0.3 + 0.38), 1.5, d / 2 + 0.03]} s={[0.12, 0.76, 0.03]} sh={false} />
      <Piece m={solid(AU_YELLOW)} p={[s * (w * 0.3 - 0.38), 1.5, d / 2 + 0.03]} s={[0.12, 0.76, 0.03]} sh={false} />
    </group>)}
    <GroundShade p={[0, 0, 0]} w={w + 0.8} d={d + 0.8} />
  </group>
);
/** a pyramid of iron balls (3 x 3, 2 x 2, 1) */
export const ShotPile: React.FC<{p: V3; r?: number; shine?: boolean}> = ({p, r = 0.075, shine = false}) => {
  if (BLIB) return <BlendModel name="shot_pile" p={p} s={r / 0.062} shade={[0.75, 0.75]} />;   // v14: 30 iron balls, satin
  const balls: V3[] = [];
  for (let l = 0; l < 3; l++) { const n = 3 - l; for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) balls.push([(i - (n - 1) / 2) * r * 2, r + l * r * 1.42, (k - (n - 1) / 2) * r * 2]); }
  // METAL v13: satin iron (its broad band does the shine), no dot; else the shiny toon
  const m = METAL13 ? metal('shot', {color: '#3a3a40'}, 0.35) : shiny('#3a3a40');
  // shine (kit-docs 28 rule 6): a pale sky highlight high on every ball and a dark contact shadow under the pile
  return (<group position={p}>{balls.map((b, i) => <Piece key={i} m={m} g={SPH} p={b} s={[r, r, r]} sh={i > 8} />)}
    {shine && !METAL13 && balls.map((b, i) => <mesh key={'h' + i} geometry={SPH} material={SHOT_SHINE} position={[b[0] - r * 0.3, b[1] + r * 0.84, b[2] + r * 0.52]} scale={[r * 0.3, r * 0.16, r * 0.24]} layers={NOINK} />)}
    <GroundShade p={[0, 0, 0]} w={shine ? 0.75 : 0.6} d={shine ? 0.75 : 0.6} a={shine ? 1 : undefined} /></group>);
};
const SHOT_SHINE = new THREE.MeshBasicMaterial({color: '#d8dce6', fog: false});

// ---------------------------------------------------------------- things held in a hand
const fires = new Map<string, THREE.Material>();
/** an unlit flame colour that tone mapping leaves saturated */
const fire = (col: string) => { let m = fires.get(col); if (!m) { m = new THREE.MeshBasicMaterial({color: col, toneMapped: false}); fires.set(col, m); } return m; };
/** a torch gripped at `hand`: a short stick, a fat tarred rag head, a big flame of three tongues flickering with t, a
 *  glow - it must read as fire from a medium shot, never as a spear */
export const Torch: React.FC<{hand: V3; t: number; lean?: number; seed?: number}> = ({hand, t, lean = 0.12, seed = 0}) => {
  const m = useMemo(() => ({stick: solid('#6a4426'), rag: solid('#3a2a22'), red: fire('#ff3a10'), outer: fire('#ff8a00'), inner: fire('#ffe23a')}), []);
  const fl = (k: number) => 1 + 0.16 * Math.sin(t * 19 + seed + k * 2.1) + 0.08 * Math.sin(t * 31 + seed * 2 + k);
  const top = 0.5;
  return (<group position={hand} rotation={[0, 0, -lean]} scale={1.35}>
    {BLIB ? <group position={[0, top - 0.47, 0]}><BlendTorch s={1} /></group> : <>
    <Piece m={m.stick} g={CYL} p={[0, 0.12, 0]} s={[0.026, 0.56, 0.026]} />
    <Piece m={m.rag} g={SPH} p={[0, top - 0.04, 0]} s={[0.07, 0.1, 0.07]} /></>}
    {/* the flame: a red base, an orange body, a yellow core, two side tongues */}
    <Glow m={m.red} g={SPH} p={[0, top + 0.07, 0]} s={[0.12, 0.1, 0.12]} />
    <Glow m={m.outer} g={CONE} p={[0, top + 0.07 + 0.17 * fl(0), 0]} s={[0.12, 0.36 * fl(0), 0.12]} />
    <Glow m={m.outer} g={CONE} p={[-0.07, top + 0.04 + 0.1 * fl(1), 0.01]} s={[0.06, 0.2 * fl(1), 0.06]} r={[0, 0, 0.35]} />
    <Glow m={m.outer} g={CONE} p={[0.07, top + 0.04 + 0.11 * fl(2), 0.01]} s={[0.06, 0.22 * fl(2), 0.06]} r={[0, 0, -0.35]} />
    <Glow m={m.inner} g={CONE} p={[0, top + 0.05 + 0.1 * fl(3), 0.02]} s={[0.065, 0.2 * fl(3), 0.065]} />
    <Sprite p={[0, top + 0.16, -0.05]} size={0.9} col="#ff7a10" opacity={0.3} />
  </group>);
};
/** a musket from the butt point `base` to the muzzle point `top`, a bayonet above the muzzle */
export const Musket: React.FC<{base: V3; top: V3; bayonet?: boolean}> = ({base, top, bayonet = true}) => {
  if (BLIB) return <BlendMusket base={base} top={top} />;
  const d = new THREE.Vector3(top[0] - base[0], top[1] - base[1], top[2] - base[2]), L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const m = useMemo(() => ({stock: solid('#7a4a2a'), iron: shiny('#4a4c52'), brass: shiny('#d8a838'), steel: shiny('#c8ccd0'), sling: solid('#f4efe2')}), []);
  return (<group position={base} quaternion={q}>
    <Piece m={m.stock} p={[0, 0.16, 0]} s={[0.075, 0.32, 0.04]} />
    <Piece m={m.stock} p={[0, L * 0.52, 0]} s={[0.04, L * 0.66, 0.035]} />
    <Piece m={m.brass} p={[0, 0.006, 0]} s={[0.078, 0.012, 0.042]} sh={false} />
    <Piece m={m.iron} g={CYL} p={[0, L * 0.6, 0.012]} s={[0.014, L * 0.8, 0.014]} sh={false} />
    {[0.45, 0.7, 0.92].map((k) => <Piece key={k} m={m.brass} p={[0, L * k, 0.004]} s={[0.046, 0.018, 0.042]} sh={false} />)}
    <Piece m={m.sling} p={[0, L * 0.55, -0.024]} s={[0.018, L * 0.5, 0.008]} sh={false} />
    {bayonet && <Piece m={m.steel} g={CONE} p={[0.022, L + 0.12, 0.012]} s={[0.009, 0.26, 0.009]} sh={false} />}
  </group>);
};
/** a white handkerchief hanging by one corner from `hand` (a diamond with a soft fold and a blue border), turned to the camera */
export const Kerchief: React.FC<{hand: V3; cam: THREE.Vector3; t?: number; finish?: boolean}> = ({hand, cam, t = 0, finish = false}) => {
  if (BLIB) return <BlendKerchief hand={hand} cam={cam} t={t} />;
  const yaw = Math.atan2(cam.x - hand[0], cam.z - hand[2]), sway = Math.sin(t * 5) * 0.15;
  const m = useMemo(() => ({cloth: solid('#fbfaf2'), hem: solid('#6aa0d8'), fold: solid('#d8d6d0'), crease: solid('#bcb8b0')}), []);
  const a = 0.17;   // half the diagonal
  return (<group position={hand} rotation={[0, yaw, sway]}>
    <group position={[0.05, -a - 0.01, 0.04]} rotation={[0, 0, Math.PI / 4 + 0.25]}>
      <Piece m={m.hem} p={[0, 0, -0.002]} s={[a * 1.45, a * 1.45, 0.006]} sh={false} />
      <Piece m={m.cloth} p={[0, 0, 0]} s={[a * 1.3, a * 1.3, 0.008]} />
      {/* finish (kit-docs 28, a prop in a hand): the cloth hangs in two folds (a shaded half and crease lines) and has
          a blue embroidered monogram in the low corner, so it reads as linen and not a blank card */}
      {finish && <>
        <Piece m={m.fold} p={[a * 0.33, 0, 0.005]} s={[a * 0.64, a * 1.3, 0.002]} sh={false} />
        {[-0.3, 0.05, 0.38].map((k) => <Piece key={k} m={m.crease} p={[k * a, 0, 0.007]} s={[0.006, a * 1.22, 0.002]} r={[0, 0, 0.12 * k]} sh={false} />)}
        <Piece m={m.hem} p={[-a * 0.42, -a * 0.42, 0.008]} s={[a * 0.2, a * 0.05, 0.002]} r={[0, 0, -Math.PI / 4]} sh={false} />
        <Piece m={m.hem} p={[-a * 0.42, -a * 0.42, 0.008]} s={[a * 0.05, a * 0.2, 0.002]} r={[0, 0, -Math.PI / 4]} sh={false} />
      </>}
    </group>
  </group>);
};

// ---------------------------------------------------------------- life on the river and the bank
/** a river barge along local x (bow at +x), deck top at p[1] + 0.45: plank hull, a little cabin, barrels, crates and
 *  sacks, a mast with a pennant; move it by moving p */
export const Barge: React.FC<{p: V3; rotY?: number; t?: number; L?: number}> = ({p, rotY = 0, t = 0, L = 7}) => {
  if (BLIB) return <BlendBarge p={p} rotY={rotY} t={t} L={L} />;
  const m = useMemo(() => ({hull: toon('nbarge', {map: tiled(boardsSoft('#6a4a30', true), L, 1)}), rim: solid('#3e2c22'), deck: solid('#9a7650'), cabin: solid('#e8dcc0'), roof: solid('#2f6a8a'), sack: solid('#d8c8a0'), pen: solid('#d0302a')}), [L]);
  const bob = Math.sin(t * 1.6) * 0.03;
  return (<group position={[p[0], p[1] + bob, p[2]]} rotation={[0, rotY, Math.sin(t * 1.1) * 0.015]}>
    <Piece m={m.hull} p={[0, 0.15, 0]} s={[L, 0.7, 2.3]} />
    {[-1, 1].map((s) => <Piece key={s} m={m.hull} p={[s * (L / 2 + 0.45), 0.25, 0]} s={[1.2, 0.5, 2.0]} r={[0, 0, s * 0.35]} />)}
    <Piece m={m.rim} p={[0, 0.52, 1.16]} s={[L, 0.08, 0.08]} sh={false} /><Piece m={m.rim} p={[0, 0.52, -1.16]} s={[L, 0.08, 0.08]} sh={false} />
    <Piece m={m.cabin} p={[-L * 0.33, 0.95, 0]} s={[1.4, 0.9, 1.6]} />
    <Piece m={m.roof} p={[-L * 0.33, 1.44, 0]} s={[1.6, 0.1, 1.8]} />
    {[[0.4, 0.5], [0.9, -0.5], [1.4, 0.45]].map(([x, z]) => <TarBarrel key={x} p={[x, 0.5, z]} r={0.22} h={0.55} />)}
    <Piece m={m.sack} g={SPH} p={[2.3, 0.68, 0.3]} s={[0.4, 0.22, 0.3]} />
    <Piece m={m.sack} g={SPH} p={[2.4, 0.68, -0.4]} s={[0.38, 0.2, 0.3]} />
    <Piece m={m.rim} g={CYL} p={[-0.4, 2.0, 0]} s={[0.05, 3.0, 0.05]} />
    <Piece m={m.pen} p={[-0.05, 3.3, 0]} s={[0.7, 0.24, 0.02]} r={[0, Math.sin(t * 4) * 0.3, 0]} sh={false} />
  </group>);
};
/** a rammer: a pole from `hand` through `to` with a sponge head at `to` */
export const Rammer: React.FC<{hand: V3; to: V3}> = ({hand, to}) => {
  const d = new THREE.Vector3(to[0] - hand[0], to[1] - hand[1], to[2] - hand[2]), L = d.length() + 0.4;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return (<group position={hand} quaternion={q}>
    <Piece m={solid('#8a5a34')} g={CYL} p={[0, L / 2 - 0.4, 0]} s={[0.02, L, 0.02]} />
    <Piece m={solid('#3a3a40')} g={CYL} p={[0, L - 0.42, 0]} s={[0.055, 0.14, 0.055]} sh={false} />
  </group>);
};
/** a two-wheeled powder cart (ochre, black-yellow lid) with its shafts on the ground toward local -x */
export const PowderCart: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => {
  if (BLIB) return <BlendModel name="powder_cart" p={p} rotY={rotY} shade={[1.6, 1.4]} />;
  // METAL v13 (kit-docs 29 row 4): the painted box, lid and wheels in satin paint, the iron tyres satin iron, no ink line
  const m = useMemo(() => METAL13 ? {box: metal('cartbox', {color: '#5a6a3a'}, 0.3), lid: metal('cartlid', {color: AU_BLACK}, 0.3), band: metal('cartband', {color: AU_YELLOW}, 0.3),
    wood: metal('cartwood', {color: AU_OCHRE}, 0.3), iron: metal('cartiron', {color: NAP_IRON}, 0.35)}
    : {box: solid('#5a6a3a'), lid: solid(AU_BLACK), band: solid(AU_YELLOW), wood: solid(AU_OCHRE), iron: shiny(NAP_IRON)}, []);
  return (<group position={p} rotation={[0, rotY, 0]} userData={METAL13 ? {inkOff: true} : undefined}>
    <Piece m={m.box} p={[0, 0.85, 0]} s={[1.3, 0.6, 0.9]} />
    <Piece m={m.lid} p={[0, 1.2, 0]} s={[1.36, 0.12, 0.96]} r={[0.0, 0, 0]} />
    <Piece m={m.band} p={[0, 1.0, 0.46]} s={[1.3, 0.1, 0.02]} sh={false} />
    {[-1, 1].map((s) => <group key={s} position={[0, 0.5, s * 0.55]}>
      <mesh geometry={TORUS} material={m.iron} scale={[0.5, 0.5, 0.45]} castShadow />
      {Array.from({length: 5}, (_, i) => <Piece key={i} m={m.wood} p={[0, 0, 0]} s={[0.035, 0.9, 0.035]} r={[0, 0, i * Math.PI / 5]} sh={false} />)}
    </group>)}
    {[-1, 1].map((s) => <Piece key={'sh' + s} m={m.wood} p={[-1.15, 0.38, s * 0.3]} s={[1.3, 0.06, 0.06]} r={[0, 0, 0.42]} />)}
    <GroundShade p={[-0.3, 0, 0]} w={2.4} d={1.4} />
  </group>);
};
/** a hard-edged sun disc (white-hot centre, a thin warm rim) for SunGlow; the halo uses the soft glow texture */
const discTex = (() => { if (typeof document === 'undefined') return null as unknown as THREE.CanvasTexture; const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,250,1)'); r.addColorStop(0.62, 'rgba(255,246,200,1)'); r.addColorStop(0.72, 'rgba(255,214,120,0.9)'); r.addColorStop(0.8, 'rgba(255,190,90,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const sunMats = new Map<string, THREE.SpriteMaterial>();
const sunMat = (col: string, opacity: number, disc = false) => { const k = col + opacity + disc; let m = sunMats.get(k);
  if (!m) { m = new THREE.SpriteMaterial({map: disc ? discTex : glow(), color: col, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false}); sunMats.set(k, m); } return m; };
/** the sun in the sky: a white-hot disc with a warm rim inside a wide orange-gold halo (additive, no fog, no tone mapping),
 *  at `p` - put it far out along the sun offset. size = the disc's diameter in metres at that distance */
export const SunGlow: React.FC<{p: V3; size?: number}> = ({p, size = 40}) => (<>
  <sprite material={sunMat('#ffb050', 0.55)} position={p} scale={[size * 7, size * 7, 1]} layers={NOINK} renderOrder={-4} />
  <sprite material={sunMat('#ffd890', 0.8)} position={p} scale={[size * 2.6, size * 2.6, 1]} layers={NOINK} renderOrder={-4} />
  <sprite material={sunMat('#fffbe8', 1, true)} position={p} scale={[size, size, 1]} layers={NOINK} renderOrder={-3} />
</>);
