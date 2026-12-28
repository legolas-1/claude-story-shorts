// 21 staging: who stands where at each frame (stage) and the harbour's state (harbourAt), row by row of the production
// table (production.md). Every change is timed from a word cue (cues.ts). Frame 0's quay picture (the hero heaving the
// first cannon into its hole, the sailors laughing at the bow rail) is Fable's staging from 21_harbour_look (F0_*,
// f0Cannon, onDeck, KEEPER), kept as it was; the cart run before it and everything after it are new.
import {TOTAL, shotAt, type V3} from '../../engine/core/clock';
import type {PersonP} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import type {Toon} from '../../engine/core/toon';
import type {CardP, CardLook, CardAct} from '../../engine/chars_card/card';
import type {Expr} from '../../engine/chars_full/charparts';
import {CX, POSTX, SEA_Y, SHIP0, SHIP_WATER, type HarbourState} from './harbour';
import {CAST, CAPTAINS, CAPTAIN_RED, FOUNDRYMAN, MODERN} from './cast';
import {walkersAt, TOWNSFOLK} from './townsfolk';
import {C, R, seg, sm, lerp, lerp3, stormAt, inFoundry, isModern, CAMREF} from './cues';
import {heapPose, HEAP0, FOUNDRY, type GunPose} from './props21';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number};
export const TOONS: Toon[] = [];
const rnd2 = (i: number) => { const s = Math.sin(i * 91.7) * 43758.5453; return s - Math.floor(s); };
const P = (look: CardLook, who: string, p: V3, o: Partial<CardP> = {}) => ({card: look, who, p, ...o}) as unknown as PersonP;
const toward = (from: V3, to: V3 | [number, number, number]) => Math.atan2(to[0] - from[0], to[2] - from[2]);

// ---------------------------------------------------------------- Fable's frame 0 (from 21_harbour_look, kept)
const F0_SHIP = {dx: 2.5, dz: 1.5};
const F0_HOLE: [number, number] = [CX[0], 1.0];
const F0_LEFT: V3 = [-0.7, 0, 0.714];
const F0_AZ = 0.26;
const f0Tilt = (f: number) => 0.9 - 0.045 * Math.min(1, f / 30) + 0.022 * Math.sin(f * 0.42);
/** the first cannon tipped `th` in its hole with its muzzle `depth` below the cobbles (Fable: -0.36); `home` 0..1 moves
 *  the muzzle from Fable's lip spot to the hole's centre as it drops in */
function cannonIn(th: number, depth = -0.36, home = 0) {
  const ax = -Math.cos(F0_AZ), az = -Math.sin(F0_AZ), s = Math.sin(th), c = Math.cos(th);
  const u: V3 = [ax * s, c, az * s], under: V3 = [ax * c, -s, az * c], side: V3 = [-az, 0, ax];
  const M: V3 = [F0_HOLE[0] - ax * 0.1 * (1 - home), depth, F0_HOLE[1] - az * 0.1 * (1 - home)];
  const at = (k: number, d = 0, w = 0): V3 => [0, 1, 2].map((j) => M[j] + u[j] * (1.45 + k) + under[j] * d + side[j] * w) as V3;
  const O = at(0);
  return {cannon0: {x: O[0], y: O[1], z: O[2], rotZ: th, rotY: -F0_AZ}, L: at(0.88, 0.235, 0.15), R: at(0.88, 0.235, -0.15), knob: at(1.1), plan: [ax, az] as [number, number]};
}
const f0Cannon = (f: number) => cannonIn(f0Tilt(f));
const KERB_Y = 0.125;
const F0_BACK = 0.78, F0_ASIDE = 0.14;
const F0_HERO: V3 = (() => { const k = f0Cannon(0), [ax, az] = k.plan, hx = (k.L[0] + k.R[0]) / 2, hz = (k.L[2] + k.R[2]) / 2, z = hz + az * F0_BACK - ax * F0_ASIDE;
  return [hx + ax * F0_BACK + az * F0_ASIDE, z < 0.7 ? KERB_Y : 0, z] as V3; })();
export const KEEPER: V3 = [72, 16.5, -35.4];
export const KEEPER_BINO: V3 = [KEEPER[0], KEEPER[1] + 1.06, KEEPER[2] - 0.34];
const GULLS: [number, number, number, number][] = [[10, 9, -8, 2], [18, 11, -12, 2.4], [26, 8, -6, 1.8], [4, 12, -16, 2.2], [32, 10, -10, 2]];
const F0_GULLS: [number, number, number, number][] = [[-0.8, 4.2, -13, 2.0], [5.5, 4.3, -14, 2.4], [9.7, 3.5, -12.4, 1.5]];

// ---------------------------------------------------------------- the ship over time
/** deck height in the ship model's frame at model x (Fable's three rail spots plus the manifest's deck_by_x) */
const DECK: [number, number][] = [[-8, 2.4], [-5, 2.1], [3, 2.1], [5, 2.7], [6.75, 2.96], [7.65, 3.1], [8.55, 3.2], [10, 3.3], [11, 3.4], [13, 3.9]];
export const deckY = (mx: number) => { if (mx <= DECK[0][0]) return DECK[0][1]; for (let i = 1; i < DECK.length; i++) if (mx <= DECK[i][0]) { const [a, ya] = DECK[i - 1], [b, yb] = DECK[i]; return ya + (yb - ya) * (mx - a) / (b - a); } return DECK[DECK.length - 1][1]; };
const bump = (t: number, a: number, b: number) => { const u = seg(t, a, b); return Math.sin(Math.PI * u); };
/** the drift away from the quay after "Crack!" until the rope stops it dead (m, toward the sea) */
const driftAt = (t: number) => {
  if (t < C.crack + 0.2) return 0;
  if (t < C.snaps) return 0.45 * (t - C.crack - 0.2);
  const d0 = 0.45 * (C.snaps - C.crack - 0.2), u = Math.min(t, C.dead) - C.snaps, T0 = C.dead - C.snaps;
  const d = d0 + 0.45 * u - 0.45 * 0.45 * u * u / T0;   // the taut rope slows it
  if (t < C.dead) return d;
  const k = t - C.dead; return d - 0.3 * Math.min(1, k / 0.12);   // the jerk: 0.3 m back toward the quay on the rope, then she stops
};
export function shipAt(t: number): HarbourState['ship'] {
  const s = stormAt(t), calmRoll = 0.01 * Math.sin(t), calmBob = 0.06 * Math.sin(t * 1.2);
  if (t >= C.morning - 0.25 || t < C.then - 0.3) return {...F0_SHIP, roll: calmRoll, bob: calmBob};
  const hit = t < C.slam - 0.13 ? 0 : t < C.slam ? sm(seg(t, C.slam - 0.13, C.slam)) : 1 - sm(seg(t, C.slam + 0.1, C.slam + 0.8));   // in over 4 frames, then it rides back off
  const slam = 1.1 * hit + 0.6 * bump(t, C.dock - 0.1, C.dock + 0.45);
  const lift = 0.8 * bump(t, C.slam - 0.45, C.slam + 0.35), heel = 0.14 * bump(t, C.slam - 0.25, C.slam + 0.7);   // the wave lifts her 0.8 m and rolls her 8 degrees onto the wall
  const jerk = t >= C.dead ? 0.14 * Math.exp(-(t - C.dead) * 3) * Math.sin((t - C.dead) * 18) : 0;
  const held = t > C.see ? 1 - seg(t, C.see, C.see + 1.5) * 0.7 : t > C.over ? 0.35 : 1;
  const turnAway = -0.22 * sm(seg(t, C.crack + 0.4, C.away + 1.0));   // the stern swings out, the bow stays toward the quay
  const along = 7 * sm(seg(t, C.crack + 0.4, C.one));   // the wind carries her east along the quay as she drifts off
  return {yaw: turnAway, yawEast: -0.26 * sm(seg(t, C.crack + 0.8, C.away + 1.0)), dx: F0_SHIP.dx + along, dz: F0_SHIP.dz + 1.55 * slam + (t > C.crack ? 0.4 : 0) - driftAt(t),
    roll: (s * (0.12 + 0.05 * Math.sin(t * 3.6)) * held + (1 - s) * calmRoll) + jerk + heel, bob: s * 0.3 * Math.sin(t * 3) * held + (1 - s) * calmBob + lift};
}
/** a spot on the tall ship's deck in the ship model's own frame (manifest.json), as a world point (Fable's onDeck) */
/** a point in a ship model's own frame (manifest.json) as a world point: the ship group's turn (yaw about y, then its
 *  roll about x, as harbour.tsx rotates it) applied, so people and rope ends ride the deck as the ship turns and rolls */
export const shipPoint = (o: V3, yaw: number, roll: number, mx: number, my: number, mz: number): V3 => {
  const c = Math.cos(yaw), s = Math.sin(yaw), x1 = mx * c + mz * s, z1 = -mx * s + mz * c, cr = Math.cos(roll), sr = Math.sin(roll);
  return [o[0] + x1, o[1] + my * cr - z1 * sr, o[2] + my * sr + z1 * cr]; };
const mainOrigin = (sh: HarbourState['ship']): V3 => [SHIP0[0] + (sh.dx ?? 0), SEA_Y - SHIP_WATER + sh.bob, SHIP0[2] + sh.dz];
export const onDeck = (mx: number, my: number, mz: number, sh: HarbourState['ship']): V3 => shipPoint(mainOrigin(sh), sh.yaw ?? 0, sh.roll, mx, my, mz);
const deckAt = (mx: number, mz: number, sh: HarbourState['ship']) => onDeck(mx, deckY(mx), mz, sh);
/** the main ship's footprint in plan (for the floor check): model x -17..13, half beam 4.96 */
export const onShip = (x: number, z: number, t: number): number | null => { const sh = shipAt(t), o = mainOrigin(sh), y = sh.yaw ?? 0, c = Math.cos(y), s = Math.sin(y), dx = x - o[0], dz = z - o[2];
  // invert the turn (twice, for the roll's small shift in z) and return the deck's world height there
  let mx = dx * c - dz * s, mz = dx * s + dz * c;
  for (let k = 0; k < 3; k++) { const z1 = (dz - deckY(mx) * Math.sin(sh.roll)) / Math.cos(sh.roll); mx = dx * c - z1 * s; mz = dx * s + z1 * c; }
  return mx > -17 && mx < 13 && Math.abs(mz) < 4.96 ? onDeck(mx, deckY(mx), mz, sh)[1] : null; };

// ---------------------------------------------------------------- the hook: the cart run and the first cannon
const CART_X = 16.3, CART_Z0 = 8.8, CART_Z1 = 3.3, CART_T1 = 1.25;
export const cartZ = (t: number) => CART_Z0 + (CART_Z1 - CART_Z0) * (1 - (1 - seg(t, 0, CART_T1)) ** 2);
const T_SLIDE: [number, number] = [1.2, 1.62];
const T_DROP: [number, number] = [C.down0 - 0.32, C.down0];
/** the first cannon's pose in the hook: on the cart, heaved off into the hole, rocking on the lip, dropping upright */
function hookCannon(t: number) {
  const f = t * 30;
  const cart: GunPose = {p: [CART_X, 1.06, cartZ(t) + 0.25], rotY: Math.PI / 2, rotZ: Math.PI / 2};
  if (t < T_SLIDE[0]) return {pose: cart, k: null};
  if (t < T_SLIDE[1]) { const u = sm(seg(t, T_SLIDE[0], T_SLIDE[1])), k = f0Cannon(T_SLIDE[1] * 30).cannon0, arc = 0.55 * Math.sin(Math.PI * u);
    return {pose: {p: [lerp(cart.p[0], k.x, u), lerp(cart.p[1], k.y, u) + arc, lerp(cart.p[2], k.z, u)], rotY: lerp(cart.rotY, k.rotY, u), rotZ: lerp(cart.rotZ, k.rotZ, u)}, k: null}; }
  if (t < T_DROP[0]) { const k = f0Cannon(f); return {pose: {p: [k.cannon0.x, k.cannon0.y, k.cannon0.z], rotY: k.cannon0.rotY, rotZ: k.cannon0.rotZ}, k}; }
  const u = seg(t, T_DROP[0], T_DROP[1]), e = u * u, th0 = f0Tilt(T_DROP[0] * 30);
  const wob = t > T_DROP[1] ? 0.07 * Math.exp(-(t - T_DROP[1]) * 7) * Math.sin((t - T_DROP[1]) * 26) : 0;
  const k = cannonIn(th0 * (1 - e) + wob, lerp(-0.36, -1.45, e), e);
  return {pose: {p: [k.cannon0.x, k.cannon0.y, k.cannon0.z], rotY: k.cannon0.rotY, rotZ: k.cannon0.rotZ}, k};
}
export const hookCannonPose = (t: number) => hookCannon(t).pose;
const HOOK_PAT: V3 = [19.55, 0, 1.45];
/** the hero in the hook */
function heroHook(t: number, Pp: PersonP[]) {
  const f = t * 30, zc = cartZ(t), H = CAST.hero;
  if (t < CART_T1) { const p: V3 = [CART_X, 0, zc - 2.12];
    Pp.push(P(H, 'youngman', p, {cact: 'heave', expr: 'rage', face: Math.PI, leanAdd: 0.28 + 0.05 * Math.sin(t * 14), grab: {L: [CART_X + 0.3, 0.62, zc - 1.92], R: [CART_X - 0.3, 0.62, zc - 1.92]}})); return; }
  if (t < T_SLIDE[1]) { const u = sm(seg(t, CART_T1, T_SLIDE[1])), a: V3 = [CART_X, 0, CART_Z1 - 2.12], p = lerp3(a, F0_HERO, u);
    Pp.push(P(H, 'youngman', [p[0], p[2] < 0.7 ? KERB_Y : 0, p[2]], {cact: 'heave', expr: 'rage', face: toward(p, [F0_HOLE[0], 0, F0_HOLE[1]]), leanAdd: 0.25})); return; }
  if (t < T_DROP[0] + 0.12) { const k = hookCannon(t).k ?? f0Cannon(f), h = F0_HERO, head: V3 = [h[0] + 0.25, h[1] + 1.1, h[2]]; void head;
    Pp.push(P(H, 'youngman', h, {cact: 'heave', expr: 'rage', face: Math.atan2(F0_HOLE[0] - h[0], F0_HOLE[1] - h[2]), grab: {L: k.L, R: k.R}, leanAdd: 0.22 + 0.03 * Math.sin(f * 0.42)})); return; }
  if (t < C.down0 + 0.18) { Pp.push(P(H, 'youngman', F0_HERO, {cact: 'shrug', expr: 'surprised', face: Math.atan2(F0_HOLE[0] - F0_HERO[0], F0_HOLE[1] - F0_HERO[2])})); return; }
  const u = sm(seg(t, C.down0 + 0.18, C.down0 + 0.62)), p = lerp3(F0_HERO, HOOK_PAT, u), y = p[2] < 0.7 ? KERB_Y : 0;
  if (u < 1) { Pp.push(P(H, 'youngman', [p[0], y, p[2]], {cact: 'walk', expr: 'proud', face: toward(F0_HERO, HOOK_PAT), seed: 3})); return; }
  Pp.push(P(H, 'youngman', HOOK_PAT, {cact: 'pat', expr: 'proud', face: toward(HOOK_PAT, [20, 0, 1.0]), grab: {R: [19.8, 1.05 + 0.05 * Math.abs(Math.sin(t * 9)), 1.18]}}));
}
/** Fable's three sailors at the bow rail, laughing and pointing at the hero at `at` (her `aim` staging) */
function railSailors(t: number, sh: HarbourState['ship'], at: V3, Pp: PersonP[], mood: 'laugh' | 'worry' | 'cheer' | 'fall', fall = 0) {
  const f = t * 30, head: V3 = [at[0] + 0.25, at[1] + 1.1, at[2]];
  const to = (p: V3) => Math.atan2(at[0] - p[0], at[2] - p[2]);
  const aim = (p: V3, reach = 0.54): V3 => { const a = to(p), s0: V3 = [p[0] - Math.cos(a) * 0.2, p[1] + 0.8, p[2] + Math.sin(a) * 0.2];
    const d: V3 = [F0_LEFT[0] * 0.8 + (head[0] - p[0]) * 0.05, -0.42, F0_LEFT[2] * 0.8 + (head[2] - p[2]) * 0.05], n = Math.hypot(d[0], d[1], d[2]);
    return [s0[0] + d[0] / n * reach, s0[1] + d[1] / n * reach, s0[2] + d[2] / n * reach]; };
  const sl = 0.4 * fall, st = 0.45 * fall;   // on "dead" they slide toward the bow and pile together
  const s1 = deckAt(6.75 + sl + st * 0.9, 2.3 - st, sh), s2 = deckAt(7.65 + sl, 1.8, sh), s3 = deckAt(8.55 + sl - st * 0.9, 1.35 + st * 0.5, sh);
  const ex: Expr = mood === 'laugh' ? 'happy' : mood === 'cheer' ? 'grin' : mood === 'fall' ? 'shock' : 'worried';
  const act = (base: CardAct): CardAct => mood === 'laugh' ? base : mood === 'cheer' ? 'cheer' : mood === 'fall' ? 'worry' : (Math.floor(t * 3) % 2 ? 'cheer' : 'worry');
  const fl = -1.5 * fall, hat = (L: CardLook): CardLook => fall > 0.5 ? {...L, hat: 'none'} : L;   // flat on their backs on the deck (inboard), hats off
  Pp.push(P(hat(CAST.sailorA), 'man', s1, {cact: act('laugh'), expr: ex, talk: mood !== 'fall', face: to(s1), leanAdd: (mood === 'laugh' ? 0.22 + 0.1 * Math.abs(Math.sin(f * 0.35)) : 0) + fl}));
  Pp.push(P(hat(CAST.young), 'oldman', s2, {cact: act('laugh'), expr: ex, talk: mood !== 'fall', face: to(s2), leanAdd: fl, ...(mood === 'laugh' ? {grab: {L: aim(s2)}} : {})}));
  Pp.push(P(hat(CAST.sailorB), 'cop', s3, {cact: act('jeer'), expr: ex, talk: mood !== 'fall', face: to(s3), leanAdd: fl, ...(mood === 'laugh' ? {grab: {L: aim(s3, 0.5)}} : {})}));
}
const captainSpot = (sh: HarbourState['ship']) => deckAt(5.9, 2.75, sh);
/** the young sailor's rail spot in the hold (he throws the loop from here) and the rope's end on the rail */
export const youngSpot = (sh: HarbourState['ship']) => deckAt(8.2, 0.6, sh);
/** the young sailor's raised hand as he swings the loop before the throw */
export const youngHand = (t: number): V3 => { const y = youngSpot(shipAt(t)), a = t * 12; return [y[0] + 0.42 + Math.cos(a) * 0.12, y[1] + 1.85 + Math.sin(a) * 0.08, y[2] + 0.25]; };
/** the bollard on the bow (model x 11.8, toward the quay side) the loop's rope and the bow line are made fast to: its base
 *  on the deck and the knot on top */
export const BOW_CLEAT: [number, number] = [11.8, 0.9];
export const BOW_BITT_H = 1.15;   // a tall mooring bitt, its knot above the bow rail so the rope's end shows
export const railTie = (sh: HarbourState['ship']): V3 => onDeck(BOW_CLEAT[0], deckY(BOW_CLEAT[0]) + BOW_BITT_H, BOW_CLEAT[1], sh);
/** the east ship (moored stern to the east, turned 180 degrees): a point in its model frame as a world point */
export const eastPoint = (sh: HarbourState['ship'], boats: number, mx: number, my: number, mz: number): V3 =>
  shipPoint([SHIP0[0] + (sh.dx ?? 0) + 38, SEA_Y - SHIP_WATER + sh.bob, SHIP0[2] + sh.dz - 1.4 - 4 * boats], Math.PI + (sh.yawEast ?? 0), sh.roll, mx, my, mz);
/** the east ship's bollards for its lines to wooden posts 1-3 (model x, toward the quay side) */
export const EAST_CLEATS: [number, number][] = [[11.0, -1.2], [9.0, -1.6], [7.0, -1.8]];
export const eastTie = (sh: HarbourState['ship'], boats: number, i: number): V3 => eastPoint(sh, boats, EAST_CLEATS[i][0], deckY(EAST_CLEATS[i][0]) + 0.42, EAST_CLEATS[i][1]);
/** the main ship's bollards for the karma lines */
export const KARMA_CLEATS: [number, number][] = [[8.4, 2.0], [5.0, 3.8]];

// ---------------------------------------------------------------- the loop and the apple core
export const CANNON1_NECK: V3 = [CX[0], 0.78, 1.0];
/** where the cinched loop sits on the planted gun and its radius: the barrel there is 0.22 m (cannon21_old at 0.9 m),
 *  plus the rope's own thickness, so the ring hugs the iron without sinking into it */
export const LOOP_Y = 0.9, LOOP_R = 0.265;
/** the karma-to-dockmaster swap of cast, props and grade: the middle of the whip at R.twist + 0.3 */
export const TWIST_SWAP = R.twist + 0.15;
/** the loop in the hold: where it is, its radius and tip; null before the throw */
export function loopAt(t: number): {p: V3; r: number; rx: number; rz: number; hand: V3} | null {
  if (t < C.throws) return null;
  const sh = shipAt(t), y = youngSpot(sh), hand: V3 = [y[0] + 0.6, y[1] + 1.05, y[2] + 0.5];   // his hand out beside his head, toward the quay
  const land = C.over - 0.06;
  if (t < land) { const u = seg(t, C.throws, land), a: V3 = [y[0] + 0.25, y[1] + 1.45, y[2] + 0.3], b: V3 = [CANNON1_NECK[0], 1.5, CANNON1_NECK[2]];
    return {p: [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + 2.0 * 4 * u * (1 - u), lerp(a[2], b[2], u)], r: 0.42, rx: Math.PI / 2 + 0.3 * Math.sin(t * 9), rz: 0.25 * Math.sin(t * 7), hand}; }
  const u = sm(seg(t, land, land + 0.16));
  return {p: [CANNON1_NECK[0], lerp(1.5, LOOP_Y, u), CANNON1_NECK[2]], r: lerp(0.42, LOOP_R + 0.012, u) - 0.012 * sm(seg(t, C.upside, C.upside + 0.25)), rx: Math.PI / 2 + 0.05 * (1 - u), rz: 0, hand};
}
/** the loop rope's sag across the gap: trailing in flight, slack as the ship drifts, snapping tight on "snaps" */
export const loopSag = (t: number) => (t > C.holds && t < C.holds + 0.6 ? 0.06 * Math.sin((t - C.holds) * 40) * (1 - (t - C.holds) / 0.6) : 0) + (t < C.over ? 0.3 : t < C.snaps - 0.08 ? lerp(0.6, 2.4, seg(t, C.over, C.snaps - 0.3)) : lerp(2.4, 0.02, seg(t, C.snaps - 0.08, C.snaps + 0.02)));
const HERO_POLISH: V3 = [19.4, 0, 1.62];
const captainHand = (t: number): V3 => { const c = captainSpot(shipAt(t)); return [c[0] + 0.45, c[1] + 1.0, c[2] + 0.3]; };
const T_HIT = C.him - 0.06;
export const HERO_CAP: V3 = [HERO_POLISH[0], 1.52, HERO_POLISH[2]];
/** the apple core: from the captain's hand on "throw", over the water, onto the hero's cap; then it bounces off */
export function coreAt(t: number): {p: V3; spin: number} | null {
  if (t < C.throw - 0.05 || t > T_HIT + 0.6 || t > R.storm - 0.2) return null;
  if (t < C.throw) return {p: captainHand(t), spin: 0};
  if (t < T_HIT) { const u = seg(t, C.throw, T_HIT), a = captainHand(C.throw);
    return {p: [lerp(a[0], HERO_CAP[0], u), lerp(a[1], HERO_CAP[1], u) + 2.4 * 4 * u * (1 - u), lerp(a[2], HERO_CAP[2], u)], spin: t * 14}; }
  const k = t - T_HIT; return {p: [HERO_CAP[0] - 0.9 * k, Math.max(0.03, HERO_CAP[1] + 2.2 * k - 6 * k * k), HERO_CAP[2] + 1.4 * k], spin: t * 10};
}

// ---------------------------------------------------------------- the again beat: the second gun rolled off the heap, four more popping in
const POPS = [C.four, C.nose, C.all, C.way];
/** row 6: the hero hops along the row to each gun as it pops in, then dusts off his hands */
function hopAt(t: number): {p: V3; act: CardAct; face: number} {
  const stops: [number, number][] = [[C.another + 0.1, CX[1]], ...POPS.map((c, i): [number, number] => [c, CX[i + 2]])];
  for (let i = 1; i < stops.length; i++) if (t < stops[i][0]) { const [ta, xa] = stops[i - 1], [tb, xb] = stops[i], u = sm(seg(t, ta + 0.08, tb - 0.04));
    return {p: [lerp(xa - 0.9, xb - 0.9, u), 0, 1.7], act: u > 0 && u < 1 ? 'cheer' : 'pat', face: u > 0 && u < 1 ? -Math.PI / 2 : 2.4}; }
  return {p: [CX[5] - 0.9, 0, 1.7], act: t < C.way + 0.35 ? 'pat' : 'shrug', face: 0.6};
}
export const popAt = (i: number, t: number) => seg(t, POPS[i] - 0.18, POPS[i]);
const T_ROLL: [number, number, number] = [R.again, C.another - 0.22, C.another];
/** the gun he rolls off the heap into hole 2 (null when it is in the heap or in place) */
export function rollGun(t: number): GunPose | null {
  if (t < T_ROLL[0] || t >= T_ROLL[2]) return null;
  const h = heapPose(5), L1: GunPose = {p: [13.0, 0.38, 1.2], rotY: 0, rotZ: Math.PI / 2};
  if (t < T_ROLL[1]) { const u = sm(seg(t, T_ROLL[0], T_ROLL[1])); return {p: lerp3(h.p, L1.p, u), rotY: lerp(h.rotY, 0, u), rotZ: Math.PI / 2, rotX: -(h.p[2] - L1.p[2]) * u / 0.3}; }
  const u = seg(t, T_ROLL[1], T_ROLL[2]), e = u * u; return {p: [lerp(13.0, CX[1], e), lerp(0.38, 0, e) + 0.3 * Math.sin(Math.PI * u), lerp(1.2, 1.0, e)], rotY: 0, rotZ: Math.PI / 2 * (1 - e)};
}
export const heapCount = (t: number) => {
  if (t < R.again + 0.05) return 6;
  if (t < R.twist) return Math.max(1, 5 - POPS.filter((c) => t >= c).length);
  return 0;
};

// ---------------------------------------------------------------- the harbour state
const flashAt = (t: number) => Math.max(0, ...[C.hits, C.slam, C.crack, C.drift - 0.4, C.throws + 0.9, C.snaps + 0.5].map((c) => { const k = t - c, end = c === C.drift - 0.4 ? 0.28 : 0.5; return k < 0 || k > end ? 0 : (k < 0.06 ? 1 : 0.5 + 0.5 * Math.cos(k * 40)) * Math.exp(-k * 7); }));
export const POST_T = [C.crack, C.posts, C.tear, C.out];
const postTop = (i: number, k: number): V3 => { const u = Math.min(1, k), x = POSTX[i] + u * 0.3, y = u * 0.9 - u * u * 0.5, z = 0.85 - u * 0.9, a = 1.1 * u;
  return [x, y + 1.25 * Math.cos(a), z - 1.25 * Math.sin(a)]; };
export const postK = (i: number, t: number) => t < POST_T[i] ? 0 : t < POST_T[i] + 0.3 ? (t - POST_T[i]) / 0.3 : t < POST_T[i] + 1.3 ? 1 : 1.5;
const eastShip = (sh: HarbourState['ship'], boats: number) => ({x: SHIP0[0] + (sh.dx ?? 0) + 38, z: SHIP0[2] + sh.dz - 1.4 - 4 * boats, y: SEA_Y - SHIP_WATER + sh.bob});
const boatsAt = (t: number) => t < C.morning - 0.25 ? sm(seg(t, C.crack + 1.2, C.away + 0.8)) : 0;
const newPostsAt = (t: number) => t >= C.today ? [3, 3, 3, 3] : t < C.newPosts - 0.3 ? [0, 0, 0, 0]
  : [0, 1, 2, 3].map((i) => { const ti = C.newPosts - 0.05 + 0.16 * i; return t < ti - 0.22 ? 0 : 0.2 * seg(t, ti - 0.22, ti) + 0.3 * seg(t, ti, ti + 6); });
/** the mooring lines at t: the bow line and the east ship's lines on the wooden posts (taut on the slam, following each
 *  post as it tears), the loop line in the hold and turn, and the lines on his cannons at karma */
function ropesAt(t: number, sh: HarbourState['ship'], boats: number): [V3, V3, number][] {
  const out: [V3, V3, number][] = [], s = stormAt(t), taut = 1 - 0.85 * bump(t, C.slam - 0.1, C.slam + 0.6);
  if (t >= R.laugh && t < C.drift - 0.4) {
    const k0 = postK(0, t); if (k0 < 1.5) out.push([railTie(sh), k0 > 0 ? postTop(0, k0) : [POSTX[0], 1.2, 0.85], (0.35 - 0.1 * s) * taut]);
    [1, 2, 3].forEach((i) => { const k = postK(i, t); if (k >= 1.5) return; out.push([eastTie(sh, boats, i - 1), k > 0 ? postTop(i, k) : [POSTX[i], 1.2, 0.85], (0.3 - 0.1 * s) * taut]); });
  }
  if (t >= C.over - 0.06 && t < R.karma) { const lp = loopAt(t); if (lp) out.push([[CANNON1_NECK[0], LOOP_Y, CANNON1_NECK[2] - LOOP_R], railTie(sh), loopSag(t) + (t >= C.half && t < R.karma ? 0.55 : 0)]); }
  if (t >= R.karma && t < R.twist + 0.5) {
    const [a, b] = KARMA_CLEATS.map(([mx, mz]) => onDeck(mx, deckY(mx) + 0.42, mz, sh));
    out.push([a, [CX[1], LOOP_Y, 1.0 - LOOP_R], 1.0], [b, t < C.tying + 0.2 ? KARMA_HANDS[0] : [CX[0], LOOP_Y, 1.0 - LOOP_R], 0.8]);
    [2, 3, 4, 5].forEach((k) => out.push([[CX[k] + 0.6 + 1.7, SEA_Y + 0.95, -2.6], [CX[k], 0.78, 0.72], 0.45]));
  }
  return out;
}
export function harbourAt(f: number): HarbourState {
  const t = f / 30, s = stormAt(t), sh = shipAt(t), hook = t < R.laugh, boats = boatsAt(t);
  const golden = (t >= R.worse - 0.4 && t < C.then - 0.1) || (t >= R.karma - 0.2 && t < TWIST_SWAP);
  const cannons = hook ? [0, 0, 0, 0, 0, 0] : t < R.again ? [1, 0, 0, 0, 0, 0]
    : t < R.mock ? [1, t >= C.another ? 1 : 0, ...[0, 1, 2, 3].map((i) => popAt(i, t))] : [1, 1, 1, 1, 1, 1];
  const keeper = t >= R.storm - 0.3 && t < C.waves;
  const raise = sm(seg(t, C.storm - 0.25, C.storm));
  return {t, cannons,
    cannon0: hook ? (() => { const g = hookCannonPose(t); return {x: g.p[0], y: g.p[1], z: g.p[2], rotZ: g.rotZ, rotY: g.rotY}; })() : undefined,
    ...(hook ? {hole: {x: F0_HOLE[0], z: F0_HOLE[1], from: Math.PI + F0_AZ, heap: [-0.12, 1.62] as [number, number], spade: null, wall: [0.7, 0.71] as [number, number]},
      gulls: F0_GULLS} : {}),
    ...(t < R.storm ? {cart: {x: CART_X, z: cartZ(t), rotY: Math.PI / 2, tip: t < CART_T1 ? 0 : -0.197 * sm(seg(t, CART_T1, CART_T1 + 0.25))}} : {}),
    stormLine: t < R.storm ? 1 : 0,
    posts: [0, 1, 2, 3].map((i) => postK(i, t)),
    newPosts: newPostsAt(t),
    ship: t >= C.today ? {...sh, dz: sh.dz - 60} : t >= C.newPosts ? {...sh, dz: sh.dz - 3} : sh,
    boats, karmaBoats: t >= R.karma && t < R.twist + 0.5, storm: s, flash: flashAt(t) * s, beam: (t >= R.storm - 0.3 && t < C.waves) || (t >= C.snaps - 0.4 && t < C.see) ? 0 : s,
    ...(!hook && s < 0.3 ? {gulls: GULLS} : {}),
    heap: 0, ropes: ropesAt(t, sh, boats),
    ...(keeper ? {binoculars: {p: lerp3([KEEPER[0], KEEPER[1] + 0.74, KEEPER[2] - 0.3], KEEPER_BINO, raise), rotY: Math.PI / 2}} : {}),
    cutaway: t >= C.half && t < R.karma - 0.3, modern: false, modernPosts: t >= C.today, sky: s > 0.5 ? 'night' : golden ? 'golden' : 'day'};
}

// ---------------------------------------------------------------- people, beat by beat
const crowdLooks = [CAST.fishwife, CAST.baker, CAST.kid, CAST.dockerA, CAST.dockerB, TOWNSFOLK[8], TOWNSFOLK[0], TOWNSFOLK[1], TOWNSFOLK[2], TOWNSFOLK[4], TOWNSFOLK[5], TOWNSFOLK[7], TOWNSFOLK[10], TOWNSFOLK[11]];
const crowdWho = ['woman', 'baker', 'kid', 'mechanic', 'rancher', 'teacher', 'man', 'grandma', 'nurse', 'paperboy', 'shopper', 'magee', 'elder', 'page'];
/** the mock crowd's spots round the row of guns (the baker front and centre) */
const MOCK_SPOTS: [number, number][] = [[7.3, 2.7], [8.4, 2.7], [10.6, 2.6], [11.7, 2.8], [6.75, 3.9], [7.85, 4.0], [9.5, 3.8], [11.15, 4.0], [12.25, 4.1], [6.2, 5.2], [8.95, 5.3], [10.05, 5.4], [12.8, 6.4], [13.35, 6.6]];   // every walk-in on its own line
export const BAKER_MOCK: V3 = [MOCK_SPOTS[1][0], 0, MOCK_SPOTS[1][1]];
/** when the baker reaches his spot (the loaf shows from then on) */
export const BAKER_AT = C.now - 0.3 + 0.09 + Math.hypot(0, 9.4 + 0.8 - MOCK_SPOTS[1][1]) / 4.6;
function mockCrowd(t: number, Pp: PersonP[]) {
  MOCK_SPOTS.forEach(([x, z], i) => {
    const t0 = C.now - 0.3 + 0.09 * i, from: V3 = [x, 0, 9.4 + (i % 3) * 0.8], to: V3 = [x, 0, z], d = Math.hypot(to[0] - from[0], to[2] - from[2]), t1 = t0 + d / 4.6;
    const near = CX.reduce((b, c) => Math.abs(c - x) < Math.abs(b - x) ? c : b, CX[0]);
    if (t < t0) return;
    if (i === 1) { bakerMock(t, from, to, t0, t1, Pp); return; }
    if (t < t1) { const u = seg(t, t0, t1), p = lerp3(from, to, u); Pp.push(P(crowdLooks[i], crowdWho[i], p, {cact: 'walk', expr: 'happy', face: toward(from, to), seed: i})); return; }
    Pp.push(P(crowdLooks[i], crowdWho[i], to, {cact: i % 3 === 0 ? 'point' : i % 3 === 1 ? 'laugh' : 'jeer', expr: 'happy', talk: i % 2 === 0, face: toward(to, [near, 0, 1.0]), leanAdd: i % 3 === 1 ? 0.15 * Math.abs(Math.sin(t * 9 + i)) : 0}));
  });
}
/** the baker: walks in, laughs, then salutes the guns with a long loaf like a sword on "Genius!" */
export const bakerHand = (t: number): {p: V3; d: V3} => { const b = BAKER_MOCK, u = sm(seg(t, C.genius - 0.3, C.genius));
  return {p: [b[0] + lerp(0.28, 0.55, u), lerp(0.62, 1.3, u), b[2] - lerp(0.25, 0.1, u)], d: [lerp(0.2, 0.35, u), lerp(-0.2, 1, u), lerp(-1, -0.25, u)]}; };   // the salute held out to the side, clear of his face
function bakerMock(t: number, from: V3, to: V3, t0: number, t1: number, Pp: PersonP[]) {
  if (t < t1) { const u = seg(t, t0, t1); Pp.push(P(CAST.baker, 'baker', lerp3(from, to, u), {cact: 'walk', expr: 'happy', face: toward(from, to), seed: 1})); return; }
  const h = bakerHand(t), salute = t >= C.genius - 0.3;
  Pp.push(P(CAST.baker, 'baker', to, {cact: salute ? 'point' : 'laugh', expr: salute ? 'grin' : 'happy', talk: salute, face: Math.PI + 0.12, grab: {R: h.p}}));
}
/** the turn crowd on the quay, cheering (V5), the hero carried on two dockers' hands */
const HERO_LIFT: V3 = [19.4, 0, 3.5];
function turnCrowd(t: number, Pp: PersonP[]) {
  const cheer = t >= C.see;
  if (t >= C.half - 0.1) { Pp.push(P(CAST.hero, 'youngman', [18.3, 0, 2.7], {cact: 'cheer', expr: 'grin', face: Math.PI - 0.3})); }
  else Pp.push(P(CAST.hero, 'youngman', HERO_LIFT, {cact: cheer ? 'cheer' : 'worry', expr: cheer ? 'grin' : 'worried', lift: cheer ? 1.3 * sm(seg(t, C.see, C.see + 0.4)) : 0, face: Math.PI - 0.4}));
  if (cheer && t < C.half - 0.1) { Pp.push(P(CAST.dockerA, 'mechanic', [HERO_LIFT[0] - 0.75, 0, HERO_LIFT[2] - 0.05], {cact: 'cheer', expr: 'grin', face: Math.PI - 0.3}));
    Pp.push(P(CAST.dockerB, 'rancher', [HERO_LIFT[0] + 0.75, 0, HERO_LIFT[2] - 0.05], {cact: 'cheer', expr: 'grin', face: Math.PI - 0.5})); }
  [[16.4, 3.0], [17.5, 4.9], [15.8, 3.8], [22.8, 4.8], [15.2, 5.4], [14.4, 4.4], [18.6, 5.9]].forEach(([x, z], i) =>
    Pp.push(P(crowdLooks[[0, 2, 5, 6, 7, 8, 9][i]], crowdWho[[0, 2, 5, 6, 7, 8, 9][i]], [x, 0, z], {cact: cheer ? 'cheer' : (i % 2 ? 'worry' : 'point'), expr: cheer ? 'grin' : 'worried', talk: true, face: Math.PI - 0.35 + (rnd2(i) - 0.5) * 0.6, seed: i})));
  if (!cheer) { Pp.push(P(CAST.dockerA, 'mechanic', [18.3, 0, 2.6], {cact: 'worry', expr: 'worried', face: Math.PI - 0.3})); Pp.push(P(CAST.dockerB, 'rancher', [20.6, 0, 2.4], {cact: 'point', expr: 'surprised', face: Math.PI - 0.6})); }
}
/** storm-time quay: the hero and a few people worried at the edge */
function stormQuay(t: number, Pp: PersonP[]) {
  const watch = t >= C.drift - 0.9 && t < R.hold;   // they watch the ships drift off from the quay edge
  Pp.push(P(CAST.hero, 'youngman', watch ? [23.5, 0, 2.3] : [22.6, 0, 4.2], {cact: 'worry', expr: 'worried', face: watch ? Math.PI + 0.2 : Math.PI - 0.4}));
  Pp.push(P(CAST.fishwife, 'woman', watch ? [25.9, 0, 2.1] : [24.2, 0, 4.7], {cact: watch ? 'point' : 'worry', expr: 'worried', face: watch ? Math.PI - 0.15 : Math.PI - 0.2}));
  Pp.push(P(CAST.dockerA, 'mechanic', [18.2, 0, 3.4], {cact: Math.floor(t * 2) % 2 ? 'point' : 'worry', expr: 'surprised', face: Math.PI}));
  Pp.push(P(CAST.kid, 'kid', watch ? [20.6, 0, 4.4] : [24.4, 0, 4.4], {cact: watch ? 'point' : 'worry', expr: 'worried', talk: true, face: Math.PI + 0.2}));
}
/** the captains who laughed, queueing along the row with their rope coils (three-quarter to the land side) */
export const KARMA_QUEUE: {look: CardLook; who: string; p: V3}[] = [[10.6, CAPTAINS[0], 'preacher'], [12.6, CAPTAINS[1], 'inspector'], [15.2, CAPTAINS[2], 'magee'],
  [16.9, {...CAST.captain, name: 'captain5', coat: '#e8892e', hatCol: '#e8892e', trim: '#ffffff', fat: 1.05}, 'cop'], [18.0, {...CAST.captain, name: 'captain6', coat: '#2fa8a0', hatCol: '#2fa8a0', fat: 1.0}, 'man']]
  .map(([x, look, who]) => ({look: look as CardLook, who: who as string, p: [x as number, 0, 1.75] as V3}));
export const queueCoil = (i: number): V3 => { const q = KARMA_QUEUE[i].p; return [q[0] + 0.3, 0.62, q[2] + 0.22]; };
/** the karma row: the captains who laughed queue and tie up to his cannons; he leans on one, smug, an apple in hand */
export const HERO_KARMA: V3 = [20.92, 0, 1.95];
/** the red-faced captain's hands on his line as he makes it fast round the breech */
export const KARMA_HANDS: [V3, V3] = [[19.76, 0.9, 1.0], [19.8, 0.92, 1.2]];
export const heroApple: V3 = [HERO_KARMA[0] + 0.28, 0.72, HERO_KARMA[2] + 0.22];
function karma(t: number, Pp: PersonP[]) {
  Pp.push(P(CAST.hero, 'youngman', HERO_KARMA, {cact: 'lean', expr: 'smug', face: 0.33, grab: {R: heroApple}}));
  Pp.push(P(CAPTAIN_RED, 'banker', [19.12, 0, 1.42], {cact: 'tie', expr: 'sad', face: 1.95, grab: {L: KARMA_HANDS[0], R: KARMA_HANDS[1]}}));
  KARMA_QUEUE.forEach((q, i) => Pp.push(P(q.look, q.who, q.p, {cact: 'idle', expr: i % 2 ? 'sad' : 'worried', face: 0.95})));
  [[13.8, 7.6], [9.6, 8.0], [17.2, 8.2]].forEach(([x, z], i) => Pp.push(P([CAST.fishwife, CAST.kid, CAST.baker][i], ['woman', 'kid', 'baker'][i], [x, 0, z], {cact: 'cheer', expr: 'grin', face: Math.PI - 0.2, seed: i})));
}
export const MODERN_PHONES: {p: V3; face: number; look: number}[] = [{p: [28.4, 0, 2.3], face: -1.75, look: 0}, {p: [29.6, 0, 1.4], face: -1.35, look: 1}, {p: [27.4, 0, 3.4], face: -1.9, look: 3}];
export const phoneAt = (i: number): V3 => { const m = MODERN_PHONES[i], s = Math.sin(m.face), c = Math.cos(m.face); return [m.p[0] + s * 0.26 + c * 0.08, 0.95, m.p[2] + c * 0.26 - s * 0.08]; };   // below the chin

export function stage(f: number): Stage {
  // the karma cast stays until the middle of the whip to the dockmaster (R.twist + 0.15), so nobody vanishes on a still frame
  const t = f / 30, s0 = shotAt(f), s = s0.name === 'twist' && t < TWIST_SWAP ? shotAt(Math.floor(R.twist * 30) - 1) : s0, n = s.name, Pp: PersonP[] = [], sh = shipAt(t);
  const avoid: [number, number, number][] = [];
  switch (n) {
    case 'hook': {
      heroHook(t, Pp);
      railSailors(t, sh, t < C.down0 + 0.62 ? F0_HERO : HOOK_PAT, Pp, 'laugh');
      // three people on the quay stepping aside as the cart rushes past
      [[14.8, 6.1, -1], [17.8, 4.7, 1], [15.0, 9.4, -1]].forEach(([x, z, sd], i) => { const near = 1 - sm(seg(Math.abs(z - cartZ(t)), 1.2, 3.2)), p: V3 = [x + sd * 0.8 * near, 0, z];
        Pp.push(P(TOWNSFOLK[[3, 6, 9][i]], ['man', 'grandma', 'nurse'][i], p, {cact: near > 0.3 ? 'worry' : 'idle', expr: near > 0.3 ? 'surprised' : 'neutral', face: toward(p, [CART_X, 0, cartZ(t)]), seed: i})); });
      avoid.push([16, 7, 5]); break; }
    case 'laugh': {
      Pp.push(P(CAST.hero, 'youngman', HOOK_PAT, {cact: t < C.careful ? 'pat' : 'hips', expr: t < C.careful ? 'proud' : 'angry', face: t < C.careful ? toward(HOOK_PAT, [20, 0, 1]) : toward(HOOK_PAT, onDeck(7.6, 3, 1.8, sh)), ...(t < C.careful ? {grab: {R: [19.8, 1.05 + 0.05 * Math.abs(Math.sin(t * 9)), 1.18] as V3}} : {})}));
      railSailors(t, sh, HOOK_PAT, Pp, 'laugh');
      const c = captainSpot(sh); Pp.push(P(CAST.captain, 'banker', c, {cact: t < C.careful ? 'laugh' : 'jeer', expr: 'happy', talk: t >= C.careful - 0.1 && t < C.worm + 0.3, face: toward(c, HOOK_PAT), leanAdd: t < C.careful ? 0.3 * Math.abs(Math.sin(t * 6)) : 0.05}));
      avoid.push([19, 3, 3]); break; }
    case 'again': {
      const roll = t < C.another + 0.1;
      if (roll) { Pp.push(P(CAST.hero, 'youngman', [12.5, 0, 2.0], {cact: 'heave', expr: 'rage', face: 1.9, leanAdd: 0.2})); }
      else { const hp = hopAt(t); Pp.push(P(CAST.hero, 'youngman', hp.p, {cact: hp.act, expr: hp.act === 'shrug' ? 'smug' : 'grin', face: hp.face, seed: 5})); }
      railSailors(t, sh, [12.5, 0, 2.0], Pp, 'laugh');
      avoid.push([4, 6.5, 14], [-10, 6.7, 6]); break; }
    case 'mock': {
      mockCrowd(t, Pp);
      Pp.push(P(CAST.hero, 'youngman', [14.9, 0, 1.85], {cact: 'hips', expr: 'proud', face: 0.2}));
      railSailors(t, sh, [12.5, 0, 3.0], Pp, 'laugh');
      avoid.push([9, 9, 12]); break; }
    case 'worse': {
      const hit = t >= T_HIT && t < T_HIT + 0.8;
      Pp.push(P(CAST.hero, 'youngman', HERO_POLISH, {cact: hit ? 'worry' : 'polish', expr: hit ? 'rage' : 'proud', face: hit ? toward(HERO_POLISH, captainSpot(sh)) : toward(HERO_POLISH, [20, 0, 1]),
        ...(!hit ? {grab: {R: polishHand(t)}} : {})}));
      const c = captainSpot(sh), throwing = t >= C.captains - 0.2 && t < C.throw + 0.3;
      Pp.push(P(CAST.captain, 'banker', c, {cact: throwing ? 'throw' : 'laugh', expr: 'happy', talk: true, face: toward(c, HERO_POLISH), leanAdd: hit ? 0.3 * Math.abs(Math.sin(t * 7)) : 0}));
      railSailors(t, sh, HERO_POLISH, Pp, 'laugh');
      avoid.push([19, 3, 4]); break; }
    case 'storm': {
      const raised = t >= C.storm - 0.25;
      Pp.push(P(CAST.keeper, 'teacher', KEEPER, {cact: raised ? 'binoculars' : 'worry', expr: 'worried', face: Math.PI,
        ...(raised ? {grab: {L: [KEEPER_BINO[0] - 0.2, KEEPER_BINO[1] + 0.08, KEEPER_BINO[2] + 0.12], R: [KEEPER_BINO[0] + 0.2, KEEPER_BINO[1] + 0.08, KEEPER_BINO[2] + 0.12]}} : {})}));
      stormQuay(t, Pp); railSailors(t, sh, [21, 0, 3], Pp, 'worry'); break; }
    case 'fake': stormQuay(t, Pp); railSailors(t, sh, [21, 0, 3], Pp, 'worry'); break;
    case 'hold': {
      stormQuay(t, Pp);
      const fall = sm(seg(t, C.dead, C.dead + 0.22));
      railSailors(t, sh, [21, 0, 3], Pp, t >= C.dead ? 'fall' : 'worry', fall);
      const y = youngSpot(sh), act: CardAct = t < C.throws - 0.4 ? 'worry' : t < C.throws ? 'whirl' : t < C.throws + 0.35 ? 'throw' : 'carry';
      Pp.push(P(fall > 0.5 ? {...CAST.young, name: 'young2', hat: 'none'} : CAST.young, 'paperboy', fall > 0 ? deckAt(8.2 - 0.4 * fall, 0.6, sh) : y, {cact: t >= C.dead ? 'worry' : act, expr: t >= C.dead ? 'shock' : 'rage', face: toward(y, [CX[0], 0, 1]), leanAdd: -1.5 * fall, ...(act === 'whirl' ? {grab: {R: youngHand(t)}} : {})}));
      break; }
    case 'turn': turnCrowd(t, Pp); railSailors(t, sh, [19.4, 0, 3.5], Pp, t >= C.see + 0.3 ? 'cheer' : 'fall', 1 - sm(seg(t, C.see, C.see + 0.35))); break;
    case 'karma': karma(t, Pp); avoid.push([12, 3, 11]); break;
    case 'twist': {
      if (inFoundry(t)) { Pp.push(P(FOUNDRYMAN, 'townsman', [FOUNDRY[0] - 2.05, 0, FOUNDRY[2] + 0.45], {cact: 'heave', expr: 'surprised', face: Math.PI / 2 - 0.15, grab: {L: [FOUNDRY[0] - 1.72, 1.08, FOUNDRY[2] + 0.1], R: [FOUNDRY[0] - 1.9, 1.02, FOUNDRY[2] + 0.12]}})); break; }
      if (t < C.cast) { const dm: V3 = [11.6, 0, 6.3]; Pp.push(P(CAST.dockerA, 'mechanic', dm, {cact: t >= C.out2 - 0.1 ? 'shrug' : 'idle', expr: t >= C.out2 - 0.1 ? 'surprised' : 'neutral', face: -0.41, talk: t >= C.out2})); avoid.push([11, 5, 6]); }
      else { Pp.push(P(CAST.dockerB, 'rancher', [33.6, 0, 2.7], {cact: 'point', expr: 'surprised', face: -1.0})); avoid.push([30, 4, 9]); }
      break; }
    case 'loop': {
      if (t < C.today) { Pp.push(P(CAST.dockerB, 'rancher', [33.6, 0, 2.7], {cact: 'point', expr: 'surprised', face: -1.0})); break; }
      MODERN_PHONES.forEach((m, i) => Pp.push(P(MODERN[m.look], ['youngwoman', 'nurse', 'shopper'][i], m.p, {cact: 'idle', expr: i % 2 ? 'happy' : 'neutral', face: m.face, grab: {R: phoneAt(i)}})));
      break; }
  }
  // the town going about its day (V17): walkers on the quay, the road and the square; none in the storm, the foundry
  // or the modern dock (their hats are 1850s)
  if (stormAt(t) < 0.05 && !inFoundry(t) && !isModern(t) && !(t >= C.half && t < R.karma) && !(t >= R.twist && t < C.cast)) {
    const cp = CAMREF.at?.(t); if (cp) avoid.push([cp[0], cp[2], 6]);   // nobody walks right in front of the lens
    for (const w of walkersAt(t, avoid)) Pp.push({card: w.look, who: 'man', p: w.p, cact: 'walk', expr: 'happy', face: w.face, seed: w.seed} as unknown as PersonP);
  }
  separate(Pp);
  return {people: Pp, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 9, nStoryCars: 0};
}
/** walkers step round anyone they would walk into: each walker is pushed straight off the people placed before it
 *  (the town's walkers only: the story's own people keep their staged paths) */
function separate(Pp: PersonP[]) {
  const pos = Pp.map((q) => [q.p[0], q.p[2]] as [number, number]);
  const walker = Pp.map((q) => (q as unknown as CardP).cact === 'walk' && q.who === 'man');
  // where two lanes cross, the later walker steps straight off the one it meets (two rounds)
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < Pp.length; i++) { if (!walker[i]) continue;
    for (let j = 0; j < Pp.length; j++) { if (j === i || (walker[j] && j > i)) continue; let dx = pos[i][0] - pos[j][0], dz = pos[i][1] - pos[j][1], d = Math.hypot(dx, dz); if (d >= 0.6) continue;
      const k = 0.6 - d; if (d < 0.02) { const f = (Pp[i] as unknown as CardP).face ?? 0; dx = Math.cos(f); dz = -Math.sin(f); d = 1; }
      pos[i] = [pos[i][0] + dx / d * k, pos[i][1] + dz / d * k]; } }
  Pp.forEach((q, i) => { if (walker[i]) Pp[i] = {...q, p: [pos[i][0], q.p[1], pos[i][1]]} as PersonP; });
}
/** the polishing hand on the breech: small circles on the side toward him */
export const polishHand = (t: number): V3 => [19.8 + 0.05 * Math.cos(t * 11), 1.0 + 0.07 * Math.sin(t * 11), 1.2 + 0.03 * Math.cos(t * 11)];
