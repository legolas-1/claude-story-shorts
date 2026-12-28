// 23 fix round, look/sz switch on: the captain's acting in the laugh shot, from his 24-pose sheet
// (reference/pose_sheets_23/captain_laugh.png; its numbers in poses_captain_laugh.ts).
// Video 22's pipeline (22_frozen_station_clock/posetrack.ts), for a sheet that also draws shoulders and elbows:
//  1 each drawn pose becomes a vector of numbers (below); a centripetal Catmull-Rom runs through the vectors, so the
//    path between two drawings curves like the drawings do (posetrack's own catmullRom; no straight tweens)
//  2 a time warp: anchors [place in the sequence, seconds] land the story poses on spoken words; between two anchors
//    the poses spread evenly, eased as the move asks (in and out, only in for a hit, only out for a settle)
//  3 the mapping to the card. The sheet's mannequin has the card's arm (upper 46 px, forearm 44 px = 0.23 m, 0.22 m:
//    0.005 m a pixel) and trunk (79 px = 0.40 m), but a small head and long legs, so every joint is taken RELATIVE to
//    the joint it hangs from: hand and elbow from the shoulder, the shoulders from the body's lean (how far the head
//    stands to the side of the pelvis), the crouch from the pelvis' height. His own left is on the picture's right = the card's
//    +x side (`hR`, the pipe hand); nothing is mirrored.
//  4 the picture's plane is turned toward the lens (`psi`, radians about the vertical, + = the picture's right swung
//    back): the sheet is a front view, the laugh's lenses stand to one side of his front.
// A smooth function of time (the people layer asks for sub-frames).
import {SHEET, SHEET_FLOOR, type SheetPose23} from './poses_captain_laugh';
import {catmullRom} from './posetrack';
import {DIMS16, hipFrame, type PoseKey, type V3} from '../../engine/chars_card/pose';

type XY = [number, number];
const D = DIMS16, DEG = Math.PI / 180;
/** metres a sheet pixel (arms and trunk) */
export const PX = 0.005;
/** the sheet's standing trunk (pelvis to the shoulders' middle), pelvis height and the middle between the feet, px */
const TORSO = 79, PELVIS_H = 66, MID_X = 147.5;
/** the crouch: metres the hips sink a pixel of pelvis height (the sheet's leg 65 px = the card's 0.42 m, taken at 0.9) */
const BOB_K = 0.0058;
/** the sideways lean (roll): the card's head stands this far over its hips, metres; the roll puts the head as far to
 *  the side of the hips as the sheet draws it (in metres: at the sheet's own angle the card's high, wide head swung a
 *  head's width past his feet in the catch) */
const HEAD_UP = D.headY - D.leg - 0.02;
/** the belly laugh's bounce on top of the sheet's (its pelvis moves 2 px): his knees give between each "ha" (1, 3) and
 *  straighten on it (2, 4), metres (never above standing: the feet stay down and the legs keep their length) */
const HA: Record<number, number> = {1: -0.03, 2: 0, 3: -0.032, 4: -0.002};
/** a foot's pose x a pixel from the middle (the sheet's standing feet, 30.5 px out, = the card's 0.1) */
const FOOT_K = 0.1 / 30.5;
/** the forward lean of each drawn pose, radians (+ = toward the lens): a front view cannot show it. Back in the belly
 *  laugh (deeper on each "ha"), upright in the jolt, down over the fumble to the catch, back in the wind-up, into the
 *  jab on the hit */
const LEAN = [-0.12, -0.2, -0.1, -0.21, -0.06, 0.04, 0.1, 0.16, 0.2, 0.24, 0.26, 0.24, 0.12, -0.04, 0, 0.03, 0.07, 0.03, -0.05, -0.1, 0.1, 0.13, 0.07, 0.03];
/** the least elbow bend, radians: 16 degrees everywhere (the sheet's hanging laugh arm is drawn 17 degrees off
 *  straight, and 4 mm of reach is the whole way from 20 degrees to 12), but for the hit (21), the only straight arm */
const BEND = 16 * DEG, bendOf = (n: number) => (n === 21 ? 4 * DEG : BEND);
/** 1 = the stem lies along the forearm (the wag 16-19, the jab 21-24); 0 = at the sheet's own angle (the catch and
 *  the recovery hold the bowl with the stem up; the wind-up 19-20 cocks the wrist) */
const alongOf = (n: number) => ((n >= 16 && n <= 18) || n >= 21 ? 1 : 0);
const CATCH_ANGLE = -112;
/** where the card leaves the sheet, and why. The sheet's mannequin has a small head; the card's head is 0.47 m wide and
 *  starts 0.12 m over the shoulders, and the shot's second lens stands 0.65 rad round to his left. Drawn as the sheet
 *  draws them, the pipe hand of the recovery, the wag and the wind-up (13-20) sat in front of his chest and beside his
 *  jaw: from that lens the bowl's smoke rose across his face, and the wind-up's stem (the sheet: up and in, -105 and
 *  -137 degrees) lay on it. So from 13 to 20 the pipe hand is held 10 to 25 px further out to his side, its elbow low
 *  (the same arm: a raised forearm on a hanging upper arm), and the wind-up cocks the stem up and OUT (-75, -55).
 *  [hand x, y, elbow x, y] from the shoulder, px (x right, y up); stem: degrees in the picture. */
const PIPE_ARM: Record<number, [number, number, number, number]> = {
  13: [30, -48, 40, -40], 14: [50, -24, 32, -46], 15: [52, -26, 32, -46], 16: [46, -4, 27, -44], 17: [68, -29, 28, -45], 18: [42, 0, 27, -44],
  19: [46, 18, 52, -22], 20: [42, -6, 60, 2]};
const STEM: Record<number, number> = {19: -75, 20: -55};
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (u: number) => { u = cl(u); return u * u * (3 - 2 * u); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** a sheet point from another, x right and y UP, px */
const rel = (a: XY, o: XY): XY => [a[0] - o[0], o[1] - a[1]];

/** one drawn pose as numbers: [0-1] pipe hand from its shoulder, [2-3] its elbow, [4-5] other hand, [6-7] its elbow
 *  (px, x right, y up), [8] roll, [9] lean, [10] hip shift m, [11] shrug m, [12] bob m, [13] head roll, [14-15] feet x
 *  (his left, his right), [16] least bend, [17] the stem's angle in the picture (radians, 0 = right, + = down),
 *  [18] stem along the forearm */
function vec(p: SheetPose23): number[] {
  const torso = Math.hypot((p.shR[0] + p.shL[0]) / 2 - p.pelvis[0], (p.shR[1] + p.shL[1]) / 2 - p.pelvis[1]);
  const arm = PIPE_ARM[p.n] ?? [...rel(p.haL, p.shL), ...rel(p.elL, p.shL)];
  return [...arm, ...rel(p.haR, p.shR), ...rel(p.elR, p.shR),
    Math.asin(cl((p.head[0] - p.pelvis[0]) * PX / HEAD_UP, -0.5, 0.5)), LEAN[p.n - 1],
    cl((p.pelvis[0] - MID_X) * PX * 0.8, -0.07, 0.07), cl((torso - TORSO) * PX * 0.8, -0.035, 0.045),
    (SHEET_FLOOR - p.pelvis[1] - PELVIS_H) * BOB_K + (HA[p.n] ?? 0), 0.8 * p.tilt * DEG,
    (p.ftL[0] - MID_X) * FOOT_K, (p.ftR[0] - MID_X) * FOOT_K, bendOf(p.n),
    (STEM[p.n] ?? (p.pipe[0] === 'hand' ? (p.pipe[1] as number) : CATCH_ANGLE)) * DEG, alongOf(p.n)];
}
const V = SHEET.map(vec);

/** the drawn poses in the order he plays them: the belly laugh's four poses twice round and back to its first, the
 *  jolt and fumble 5-10, the catch 11-12, the recovery 13-15, the wag 16-17-18 twice (a beat on each 17), the wind-up
 *  19-20, the hit 21, its overshoot 22, the settle 23-24 */
export const SEQ = [1, 2, 3, 4, 1, 2, 3, 4, 1, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 17, 18, 19, 20, 21, 22, 23, 24];
type Ease = 'lin' | 'io' | 'soft' | 'in' | 'hit' | 'out';
type Anchor = {i: number; t: number; ease: Ease};
/** the voice's times the track needs, seconds: t0 the shot's start, the words "drops", "pipe", "It'll", "sink", and
 *  `hit` the stressed syllable of "Sunday" */
export type CapTimes = {t0: number; drops: number; pipe: number; ill: number; sink: number; hit: number};
const FR = 1 / 30;
/** the chuckle after the settle: seconds it starts before the settle ends; the hips' dip and the shoulders' rise per
 *  "ha" (metres) and the head's rock (radians) */
const CHUCKLE_LEAD = 0.2, CHUCKLE = {bob: 0.024, shrug: 0.011, head: 0.04};
/** (review, no fast bounce) chuckles a second: 3 read as shaking */
const CHUCKLE_HZ = 0.7;
/** where the story poses land (the ease is the way INTO the anchor from the one before) */
const anchors = (w: CapTimes): Anchor[] => [
  {i: 0, t: w.t0, ease: 'lin'},
  {i: 8, t: w.drops - 4 * FR, ease: 'lin'},        // the laugh loop, 4 frames a pose at this voice, up to just before "drops"
  {i: 9, t: w.drops, ease: 'lin'},                 // 5 the jolt: on "drops", a frame and a half after the pipe has left his lip
  {i: 15, t: w.pipe, ease: 'lin'},                 // 11 the catch ON "pipe" (the hands arrive at speed: a catch, not a landing)
  {i: 16, t: w.pipe + 3.8 * FR, ease: 'out'},      // 12: the catch held (11 to 12 is its small recoil)
  {i: 17, t: w.pipe + 9 * FR, ease: 'soft'},       // 13 up out of the crouch
  {i: 18, t: w.pipe + 13 * FR, ease: 'lin'},      // 14 upright (13 and 14 have their own anchors: on one ease his head went 11 cm in a frame and a hand 15)
  {i: 19, t: w.ill - 4.5 * FR, ease: 'out'},         // 15 the recovery done before "It'll"
  {i: 20, t: w.ill - 2.5 * FR, ease: 'io'},        // 16 the stem raised
  {i: 21, t: w.ill, ease: 'in'},                   // 17 the wag's beat on "It'll"
  {i: 22, t: (w.ill + w.sink) / 2, ease: 'io'},    // 18 back up
  {i: 23, t: w.sink, ease: 'in'},                  // 17 the beat on "sink"
  {i: 24, t: w.sink + 4 * FR, ease: 'out'},        // 18
  {i: 26, t: w.hit - 5 * FR, ease: 'io'},          // 20 the wind-up, reached before "Sunday" and held a moment (slow in)
  {i: 27, t: w.hit, ease: 'hit'},                  // 21 THE HIT on the stressed syllable: it speeds up into it, no slow-in
  {i: 28, t: w.hit + 2 * FR, ease: 'out'},         // 22 the overshoot two frames later
  {i: 30, t: w.hit + 14 * FR, ease: 'io'},         // 24 the settle
];
// 'hit': u^1.6 over the jab's 5 frames: each frame's step larger than the last, the last 0.30 of the way (a hand step
// under the 0.2 m a frame the hands check has passed before)
const eased = (u: number, e: Ease) => (e === 'lin' ? u : e === 'io' ? lerp(u, sm(u), 0.8) : e === 'soft' ? lerp(u, sm(u), 0.45) : e === 'in' ? u * u : e === 'hit' ? u ** 1.6 : 1 - (1 - u) * (1 - u));

export type CapRig = {
  /** this frame's key of the card's pose track (chars_card/pose PoseKey, raw hands) */
  key: PoseKey;
  /** the place in SEQ (a fraction between two poses) and the drawn pose nearest to it */
  x: number; n: number;
  /** the pipe: the stem's angle in the picture (radians, 0 = right, + = down), how far it lies along the forearm (0-1),
   *  and the picture plane's turn */
  stem: number; along: number; psi: number;
};
export type CapTrack = {
  at: (t: number) => CapRig;
  /** the time the i-th pose of SEQ is reached, seconds */
  timeOf: (i: number) => number;
  /** the frame (30 a second) each of SEQ's poses lands on: [pose n, frame] */
  landings: () => [number, number][];
  end: number;
};
/** the hand kept off the body: where the sheet (a front view) draws it over the trunk it is pushed out to the bean's
 *  surface, away from the bean's axis (ahead where it lies over the belly, sideways at the hip), continuous at the
 *  bean's edge. hf: chars_card/pose hipFrame of this frame's lean and roll. */
function offBody(h: V3, hf: (x: number, y: number, z: number) => V3, fat: number): V3 {
  const r = D.bodyR * fat, a = hf(0, cl(h[1], D.body0 + r, D.body1 - r), 0);
  const R2 = (r + 0.055) ** 2 - (h[1] - a[1]) ** 2, dx = h[0] - a[0], dz = Math.max(h[2] - a[2], 0.02), d = Math.hypot(dx, dz);
  if (R2 <= 0 || d * d >= R2) return h;
  const k = Math.sqrt(R2) / d;
  return [a[0] + dx * k, h[1], a[2] + dz * k];
}
/** the captain's track. fat: the fat the card draws him with (chars_card/pose cardFat); psi(t): the picture plane's
 *  turn toward the lens at t. */
export function capTrack(w: CapTimes, fat: number, psi: (t: number) => number): CapTrack {
  const A = anchors(w), end = A[A.length - 1].t;
  const xAt = (t: number): number => {
    if (t <= A[0].t) return A[0].i;
    if (t >= end) return A[A.length - 1].i;
    let k = 0; while (k + 2 < A.length && t >= A[k + 1].t) k++;
    const a = A[k], b = A[k + 1];
    return a.i + (b.i - a.i) * eased((t - a.t) / (b.t - a.t), b.ease);
  };
  const timeOf = (i: number): number => { let lo = A[0].t, hi = end; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (xAt(m) < i) lo = m; else hi = m; } return (lo + hi) / 2; };
  const P = (i: number) => V[SEQ[cl(i, 0, SEQ.length - 1)] - 1];
  const at = (t: number): CapRig => {
    const x = xAt(t), k = Math.min(SEQ.length - 2, Math.floor(x));
    const v = catmullRom(P(k - 1), P(k), P(k + 1), P(k + 2), x - k);
    // after the settle he is held loose, never frozen: a small chuckle bobs his hips and shoulders slowly (CHUCKLE_HZ),
    // his head rocks with it, and the pipe arm sags a little over the first second. It starts as the settle arrives
    // (CHUCKLE_LEAD before its end), so no frame of the shot's last ten is still.
    const c = sm((t - end + CHUCKLE_LEAD) / 0.25), ph = (t - end + CHUCKLE_LEAD) * 2 * Math.PI * CHUCKLE_HZ, ha = c * (0.5 - 0.5 * Math.cos(ph)) * (0.65 + 0.35 * Math.exp(-Math.max(0, t - end))), sag = sm((t - end) / 1.2);
    const [aLx, aLy, eLx, eLy, aRx, aRy, eRx, eRy, roll, lean, shift] = v;
    const shrug = v[11] + CHUCKLE.shrug * ha, bob = v[12] - CHUCKLE.bob * ha, headRoll = v[13] + CHUCKLE.head * c * Math.sin(ph / 2);
    const ps = psi(t), cp = Math.cos(ps), sp = Math.sin(ps), hf = hipFrame(lean, roll, D);
    const off = (sh: V3, px: number, py: number): V3 => [sh[0] + px * PX * cp, sh[1] + py * PX, sh[2] - px * PX * sp];
    const shP = hf(D.shoulderX * fat, D.shoulderY + shrug, 0.02), shO = hf(-D.shoulderX * fat, D.shoulderY + shrug, 0.02);
    const key: PoseKey = {raw: true,
      hR: offBody(off(shP, aLx, aLy - 4 * sag), hf, fat), eR: off(shP, eLx, eLy - 3 * sag),
      hL: offBody(off(shO, aRx, aRy), hf, fat), eL: off(shO, eRx, eRy),
      fR: [v[14], 0, 0.04], fL: [v[15], 0, 0.04], lean, roll, shift, shrug, bob, headRoll,
      bendMin: cl(v[16], 3 * DEG, BEND), tilt: 0, hopY: 0};
    return {key, x, n: SEQ[cl(Math.round(x), 0, SEQ.length - 1)], stem: v[17], along: cl(v[18]), psi: ps};
  };
  return {at, timeOf, end, landings: () => SEQ.map((n, i) => [n, timeOf(i) * 30] as [number, number])};
}
