// HORSE v2 (2026-12-12, after the user's review of 19 v3: "this car and horse - make them look amazingly good").
// The first horse was capsules and spheres: a sausage body, peg legs, a ball head. This one is skinned (kits/loft.ts):
// one body from buttock to chest with a haunch, a tucked flank, a deep girth and a narrow spine; a neck that thickens
// into the shoulder and carries a crest; a long wedge of a head with round cheeks, a narrow nose and a soft muzzle; legs
// with a forearm or gaskin, a knee or hock, a thin cannon, a fetlock, a sloping pastern and a hoof with a toe; a mane of
// locks, a forelock, a full tail. Same props and anchors (leg tops, neck base, head joint, saddle top) as the first
// horse, so collars, carts and riders made for it still fit. Faces local +x.
import React from 'react';
import * as THREE from 'three';
import {Piece, toon, solid, shiny} from '../room/room';
import {GroundShade, ONE_HERO} from '../shade';
import {loft, teardrop, type Ring} from '../loft';
import {Rope, hang, TRACE_CARRIER} from '../alpine/tow';
import {HORSE_GLB, GLB_REAR} from './horse_glb';

type V3 = [number, number, number];
const S1: V3 = [1, 1, 1];
const SPH = new THREE.SphereGeometry(1, 20, 14);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 18);
const RING = new THREE.TorusGeometry(1, 0.13, 8, 24);
const STRAP = new THREE.TorusGeometry(1, 0.055, 6, 28);
const PAD = new THREE.TorusGeometry(1, 0.2, 10, 28);
/** a hoof: wider at the ground, the toe ahead of the coronet (unit: 1 high, centred) */
const HOOF = (() => { const g = new THREE.CylinderGeometry(0.76, 1, 1, 18), p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + (0.5 - p.getY(i)) * 0.32 - 0.16);
  g.computeVertexNormals(); return g; })();
/** long hair over a hoof: a flared skirt with a ragged hem (unit: top radius 0.6, 1 high, hangs from y 0) */
const FEATHER = (() => { const g = new THREE.CylinderGeometry(0.62, 1.15, 1, 16, 3, true); g.translate(0, -0.5, 0);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.95) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, -1 + 0.2 * Math.sin(a * 5) * Math.cos(a * 3 + 1)); }
  g.computeVertexNormals(); return g; })();
/** an ear: a leaf standing up +y from the origin, 1 tall */
const EAR = (() => { const g = teardrop().clone(); g.scale(1, -1, 1); return g; })();
/** a horse colour. The look lifts every dark to a grey-violet (its value floor), which turns black points and a
 *  seal-brown coat purple in shade; a dark colour here keeps its own value */
const rawSeen = new Set<string>(), _hsl = {h: 0, s: 0, l: 0};
const dye = (col: string): THREE.Material => { new THREE.Color(col).getHSL(_hsl);
  if (_hsl.l >= 0.17) return toon('hdye' + col, {color: col});
  const key = 'hraw' + col, m = toon(key, {color: col}) as THREE.MeshToonMaterial;
  if (!rawSeen.has(key)) { rawSeen.add(key); m.color.set(col); } return m; };
/** a bridle's cheekpiece in the head's frame (+z side): from the crown strap down the cheek to the bit ring, on the skin */
const CHEEK: V3[] = [[-0.045, 0.03, 0.068], [0.02, -0.004, 0.094], [0.12, -0.03, 0.078], [0.23, -0.052, 0.057], [0.3, -0.064, 0.056]];
const cache = new Map<string, THREE.BufferGeometry>();
const G = (k: string, make: () => THREE.BufferGeometry) => { let g = cache.get(k); if (!g) { g = make(); cache.set(k, g); } return g; };

export type HorseBuild = 'cart' | 'draft';
export type HorseEye = 'dark' | 'toon';
/** a coat by name: body, mane and tail, lower legs, muzzle. The look repaints browns (lookColor): a hue between 15 and
 *  60 degrees with low saturation is lifted to a pale tan, and the grade pushes a red-brown with saturation over about
 *  0.35 to vermilion in sunlight. So the bodies here are redder than 15 degrees and calm (saturation 0.2 to 0.3). */
export type HorseCoat = 'bay' | 'brown' | 'chestnut' | 'black' | 'grey';
export const HORSE_COATS: Record<HorseCoat, {col: string; mane: string; sock: string; muzzle: string}> = {
  bay: {col: '#452c27', mane: '#241a1c', sock: '#1e1618', muzzle: '#452c27'},
  brown: {col: '#31211c', mane: '#1a1416', sock: '#181214', muzzle: '#31211c'},
  chestnut: {col: '#4e3028', mane: '#d9c088', sock: '#ece2cf', muzzle: '#3a2420'},
  black: {col: '#1c1818', mane: '#121012', sock: '#141214', muzzle: '#161414'},
  grey: {col: '#8c8c92', mane: '#e4e2dc', sock: '#55555c', muzzle: '#3a3438'},
};
export type HorseFineP = {p: V3; rotY?: number; fat?: number; col?: string; mane?: string; walk?: number; saddle?: string | null; headUp?: number; rear?: number;
  blaze?: boolean; sock?: string; tack?: boolean; build?: HorseBuild; eye?: HorseEye; muzzle?: string};

const BY = 0.78;
const hbOf = (fat: number) => 0.2 + 0.05 * fat;
/** the tip of the nose in the horse's own frame [x, y] (for breath, a nosebag, a hand on the muzzle) */
export const horseNose = (headUp = 0, fat = 1): [number, number] => { const a1 = -0.5 + headUp, a2 = a1 - 0.45;
  const hx = 0.5 - 0.56 * Math.sin(a1) + 0.02 * Math.cos(a1), hy = BY + hbOf(fat) * 0.45 + 0.56 * Math.cos(a1) + 0.02 * Math.sin(a1);
  return [hx + 0.44 * Math.cos(a2), hy + 0.44 * Math.sin(a2)]; };
/** the body, buttock to chest: croup, haunch, tucked flank, barrel, deep girth, shoulder, breast */
const torso = (kw: number, kh: number) => G(`t${kw}${kh}`, () => loft(([[-0.715, 0.9, 0.012, 0.012], [-0.675, 0.888, 0.125, 0.1], [-0.575, 0.862, 0.208, 0.172, 0.86], [-0.4, 0.84, 0.24, 0.198, 0.8],
  [-0.2, 0.812, 0.208, 0.172, 0.76], [0.02, 0.786, 0.232, 0.186, 0.74], [0.24, 0.783, 0.252, 0.18, 0.68], [0.42, 0.81, 0.248, 0.162, 0.7], [0.55, 0.842, 0.204, 0.15, 0.85],
  [0.645, 0.858, 0.13, 0.1], [0.684, 0.862, 0.012, 0.012]] as Ring[]).map(([x, y, h, w, t]) => [x, y, h * kh, w * kw, t] as Ring), 9, 32));
/** the back band and girth: a strap 6 cm wide that lies on the barrel all the way round (the barrel's own section at
 *  x 0.2, a centimetre proud; an elliptical ring dives into the barrel's square shoulders and comes out in points) */
const band = (kw: number, kh: number) => G(`bd${kw}${kh}`, () => loft([[0.168, 0.7816, 0.249 * kh + 0.01, 0.183 * kw + 0.01, 0.69], [0.2, 0.7814, 0.25 * kh + 0.011, 0.1821 * kw + 0.011, 0.69],
  [0.232, 0.7812, 0.2515 * kh + 0.01, 0.181 * kw + 0.01, 0.69]], 2, 32));
/** the neck in its joint's frame (+y runs up the neck, -x is the crest): thick where it leaves the shoulder, a crest, a
 *  throat. Its two lowest rings lie inside the body, so the throat comes out of the breast at the point of the shoulder
 *  (a base that pokes out under the breast reads as a bib with a ruled crease) */
const neck = (kn: number) => G(`n${kn}`, () => loft(([[-0.03, -0.2, 0.12, 0.11], [-0.015, -0.06, 0.19, 0.126], [-0.02, 0.12, 0.18, 0.106, 0.8], [-0.022, 0.3, 0.132, 0.086, 0.74],
  [-0.008, 0.46, 0.1, 0.072, 0.8], [0.014, 0.575, 0.084, 0.064], [0.03, 0.66, 0.02, 0.02]] as Ring[]).map(([x, y, h, w, t]) => [x, y, h * kn, w * kn, t] as Ring), 8, 24));
/** the standing strip of mane along the crest, in the neck's frame */
const roach = () => G('rc', () => loft([[-0.2, -0.04, 0.03, 0.02], [-0.21, 0.04, 0.05, 0.03], [-0.19, 0.2, 0.05, 0.032], [-0.148, 0.36, 0.046, 0.03], [-0.106, 0.5, 0.04, 0.028], [-0.07, 0.6, 0.02, 0.02]], 5, 10));
/** the head in its joint's frame (+x runs down the face to the lips, +y is the forehead side): a wedge, wide between the
 *  eyes and deep at the jaw, narrow down the nose, a little wider again at the nostrils */
const head = () => G('h', () => loft([[-0.115, 0.012, 0.025, 0.02], [-0.07, 0.012, 0.09, 0.06], [0.02, -0.006, 0.135, 0.09, 0.8], [0.12, -0.012, 0.112, 0.072, 0.82],
  [0.23, -0.014, 0.078, 0.05, 0.9], [0.33, -0.016, 0.068, 0.048], [0.395, -0.02, 0.066, 0.054], [0.435, -0.026, 0.024, 0.026]], 8, 24));
/** the tail in its joint's frame: a dock, then hair that swells, hangs and ends ragged (locks are added round it) */
const tail = () => G('tl', () => loft([[0, 0.03, 0.03, 0.03], [-0.04, -0.07, 0.055, 0.06], [-0.1, -0.24, 0.085, 0.095], [-0.13, -0.44, 0.1, 0.115], [-0.125, -0.6, 0.095, 0.11],
  [-0.105, -0.72, 0.075, 0.085], [-0.095, -0.79, 0.03, 0.04]], 6, 16));
// legs hang down -y from the joint; h is the front-to-back half thickness, w the half width
const forearm = (u: number, k: number) => G(`fa${u}${k}`, () => loft([[0.012, 0.27, 0.014, 0.012], [0.012, 0.19, 0.066 * k, 0.036 * k], [0.008, 0.06, 0.094 * k, 0.058 * k], [0.006, -u * 0.3, 0.075 * k, 0.054 * k],
  [0.004, -u * 0.72, 0.045 * k, 0.04 * k], [0.01, -u * 0.93, 0.06 * k, 0.05 * k], [0.006, -u - 0.02, 0.05 * k, 0.046 * k], [0.0, -u - 0.05, 0.03 * k, 0.03 * k]], 6, 16));
const gaskin = (u: number, k: number) => G(`gk${u}${k}`, () => loft([[0.06, 0.31, 0.02, 0.014], [0.055, 0.23, 0.115 * k, 0.062 * k], [0.04, 0.05, 0.158 * k, 0.09 * k], [0.015, -u * 0.35, 0.105 * k, 0.064 * k],
  [-0.008, -u * 0.72, 0.058 * k, 0.044 * k], [-0.022, -u * 0.93, 0.068 * k, 0.05 * k], [-0.006, -u - 0.02, 0.05 * k, 0.044 * k], [0.0, -u - 0.05, 0.03 * k, 0.03 * k]], 6, 16));
const cannon = (c: number, k: number) => G(`cn${c}${k}`, () => loft([[0, 0.03, 0.045 * k, 0.042 * k], [0, -0.05, 0.034 * k, 0.03 * k], [0.0, -c * 0.5, 0.027 * k, 0.026 * k], [0.0, -c * 0.74, 0.03 * k, 0.03 * k],
  [0.004, -c * 0.84, 0.046 * k, 0.042 * k], [0.018, -c * 0.94, 0.033 * k, 0.034 * k], [0.03, -c - 0.012, 0.036 * k, 0.038 * k]], 6, 14));

type LegP = {p: V3; a: number; k: number; len: number; hind: boolean; level: number; kk: number; coat: THREE.Material; low: THREE.Material; hoof: THREE.Material; feather: THREE.Material | null};
const Leg: React.FC<LegP> = ({p, a, k, len, hind, level, kk, coat, low, hoof, feather}) => {
  const u = len * 0.46, c = len - u - 0.075;
  return (<group position={p} rotation={[0, 0, a]}>
    <Piece m={coat} g={hind ? gaskin(u, kk) : forearm(u, kk)} p={[0, 0, 0]} s={S1} />
    {/* the knee or hock: a knob that both halves of the leg end inside */}
    <Piece m={coat} g={SPH} p={[hind ? -0.012 : 0.006, -u, 0]} s={[0.058 * kk, 0.062, 0.05 * kk]} />
    <group position={[0, -u, 0]} rotation={[0, 0, k]}>
      <Piece m={low} g={cannon(c, kk)} p={[0, 0, 0]} s={S1} />
      <group position={[0, -c, 0]} rotation={[0, 0, -(a + k) * level]}>
        {/* the hoof: wider at the ground, the toe forward, a pale coronet band where the hair ends */}
        <Piece m={hoof} g={HOOF} p={[0.034, -0.04, 0]} s={[0.064 * kk, 0.07, 0.056 * kk]} />
        <Piece m={solid('#6a5a50')} g={CYL} p={[0.026, -0.004, 0]} s={[0.046 * kk, 0.012, 0.043 * kk]} sh={false} />
        {feather && <Piece m={feather} g={FEATHER} p={[0.016, 0.07, 0]} s={[0.066 * kk, 0.12, 0.062 * kk]} />}
      </group>
    </group>
  </group>);
};

/** the skinned horse. build 'draft' = heavier bone, a thicker neck, hair over the hooves. eye 'toon' = a dark eye with a
 *  rim of white, like the people's but small and set under a brow; 'dark' = no white. muzzle = the soft nose's colour. */
export const HorseFine: React.FC<HorseFineP> = ({p, rotY = 0, fat = 1, col = '#35231f', mane = '#1a1414', walk = 0, saddle = null, headUp = 0, rear = 0, blaze = false,
  sock: sockCol = '#241a18', tack = true, build = 'cart', eye = 'toon', muzzle = '#241a1a'}) => {
  const heavy = build === 'draft' ? 1 : 0, kw = Math.round((0.8 + 0.2 * fat) * (1 + 0.07 * heavy) * 100) / 100, kh = Math.round((0.9 + 0.1 * fat) * 100) / 100, kk = 1 + 0.16 * heavy, kn = 1 + 0.08 * heavy;
  const coat = dye(col), hair = dye(mane), low = dye(sockCol), hoof = dye('#161214'), muz = dye(muzzle), leather = shiny('#3a2420'), white = solid('#efe6d8');
  const hb = hbOf(fat), top = BY - hb * 0.35, th = 0.8 * rear, lock = teardrop();
  const legs: [number, number, number, boolean][] = [[0.4, 1, 0, true], [0.4, -1, Math.PI, true], [-0.42, 1, Math.PI, false], [-0.42, -1, 0, false]];
  const leg = ([x, s, ph, front]: [number, number, number, boolean], i: number) => { const sw = Math.sin(walk + ph) * 0.3 * (1 - rear);
    // front: straight, the knee folds as the leg comes forward; hind: the gaskin slopes back to the hock, the cannon stands under it
    const a = front ? sw + rear * (0.55 - th + 0.15 * s) : -0.24 + sw * 0.85 + 0.3 * rear, k = front ? -Math.max(0, -sw) * 0.9 - 1.7 * rear : 0.3 + Math.max(0, sw) * 0.55 - 0.1 * rear;
    return <Leg key={i} p={[x, top + (front ? 0 : 0.02), s * (front ? 0.1 : 0.118) * kw]} a={a} k={k} len={top + (front ? 0 : 0.035)} hind={!front} level={front ? 1 - rear : 1} kk={kk} coat={coat} low={low} hoof={hoof} feather={heavy ? (sockCol === '#241a18' ? hair : low) : null} />; };
  // where the bit ring sits in the body's frame (neck joint, then head joint), for the reins
  const a1 = -0.5 + headUp, a2 = a1 - 0.45, hx = 0.5 - 0.56 * Math.sin(a1) + 0.02 * Math.cos(a1), hy = BY + hb * 0.45 + 0.56 * Math.cos(a1) + 0.02 * Math.sin(a1);
  const bit: [number, number] = [hx + 0.3 * Math.cos(a2) + 0.066 * Math.sin(a2), hy + 0.3 * Math.sin(a2) - 0.066 * Math.cos(a2)], wth: [number, number] = [0.2, BY + hb * kh + 0.022];
  // the crest of the neck in its frame, for the mane: [y up the neck, x of the crest]
  const crest: [number, number][] = [[0.02, -0.22], [0.12, -0.2], [0.22, -0.172], [0.32, -0.144], [0.42, -0.116], [0.52, -0.088]];
  return (<group position={p} rotation={[0, rotY, 0]} userData={ONE_HERO}>
    <GroundShade p={[0, 0, 0]} w={1.95} d={0.9} />
    {legs.filter((l) => !l[3]).map((l) => leg(l, legs.indexOf(l)))}
    <group position={[-0.42, top, 0]} rotation={[0, 0, th]}><group position={[0.42, -top, 0]}>
      <Piece m={coat} g={torso(kw, kh)} p={[0, 0, 0]} s={S1} />
      {legs.filter((l) => l[3]).map((l) => leg(l, legs.indexOf(l)))}
      <group position={[0.5, BY + hb * 0.45, 0]} rotation={[0, 0, a1]}>
        <Piece m={coat} g={neck(kn)} p={[0, 0, 0]} s={S1} />
        {/* the mane: a standing strip on the crest and broad locks falling over both sides, longer toward the withers */}
        <Piece m={hair} g={roach()} p={[0, 0, 0]} s={[kn, 1, 1]} />
        {crest.map(([y, x], i) => [-1, 1].map((s) => <Piece key={`m${i}${s}`} m={hair} g={lock} p={[x * kn + 0.035, y + 0.07, s * 0.04]}
          s={[0.16 + (i % 2) * 0.02, 0.34 - i * 0.034 + (i % 2) * 0.03, 0.075]} r={[s * (0.3 + (i % 2) * 0.06), 0, 0.5 + (i % 3) * 0.07]} />))}
        <group position={[0.02, 0.56, 0]} rotation={[0, 0, -0.45]}>
          <Piece m={coat} g={head()} p={[0, 0, 0]} s={S1} />
          {/* the soft muzzle, nostrils, the line of the mouth */}
          <Piece m={muz} g={SPH} p={[0.378, -0.024, 0]} s={[0.068, 0.07, 0.06]} />
          {[-1, 1].map((s) => <Piece key={'n' + s} m={dye('#120c0c')} g={SPH} p={[0.424, 0.006, s * 0.03]} s={[0.02, 0.013, 0.011]} r={[0, s * 0.5, 0.5]} sh={false} />)}
          <Piece m={dye('#120c0c')} g={SPH} p={[0.395, -0.068, 0]} s={[0.045, 0.005, 0.044]} sh={false} />
          {/* eyes on the sides of the head, turned a little forward and up so they read from the front */}
          {[-1, 1].map((s) => <group key={'e' + s} position={[0.088, 0.036, s * 0.066]} rotation={[s * -0.3, s * 0.4, 0]}>
            {eye === 'toon' && <Piece m={solid('#fdf9f6')} g={SPH} p={[0, 0, 0]} s={[0.034, 0.027, 0.016]} sh={false} />}
            <Piece m={shiny('#20140f')} g={SPH} p={[0.005, -0.001, s * 0.008]} s={[0.022, 0.023, 0.012]} sh={false} />
            <Piece m={solid('#ffffff')} g={SPH} p={[0.012, 0.008, s * 0.019]} s={[0.006, 0.006, 0.004]} sh={false} />
          </group>)}
          {/* ears: a leaf with a darker inside, turned a little outward */}
          {[-1, 1].map((s) => <group key={'r' + s} position={[-0.075, 0.075, s * 0.036]} rotation={[s * 0.3, s * -0.6, 0.62]}>
            <Piece m={coat} g={EAR} p={[0, 0, 0]} s={[0.082, 0.16, 0.05]} />
            <Piece m={solid('#4a342c')} g={EAR} p={[0.012, 0.012, 0]} s={[0.048, 0.12, 0.03]} sh={false} />
          </group>)}
          {/* the forelock: a lock from the poll lying along the forehead (over the crown strap), a shorter one each side */}
          <Piece m={hair} g={lock} p={[-0.082, 0.128, 0]} s={[0.06, 0.16, 0.058]} r={[0, 0, 1.55]} />
          {[-1, 1].map((s) => <Piece key={'f' + s} m={hair} g={lock} p={[-0.078, 0.122, s * 0.02]} s={[0.05, 0.12, 0.04]} r={[s * 0.45, 0, 1.66]} />)}
          {blaze && <Piece m={white} g={SPH} p={[0.25, 0.058, 0]} s={[0.13, 0.012, 0.026]} r={[0, 0, -0.16]} sh={false} />}
          {tack && <>
            <Piece m={leather} g={STRAP} p={[0.275, -0.015, 0]} s={[0.056, 0.08, 0.09]} r={[0, Math.PI / 2, 0]} />
            <Piece m={leather} g={STRAP} p={[-0.05, 0.004, 0]} s={[0.068, 0.1, 0.1]} r={[0, Math.PI / 2, 0]} />
            {[-1, 1].map((s) => <Rope key={'ck' + s} m={leather} r={0.0065} pts={CHEEK.map(([x, y, z]) => [x, y, s * z] as V3)} />)}
            {[-1, 1].map((s) => <Piece key={'bt' + s} m={shiny('#b8b4a8')} g={RING} p={[0.3, -0.066, s * 0.056]} s={[0.02, 0.02, 0.02]} sh={false} />)}
          </>}
        </group>
      </group>
      {/* the tail: a full hank that sways with the walk, loose locks round it */}
      <group position={[-0.675, BY + hb * 0.56, 0]} rotation={[0, 0, -0.08 + 0.06 * Math.sin(walk * 0.5)]}>
        <Piece m={hair} g={tail()} p={[0, 0, 0]} s={S1} />
        {[[-0.1, -0.42, 0.045, 0.44, 0.14], [-0.13, -0.48, -0.04, 0.4, -0.12], [-0.07, -0.5, 0, 0.36, 0], [-0.14, -0.4, 0, 0.47, 0.03]].map(([x, y, z, l, rx], i) =>
          <Piece key={i} m={hair} g={lock} p={[x, y, z]} s={[0.085, l, 0.07]} r={[rx, 0, -0.1 + i * 0.04]} />)}
      </group>
      {/* a ridden horse's reins: from each bit ring round the outside of the neck to the pommel */}
      {tack && saddle && !rear && <>
        {[-1, 1].map((s) => { const a: V3 = [bit[0], bit[1], s * 0.058], b: V3 = [wth[0], wth[1], s * 0.012];
          return <Rope key={'rn' + s} m={leather} r={0.007} pts={hang(a, b, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 1.012, 0.007, s * 0.13, 6)} />; })}
        <Piece m={leather} g={SPH} p={[wth[0], wth[1], 0]} s={[0.022, 0.014, 0.026]} sh={false} />
      </>}
      {saddle && <group>
        <Piece m={solid(saddle)} g={SPH} p={[-0.04, BY + hb * 0.93, 0]} s={[0.3, 0.06, 0.2 * kw]} />
        <Piece m={leather} g={SPH} p={[-0.04, BY + hb + 0.025, 0]} s={[0.22, 0.045, 0.15 * kw]} />
        <Piece m={leather} g={SPH} p={[0.15, BY + hb + 0.04, 0]} s={[0.05, 0.05, 0.09 * kw]} />
        <Piece m={leather} g={SPH} p={[-0.23, BY + hb + 0.045, 0]} s={[0.05, 0.06, 0.12 * kw]} />
        {[-1, 1].map((s) => <group key={s}>
          <Piece m={leather} p={[-0.02, BY + hb * 0.5, s * 0.185 * kw]} s={[0.22, 0.22, 0.016]} r={[s * 0.3, 0, 0]} />
          <Piece m={leather} p={[0.0, BY + hb - 0.1, s * (0.19 * kw + 0.012)]} s={[0.022, 0.2, 0.01]} />
          <Piece m={solid('#2e2c30')} g={RING} p={[0.0, BY + hb - 0.22, s * (0.19 * kw + 0.018)]} s={[0.04, 0.035, 0.04]} />
        </group>)}
      </group>}
    </group></group>
  </group>);
};

/** a working harness for the skinned horse (same p / rotY / rear as the horse): a padded leather collar on the
 *  shoulders with a brass hame band and ball tops, a ring each side for the traces, a back band round the girth with a
 *  carrier each side that holds the trace up along the flank */
export const HarnessFine: React.FC<{p: V3; rotY?: number; fat?: number; rear?: number; hameX: number; hameY: number}> = ({p, rotY = 0, fat = 1, rear = 0, hameX, hameY}) => {
  const leather = shiny('#2a1c18'), brass = toon('gbrass', {color: '#b8983a'}, 1.2), hb = hbOf(fat), kw = Math.round((0.8 + 0.2 * fat) * 100) / 100, kh = Math.round((0.9 + 0.1 * fat) * 100) / 100, top = BY - hb * 0.35;
  // the collar rears about the same point as the horse it is on: HorseFine's hip, or the Sketchfab horse's hind hooves
  const [px, py, pitch] = HORSE_GLB ? [GLB_REAR.x, 0, GLB_REAR.pitch] : [-0.42, top, 0.8];
  return (<group position={p} rotation={[0, rotY, 0]}><group position={[px, py, 0]} rotation={[0, 0, pitch * rear]}><group position={[-px, -py, 0]}>
    <group position={[0.5, BY + hb * 0.45, 0]} rotation={[0, 0, -0.5]}>
      <Piece m={leather} g={PAD} p={[0.0, 0.03, 0]} s={[0.215, 0.136, 0.2]} r={[Math.PI / 2, 0, 0]} />
      <Piece m={brass} g={STRAP} p={[0.0, 0.062, 0]} s={[0.232, 0.152, 0.2]} r={[Math.PI / 2, 0, 0]} sh={false} />
      {[-1, 1].map((s) => <Piece key={s} m={brass} g={SPH} p={[-0.245, 0.075, s * 0.03]} s={[0.024, 0.03, 0.024]} sh={false} />)}
    </group>
    {[-1, 1].map((s) => <Piece key={s} m={brass} g={RING} p={[hameX, hameY - 0.06, s * 0.16]} s={[0.035, 0.035, 0.035]} sh={false} />)}
    <Piece m={leather} g={band(kw, kh)} p={[0, 0, 0]} s={S1} />
    <Piece m={leather} g={SPH} p={[0.2, BY + hb + 0.008, 0]} s={[0.07, 0.022, 0.1]} />
    {[-1, 1].map((s) => <Piece key={'tc' + s} m={brass} g={RING} p={[TRACE_CARRIER[0], TRACE_CARRIER[1], s * TRACE_CARRIER[2] * kw]} s={[0.03, 0.03, 0.03]} r={[0, Math.PI / 2, 0]} sh={false} />)}
  </group></group></group>);
};
