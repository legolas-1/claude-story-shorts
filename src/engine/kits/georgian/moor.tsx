// Georgian kit (2026-12-09, first used by 17_blind_jack_metcalf_england): England in the 1760s - a turnpike road across
// a moor and a bog, in the room kit's manner (metres; the engine's ink pass draws the outlines; materials cached by key).
// Sized for the short-legged cast (a grown man is ~1.35 m to the top of his head).
//   Ground       bog mud / heather moor / gravel road;  Backdrop  an overcast English sky over low moor hills
//   HeatherBundle  a tied bundle of heather (ling) lying across the road; sink 0..1 presses it into the mud
//   BundleRow    bundles side by side along a road (count grows the row, sink presses it)
//   Horse        a 3D cob (fat = a well-fed rider's horse), legs swing with `walk` (a phase in radians)
//   Cart         a two-wheeled tipping cart (load 'stone' heaps grey stones in it), shafts towards +x for a Horse
//   TollGate     a turnpike gate: white bar gate across the road, posts, the keeper's booth and a toll board (texture)
//   Table        a trestle table with a cloth (top at h); MapSheet lies on it; Fiddle, Coat (a folded red coat), Coin
//   Rails        early iron rails on wooden sleepers;  SteamEngine  a small early locomotive with a tall chimney and smoke
//   Easel        a board on an easel (texture = a diagram the story explains);  RulerPost  a depth post in the mud
//   StoneHeap, DryStoneWall, Gorse (a dark green bush), MoorTree (a bent hawthorn)
// A floor item's p is the ground point under its centre; rotY turns it about y; local +x is "forward" for horse/cart/engine.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Piece, Sprite, Glow as SkyGlow, toon, solid, shiny, lit, tiled} from '../room/room';
import {stones} from '../japan/paint';
import {stonesSoft, boardsSoft, hide} from '../alpine/surfaces';
import {SURF, XV} from '../../look/look';
import {HorseFine, HORSE_COATS, type HorseCoat, type HorseBuild, type HorseEye} from './horse';
import {HorseGlb, HORSE_GLB} from './horse_glb';
import {SCENE_GLB, GlbStoneWall} from '../alpine/sketchfab';
import {GroundShade, ONE_HERO} from '../shade';
import {bog, moor, roadBed, heather, moorSky, clouds, mapSheet} from './paint';

type V3 = [number, number, number];
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 22);
const SPH = new THREE.SphereGeometry(1, 18, 12);
const CONE = new THREE.ConeGeometry(1, 1, 14);
const PLANE = new THREE.PlaneGeometry(1, 1);
const WOOD = '#7a5232', WOOD_D = '#4a3222', IRON = '#2e2c30', ROPE = '#c9a868';
const GX: V3 = [0, 0, Math.PI / 2];   // a cylinder lying along x

// ---------------------------------------------------------------- ground
export type GroundKind = 'bog' | 'moor' | 'road';
/** w x d metres of ground centred at p (top at p[1]); road: u runs along x */
export const Ground: React.FC<{p: V3; w: number; d: number; kind?: GroundKind}> = ({p, w, d, kind = 'moor'}) => {
  const m = useMemo(() => kind === 'bog' ? toon(`gbog${w}${d}`, {map: tiled(bog(), w / 2, d / 2)})
    : kind === 'road' ? toon(`groad${w}${d}`, {map: tiled(roadBed(), w, d)})
    : toon(`gmoor${w}${d}`, {map: tiled(moor(), w / 2, d / 2)}), [kind, w, d]);
  return <Piece m={m} p={[p[0], p[1] - 0.05, p[2]]} s={[w, 0.1, d]} sh={false} />;
};
export type SkyKind = 'blue' | 'grey';
const skyMats = new Map<string, THREE.Material>();
/** the far moorland sky with moor hills and a band of drifting clouds: unlit planes facing +z (put it 15+ m behind).
 *  sky 'blue' (default) = soft blue with white clouds, 'grey' = an overcast beat; t = seconds (the clouds drift with it) */
export const Backdrop: React.FC<{p: V3; rotY?: number; w?: number; h?: number; sky?: SkyKind; t?: number}> = ({p, rotY = 0, w = 60, h = 26, sky = 'blue', t = 0}) => {
  // unlit, fog off: lit, the sky washed out to white at the top of the frame; 60+ m away the day fog tinted it
  const m = useMemo(() => { const k = 'gsky' + sky; let x = skyMats.get(k); if (!x) { x = new THREE.MeshBasicMaterial({map: moorSky(sky === 'grey'), fog: false}); skyMats.set(k, x); } return x; }, [sky]);
  const bandH = h * 0.3, rep = Math.max(1, Math.round(w / (bandH * 4)));
  const cm = useMemo(() => new THREE.MeshBasicMaterial({map: tiled(clouds(sky === 'grey'), rep, 1), transparent: true, depthWrite: false, fog: false}), [sky, rep]);
  (cm.map as THREE.Texture).offset.x = (t * 0.0022 + p[0] * 0.01) % 1;   // slow drift to the right
  // the hills band is the texture's lowest quarter: drop the plane so the hills sit on the horizon and the sky fills the top;
  // the cloud band floats in the upper sky just in front of it
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m} g={PLANE} p={[0, h / 2 - h * 0.3, 0]} s={[w, h, 1]} sh={false} />
    <SkyGlow m={cm} p={[0, h * 0.26, 0.3]} s={[w, bandH, 1]} />
  </group>);
};

// ---------------------------------------------------------------- heather bundles
/** one tied heather bundle lying along local x (len m long, radius r); sink 0..1 presses it down into the mud */
export const HeatherBundle: React.FC<{p: V3; rotY?: number; len?: number; r?: number; sink?: number; tilt?: number}> = ({p, rotY = 0, len = 0.9, r = 0.17, sink = 0, tilt = 0}) => {
  const side = useMemo(() => toon('gbundle' + len, {map: tiled(heather(), len / 0.5, 2)}), [len]);
  const ends = useMemo(() => toon('gbundleend', {map: tiled(heather('#4a3424', '#7a4a6a'), 0.6, 0.6)}), []);
  const y = r * (1 - 0.8 * sink);
  return (<group position={[p[0], p[1] + y, p[2]]} rotation={[tilt, rotY, 0]}>
    <Piece m={side} g={CYL} p={[0, 0, 0]} s={[r, len, r]} r={GX} />
    {[-0.28, 0.28].map((k) => <Piece key={k} m={solid(ROPE)} g={CYL} p={[k * len, 0, 0]} s={[r * 1.04, 0.035, r * 1.04]} r={GX} sh={false} />)}
    {[-1, 1].map((s) => <Piece key={s} m={ends} g={CYL} p={[s * len / 2, 0, 0]} s={[r * 0.97, 0.03, r * 0.97]} r={GX} sh={false} />)}
  </group>);
};
/** bundles side by side along local x from p (each lies across the row, along z): `count` of `n` show; sink presses them */
export const BundleRow: React.FC<{p: V3; rotY?: number; n: number; step?: number; count?: number; sink?: number; len?: number; layers?: 1 | 2}> = ({p, rotY = 0, n, step = 0.34, count = 999, sink = 0, len = 1.3, layers = 1}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {Array.from({length: Math.min(n, count)}, (_, i) => <HeatherBundle key={i} p={[i * step, 0, 0]} rotY={Math.PI / 2} len={len} sink={sink} />)}
    {layers === 2 && Array.from({length: Math.min(n, count)}, (_, i) => <HeatherBundle key={'u' + i} p={[i * step + step / 2, 0.26 * (1 - 0.8 * sink), 0]} rotY={Math.PI / 2} len={len * 0.9} sink={sink} />)}
  </group>
);

// ---------------------------------------------------------------- horse and cart
/** rear 0..1: the horse rears - the body pitches up about the hind hips (hind legs stay planted, coming a little under the
 *  body), the forelegs fold with the hooves tucked to the chest (2026-12-12, 19_canton: rotating the whole horse read as a
 *  broken ramp) */
export type HorseP = {p: V3; rotY?: number; fat?: number; col?: string; mane?: string; walk?: number; saddle?: string | null; headUp?: number; rear?: number; blaze?: boolean; sock?: string; tack?: boolean;
  /** the skinned horse only: a named coat (overrides col, mane), cart or heavy draft build, cartoon or dark eyes */
  coat?: HorseCoat; build?: HorseBuild; eye?: HorseEye};
// horse proportions (m): barrel centre height, half-height and half-width grow with fat; the legs reach the ground
// (narrow enough that a rider's short legs, spread by `ride`, hang visibly outside the barrel when the horse faces the camera)
const H_BY = 0.78, H_HB = (fat: number) => 0.2 + 0.05 * fat, H_WB = (fat: number) => 0.13 + 0.03 * fat;
/** saddle top of a Horse (a rider astride sits with `ride` and p[1] = horseSeat(fat) - 0.47, at the horse's p) */
export const horseSeat = (fat = 1) => H_BY + H_HB(fat) + 0.05;
const CAPS = new THREE.CapsuleGeometry(1, 1.4, 8, 20);            // total length 3.4 along y
const TAPER = new THREE.CylinderGeometry(0.62, 1, 1, 18);         // narrower at the top (neck, upper legs, tail dock)
const HOOF = new THREE.CylinderGeometry(0.8, 1, 1, 14);
const RING = new THREE.TorusGeometry(1, 0.14, 8, 22);
/** one jointed leg hanging from its top (hip / shoulder): tapered upper leg, knee, darker cannon, hoof; a = swing (rad,
 *  + = forward), k = knee / hock bend (rad), len = top to ground */
const HorseLeg: React.FC<{p: V3; a: number; k: number; len: number; b: THREE.Material; sock: THREE.Material; hoof: THREE.Material}> = ({p, a, k, len, b, sock, hoof}) => {
  const u = len * 0.46, c = len - u - 0.07;
  return (<group position={p} rotation={[0, 0, a]}>
    <Piece m={b} g={TAPER} p={[0, -u / 2, 0]} s={[0.075, u, 0.07]} r={[Math.PI, 0, 0]} />
    <Piece m={b} g={SPH} p={[0, -u, 0]} s={[0.052, 0.058, 0.052]} />
    <group position={[0, -u, 0]} rotation={[0, 0, k]}>
      {/* the cannon tapers to the fetlock (a small bulge), then the pastern widens into the hoof: no peg legs */}
      <Piece m={sock} g={TAPER} p={[0, -c * 0.42, 0]} s={[0.044, c * 0.84, 0.042]} r={[Math.PI, 0, 0]} />
      <Piece m={sock} g={SPH} p={[0, -c * 0.86, 0]} s={[0.04, 0.045, 0.04]} />
      <group position={[0, -c, 0]} rotation={[0, 0, -(a + k)]}>
        <Piece m={hoof} g={HOOF} p={[0.012, -0.035, 0]} s={[0.06, 0.07, 0.054]} />
        <Piece m={solid('#5a4a44')} g={CYL} p={[0.008, 0.002, 0]} s={[0.05, 0.012, 0.046]} sh={false} />
      </group>
    </group>
  </group>);
};
/** a 3D cartoon horse facing local +x, withers ~1.05 m: a long barrel body with a deep chest and a round rump, four jointed
 *  legs with dark socks and hooves (they swing with `walk`, a phase in radians), a neck rising to a head with ears, eyes,
 *  a pale muzzle and a noseband, a mane down the neck, a forelock and a long tail. fat 1 = a cart horse, 1.3 = a merchant's
 *  over-fed horse. saddle (a cloth colour) adds a saddle cloth, a leather saddle, flaps and stirrups on both sides. The ink
 *  pass outlines every part like the rest of the kit. */
// colours: the look boosts saturated warm colours (a #5a2e24 chestnut rendered bright orange), so the coat is a low-saturation
// dark red-brown that the light lifts to chestnut
/** HORSE: 1 (the default) = the skinned horse of ./horse.tsx (2026-12-12); 0 = the first horse (capsules and spheres),
 *  kept for comparisons. coat / build / eye only reach the skinned horse. */
const HORSE = XV('horse', 1);
export const Horse: React.FC<HorseP> = (q) => {
  if (HORSE <= 0) return <HorseOld {...q} />;
  // the Sketchfab horse (horse_glb.tsx) when the story asks for it; its own texture, the coat only tints it
  if (HORSE_GLB) return <HorseGlb p={q.p} rotY={q.rotY} walk={q.walk} rear={q.rear} headUp={q.headUp} coat={q.coat ?? 'bay'} />;
  const k = q.coat ? HORSE_COATS[q.coat] : null;
  return <HorseFine {...q} {...(k ? {col: k.col, mane: k.mane, muzzle: k.muzzle, sock: q.sock ?? k.sock} : {})} />;
};
const HorseOld: React.FC<HorseP> = ({p, rotY = 0, fat = 1, col = '#32201d', mane = '#1e1412', walk = 0, saddle = null, headUp = 0, rear = 0, blaze = false, sock: sockCol = '#241a18', tack = true}) => {
  // the coat carries soft dapples (a multiply map), so a flank is not one flat colour (kit-docs 25 section 9)
  const b = SURF ? toon('hcoat' + col, {color: col, map: tiled(hide(), 2, 1)}) : solid(col), d = solid(mane), sock = solid(sockCol), hoof = solid('#1e1a1a'), muz = solid('#5a4038'), leather = shiny('#3a2420');
  const by = H_BY, hb = H_HB(fat), wb = H_WB(fat), top = by - hb * 0.35, th = 0.8 * rear;
  const legs: [number, number, number, boolean][] = [[0.4, 1, 0, true], [0.4, -1, Math.PI, true], [-0.42, 1, Math.PI, false], [-0.42, -1, 0, false]];
  const leg = ([x, s, ph, front]: [number, number, number, boolean], i: number) => { const sw = Math.sin(walk + ph) * 0.32 * (1 - rear);
    // reared: the forelegs fold forward-down in the world (body frame = world angle - pitch), the hind legs step under
    const a = front ? sw + rear * (0.55 - th + 0.15 * s) : 0.18 + sw + 0.22 * rear, k = front ? -Math.max(0, -sw) * 0.9 - 1.7 * rear : -0.42 - 0.18 * rear;
    return <HorseLeg key={i} p={[x, top, s * wb * 0.55]} a={a} k={k} len={top} b={b} sock={sock} hoof={hoof} />; };
  // where the bit ring sits in the body's frame (neck group, then head group), for the reins
  const a1 = -0.5 + headUp, a2 = a1 - 0.45, hx = 0.5 - 0.56 * Math.sin(a1) + 0.02 * Math.cos(a1), hy = by + hb * 0.45 + 0.56 * Math.cos(a1) + 0.02 * Math.sin(a1);
  const bit: [number, number] = [hx + 0.27 * Math.cos(a2) + 0.06 * Math.sin(a2), hy + 0.27 * Math.sin(a2) - 0.06 * Math.cos(a2)], wth: [number, number] = [0.16, by + hb + 0.02];
  const reinLen = Math.hypot(bit[0] - wth[0], bit[1] - wth[1]), reinA = Math.atan2(bit[1] - wth[1], bit[0] - wth[0]);
  return (<group position={p} rotation={[0, rotY, 0]} userData={ONE_HERO}>
    <GroundShade p={[0, 0, 0]} w={1.9} d={0.85} />
    {legs.filter((l) => !l[3]).map((l) => leg(l, legs.indexOf(l)))}
    <group position={[-0.42, top, 0]} rotation={[0, 0, th]}><group position={[0.42, -top, 0]}>
    {/* barrel, deep chest, round rump */}
    <Piece m={b} g={CAPS} p={[0, by, 0]} s={[hb, 1.12 / 3.4, wb]} r={[0, 0, Math.PI / 2]} />
    <Piece m={b} g={SPH} p={[0.4, by + 0.02, 0]} s={[0.24, hb * 1.04, wb * 0.98]} />
    <Piece m={b} g={SPH} p={[-0.42, by + 0.04, 0]} s={[0.26, hb * 1.06, wb * 1.06]} />
    {legs.filter((l) => l[3]).map((l) => leg(l, legs.indexOf(l)))}
    {/* the neck rises forward from the chest; the head hangs nose-down from its top */}
    <group position={[0.5, by + hb * 0.45, 0]} rotation={[0, 0, -0.5 + headUp]}>
      <Piece m={b} g={TAPER} p={[0, 0.26, 0]} s={[0.15, 0.56, 0.11]} />
      {[0.03, 0.12, 0.21, 0.3, 0.39, 0.47, 0.54].map((y, i) => <Piece key={i} m={d} g={SPH} p={[-0.1 + y * 0.06 - (i % 2) * 0.012, y, (i % 2 ? 0.012 : -0.012)]} s={[0.058 + (i % 3) * 0.008, 0.08, 0.04 + (i % 2) * 0.01]} r={[0, 0, 0.3 + (i % 2) * 0.25]} />)}
      <group position={[0.02, 0.56, 0]} rotation={[0, 0, -0.45]}>
        <Piece m={b} g={SPH} p={[0, 0, 0]} s={[0.14, 0.13, 0.11]} />
        <Piece m={b} g={SPH} p={[0.17, -0.01, 0]} s={[0.2, 0.1, 0.09]} />
        <Piece m={muz} g={SPH} p={[0.33, -0.015, 0]} s={[0.09, 0.095, 0.088]} />
        {[-1, 1].map((s) => <Piece key={'n' + s} m={solid('#2a1a16')} g={SPH} p={[0.39, 0.0, s * 0.05]} s={[0.018, 0.014, 0.012]} sh={false} />)}
        <Piece m={leather} g={RING} p={[0.27, -0.012, 0]} s={[0.098, 0.098, 0.098]} r={[0, Math.PI / 2, 0]} />
        {[-1, 1].map((s) => <group key={'e' + s}>
          <Piece m={solid('#fdf9f6')} g={SPH} p={[0.05, 0.045, s * 0.093]} s={[0.032, 0.03, 0.018]} sh={false} />
          <Piece m={solid('#141016')} g={SPH} p={[0.058, 0.045, s * 0.104]} s={[0.019, 0.022, 0.012]} sh={false} />
        </group>)}
        {[-1, 1].map((s) => <Piece key={'r' + s} m={b} g={CONE} p={[-0.07, 0.13, s * 0.055]} s={[0.035, 0.11, 0.028]} r={[s * 0.15, 0, 0.95 + 0.3]} />)}
        <Piece m={d} g={SPH} p={[-0.0, 0.12, 0]} s={[0.06, 0.04, 0.04]} r={[0, 0, 0.9]} />
        {blaze && <Piece m={solid('#efe6d8')} g={SPH} p={[0.19, 0.075, 0]} s={[0.15, 0.03, 0.032]} r={[0, 0, -0.08]} sh={false} />}
        {tack && <>
          {[-1, 1].map((s) => <Piece key={'ck' + s} m={leather} p={[0.12, -0.022, s * 0.1]} s={[0.3, 0.018, 0.008]} r={[0, 0, -0.04]} sh={false} />)}
          {[-1, 1].map((s) => <Piece key={'bt' + s} m={solid('#b8b4a8')} g={RING} p={[0.27, -0.06, s * 0.092]} s={[0.02, 0.02, 0.02]} sh={false} />)}
        </>}
      </group>
    </group>
    {/* the tail: a dock from the top of the rump, long hair hanging down and back */}
    <group position={[-0.64, by + hb * 0.55, 0]} rotation={[0, 0, -0.35 + 0.06 * Math.sin(walk * 0.5)]}>
      <Piece m={d} g={TAPER} p={[0, -0.09, 0]} s={[0.045, 0.2, 0.045]} r={[Math.PI, 0, 0]} />
      {/* three strands of different lengths, fanned a little */}
      {[[0, -0.4, 0, 0.06, 0.34, 0], [-0.015, -0.34, 0.03, 0.045, 0.27, 0.12], [-0.01, -0.36, -0.03, 0.045, 0.3, -0.12]].map(([x, y, z, rr, hh, lean], i) =>
        <Piece key={i} m={d} g={SPH} p={[x, y, z]} s={[rr * 1.15, hh, rr * 0.85]} r={[lean, 0, i ? 0.06 : 0]} />)}
      <Piece m={d} g={SPH} p={[-0.01, -0.68, 0]} s={[0.07, 0.1, 0.05]} />
    </group>
    {/* reins from the bit rings back to the withers */}
    {tack && !rear && [-1, 1].map((s) => <Piece key={'rn' + s} m={leather} g={CYL} p={[(bit[0] + wth[0]) / 2, (bit[1] + wth[1]) / 2, s * 0.085]} s={[0.007, reinLen, 0.007]} r={[0, 0, reinA - Math.PI / 2]} sh={false} />)}
    {saddle && <group>
      <Piece m={solid(saddle)} g={SPH} p={[-0.04, by + hb * 0.93, 0]} s={[0.3, 0.06, wb * 1.06]} />
      <Piece m={leather} g={SPH} p={[-0.04, by + hb + 0.025, 0]} s={[0.22, 0.045, wb * 0.82]} />
      <Piece m={leather} g={SPH} p={[0.15, by + hb + 0.04, 0]} s={[0.05, 0.05, wb * 0.5]} />
      <Piece m={leather} g={SPH} p={[-0.23, by + hb + 0.045, 0]} s={[0.05, 0.06, wb * 0.7]} />
      {[-1, 1].map((s) => <group key={s}>
        <Piece m={leather} p={[-0.02, by + hb * 0.5, s * wb * 0.93]} s={[0.22, 0.22, 0.016]} r={[s * 0.4, 0, 0]} />
        {/* stirrups hang where a rider's feet are (0.27 m under the saddle top) */}
        <Piece m={leather} p={[0.0, by + hb - 0.1, s * (wb + 0.025)]} s={[0.022, 0.2, 0.01]} />
        <Piece m={solid(IRON)} g={RING} p={[0.0, by + hb - 0.22, s * (wb + 0.03)]} s={[0.04, 0.035, 0.04]} />
      </group>)}
    </group>}
    </group></group>
  </group>);
};
export type CartP = {p: V3; rotY?: number; load?: 'stone' | 'none' | 'churns' | 'sacks'; roll?: number; spin?: number; dip?: number; col?: string; lift?: number};
const SHAFT = new THREE.CylinderGeometry(0.6, 1, 1, 10);
/** a two-wheeled tipping cart, shafts towards local +x (a Horse goes 1.05 m ahead of p); roll tips it sideways (rad),
 *  dip drops the near wheel (+z) into the ground by that many metres, spin turns the wheels. Three sizes (kit-docs 25
 *  section 9): a bed with flared plank sides and tapering shafts; iron tyres, hub caps, a tail board on chains, a load
 *  (stones, milk churns or sacks); plank seams and nail dots in the wood. One ink line round the whole cart. */
export const Cart: React.FC<CartP> = ({p, rotY = 0, load = 'stone', roll = 0, spin = 0, dip = 0, col = '#6e4e36', lift = 0}) => {
  const plank = useMemo(() => (SURF ? toon('gcart' + col, {map: tiled(boardsSoft(col, true), 1.5, 1)}) : solid(col)), [col]), w = plank, R = 0.38, iron = solid(IRON);
  const rocks = useMemo(() => Array.from({length: 14}, (_, i) => [((i * 37) % 9) / 9 - 0.5, ((i * 53) % 7) / 7, ((i * 71) % 5) / 5 - 0.5] as V3), []);
  const tilt = roll + Math.atan2(dip, 1.0);
  return (<group position={[p[0], p[1] - dip / 2, p[2]]} rotation={[tilt, rotY, 0]} userData={ONE_HERO}>
    <GroundShade p={[0, dip / 2, 0]} w={1.9} d={1.3} />
    {[-1, 1].map((s) => <group key={s} position={[0, R, s * 0.5]} rotation={[0, 0, -spin]}>
      <Piece m={solid(WOOD_D)} g={CYL} p={[0, 0, 0]} s={[R, 0.06, R]} r={[Math.PI / 2, 0, 0]} />
      <Piece m={iron} g={CYL} p={[0, 0, s * 0.01]} s={[R + 0.015, 0.05, R + 0.015]} r={[Math.PI / 2, 0, 0]} sh={false} />
      <Piece m={solid('#3a2a20')} g={CYL} p={[0, 0, s * 0.02]} s={[R * 0.84, 0.05, R * 0.84]} r={[Math.PI / 2, 0, 0]} sh={false} />
      {[0, 1, 2].map((k) => <Piece key={k} m={solid(WOOD)} p={[0, 0, s * 0.035]} s={[R * 1.85, 0.04, 0.03]} r={[0, 0, k * Math.PI / 3]} sh={false} />)}
      <Piece m={solid(WOOD)} g={CYL} p={[0, 0, s * 0.05]} s={[0.07, 0.07, 0.07]} r={[Math.PI / 2, 0, 0]} />
      <Piece m={iron} g={SPH} p={[0, 0, s * 0.09]} s={[0.035, 0.035, 0.02]} sh={false} />
    </group>)}
    <Piece m={iron} g={CYL} p={[0, R, 0]} s={[0.03, 1.1, 0.03]} r={[Math.PI / 2, 0, 0]} />
    <Piece m={w} p={[0, R + 0.24, 0]} s={[1.1, 0.06, 0.86]} />
    {/* sides flare outward; the front board is upright, the tail board hangs a little open on two chains */}
    {[-1, 1].map((s) => <Piece key={s} m={w} p={[0, R + 0.42, s * 0.455]} s={[1.1, 0.36, 0.045]} r={[s * 0.2, 0, 0]} />)}
    <Piece m={w} p={[0.53, R + 0.42, 0]} s={[0.05, 0.34, 0.9]} />
    <Piece m={w} p={[-0.56, R + 0.41, 0]} s={[0.045, 0.34, 0.9]} r={[0, 0, 0.16]} />
    {[-1, 1].map((s) => <Piece key={'ch' + s} m={iron} g={CYL} p={[-0.52, R + 0.52, s * 0.4]} s={[0.008, 0.18, 0.008]} r={[0, 0, 0.9]} sh={false} />)}
    {[-0.3, 0.3].map((x) => [-1, 1].map((s) => <Piece key={`st${x}${s}`} m={iron} p={[x, R + 0.42, s * 0.482]} s={[0.035, 0.36, 0.012]} r={[s * 0.2, 0, 0]} sh={false} />))}
    {/* the shafts hinge under the front board's lower edge: lift (rad) raises their tips with a rearing horse */}
    {[-1, 1].map((s) => <group key={'sh' + s} position={[0.56, R + 0.2, s * 0.32]} rotation={[0, 0, lift]}><Piece m={solid(WOOD)} g={SHAFT} p={[0.33, -0.017, 0]} s={[0.036, 1.32, 0.036]} r={[0, 0, Math.PI / 2 - 0.06]} />
      {/* a rounded tip, and the leather tug that holds the shaft to the harness */}
      <Piece m={solid(WOOD)} g={SPH} p={[0.989, -0.057, 0]} s={[0.036, 0.036, 0.036]} sh={false} />
      <Piece m={solid('#2a1c18')} g={CYL} p={[0.92, -0.052, 0]} s={[0.043, 0.05, 0.043]} r={[0, 0, Math.PI / 2 - 0.06]} sh={false} /></group>)}
    {load === 'stone' && rocks.map(([x, y, z], i) => <Piece key={i} m={solid(i % 3 ? '#9a968c' : '#b4ae9e')} g={SPH} p={[x * 0.85, R + 0.4 + y * 0.22, z * 0.66]} s={[0.15, 0.11, 0.13]} r={[i, i * 2, 0]} />)}
    {load === 'churns' && [[-0.25, -0.2], [0.18, -0.18], [-0.05, 0.2], [0.3, 0.22]].map(([x, z], i) => <group key={i} position={[x, R + 0.27, z]}>
      <Piece m={shiny('#a8aab0')} g={CYL} p={[0, 0.2, 0]} s={[0.13, 0.4, 0.13]} />
      <Piece m={shiny('#a8aab0')} g={CYL} p={[0, 0.45, 0]} s={[0.085, 0.12, 0.085]} />
      <Piece m={shiny('#8a8c94')} g={CYL} p={[0, 0.52, 0]} s={[0.1, 0.03, 0.1]} sh={false} />
    </group>)}
    {load === 'sacks' && [[-0.25, 0, 0.3], [0.2, -0.12, -0.4], [0.05, 0.2, 1.2], [-0.1, -0.05, 2.0]].map(([x, z, a], i) =>
      <Piece key={i} m={solid(i % 2 ? '#c8b890' : '#b8a67c')} g={SPH} p={[x, R + 0.4 + (i > 1 ? 0.2 : 0), z]} s={[0.3, 0.15, 0.2]} r={[0, a, 0]} />)}
  </group>);
};

// ---------------------------------------------------------------- road furniture
/** a turnpike: two posts across a road w wide (along local x), a white five-bar gate swinging open (0..1) from the left
 *  post, the keeper's stone booth behind the right post, and the toll board (tex, bw x bh m) on the booth's front */
export const TollGate: React.FC<{p: V3; rotY?: number; w?: number; open?: number; tex: THREE.Texture; bw?: number; bh?: number}> = ({p, rotY = 0, w = 3.2, open = 0, tex, bw = 0.9, bh = 0.6}) => {
  const face = useMemo(() => toon('gtoll' + tex.uuid, {map: tex}), [tex]), white = solid('#efe9da'), stone = useMemo(() => toon('gbooth', {map: tiled(stones('#a8a294'), 1.4, 1.4)}), []);
  const gw = w - 0.2;
  return (<group position={p} rotation={[0, rotY, 0]}>
    {[-1, 1].map((s) => <Piece key={s} m={white} p={[s * w / 2, 0.65, 0]} s={[0.14, 1.3, 0.14]} />)}
    <group position={[-w / 2 + 0.07, 0, 0]} rotation={[0, open * 1.4, 0]}>
      {[0.3, 0.5, 0.7, 0.9].map((y) => <Piece key={y} m={white} p={[gw / 2, y, 0]} s={[gw, 0.06, 0.04]} />)}
      <Piece m={white} p={[gw / 2, 0.6, 0]} s={[Math.hypot(gw, 0.6), 0.05, 0.035]} r={[0, 0, Math.atan2(0.6, gw)]} />
      <Piece m={white} p={[gw - 0.04, 0.6, 0]} s={[0.07, 0.75, 0.05]} />
    </group>
    <group position={[w / 2 + 1.0, 0, -0.6]}>
      <Piece m={stone} p={[0, 0.8, 0]} s={[1.3, 1.6, 1.2]} />
      {[-1, 1].map((s) => <Piece key={s} m={solid('#4a4e56')} p={[0, 1.78, s * 0.33]} s={[1.5, 0.05, 0.78]} r={[s * 0.55, 0, 0]} />)}
      <Piece m={solid(WOOD_D)} p={[-0.2, 0.62, 0.605]} s={[0.46, 1.1, 0.02]} />
      <Piece m={solid(WOOD)} p={[0.35, 1.2, 0.61]} s={[bw * 0.5 + 0.06, bh * 0.5 + 0.06, 0.03]} />
      <Piece m={face} g={PLANE} p={[0.35, 1.2, 0.628]} s={[bw * 0.5, bh * 0.5, 1]} sh={false} />
    </group>
  </group>);
};
/** a trestle table with a cloth over it (top at h, local x = length) */
export const Table: React.FC<{p: V3; rotY?: number; w?: number; d?: number; h?: number; cloth?: string}> = ({p, rotY = 0, w = 1.5, d = 0.75, h = 0.62, cloth = '#2f5a3a'}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Piece m={solid(WOOD)} p={[0, h - 0.02, 0]} s={[w, 0.04, d]} />
    <Piece m={solid(cloth)} p={[0, h - 0.12, 0]} s={[w + 0.04, 0.2, d + 0.04]} />
    {[-1, 1].map((s) => <Piece key={s} m={solid(WOOD_D)} p={[s * (w / 2 - 0.12), (h - 0.2) / 2, 0]} s={[0.06, h - 0.2, d * 0.8]} />)}
  </group>
);
/** a map sheet lying on a table top (p = its centre on the top); k 0..1 unrolls it */
export const MapSheet: React.FC<{p: V3; rotY?: number; w?: number; k?: number}> = ({p, rotY = 0, w = 0.66, k = 1}) => {
  const m = useMemo(() => toon('gmapsheet', {map: mapSheet(), side: THREE.DoubleSide}), []), ww = Math.max(0.03, w * k);
  return (<group position={[p[0], p[1] + 0.003, p[2]]} rotation={[0, rotY, 0]}>
    <Piece m={m} g={PLANE} p={[-(w - ww) / 2, 0, 0]} s={[ww, w / 1.5, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    {k < 1 && <Piece m={solid('#efe2bc')} g={CYL} p={[-(w - ww) / 2 + ww / 2, 0.02, 0]} s={[0.02, w / 1.5, 0.02]} r={[Math.PI / 2, 0, 0]} />}
  </group>);
};
/** a fiddle (violin) with its bow; p = the body centre, local x along the neck */
export const Fiddle: React.FC<{p: V3; rot?: V3; s?: number; bow?: boolean}> = ({p, rot = [0, 0, 0], s = 1, bow = true}) => (
  <group position={p} rotation={rot} scale={s}>
    <Piece m={shiny('#a8582a')} g={SPH} p={[-0.07, 0, 0]} s={[0.09, 0.075, 0.03]} />
    <Piece m={shiny('#a8582a')} g={SPH} p={[0.05, 0, 0]} s={[0.075, 0.06, 0.03]} />
    <Piece m={solid('#1e1a1c')} p={[0.2, 0, 0.01]} s={[0.24, 0.025, 0.02]} />
    <Piece m={solid('#1e1a1c')} g={SPH} p={[0.33, 0, 0.01]} s={[0.025, 0.02, 0.02]} />
    {bow && <Piece m={solid('#d8c8a0')} p={[0.0, -0.06, 0.04]} s={[0.5, 0.008, 0.008]} r={[0, 0, 0.35]} />}
  </group>
);
/** the fine red coat held up by its collar: p = the hand at the collar; the coat hangs below it facing local +z, a
 *  readable coat shape (shoulders, two sleeves, flared skirts, gold-edged front, brass buttons); 0.4 m tall at s 1.
 *  fold < 1 shortens it (0.6 = folded over an arm): it hangs COAT_LEN * s * fold below p. Keep p high enough that the
 *  bottom stays above the ground under it (a coat held at hand height dipped into a raised road, Blind Jack v1). */
export const COAT_LEN = 0.4;
export const Coat: React.FC<{p: V3; rot?: V3; col?: string; trim?: string; s?: number; fold?: number}> = ({p, rot = [0, 0, 0], col = '#c8302a', trim = '#e8c050', s = 1, fold = 1}) => {
  const c = solid(col), t = shiny(trim), d = solid('#6a1a18');
  return (<group position={p} rotation={rot} scale={[s, s * fold, s]}>
    <Piece m={d} p={[0, -0.015, 0]} s={[0.12, 0.04, 0.035]} />
    <Piece m={c} p={[0, -0.12, 0]} s={[0.24, 0.2, 0.03]} />
    <Piece m={c} p={[0, -0.3, 0]} s={[0.3, 0.18, 0.028]} />
    {[-1, 1].map((sx) => <Piece key={sx} m={c} p={[sx * 0.15, -0.15, -0.005]} s={[0.06, 0.24, 0.026]} r={[0, 0, sx * 0.18]} />)}
    {[-1, 1].map((sx) => <Piece key={'k' + sx} m={t} p={[sx * 0.172, -0.27, -0.005]} s={[0.065, 0.035, 0.03]} r={[0, 0, sx * 0.18]} sh={false} />)}
    <Piece m={t} p={[0, -0.21, 0.017]} s={[0.018, 0.38, 0.006]} sh={false} />
    {[-0.08, -0.14, -0.2].map((y) => [-1, 1].map((sx) => <Piece key={`${y}${sx}`} m={t} g={SPH} p={[sx * 0.04, y, 0.02]} s={[0.014, 0.014, 0.008]} sh={false} />))}
  </group>);
};
const UP = new THREE.Vector3(0, 1, 0);
/** a walking stick from the hand (a little above the grip) to its tip: a blind man's stick; move tip to tap it */
export const WalkingStick: React.FC<{hand: V3; tip: V3; col?: string}> = ({hand, tip, col = '#5a3a22'}) => {
  const top = new THREE.Vector3(hand[0], hand[1] + 0.06, hand[2]), d = new THREE.Vector3(tip[0], tip[1], tip[2]).sub(top), len = Math.max(0.1, d.length());
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
  const mid: V3 = [top.x + d.x / 2, top.y + d.y / 2, top.z + d.z / 2];
  return (<group>
    <Piece m={solid(col)} g={CYL} p={mid} s={[0.022, len, 0.022]} r={[e.x, e.y, e.z]} />
    <Piece m={solid(col)} g={SPH} p={[top.x, top.y, top.z]} s={[0.032, 0.032, 0.032]} />
  </group>);
};
/** a coin (a copper penny, or gold), flat or (stand) upright facing +z */
export const Coin: React.FC<{p: V3; rotY?: number; stand?: boolean; s?: number; col?: string}> = ({p, rotY = 0, stand = false, s = 1, col = '#c07a3a'}) => (
  <group position={p} rotation={stand ? [Math.PI / 2, 0, rotY] : [0, rotY, 0]} scale={s}>
    <Piece m={shiny(col)} g={CYL} p={[0, 0, 0]} s={[0.03, 0.006, 0.03]} />
  </group>
);
/** a depth post standing in the mud: a white board on a stake (tex = its painted marks); sunk metres hidden below the mud */
export const RulerPost: React.FC<{p: V3; rotY?: number; tex: THREE.Texture; h?: number; w?: number; sunk?: number}> = ({p, rotY = 0, tex, h = 1.2, w = 0.32, sunk = 0}) => {
  const face = useMemo(() => toon('gruler' + tex.uuid, {map: tex}), [tex]);
  return (<group position={[p[0], p[1] - sunk, p[2]]} rotation={[0, rotY, 0]}>
    <Piece m={solid(WOOD)} p={[0, h / 2, -0.03]} s={[w + 0.06, h + 0.04, 0.05]} />
    <Piece m={face} g={PLANE} p={[0, h / 2, 0.0]} s={[w, h, 1]} sh={false} />
  </group>);
};
/** early iron rails on sleepers along local x from p (len m), gauge 0.7 m */
export const Rails: React.FC<{p: V3; rotY?: number; len: number; gauge?: number}> = ({p, rotY = 0, len, gauge = 0.7}) => {
  const n = Math.max(2, Math.round(len / 0.45));
  return (<group position={p} rotation={[0, rotY, 0]}>
    {Array.from({length: n}, (_, i) => <Piece key={i} m={solid(WOOD_D)} p={[(i + 0.5) * len / n, 0.03, 0]} s={[0.12, 0.06, gauge + 0.4]} />)}
    {[-1, 1].map((s) => <Piece key={s} m={shiny('#5a5a62')} p={[len / 2, 0.09, s * gauge / 2]} s={[len, 0.06, 0.04]} />)}
  </group>);
};
/** a small early steam locomotive facing local +x: a green barrel boiler, a tall black chimney, two big red driving wheels,
 *  a footplate and a little water barrel tender; spin turns the wheels, puff 0..1 grows the smoke */
export const SteamEngine: React.FC<{p: V3; rotY?: number; spin?: number; puff?: number}> = ({p, rotY = 0, spin = 0, puff = 0}) => {
  const red = solid('#b8322a'), blk = solid('#1e1a1c');
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny('#3f6a4a')} g={CYL} p={[0.2, 0.78, 0]} s={[0.3, 1.2, 0.3]} r={GX} />
    {[-0.3, 0.2, 0.7].map((x) => <Piece key={x} m={shiny('#c9a24a')} g={CYL} p={[x, 0.78, 0]} s={[0.31, 0.04, 0.31]} r={GX} sh={false} />)}
    <Piece m={blk} g={CYL} p={[0.7, 1.45, 0]} s={[0.07, 1.0, 0.07]} />
    <Piece m={blk} g={CYL} p={[0.7, 1.97, 0]} s={[0.11, 0.08, 0.11]} />
    <Piece m={solid(WOOD_D)} p={[-0.65, 0.5, 0]} s={[0.6, 0.06, 0.8]} />
    {[[0.45, 0.42], [-0.45, 0.28]].map(([x, R]) => [-1, 1].map((s) => <group key={`${x}${s}`} position={[x, R, s * 0.4]} rotation={[0, 0, -spin]}>
      <Piece m={red} g={CYL} p={[0, 0, 0]} s={[R, 0.05, R]} r={[Math.PI / 2, 0, 0]} />
      {[0, 1, 2].map((k) => <Piece key={k} m={blk} p={[0, 0, s * 0.03]} s={[R * 1.8, 0.03, 0.02]} r={[0, 0, k * Math.PI / 3]} sh={false} />)}
    </group>))}
    <group position={[-1.35, 0, 0]}>
      <Piece m={solid(WOOD)} p={[0, 0.45, 0]} s={[0.8, 0.06, 0.8]} />
      <Piece m={solid('#6a4a2a')} g={CYL} p={[0, 0.78, 0]} s={[0.3, 0.6, 0.3]} r={GX} />
      {[-1, 1].map((s) => <Piece key={s} m={red} g={CYL} p={[0, 0.25, s * 0.4]} s={[0.25, 0.05, 0.25]} r={[Math.PI / 2, 0, 0]} />)}
    </group>
    {puff > 0 && [0, 1, 2].map((k) => <Piece key={'s' + k} m={lit('#f4f2ee', '#8a8a8a')} g={SPH} p={[0.7 - k * 0.3, 2.15 + k * 0.28 * puff, 0]} s={[0.16 + k * 0.06 * puff, 0.13 + k * 0.05 * puff, 0.16]} sh={false} />)}
  </group>);
};
/** a board on an easel facing +z (tex = the diagram; w x h metres, match its aspect), board centre at height y */
export const Easel: React.FC<{p: V3; rotY?: number; tex: THREE.Texture; w?: number; h?: number; y?: number}> = ({p, rotY = 0, tex, w = 1.2, h = 0.8, y = 1.15}) => {
  const face = useMemo(() => toon('geasel' + tex.uuid, {map: tex}), [tex]), wood = solid(WOOD);
  return (<group position={p} rotation={[0, rotY, 0]}>
    {/* the front legs stand at the board's side edges and lean back behind it (19_canton v2 review: legs at 0.32 w that
        leaned forward crossed the board face and hid its row numbers) */}
    {[-1, 1].map((s) => <Piece key={s} m={wood} p={[s * (w / 2 + 0.05), (y + h / 2) / 2, -0.06]} s={[0.05, y + h / 2 + 0.1, 0.05]} r={[-0.04, 0, -s * 0.04]} />)}
    <Piece m={wood} p={[0, (y + h / 2) / 2, -0.4]} s={[0.05, y + h / 2, 0.05]} r={[-0.35, 0, 0]} />
    <Piece m={wood} p={[0, y - h / 2 - 0.03, 0.02]} s={[w + 0.1, 0.05, 0.1]} />
    <Piece m={solid(WOOD_D)} p={[0, y, -0.01]} s={[w + 0.06, h + 0.06, 0.03]} />
    <Piece m={face} g={PLANE} p={[0, y, 0.008]} s={[w, h, 1]} sh={false} />
  </group>);
};

// ---------------------------------------------------------------- dressing
/** a heap of grey road stone (r = radius of the heap) */
export const StoneHeap: React.FC<{p: V3; r?: number; seed?: number}> = ({p, r = 0.7, seed = 1}) => {
  const rocks = useMemo(() => Array.from({length: 22}, (_, i) => { const a = (i * 2.4 + seed) % 6.283, d = ((i * 0.37 + seed * 0.1) % 1) * r; return [Math.cos(a) * d, (1 - d / r) * r * 0.55, Math.sin(a) * d] as V3; }), [r, seed]);
  return (<group position={p}>
    <Piece m={solid('#8a867c')} g={SPH} p={[0, 0, 0]} s={[r, r * 0.5, r * 0.8]} />
    {rocks.map((q, i) => <Piece key={i} m={solid(i % 3 ? '#9a968c' : '#b4ae9e')} g={SPH} p={q} s={[0.13, 0.1, 0.12]} r={[i, i, 0]} />)}
  </group>);
};
/** a dry stone field wall along local x (w long, h high) */
/** a dry-stone wall w long along x: the face painted stone by stone, an uneven top of capstones standing proud of it,
 *  a taller gate stone at each end (kit-docs 25 section 9; before, a box with a flat lid) */
export const DryStoneWall: React.FC<{p: V3; rotY?: number; w: number; h?: number}> = ({p, rotY = 0, w, h = 0.8}) => {
  // the Sketchfab stone wall (alpine/sketchfab.tsx) when the story asks for it; the flag is fixed per render
  if (SCENE_GLB) return <GlbStoneWall p={p} rotY={rotY} w={w} h={h} />;
  const m = useMemo(() => toon(`gwall${w}${h}${SURF}`, {map: tiled(SURF ? stonesSoft('#9a9484') : stones('#9a9484'), w / 1.5, h / 1.5)}), [w, h]);
  // cope stones: flat stones stood on edge along the top, each a different height and lean
  const caps = useMemo(() => { const n = Math.max(3, Math.round(w / 0.17)), out: [number, number, number, number][] = []; let q = w * 7.31 + h;
    const rnd = () => { q = (q * 9301 + 49297) % 233280; return q / 233280; };
    for (let i = 0; i < n; i++) out.push([-w / 2 + (i + 0.5) * w / n, 0.2 + rnd() * 0.12, (rnd() - 0.5) * 0.3, rnd()]); return out; }, [w, h]);
  if (!SURF) return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m} p={[0, h / 2, 0]} s={[w, h, 0.45]} />
    <Piece m={solid('#7e7a6e')} p={[0, h + 0.05, 0]} s={[w, 0.1, 0.3]} />
  </group>);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <GroundShade p={[0, 0, 0.1]} w={w + 0.5} d={1.0} a={0.7} />
    <Piece m={m} p={[0, h / 2, 0]} s={[w, h, 0.45]} />
    {caps.map(([x, ch, tl, cd], i) => <Piece key={i} m={solid(['#8a867a', '#a09a8c', '#948e80', '#7e7a6e'][Math.floor(cd * 4) % 4])} g={SPH} p={[x, h + ch * 0.3, (cd - 0.5) * 0.04]}
      s={[w / caps.length * 0.62, ch * 0.62, 0.2 + cd * 0.05]} r={[0, tl * 0.4, tl]} />)}
    {[-1, 1].map((s) => <Piece key={'gp' + s} m={solid('#908a7c')} p={[s * (w / 2 + 0.1), (h + 0.24) / 2, 0]} s={[0.26, h + 0.24, 0.5]} r={[0, 0, s * 0.03]} />)}
  </group>);
};
export const Gorse: React.FC<{p: V3; s?: number; bloom?: string}> = ({p, s = 1, bloom = '#d8b034'}) => (
  <group position={p} scale={s}>
    {[[0, 0.28, 0, 0.42], [0.25, 0.22, 0.1, 0.3], [-0.24, 0.2, -0.05, 0.3]].map(([x, y, z, r], i) =>
      <Piece key={i} m={solid(i ? '#4a5a2e' : '#3f5028')} g={SPH} p={[x, y, z]} s={[r, r * 0.75, r]} />)}
    {[[0.1, 0.55, 0.2], [-0.15, 0.42, 0.25], [0.3, 0.35, 0.2]].map(([x, y, z], i) => <Piece key={'b' + i} m={solid(bloom)} g={SPH} p={[x, y, z]} s={[0.05, 0.05, 0.05]} sh={false} />)}
  </group>
);
/** a wind-bent moor hawthorn (s = scale, 1 = ~2.2 m) */
export const MoorTree: React.FC<{p: V3; s?: number; rotY?: number}> = ({p, s = 1, rotY = 0}) => (
  <group position={p} scale={s} rotation={[0, rotY, 0]}>
    <Piece m={solid('#4a3626')} g={CYL} p={[0.2, 0.8, 0]} s={[0.08, 1.7, 0.08]} r={[0, 0, -0.32]} />
    {[[0.55, 1.7, 0, 0.6], [0.95, 1.5, 0.1, 0.42], [0.2, 1.55, -0.1, 0.4]].map(([x, y, z, r], i) =>
      <Piece key={i} m={solid(i % 2 ? '#56663a' : '#4a5a32')} g={SPH} p={[x, y, z]} s={[r, r * 0.5, r * 0.8]} />)}
  </group>
);
/** a soft glow (a lantern, the engine's firebox) */
export const Glow: React.FC<{p: V3; size?: number; col?: string}> = ({p, size = 0.8, col = '#ffd890'}) => <Sprite p={p} size={size} col={col} opacity={0.5} />;
