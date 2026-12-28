// 23 beat turn (parts hull, truck): "A boat needs deep water to float. A train only needs ground to stand on." Keyed to
// voice take 5. The reason in two held pictures joined by one blurred whip, both in the last foot of clear water the tide
// has left (world.ts EBB_FT; the set shows bare sand there, this beat draws the water itself).
//   hull   her bow quarter from the land side, her keel on the sand, the water a foot deep at her side, the captain on
//          his bow rail. On "needs" a dashed line draws itself along her hull at the six feet she needs; on "deep" a red
//          arrow spans from the water up to that line, with the tag NEEDS DEEP WATER.
//   truck  from "A train": the whole car from ahead, walking on: its wheels on the rails on the sea bed, its legs up to
//          the car above the water. On "only" a red arrow comes down between the front trucks to the ground, a red
//          stroke under the wheels; on "ground" the tag NEEDS ONLY GROUND. (Her paddle box stands at the picture's right
//          edge: she lies beside the rails there.)
import React from 'react';
import type * as THREE from 'three';
import {T} from '../../../engine/core/clock';
import {FOOT_Z, DECK_L} from '../../../engine/kits/seaside/train';
import {RAIL_GAUGE, SHELF_Y} from '../../../engine/kits/seaside/shore';
import {partAt} from '../look';
import {carPoint, onFront, steamerPoint, EBB_FT, FT, STEAMER_NEEDS} from '../layout';
import {act, inReach, riders, CAPTAIN, INVENTOR, type PersonO, type Put, type V3} from './kit';
import {aim, lenses, opens, type Take} from './cam';
import {HullMark} from './race';
import {capD, HOLD, RAIL} from './stick';
import {Tag} from './lib';
import {FoamDisc, Ring} from './water';
import {CutSea, LevelLine, SpanArrow, Starfish, Stone} from './turn_props';

const W = {needs: T('turn', 'needs', 1), deep: T('turn', 'deep'), float: T('turn', 'float'), only: T('turn', 'only'), ground: T('turn', 'ground')};
const HW = RAIL_GAUGE / 2, RAD = Math.PI / 180, F = (t: number) => Math.round(t * 30);
/** the water in both pictures, and the water she needs: metres over the sand */
const WATER = EBB_FT * FT, SEA = SHELF_Y + WATER;
/** a place by a point on the sand, as a lens at azimuth az sees it: metres to the right on the picture, toward the lens, up */
const near = (o: V3, az: number, right: number, fwd: number, up = 0.02): V3 =>
  [o[0] + right * Math.cos(az) + fwd * Math.sin(az), o[1] + up, o[2] - right * Math.sin(az) + fwd * Math.cos(az)];
/** a lens `far` metres from a point on the sand at azimuth az: its height over the sand, the height it looks at, its field */
const lensAt = (o: V3, az: number, far: number, up: number, look: number, fov: number) =>
  aim([o[0] + far * Math.sin(az), SHELF_Y + up, o[2] + far * Math.cos(az)], [o[0], SHELF_Y + look, o[2]], fov);

/** what lies in the shallows: [metres right, metres toward the lens, 0 a starfish / 1 a stone, size, turn]. No weed: in
 *  close pictures it read as dirt in the water */
type Lying = [number, number, 0 | 1, number, number];
const STAR_COLS = ['#d8604a', '#d9a441'];
const Shallows: React.FC<{o: V3; az: number; things: Lying[]}> = ({o, az, things}) => <>
  {things.map(([right, fwd, kind, s, yaw], i) => (kind
    ? <Stone key={i} p={near(o, az, right, fwd, 0.03)} s={s} yaw={yaw} col={i % 2 ? '#b8b4a2' : '#a9a79b'} />
    : <Starfish key={i} p={near(o, az, right, fwd, 0.03)} s={s} yaw={yaw} col={STAR_COLS[i % 2]} />))}</>;

// ---------------------------------------------------------------- picture 1: her hull on the sand
const AZ_HULL = 50 * RAD, FAR_HULL = 15;
/** a point on the sand under her land side, near the bow (she lies still by now: world.ts steamerAt) */
const hullAt = (f: number): V3 => { const q = steamerPoint(f, 4.6, 0, 1.2); return [q[0], SHELF_Y, q[2]]; };
const HULL: V3 = hullAt(F(W.deep));
/** the plane the marks stand in: metres toward the lens from her side, so they lie in front of the hull */
const MARKS_FWD = 1.3;
/** the dashed level starts clear of her painted mark and ends near her stem (metres right of HULL on the picture) */
const LEVEL_FROM = -0.6, LEVEL_TO = 2.75;
/** on both sides of the far rail, which crosses the lower picture from the left to the lower right; none on its blocks */
const HULL_LYING: Lying[] = [[-1.2, 4.0, 0, 0.17, 0.4], [2.2, 1.7, 1, 0.34, 0.3], [1.0, 5.9, 0, 0.14, 1.3], [-2.3, 2.6, 1, 0.42, 1.1], [-1.7, 6.2, 0, 0.12, 2], [1.9, 4.4, 1, 0.3, 2.2], [1.3, 7.2, 1, 0.45, 0.7], [-0.3, 7.9, 0, 0.16, 0.9]];

type M = {f: number; cam: THREE.Vector3};
const Hull: React.FC<M> = ({f, cam}) => { const t = f / 30, foot = near(HULL, AZ_HULL, -0.4, 0.25, WATER), span = near(HULL, AZ_HULL, 1.0, MARKS_FWD, 0);
  return <><CutSea t={t} at={HULL} yaw={AZ_HULL} level={SEA} front={FAR_HULL - 3.5} /><Shallows o={HULL} az={AZ_HULL} things={HULL_LYING} />
    {/* the last of the sea laps at her side */}
    <FoamDisc p={foot} r={0.7} k={0.7} />{[0, 0.6].map((d) => <Ring key={d} p={foot} age={(t * 0.9 + d) % 1.2} r0={0.3} r1={1.3} />)}
    <LevelLine f={f} on={F(W.needs)} a={near(HULL, AZ_HULL, LEVEL_FROM, MARKS_FWD, STEAMER_NEEDS)} b={near(HULL, AZ_HULL, LEVEL_TO, MARKS_FWD, STEAMER_NEEDS)} />
    <SpanArrow f={f} on={F(W.deep)} both a={[span[0], SEA + 0.06, span[2]]} b={[span[0], SHELF_Y + STEAMER_NEEDS - 0.07, span[2]]} cam={cam} r={0.05} />
    <Tag f={f} on={F(W.deep)} p={near(HULL, AZ_HULL, 1.1, MARKS_FWD, STEAMER_NEEDS + 0.5)} text="NEEDS DEEP WATER" size={0.045} dy={0} /></>; };

// ---------------------------------------------------------------- picture 2: the car on its rails
const AZ_TRUCK = 80 * RAD, FAR_TRUCK = 26.5;
/** the sand between its front trucks (it walks on toward the lens at a cow's pace) */
const frontAt = (f: number): V3 => { const q = carPoint(f, 0, 0, -FOOT_Z); return [q[0], SHELF_Y, q[2]]; };
/** the lens is set for the word the tag lands on */
const TRUCK: V3 = frontAt(F(W.ground));
/** the red stroke under the front wheels is wider than the rails' gauge */
const STROKE = RAIL_GAUGE + 1.2;
/** metres over the sand: the arrow's tail, and the tag above it (clear of the wheels and the rails) */
const ARROW_UP = 1.95, TAG_UP = 2.4;
/** clear of the two rails, which run from the wheels to the picture's right edge; the last three lie near the lens, in
 *  the picture's lower third */
const TRUCK_LYING: Lying[] = [[-0.6, 9, 0, 0.28, 0.4], [-1.3, 12, 1, 0.8, 0.3], [-0.5, 14.5, 0, 0.24, 1.3], [-0.6, 16.5, 1, 0.6, 1.1], [0.45, 17.6, 0, 0.2, 2], [-1.9, 6, 1, 0.9, 2.2],
  [0.3, 18, 0, 0.18, 0.6], [-0.8, 20, 1, 0.5, 1.7], [0.9, 20.5, 0, 0.16, 2.6]];

const Truck: React.FC<M> = ({f, cam}) => { const t = f / 30, o = frontAt(f), mid = near(o, AZ_TRUCK, 0, 0.9, 0);
  return <><CutSea t={t} at={TRUCK} yaw={AZ_TRUCK} level={SEA} front={FAR_TRUCK - 1.2} /><Shallows o={TRUCK} az={AZ_TRUCK} things={TRUCK_LYING} />
    {/* the water stands round the stone blocks under its front wheels */}
    {[-1, 1].map((k) => { const q = carPoint(f, k * HW, 0, -FOOT_Z), at: V3 = [q[0], SEA, q[2]];
      return <React.Fragment key={k}><FoamDisc p={at} r={0.6} k={0.8} /><Ring p={at} age={(t * 0.9 + (k + 1) * 0.3) % 1.2} r0={0.3} r1={1.1} /></React.Fragment>; })}
    <SpanArrow f={f} on={F(W.only)} a={[mid[0], SHELF_Y + ARROW_UP, mid[2]]} b={[mid[0], SHELF_Y + 0.1, mid[2]]} cam={cam} r={0.07} line={STROKE} />
    <Tag f={f} on={F(W.ground)} p={[mid[0], SHELF_Y + TAG_UP, mid[2]]} text="NEEDS ONLY GROUND" size={0.045} dy={0} /></>; };

export const marks = (f: number, cam: THREE.Vector3): React.ReactNode =>
  <><HullMark f={f} />{partAt(f) === 'hull' ? <Hull f={f} cam={cam} /> : <Truck f={f} cam={cam} />}</>;

// ---------------------------------------------------------------- the people
/** how far he stoops over the rail (where beats/stick.tsx left him) */
const STOOP = 0.19;
export function people(f: number, put: Put): void {
  const t = f / 30, t0 = opens('hull') - 1, p = steamerPoint(f, ...RAIL), hat = capD(t);
  // the captain hangs on his bow rail, capless, and looks down at the sand she sits on
  const o: PersonO = {ride: true, face: 0.75, leanAdd: STOOP, gaze: near(HULL, AZ_HULL, 1.5, 2.5, 0), ...act(t, [[t0, 'worry', 'worried'], [W.float, 'worry', 'sad']]), ...(hat ? {hatOff: hat} : {})};
  put(CAPTAIN, 'oldman', p, {...o, grab: {R: inReach(CAPTAIN, p, o, f, 'R', steamerPoint(f, ...HOLD.R)), L: inReach(CAPTAIN, p, o, f, 'L', steamerPoint(f, ...HOLD.L))}});
  put(INVENTOR, 'youngman', onFront(f, 0.5, -DECK_L / 2 + 0.6), {ride: true, face: 0.9, ...act(t, [[t0, 'idle', 'neutral'], [W.ground, 'hips', 'smirk']])});
  riders(f, put, [[t0, 'idle', 'happy']]);
}

// ---------------------------------------------------------------- the camera
const C = lenses('turn', {
  // 15 m off her bow quarter, well over the sand: the far rail lies under her waterline on the picture, not across it
  hull: lensAt(near(HULL, AZ_HULL, 0.3, 0, 0), AZ_HULL, FAR_HULL, 2.85, 0.75, 38),
  // from ahead and low, beside the rails: the sand under the wheels just above the captions, the whole car over it
  truck: lensAt(TRUCK, AZ_TRUCK, FAR_TRUCK, 1.4, 2.56, 38),
});
export const PROPS = C.props;
export const TAKES: Take[] = [
  {name: 'turn', keys: [C.key(opens('hull'), 'hull', {push: 1.04})]},
  {name: 'turn_truck', keys: [C.key(opens('truck'), 'truck', {push: 1.0})]},
];
