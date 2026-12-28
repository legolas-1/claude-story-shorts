// 23 set: the seaside kit's town at each part's light and tide, the car, the steamer, the ticket booth's solids
// (SetBefore: also the people layer's holdout, so keep it the same shape as the Blender set), and the marks drawn over
// the picture (SetMarks): the beat's own (beats/<beat>.tsx marks) and here only what belongs to the world on every
// frame: contact shade, foam at the car's legs, the steamer's smoke and wake, the lifebelt on the car's side, sea air.
import React from 'react';
import type * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {beatAt, seasideAt, type Stage} from './stage';
import {Seaside} from '../../engine/kits/seaside/town';
import {Meshy, SEASIDE_MODELS} from '../../engine/kits/seaside/meshy';
import {lam} from '../../engine/kits/seaside/paint';
import {KitPlacements} from '../../engine/kits/blenderset/placements';
import {useBlendLibrary, type BlendLibrary} from '../../engine/kits/preload';
import {GroundShade} from '../../engine/kits/shade';
import {FoamRoll, SmokeTrail} from '../../engine/fx/sz';
import {Motes} from '../../engine/fx/air';
import {T} from '../../engine/core/clock';
import {groundY, CLIFF_X, COAST_Z, RAIL_GAUGE, RAIL_SEC, RAIL_TOP, SHELF_Y} from '../../engine/kits/seaside/shore';
import {FOOT_Z} from '../../engine/kits/seaside/train';
import {PLACEMENTS} from './placements';
import {ShoreSolids} from './shore23';
import {RAIL_STACK, SANDBAR, bedAt, beltOnCar, carAt, carPoint, levelAt, partStart, steamerAt, steamerPoint, steamerRot, type V3} from './layout';
import {FUNNEL, STEAMER, STEAMER_BOX, STEAMER_DRAFT, STEAMER_FILE, STEAMER_READY, STEAMER_SCALE} from './steamer';
import {partAt, type Part} from './look';
import {FoamDisc, Ring} from './beats/water';
import {ScrapSign} from './beats/lib';
import {BELT_OFF} from './beats/payoff';

export const AUDIO: {voice: string | null; bed: string | null} = {voice: '23_sea_train_long_legs/voice.wav', bed: null};
/** the kit's Meshy models and the story's steamer, loaded before the first frame draws */
const MODELS = STEAMER_READY ? {...SEASIDE_MODELS, steamer: {file: STEAMER_FILE, pbr: {env: 0.9}}} : SEASIDE_MODELS;
export const useSetData = (): BlendLibrary => useBlendLibrary(MODELS);
type P = {d: BlendLibrary; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
const HW = RAIL_GAUGE / 2;

/** the paddle steamer (steamer.ts, world.ts steamerAt), or the plain stand-in while its file is missing */
const PaddleSteamer: React.FC<{f: number}> = ({f}) => {
  const s = steamerAt(f), rot = steamerRot(s), [ln, h, w, fr, fh] = STEAMER_BOX;
  if (STEAMER_READY) return <Meshy k="steamer" p={s.p} rotY={s.rotY} rot={rot} s={STEAMER_SCALE} />;
  return (<group position={s.p} rotation={[0, s.rotY, 0]}><group rotation={rot}>
    <mesh position={[0, h / 2, 0]} material={lam('steamerBox', {color: '#2b2d36'})} castShadow><boxGeometry args={[ln, h, w]} /></mesh>
    <mesh position={[0, h + fh / 2, 0]} material={lam('steamerFunnel', {color: '#b2342c'})} castShadow><cylinderGeometry args={[fr, fr, fh, 20]} /></mesh>
  </group></group>);
};

export const SetBefore: React.FC<P> = ({d, f, cam}) => (<>
  <Seaside st={seasideAt(f)} cam={cam} lib={d} libPieces={false}>
    {RAIL_STACK.map((m) => <Meshy key={m.id} k="rail" p={m.p} rotY={m.rotY} />)}
    <PaddleSteamer f={f} />
  </Seaside>
  {/* the sand carried on seaward of the shelf under the steamer's lane (world.ts SANDBAR; set.py builds the same box) */}
  <mesh position={SANDBAR.slice(0, 3) as V3} material={lam('sandbar23', {color: '#dcc083'})} receiveShadow><boxGeometry args={SANDBAR.slice(3) as V3} /></mesh>
  <KitPlacements items={PLACEMENTS} />
  <ShoreSolids />
</>);

/** the parts in which the steamer has jumped to a new place: no puff from before the jump is drawn after it */
const NEW_PLACE: Part[] = ['race', 'mile1', 'mile2', 'mile3'];
const JUMPS = NEW_PLACE.map(partStart);
/** her smoke, born at the funnel's mouth where it was then, thick or thin by steamerAt's `smoke`; and her wake */
const SteamerMarks: React.FC<{f: number}> = ({f}) => {
  const t = f / 30, s = steamerAt(f), since = Math.max(0, ...JUMPS.filter((j) => j <= t)), lvl = levelAt(f), way = Math.min(1, s.speed / 4);
  const mouth = (tb: number): V3 | null => (since > 0 && tb < since ? null : steamerPoint(tb * 30, ...FUNNEL));
  const side = (z: number, k: number): React.ReactNode => { const a = steamerPoint(f, 6.6, STEAMER_DRAFT, 0.4 * z), b = steamerPoint(f, -9, STEAMER_DRAFT, z * (STEAMER.hullHalf + 1.6));
    return <FoamRoll key={z} a={[a[0], lvl + 0.05, a[2]]} b={[b[0], lvl + 0.05, b[2]]} t={t} opacity={0.9 * way} n={22} r={0.42} seed={k} />; };
  return <>
    {s.smoke > 0.02 && <SmokeTrail at={mouth} t={t} every={0.12} life={2.4} rise={1.5} drift={[-0.5, 0, 0.15]} r0={0.42} r1={1.9} alpha={0.75 * s.smoke} seed={8} />}
    {way > 0.05 && [side(1, 31), side(-1, 37)]}
    {/* seated on the water or the sand (a hull with no shade under it floats over the picture) */}
    <GroundShade p={[s.p[0], Math.max(lvl, bedAt(s.p[0], s.p[2])) + 0.012, s.p[2]]} w={Math.abs(Math.cos(s.rotY)) > 0.5 ? 18 : 9} d={Math.abs(Math.cos(s.rotY)) > 0.5 ? 9 : 18} />
  </>;
};
/** the middles of the rails' stone-block sections: the beach's from the head down into the surf, the shelf's from the cliff */
const RAIL_ZS = Array.from({length: 11}, (_, i) => RAIL_SEC.head - RAIL_SEC.len * (i + 0.5));
const SHELF_XS = Array.from({length: 24}, (_, i) => CLIFF_X + 4 + RAIL_SEC.len * (i + 0.5));
/** the car on the sand and in the water: shade under its trucks, foam where the sea stands on its legs, shade under it
 *  as it lies on its side, shade under the dry rail blocks */
const CarContacts: React.FC<{f: number}> = ({f}) => {
  const t = f / 30, c = carAt(f), lvl = levelAt(f), part = partAt(f), lying = Math.abs(c.tip ?? 0) > 0.5, upright = Math.abs(c.tip ?? 0) < 0.08, rough = part === 'storm' || part === 'wreck';
  const feet = [0, 1, 2, 3].map((i): [number, number] => [i % 2 ? 1 : -1, i < 2 ? -1 : 1]);
  return <>
    {upright && feet.map(([sx, sz], i) => { const q = carPoint(f, sx * HW, 0, sz * FOOT_Z), bed = bedAt(q[0], q[2]), wet = lvl > bed, sunk = wet && !c.coast;
      // on the beach the shade lies on the seabed under the see-through shallows, wider and stronger there
      return <GroundShade key={'ts' + i} p={[q[0], (c.coast ? Math.max(lvl, bed) : bed) + 0.01, q[2]]} w={sunk ? 3.8 : wet ? 3.2 : 2.3} d={sunk ? 4.6 : wet ? 4.0 : 3.0} {...(sunk ? {a: 1} : {})} />; })}
    {upright && feet.map(([sx, sz], i) => { const lo = carPoint(f, sx * HW, 0.66, sz * FOOT_Z), hi = carPoint(f, sx * (HW - 0.25), c.legs, sz * (FOOT_Z - 0.3)), k = (lvl - lo[1]) / (hi[1] - lo[1]);
      if (k < 0.02 || k > 0.98) return null;
      const q: V3 = [lo[0] + (hi[0] - lo[0]) * k, lvl, lo[2] + (hi[2] - lo[2]) * k];
      return <group key={'lf' + i}><FoamDisc p={q} r={0.75 * (1 + 0.12 * Math.sin(t * 2.2 + i * 1.7))} k={1} /><Ring p={q} age={(t * 0.9 + i * 0.27) % 1.3} r0={0.3} r1={1.4} life={1.3} /></group>; })}
    {lying && (() => { const b = carPoint(f, 0, c.legs + 1.5, 0); return <GroundShade p={[b[0], Math.max(lvl, groundY(b[2])) + 0.01, b[2]]} w={7.5} d={9.5} />; })()}
    {(!c.coast || part === 'wade') && RAIL_ZS.filter((z) => lvl < groundY(z) + (rough ? 0 : RAIL_TOP + 0.05)).flatMap((z) => [-1, 1].map((sx) => <GroundShade key={'rs' + sx + z} p={[sx * HW, Math.max(lvl, groundY(z)), z]} w={2.4} d={RAIL_SEC.len * 1.15} />))}
    {c.coast && lvl < SHELF_Y + RAIL_TOP && SHELF_XS.flatMap((x) => [-1, 1].map((sz) => <GroundShade key={'cr' + sz + x} p={[x, Math.max(lvl, SHELF_Y) + 0.012, COAST_Z + sz * HW]} w={RAIL_SEC.len * 1.15} d={2.4} />))}
  </>;
};
/** the lifebelt hangs on the car's side from "legs" (rebuild) until the builder takes it off its hook (payoff) */
const BELT_ON = T('rebuild', 'legs');

/** the marks that belong to the world, whatever the beat */
export const WorldMarks: React.FC<{f: number}> = ({f}) => (<>
  <CarContacts f={f} />
  <SteamerMarks f={f} />
  {f / 30 >= BELT_ON && f / 30 < BELT_OFF && <ScrapSign {...beltOnCar(f)} />}
</>);
export const SetMarks: React.FC<{f: number; cam: THREE.Vector3}> = ({f, cam}) => (<>
  <WorldMarks f={f} />
  <Motes f={f} n={22} near={0.9} far={5} opacity={0.6} seed={23} />
  {beatAt(f).marks(f, cam)}
</>);
export const SetAfter: React.FC<P> = ({f, cam}) => <SetMarks f={f} cam={cam} />;
