// 23 beat race (parts race, mile1, mile2, mile3): "Race day. The steamer thunders off, and the train wades after it, slow as
// a cow. Mile one: the water is ten feet deep. Mile two: five feet. Mile three: two." Keyed to voice take 4.
// race: three pictures. The start line, close and low, bow-on to both machines under the banner; from "thunders" the
//   captain at his bow rail, one arm thrust up and ahead, while the train falls away behind him, and from "wades" his
//   look back at it with a smirk; from "slow" the train alone, wading, with a cow swimming in front at the same speed.
// mile1..3: one template three times: the panel, the depth pole (the same 11 ft pole, 6 ft marked in yellow), the depth on
//   its number, somebody in the water, and her hull with NEEDS 6 FT running past behind them. In mile 3 a line joins the
//   pole's 6 to the board on her hull and an arrow drops from it to the water at 2.
// Everybody is `calm`: poses are held and change on words.
import React from 'react';
import type * as THREE from 'three';
import {T} from '../../../engine/core/clock';
import {partAt, type Part} from '../look';
import {DECK_L} from '../../../engine/kits/seaside/train';
import {carAt, levelAt, onFront, steamerAt, steamerPoint, FT, LANE_Z} from '../layout';
import {STEAMER} from '../steamer';
import {act, inReach, lerp3, ramp, riders, CAPTAIN, INVENTOR, FISHERMEN, KIDS, GENTS, LADIES, type CardLook, type Mark, type PersonO, type Put, type V3} from './kit';
import {aim, K, lenses, opens, type Take} from './cam';
import {Banner, CurlyArrow, Panel, Plate, Splash, SPLASH_FRAMES, Tag} from './lib';
import {Bubbles, Floats, GullBuoy, MarkedPole, RowBoat, SwimCow} from './race_props';
import {FoamDisc, Ring} from './water';

const W = {day: T('race', 'day'), thunders: T('race', 'thunders'), wades: T('race', 'wades'), slow: T('race', 'slow'), cow: T('race', 'cow')};

/** the cuts: just before "thunders", and in the breath before "slow" */
const HELM = W.thunders - 4 / 30, SLOW = W.slow - 4 / 30;

// ---------------------------------------------------------------- the mark on her hull
/** on the black of her side, just ahead of the paddle box: the mark's middle in her own frame, and the board's turn: her
 *  side draws in toward the bow and leans out toward the deck (read off the model's mesh) */
const MARK: V3 = [3.55, 1.85, 2.3], MARK_TILT = 0.15, MARK_YAW = 0.12;
/** the mark painted on her land side */
export const HullMark: React.FC<{f: number}> = ({f}) => { const s = steamerAt(f);
  return <Plate p={steamerPoint(f, ...MARK)} rot={[s.roll + MARK_TILT, MARK_YAW, -s.pitch]} text="NEEDS 6 FT" w={2.3} h={0.62} />; };

// ---------------------------------------------------------------- the counted test
type Mile = {part: Part; word: number; num: number; ft: number; look: CardLook; who: string; under: number; pole: V3; body: V3; marks: Mark[]};
/** feet of the one depth pole, its foot on the sea bed: 1 ft stands dry at mile 1, 6 at mile 2, 9 at mile 3 */
const POLE_FT = 11;
/** the frame after the number at which her mark stands in the middle of the picture */
const MARK_AFTER = 3;
/** the pole stands clear of her paddle box; the bather to its right, nearer the lens. `under`: metres of him under the
 *  water. It is staged from the water, not from the bed (a card person is 1.4 m tall: at five feet he would be gone) */
const mile = (part: Part, word: number, num: number, ft: number, look: CardLook, who: string, under: number, faces: Mark[]): Mile => {
  const x = steamerPoint(Math.round(num * 30) + MARK_AFTER, ...MARK)[0] - 1.15, z = LANE_Z + STEAMER.boxHalf + 0.55;
  return {part, word, num, ft, look, who, under, pole: [x, 0, z], body: [x + 1.8, 0, z + 0.35], marks: [[word - 1, faces[0][1], faces[0][2]], [num, faces[1][1], faces[1][2]]]}; };
const M_W = [T('race', 'Mile', 1), T('race', 'Mile', 2), T('race', 'Mile', 3)], M_N = [T('race', 'ten'), T('race', 'five'), T('race', 'two', 2)];
const MILES: Mile[] = [
  mile('mile1', M_W[0], M_N[0], 10, {...FISHERMEN[0], scale: 1.3}, 'man', 1.3, [[0, 'idle', 'worried'], [0, 'idle', 'shock']]),
  mile('mile2', M_W[1], M_N[1], 5, {...FISHERMEN[1], scale: 1.3}, 'man', 0.72, [[0, 'idle', 'neutral'], [0, 'shrug', 'surprised']]),
  mile('mile3', M_W[2], M_N[2], 2, {...KIDS[1], scale: 1.1}, 'kid', 0.55, [[0, 'hips', 'happy'], [0, 'cheer', 'grin']]),
];
const mileAt = (f: number): Mile | undefined => MILES.find((q) => q.part === partAt(f));

// ---------------------------------------------------------------- race day
/** the spectators' boat, across the picture in front of the start line, and who stands in it: [look, name, metres along
 *  the boat, face] */
const BOAT_P: V3 = [14.2, -0.12, -17.65];
/** after the first picture it lies well inshore, out of her way */
const boatAt = (f: number): {p: V3; roll: number} => { const t = f / 30; return {p: [BOAT_P[0], levelAt(f) + BOAT_P[1] + 0.04 * Math.sin(t * 1.9), t < HELM ? BOAT_P[2] : -4], roll: 0.05 * Math.sin(t * 2.3)}; };
const CROWD: [CardLook, string, number, number][] = [[GENTS[1], 'clerk', -0.86, 2.5], [LADIES[1], 'woman', -0.3, 0.7], [KIDS[0], 'kid', 0.27, 2.2], [GENTS[0], 'teacher', 0.76, 0.9]];
/** the cow swims ahead of the car on its land side, at the car's own speed */
const cowAt = (f: number): V3 => [carAt(f).z + DECK_L / 2 + 7.6, levelAt(f), -11.0];
/** the start line: the banner's two posts stand on the sea bed, wide enough for both machines */
const LINE_X = 4.8, LINE_TOP = 12.4, CLOTH: [number, number] = [-11.2, -21.0], POSTS = [-8.6, -25.2];
/** where her paddles bite as she leaves */
const BITE: V3[] = [-1, 1].map((k) => { const p = steamerPoint(Math.round(W.thunders * 30), 1.4, 1.1, k * 3.3); return p; });

/** he grows more worried each mile: [second, act, face] by the feet of water */
const CAPT_MILE: Record<number, Mark[]> = {10: [[M_W[0] - 1, 'hips', 'smug'], [M_N[0], 'hips', 'proud']], 5: [[M_W[1] - 1, 'hips', 'neutral'], [M_N[1], 'hips', 'worried']],
  2: [[M_W[2] - 1, 'hips', 'worried'], [M_N[2], 'worry', 'shock']]};

// ---------------------------------------------------------------- the captain at his bow
/** where he stands at the rail and where his land hand holds it, in her own frame */
const BOW: V3 = [5.95, STEAMER.deck + 0.32, 0.9], BOW_HOLD: V3 = [6.1, 3.56, 1.38];
/** his free arm: hanging on his hip, then thrust up and ahead */
const ARM_REST: V3 = [0.28, 0.4, -0.02], ARM_AHEAD: V3 = [0.44, 1.14, 0.2];
/** "full ahead" on "thunders", the look back on "wades": one thrust and one turn, each held */
function helm(f: number): PersonO {
  const t = f / 30, thrust = ramp(t, W.thunders - 0.05, W.thunders + 0.22), back = ramp(t, W.wades - 0.05, W.wades + 0.35);
  return {ride: true, calm: true, face: 1.5 - 0.6 * back, leanAdd: 0.2 * thrust * (1 - back), gaze: back > 0 ? lerp3(steamerPoint(f, 12, 3, 0.9), steamerPoint(f, 9.5, 3, 3.2), back) : steamerPoint(f, 12, 3, 0.9),
    ...act(t, [[W.day - 1, 'hips', 'smug'], [W.thunders, 'hips', 'grin'], [W.wades, 'hips', 'grin']]), track: {hR: lerp3(lerp3(ARM_REST, ARM_AHEAD, thrust), ARM_REST, back)}};
}

// ---------------------------------------------------------------- the people
/** everybody holds their pose: no idle wiggle on top of it */
export const steady = (put: Put): Put => (look, who, p, o) => put(look, who, p, {calm: true, ...o});
/** what each spectator does on "day", one after the other: a pointing arm, a slow wave (1.7 s a cycle), two arms up, one arm up */
const crowdAct = (who: string, t: number): PersonO => {
  if (who === 'clerk') return act(t, [[W.day - 1, 'idle', 'happy'], [W.day + 0.3, 'point', 'grin']]);
  if (who === 'woman') return {...act(t, [[W.day - 1, 'wave', 'happy']]), track: {hR: [0.34 + 0.07 * Math.sin(t * 3.7), 1.08, 0.06]}};
  if (who === 'kid') return act(t, [[W.day - 1, 'hips', 'happy'], [W.day, 'cheer', 'grin']]);
  return {...act(t, [[W.day - 1, 'idle', 'happy'], [W.day + 0.65, 'wave', 'grin']])};
};

export function people(f: number, put0: Put): void {
  const put = steady(put0), t = f / 30, m = mileAt(f), a0 = W.day - 1;
  if (m) put(CAPTAIN, 'oldman', steamerPoint(f, MARK[0], STEAMER.deck, 1.8), {ride: true, face: 0.55, ...act(t, CAPT_MILE[m.ft])});   // right over the painted mark
  else { const p = steamerPoint(f, ...BOW), o = helm(f); put(CAPTAIN, 'oldman', p, {...o, grab: {L: inReach(CAPTAIN, p, o, f, 'L', steamerPoint(f, ...BOW_HOLD))}}); }
  put(INVENTOR, 'youngman', onFront(f, 0.5, -DECK_L / 2 + 0.6), {ride: true, face: 1.35, ...act(t, [[a0, 'hips', 'proud'], [W.wades, 'idle', 'neutral'], [W.cow, 'hips', 'tired']])});
  if (m) put(m.look, m.who, [m.body[0], levelAt(f) - m.under + 0.02 * Math.sin(t * 2.4), m.body[2]], {ride: true, face: 0.15, gaze: 'cam', ...act(t, m.marks)});
  else { const b = boatAt(f); CROWD.forEach(([L, who, along, face]) => put(L, who, [b.p[0], b.p[1] - (who === 'kid' ? 0.1 : 0.45) - along * b.roll, b.p[2] + along], {ride: true, face, ...crowdAct(who, t)})); }
  if (!m) riders(f, put, [[a0, 'wave', 'happy'], [W.slow, 'idle', 'tired']]);
}

const RaceDay: React.FC<{f: number}> = ({f}) => { const t = f / 30, b = boatAt(f), fr = f - Math.round(W.thunders * 30);
  return <>
    {t < HELM && <><Banner a={[LINE_X, LINE_TOP - 2.4, CLOTH[0]]} b={[LINE_X, LINE_TOP - 2.4, CLOTH[1]]} h={2.4} d={2.2} text="RACE DAY" t={t} />
    {POSTS.map((z) => <mesh key={z} position={[LINE_X, (LINE_TOP - 3) / 2, z]} userData={{inkHero: true}}><cylinderGeometry args={[0.12, 0.14, LINE_TOP + 3, 14]} /><meshStandardMaterial color="#f6f3ea" roughness={0.7} /></mesh>)}
    <mesh position={[LINE_X, LINE_TOP, (POSTS[0] + POSTS[1]) / 2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.03, 0.03, POSTS[0] - POSTS[1], 8]} /><meshStandardMaterial color="#b38a52" roughness={0.9} /></mesh></>}
    {t >= SLOW && <Floats a={[16.6, levelAt(f), -9.2]} b={[16.2, levelAt(f), -13.2]} t={t} />}
    <RowBoat p={b.p} yaw={Math.PI / 2} roll={0} />
    <FoamDisc p={b.p} r={1.6} k={0.6} />
    <SwimCow p={cowAt(f)} t={t} s={1.35} />
    {fr >= 0 && fr <= SPLASH_FRAMES && BITE.map((p, i) => <Splash key={i} p={[p[0], levelAt(f), p[2]]} fr={fr} size={1.3} dir={[-0.6, 0, 0]} seed={7 + i} pick={(n) => n % 2 === i} />)}
  </>; };
/** the number stands on the pole at one height over the water in all three pictures */
const TAG_UP = 0.12, TAG_X = 0.86;
/** seconds after the number at which mile 3's line and arrow come: the hull mark has run clear of the pole by then */
const SHOW = 0.2;
const Test: React.FC<{f: number; m: Mile; cam: THREE.Vector3}> = ({f, m, cam}) => { const t = f / 30, i = MILES.indexOf(m), lvl = levelAt(f), on: V3 = [m.pole[0], lvl, m.pole[2]], at: V3 = [m.body[0], lvl, m.body[2]];
  const bed = levelAt(Math.round(m.num * 30)) - m.ft * FT, six = bed + 6 * FT, gapX = m.pole[0] + 0.3;
  return <>
    <MarkedPole p={[m.pole[0], bed, m.pole[2]]} ft={POLE_FT} r={0.13} />
    <FoamDisc p={on} r={0.5} k={0.9} /><Ring p={on} age={(t * 0.9) % 1.2} r0={0.2} r1={1.0} />
    <FoamDisc p={at} r={0.75} k={0.8} /><Ring p={at} age={(t * 0.9 + 0.5) % 1.2} r0={0.3} r1={1.2} />
    {i === 0 && <Bubbles p={[at[0], lvl, at[2] + 0.5]} t={t} />}
    <Floats a={[m.pole[0] - 1.2, lvl, m.pole[2] + 2.4]} b={[m.pole[0] + 3, lvl, m.pole[2] + 2.0]} t={t} />
    <GullBuoy p={[m.pole[0] + 0.85, lvl, m.pole[2] + 2.3]} t={t} />
    <Tag f={f} on={m.num * 30} p={[m.pole[0] + TAG_X, lvl + TAG_UP, m.pole[2] + 0.2]} text={`${m.ft} FT DEEP`} size={0.046} dy={0} />
    {/* mile 3: what she needs against what there is */}
    {i === 2 && t >= m.num + SHOW && <><mesh position={[m.pole[0] + 0.45, six, m.pole[2] + 0.1]}><boxGeometry args={[0.9 * ramp(t, m.num + SHOW - 0.05, m.num + SHOW + 0.1), 0.05, 0.02]} /><meshBasicMaterial color="#ffd23e" /></mesh>
      <CurlyArrow f={f} on={(m.num + SHOW) * 30} from={[gapX, six - 0.04, m.pole[2] + 0.2]} to={[gapX, lvl + 0.42, m.pole[2] + 0.2]} cam={cam} curl={0} r={0.03} /></>}
    {/* the strip stands from the first mile on (+ 99: past its pop); only the lit cell pops, on "Mile" */}
    <Panel f={f + (i ? 99 : 0)} on={opens(m.part) * 30} cells={['MILE 1', 'MILE 2', 'MILE 3']} lit={i} litOn={m.word * 30 + (i ? 99 : 0)} y={0.9} />
  </>; };
export const marks = (f: number, cam: THREE.Vector3): React.ReactNode => { const m = mileAt(f);
  return <><HullMark f={f} />{m ? <Test f={f} m={m} cam={cam} /> : <RaceDay f={f} />}</>; };

// ---------------------------------------------------------------- the camera
/** one framing for the three miles, set from the pole and the water at the number */
const mileLens = (i: number) => { const {pole, num} = MILES[i], sea = levelAt(Math.round(num * 30)), x = pole[0] + 1.02;
  return aim([x, sea + 1.25, pole[2] + 4.3], [x, sea + 0.42, pole[2]], 64); };
const C = lenses('race', {
  start: aim([17.8, 2.2, -18.1], [4, 3.55, -16.6], 72),
  slow: aim([20.3, 1.3, -10.6], [6, 2.4, -12.1], 60),
  m1: mileLens(0), m2: mileLens(1), m3: mileLens(2),
});
export const PROPS = C.props;
export const TAKES: Take[] = [
  {name: 'race', keys: [C.key(opens('race'), 'start', {push: 1.02})]},
  {name: 'race_helm', keys: [K(HELM, 'oldman', 'FS', 104, 4, 66, {sx: 0.38, sy: 0, arc: 0, dof: 1, push: 1.0})]},
  {name: 'race_slow', keys: [C.key(SLOW, 'slow', {push: 1.05})]},
  {name: 'race_mile1', keys: [C.key(opens('mile1'), 'm1', {push: 1.03})]},
  {name: 'race_mile2', keys: [C.key(opens('mile2'), 'm2', {push: 1.03})]},
  {name: 'race_mile3', keys: [C.key(opens('mile3'), 'm3', {push: 1.03})]},
];
