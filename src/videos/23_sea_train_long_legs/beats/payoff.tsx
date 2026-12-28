// 23 beat payoff (frames 1650-1957, part payoff; voice take 5): "The captain sees his mistake. As the train strolls past
// on dripping legs, he begs: 'Throw me a rope!' The builder throws him his sign back. 'Sorry. Trains don't swim.'"
//   look    the captain at his land rail, right over the painted NEEDS 6 FT and the bare sand under it: on "sees" he
//           leans out over the rail and looks down, on "mistake" his hands go to his head and his face falls
//   pass    the lens draws back and down to the sand: the tall car walks past the stuck, leaning steamer, water and weed
//           hanging off its legs
//   beg     in to the captain: his hands folded on "begs", both arms held up to the train for "Throw me a rope!"
//   throw   the builder on the front platform lifts the sign off its hook, winds up, throws; the lens flies down with
//           the sign, and the sign rides the lens's own curve, so it stays whole inside the picture
//   worn    the rope drops over the captain's head on "back", the board swings and settles on his chest: SCRAP IRON,
//           FOR SALE; he looks down at it, then scowls on "Sorry"
//   jeer    the builder says the captain's own line back to him
import React from 'react';
import * as THREE from 'three';
import {T} from '../../../engine/core/clock';
import {FOOT_Z, DECK_L} from '../../../engine/kits/seaside/train';
import {RAIL_GAUGE, SHELF_Y} from '../../../engine/kits/seaside/shore';
import {carAt, carPoint, onFront, steamerAt, steamerPoint} from '../layout';
import {STEAMER} from '../steamer';
import {act, add, body, cl, freeHand, inReach, lerp3, letGo, riders, sm, yawTo, CAPTAIN, INVENTOR, type PersonO, type Put, type V3} from './kit';
import {K, aim, fs, lenses, opens, type Take} from './cam';
import {HullMark} from './race';
import {Drips, Impact} from './lib';
import {Locker, LooseSign, LOOP_TOP, SIGN_MID, WornSign} from './payoff_props';
import {Ring} from './water';
import {Pool, Starfish, Stone} from './turn_props';

const W = {sees: T('payoff', 'sees'), mistake: T('payoff', 'mistake'), strolls: T('payoff', 'strolls'), begs: T('payoff', 'begs'), throwMe: T('payoff', 'Throw'), rope: T('payoff', 'rope'),
  throws: T('payoff', 'throws'), back: T('payoff', 'back'), sorry: T('payoff', 'Sorry'), trains: T('payoff', 'trains'), swim: T('payoff', 'swim')};
const HW = RAIL_GAUGE / 2, F = (t: number) => Math.round(t * 30);
/** the breath before "The builder": the picture goes up to him, the sign on its hook beside him (the whip has settled
 *  three frames before he lifts it) */
const UP = fs(F(W.throws) - 22);
/** the second the sign leaves the car's side (from here on this file draws it, set.tsx stops) */
export const BELT_OFF = UP;
/** the throw: off the hook, back behind the shoulder, the swing on "throws", out of the hand, round the neck on "back" */
const LIFT = fs(F(W.throws) - 11), BACK = fs(F(W.throws) - 5), SWING = fs(F(W.throws)), RELEASE = fs(F(W.throws) + 3), LAND = fs(F(W.back) + 2);
/** the flight is the lens's own travel (the camera's second key below): it starts a frame before the hand opens and
 *  ends three frames before the rope is round his neck; those three are the drop over his head */
const FLY0 = RELEASE - 1 / 30, FLY1 = LAND - 3 / 30;
/** takes.ts CAMERA.movePow is 1: a dolly eases by the plain smoothstep, and so does the sign */
const flyK = (t: number): number => sm((t - FLY0) / (FLY1 - FLY0));

// ---------------------------------------------------------------- places
/** he stands on the platform's locker: from the deck itself its bulwark hides him to the chin */
const LOCKER = 0.42;
export const heroAt = (f: number): V3 => add(onFront(f, -0.55, -DECK_L / 2 + 0.75), [0, LOCKER, 0]);
/** the captain at the foredeck's land rail, right over the painted mark, on a deck locker: the solid bulwark is 0.4 m
 *  high and the open rail's bar runs 0.95 m over the deck (across his neck, and across the board on his chest, if he
 *  stood on the deck itself); its posts stand at 3.8, 5.2 and 6.2 m ahead */
const STEP = 0.45, CAPT_PLACE: V3 = [3.9, STEAMER.deck + STEP, 1.5];
/** while the picture is up with the builder he steps back from the rail: the board on his chest is as wide as the
 *  locker, and at the rail its landward end stood behind the rail's bar */
const STEP_BACK = 0.22;
export const captAt = (f: number): V3 => steamerPoint(f, CAPT_PLACE[0], CAPT_PLACE[1], CAPT_PLACE[2] - (f / 30 >= UP ? STEP_BACK : 0));
/** the rail's bar before him: his hands lie on it while he looks down */
const RAIL_UP = 3.56, RAIL_SIDE = 1.95, RAIL_HANDS = 0.22;
const aimYaw = (f: number) => yawTo(heroAt(f), captAt(f));
/** the builder: square to his throw; for the jeer (its own shot) turned a little out over the rail, toward the lens */
const heroFace = (f: number) => aimYaw(f) + (f / 30 > W.sorry ? 0.85 : 0.12);
/** the lens that waits for the sign: off the bow, over the rail's height, clear of the foredeck's post (ahead 5.4 to
 *  6.4 on the middle line: it stood in the foreground of the old landing picture) */
const WORN_LENS: V3 = [10.4, STEAMER.deck + 2.9, 1.2];
/** the captain: out over his rail; from "strolls" toward the train; from the builder's shot on, a little off the lens
 *  that waits for him */
const FACE_RAIL = 0.15;
const captFace = (f: number): number => { const t = f / 30, p = captAt(f);
  return t >= UP ? yawTo(p, steamerPoint(f, ...WORN_LENS)) + 0.22 : FACE_RAIL + (yawTo(p, heroAt(f)) - FACE_RAIL) * sm((t - W.mistake - 0.3) / 0.6); };
const HOOK_IN_CAR: V3 = [-0.98, 0.95, -DECK_L / 2 + 1.12];
const hookAt = (f: number): V3 => carPoint(f, HOOK_IN_CAR[0], carAt(f).legs + 0.55 + HOOK_IN_CAR[1], HOOK_IN_CAR[2]);

// ---------------------------------------------------------------- the sign
/** the flight rises this much over the straight line at its middle (metres x 4); from the hand on the rope's top down
 *  to the sign's middle; the height the sign comes down over his head; the board's swing as it lands (radians) */
const THROW_ARC = 1.4, HANG = LOOP_TOP - SIGN_MID[1], DROP = 0.72, SWING_OUT = 1.3;
/** his throwing hand in his own frame: at the hook, up and back behind the shoulder, out in front, and on down; and the
 *  way the sign hangs from it (PI = straight down, more = trailing behind him, less = swung out in front) */
const HAND: [number, V3, number][] = [[LIFT - 0.1, [0.33, 0.98, 0.12], Math.PI], [BACK, [0.3, 1.06, -0.24], 3.75], [SWING, [0.31, 1.08, -0.27], 3.9], [RELEASE, [0.12, 0.96, 0.4], 1.9], [RELEASE + 0.14, [-0.04, 0.6, 0.32], 1.9]];
const handKey = (t: number): {h: V3; a: number} => { let i = 0; while (i + 2 < HAND.length && t >= HAND[i + 1][0]) i++;
  const [t0, a, r0] = HAND[i], [t1, b, r1] = HAND[i + 1], x = cl((t - t0) / (t1 - t0)), u = i === 2 ? x * x : sm(x); return {h: lerp3(a, b, u), a: r0 + (r1 - r0) * u}; };
const heroHand = (f: number, t = f / 30): V3 => body(heroAt(f), heroFace(f), 1, ...handKey(t).h);
const eulerQ = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
type Pose = {mid: V3; q: THREE.Quaternion};
/** held by the top of its rope: the board stands in the plane of his swing, under the hand */
const heldAt = (f: number): Pose => { const {h, a} = handKey(f / 30), face = heroFace(f);
  return {mid: body(heroAt(f), face, 1, h[0], h[1] + HANG * Math.cos(a), h[2] + HANG * Math.sin(a)), q: eulerQ(0, face - Math.PI / 2, -(a + Math.PI))}; };
/** round the captain's neck, `lift` metres above it */
const wornAt = (f: number, lift: number): Pose => { const face = captFace(f); return {mid: add(body(captAt(f), face, 1, ...SIGN_MID), [0, lift, 0]), q: eulerQ(0, face, 0)}; };
/** the board's swing after the rope lands on his neck: from straight out, down against him, one small rebound */
const swingAt = (t: number): number => { const d = t - LAND; return d < 0 ? 0 : SWING_OUT * Math.exp(-d * 9) * Math.abs(Math.cos(d * 11)); };
/** the sign off its hook, ONE piece from here to his chest: in the builder's hand; through the air on the lens's own
 *  curve with one flat turn; over the captain's head; and down, its rope closing round his neck */
export function signAt(f: number): Pose & {swing: number; round: number} {
  const t = f / 30;
  if (t < RELEASE) { const h = heldAt(f), k = sm((t - LIFT) / 0.12); return {mid: lerp3(add(hookAt(f), [0, -HANG, 0]), h.mid, k), q: h.q, swing: 0, round: 0}; }
  if (t >= LAND) return {...wornAt(f, 0), swing: swingAt(t), round: 1};
  const from = heldAt(F(RELEASE)), over = wornAt(f, DROP), k = flyK(t), fall = cl((t - FLY1) / (LAND - FLY1)) ** 1.6;
  const mid: V3 = t < FLY1 ? add(lerp3(from.mid, over.mid, k), [0, THROW_ARC * k * (1 - k), 0]) : wornAt(f, DROP * (1 - fall)).mid;
  // its face turns from the builder's lens to the captain's, with one whole turn in its own plane on the way
  const q = from.q.clone().slerp(over.q, sm(k)).multiply(eulerQ(0, 0, 2 * Math.PI * k));
  return {mid, q, swing: SWING_OUT * sm((k - 0.55) / 0.45), round: fall};
}

// ---------------------------------------------------------------- people
/** the captain's hands: folded under his chin as he begs, held up and out to the train as he asks */
const FOLD: [V3, V3] = [[-0.035, 0.84, 0.27], [0.035, 0.84, 0.27]], ASK: [V3, V3] = [[-0.3, 1.0, 0.3], [0.32, 1.02, 0.28]];
/** how he leans out over the rail to look down (0..1): out on "sees", back up as his hands go to his head on "mistake" */
const lookDown = (t: number): number => sm((t - W.sees + 0.2) / 0.55) * (1 - sm((t - W.mistake + 0.05) / 0.55));
function captain(f: number, put: Put): void {
  const t = f / 30, p = captAt(f), d = t - LAND, face = captFace(f), worn = t >= UP;
  // what his hands do, in turn (the shares never add up to more than 1; what is left is the act's own pose)
  const fold = sm((t - W.begs + 0.3) / 0.25), ask = sm((t - W.throwMe + 0.2) / 0.22);
  const rail = t < W.mistake ? 1 - sm((t - W.mistake + 0.12) / 0.25) : sm((t - W.strolls) / 0.4) * (1 - fold);
  const share = worn ? [0, 0, 0] : [rail, fold * (1 - ask), ask], held = share[0] + share[1] + share[2];
  const down = lookDown(t), ahead = body(p, face, 1, 0, 0, 1.5);
  const o: PersonO = {ride: true, face, talk: t > W.throwMe - 0.05 && t < W.rope + 0.3,
    gaze: worn ? (d > 0.12 && t < W.sorry - 0.1 ? body(p, face, 1, 0, 0.45, 0.5) : t >= W.sorry - 0.1 ? 'cam' : heroAt(f)) : down > 0.02 ? ahead : heroAt(f),
    leanAdd: worn ? 0.04 : 0.06 + 0.3 * down + 0.06 * fold * (1 - ask),
    ...act(t, [[W.sees - 2, 'idle', 'worried'], [W.sees + 0.12, 'idle', 'surprised'], [W.mistake - 0.02, 'worry', 'worried'], [W.strolls - 0.2, 'idle', 'sad'], [W.throwMe - 0.1, 'idle', 'worried'],
      [LAND, 'idle', 'surprised'], [W.sorry - 0.06, 'idle', 'angry']])};
  const hand = (side: 'L' | 'R', i: 0 | 1): V3 => { const free = freeHand(CAPTAIN, p, o, f, side), on = steamerPoint(f, CAPT_PLACE[0] + (i ? RAIL_HANDS : -RAIL_HANDS), RAIL_UP, RAIL_SIDE);
    const to: V3[] = [on, body(p, face, 1, ...FOLD[i]), body(p, face, 1, ...ASK[i])];
    return inReach(CAPTAIN, p, o, f, side, to.reduce((q, v, n) => add(q, [v[0] * share[n], v[1] * share[n], v[2] * share[n]]), [free[0] * (1 - held), free[1] * (1 - held), free[2] * (1 - held)] as V3)); };
  // the rope knocks his cap up a hand's breadth; it drops back
  const hop = d < 0 || d > 0.42 ? 0 : 0.16 * Math.sin(Math.PI * d / 0.42);
  put(CAPTAIN, 'oldman', p, {...o, ...(held > 0.01 ? {grab: {L: hand('L', 0), R: hand('R', 1)}} : {}), ...(hop > 0.004 ? {hatOff: {d: [0, hop, 0] as V3, spin: 0.25 * hop}} : {})});
}
function builder(f: number, put: Put): void {
  const t = f / 30, p = heroAt(f);
  const o: PersonO = {ride: true, face: heroFace(f), gaze: captAt(f), talk: t > W.trains - 0.05 && t < W.swim + 0.27,
    ...act(t, [[W.sees - 2, 'hips', 'proud'], [W.throws, 'idle', 'neutral'], [W.sorry, 'hips', 'smirk']])};
  const held = t >= LIFT - 0.1 ? letGo(t, RELEASE + 0.14, heroHand(f), () => freeHand(INVENTOR, p, o, f, 'R')) : null;
  const lean = t < BACK || t > W.sorry ? 0 : t < SWING ? -0.14 * sm((t - BACK) / 0.12) : -0.14 + 0.42 * sm((t - SWING) / 0.12) - 0.28 * sm((t - RELEASE - 0.2) / 0.35);
  put(INVENTOR, 'youngman', p, {...o, leanAdd: lean, ...(held ? {grab: {R: inReach(INVENTOR, p, {...o, leanAdd: lean}, f, 'R', held)}} : {})});
}
export function people(f: number, put: Put): void {
  captain(f, put); builder(f, put);
  riders(f, put, [[W.sees - 2, 'hips', 'happy'], [W.begs, 'idle', 'surprised'], [LAND, 'hips', 'happy']]);
}

// ---------------------------------------------------------------- the wet legs
const LEG_YS = [1.5, 2.7, 3.7];
const legPt = (f: number, sx: number, sz: number, y: number): V3 => { const k = (y - 0.66) / (carAt(f).legs - 0.66); return carPoint(f, sx * (HW - 0.25 * k), y, sz * (FOOT_Z - 0.3 * k)); };
const CORNERS: [number, number][] = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
/** a strand of weed the sea left on a leg: three flat leaves that swing as the car walks */
const Weed: React.FC<{p: V3; t: number; seed: number}> = ({p, t, seed}) => (<group position={p} userData={{inkHero: true}}>
  <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.12, 0.04, 8, 16]} /><meshStandardMaterial color="#3f7a45" roughness={0.6} /></mesh>
  {[0, 1, 2].map((i) => { const a = seed + i * 2.1, len = 0.5 + 0.22 * ((i + seed) % 2); return <group key={i} position={[0.13 * Math.cos(a), 0, 0.13 * Math.sin(a)]} rotation={[0.16 * Math.sin(t * 3.1 + a), -a, 0.14 * Math.sin(t * 2.6 + a)]}>
    <mesh position={[0, -len / 2, 0]}><boxGeometry args={[0.09, len, 0.02]} /><meshStandardMaterial color={i % 2 ? '#5b9a4e' : '#3f7a45'} roughness={0.6} /></mesh></group>; })}
</group>);
const WetLegs: React.FC<{f: number}> = ({f}) => { const t = f / 30; return <>
  <Drips t={t} floor={SHELF_Y + 0.6} every={0.42} r={0.06} points={CORNERS.flatMap(([sx, sz]) => LEG_YS.map((y) => legPt(f, sx, sz, y)))} />
  <Drips t={t + 0.2} floor={SHELF_Y + 0.02} every={0.5} r={0.055} points={[-1.4, -0.5, 0.4, 1.3].flatMap((z) => [-1.5, 1.5].map((x) => carPoint(f, x, carAt(f).legs - 0.05, z)))} />
  {CORNERS.map(([sx, sz], i) => <Weed key={i} p={legPt(f, sx, sz, 1.9 + 0.5 * (i % 3))} t={t} seed={i * 1.3} />)}
  {[-1, 1].flatMap((x) => [-1.4, 0.4].map((z, i) => { const q = carPoint(f, x * 1.5, 0, z); return <Ring key={x + '_' + i} p={[q[0], SHELF_Y + 0.02, q[2]]} age={(t + 0.27 * i + (x > 0 ? 0.13 : 0)) % 0.5} r0={0.05} r1={0.5} life={0.5} />; }))}
</>; };
// ---------------------------------------------------------------- what the tide left in front of the wide lens
/** the wide lens of "strolls past", low on the bare sand, and what it looks at */
const PASS_LENS: V3 = [94, -1.3, -6.5], PASS_AIM: V3 = [83, 2.6, -15.5];
/** a place on the sand as that lens sees it: metres ahead of it, metres to the right on the picture */
const passNear = (ahead: number, right: number, up = 0.02): V3 => { const dx = PASS_AIM[0] - PASS_LENS[0], dz = PASS_AIM[2] - PASS_LENS[2], l = Math.hypot(dx, dz);
  return [PASS_LENS[0] + (dx * ahead - dz * right) / l, SHELF_Y + up, PASS_LENS[2] + (dz * ahead + dx * right) / l]; };
/** [metres ahead, metres right, 0 a starfish / 1 a stone, size, turn]: low flat pieces across the picture's lower third */
const PASS_LYING: [number, number, 0 | 1, number, number][] = [[1.3, -0.25, 0, 0.09, 0.4], [1.5, 0.38, 1, 0.2, 0.3], [1.9, -0.55, 1, 0.26, 1.1], [2.1, 0.15, 0, 0.1, 1.3],
  [2.5, 0.65, 0, 0.11, 2.0], [2.8, -0.85, 1, 0.3, 2.2], [3.1, 0.1, 1, 0.24, 0.7], [3.5, 0.95, 0, 0.13, 0.9], [3.7, -0.4, 0, 0.12, 2.6], [4.2, -0.9, 1, 0.4, 0.5], [4.7, 0.95, 1, 0.45, 0.3]];
/** two pools the tide left: [metres ahead, metres right, metres long, metres wide, turn] */
const PASS_POOLS: [number, number, number, number, number][] = [[2.35, -0.1, 0.8, 0.4, 0.5], [3.4, 0.45, 1.1, 0.5, -0.3]];
const TideLeft: React.FC = () => <>
  {PASS_POOLS.map(([ahead, right, l, w, yaw], i) => <Pool key={'p' + i} p={passNear(ahead, right, 0.012)} l={l} w={w} yaw={yaw} />)}
  {PASS_LYING.map(([ahead, right, kind, size, yaw], i) => (kind
    ? <Stone key={i} p={passNear(ahead, right, 0.03)} s={size} yaw={yaw} col={i % 2 ? '#b8b4a2' : '#a9a79b'} />
    : <Starfish key={i} p={passNear(ahead, right, 0.03)} s={size} yaw={yaw} col={i % 2 ? '#d9a441' : '#d8604a'} />))}
</>;
export const marks = (f: number, cam: THREE.Vector3): React.ReactNode => { const t = f / 30, d = t - LAND, s = steamerAt(f), sign = signAt(f); return <>
  <HullMark f={f} />
  {t < UP && <TideLeft />}
  <Locker p={steamerPoint(f, CAPT_PLACE[0], STEAMER.deck, CAPT_PLACE[2] - STEP_BACK / 2)} rot={[s.roll, 0, -s.pitch]} h={STEP} />
  {t < UP && <WetLegs f={f} />}
  {t >= BELT_OFF && t < LAND && <LooseSign {...sign} />}
  {t >= LAND && <WornSign p={captAt(f)} face={captFace(f)} swing={sign.swing} />}
  {d >= 0 && d < 0.25 && <Impact p={body(captAt(f), captFace(f), 1, 0, 0.75, 0.3)} age={d} cam={cam} size={0.4} col="#fff3c8" />}
</>; };

// ---------------------------------------------------------------- the camera
const cap = captAt(F(W.throwMe)), capW = captAt(F(LAND));
const deck = (ahead: number, up: number, side: number): V3 => steamerPoint(F(W.throwMe), ahead, up, side);
const C = lenses('payoff', {
  // off the land side, level with his rail: the captain on top, NEEDS 6 FT under him, the keel on the bare sand below
  // a long lens from the land side: the riders, high on the car to the west, stay well clear of its plane
  look: aim([cap[0] + 1.2, cap[1] + 0.45, cap[2] + 7.8], [cap[0] - 0.3, cap[1] - 0.6, cap[2] + 0.2], 39),
  pass: aim(PASS_LENS, PASS_AIM, 62),
  // a long lens off the bow's land side, seaward of the rails: the car's legs never cross between it and him, and the
  // builder, passing high overhead, stays far in front of its plane
  beg: aim([cap[0] + 6.5, cap[1] + 1.6, cap[2] + 3.4], [cap[0] + 0.3, cap[1] + 0.74, cap[2]], 30),
  worn: aim(deck(...WORN_LENS), [capW[0], capW[1] + 0.6, capW[2]], 33),
});
export const PROPS = C.props;
export const TAKES: Take[] = [
  // each travel lasts over a second and has its reason: back as the train walks in, in again as he begs
  {name: 'payoff', keys: [C.key(opens('payoff'), 'look', {push: 1.05}), C.key(fs(F(W.strolls) + 8), 'pass', {move: 'dolly', dur: 1.1, lead: 1.1, push: 1.04}),
    C.key(W.throwMe - 0.2, 'beg', {move: 'dolly', dur: 1.03, lead: 1.03, push: 1.05, dof: 3})]},
  // the throw is one travel that flies down with the sign (flyK above is this key's own curve) and locks as it drops
  {name: 'payoff_throw', keys: [K(UP, 'youngman', 'MS', 124, 11, 30, {arc: 0, sy: -0.1, sx: -0.12, push: 1.02, dof: 3}), C.key(FLY1, 'worn', {move: 'dolly', dur: FLY1 - FLY0, lead: FLY1 - FLY0, push: 1.0, dof: 3})]},
  // the key stands in the breath after "Sorry", so the whip has settled for "trains"
  {name: 'payoff_jeer', keys: [K(W.trains - 0.27, 'youngman', 'ECU', 130, 9, 24, {arc: 0, sy: -0.2, push: 1.06, dof: 4})]},
];
