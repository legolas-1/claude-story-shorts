// ENGINE core/beats: three-beat gestures (kit-docs 32, acting rule 1). Every gesture has three beats: a small
// move the other way (anticipation), the action (with a small overshoot), and a settle.
//
//   import {seq3} from '../../engine/core/beats';
//   P.push({who: DRIVER, p, ...seq3(lf, [[0, 'idle', 'neutral'], [w('hook', 'switches'), 'point', 'smug']])});
//
// seq3 takes the same marks as seq (rig.tsx) and marks the user `beat: true`; the rig's computePose then blends the
// old pose into the new one along beatCurve instead of a plain ease: it first moves ANTIC of the way back (away from
// the new pose), then past it by OVER, then settles. The blend starts BEAT_LEAD frames before the mark, so the action
// lands on the mark's word. The THREEBEAT gate (check/process.ts) fails a gesture that is not keyed this way.
import type {ActName, PersonP} from '../chars/rig';
import type {Expr} from '../chars/charparts';

export const BEAT_FRAMES = 18;     // the whole gesture: anticipation, action, settle
export const BEAT_LEAD = 4;        // frames of anticipation before the mark
export const ANTIC = 0.15;         // how far back the anticipation goes (share of the move)
export const OVER = 0.12;          // how far past the new pose the action goes before it settles
const A_END = 0.22, ACT_END = 0.55;   // where in the gesture the anticipation and the action end (share of BEAT_FRAMES)

const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (t: number) => { t = cl(t); return t * t * (3 - 2 * t); };

/** the blend weight along a three-beat gesture, u = 0..1 of BEAT_FRAMES: 0 -> -ANTIC -> 1 + OVER -> 1 */
export function beatCurve(u: number): number {
  u = cl(u);
  if (u < A_END) return -ANTIC * sm(u / A_END);
  if (u < ACT_END) return -ANTIC + (1 + OVER + ANTIC) * sm((u - A_END) / (ACT_END - A_END));
  return 1 + OVER - OVER * sm((u - ACT_END) / (1 - ACT_END));
}

/** seq3 for the card cast (chars_card, CARD v16): marks [frame, card act, expression] in the shot's frames; each change
 *  is a three-beat gesture whose action lands on its mark (the card blends from BEAT_LEAD frames before it, pose.ts) */
export function cseq3<A extends string, E extends string>(lf: number, list: [number, A, E?][]): {cact: A; expr?: E; cfrom?: {act: A; expr?: E}; lf: number; beat: true} {
  let i = 0; while (i + 1 < list.length && lf >= list[i + 1][0] - BEAT_LEAD) i++;
  const [a, cact, expr] = list[i], prev = i > 0 ? list[i - 1] : null;
  return {cact, expr, cfrom: prev ? {act: prev[1], expr: prev[2]} : undefined, lf: prev ? lf - a : 99, beat: true};
}

/** like seq (rig.tsx), with three-beat gestures: the user carries `beat: true` and the blend runs over BEAT_FRAMES,
 *  starting BEAT_LEAD frames before each mark after the first */
export function seq3(lf: number, list: [number, ActName, Expr?][]): Pick<PersonP, 'act' | 'expr' | 'from' | 'k' | 'lf' | 'beat'> {
  const marks = list.map(([a, act, expr], i) => [i === 0 ? a : a - BEAT_LEAD, act, expr] as [number, ActName, Expr?]);
  let i = 0; while (i + 1 < marks.length && marks[i + 1][0] <= lf) i++;
  const [a, act, expr] = marks[i], prev = i > 0 ? marks[i - 1] : null;
  return {act, expr, lf: lf - a, from: prev ? {act: prev[1], expr: prev[2]} : undefined, k: prev ? cl((lf - a) / BEAT_FRAMES) : 1, beat: true};
}
