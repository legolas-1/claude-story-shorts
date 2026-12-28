// 23 the builder's nut (beats storm and rebuild): the bolt on the outer face of the wheel truck at the car's rear leg on
// the east side, his place beside it, and the spanner that turns it in clicks.
import React from 'react';
import {RAIL_GAUGE} from '../../../engine/kits/seaside/shore';
import {FOOT_Z} from '../../../engine/kits/seaside/train';
import {carPoint, groundAt} from '../layout';
import {type V3} from './kit';
import {opens} from './cam';
import {Sparks} from './lib';

/** the truck's outer face stands 0.43 m out from the rail's middle */
const FACE_X = RAIL_GAUGE / 2 + 0.46, F_CALM = Math.round(opens('calm') * 30);
export const NUT_P: V3 = carPoint(F_CALM, FACE_X, 0.22, FOOT_Z + 0.12);
/** he stands at the truck's landward end, an arm and a handle from the nut, half turned to the lens in the east */
export const WORK_P: V3 = groundAt([2.6, 0, -5.9]);
export const WORK_FACE = 2.6;
const CLICK = 0.26, TURN_FRAMES = 2;
/** the spanner on the nut: it lies flat on the truck's face; each click turns it 15 degrees in 2 frames, then it is
 *  taken back slowly before the next one */
export function spannerAt(f: number, clicks: number[], rest = -0.95): {p: V3; rot: V3} {
  let a = 0;
  for (const c of clicks) { const d = f - c; if (d >= 0 && d < TURN_FRAMES) a = CLICK * (d + 1) / TURN_FRAMES; else if (d >= TURN_FRAMES) a = CLICK * Math.max(0, 1 - (d - TURN_FRAMES) / 4); }
  if (f >= clicks[clicks.length - 1] + TURN_FRAMES) a = CLICK;   // the last one stays home: tight
  return {p: NUT_P, rot: [rest - a, Math.PI / 2, 0]};
}
/** a small burst of sparks off the nut on every click */
export const WorkSparks: React.FC<{f: number; clicks: number[]; size?: number}> = ({f, clicks, size = 0.3}) => (<>
  {clicks.map((c, i) => <Sparks key={c} p={[NUT_P[0] + 0.05, NUT_P[1], NUT_P[2]]} age={(f - c - 1) / 30} n={12} size={size} seed={71 + i * 5} />)}</>);
