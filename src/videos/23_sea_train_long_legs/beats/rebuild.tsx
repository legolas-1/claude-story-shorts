// 23 beat rebuild (part rebuild): "He just bolts on longer legs."
//   bolt  the builder at the foot of the car's leg in the evening sun, his spanner on the nut: four clicks, sparks
//   ride  on "longer" the legs grow and the lens rides up beside them, sparks at the collars
//   sign  it stops beside the car's side, where the captain's sign now hangs, and creeps in on it
import React from 'react';
import type * as THREE from 'three';
import {T} from '../../../engine/core/clock';
import {RAIL_GAUGE} from '../../../engine/kits/seaside/shore';
import {FOOT_Z} from '../../../engine/kits/seaside/train';
import {beltOnCar, carAt, carPoint, groundAt} from '../layout';
import {act, inReach, yawTo, KIDS, INVENTOR, type PersonO, type Put, type V3} from './kit';
import {aim, lenses, opens, type Take} from './cam';
import {Puff, ScrapSign, Sparks, Spanner, spannerGrip} from './lib';
import {spannerAt, WORK_FACE, WORK_P, WorkSparks} from './nut';

const W = {just: T('rebuild', 'just'), bolts: T('rebuild', 'bolts'), longer: T('rebuild', 'longer'), legs: T('rebuild', 'legs')};
const F = (t: number) => Math.round(t * 30), HW = RAIL_GAUGE / 2, GROW = F(W.longer);
const CLICKS = [F(W.just), F(W.bolts), F(W.bolts) + 5, F(W.bolts) + 10];
/** the spanner on the nut (it stays on it: he holds it all through) */
export const spanAt = (f: number) => spannerAt(f, CLICKS);
const BOY: V3 = groundAt([-0.9, 0, -2.95]);

export function people(f: number, put: Put): void {
  const t = f / 30, s = spanAt(f), o: PersonO = {face: WORK_FACE - 0.35, ...act(t, [[W.bolts - 2, 'hips', 'neutral'], [W.longer, 'hips', 'smirk']])};
  put(INVENTOR, 'youngman', WORK_P, {...o, grab: {R: inReach(INVENTOR, WORK_P, o, f, 'R', spannerGrip(s.p, s.rot))}});
  put(KIDS[0], 'kid', BOY, {face: yawTo(BOY, WORK_P), ...act(t, [[W.bolts - 2, 'idle', 'happy'], [W.longer, 'cheer', 'grin']])});
}
export const marks = (f: number, _cam: THREE.Vector3): React.ReactNode => {
  const legs = carAt(f).legs;
  return <>
    <Spanner {...spanAt(f)} />
    <WorkSparks f={f} clicks={CLICKS} size={0.45} />
    {/* the new lengths lock home: sparks and a breath of dust at the collars under the car */}
    {[-1, 1].map((sz) => <Sparks key={sz} p={carPoint(f, HW - 0.2, legs * 0.62, sz * (FOOT_Z - 0.2))} age={(f - GROW - 3 - 2 * (sz + 1)) / 30} n={22} size={0.9} seed={51 + sz} />)}
    {[-1, 1].map((sz) => <Puff key={'p' + sz} p={carPoint(f, HW - 0.1, legs, sz * (FOOT_Z - 0.3))} age={(f - F(W.legs) - 6) / 30} n={6} size={0.35} life={0.6} seed={61 + sz} />)}
    {/* set.tsx hangs the sign on the car from "legs"; it is on its hook from this beat's first frame */}
    {f / 30 < W.legs && <ScrapSign {...beltOnCar(f)} />}
  </>;
};

const TOP = beltOnCar(F(W.legs) + 15).p;   // the legs are full length, and the race's car is not on yet
const C = lenses('rebuild', {
  bolt: aim([6.0, WORK_P[1] + 0.8, -7.9], [WORK_P[0] - 0.2, WORK_P[1] + 0.95, WORK_P[2] - 0.08], 44),
  belt: aim([TOP[0] + 4.6, TOP[1] - 1.6, TOP[2] + 2.3], [TOP[0], TOP[1] - 0.4, TOP[2] - 0.2], 48),
});
export const PROPS = C.props;
/** the lens rides up beside the growing legs and stops on the sign */
export const TAKES: Take[] = [{name: 'rebuild', keys: [C.key(opens('rebuild'), 'bolt', {push: 1.04, dof: 5}), C.key(W.longer - 5 / 30, 'belt', {move: 'dolly', lead: 0, dur: 1.0, push: 1.05, dof: 3})]}];
