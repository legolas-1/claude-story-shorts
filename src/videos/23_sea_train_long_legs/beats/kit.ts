// 23 beats/kit: the people helpers every beat uses (shared: do not edit from a beat, ask the lead). The cast, how a person
// is put on the stage, how acts are keyed on seconds, and how a hand holds a thing within the arm's reach.
import type {CardP, CardLook, CardAct} from '../../../engine/chars_card/card';
import type {Expr} from '../../../engine/chars_full/charparts';
import {cseq3} from '../../../engine/core/beats';
import {EASE5, easeShare} from '../../../engine/core/handoff';
import {cardJoints, DIMS16, type CardJointsIn} from '../../../engine/chars_card/pose';
import {INVENTOR, CAPTAIN as CAPTAIN_KIT, FISHERMEN, GENTS, LADIES, KIDS, OFFICIAL} from '../../../engine/kits/seaside/cast';
import {onDeck} from '../world';
import {RIDERS} from '../layout';
import {cl, sm, ramp, type V3} from '../world';
export {cl, sm, ramp, INVENTOR, FISHERMEN, GENTS, LADIES, KIDS, OFFICIAL};
export type {V3, CardP, CardLook, CardAct, Expr};

/** the captain as the kit draws him, with brass-yellow gold instead of a gold that read tangerine (the builder's cap is
 *  the only orange), a dark muted navy coat off the sea's blue, and an open mouth under a lifted moustache */
export const CAPTAIN: CardLook = {...CAPTAIN_KIT, coat: '#1e2842', trim: '#192238', buttonCol: '#c9b25a', epaulettes: '#c9b25a', hair: '#cfcdc7', mousLift: true, hatOffHair: 'swept', hatCol2: '#c8bb9c'};
/** plum instead of the kit's tan-orange dress */
export const LADY_PLUM: CardLook = {...LADIES[2], name: 'ladyQ', coat: '#7a4a78', pants: '#7a4a78'};
export const GENT_RED: CardLook = {...GENTS[1], name: 'gentQ', coat: '#7a2f3a', hatCol2: '#7a2f3a'};

/** a person's options: the card's own, and `ride` (they stand on a machine, not on the ground: the FLOOR gate skips them) */
export type PersonO = Partial<CardP> & {ride?: boolean};
/** put(look, who, p, o): who is the name the camera and the gates know them by. The camera takes the FIRST person of a
 *  name, so put a take's subject first, and keep the order of people the same all through a part */
export type Put = (look: CardLook, who: string, p: V3, o: PersonO) => void;
export type Mark = [number, CardAct, Expr];
/** the act and face at second t, from marks [second, act, face]; each act anticipates, moves and settles by itself */
export const act = (t: number, marks: Mark[]) => cseq3(Math.round(t * 30), marks.map(([s, a, e]): [number, CardAct, Expr] => [Math.round(s * 30), a, e]));

export const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** the turn that faces from a toward b */
export const yawTo = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);
/** a point in a person's own frame (x toward their +x side, the card's R arm; y up; z ahead; metres at their scale) */
export const body = (p: V3, face: number, s: number, x: number, y: number, z: number): V3 =>
  [p[0] + (x * Math.cos(face) + z * Math.sin(face)) * s, p[1] + y * s, p[2] + (-x * Math.sin(face) + z * Math.cos(face)) * s];
/** the reach a held point may have: the arm with its elbow a little bent, metres at scale 1 */
const HOLD_REACH = 0.44;
const joints = (look: CardLook, p: V3, o: PersonO, f: number) =>
  cardJoints({card: look, p, ...o, grab: undefined} as unknown as CardJointsIn, f, [p[0], 1, p[2] + 10], DIMS16);
/** a grab point pulled in along the line from the shoulder until the arm reaches it (a point further out stretches the arm) */
export const inReach = (look: CardLook, p: V3, o: PersonO, f: number, side: 'L' | 'R', target: V3): V3 => {
  const j = joints(look, p, o, f), sh = side === 'L' ? j.shL! : j.shR!, d = Math.hypot(target[0] - sh[0], target[1] - sh[1], target[2] - sh[2]), max = HOLD_REACH * (look.scale ?? 1);
  return d <= max ? target : lerp3(sh, target, max / d);
};
/** where the act alone would put a hand at frame f (no grab): the place a hand eases to as it lets go */
export const freeHand = (look: CardLook, p: V3, o: PersonO, f: number, side: 'L' | 'R'): V3 => { const j = joints(look, p, o, f); return side === 'L' ? j.hL : j.hR; };
/** a hand letting go at second t0: the held point until a frame before, then 5 eased frames to the free hand, then null */
export const letGo = (t: number, t0: number, held: V3, free: () => V3): V3 | null => {
  const x = (t - t0) * 30 + 1;
  return x <= 0 ? held : x >= EASE5.length ? null : lerp3(held, free(), easeShare(x, EASE5));
};
/** the three passengers on the car's upper deck */
export function riders(f: number, put: Put, marks: Mark[]): void {
  const looks: [CardLook, string][] = [[GENTS[2], 'teacher'], [FISHERMEN[0], 'man'], [LADIES[1], 'woman']], t = f / 30;
  RIDERS.forEach(([x, z], i) => put(looks[i][0], looks[i][1], onDeck(f, x, z), {face: 0.9 - i * 0.4, ride: true, ...act(t, marks.map(([s, a, e]): Mark => [s + 0.07 * i, a, e]))}));
}
