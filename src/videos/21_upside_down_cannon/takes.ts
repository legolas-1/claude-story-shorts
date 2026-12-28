// 21 camera: CAM_PATH (engine hook, camera.ts) gives the camera directly, row by row of the production table: the
// opening aerial that rides down with the cart onto Fable's quay frame on "buries", 2x pushes and pull-outs (V1), whips
// with motion blur (the blur follows the camera's own turn speed), rides with the apple core and the rope loop (V3),
// one truck along the quay per table, and four hard cuts, each on a hit word ("Crack!", "cast", "posts", "today").
// TAKES below only name each row's subject for the gates (framing, HERO, PACE); the picture is CAM_PATH's.
import {K, type Take, type Kick, type Whip, type Flash, type Props, type CamStyle} from '../../engine/camera/takes_api';
import type {CamPathKey} from '../../engine/camera/camera';
import {C, R, seg, sm, lerp, lerp3, CAMREF} from './cues';
import {coreAt, loopAt, cartZ, HERO_CAP, CANNON1_NECK, KEEPER} from './stage';
import {FOUNDRY, HEAP0} from './props21';
import {CX} from './harbour';

type V3 = [number, number, number];
type CamK = {p: V3; l: V3; fov: number; roll?: number; dof?: number};
type Ease = 'io' | 'lin' | 'in' | 'out';
/** one key of the path: at time t the camera is k (a fixed key or a function of time); `e` is how the camera travels
 *  INTO this key from the previous one; cut: a hard cut at t; live: from t to the next key the camera is k(rt) itself */
type Size = 'ECU' | 'CU' | 'MCU' | 'MS' | 'FS' | 'WS' | 'EWS';
/** one key of the path: at time t the camera is k (a fixed key or a function of time); `e` is how the camera travels
 *  INTO this key from the previous one; cut: a hard cut at t; live: from t to the next key the camera is k(rt) itself;
 *  w: the travel in is a whip of 6 frames ending at t (the camera holds the previous key until then); s / z: the
 *  subject the key frames and its size, for the gates (TAKES are built from this list) */
type Key = {t: number; k: CamK | ((rt: number) => CamK); e?: Ease; cut?: boolean; live?: boolean; w?: boolean; s: string | string[]; z: Size};
const WHIP_T = 0.2;
const ez = (e: Ease, u: number) => e === 'lin' ? u : e === 'in' ? u * u : e === 'out' ? 1 - (1 - u) * (1 - u) : sm(u);
const mix = (a: CamK, b: CamK, u: number): CamK => ({p: lerp3(a.p, b.p, u), l: lerp3(a.l, b.l, u), fov: lerp(a.fov, b.fov, u), roll: lerp(a.roll ?? 0, b.roll ?? 0, u), dof: lerp(a.dof ?? 0.3, b.dof ?? 0.3, u)});
/** a key pushed toward its aim by `k` (0.5 = halfway: the framing doubles, rule V1) */
const toward = (c: CamK, k: number): CamK => ({...c, p: lerp3(c.p, c.l, k)});
const cr = (p: V3[], u: number): V3 => { const n = p.length - 1, x = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(x), k = x - i;
  const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)];
  return [0, 1, 2].map((j) => 0.5 * ((2 * b[j]) + (-a[j] + c[j]) * k + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * k * k + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * k * k * k)) as V3; };
const norm = (v: V3): V3 => { const n = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n]; };

// ---------------------------------------------------------------- the moments (positions in metres, harbour frame)
const F0: CamK = {p: [23.2, 2.2, 5.0], l: [18.45, 0.72, 0.3], fov: 37, dof: 0.5};   // Fable's approved quay frame
/** frame 0 (V19): a close oblique aerial over the cart run, looking inland over the quay, the road and the town; it rides
 *  down with him and swings round onto Fable's frame on "buries" */
const heroRun = (t: number): V3 => [16.3, 0, cartZ(Math.min(t, 1.25)) - 2.12];
const A_O0: V3 = [2.0, 8.2, -6.1], A_O1: V3 = [3.0, 5.2, -4.2], A_T1 = 1.0;   // offsets from him; the aim below is offset from him too
/** the follow part (0..1 s): over and in front of him, looking down his run and inland to the road and the houses */
const aerialFollow = (t: number): CamK => { const h = heroRun(t), u = sm(seg(t, 0, A_T1)) * 0.6 + seg(t, 0, A_T1) * 0.4, o = lerp3(A_O0, A_O1, u);
  return {p: [h[0] + o[0], h[1] + o[1], h[2] + o[2]], l: [h[0] + lerp(-1.1, -0.9, u), lerp(1.4, 0.7, u), h[2] + lerp(3.2, 1.5, u)], fov: lerp(44, 40, u), dof: 0.15}; };
const A2: CamK = {p: [21.8, 3.4, 0.2], l: [16.2, 0.8, 1.4], fov: 37};   // the swing keeps him in the frame
const aerialAt = (rt: number): CamK => {
  if (rt < A_T1) return aerialFollow(rt);
  const a = aerialFollow(A_T1), x = seg(rt, A_T1, C.buries), u = 1 - (1 - x) ** 2, P = [a, A2, F0];
  return {p: cr(P.map((c) => c.p), u), l: cr(P.map((c) => c.l), u), fov: lerp(40, F0.fov, u), dof: lerp(0.15, 0.5, u)}; };
const CANNON_TOP: V3 = [19.45, 1.0, 1.55];   // the breech and his patting hand
const HOWL: CamK = {p: [17.6, 0.9, 0.2], l: [13.8, 1.6, -4.6], fov: 40, dof: 0.3};
const CAPT: CamK = {p: [14.7, 2.5, -1.6], l: [12.4, 1.35, -4.0], fov: 34, dof: 0.45};
const WORM: CamK = {p: [21.1, 0.24, 2.3], l: [20.07, 0.3, 1.28], fov: 32, dof: 0.6};
const HEAP: CamK = {p: [17.2, 1.7, -0.4], l: [CX[1], 0.6, 1.0], fov: 46, dof: 0.15};   // over the gap, hole 2 centred, the heap behind it
const TR0: CamK = {p: [14.5, 1.3, 2.6], l: [4, 0.7, 1.0], fov: 40, dof: 0.35}, TR1: CamK = {p: [16.5, 2.2, 3.0], l: [2, 0.5, 1.0], fov: 40, dof: 0.3};
/** row 6: down the row's own axis, pulling back and up as the four guns pop in along it */
const TRUCK: [number, CamK][] = [[C.another + 0.3, TR0], [C.way, TR1], [R.mock - 0.1, toward(TR1, -0.03)]];
const CRANE: CamK[] = [TRUCK[TRUCK.length - 1][1], {p: [14.0, 5.0, 0.4], l: [9.5, 1.0, 4.5], fov: 46}, {p: [9.5, 3.2, -1.2], l: [9.5, 0.8, 3.0], fov: 44, dof: 0.35}];   // row 7 ends over the gap: the upright guns along the bottom, the crowd 3-5 m off
const craneAt = (rt: number): CamK => { const u = sm(seg(rt, R.mock - 0.1, C.laugh)); return {p: cr(CRANE.map((c) => c.p), u), l: cr(CRANE.map((c) => c.l), u), fov: lerp(46, 44, u), dof: 0.3}; };
const BAKER: CamK = {p: [9.3, 1.55, -1.0], l: [8.4, 1.3, 2.7], fov: 28, dof: 0.5};
const POLISH: CamK = {p: [22.6, 1.3, 4.7], l: [19.65, 1.05, 1.3], fov: 40, dof: 0.5};
const OVER_CAPT: CamK = {p: [10.8, 2.1, -5.6], l: [HERO_CAP[0], 1.2, HERO_CAP[2]], fov: 40, dof: 0.25};
const BONK: CamK = {p: [18.2, 1.6, -0.4], l: [19.4, 1.35, 1.6], fov: 36, dof: 0.45};   // from the water side
const CAPTHROW: CamK = {p: [13.6, 2.3, -2.6], l: [12.4, 1.5, -4.2], fov: 32, dof: 0.45};
/** the ride with the apple core (V3): just behind it, looking where it goes, the hero and the town behind him */
const rideCore = (rt: number): CamK => {
  const c = coreAt(Math.min(rt, C.him - 0.1)); if (!c) return OVER_CAPT;
  // over the hero's shoulder (behind him, away from the ship), the captain beyond; the camera turns a little with the core
  const ots: CamK = {p: [22.0, 2.6, 4.3], l: [17.0 + (c.p[0] - 16) * 0.15, 1.1, -0.6 + (c.p[2] + 1) * 0.15], fov: 44, dof: 0};
  return ots;
};
const KEEP0: CamK = {p: [76.9, 17.6, -38.4], l: [72, 17.3, -35.6], fov: 54, dof: 0.2};   // wider, at rail height: the gallery floor, rail and lamp housing round him
const BINO: CamK = {p: [KEEPER[0], 17.62, -36.05], l: [72, 6, -200], fov: 38, dof: 0};
const SLAM: CamK = {p: [22.5, 1.3, 3.4], l: [17.5, 1.6, -2.0], fov: 46, dof: 0.2};   // hull side, quay wall and a roped post; no cannon near the lens
const POST: CamK = {p: [27.55, 0.75, 2.75], l: [26.0, 0.8, 0.6], fov: 34, dof: 0.45};
const POSTS: CamK = {p: [28.6, 0.9, 2.6], l: [34, 0.7, 0.8], fov: 38, dof: 0.2};
const DRIFT: CamK = {p: [25.0, 13.5, 17.0], l: [24.0, -1.0, -14], fov: 64, dof: 0.3};   // from behind the hero and the fishwife on the quay: both bows, drifting and turning, their posts trailing
const YOUNG: CamK = {p: [19.6, 2.9, -1.2], l: [21.4, 1.1, -5.2], fov: 40, dof: 0.3};   // above the rail: it crosses below the faces
const TOPDOWN: CamK = {p: [21.6, 3.2, 2.6], l: [20.0, 0.5, 1.0], fov: 40, dof: 0.2};   // 60 degrees down: the gun's side and rust band show
/** the ride with the rope loop across the gap (no cut), rising to top-down on the cannon as it lands on "over" */
const rideLoop = (rt: number): CamK => {
  const a = loopAt(rt), b = loopAt(rt + 0.05); if (!a || !b) return YOUNG;
  const d = norm([b.p[0] - a.p[0], 0, b.p[2] - a.p[2]]);
  // from the quay behind the cannon, high and looking out to sea: the loop flying in at us with its rope trailing back to
  // the ship, the cannon low in frame; no quay wall in view
  const aim: V3 = [CANNON1_NECK[0] + 0.5, 1.3, CANNON1_NECK[2] - 2.2];
  const ride: CamK = {p: [CANNON1_NECK[0] + 1.0, 3.0, CANNON1_NECK[2] + 2.7], l: aim, fov: 52, dof: 0}; void d;
  return mix(mix(YOUNG, ride, sm(seg(rt, C.throws, C.throws + 0.45))), TOPDOWN, sm(seg(rt, C.over - 0.3, C.over + 0.02)));
};
/** rows 17-18: one view of the whole act from behind the cannon on the quay: the cannon and its loop in the lower
 *  foreground, the rope rising to the bollard on the bow, the bow and the sailors on deck beyond */
const TIGHT: CamK = {p: [18.6, 3.2, 5.6], l: [22.6, 1.0, -4.0], fov: 56, dof: 0.1};
const WIDE: CamK = toward({p: [25.8, 4.4, -1.4], l: [19.6, 1.1, 2.4], fov: 50, dof: 0.3}, 0.25);   // the crowd, and the cannon with its taut rope in the right third
const CUT: CamK = {p: [20.4, 0.45, -5.0], l: [20.0, 0.15, 1.0], fov: 48, dof: 0.3};
const KARMA0: [number, CamK][] = [[R.karma, {p: [9.0, 1.5, 5.6], l: [11.5, 1.0, 1.3], fov: 48, dof: 0.3}], [C.laughed, {p: [14.0, 1.5, 6.2], l: [15.8, 1.0, 1.4], fov: 48, dof: 0.3}],
  [C.tying + 0.3, {p: [20.6, 1.55, 6.6], l: [20.1, 1.0, 1.65], fov: 50, dof: 0.45}]];
/** the queue truck, with a key half way (on the same straight path) so the gates follow the captain being passed */
const KARMA: [number, CamK][] = [KARMA0[0], [(KARMA0[0][0] + KARMA0[1][0]) / 2, mix(KARMA0[0][1], KARMA0[1][1], 0.5)], KARMA0[1], KARMA0[2]];
const HEAPOUT: CamK = {p: [11.3, 2.6, 10.9], l: [11.2, 0.4, 5.0], fov: 52, dof: 0.3};   // the docker beside the empty heap's marks   // the dockmaster from the front, the bare patch behind him
const POUR: CamK = {p: [FOUNDRY[0] + 0.3, 1.55, FOUNDRY[2] + 1.6], l: [FOUNDRY[0] - 0.3, 0.75, FOUNDRY[2]], fov: 38, dof: 0.4};
const NEWPOSTS: CamK = {p: [21.0, 1.1, 2.2], l: [44, 0.6, 0.6], fov: 36, dof: 0.2};
const MATCH: CamK = {p: [21.6, 1.7, 3.6], l: [26.8, 0.55, 1.3], fov: 48, dof: 0.15};   // the post in the left third, the people and the car on the right   // the match cut's framing, both sides of "today"
const TOP_POST: CamK = {p: [26.9, 2.6, 2.0], l: [26.0, 0.3, 0.85], fov: 40, dof: 0.2};   // 70 degrees: the band and the body show

const PATH: Key[] = [
  // 1-2 hook: the aerial rides down onto Fable's frame on "buries"; push in 2x on "down"
  {t: 0, k: aerialAt, live: true, s: 'youngman', z: 'WS'},
  {t: C.buries, k: F0, e: 'lin', s: 'youngman', z: 'MS'},
  {t: C.down0, k: toward(F0, 0.03), e: 'lin', s: 'prop:cannon1', z: 'MS'},
  {t: C.down0 + 0.55, k: {...toward({...F0, l: CANNON_TOP}, 0.42), fov: 42, dof: 0.5}, e: 'out', s: ['youngman', 'prop:cannon1'], z: 'CU'},
  {t: R.laugh - 0.12, k: {...toward({...F0, l: CANNON_TOP}, 0.45), fov: 42, dof: 0.5}, e: 'lin', s: ['youngman', 'prop:cannon1'], z: 'CU'},
  // 3 laugh: whip up to the bow rail; 4 whip down to the worm at ground level
  {t: C.sailors, k: HOWL, w: true, s: 'prop:rail', z: 'MS'},
  {t: C.careful - 0.05, k: toward(HOWL, 0.25), e: 'lin', s: 'prop:rail', z: 'MS'},
  {t: C.shoot - 0.25, k: CAPT, e: 'io', s: 'banker', z: 'CU'},
  {t: C.worm - 0.12, k: WORM, w: true, s: 'prop:worm', z: 'ECU'},
  {t: R.again - 0.15, k: toward(WORM, 0.2), e: 'lin', s: 'prop:worm', z: 'ECU'},
  // 5-6 again: to hole 2 with the heap behind, then one truck down the row's axis, pulling back and up
  {t: R.again + 0.3, k: HEAP, w: true, s: 'prop:hole2', z: 'MS'},
  {t: C.another, k: toward(HEAP, 0.04), e: 'lin', s: 'prop:hole2', z: 'MS'},
  ...TRUCK.map(([t, k], i): Key => ({t, k, e: i === 0 ? 'in' : i === TRUCK.length - 1 ? 'out' : 'lin', s: 'prop:rowaxis', z: 'WS'})),
  // 7-8 mock: crane up and back over the guns to the gap side, the crowd 3-5 m off; push in on the baker
  {t: R.mock - 0.1, k: craneAt, live: true, s: 'prop:rowaxis', z: 'WS'},
  {t: C.whole, k: craneAt, live: true, s: 'prop:crowd', z: 'WS'},
  {t: C.laugh, k: CRANE[2], e: 'lin', s: 'prop:crowd', z: 'WS'},
  {t: C.guns + 0.2, k: toward(CRANE[2], 0.06), e: 'lin', s: 'prop:crowd', z: 'WS'},
  {t: C.genius - 0.05, k: BAKER, e: 'io', s: 'baker', z: 'MCU'},
  {t: R.worse - 0.42, k: toward(BAKER, 0.08), e: 'lin', s: 'baker', z: 'MCU'},
  // 9-10 worse: whip to sunrise and the rag; whip to the captain's raised arm, ride the core onto the cap
  {t: R.worse + 0.05, k: POLISH, w: true, s: 'youngman', z: 'MCU'},
  {t: C.captains - 0.3, k: toward(POLISH, 0.12), e: 'lin', s: 'youngman', z: 'MCU'},
  {t: C.captains, k: CAPTHROW, w: true, s: 'banker', z: 'CU'},
  {t: C.throw + 0.08, k: toward(CAPTHROW, 0.04), e: 'lin', s: 'banker', z: 'CU'},
  {t: C.throw + 0.1, k: rideCore, live: true, w: true, s: 'youngman', z: 'MS'},
  {t: C.him - 0.1, k: rideCore, e: 'lin', s: 'youngman', z: 'MCU'},
  {t: C.him + 0.05, k: BONK, w: true, s: 'youngman', z: 'MCU'},
  {t: R.storm - 0.25, k: toward(BONK, 0.1), e: 'lin', s: 'youngman', z: 'MCU'},
  // 11 storm: fly to the lighthouse, push in on the keeper, into his binocular view; 12 fly into the gap for the slam
  {t: R.storm + 0.2, k: KEEP0, w: true, s: 'teacher', z: 'MS'},
  {t: C.hits - 0.1, k: toward(KEEP0, 0.35), e: 'out', s: 'teacher', z: 'MS'},
  {t: C.hits + 0.12, k: BINO, e: 'in', s: 'prop:wall', z: 'EWS'},
  {t: C.waves - 0.18, k: {...BINO, l: [72, 7, -200], fov: 34}, e: 'lin', s: 'prop:wall', z: 'EWS'},
  {t: C.slam - 0.1, k: SLAM, w: true, s: 'prop:gap', z: 'WS'},
  {t: R.fake, k: toward(SLAM, 0.08), e: 'lin', s: 'prop:gap', z: 'WS'},
  // 13-14 fake: hard cut on "Crack!" to the post; along the posts as they pop; pull out to the drifting ships
  {t: C.crack, k: POST, cut: true, s: 'prop:post0', z: 'CU'},
  {t: C.crack + 0.45, k: toward(POST, 0.04), e: 'lin', s: 'prop:post0', z: 'CU'},
  {t: C.posts - 0.05, k: POSTS, e: 'io', s: 'prop:posts', z: 'MS'},
  {t: C.out + 0.2, k: toward(POSTS, 0.06), e: 'lin', s: 'prop:posts', z: 'MS'},
  {t: C.drift + 0.1, k: DRIFT, w: true, s: 'prop:bows', z: 'WS'},
  {t: C.one - 0.25, k: toward(DRIFT, 0.06), e: 'lin', s: 'prop:bows', z: 'WS'},
  // 15-18 hold: whip to the young sailor's wind-up; ride the loop onto the cannon on "over"; tilt up the rope on "snaps"; hold on the deck for "dead"
  {t: C.one + 0.1, k: YOUNG, w: true, s: 'paperboy', z: 'MCU'},
  {t: C.throws - 0.02, k: toward(YOUNG, 0.06), e: 'lin', s: 'paperboy', z: 'MCU'},
  {t: C.throws, k: rideLoop, live: true, s: 'prop:cannon1', z: 'MS'},
  {t: C.over + 0.05, k: TOPDOWN, e: 'lin', s: 'prop:cannon1', z: 'MS'},
  {t: C.snaps - 0.3, k: {...toward(TOPDOWN, 0.15), roll: 10}, e: 'lin', s: 'prop:cannon1', z: 'MS'},
  {t: C.snaps - 0.08, k: TIGHT, w: true, s: 'prop:tight', z: 'WS'},
  {t: C.see - 0.25, k: toward(TIGHT, 0.06), e: 'lin', s: 'prop:tight', z: 'WS'},
  // 19-21 turn: wide on the cheering quay as the sun breaks through; the cutaway; push in 2x on "rock"
  {t: C.see - 0.02, k: WIDE, w: true, s: 'prop:quay', z: 'WS'},
  {t: C.half - 0.05, k: toward(WIDE, 0.04), e: 'lin', s: 'prop:quay', z: 'WS'},
  {t: C.half + 0.25, k: CUT, e: 'io', s: 'prop:cannon1', z: 'MS'},
  {t: C.rock - 0.12, k: {...toward(CUT, 0.15), p: [CUT.p[0] + 0.6, lerp(CUT.p[1], CUT.l[1], 0.15), lerp(CUT.p[2], CUT.l[2], 0.15)]}, e: 'lin', s: 'prop:cannon1', z: 'MS'},
  {t: C.rock + 0.4, k: {...toward({...CUT, p: [CUT.p[0] + 0.6, CUT.p[1], CUT.p[2]]}, 0.42), dof: 0.35}, e: 'out', s: 'prop:cannon1', z: 'CU'},
  {t: R.karma - 0.35, k: {...toward({...CUT, p: [CUT.p[0] + 0.6, CUT.p[1], CUT.p[2]]}, 0.44), dof: 0.35}, e: 'lin', s: 'prop:cannon1', z: 'CU'},
  // 22-23 karma: whip to the golden row, one truck along the queue to the two-shot
  ...KARMA.map(([t, k], i): Key => ({t, k, ...(i === 0 ? {w: true} : {e: i === KARMA.length - 1 ? 'out' : 'lin'}), s: i === 3 ? ['youngman', 'banker'] : i === 0 ? 'prop:karmaA' : 'prop:karmaB', z: 'MS'})),
  {t: R.twist - 0.05, k: toward(KARMA[3][1], 0.04), e: 'lin', s: ['youngman', 'banker'], z: 'MS'},
  // 24-26 twist: whip to the dockmaster at the empty heap; hard cut on "cast" to the pour; hard cut on "posts" to the new posts
  {t: R.twist + 0.3, k: HEAPOUT, w: true, s: 'mechanic', z: 'MS'},
  {t: C.cast - 0.02, k: toward(HEAPOUT, 0.08), e: 'lin', s: 'mechanic', z: 'MS'},
  {t: C.cast, k: POUR, cut: true, s: 'prop:pour', z: 'CU'},
  {t: C.newPosts - 0.02, k: toward(POUR, 0.12), e: 'lin', s: 'prop:pour', z: 'CU'},
  {t: C.newPosts, k: NEWPOSTS, cut: true, s: 'prop:posts', z: 'MS'},
  {t: C.today - 0.02, k: MATCH, e: 'io', s: 'prop:post0', z: 'MS'},
  // 27-28 loop: match cut on "today", slow push; tilt down to the post on "down"; hold, rising a little
  {t: C.today, k: MATCH, cut: true, s: 'prop:post0', z: 'MS'},
  {t: C.down1 - 0.1, k: toward(MATCH, 0.12), e: 'io', s: 'prop:post0', z: 'MS'},
  {t: C.down1 + 0.75, k: TOP_POST, e: 'io', s: 'prop:post0', z: 'CU'},
  {t: 60, k: {...TOP_POST, p: lerp3(TOP_POST.p, [26.9, 3.6, 2.4], 1), roll: 10}, e: 'lin', s: 'prop:post0', z: 'CU'},
];
const valAt = (key: Key, rt: number) => typeof key.k === 'function' ? key.k(rt) : key.k;
/** camera kicks on hits (story events): [time, strength] */
const SHAKES: [number, number][] = [[C.down0, 1], [C.four, 0.3], [C.nose, 0.3], [C.all, 0.3], [C.way, 0.3], [C.tear, 0.5], [C.holds, 0.35], [C.slam + 0.06, 1.4], [C.dock + 0.04, 0.7], [C.crack, 1.1], [C.over, 0.4], [C.snaps + 0.02, 1.0], [C.rock, 0.8], [C.lguns, 0.25]];
/** the shot name changes only at the four hard cuts, so the engine sees one continuous take between them */
const shotOf = (rt: number) => rt < C.crack ? 'harbour' : rt < C.cast ? 'storm' : rt < C.newPosts ? 'foundry' : rt < C.today ? 'posts' : 'today';
function baseAt(rt: number): CamK {
  let i = 0; while (i + 1 < PATH.length && PATH[i + 1].t <= rt) i++;
  const a = PATH[i], b = PATH[i + 1];
  if (a.live || !b) return valAt(a, rt);
  if (b.cut) return valAt(a, rt);
  if (b.w) { const t0 = Math.max(a.t, b.t - WHIP_T); return rt < t0 ? valAt(a, Math.min(rt, t0)) : mix(valAt(a, t0), valAt(b, b.t), ez('io', (rt - t0) / (b.t - t0))); }
  return mix(valAt(a, a.t), valAt(b, b.t), ez(b.e ?? 'io', (rt - a.t) / (b.t - a.t)));
}
const camOf = (rt: number): CamK => {
  const c = baseAt(rt); let ox = 0, oy = 0;
  for (const [t, a] of SHAKES) { const k = rt - t; if (k < 0 || k > 0.38) continue; const d = Math.exp(-k * 9) * a; oy += Math.sin(k * 52) * 0.05 * d; ox += Math.sin(k * 41 + 1) * 0.03 * d; }
  if (!ox && !oy) return c;
  const dist = Math.hypot(c.l[0] - c.p[0], c.l[1] - c.p[1], c.l[2] - c.p[2]);
  return {...c, l: [c.l[0] + ox * dist * 0.5, c.l[1] + oy * dist * 0.5, c.l[2]]};
};
const dirOf = (c: CamK) => norm([c.l[0] - c.p[0], c.l[1] - c.p[1], c.l[2] - c.p[2]]);
export const CAM_PATH = (rt: number): CamPathKey => {
  const c = camOf(rt), shot = shotOf(rt);
  // motion blur from the camera's own turn and travel (whips and rides), none across a cut
  let blur = 0;
  if (shotOf(rt - 1 / 30) === shot && rt > 1 / 30) { const q = camOf(rt - 1 / 30), d0 = dirOf(q), d1 = dirOf(c);
    const turn = Math.acos(Math.min(1, d0[0] * d1[0] + d0[1] * d1[1] + d0[2] * d1[2])) * 180 / Math.PI;
    const move = Math.hypot(c.p[0] - q.p[0], c.p[1] - q.p[1], c.p[2] - q.p[2]) / Math.max(1, Math.hypot(c.l[0] - c.p[0], c.l[1] - c.p[1], c.l[2] - c.p[2])) * 180 / Math.PI;
    blur = Math.min(6, Math.max(0, (turn + 0.15 * move - 2.0) * 1.3)); }   // whips blur; trucks and rides stay readable
  let i = 0; while (i + 1 < PATH.length && PATH[i + 1].t <= rt) i++;
  return {p: c.p, l: c.l, fov: c.fov, roll: c.roll ?? 0, blur, shot, key: String(i), dof: c.dof};
};

CAMREF.at = (rt) => baseAt(rt).p;

// ---------------------------------------------------------------- what the gates read (subjects per row; the camera is CAM_PATH's)
export const PROPS: Props = {
  cannon1: [[20, 0.6, 1.0], 0.5], worm: [[20.18, 0.15, 1.36], 0.12], row: [[5, 0.5, 1], [16, 0.8, 0.6]], core: [[16, 1.4, -1], 0.3],
  wall: [[72, 20, -200], [200, 30, 10]], ship: [[16, 1, -2], [6, 3, 3]], post0: [[26, 0.7, 0.85], 0.5], harbour: [[15, 2, -5], [40, 10, 20]],
  loop: [[20, 1, 1], 0.5], rope: [[18.6, 1.1, -2.4], [2.5, 1, 3]], lighthouse: [[72, 10, -33], 3], gap: [[18, 0.6, -0.8], 0.6], quay: [[19, 1, 4], [6, 1.5, 3]], pour: [[FOUNDRY[0] - 0.45, 0.8, FOUNDRY[2]], 0.6], posts: [[35, 0.7, 0.85], [10, 0.7, 0.6]],
  heap: [[10.6, 0.5, 4.2], [1.5, 0.6, 1.5]], hole2: [[14, 0.5, 1], 0.5], rowaxis: [[4, 0.5, 1], [10, 0.6, 0.6]], rail: [[14.1, 1.4, -4.9], 0.8], karma: [[12.5, 0.9, 1.75], [2, 0.8, 0.6]], karmaA: [[12.3, 0.9, 1.75], [1, 0.8, 0.5]], bows: [[24.6, 0.5, -7], [5, 1.5, 2]], tight: [[22.4, 0.9, -2.6], [1.5, 1, 3.4]], karmaB: [[15.0, 0.9, 1.75], [1, 0.8, 0.5]], patch: [[HEAP0[0] + 0.4, 0.1, HEAP0[1] + 0.9], 0.8], row2: [[-8, 0.5, 1], [3, 0.6, 0.6]], crowd: [[9.5, 1, 4], [3, 1, 1.5]], deck: [[17, 1.0, -9], 1.5],
};
export const CAMERA: CamStyle = {dissolve: 0, dur: 1.2};
/** TAKES for the gates, built from PATH itself: one take per beat, one key per CAM_PATH key with the subject that key
 *  frames; a whip key that lands within 0.35 s of the beat's start is the take's own opening (one picture change) */
const kk = (at: number, sub: string | string[], size: Size, whip = false) => K(at, sub, size, 0, 5, 40, whip ? {dur: WHIP_T, move: 'whip'} : {dur: 1.2});
const activeAt = (t: number) => { let i = 0; while (i + 1 < PATH.length && PATH[i + 1].t <= t + 1e-6) i++; return PATH[i]; };
const BEATS = Object.entries(R).sort((a, b) => a[1] - b[1]);
export const TAKES: Take[] = BEATS.map(([name, t0], bi): Take => {
  const t1 = bi + 1 < BEATS.length ? BEATS[bi + 1][1] : 999;
  const inside = PATH.filter((x) => x.t > t0 + 1e-3 && x.t < t1 - 1e-3 && x.t < 54);
  const open = inside.length && inside[0].w && inside[0].t - t0 < 0.35 ? inside.shift()! : activeAt(t0);
  return {name, hard: true, keys: [kk(t0, open.s, open.z, !!open.w), ...inside.map((x) => kk(x.w ? x.t - WHIP_T / 2 : x.t, x.s, x.z, x.w))]};
});
/** every whip of CAM_PATH, so the framing gates skip its frames (inWhip covers +-3 frames of each mark) */
export const WHIPS: Whip[] = PATH.filter((x) => x.w).flatMap((x) => [x.t - 0.3, x.t - 0.2, x.t - 0.1, x.t, x.t + 0.03].map((t) => ({t, s: 0})));
export const KICKS: Kick[] = SHAKES.map(([t, a]) => ({t, a, z: 0}));
/** lightning: a short white flash of the whole picture on the storm's hit words */
export const FLASHES: Flash[] = [{t: C.hits + 0.15, a: 0.3}, {t: C.slam, a: 0.3}, {t: C.crack, a: 0.4}];
