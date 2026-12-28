// 23 beats/cam: how a beat writes its camera (shared: do not edit from a beat, ask the lead). A beat exports TAKES (one
// Take per place) and PROPS (the boxes its keys aim at); takes.ts joins them all into one film with blurred whips.
import {K, type Props, type Setup, type Take} from '../../../engine/camera/takes_api';
import {PART_START, type Part} from '../look';
import type {V3} from '../world';
export {K};
export type {Props, Setup, Take};

/** the first whole frame of a part, as seconds: the `at` of the first key of a take that opens with the part */
export const opens = (p: Part): number => { const s = (PART_START.find(([n]) => n === p) ?? [p, 0])[1]; return (Math.ceil(s * 30 - 1e-6) + 0.01) / 30; };
/** a frame number as seconds */
export const fs = (f: number): number => f / 30;

/** A lens given outright: where it stands, the point it looks at, its field of view (degrees, vertical). The solver
 *  fits a prop's box into a size's rectangle, so the box is a thin post at the looked-at point, as tall as that rectangle
 *  is at that distance: the fit then stands the lens exactly at `lens`. */
export type Aim = {box: [V3, V3]; az: number; el: number; fov: number};
const FS_RECT: [number, number] = [-0.82, 0.72];   // camera.ts RECT_GROUP.FS, bottom and top (frame half heights)
const AIM_SY = -(FS_RECT[0] + FS_RECT[1]) / 2;     // the key's sy that centres that rectangle on the lens's axis
export const aim = (lens: V3, at: V3, fov: number): Aim => {
  const d: V3 = [lens[0] - at[0], lens[1] - at[1], lens[2] - at[2]], D = Math.hypot(...d), el = Math.asin(d[1] / D);
  const hy = D * Math.tan(fov * Math.PI / 360) * (FS_RECT[1] - FS_RECT[0]) / 2 / Math.cos(el);
  return {box: [at, [0.05, hy, 0.05]], az: Math.atan2(d[0], d[2]) * 180 / Math.PI, el: el * 180 / Math.PI, fov};
};
/** a beat's lenses by name. `beat` goes in front of each name, so two beats may both have a 'wide'.
 *    const C = lenses('hook', {wide: aim([11.6, 1.2, 7.3], [7.2, 1.3, 0.6], 84)});
 *    export const PROPS = C.props;
 *    keys: [C.key(opens('hook'), 'wide', {push: 1.04})]  */
export function lenses<N extends string>(beat: string, aims: Record<N, Aim>): {props: Props; key: (at: number, name: N, o?: Partial<Setup>) => Setup} {
  return {
    props: Object.fromEntries((Object.entries(aims) as [N, Aim][]).map(([n, a]) => [beat + '_' + n, a.box])),
    key: (at, name, o = {}) => K(at, `prop:${beat}_${name}`, 'FS', aims[name].az, aims[name].el, aims[name].fov, {sy: AIM_SY, arc: 0, dof: 1, ...o}),
  };
}

/** the join: every take after the first opens with a blurred whip of JOIN_N frames that hides its cut. The camera's cut
 *  frame is the 5th after the whip starts (camera.ts szUp(14) = 4), so the whip starts 5 frames before the take's first
 *  key and the first picture of the new place is exactly that key's frame. */
export const JOIN_N = 14, JOIN_UP = 4;
export const joinTakes = (all: Take[]): Take[] => [{name: all[0].name, hard: true, why: 'one take: moves inside a scene, a blurred whip across every change of place or time',
  keys: all.flatMap((t, i) => t.keys.map((k, n): Setup => (i > 0 && n === 0
    ? {...k, at: (Math.ceil(k.at * 30 - 0.02) - JOIN_UP - 1) / 30, move: 'whip', jump: k.jump ?? (i % 2 ? 1 : -1), lead: 0, dur: JOIN_N / 30} : k)))}];
