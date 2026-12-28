// 23 the world's moving state, per frame: the tide (tideK, levelAt), the car (carAt), the steamer (steamerAt), and points
// on the two machines (carPoint, onDeck, onFront, steamerPoint). Everything here is a pure function of the frame, read by
// the stage, the camera, the marks, the three.js set and the Blender take, so all of them agree.
// World: x along the coast (east = the race's way), y up, the sea at -z, the land at +z. Metres.
import * as THREE from 'three';
import {T} from '../../engine/core/clock';
import {tideAt, groundY, CLIFF_X, CLIFF_Z, SHELF_Y, COAST_Z} from '../../engine/kits/seaside/shore';
import {trainFrame, topDeckY, deckY} from '../../engine/kits/seaside/train';
import {partAt, PART_START, type Part} from './look';
import {STEAMER_DRAFT, STEAMER_NEEDS, STEAMER} from './steamer';

export type V3 = [number, number, number];
export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (u: number) => { u = cl(u); return u * u * (3 - 2 * u); };
/** 0 before second a, 1 after second b, eased between */
export const ramp = (t: number, a: number, b: number) => sm((t - a) / Math.max(1e-3, b - a));
/** a part's first second */
export const partStart = (p: Part): number => PART_START.find(([n]) => n === p)![1];

/** the words the world moves on (seconds, the voice's clock) */
export const WW = {
  drove: T('hook', 'drove'), sea: T('hook', 'sea'),
  knocks: T('storm', 'knocks'), flat: T('storm', 'flat'),
  longer: T('rebuild', 'longer'), legs: T('rebuild', 'legs'),
  thunders: T('race', 'thunders'), off: T('race', 'off'),
  ten: T('race', 'ten'), five: T('race', 'five'), two: T('race', 'two', 2),
  tide: T('stick', 'tide'), out: T('stick', 'out'), sticks: T('stick', 'sticks'),
};

// ---------------------------------------------------------------- the ground under the race
/** the sand shelf under the cliffs reaches only to z -18 in the kit, and the steamer (8 m over her paddle boxes) needs a
 *  lane of her own seaward of the rails: this bank carries the same sand on to z -34.
 *  [centre x, y, z, width, height, depth], drawn by set.tsx and built by set.py */
export const SANDBAR: number[] = [CLIFF_X + 110, SHELF_Y - 0.5, -26, 220, 1, 16];
const BAR_Z = SANDBAR[2] - SANDBAR[5] / 2;
/** the ground's height at a place: the shelf and its bank east of the cliff's corner, else the beach, bank and seabed */
export const bedAt = (x: number, z: number): number => (x > CLIFF_X && z < CLIFF_Z && z > BAR_Z ? SHELF_Y : groundY(z));

// ---------------------------------------------------------------- the tide
export const TIDE = 0.65, LEVEL = tideAt(TIDE);
/** the kit's tide k that puts the sea at a level (shore.tsx tideAt: level = -2.4 + 2.15 k) */
const kOf = (level: number) => (level + 2.4) / 2.15;
/** the counted test, in metres of water: 10 ft, 5 ft, 2 ft */
export const FT = 0.3048;
/** mile 1 runs over the open seabed (y -3), miles 2 and 3 over the shelf (y -2.2). Mile 1 is 9.8 ft, not 10: at a full
 *  10 ft the sea stands 5 cm over the beach's top and its straight end shows on the shingle */
export const RACE_K = {ten: kOf(-0.02), five: kOf(SHELF_Y + 5 * FT), two: kOf(SHELF_Y + 2 * FT), dry: 0};
/** (stick builder) the feet of water left when the tide has gone out under the steamer (the stick beat's pole reads it,
 *  the turn beat draws it), and the kit's tide k for it */
export const EBB_FT = 1, EBB_K = kOf(SHELF_Y + EBB_FT * FT);
export function tideK(f: number): number {
  const t = f / 30, K = RACE_K;
  switch (partAt(f)) {
    case 'hook': case 'stake': case 'rival': case 'calm': return TIDE;
    case 'storm': return 0.75;
    case 'wreck': return 0.62;     // the wreck lies in the surf, water round it (at 0.3 its place was dry sand)
    case 'rebuild': return 0.12;   // low water: the feet stand on wet sand
    case 'race': case 'mile1': return K.ten;
    // the sea falls between the miles: most of each drop is over before that mile's number is said
    case 'mile2': return K.ten + (K.five - K.ten) * ramp(t, partStart('mile2') - 0.4, WW.five - 0.3);
    case 'mile3': return K.five + (K.two - K.five) * ramp(t, partStart('mile3') - 0.2, WW.two - 0.1);
    // (stick builder) "The tide is going out": the sea falls on from mile 3's two feet to EBB_FT, from "tide" to just after "out"
    case 'stick': return K.two + (EBB_K - K.two) * ramp(t, WW.tide - 0.1, WW.out + 0.4);
    // (turn builder) the explanation pair: the set shows bare sand, beats/turn.tsx draws that last foot of clear water itself
    case 'hull': case 'truck': return K.dry;
    // no frame is in these since voice take 5 (look.ts PART_START)
    case 'wade': case 'ebb': return EBB_K;
    case 'payoff': case 'law': return K.dry;
    case 'end': return K.two;   // the last scene is another day: the car rolls through two feet of water
  }
}
export const levelAt = (f: number): number => tideAt(tideK(f));

// ---------------------------------------------------------------- the car
/** the legs as first built, and the longer ones bolted on (m) */
export const LEGS = 5.6, LEGS2 = 6.6;
/** knocked over it falls to -x and settles this deep into the surf */
export const TIP_AT = -1, WRECK_SINK = 0.9;
/** the car as the seaside kit's SeaTrain takes it. z: its middle along the rails (on the coast line: world x).
 *  rise: only the Blender twin's (the tall car lifted as its legs grow) */
export type Car = {z: number; legs: number; tip?: number; sway?: number; coast?: boolean; wheel?: boolean; rise?: number; sink?: number};
/** hook: on the dry rails until "drove", the front wheels (z - 2.6) reach the surf line (z -4.67) exactly on "sea",
 *  then the water slows it to where it stands until the storm */
const Z0 = 2.0, Z_SEA = -2.07, Z_STAND = -9;
export function hookZ(t: number): number {
  const run = WW.sea - WW.drove, v = 2 * (Z0 - Z_SEA) / run, left = Z_SEA - Z_STAND;
  if (t <= WW.sea) return Z0 - (Z0 - Z_SEA) * cl((t - WW.drove) / run) ** 2;
  return Z_SEA - left * (1 - Math.exp(-v * (t - WW.sea) / left));
}
/** the race: the start line, then "slow as a cow" (m/s, a slow walk). At each whip to a new mile it stands further on */
export const START_X = 3.5, COW = 1.1;
const CAR_X: Partial<Record<Part, number>> = {race: 0, mile1: 28, mile2: 56, mile3: 60};
/** from "stops" on one unbroken walk along the shelf: past the stuck steamer (x 80) on "past", at rest for the law */
const SHELF_X0 = 66;
function coastX(t: number, part: Part): number {
  const x0 = CAR_X[part];
  if (part === 'race') return Math.max(0, COW * (t - WW.off - 0.4));
  if (x0 !== undefined) return x0 + COW * (t - partStart(part));
  if (part === 'end') return 97 + 1.3 * (t - partStart('end'));   // the closing run, east of the grounded steamer
  return SHELF_X0 + COW * (Math.min(t, partStart('law') - 0.5) - partStart('stick'));
}
export function carAt(f: number): Car {
  const t = f / 30, part = partAt(f), s = 0.012 * Math.sin(t * 2.1);
  switch (part) {
    case 'hook': case 'stake': case 'rival': case 'calm': return {z: hookZ(t), legs: LEGS, sway: s * ramp(t, WW.drove, WW.sea)};
    // the squall rocks it on its legs, the wave hits on "knocks", it lies on its side on "flat"
    case 'storm': { const k = ramp(t, WW.knocks - 0.03, WW.flat + 0.05);
      return {z: Z_STAND, legs: LEGS, tip: TIP_AT * k, sway: (1 - k) * (0.03 * Math.sin(t * 3.3) + 0.02 * Math.sin(t * 7.1)), sink: WRECK_SINK * ramp(t, WW.flat - 0.1, WW.flat + 0.5)}; }
    case 'wreck': return {z: Z_STAND, legs: LEGS, tip: TIP_AT + 0.012 * Math.sin(t * 2.6), sink: WRECK_SINK};
    case 'rebuild': { const u = ramp(t, WW.longer - 0.05, WW.legs + 0.2); return {z: Z_STAND, legs: LEGS + (LEGS2 - LEGS) * u, rise: u}; }
    case 'law': return {coast: true, z: coastX(t, part), legs: LEGS2};
    case 'end': return {coast: true, z: coastX(t, part), legs: LEGS2, wheel: true, sway: s};
    default: return {coast: true, z: coastX(t, part), legs: LEGS2, sway: s};
  }
}
/** a point of the car's own frame (x across, y up from its base, z along, the front at -z) in the world */
export function carPoint(f: number, x: number, y: number, z: number): V3 {
  const fr = trainFrame(carAt(f)), m = new THREE.Matrix4().compose(new THREE.Vector3(...fr.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...fr.r)), new THREE.Vector3(1, 1, 1));
  return new THREE.Vector3(x, y, z).applyMatrix4(m).toArray() as V3;
}
/** the car's facing (its front is its -z): 0 on the beach, -pi/2 on the coast line, where its local +x is the land side */
export const carYaw = (f: number): number => (carAt(f).coast ? -Math.PI / 2 : 0);
/** a place on the upper deck, and on the main deck (its open front platform is z -2.2 .. -3.2), leaning with the car */
export const onDeck = (f: number, x: number, z: number): V3 => carPoint(f, x, topDeckY(carAt(f).legs), z);
export const onFront = (f: number, x: number, z: number): V3 => carPoint(f, x, deckY(carAt(f).legs), z);
/** the lifebelt the captain threw, hung on the car's side from the rebuild on (the +x side: the land side on the coast):
 *  its middle and its turn */
export const beltOnCar = (f: number): {p: V3; rot: V3; s: number; hook: boolean} => ({p: carPoint(f, 2.02, carAt(f).legs + 1.35, 0.4), rot: [0, carYaw(f) + Math.PI / 2, 0], s: SIGN_S, hook: true});
/** the scrap sign is drawn 1.5x everywhere (wreck, car, throw, the captain's neck), so the board reads on a phone */
export const SIGN_S = 1.5;
/** the front wheels' splash on "sea": on the water between the front trucks */
export const splashAt = (): V3 => [0, LEVEL + 0.05, Z_SEA - 2.6];

// ---------------------------------------------------------------- the steamer
/** her lane: 1.3 m of water between the car's side and her paddle box */
export const LANE_Z = COAST_Z - 1.95 - STEAMER.boxHalf - 1.3;
/** her moorings alongside the pier's east side, bow out to sea; and where she runs aground */
export const MOOR: V3 = [-23, 0, -30], STOP_X = 80;
/** her middle at the start line, so her bow and the car's front stand level */
const X_START = START_X - STEAMER.len / 2;
/** miles 1 to 3: [x at the part's start, m/s]: ahead of the car all the way, slower as the water drops under
 *  STEAMER_NEEDS (she starts to drag); mile 3 and "stick" are one run that ends at STOP_X on "sticks" (dragX) */
// (race builder) 3 m/s in every mile so the hull mark stays in the counted-test framing as long as in mile 3
const RUN1: [number, number] = [42.7, 3], RUN2: [number, number] = [62.5, 3], V3_DRAG = 3;
/** her middle along the lane at second t */
function steamerX(t: number, part: Part): number {
  if (part === 'race') { const u = Math.max(0, t - WW.thunders), hit = 0.8;   // gathers way over 0.8 s, then 9 m/s
    return X_START + 9 * (u < hit ? u * u / (2 * hit) : u - hit / 2); }
  if (part === 'mile1') return RUN1[0] + RUN1[1] * (t - partStart('mile1'));
  if (part === 'mile2') return RUN2[0] + RUN2[1] * (t - partStart('mile2'));
  return dragX(t);
}
/** (stick builder) mile 3 and the stick beat are one run that ends at STOP_X on "sticks": V3_DRAG until the stick beat
 *  opens, then she drags slower and slower as the water falls (most of the way lost at once, so her NEEDS 6 FT mark is
 *  slow enough to read beside the pole) and still makes V_LAST m/s when her bow digs in */
const V_LAST = 1.5;
function dragX(t: number): number {
  const run = WW.sticks - partStart('stick'), left = Math.max(0, WW.sticks - t);
  if (left > run) return STOP_X - run * (V_LAST + (V3_DRAG - V_LAST) / 3) - V3_DRAG * (left - run);
  return STOP_X - V_LAST * left - (V3_DRAG - V_LAST) * left ** 3 / (3 * run * run);
}
/** p: her lowest point amidships. rotY: her turn (pi = bow east, -pi/2 = bow out to sea). roll: radians, + = leaning
 *  toward the land when she heads east. pitch: + = bow down. smoke: 0 none .. 1 full. speed: m/s along the lane */
export type Steamer = {p: V3; rotY: number; roll: number; pitch: number; smoke: number; speed: number; aground: boolean};
const RACING: Part[] = ['race', 'mile1', 'mile2', 'mile3', 'stick'];
export function steamerAt(f: number): Steamer {
  const t = f / 30, part = partAt(f), level = levelAt(f), racing = RACING.includes(part), east = racing || partStart(part) > partStart('race');
  const x = east ? steamerX(t, part) : MOOR[0], z = east ? LANE_Z : MOOR[2], bed = bedAt(x, z);
  const afloat = level - STEAMER_DRAFT, aground = afloat <= bed, rough = part === 'storm' ? 3 : 1;
  const wave = aground ? 0 : rough * (0.04 * Math.sin(t * 1.3)), y = Math.max(bed, afloat + wave);
  const speed = racing && t < WW.sticks ? (steamerX(t + 1 / 60, part) - steamerX(t - 1 / 60, part)) * 30 : 0;
  // (stick builder) "sticks": the bow digs in over 4 frames and eases half way back, with no rocking; then she heels
  // slowly toward the land as she settles on the sand, and lies so in every part after
  const stuck = (east && !racing) || part === 'stick', d = t - WW.sticks;
  const jolt = stuck && d >= 0 ? (0.025 + 0.03 * Math.exp(-d * 2.5)) * cl(d * 8) : 0;
  const surge = part === 'race' ? -0.05 * ramp(t, WW.thunders, WW.thunders + 0.3) * (1 - ramp(t, WW.off + 0.5, WW.off + 1.5)) : 0;   // the bow lifts as she pulls away
  const lean = stuck ? 0.11 * ramp(t, WW.sticks + 0.3, WW.sticks + 1.3) : 0;
  const smoke = !east ? (part === 'storm' || part === 'wreck' ? 0 : 0.35) : part === 'race' ? 0.4 + 0.6 * ramp(t, WW.thunders - 0.2, WW.thunders + 0.2)
    : part === 'stick' ? 1 - 0.7 * ramp(t, WW.sticks + 0.3, WW.sticks + 1) : racing ? 0.9 : partStart(part) < partStart('payoff') ? 0.3 : 0.08;
  const roll = aground ? lean : rough * 0.015 * Math.sin(t * 1.1 + 1);
  return {p: [x, y, z], rotY: east ? Math.PI : -Math.PI / 2, roll, pitch: jolt + surge + (aground ? 0 : 0.008 * Math.sin(t * 0.9)), smoke, speed, aground};
}
/** her tilt inside rotY as both renderers take it (Euler XYZ in the model's frame, the bow at -x) */
export const steamerRot = (s: Steamer): V3 => [-s.roll, 0, s.pitch];
/** a place on her in the world: metres ahead of amidships (toward the bow), up from her lowest point, and to the side
 *  (+ = the land side when she heads east). Standing places: steamer.ts FOREDECK, BRIDGE; the funnel's mouth: FUNNEL */
export function steamerPoint(f: number, ahead: number, up: number, side: number): V3 {
  const s = steamerAt(f), r = steamerRot(s), e = new THREE.Euler(...r);
  const v = new THREE.Vector3(-ahead, up, -side).applyEuler(e).applyAxisAngle(new THREE.Vector3(0, 1, 0), s.rotY);
  return [s.p[0] + v.x, s.p[1] + v.y, s.p[2] + v.z];
}
/** metres of water over the ground at her middle (the number the depth pole beside her shows) */
export const depthAtSteamer = (f: number): number => { const s = steamerAt(f); return levelAt(f) - bedAt(s.p[0], s.p[2]); };
export {STEAMER_NEEDS};
