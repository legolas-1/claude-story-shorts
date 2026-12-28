// 23 beat stake (frames 154-377, part stake): "Only one ride can sell tickets on this beach, and two men want the ticket
// booth. So the town sets a race: first to the next bay keeps it." Three pictures, in the order the voice gives its reasons.
// FACE: the train on its legs and the steamer both stand in the sea, their two owners before them, the one booth at the
// right; both point at it on "one ride", the ticket changes hands on "tickets". TWO: the same booth from the beach, the
// builder at one end of its counter and the captain at the other, a hand each on it; each lays his free hand on his own
// chest on "want", the clerk between them looks from one to the other. COAST: the same two chest to chest, the coast
// behind them; THE RACE on "race", the builder points along the coast to the headland on "next bay", and the prize sign
// pops over the booth on "keeps".
// The booth's own people (boothCast) and its frame of reference (boothPt) live here; hook and rival import them.
import React from 'react';
import type * as THREE from 'three';
import {T} from '../../../engine/core/clock';
import {groundY} from '../../../engine/kits/seaside/shore';
import {signMat} from '../../../engine/kits/seaside/paint';
import {BOOTH_AT} from '../shore23';
import {groundAt} from '../layout';
import {act, body, cl, freeHand, inReach, lerp3, sm, yawTo, GENTS, KIDS, CAPTAIN, INVENTOR, LADY_PLUM, GENT_RED, type CardLook, type Mark, type PersonO, type Put, type V3} from './kit';
import {aim, fs, lenses, opens, type Take} from './cam';
import {BeachBall, BucketAndSpade, Crab, SandLife} from './stake_props';
import {CurlyArrow, Tag} from './lib';

const W = {one: T('stake', 'one'), ride: T('stake', 'ride'), tickets: T('stake', 'tickets'), men: T('stake', 'men'), want: T('stake', 'want'),
  booth: T('stake', 'booth'), race: T('stake', 'race'), next: T('stake', 'next'), bay: T('stake', 'bay'), keeps: T('stake', 'keeps'), first: T('stake', 'First')};
const frameOf = (t: number) => Math.round(t * 30);
/** a new picture lands this many frames before its phrase: in the breath, never inside a word */
const BREATH = 4;
/** the first frame of the second picture (before "and two men") and of the third (before "So the town") */
const TWO_F = frameOf(T('stake', 'and')) - BREATH, COAST_F = frameOf(T('stake', 'So')) - BREATH;
/** a point of the booth's own frame (x along the counter, y up from the sand under its middle, +z its front) */
export const boothPt = (lx: number, y: number, lz: number): V3 => { const c = Math.cos(BOOTH_AT.yaw), s = Math.sin(BOOTH_AT.yaw);
  return [BOOTH_AT.x + lx * c + lz * s, groundY(BOOTH_AT.z) + y, BOOTH_AT.z - lx * s + lz * c]; };
/** the queue: three people 0.6 m apart in a line up the beach from the counter, bent 0.13 rad east so the last of them
 *  stays inside the beach lenses' frame */
const STEP = 0.6, BEND = 0.13;
const queueAt = (i: number): V3 => { const q = boothPt(0, 0, 0.95), a = BOOTH_AT.yaw + BEND; return groundAt([q[0] + Math.sin(a) * STEP * i, 0, q[2] + Math.cos(a) * STEP * i]); };
const QUEUE: [CardLook, string][] = [[LADY_PLUM, 'baker'], [KIDS[1], 'kid'], [GENT_RED, 'man']];
/** they stand in profile to the lenses, the lady at the counter turned further to it (straight at it they show their backs) */
const queueFace = (i: number, west = false) => BOOTH_AT.yaw + (west ? -1 : 1) * (i ? 1.8 + 0.1 * (i % 2) : 2.1);
const CLERK: V3 = groundAt([boothPt(0, 0, -0.15)[0], 0, boothPt(0, 0, -0.15)[2]]), MEET: V3 = boothPt(0.05, 0.94, 0.4);   // the clerk's place; where the two hands meet
/** the ticket changes hands at this second */
const HAND_T = W.tickets + 0.2;
const reachOut = (t: number) => sm((t - HAND_T + 0.55) / 0.5), reachBack = (t: number) => sm((t - HAND_T - 0.1) / 0.5);
const clerk = (f: number): {o: PersonO; hand: V3} => {
  const t = f / 30, k = reachOut(t) * (1 - reachBack(t)), o: PersonO = {face: BOOTH_AT.yaw + 0.1, ...act(t, [[0, 'idle', 'happy'], [HAND_T + 0.7, 'talk', 'happy']]), leanAdd: 0.36 * k};
  return {o, hand: inReach(GENTS[0], CLERK, o, f, 'R', lerp3(boothPt(0.22, 0.9, 0.12), MEET, k))};
};
const customer = (f: number, west: boolean): {o: PersonO; hand: V3} => {
  const t = f / 30, L = LADY_PLUM, p = queueAt(0), face = queueFace(0, west), s = L.scale ?? 1, o: PersonO = {face, ...act(t, [[0, 'idle', 'happy'], [HAND_T + 0.35, 'idle', 'grin']])};
  const rest = body(p, face, s, 0.2, 0.92, 0.2), up = body(p, face, s, 0.3, 1.3, 0.14);
  return {o, hand: inReach(L, p, o, f, 'R', t < HAND_T + 0.1 ? lerp3(rest, MEET, reachOut(t)) : lerp3(MEET, up, reachBack(t)))};
};
/** the ticket passes from the one hand to the other over four frames (their reaches end 6 cm apart) */
const ticketAt = (f: number, west: boolean): V3 => { const k = sm((f / 30 - HAND_T + 2 / 30) / (4 / 30)); return k <= 0 ? clerk(f).hand : k >= 1 ? customer(f, west).hand : lerp3(clerk(f).hand, customer(f, west).hand, k); };
/** the booth's clerk and queue, the same on every beach frame before the storm. west: turned to the lenses on the booth's
 *  west side (this beat); else to the ones east of it (hook, rival) */
export function boothCast(f: number, put: Put, west = false): void {
  const t = f / 30, c = clerk(f), a = customer(f, west);
  put(GENTS[0], 'clerk', CLERK, {...c.o, calm: true, grab: {R: c.hand}});
  put(QUEUE[0][0], QUEUE[0][1], queueAt(0), {...a.o, calm: true, grab: {R: a.hand}});
  for (const i of [1, 2]) put(QUEUE[i][0], QUEUE[i][1], queueAt(i), {face: queueFace(i, west), calm: true, ...act(t, [[0, 'idle', 'happy'], [T('hook', 'sea') + 0.1 * i, 'cheer', 'grin'], [T('hook', 'sea') + 1.1 + 0.1 * i, 'idle', 'grin'], [W.one, 'idle', 'happy'], [W.keeps + 0.1 * i, 'talk', 'happy']])});
}
export const Ticket: React.FC<{f: number; west?: boolean}> = ({f, west = false}) => (<group position={ticketAt(f, west)} rotation={[0, 0.2, 0.4]} userData={{inkHero: true}}>
  <mesh position={[0, 0.05, 0]} material={signMat('ticket23', ['TICKET'], '#f6ecd0', '#b2342c', 128, 64)}><boxGeometry args={[0.13, 0.065, 0.004]} /></mesh></group>);

const TURN = 8 / 30;
const turnAt = (t: number, at: number, d = TURN) => sm((t - at + d / 2) / d);

// ---------------------------------------------------------------- FACE: the two owners before their machines
/** as the lens sees them: the captain at the left under his steamer, the builder right of him under his train */
const B1: V3 = groundAt([9.74, 0, 3.67]), C1: V3 = groundAt([9.04, 0, 4.22]), C1_FROM: V3 = groundAt([8.75, 0, 5.75]);
/** the captain walks in from the left and stands by "ride" */
const WALK: [number, number] = [opens('stake') - 0.1, W.ride + 0.05];
/** turned to the booth, as far round as still shows a face to the lens */
const SEE_BOOTH = 2.55;
/** an arm out at the booth from second `on`, held until the picture changes */
const pointAt = (look: CardLook, p: V3, o: PersonO, f: number, on: number): PersonO => {
  const k = sm((f / 30 - on + 0.1) / 0.3);
  if (k <= 0) return o;
  const out = inReach(look, p, o, f, 'R', [p[0] + 0.62, p[1] + 1.12, p[2] - 0.8]);
  return {...o, grab: {R: lerp3(freeHand(look, p, o, f, 'R'), out, k)}};
};
function faceCast(f: number, put: Put): void {
  const t = f / 30, u = cl((t - WALK[0]) / (WALK[1] - WALK[0])), c = u < 1 ? groundAt([C1_FROM[0] + (C1[0] - C1_FROM[0]) * u, 0, C1_FROM[2] + (C1[2] - C1_FROM[2]) * u]) : C1;
  const bo: PersonO = {face: SEE_BOOTH, calm: true, ...act(t, [[0, 'hips', 'happy'], [W.one, 'point', 'happy']])};
  const co: PersonO = {face: SEE_BOOTH, calm: true, ...act(t, [[0, 'walk', 'smug'], [WALK[1], 'point', 'smug']])};
  put(INVENTOR, 'youngman', B1, pointAt(INVENTOR, B1, bo, f, W.one));
  put(CAPTAIN, 'oldman', c, pointAt(CAPTAIN, c, co, f, W.ride + 0.15));
}

// ---------------------------------------------------------------- TWO: one man at each end of the one counter
/** where the two stand in the booth's frame: this far each side of its middle, this far in front of it */
const TWO_LX = 0.72, TWO_LZ = 0.92;
const sideAt = (lx: number): V3 => { const q = boothPt(lx, 0, TWO_LZ); return groundAt([q[0], 0, q[2]]); };
const B2: V3 = sideAt(-TWO_LX), C2: V3 = sideAt(TWO_LX);
/** each faces the other along the counter, turned this far out to the lens on the beach (so both faces show) */
const CHEAT = 0.6;
const B2_FACE = BOOTH_AT.yaw + Math.PI / 2 - CHEAT, C2_FACE = BOOTH_AT.yaw - Math.PI / 2 + CHEAT;
/** a hand flat on the counter's top (0.62 m over the booth's sand), this far from the counter's middle: each arm
 *  reaches in along the counter, clear of the hand he lays on his own chest */
const COUNTER_LX = 0.3;
const onCounter = (side: number): V3 => boothPt(side * COUNTER_LX, 0.67, 0.5);
/** the chest in a body's own frame (kit.ts body): a hand laid there says "mine" */
const CHEST = {x: 0.06, y: 0.68, z: 0.3};
/** both lean in a little on "booth" */
const LEAN_IN = 0.06;
type Claim = {look: CardLook; p: V3; face: number; foe: V3; side: 1 | -1; counter: 'L' | 'R'; mine: number; marks: Mark[]};
/** one of the two at the counter (side: -1 its west end, 1 its east end): the hand on the booth's side lies on the
 *  counter, the other is laid on his own chest from second `mine`; he looks at the other man. Only heads, hands and
 *  faces move */
function claimant(f: number, c: Claim): PersonO {
  const t = f / 30, s = c.look.scale ?? 1, free = c.counter === 'L' ? 'R' : 'L', sx = free === 'R' ? 1 : -1;
  const o: PersonO = {face: c.face, calm: true, gaze: c.foe, leanAdd: LEAN_IN * sm((t - W.booth + 0.1) / 0.4), ...act(t, c.marks)};
  const held = inReach(c.look, c.p, o, f, c.counter, onCounter(c.side)), k = sm((t - c.mine + 0.1) / 0.3);
  if (k <= 0) return {...o, grab: c.counter === 'L' ? {L: held} : {R: held}};
  const chest = body(c.p, c.face, s, sx * CHEST.x, CHEST.y, CHEST.z * (c.look.fat ?? 1)), own = lerp3(freeHand(c.look, c.p, o, f, free), chest, k);
  return {...o, grab: c.counter === 'L' ? {L: held, R: own} : {R: held, L: own}};
}
/** the captain says "mine" a beat after the builder */
const MINE_GAP = 5 / 30;
function twoCast(f: number, put: Put): void {
  const t = f / 30;
  put(INVENTOR, 'youngman', B2, claimant(f, {look: INVENTOR, p: B2, face: B2_FACE, foe: C2, side: -1, counter: 'R', mine: W.want,
    marks: [[0, 'hips', 'smirk'], [W.want, 'hips', 'proud'], [W.booth, 'hips', 'smirk']]}));
  put(CAPTAIN, 'oldman', C2, claimant(f, {look: CAPTAIN, p: C2, face: C2_FACE, foe: B2, side: 1, counter: 'L', mine: W.want + MINE_GAP,
    marks: [[0, 'hips', 'smug'], [W.want + MINE_GAP, 'hips', 'proud'], [W.booth, 'hips', 'angry']]}));
  // the clerk between them: he looks at the builder, then at the captain, and has no answer on "booth"
  put(GENTS[0], 'clerk', CLERK, {face: BOOTH_AT.yaw + 0.1, calm: true, gaze: lerp3(B2, C2, sm((t - W.want) / 0.35)),
    ...act(t, [[0, 'idle', 'happy'], [W.men, 'idle', 'surprised'], [W.booth, 'shrug', 'worried']])});
}
/** shells and starfish on the sand between the lens and the two (the booth's frame) */
const BOOTH_SAND: V3[] = [boothPt(-0.35, 0, 2.45), boothPt(0.45, 0, 2.2), boothPt(0.05, 0, 1.7)];

// ---------------------------------------------------------------- COAST: chest to chest, the way they will race behind them
const HERO_AT: V3 = groundAt([5.75, 0, 0.3]), RIVAL_AT: V3 = groundAt([6.0, 0, 1.08]);
/** THE RACE stands over the two of them */
const RACE_AT: V3 = [(HERO_AT[0] + RIVAL_AT[0]) / 2, (HERO_AT[1] + RIVAL_AT[1]) / 2 + 2.0, (HERO_AT[2] + RIVAL_AT[2]) / 2];
/** the chalk point the race goes round: the cliffs' seaward corner, 45 m along the coast */
const HEADLAND: V3 = [49.54, 13.63, -2.14];
/** squared up on "race": each leans a little toward the other */
const squareUp = (t: number) => 0.08 * sm((t - W.race + 0.2) / 0.35);
/** the prize is named on "keeps": a little later the arm comes down and the captain turns back */
const AFTER_KEEPS = W.keeps + 0.2;
/** he points past the captain's nose to the headland on "next" */
function builder(f: number): PersonO {
  const t = f / 30, o: PersonO = {face: yawTo(HERO_AT, RIVAL_AT), calm: true, leanAdd: squareUp(t), ...act(t, [[0, 'hips', 'smirk'], [W.next, 'hips', 'grin'], [AFTER_KEEPS, 'hips', 'smirk']])};
  const k = sm((t - W.next + 5 / 30) / (7 / 30)) * (1 - sm((t - AFTER_KEEPS) / 0.35));
  if (k <= 0) return o;
  const out = inReach(INVENTOR, HERO_AT, o, f, 'L', [HERO_AT[0] + 1.0, HERO_AT[1] + 1.95, HERO_AT[2] + 1.35]);
  return {...o, grab: {L: lerp3(freeHand(INVENTOR, HERO_AT, o, f, 'L'), out, k)}};
}
/** he looks along the coast on "next" and turns back to stare the builder down after "keeps" */
function rivalO(f: number): PersonO {
  const t = f / 30, foe = yawTo(RIVAL_AT, HERO_AT), look = turnAt(t, W.next + 0.07) * (1 - turnAt(t, AFTER_KEEPS));
  return {face: foe + (0.35 - foe) * look, calm: true, leanAdd: squareUp(t), ...act(t, [[0, 'hips', 'angry'], [W.bay, 'hips', 'smug'], [AFTER_KEEPS, 'hips', 'angry']])};
}
export function people(f: number, put: Put): void {
  if (f < TWO_F) { faceCast(f, put); boothCast(f, put); return; }
  if (f < COAST_F) { twoCast(f, put); return; }
  put(INVENTOR, 'youngman', HERO_AT, builder(f));
  put(CAPTAIN, 'oldman', RIVAL_AT, rivalO(f));
  boothCast(f, put, true);
}

const ONE_BOOTH = 'ONE TICKET BOOTH', YELLOW = '#ffd23e';
/** a label that is already there when its picture lands: its pop is over this many frames before */
const POP = 6;
/** the prize sign starts its pop this many frames before "keeps": the next beat's whip takes the picture 25 frames after the word */
/** the crab gets out from between them */
const crab = (f: number) => cl(((f - COAST_F) / 30 - 0.2) / 1.7);
const boothSand = <>{BOOTH_SAND.map((p, i) => <SandLife key={i} p={p} seed={0.9 * i} />)}</>;
const faceMarks = (f: number): React.ReactNode => <>
  <Ticket f={f} />
  <Tag f={f} on={W.one * 30 - 2} p={boothPt(-1.7, 3.1, 0.5)} text={ONE_BOOTH} size={0.05} />
  {boothSand}
</>;
const twoMarks = (f: number): React.ReactNode => <>
  <Tag f={f} on={TWO_F - POP} p={boothPt(0, 3.1, 0.5)} text={ONE_BOOTH} size={0.05} />
  {boothSand}
</>;
const coastMarks = (f: number, cam: THREE.Vector3): React.ReactNode => <>
  <Ticket f={f} west />
  <Tag f={f} on={W.race * 30} off={W.first * 30 - 2} p={RACE_AT} text="THE RACE" size={0.066} bg={YELLOW} />
  <CurlyArrow f={f} on={W.next * 30 - 2} off={W.keeps * 30 + 8} from={[14.14, 2.8, -0.67]} to={[14.73, 3.24, 1.67]} cam={cam} r={0.05} curl={0.1} />
  <Tag f={f} on={W.bay * 30} p={HEADLAND} text="NEXT BAY" size={0.055} />
  <Tag f={f} on={W.first * 30} p={boothPt(1.0, 3.1, 0.5)} text="THE BOOTH" size={0.052} bg={YELLOW} />
  <Tag f={f} on={W.first * 30} p={boothPt(1.0, 3.1, 0.5)} dy={1.72} text="WINNER KEEPS" size={0.052} bg={YELLOW} />
  <SandLife p={[6.3, 0, 1.85]} />
  <SandLife p={[5.95, 0, -0.5]} seed={0.6} />
  <BeachBall p={[5.75, 0, -0.17]} turn={0.4} />
  <BucketAndSpade p={[5.75, 0, 1.3]} />
  <Crab p={[6.0 + 0.7 * crab(f), 0, 0.7 - 1.1 * crab(f)]} yaw={1.0} walk={0.9 * crab(f)} />
  {boothSand}
</>;
export const marks = (f: number, cam: THREE.Vector3): React.ReactNode => (f < TWO_F ? faceMarks(f) : f < COAST_F ? twoMarks(f) : coastMarks(f, cam));

const C = lenses('stake', {
  // over the two owners' heads: the steamer, the train and the booth from left to right
  face: aim([11, 1.7, 6.5], [9.64, 1.29, 3.83], 74),
  // square on the booth from up the beach: a man at each end of its counter, the clerk between them, its sign over their heads
  two: aim(boothPt(0.3, 1.4, 4.9), boothPt(0, 1.4, 0.9), 58),
  // the two in profile, the booth at the left, the coast runs on past it to the chalk point
  pair: aim([2.75, 1.35, 1.35], [5.45, 1.04, 0.71], 58),
});
export const PROPS = C.props;
/** three places, so three takes (cam.ts joins them with a blurred whip): the camera turns right to the booth the two
 *  point at, then left to look along the coast */
export const TAKES: Take[] = [{name: 'stake', keys: [C.key(opens('stake'), 'face', {push: 1.05, jump: -1})]},
  {name: 'stake_two', keys: [C.key(fs(TWO_F), 'two', {push: 1.04, jump: 1})]},
  {name: 'stake_coast', keys: [C.key(fs(COAST_F), 'pair', {push: 1.06, jump: -1})]}];
