// 23 beats/rival_pipe: the captain's pipe gag on the beach (moved from the old story's laugh). Before it he stands calm,
// the pipe in his mouth (lensPipe). He belly-laughs, the pipe falls from his mouth on "drops", he fumbles and catches it on "pipe", wags the stem on "Trains don't" and jabs it at
// the car on "swim". His body plays the 24 poses of his drawn sheet (captrack.ts); the pipe follows his head, then his
// pipe hand (his own left, the card's +x arm hR). Owner: the rival beat.
import * as THREE from 'three';
import {T} from '../../../engine/core/clock';
import {cardJoints, cardFat, DIMS16, type CardJointsIn} from '../../../engine/chars_card/pose';
import {catmullRom} from '../posetrack';
import {capTrack, type CapRig} from '../captrack';
import {CAPT_L} from '../layout';
import {CAPTAIN, body, add, lerp3, cl, sm, type V3} from './kit';

/** the words he plays on (seconds). captrack.ts needs them in this order with room between: the catch + 13 frames before
 *  "Trains", "don't" + 4 frames before the hit - 5 */
export const W = {drops: T('rival', 'drops'), pipe: T('rival', 'pipe'), trains: T('rival', 'Trains'), dont: T('rival', "don't"), swim: T('rival', 'swim')};
/** the laugh's two loops end just before "drops"; one loop takes this long (a slow roll, not a shake: ten frames a pose) */
const LAUGH_LOOP = 1.35;
const LAUGH0 = W.drops - 4 / 30 - 2 * LAUGH_LOOP;
const CAPT_S = CAPTAIN.scale ?? 1;
/** his facing on the beach: between the close lens in front of him and the wide one to his left */
export const CAP_FACE = 0.3;
const stemYaw = (dx: number, dz: number) => Math.atan2(-dz, dx);
/** the long clay pipe's stem from the bowl's middle to the mouthpiece: the bowl hangs clear of his face */
const PIPE_STEM = 0.3;
export const PIPE_LEN = PIPE_STEM * CAPT_S;
/** the side the bowl hangs on (a level world direction): the smoke drifts that way, off his head */
export const pipeSide = (): V3 => body([0, 0, 0], CAP_FACE, 1, 0.94, 0, 0.35);
/** the jab's hit: the word's first vowel, 0.07 s in */
const CAP_HIT = W.swim + 0.07;
/** the turn of the pose sheet's picture plane toward the lens, radians: for the close lens, then for the wide one (it
 *  turns over the recovery, from the catch to just before "Trains") */
const CAP_PSI: [number, number] = [-0.07, 0.45];
const capPsi = (t: number) => CAP_PSI[0] + (CAP_PSI[1] - CAP_PSI[0]) * sm((t - W.pipe - 0.1) / (W.trains - 0.1 - W.pipe - 0.1));
const CAP_TRACK = capTrack({t0: LAUGH0, drops: W.drops, pipe: W.pipe, ill: W.trains, sink: W.dont, hit: CAP_HIT}, cardFat(CAPTAIN.fat, DIMS16), capPsi);
/** before the laugh's own start the same loop is played back in whole loops, so any earlier beat may show him laughing */
const CAP_LOOP = (W.drops - 4 / 30 - LAUGH0) / 2;
export const capLoopT = (t: number): number => (t >= LAUGH0 ? t : LAUGH0 + ((((t - LAUGH0) % CAP_LOOP) + CAP_LOOP) % CAP_LOOP));
/** the raised stem is held from "Trains" to "don't": the sheet's second wag would shake it up and down in five frames
 *  (both ends are the same drawn pose, so the hold joins without a step) */
const heldWag = (t: number): number => (t > W.trains && t < W.dont ? W.trains : t);
type CapNow = {rig: CapRig; J: ReturnType<typeof cardJoints>};
const capMemo = new Map<number, CapNow>();
/** the captain on the beach at time t: his pose track's key and the joints the card draws from it */
export const capNow = (t: number): CapNow => {
  const m = capMemo.get(t); if (m) return m;
  if (capMemo.size > 6000) capMemo.clear();
  const rig = CAP_TRACK.at(heldWag(t));
  const J = cardJoints({card: CAPTAIN, p: CAPT_L, face: CAP_FACE, track: rig.key} as unknown as CardJointsIn, t * 30, [CAPT_L[0], 1, CAPT_L[2] + 10], DIMS16);
  const n: CapNow = {rig, J}; capMemo.set(t, n); return n;
};
const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit3 = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** the Pipe model's stem slopes this much down from its +x (props.tsx Pipe), radians */
const PIPE_SLOPE = 0.15;
export type PipeAt = {p: V3; rot: V3};
/** the card draws a face as a plane toward the lens and slides it this far (m) to the side the head turns to
 *  (card.tsx: 0.17 of a 0.258 m head, his is 0.235) */
const FACE_SLIDE = 0.155;
/** the hold of rival.tsx deckPipe, written in the picture's own plane [to its right, toward the lens, down from the
 *  head's middle]: the mouthpiece in the corner of his mouth, and the bowl from there */
const MOUTH = {side: 0.013, out: 0.297, down: 0.135}, BOWL = {side: 0.17, out: 0.247, down: 0.1};
/** in his mouth while he stands calm and turns his head (rival.tsx, before the laugh): the mouthpiece slides with the
 *  drawn face. head: his head's middle; toLens: the level direction to the lens (yaw); turn: the card's own measure of
 *  the head's turn off the lens, -1 to 1 */
export const lensPipe = (head: V3, toLens: number, turn: number): PipeAt => {
  const out: V3 = [Math.sin(toLens), 0, Math.cos(toLens)], side: V3 = [out[2], 0, -out[0]];
  const flat = (a: number, b: number, y: number): V3 => [(side[0] * a + out[0] * b) * CAPT_S, y * CAPT_S, (side[2] * a + out[2] * b) * CAPT_S];
  const bowl = flat(BOWL.side, BOWL.out, -BOWL.down);
  return {p: add(add(head, flat(FACE_SLIDE * turn + MOUTH.side, MOUTH.out, -MOUTH.down)), bowl), rot: [0, Math.atan2(bowl[2], -bowl[0]), 0.32]};
};
/** in his mouth: as before (the mouthpiece in the corner of his mouth, the bowl out beside his jaw, slipping), on the
 *  head the track now leans, rolls and drops */
const capMouthPipe = (t: number): PipeAt => {
  const {rig, J} = capNow(capLoopT(t)), fc = CAP_FACE, h = rig.key.headRoll ?? 0, ch = Math.cos(h), sh = Math.sin(h);
  const slip = 0.55 + 0.45 * sm((t - LAUGH0) / Math.max(0.1, W.drops - LAUGH0)), L = PIPE_STEM * CAPT_S;
  const turn = (x: number, y: number): [number, number] => [x * ch + y * sh, -x * sh + y * ch];   // with the head's roll
  const m = turn(0.09, 1.04 - 0.025 * slip - DIMS16.headY), b = turn(0.94 * L, -0.03 - 0.13 * slip);
  const mouth = J.at!(m[0], DIMS16.headY + m[1], 0.3), out = body([0, 0, 0], fc, 1, 0.94, 0, 0.35);
  return {p: add(mouth, body([0, 0, 0], fc, 1, b[0], b[1], 0.35 * L)), rot: [0, stemYaw(-out[0], -out[2]), 0.12 + 0.35 * slip + h]};
};
/** in his pipe hand (from the catch on): the bowl in the hand, the stem at the sheet's angle in the picture's plane
 *  (the catch and the recovery hold it stem up) or along his forearm (the wag and the jab: it points where the arm
 *  points). The turn is kept as a plane's yaw and an angle in it, so the stem can swing through the vertical without
 *  the bowl flipping over. */
const capHeldPipe = (t: number): PipeAt => {
  const {rig, J} = capNow(t), Y = CAP_FACE + rig.psi, ex: V3 = [Math.cos(Y), 0, -Math.sin(Y)], nz: V3 = [Math.sin(Y), 0, Math.cos(Y)];
  const fore = unit3(sub3(J.hR, J.eR!)), a = rig.stem, own: V3 = [Math.cos(a) * ex[0], -Math.sin(a), Math.cos(a) * ex[2]];
  const d = unit3(lerp3(own, fore, rig.along)), th = Math.atan2(d[1], dot3(d, ex)), c = Math.cos(th);
  const off = Math.asin(cl(-dot3(d, nz) * c / (c * c + 0.05), -0.8, 0.8));   // the stem's lean out of the plane (the jab)
  return {p: J.hR, rot: [0, Y + off, th + PIPE_SLOPE]};
};
/** falling free from "drops" to "pipe", as the sheet's poses 5 to 10: out of his mouth, onto his right hand that
 *  snatches under it (7, 8, 9), off it toward his left (10), caught there on "pipe" (11). A curve through those
 *  points (each where that hand IS at that pose's time), one tumble head over heels, ending exactly as the hand holds
 *  it: no pop from free to held. */
let capFall: {T: number[]; K: V3[]; q0: THREE.Quaternion; q1: THREE.Quaternion; axis: THREE.Vector3} | null = null;
const PIPE_LEAVE = W.drops - 0.05;
const capFreePipe = (t: number): PipeAt => {
  if (!capFall) {
    const fc = CAP_FACE, o = (x: number, y: number, z: number) => body([0, 0, 0], fc, CAPT_S, x, y, z), at = (n: number) => CAP_TRACK.timeOf(n + 4);   // pose n is SEQ[n + 4]
    const a = capMouthPipe(PIPE_LEAVE), b = capHeldPipe(W.pipe), Y = fc + capPsi(W.pipe), q = (r: V3) => new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2]));
    capFall = {T: [PIPE_LEAVE, at(6), at(7), at(8), at(9), at(10), W.pipe],
      K: [a.p, add(capNow(at(6)).J.hR, o(-0.015, 0.1, 0.02)), add(capNow(at(7)).J.hL, o(0.015, 0.05, 0)), add(capNow(at(8)).J.hL, o(-0.005, 0.05, 0)),
        add(capNow(at(9)).J.hL, o(0.04, 0.045, 0)), add(capNow(at(10)).J.hR, o(0.01, 0.06, 0)), b.p],
      q0: q(a.rot), q1: q(b.rot), axis: new THREE.Vector3(Math.sin(Y), 0, Math.cos(Y))};
  }
  const {T: Tk, K, q0, q1, axis} = capFall, n = Tk.length;
  let i = 0; while (i + 2 < n && t >= Tk[i + 1]) i++;
  const u = cl((t - Tk[i]) / (Tk[i + 1] - Tk[i])), kn = (j: number) => K[Math.min(n - 1, Math.max(0, j))];
  const p = catmullRom(kn(i - 1), kn(i), kn(i + 1), kn(i + 2), u) as V3;
  // the tumble speeds up from how it hung at his lip (no jump in its first frames)
  const k = cl((t - PIPE_LEAVE) / (W.pipe - PIPE_LEAVE)) ** 1.4;
  // one whole turn about the line to the lens, the mouthpiece swinging DOWN from his lip first (away from his face)
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromAxisAngle(axis, 2 * Math.PI * k).multiply(q0.clone().slerp(q1, k)), 'XYZ');
  return {p, rot: [e.x, e.y, e.z]};
};
/** the pipe's bowl and turn at second t */
export const pipeAt = (t: number): PipeAt => (t < PIPE_LEAVE ? capMouthPipe(t) : t < W.pipe ? capFreePipe(t) : capHeldPipe(t));
