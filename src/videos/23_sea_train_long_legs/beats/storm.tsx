// 23 beat storm (parts calm, storm, wreck): "The builder says nothing. Six days before the race, a storm knocks his train
// flat in the surf, and the captain hangs a sign on it: 'For sale. Scrap iron.'"
//   calm   his flat face at the car's wheel, from low over the water's edge so the surf stays under the picture; the
//          captain jeers behind his back; on "nothing" he turns to his nut: three clicks
//   storm  from the water's edge west of the car, nothing between the lens and its legs: the builder in the rain, then the
//          lens backs off to the whole car; the roller comes in behind it, hits its legs on "knocks", it falls toward us,
//          flat on "flat"; the lens is still from before the hit until the whip out
//   wreck  the captain, up on a crate, hangs his sign over the wreck's leg on "hangs"; the lens goes in on the board by
//          "For sale" and creeps on through "scrap iron"; the builder under it has no face for it
import React from 'react';
import * as THREE from 'three';
import {T} from '../../../engine/core/clock';
import {Pipe, Squall} from '../../../engine/kits/seaside/props';
import {partAt} from '../look';
import {carPoint, groundAt, levelAt} from '../layout';
import {act, cl, sm, freeHand, inReach, letGo, yawTo, CAPTAIN, INVENTOR, type PersonO, type Put, type V3} from './kit';
import {aim, fs, lenses, opens, type Take} from './cam';
import {Ring} from './water';
import {Puff, ScrapSign, Spanner, spannerGrip, Splash, SPLASH_FRAMES} from './lib';
import {WORK_P, WORK_FACE, WorkSparks, spannerAt} from './nut';
import {Crate, FR, HOOK, LET_GO, onSign, Pall, signAt, SIGN_S, SIGN_YAW, TO_LENS2, TO_RIGHT, ToolBox, Wave} from './storm_props';

const W = {nothing: T('storm', 'nothing'), six: T('storm', 'Six')};
const F0 = Math.round(opens('calm') * 30), TURN = Math.round(W.nothing * 30);

const CALM_LENS: V3 = [5.75, levelAt(530) + 0.42, -7.15], CALM_AT: V3 = [WORK_P[0] - 0.1, WORK_P[1] + 1.36, WORK_P[2] - 0.05];
// ---------------------------------------------------------------- calm
/** three turns of the nut after he has turned his back, the last one just before the whip */
const CLICKS = [TURN + 10, TURN + 16, TURN + 22];
/** he looks at the lens, then turns back to the nut over 7 frames */
const LOOK_FACE = 1.62;
const calmFace = (f: number) => { const u = Math.min(1, Math.max(0, (f - TURN) / 7)); return LOOK_FACE + (WORK_FACE - LOOK_FACE) * u * u * (3 - 2 * u); };
/** the spanner in the quiet moment */
export const spanAt = (f: number) => spannerAt(f, CLICKS);
const JEER_P: V3 = groundAt([-1.2, 0, -3.5]), JEER_FACE = yawTo(JEER_P, WORK_P);

function calm(f: number, put: Put): void {
  const t = f / 30, s = spannerAt(f, CLICKS), o: PersonO = {face: calmFace(f), ...act(t, [[fs(F0) - 1, 'idle', 'neutral'], [W.nothing, 'hips', 'neutral']]), ...(f < TURN + 3 ? {gaze: 'cam' as const} : {})};
  put(INVENTOR, 'youngman', WORK_P, {...o, grab: {R: inReach(INVENTOR, WORK_P, o, f, 'R', spannerGrip(s.p, s.rot))}});
  put(CAPTAIN, 'oldman', JEER_P, jeer(f));
}
const jeer = (f: number): PersonO => ({face: JEER_FACE, ...act(f / 30, [[fs(F0) - 1, 'jeer', 'grin'], [W.nothing + 0.3, 'laugh', 'happy']])});

// ---------------------------------------------------------------- storm
/** on the wet sand right of the lens's line to the car; the hit sends him two steps back up toward us */
const HERO_S: V3 = groundAt([-16.2, 0, -3.15]), HERO_BACK: V3 = groundAt([-17.1, 0, -3.1]);
const backing = (f: number) => cl((f - FR.knocks - 2) / 14);
const heroS = (f: number): V3 => { const k = sm(backing(f)); return groundAt([HERO_S[0] + (HERO_BACK[0] - HERO_S[0]) * k, 0, HERO_S[2] + (HERO_BACK[2] - HERO_S[2]) * k]); };
const TO_LENS = FR.flat + 6;

function storm(f: number, put: Put): void {
  const t = f / 30, p = heroS(f), lens = yawTo(p, FALL_LENS), k = sm(cl((f - FR.knocks) / 5)), look = sm(cl((f - TO_LENS) / 7));
  // three quarters to us, turned to the car on our left; the hit turns him right round to it; once it is down he
  // brings his face back to the lens
  put(INVENTOR, 'youngman', p, {face: lens - (0.75 + 0.5 * k) * (1 - look),
    ...act(t, [[W.six - 2, 'idle', 'worried'], [fs(FR.knocks + 2), 'walk', 'surprised'], [fs(FR.knocks + 16), 'worry', 'surprised'], [fs(TO_LENS), 'idle', 'tired']])});
}

// ---------------------------------------------------------------- wreck
/** a place r metres right of the sign and n metres nearer the lens than it, on the ground */
const bySign = (r: number, n: number): V3 => { const q = signAt(HOOK + 60).p; return groundAt([q[0] + TO_RIGHT[0] * r + TO_LENS2[0] * n, 0, q[2] + TO_RIGHT[1] * r + TO_LENS2[1] * n]); };
const CRATE_H = 0.36, CRATE_P: V3 = bySign(-0.72, 0.13), CAPT_P: V3 = [CRATE_P[0], CRATE_P[1] + CRATE_H, CRATE_P[2]], HERO_W: V3 = bySign(0.2, 0.34);

function wreck(f: number, put: Put): void {
  const t = f / 30, o: PersonO = {face: SIGN_YAW + 0.5 - 0.42 * sm(cl((f - LET_GO) / 8)), ride: true, ...act(t, [[fs(FR.hangs) - 2, 'heave', 'smirk'], [fs(LET_GO - 1), 'hips', 'grin']]), ...(f > LET_GO + 4 ? {gaze: 'cam' as const} : {})};
  const hand = (side: 'L' | 'R', x: number, y: number) => letGo(t, fs(LET_GO), inReach(CAPTAIN, CAPT_P, o, f, side, onSign(f, x, y)), () => freeHand(CAPTAIN, CAPT_P, o, f, side));
  const L = hand('L', -0.31, -0.74), R = hand('R', -0.24, -0.74);
  put(CAPTAIN, 'oldman', CAPT_P, {...o, ...(L && R ? {grab: {L, R}} : {})});
  put(INVENTOR, 'youngman', HERO_W, {face: SIGN_YAW - 0.75 * (1 - sm(cl((f - LET_GO - 6) / 7))), ...act(t, [[fs(FR.hangs) - 2, 'idle', 'neutral']])});
}

export function people(f: number, put: Put): void { const p = partAt(f); (p === 'calm' ? calm : p === 'storm' ? storm : wreck)(f, put); }

// ---------------------------------------------------------------- marks
/** the captain's pipe in the hand he jeers with */
const JeerPipe: React.FC<{f: number}> = ({f}) => { const o = jeer(f), h = freeHand(CAPTAIN, JEER_P, o, f, 'R'); return <Pipe p={h} rot={[0, JEER_FACE, 0.4]} t={f / 30} smoke={false} />; };
/** the car falls into the surf: three crowns of water along its side, and rings running out */
const FallSplash: React.FC<{f: number}> = ({f}) => {
  const l = levelAt(f), d = f - FR.flat + 1, at = (y: number, z: number): V3 => { const q = carPoint(FR.flat + 8, 0, y, z); return [q[0], l, q[2]]; };
  return <>
    {[[7.2, 3.6, 0, 1.5, 7], [10.2, 1.5, 1, 1.7, 19], [6.4, -2.5, 2, 1.4, 31]].map(([y, z, late, s, seed]) => { const fr = d - late; return fr >= 0 && fr <= SPLASH_FRAMES ? <Splash key={seed} p={at(y, z)} fr={fr} size={s} dir={[-0.5, 0, 0.5]} seed={seed} /> : null; })}
    <Puff p={at(8.5, 2.5)} age={(d - 1) / 30} n={8} size={0.8} col="steam" dir={[-0.5, 1.2, 0.5]} spread={3} life={0.8} seed={41} alpha={0.45} />
    <Ring p={at(8, 1)} age={d / 30} r0={1.5} r1={8} life={1.4} />
  </>;
};
/** the wave breaks on the car's legs on "knocks" */
const HitSplash: React.FC<{f: number}> = ({f}) => { const fr = f - FR.knocks; return <>{[-2.6, 2.6].map((z, i) => { const q = carPoint(FR.knocks, 1.7, 0, z), k = fr - i; return k >= 0 && k <= SPLASH_FRAMES ? <Splash key={z} p={[q[0], levelAt(f) + 0.4, q[2]]} fr={k} size={i ? 1.5 : 1.7} dir={[-0.8, 0, 0.1]} seed={3 + i * 8} /> : null; })}</>; };
/** his bench at the water's edge: two fish crates in front of the lens with the tool box on them. They stand in front of
 *  the surf strips and of the weedy sleepers, so the lower part of the picture is plain work things */
const benchAt = (d: number, r: number): V3 => { const a = CALM_AT[0] - CALM_LENS[0], b = CALM_AT[2] - CALM_LENS[2], n = Math.hypot(a, b); return groundAt([CALM_LENS[0] + (a * d - b * r) / n, 0, CALM_LENS[2] + (b * d + a * r) / n]); };
const BENCH_TOP = levelAt(530) + 0.27, BENCH_YAW = Math.atan2(CALM_LENS[0] - CALM_AT[0], CALM_LENS[2] - CALM_AT[2]);
const Bench: React.FC = () => { const box = benchAt(2.12, 0.3); return <>
  {[-0.325, 0.325].map((r, i) => { const p = benchAt(2.15, r); return <Crate key={r} p={p} yaw={BENCH_YAW + (i ? 0.03 : -0.02)} h={BENCH_TOP - p[1]} />; })}
  <ToolBox p={[box[0], BENCH_TOP, box[2]]} yaw={BENCH_YAW + 0.15} />
</>; };

export const marks = (f: number, cam: THREE.Vector3): React.ReactNode => {
  const part = partAt(f);
  if (part === 'calm') return <><Bench /><Spanner {...spannerAt(f, CLICKS)} /><WorkSparks f={f} clicks={CLICKS} /><JeerPipe f={f} /></>;
  // the rain falls in a box seaward of the point it is given: that point is set ahead of this lens, which looks east
  if (part === 'storm') return <><Pall eye={FALL_LENS} at={FALL_AT} /><Squall t={f / 30} k={1} cam={new THREE.Vector3(cam.x + 10, cam.y, cam.z + 7)} /><Wave f={f} /><HitSplash f={f} /><FallSplash f={f} /></>;
  return <><Crate p={CRATE_P} yaw={SIGN_YAW + 0.12} h={CRATE_H} /><ScrapSign {...signAt(f)} s={SIGN_S} /></>;
};

// ---------------------------------------------------------------- the camera
const back = (l: V3, a: V3, k: number): V3 => a.map((v, i) => v + (l[i] - v) * k) as V3;
const FALL_LENS: V3 = [-22.2, 1.35, -2.2], FALL_AT: V3 = [-1.0, 0.75, -10.55];
/** on the line from the sign's board to the beach: d metres off, r to the right, the looked-at point's height y */
const BOARD: V3 = onSign(HOOK + 60, 0, -0.52);
const facing = (d: number, r: number, y: number, up: number, fov: number) => aim([BOARD[0] + TO_LENS2[0] * d + TO_RIGHT[0] * r, up, BOARD[2] + TO_LENS2[1] * d + TO_RIGHT[1] * r], [BOARD[0] + TO_RIGHT[0] * r, y, BOARD[2] + TO_RIGHT[1] * r], fov);
const C = lenses('storm', {
  calm: aim(CALM_LENS, CALM_AT, 44),
  hero: aim(back(FALL_LENS, HERO_S, 0.52), [-1.0, 2.5, -7.5], 57),
  fall: aim(FALL_LENS, FALL_AT, 59),
  hang: facing(4.9, -0.26, 0.22, 0.45, 50),
  read: facing(4.1, -0.24, 0.2, 0.32, 44),
});
export const PROPS = C.props;
/** the lens backs off to the whole car until 5 frames before the hit, then it is still: the fall moves, not the picture */
const LOCK = FR.knocks - 5, BACK = 30;
export const TAKES: Take[] = [
  {name: 'storm', keys: [C.key(opens('calm'), 'calm', {push: 1.02, dof: 7})]},
  {name: 'storm_squall', keys: [C.key(opens('storm'), 'hero', {push: 1.0, dof: 3}), C.key(fs(LOCK - BACK), 'fall', {move: 'dolly', lead: 0, dur: 1.0, push: 1.0, dof: 3})]},
  {name: 'storm_sign', keys: [C.key(opens('wreck'), 'hang', {push: 1.0, dof: 4}), C.key(fs(LET_GO + 2), 'read', {move: 'dolly', lead: 0, dur: 0.8, push: 1.04, dof: 3})]},
];
