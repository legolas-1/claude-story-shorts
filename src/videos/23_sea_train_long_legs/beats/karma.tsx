// 23 beat karma (frames 1958-2399, parts law, end): "But this is England, and the law says anything that carries people
// through the sea is a ship, and every ship needs a licensed sea captain. So the builder hires the old captain. And for
// the rest of his days, the fastest captain on the coast drives a train. Slow as a cow."
//   law     the official on his tall steps nails a big rolled notice to the car's own leg; it rolls open row by row on
//           the words: THE LAW OF ENGLAND, CARRIES PEOPLE BY SEA, = A SHIP (with the car on its legs painted beside
//           it), EVERY SHIP NEEDS, A LICENSED SEA CAPTAIN; the builder reads it from below and his face falls; behind them
//           the captain sits on a box beside his dry steamer
//   hire    on the sand: the captain, SCRAP IRON, FOR SALE round his neck; on "hires" the builder slaps HIRED across it
//   drive   another day, two feet of water: the captain, sour, at the car's ship's wheel under CAPT. ON DUTY, the
//           builder pleased beside him; on "drives a train" the picture eases back to the whole tall car wading along
//           the coast, and a swimming cow passes it ("Slow as a cow")
import React from 'react';
import * as THREE from 'three';
import {T} from '../../../engine/core/clock';
import {FOOT_Z, DECK_L} from '../../../engine/kits/seaside/train';
import {RAIL_GAUGE, SHELF_Y} from '../../../engine/kits/seaside/shore';
import {carAt, carPoint, carYaw, levelAt, onFront} from '../layout';
import {act, add, body, cl, freeHand, inReach, lerp3, sm, yawTo, CAPTAIN, INVENTOR, OFFICIAL, type PersonO, type Put, type V3} from './kit';
import {K, aim, fs, lenses, opens, type Take} from './cam';
import {HullMark} from './race';
import {GroundShade, Impact} from './lib';
import {DutyBoard, Ladder, Notice, SpareRolls, NOTICE_H, NOTICE_IN, NOTICE_W} from './karma_props';
import {SwimCow} from './race_props';
import {HiredStrip, Locker, TILT, WornSign} from './payoff_props';
import {Pool, Starfish, Stone} from './turn_props';

const W = {england: T('karma', 'England'), law: T('karma', 'law'), carries: T('karma', 'carries'), ship: T('karma', 'ship', 1), every: T('karma', 'every'), licensed: T('karma', 'licensed'),
  captain: T('karma', 'captain', 1), so: T('karma', 'So'), hires: T('karma', 'hires'), captain2: T('karma', 'captain', 2), and: T('karma', 'and', 3), rest: T('karma', 'rest'),
  fastest: T('karma', 'fastest'), drives: T('karma', 'drives'), train: T('karma', 'train'), slow: T('karma', 'Slow'), cow: T('karma', 'cow')};
const HW = RAIL_GAUGE / 2, F = (t: number) => Math.round(t * 30), F0 = F(opens('law'));
/** the pictures' first frames: the hiring (in the breath before "So"), the drive (part end, just before the third "and") */
const F_HIRE = F(W.so) - 7, F_DRIVE = Math.floor(opens('end') * 30);
const at = (f: number) => (f + 0.01) / 30;

// ---------------------------------------------------------------- the law
/** the nail: high in the car's landward rear leg; the sheet hangs from it to the right, between the two landward legs,
 *  its lower edge above the builder's head */
const NAIL_Y = 2.8;
const legAt = (y: number): V3 => { const k = (y - 0.66) / (carAt(F0).legs - 0.66); return carPoint(F0, HW - 0.25 * k + 0.1, y, FOOT_Z - 0.3 * k); };
const NAIL = legAt(NAIL_Y);
export const noticeAt = (f: number): {p: V3; yaw: number} => ({p: add(NAIL, [0, -0.45, 0.05]), yaw: carYaw(f) + Math.PI / 2});
/** a point on the open sheet, k of its height down: where a reader looks */
const rowAt = (k: number): V3 => [NAIL[0] + NOTICE_W / 2 - NOTICE_IN, NAIL[1] - NOTICE_H * k, NAIL[2]];
/** the words that roll it open, row by row */
const ROW_ON = [W.england, W.carries, W.ship, W.every, W.licensed].map((t) => t * 30);
/** the tall steps he stands on (the nail at his brow), and the builder on the sand, nearer the lens, under the sheet */
const NAIL_OVER_FEET = 1.31, STEP_H = NAIL[1] - SHELF_Y - NAIL_OVER_FEET, OFFICIAL_P: V3 = [NAIL[0] - 0.72, SHELF_Y + STEP_H, NAIL[2] + 0.3], OFFICIAL_FACE = 1.1;
const BUILDER_P: V3 = [NAIL[0] + 1.0, SHELF_Y, NAIL[2] + 2.6];
/** his chest of spare notices on the sand by the steps: the picture's lower left is not bare sand */
const CHEST_P: V3 = [NAIL[0] - 0.05, SHELF_Y, NAIL[2] + 1.7], CHEST_H = 0.45, CHEST_YAW = 0.35;
/** two blows: the first drops the roll to its heading on "England", the second lands on "law". The hammer is in his
 *  LEFT hand: the other arm would cross his face from this lens */
const BLOWS = [W.england - 1 / 30, W.law], HAND_HIT: V3 = add(NAIL, [-0.27, 0.05, 0.16]), HAND_UP: V3 = add(NAIL, [-0.4, 0.2, 0.28]), HEAD_UP: V3 = add(NAIL, [-0.28, 0.5, 0.3]);
const WIND_UP = 0.4, FALL = 0.07, LAST_BLOW = BLOWS[BLOWS.length - 1];
/** 1 = the hammer raised, 0 = on the nail: a lift, a hold, a fall of two frames, a small bounce */
function lift(t: number): number {
  if (t < BLOWS[0] - FALL) return 1;
  for (const b of BLOWS) { const d = t - b; if (d > -WIND_UP && d <= 0) return d > -FALL ? -d / FALL : sm((d + WIND_UP) / 0.2); if (d > 0 && d < 0.12) return 0.25 * Math.sin(Math.PI * d / 0.12); }
  return t < LAST_BLOW ? 0 : 0.55 * sm((t - LAST_BLOW - 0.12) / 0.3);
}
const hammerAt = (t: number): {hand: V3; head: V3; blow: number} => { const k = lift(t), i = BLOWS.filter((b) => t >= b).length - 1;
  return {hand: lerp3(HAND_HIT, HAND_UP, k), head: lerp3(NAIL, HEAD_UP, k), blow: i < 0 ? -1 : t - BLOWS[i]}; };
const Hammer: React.FC<{hand: V3; head: V3}> = ({hand, head}) => {
  const d = new THREE.Vector3(head[0] - hand[0], head[1] - hand[1], head[2] - hand[2]).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  return (<group position={hand} quaternion={q} userData={{inkHero: true}}>
    <mesh position={[0, 0.13, 0]}><cylinderGeometry args={[0.018, 0.022, 0.4, 8]} /><meshStandardMaterial color="#8a5a34" roughness={0.7} /></mesh>
    <mesh position={[0, 0.32, 0]}><boxGeometry args={[0.19, 0.08, 0.08]} /><meshStandardMaterial color="#9aa3ad" metalness={0.7} roughness={0.35} /></mesh></group>);
};

// ---------------------------------------------------------------- the idle captain
/** he sits on a low box on the sand beside his grounded hull, the board on his chest: under the sheet's lower edge and
 *  between the steps and the builder, so the sheet never rolls down over him */
const SEAT_P: V3 = [NAIL[0] + 0.5, SHELF_Y, NAIL[2] - 4.7], SEAT_H = 0.35, HIP = 0.4;
const SIT_AT: V3 = add(SEAT_P, [0, SEAT_H - HIP + 0.05, 0.1]);
const SIT_FACE = 0.12;

// ---------------------------------------------------------------- the hiring
/** on the sand east of the notice (the big sheet stays out of this picture; the car's front leg stands at its left
 *  edge), the captain left, the builder right, half turned to the lens */
const CAPT_H: V3 = [NAIL[0] + 6.1, SHELF_Y, NAIL[2] + 2.2], BUILD_H: V3 = [CAPT_H[0] + 0.78, SHELF_Y, CAPT_H[2] + 0.12];
const CAPT_FACE = 0.25, BUILD_FACE = -0.75;
/** the slap lands on "hires"; before it his hand holds the strip edge-on in front of him, after it the hand goes home */
const SLAP = fs(F(W.hires) + 2), WIND = SLAP - 0.3, STRIP_UP: V3 = [0.16, 0.66, 0.36];
const boardPt = (dx: number): V3 => body(CAPT_H, CAPT_FACE, 1, dx, 0.43, 0.3);
/** how far the hand has come from its hold to the board: a small draw back, then three fast frames */
const slapK = (t: number): number => { const u = cl((t - SLAP + 0.1) / 0.1); return u * u - 0.12 * sm((t - WIND) / 0.15) * (1 - u); };
const stripHand = (t: number): V3 => lerp3(body(BUILD_H, BUILD_FACE, 1, ...STRIP_UP), boardPt(0.46), slapK(t));
/** the board gives under the slap and swings back once */
const slapSwing = (t: number): number => { const d = t - SLAP; return d < 0 ? 0 : -0.1 * Math.exp(-d * 7) * Math.cos(d * 9); };

// ---------------------------------------------------------------- the drive
/** raised over the front bulwark: from the deck itself it hides them to the chin */
const DRIVE_STEP = 0.5, Z_WHEEL = -DECK_L / 2 + 0.55, F_LAST = F(W.cow) + 15;
const helmAt = (f: number, x: number, dz: number): V3 => add(onFront(f, x, Z_WHEEL + dz), [0, DRIVE_STEP, 0]);
const captHelm = (f: number): V3 => helmAt(f, -0.1, 0.4);
/** he turns the wheel a little, one slow way and back (5 s a cycle) */
const wheelHands = (f: number): {L: V3; R: V3} => { const a = 0.14 * Math.sin((f - F_DRIVE) / 30 * 1.25), y = carAt(f).legs + 0.55 + 1.02;
  const hand = (s: number): V3 => carPoint(f, s * 0.27 * Math.cos(a), y - s * 0.27 * Math.sin(a), Z_WHEEL + 0.08); return {L: hand(-1), R: hand(1)}; };
/** the board's middle over the car's base: its top edge stays under the bulwark's own top */
const BOARD_UP = 1.33;
/** the cow of the race line, swimming east beside the rails on their land side: she is in the water all through the
 *  drive, level with the car's front legs when the picture eases back, a cow's length ahead of them on the last frame */
const COW_V = 2.2, COW_LEAD = 1.4, COW_OUT = HW + 2.4, COW_S = 1.6;
const cowAt = (f: number): V3 => { const end = carPoint(F_LAST, 0, 0, -FOOT_Z); return [end[0] + COW_LEAD - COW_V * (F_LAST - f) / 30, levelAt(f), end[2] + COW_OUT]; };

// ---------------------------------------------------------------- people
function law(f: number, put: Put): void {
  const t = f / 30, h = hammerAt(t), over = sm((t - W.captain - 0.32) / 0.3), toCapt = yawTo(BUILDER_P, SIT_AT);
  // held poses that change on words: he reads each row as it opens, one double take on "ship", his face falls on "captain"
  const reads = t < W.carries - 0.2 ? rowAt(0.12) : t < W.every - 0.1 ? rowAt(0.42) : rowAt(0.88);
  put(INVENTOR, 'youngman', BUILDER_P, {face: -0.55 + (toCapt - 2 * Math.PI * (toCapt > 0 ? 1 : 0) + 1.35) * over, gaze: over > 0.5 ? SIT_AT : reads,
    ...act(t, [[W.england - 1, 'hips', 'neutral'], [W.ship, 'hips', 'surprised'], [W.every, 'hips', 'neutral'], [W.captain, 'idle', 'worried']])});
  const po: PersonO = {ride: true, face: OFFICIAL_FACE, ...act(t, [[W.england - 1, 'idle', 'angry'], [W.carries - 0.1, 'point', 'proud'], [W.every, 'point', 'smug']]), talk: t > W.carries - 0.3 && t < W.captain + 0.3};
  put(OFFICIAL, 'clerk', OFFICIAL_P, {...po, gaze: t < W.law + 0.2 ? NAIL : add(BUILDER_P, [0, 1.1, 0]), grab: {L: inReach(OFFICIAL, OFFICIAL_P, po, f, 'L', h.hand)}});
  const p = SIT_AT, foot = (s: number): V3 => body(p, SIT_FACE, 1, s * 0.09, 0.02 + 0.02 * Math.sin(t * 1.6 + s), 0.3);
  put(CAPTAIN, 'oldman', p, {ride: true, face: SIT_FACE, feet: {L: foot(-1), R: foot(1)}, leanAdd: 0.1, ...act(t, [[W.england - 1, 'idle', 'sad']])});
}
function hire(f: number, put: Put): void {
  const t = f / 30, away = sm((t - SLAP - 0.2) / 0.3);
  const co: PersonO = {face: CAPT_FACE, leanAdd: t < SLAP ? 0.08 : 0.08 - 0.12 * Math.exp(-(t - SLAP) * 5), gaze: t < SLAP ? add(BUILD_H, [0, 1.1, 0]) : t < W.captain2 - 0.1 ? boardPt(0) : 'cam',
    ...act(t, [[W.so - 1, 'idle', 'sad'], [SLAP, 'idle', 'surprised'], [W.captain2 - 0.1, 'idle', 'angry']])};
  put(CAPTAIN, 'oldman', CAPT_H, co);
  const bo: PersonO = {face: BUILD_FACE, gaze: t < SLAP + 0.3 ? boardPt(0) : 'cam', leanAdd: 0.12 * sm((t - WIND) / 0.3) * (1 - away),
    ...act(t, [[W.so - 1, 'idle', 'neutral'], [W.so + 0.1, 'idle', 'smirk'], [SLAP + 0.2, 'hips', 'smirk']])};
  const held = inReach(INVENTOR, BUILD_H, bo, f, 'R', stripHand(t));
  put(INVENTOR, 'youngman', BUILD_H, {...bo, ...(away < 1 ? {grab: {R: lerp3(held, freeHand(INVENTOR, BUILD_H, bo, f, 'R'), away)}} : {})});
}
function drive(f: number, put: Put): void {
  const t = f / 30, capt = captHelm(f);
  // no fixed face for him: the card turns to the lens (with a face given the lens saw the back of his head)
  put(CAPTAIN, 'oldman', capt, {ride: true, grab: wheelHands(f), ...act(t, [[W.and - 1, 'idle', 'angry'], [W.train + 0.1, 'idle', 'tired']]), gaze: 'cam'});
  // the builder shows him off with a look: at the captain on "the fastest captain", back to us on "drives"
  put(INVENTOR, 'youngman', helmAt(f, 0.66, 0.42), {ride: true, face: carYaw(f) + Math.PI + 0.1, gaze: t > W.fastest - 0.15 && t < W.drives - 0.1 ? add(capt, [0, 1.15, 0]) : 'cam',
    ...act(t, [[W.and - 1, 'hips', 'smirk'], [W.rest, 'hips', 'happy'], [W.fastest, 'hips', 'proud'], [W.drives, 'hips', 'happy']])});
}
export function people(f: number, put: Put): void { (f < F_HIRE ? law : f < F_DRIVE ? hire : drive)(f, put); }

export const marks = (f: number, cam: THREE.Vector3): React.ReactNode => {
  const t = f / 30, h = hammerAt(t);
  if (f >= F_DRIVE) return <>
    <DutyBoard p={carPoint(f, 0.3, carAt(f).legs + BOARD_UP, -DECK_L / 2 - 0.1)} yaw={carYaw(f) + Math.PI} />
    <SwimCow p={cowAt(f)} t={t} s={COW_S} />
  </>;
  const sheet = <Notice f={f} nail={NAIL} on={ROW_ON} shake={h.blow >= 0 ? Math.exp(-h.blow * 14) * Math.cos(h.blow * 60) : 0} />;
  const steps = <><Ladder p={[OFFICIAL_P[0], SHELF_Y, OFFICIAL_P[2]]} h={STEP_H} /><Locker p={CHEST_P} rot={[0, CHEST_YAW, 0]} h={CHEST_H} /><Locker p={SEAT_P} rot={[0, 0.2, 0]} h={SEAT_H} /><SpareRolls p={add(CHEST_P, [0, CHEST_H + 0.03, 0])} yaw={CHEST_YAW} /></>;
  if (f >= F_HIRE) return <>
    {sheet}<HullMark f={f} />{steps}
    <HireSand />
    <WornSign p={CAPT_H} face={CAPT_FACE} swing={slapSwing(t)} hired={t < SLAP ? 0 : cl((t - SLAP) * 30 / 3 + 0.34)} />
    {t < SLAP && <group position={lerp3(add(stripHand(t), [0, 0, 0.3]), boardPt(0), slapK(t))} rotation={[0, CAPT_FACE + 1.25 * (1 - slapK(t)), TILT * slapK(t)]}><HiredStrip /></group>}
    {t >= SLAP && t < SLAP + 0.25 && <Impact p={boardPt(0)} age={t - SLAP} cam={cam} size={0.45} col="#fff3c8" />}
  </>;
  return <>
    {sheet}<HullMark f={f} />{steps}
    <WornSign p={SIT_AT} face={SIT_FACE} />
    <GroundShade p={[OFFICIAL_P[0], SHELF_Y + 0.012, OFFICIAL_P[2]]} w={1.5} d={1.4} />
    <Hammer hand={h.hand} head={h.head} />
    {h.blow >= 0 && h.blow < 0.25 && <Impact p={add(NAIL, [0, 0, 0.12])} age={h.blow} cam={cam} size={0.3} col="#fff3c8" />}
  </>;
};

// ---------------------------------------------------------------- the sand in front of the hiring
/** what the tide left between the lens and the two men, across the picture's lower third (under the captions):
 *  [metres right of the picture's middle, metres toward the lens from the captain, 0 a starfish / 1 a stone, size, turn] */
const HIRE_LYING: [number, number, 0 | 1, number, number][] = [[-0.45, 1.0, 0, 0.08, 0.4], [0.5, 1.2, 1, 0.2, 0.3], [0.4, 1.8, 0, 0.07, 1.3], [-0.35, 1.75, 1, 0.16, 1.1],
  [-0.1, 2.0, 0, 0.06, 2.0], [0.2, 0.75, 1, 0.18, 2.2], [-0.65, 0.6, 0, 0.08, 0.9]];
const hireAt = (right: number, near: number, up: number): V3 => [CAPT_H[0] + 0.44 + right, SHELF_Y + up, CAPT_H[2] + near];
const HireSand: React.FC = () => <>
  <Pool p={hireAt(0.22, 1.5, 0.012)} l={0.55} w={0.26} yaw={0.3} />
  {HIRE_LYING.map(([right, near, kind, size, yaw], i) => (kind
    ? <Stone key={i} p={hireAt(right, near, 0.02)} s={size} yaw={yaw} col={i % 2 ? '#b8b4a2' : '#a9a79b'} />
    : <Starfish key={i} p={hireAt(right, near, 0.02)} s={size} yaw={yaw} col={i % 2 ? '#d9a441' : '#d8604a'} />))}
</>;

// ---------------------------------------------------------------- the camera
/** the last picture's lens stands still on the land side, ahead of the car: the car wades into its middle. It is as
 *  high as the two men's chins, so neither the wheel, the bulwark nor the board on it comes near their faces */
const WIDE = carPoint(F(W.slow), 0, 0, 0), WIDE_AT = fs(F(W.slow) - 4), PULL = WIDE_AT - W.drives;
const C = lenses('karma', {
  // the sheet fills the upper picture, the official at its nail, the builder large under it, the grounded steamer behind
  law: aim([NAIL[0] + 0.52, SHELF_Y + 1.6, NAIL[2] + 6.4], [NAIL[0] + 0.52, SHELF_Y + 1.15, NAIL[2]], 53),
  hire: aim([CAPT_H[0] + 0.45, SHELF_Y + 1.25, CAPT_H[2] + 3.6], [CAPT_H[0] + 0.43, SHELF_Y + 0.38, CAPT_H[2]], 53),
  wide: aim([WIDE[0] + 15, SHELF_Y + 9.6, WIDE[2] + 11], [WIDE[0] + 1.8, SHELF_Y + 4.9, WIDE[2] + 0.4], 60),
});
export const PROPS = C.props;
const TWO = ['oldman', 'youngman'];
export const TAKES: Take[] = [
  {name: 'karma', keys: [C.key(opens('law'), 'law', {push: 1.02})]},
  {name: 'karma_hire', keys: [C.key(at(F_HIRE), 'hire', {push: 1.07, dof: 2})]},
  // the two men at the wheel through "the fastest captain on the coast"; on "drives a train" the picture eases back and
  // has come to rest before "Slow": nothing moves the lens in the last second
  {name: 'karma_drive', keys: [K(opens('end'), TWO, 'MS', 80, 8, 30, {arc: 0, sy: 0.25, push: 1.04, dof: 3}), C.key(WIDE_AT, 'wide', {move: 'dolly', dur: PULL, lead: PULL, push: 1.0})]},
];
