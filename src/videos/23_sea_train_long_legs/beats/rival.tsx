// 23 beat rival (frames 378-651, part rival): "The other man is an old sea captain with the fastest steamer on the coast.
// He takes one look at the boy's train on legs and nearly drops his pipe. Trains don't swim, boy!" Two places.
// His own foredeck: big on "captain", then the lens pulls back over the water and the whole smoking steamer is there on
// "steamer". The beach: he stands with his pipe and turns his head to the sea on "takes one look"; the lens goes past him
// the way he looks and the car on its tall legs stands there, the builder showing it off, through "the boy's train on
// legs"; a whip back to him laughing, the pipe falls from his mouth on "drops", he has it again on "pipe", he jabs the
// stem at the train on "swim", the builder's flat face on "boy".
import React from 'react';
import type * as THREE from 'three';
import {T} from '../../../engine/core/clock';
import {Pipe} from '../../../engine/kits/seaside/props';
import {cardJoints, DIMS16, type CardJointsIn} from '../../../engine/chars_card/pose';
import {CAPT_L, groundAt, steamerPoint} from '../layout';
import {FUNNEL} from '../steamer';
import {act, add, body, cl, freeHand, inReach, lerp3, sm, yawTo, CAPTAIN, INVENTOR, type PersonO, type Put, type V3} from './kit';
import {aim, fs, lenses, opens, type Take} from './cam';
import {boothCast} from './stake';
import {CAP_FACE, PIPE_LEN, W as P, capLoopT, capNow, lensPipe, pipeAt, pipeSide, type PipeAt} from './rival_pipe';
import {Puff, SmokeTrail, Tag} from './lib';
import {SandLife} from './stake_props';

const W = {old: T('rival', 'old'), captain: T('rival', 'captain'), steamer: T('rival', 'steamer'), he: T('rival', 'He'), takes: T('rival', 'takes'),
  boys: T('rival', "boy's"), train: T('rival', 'train'), boy: T('rival', 'boy')};
const frameOf = (t: number) => Math.round(t * 30);
/** the beach's first frame: in the breath after "coast", so he is seen standing before "He takes one look" */
const BEACH_F = frameOf(W.he) - 8;
/** the lens stands before the train as "the boy's" begins; the picture is the captain's again in the breath before
 *  "drops" (a whip back: a move back past him would fill the frame with his face) */
const TRAIN_F = frameOf(W.boys) - 3, DROP_F = frameOf(P.drops) - 14;
/** while the lens is on the train he is out of the picture: there he goes from standing to laughing (rival_pipe.ts) */
const LAUGH_F = frameOf(W.train);

// ---------------------------------------------------------------- the beach
/** the lens on the captain: far enough back that it can go past him to the train without his face filling the frame */
const CAPT_LENS: V3 = [12.3, 1.08, 7.85];
/** before his look he stands three quarters to the lens, turned to its right: the side the sea and the train are on */
const CALM_FACE = 1.5;
/** he looks into the lens, then (the yaw his eyes go to) out to sea past his shoulder; the head goes 0.7 of the way */
const LOOK: [number, number] = [yawTo(CAPT_L, CAPT_LENS), 2.9], LOOK_D = 0.3, FAR = 10;
/** the head starts round just before "takes": the lens leaves him four frames after the word begins */
const LOOK_EARLY = 2 / 30;
const lookYaw = (t: number) => LOOK[0] + (LOOK[1] - LOOK[0]) * sm((t - W.takes + LOOK_EARLY) / LOOK_D);
/** the captain as he stands with his pipe before the laugh: only his head turns, on "takes one look" */
const calmO = (f: number): PersonO => { const t = f / 30, g = lookYaw(t);
  return {face: CALM_FACE, calm: true, gaze: [CAPT_L[0] + FAR * Math.sin(g), CAPT_L[1], CAPT_L[2] + FAR * Math.cos(g)], ...act(t, [[0, 'hips', 'smug'], [W.takes, 'hips', 'surprised']])}; };
/** the card's own measure of a head's turn off the lens (card.tsx): -1 to 1, + = toward the picture's right */
const headTurn = (face: number, gaze: number, toLens: number) => cl(Math.sin(face + 0.7 * (gaze - face) - toLens) * 1.25, -1, 1);
/** the pipe in his mouth as he stands there: it turns with his head */
const calmPipe = (f: number, cam: V3): PipeAt => {
  const J = cardJoints({card: CAPTAIN, p: CAPT_L, ...calmO(f)} as unknown as CardJointsIn, f, cam, DIMS16), toLens = yawTo(CAPT_L, cam);
  return lensPipe(J.head, toLens, headTurn(CALM_FACE, lookYaw(f / 30), toLens));
};
/** the captain at his beach place, on his drawn pose track (any beach frame before the storm) */
export function beachCaptain(f: number, put: Put): void {
  const t = f / 30;
  put(CAPTAIN, 'oldman', CAPT_L, {face: CAP_FACE, ...act(t, [[0, 'laugh', 'happy'], [P.drops, 'worry', 'surprised'], [P.pipe, 'laugh', 'happy'], [P.trains, 'jeer', 'grin'], [P.swim, 'jeer', 'happy']]),
    talk: t > P.trains - 0.05 && t < W.boy + 0.35, leanAdd: 0, track: capNow(capLoopT(t)).rig.key, gaze: 'cam'});
}
/** his pipe and its smoke, born where the bowl was at that moment; none while it falls (a moving bowl left a row of balls) */
export const BeachPipe: React.FC<{f: number; cam: THREE.Vector3}> = ({f, cam}) => {
  const t = f / 30, lens: V3 = [cam.x, cam.y, cam.z], at = (tb: number): PipeAt => (tb * 30 < LAUGH_F ? calmPipe(tb * 30, lens) : pipeAt(tb));
  const pipe = at(t), s = pipeSide(), drift: V3 = [s[0] * 0.14, 0, s[2] * 0.14];
  const bowl = (tb: number): V3 | null => { if (tb < 0 || (tb > P.drops - 0.1 && tb < P.pipe + 0.1)) return null; const q = at(tb).p; return [q[0], q[1] + 0.07, q[2]]; };
  return <>
    <Pipe p={pipe.p} rot={pipe.rot} t={t} smoke={false} stem={PIPE_LEN} />
    <SmokeTrail at={(tb) => (tb < P.drops ? bowl(tb) : null)} t={t} drift={drift} alpha={0.42 * (1 - cl((t - P.drops + 0.1) / 0.27))} />
    <SmokeTrail at={(tb) => (tb >= P.drops ? bowl(tb) : null)} t={t} drift={drift} />
  </>;
};
/** the builder down the beach between the captain and his train: small in the jab's picture, his face readable */
const BOY_AT: V3 = groundAt([6.1, 0, 0.6]), JAB: V3 = [12.12, 1.03, 7.53], BOY_FACE = yawTo(BOY_AT, JAB) - 0.25;
/** his open hand held up on the side the train's picture has his train on (his body's own frame, kit.ts body) */
const SHOW = {x: 0.42, y: 1.02, z: -0.05};
/** the picture goes back to the captain: the builder's hand sinks under the whip */
const SHOW_END = fs(DROP_F - 4);
/** proud beside his train: on "the boy's train" he holds a hand up to it */
const boyO = (f: number): PersonO => {
  const t = f / 30, o: PersonO = {face: BOY_FACE, ...act(t, [[0, 'hips', 'proud'], [P.swim, 'hips', 'neutral'], [W.boy - 0.1, 'idle', 'neutral']])};
  const k = sm((t - W.boys + 0.15) / 0.3) * (1 - sm((t - SHOW_END) / 0.3));
  if (k <= 0) return o;
  const out = inReach(INVENTOR, BOY_AT, o, f, 'R', body(BOY_AT, BOY_FACE, INVENTOR.scale ?? 1, SHOW.x, SHOW.y, SHOW.z));
  return {...o, grab: {R: lerp3(freeHand(INVENTOR, BOY_AT, o, f, 'R'), out, k)}};
};

// ---------------------------------------------------------------- his foredeck
const deckAt = (f: number): V3 => steamerPoint(f, 3.5, 2.59, 1.0);
const DECK_FACE = 2.65;   // toward the sea off her bow, a little to the east
/** he stands with his hands at his belt, lays one hand on his chest on "old", then on "captain" sweeps it out slowly over his ship
 *  and holds it there. Nothing loops. */
const deckO = (f: number): PersonO => ({face: DECK_FACE, ride: true, calm: true, leanAdd: -0.06 * sm((f / 30 - W.captain) / 0.6), ...act(f / 30, [[0, 'hips', 'smug'], [W.captain, 'hips', 'proud']])});
const deckHand = (f: number): V3 | null => {
  const t = f / 30, o = deckO(f), p = deckAt(f), s = CAPTAIN.scale ?? 1, chest = sm((t - W.old + 0.02) / 0.35);
  if (chest <= 0) return null;
  const k = sm((t - W.captain) / 0.6), at = (x: number, y: number, z: number) => inReach(CAPTAIN, p, o, f, 'L', body(p, DECK_FACE, s, x, y, z));
  const held = lerp3(freeHand(CAPTAIN, p, o, f, 'L'), at(-0.06, 0.68, 0.3), chest);
  // out and up in an arc ahead of him, not through his body
  return k <= 0 ? held : k < 0.5 ? lerp3(held, at(-0.45, 0.85, 0.35), 2 * k) : lerp3(at(-0.45, 0.85, 0.35), at(-0.7, 1.1, 0.02), 2 * k - 1);
};
/** the pipe in the corner of his mouth as he stands there (the same hold as on the beach, rival_pipe.ts) */
const deckPipe = (f: number): {p: V3; rot: V3} => {
  const p = deckAt(f), s = CAPTAIN.scale ?? 1, J = cardJoints({card: CAPTAIN, p, ...deckO(f)} as unknown as CardJointsIn, f, [p[0], 1, p[2] + 10], DIMS16);
  const out = body([0, 0, 0], DECK_FACE, 1, 0.94, 0, 0.35);
  return {p: add(J.at!(0.09, 1.02, 0.3), body([0, 0, 0], DECK_FACE, s, 0.28, -0.1, 0.105)), rot: [0, Math.atan2(out[2], -out[0]), 0.32]};
};

export function people(f: number, put: Put): void {
  if (f < BEACH_F) { const h = deckHand(f); put(CAPTAIN, 'oldman', deckAt(f), {...deckO(f), ...(h ? {grab: {L: h}} : {})}); return; }
  if (f < LAUGH_F) put(CAPTAIN, 'oldman', CAPT_L, calmO(f)); else beachCaptain(f, put);
  put(INVENTOR, 'youngman', BOY_AT, boyO(f));
  boothCast(f, put);
}
/** shells and starfish on the sand under the train's picture: flat things only, the lens stands a hand above the sand
 *  there and anything that stands up would cover the legs */
const BEACH_SAND: V3[] = [[8.6, 0, 1.8], [9.0, 0, 2.2], [8.5, 0, 2.3]];
const beachSand = <>{BEACH_SAND.map((p, i) => <SandLife key={i} p={p} seed={0.8 * i} />)}</>;
export const marks = (f: number, cam: THREE.Vector3): React.ReactNode => {
  const t = f / 30;
  if (f >= BEACH_F) return <><BeachPipe f={f} cam={cam} />{beachSand}</>;
  const q = deckPipe(f), fun = steamerPoint(f, ...FUNNEL), toot = t - W.steamer;
  return <>
    <Pipe p={q.p} rot={q.rot} t={t} smoke={false} stem={PIPE_LEN} />
    <SmokeTrail at={(tb) => { const b = deckPipe(tb * 30).p; return [b[0], b[1] + 0.07, b[2]]; }} t={t} drift={[0.14, 0, 0.05]} alpha={0.16} />
    {/* she blows off a big puff on her own word */}
    <Puff p={[fun[0], fun[1] + 0.3, fun[2]]} age={toot} n={14} size={1.5} col="steam" dir={[0.3, 1.5, 0]} spread={1.6} life={1.3} seed={23} alpha={0.9} />
    <Tag f={f} on={W.steamer * 30} p={[fun[0], fun[1] + 1.2, fun[2]]} text="FASTEST ON THE COAST" size={0.044} />
  </>;
};

const DECK: V3 = deckAt(frameOf(opens('rival')));
const C = lenses('rival', {
  // the captain on his foredeck from inside the bow's rail, two thirds of the frame's height, his bridge and funnel behind; above the
  // rail's height, so the pull-back passes over the rail and not through it
  deck: aim([DECK[0] - 0.36, DECK[1] + 1.5, DECK[2] - 2.95], [DECK[0], DECK[1] + 0.88, DECK[2]], 48),
  // the whole steamer from off her bow, the pier and the town behind her
  ship: aim([-8.5, 3.0, -53.5], [-22.3, 3.9, -31], 40),
  // the captain on the sand, about half the frame's height, the builder and the train's legs small behind him at the right
  capt: aim(CAPT_LENS, [CAPT_L[0], 0.66, CAPT_L[2]], 46),
  // past the captain, the way he looks: the builder at the left, his car on its tall legs in the sea, the whole of it
  train: aim([9.6, 0.6, 3.0], [-0.84, 1.94, -8.24], 64),
  // the captain at the left, the car on its legs in the sea behind him
  jab: aim(JAB, [7.25, 1.3, 2.95], 60),
});
export const PROPS = C.props;
/** her deck and the water off her; then the beach, where the lens goes past the captain the way he looks, to the train;
 *  then the captain again for his pipe (a blurred whip back to him), and the lens pulls wide for the jab */
export const TAKES: Take[] = [
  {name: 'rival', keys: [C.key(opens('rival'), 'deck', {push: 1.05, dof: 4, jump: 1}), C.key(W.steamer, 'ship', {move: 'dolly', dur: 0.7, lead: 0.6, push: 1.06})]},
  {name: 'rival_beach', keys: [C.key(fs(BEACH_F), 'capt', {push: 1.03, dof: 6, jump: -1}), C.key(fs(TRAIN_F), 'train', {move: 'dolly', dur: 0.6, lead: 0.6, push: 1, dof: 3})]},
  {name: 'rival_drop', keys: [C.key(fs(DROP_F), 'capt', {push: 1.03, dof: 6, jump: -1}), C.key(P.trains - 0.1, 'jab', {move: 'dolly', dur: 0.7, push: 1.05, dof: 4})]},
];
