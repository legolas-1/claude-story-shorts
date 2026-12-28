// 23 beat stick (part stick): "The tide is going out. The water is too low now, and the steamer sticks in the sand."
// Keyed to voice take 5. The cause first, then the grounding, in two pictures.
//   pole  the race's depth pole again, close on its waterline. From "tide" the waterline slides down it from two feet to
//         one and leaves a wet band; her hull drags past behind it, slower and slower (world.ts dragX). After "out" the
//         lens draws back to show what that means: on "water" the pole's reading, 1 FT DEEP; on "too" her NEEDS 6 FT mark
//         is beside the pole and a red arrow runs from it down to the water.
//   bow   just before "steamer": off her bow, the captain on his foredeck above, her stem in the shallows below. She
//         creeps on and digs into the sand on "sticks" (world.ts steamerAt): spray and sand at her stem, the captain is
//         thrown along the foredeck onto the rail, his cap flies on without him and lands in the shallows, and the STUCK
//         tag lands as he does. From "in the sand" she heels slowly toward the land.
import React from 'react';
import type * as THREE from 'three';
import {T} from '../../../engine/core/clock';
import {DECK_L} from '../../../engine/kits/seaside/train';
import {bedAt, levelAt, onFront, steamerPoint, EBB_FT, FT, LANE_Z, STOP_X} from '../layout';
import {STEAMER} from '../steamer';
import {act, cl, inReach, ramp, riders, CAPTAIN, INVENTOR, type PersonO, type Put, type V3} from './kit';
import {aim, lenses, opens, type Take} from './cam';
import {HullMark, steady} from './race';
import {CurlyArrow, Puff, Splash, SPLASH_FRAMES, Tag} from './lib';
import {Floats, GullBuoy, MarkedPole, SandHeap} from './race_props';
import {FoamDisc, Ring} from './water';

const W = {tide: T('stick', 'tide'), water: T('stick', 'water'), too: T('stick', 'too'), low: T('stick', 'low'),
  steamer: T('stick', 'steamer'), sticks: T('stick', 'sticks'), sand: T('stick', 'sand')};
const F = (t: number) => Math.round(t * 30);
/** the bow picture's first frame: early enough for its whip to be over, and for her to be seen creeping on for a moment,
 *  before she digs in on "sticks" */
const F_BOW = F(W.steamer) - 6, BOW_AT = (F_BOW + 0.01) / 30;

// ---------------------------------------------------------------- picture 1: the pole
/** her painted mark's place ahead of amidships (race.tsx MARK), and where it comes to rest */
const MARK_AHEAD = 3.55, MARK_REST = STOP_X + MARK_AHEAD;
/** the pole stands clear of her paddle box, as in the miles. Her mark passes behind it and is whole, to its right, on
 *  "too"; it is still whole in the wide picture when that picture ends */
const POLE_X = MARK_REST - 2.95, POLE_Z = LANE_Z + STEAMER.boxHalf + 0.55;
const POLE: V3 = [POLE_X, bedAt(POLE_X, POLE_Z), POLE_Z];
/** the miles' pole: 11 ft, 6 (what she needs) in yellow */
const POLE_FT = 11, POLE_R = 0.13, SIX = POLE[1] + 6 * FT;
/** the sea as the picture opens (mile 3's two feet): the wet band hangs from there */
const SEA0 = levelAt(F(opens('stick')));
/** "TIDE GOING OUT" leaves just before the reading comes */
const TIDE_OFF = F(W.water) - 2;
/** the labels stand on the lens side of the pole */
const LABEL_Z = POLE_Z + 0.2;

/** the pole's wet length, from the old waterline down to the sea: a dark sleeve round it */
const WetBand: React.FC<{lvl: number}> = ({lvl}) => { const h = SEA0 - lvl;
  return h < 0.01 ? null : <mesh position={[POLE_X, lvl + h / 2, POLE_Z]}><cylinderGeometry args={[POLE_R * 1.03, POLE_R * 1.03, h, 18]} />
    <meshBasicMaterial color="#16303d" transparent opacity={0.42} depthWrite={false} /></mesh>; };

const PolePicture: React.FC<{f: number; cam: THREE.Vector3}> = ({f, cam}) => { const t = f / 30, lvl = levelAt(f), on: V3 = [POLE_X, lvl, POLE_Z], gapX = POLE_X + 0.3;
  return <>
    <MarkedPole p={POLE} ft={POLE_FT} r={POLE_R} />
    <WetBand lvl={lvl} />
    <FoamDisc p={on} r={0.5} k={0.9} /><Ring p={on} age={(t * 0.9) % 1.2} r0={0.2} r1={1.0} />
    <Floats a={[POLE_X - 1.2, lvl, POLE_Z + 2.4]} b={[POLE_X + 3, lvl, POLE_Z + 2.0]} t={t} />
    <GullBuoy p={[POLE_X + 0.85, lvl, POLE_Z + 2.3]} t={t} />
    {/* "tide": the words, and an arrow that grows as it follows the water down */}
    <Tag f={f} on={F(W.tide)} off={TIDE_OFF} p={[POLE_X + 0.85, SEA0 + 0.78, LABEL_Z]} text="TIDE GOING OUT" size={0.05} dy={0} />
    <CurlyArrow f={f} on={F(W.tide) + 2} off={TIDE_OFF} from={[POLE_X + 0.55, SEA0 + 0.56, LABEL_Z]} to={[POLE_X + 0.55, lvl + 0.1, LABEL_Z]} cam={cam} curl={0} r={0.03} />
    {/* "water": what the pole reads now. "too": from what she needs (the pole's yellow 6, her mark) down to what there is */}
    <Tag f={f} on={F(W.water)} p={[POLE_X + 1.0, lvl + 0.25, LABEL_Z]} text={`${EBB_FT} FT DEEP`} size={0.046} dy={0} />
    <CurlyArrow f={f} on={F(W.too)} from={[gapX, SIX - 0.15, LABEL_Z]} to={[gapX, lvl + 0.12, LABEL_Z]} cam={cam} curl={0} r={0.03} />
  </>; };

// ---------------------------------------------------------------- picture 2: the bow
/** where he stands and where the rail stops him, in her own frame [ahead, up, side] (the turn beat finds him at RAIL) */
const STAND: V3 = [5.2, STEAMER.deck, 0.9];
export const RAIL: V3 = [6.0, STEAMER.deck + 0.32, 0.95];
/** seconds of the throw, and the hit on the rail */
const THROW = 0.17, HIT = W.sticks + THROW;
/** where his hands take the rail (its top, read off the model's mesh), in her own frame: the card's R arm is the bow side */
export const HOLD: Record<'L' | 'R', V3> = {R: [6.45, 3.56, 1.0], L: [6.1, 3.56, 1.38]};
const captAt = (f: number): V3 => { const u = cl((f / 30 - W.sticks) / THROW) ** 1.3; return steamerPoint(f, STAND[0] + (RAIL[0] - STAND[0]) * u, STAND[1] + (RAIL[1] - STAND[1]) * u, STAND[2] + (RAIL[2] - STAND[2]) * u); };
/** the cap leaves his head just after she sticks: metres from the head, by seconds in the air */
const CAP_OFF = W.sticks + 0.07, CAP_V: V3 = [2.1, 1.3, 0.3], CAP_G = 9.5;
const HEAD_UP = 1.0;
const capSea = (): number => { const drop = captAt(Math.round(HIT * 30))[1] + HEAD_UP + 0.25 - levelAt(Math.round(HIT * 30)); return (CAP_V[1] + Math.sqrt(CAP_V[1] ** 2 + 2 * CAP_G * drop)) / CAP_G; };
const CAP_AIR = capSea();
/** the cap off his head at second t (undefined while he wears it): in the air, then afloat where it fell */
export const capD = (t: number): {d: V3; spin: number} | undefined => { const a = Math.min(t - CAP_OFF, CAP_AIR); if (a <= 0) return undefined;
  const bob = t - CAP_OFF > CAP_AIR ? 0.03 * Math.sin((t - CAP_OFF - CAP_AIR) * 3.5) : 0;
  return {d: [CAP_V[0] * a, CAP_V[1] * a - CAP_G * a * a / 2 + bob, CAP_V[2] * a], spin: 2 * Math.PI * cl(a / CAP_AIR)}; };

/** the tag hangs in the air beside his head, over the bow rail: a fixed place, so it does not heel with her */
const STUCK_AT: V3 = steamerPoint(Math.round(HIT * 30), 6.85, 4.25, 0.5);
const BowPicture: React.FC<{f: number}> = ({f}) => { const t = f / 30, fr = f - F(W.sticks), lvl = levelAt(f), bow = steamerPoint(f, 6.6, 0, 1.0);
  const head = captAt(Math.round((CAP_OFF + CAP_AIR) * 30)), cap: V3 = [head[0] + CAP_V[0] * CAP_AIR, lvl, head[2] + CAP_V[2] * CAP_AIR], wet = f - Math.ceil((CAP_OFF + CAP_AIR) * 30);
  return <>
    {fr >= 0 && fr <= SPLASH_FRAMES && <Splash p={[bow[0], lvl, bow[2]]} fr={fr} size={0.9} dir={[0.5, 0, 0.2]} />}
    <SandHeap p={[87.0, bedAt(87.0, -18.6), -18.5]} k={ramp(t, W.sticks - 0.03, W.sticks + 0.12) + 0.12 * Math.sin(Math.PI * ramp(t, W.sticks + 0.1, W.sticks + 0.35))} />
    {/* the sand she ploughs up, and the smoke that runs on over the bow */}
    <Puff p={[bow[0], lvl, bow[2]]} age={t - W.sticks} n={7} size={0.7} col="dust" dir={[0.6, 0.6, 0.2]} life={0.9} seed={5} />
    <Puff p={steamerPoint(f, 2.6, 5.0, 0)} age={t - W.sticks - 0.03} n={9} size={1.3} col="exhaust" dir={[1.2, 0.2, 0]} spread={1.2} life={1.2} seed={17} />
    {wet >= 0 && <><FoamDisc p={cap} r={0.4} k={0.8} /><Ring p={cap} age={wet / 30} r0={0.15} r1={0.9} /></>}
    {/* it lands with him on the rail: early enough to be read before the next picture */}
    <Tag f={f} on={F(HIT)} p={STUCK_AT} text="STUCK" size={0.06} dy={0} />
  </>; };

// ---------------------------------------------------------------- the people
export function people(f: number, put0: Put): void {
  const put = steady(put0), t = f / 30, p = captAt(f), hat = capD(t), t0 = opens('stick') - 1;
  // over the rail at the hit, back to a stoop as he takes hold of it
  const lean = 0.55 * ramp(t, W.sticks, HIT) * (1 - 0.65 * ramp(t, HIT + 0.05, HIT + 0.4));
  // he watches the water go down the pole; from the bow picture on he faces the lens
  const gaze: PersonO['gaze'] = f < F_BOW ? [POLE_X, levelAt(f), POLE_Z] : 'cam';
  const o: PersonO = {ride: true, calm: true, face: 0.75, leanAdd: lean, gaze, ...act(t, [[t0, 'hips', 'worried'], [W.low, 'worry', 'worried'], [W.sticks, 'heave', 'shock']]), ...(hat ? {hatOff: hat} : {})};
  const grab = t >= HIT ? {R: inReach(CAPTAIN, p, o, f, 'R', steamerPoint(f, ...HOLD.R)), L: inReach(CAPTAIN, p, o, f, 'L', steamerPoint(f, ...HOLD.L))} : undefined;
  put(CAPTAIN, 'oldman', p, {...o, ...(grab ? {grab} : {})});
  put(INVENTOR, 'youngman', onFront(f, 0.5, -DECK_L / 2 + 0.6), {ride: true, face: 0.7, ...act(t, [[t0, 'idle', 'neutral'], [W.sand, 'hips', 'smirk']])});
  riders(f, put, [[t0, 'idle', 'happy'], [W.sticks + 0.2, 'point', 'surprised']]);
}
export const marks = (f: number, cam: THREE.Vector3): React.ReactNode =>
  <><HullMark f={f} />{f < F_BOW ? <PolePicture f={f} cam={cam} /> : <BowPicture f={f} />}</>;

// ---------------------------------------------------------------- the camera
/** the lens draws back when "going out" has been said, and has landed on "water" */
const F_BACK = F(T('stick', 'out')) + 8, BACK_S = 0.6;
const C = lenses('stick', {
  // close on the waterline: a foot of fall is a sixth of the picture's height
  close: aim([POLE_X + 0.6, SEA0 + 0.53, POLE_Z + 2.7], [POLE_X + 0.6, SEA0 - 0.27, POLE_Z], 60),
  // the miles' lens from further off: the pole at the left, room for her mark beside it, the one-foot reading above the captions
  pole: aim([POLE_X + 1.15, SEA0 + 1.25, POLE_Z + 5.2], [POLE_X + 1.15, SEA0 + 0.1, POLE_Z], 60),
  // off her bow on the land side: the captain on his foredeck in the upper half, her stem in the shallows below him
  bow: aim([91.2, 1.3, -13.0], [86.3, -0.2, -19.2], 39),
});
export const PROPS = C.props;
/** the lens stands still while the water falls and while the ship stops; it moves once, to show the mark beside the pole */
export const TAKES: Take[] = [
  {name: 'stick', keys: [C.key(opens('stick'), 'close', {push: 1.0}), C.key(F_BACK / 30, 'pole', {move: 'dolly', lead: 0, dur: BACK_S, push: 1.0})]},
  {name: 'stick_bow', keys: [C.key(BOW_AT, 'bow', {push: 1.0})]},
];
