// ENGINE chars_card/pose: the card character's pose math with no React and no textures, so checks (motion tracks, the
// pose-sheet mapping) can run it in node. card.tsx draws from the same functions, so a check reads what is drawn.
//  - proportions of the card body (metres at scale 1)
//  - poses: hands and feet in the body's own frame (x right, y up, z forward), the acts, and the three-beat blend
//  - track (opt-in, video 22 phase 6): a per-frame pose key from a pose sheet that overrides the act's fields it names
//  - cardJoints: the world joints of a card person (for checks), the same transform card.tsx uses
import * as THREE from 'three';
import {beatCurve, BEAT_FRAMES, BEAT_LEAD} from '../core/beats';
import {SZ_ON} from '../look/sz';

export type V3 = [number, number, number];
// ---------- proportions (the reference: the head about as wide as the body, a short bean, thin stick legs) ----------
export const LEG = 0.3, BODY0 = 0.26, BODY1 = 0.96, HEAD_R = 0.26, HEAD_Y = 1.1, SHOULDER_Y = 0.8, SHOULDER_X = 0.2, HIP_X = 0.085;
/** CARD v16 (2026-12-22, kit-docs 42, the engine default; exp 'card15' = the v15 bean): the card body's measures. v15 is
 *  the short egg (head as wide as the body); v16 is the reference's build: a slim capsule torso about 0.68 of the head's
 *  width, a small neck gap under a slightly smaller head, longer stick legs (hips at 0.40 m), the top of the head about
 *  where it was (1.39 m against 1.36 m) so the camera solver's stand-in sizes still fit. */
export type CardDims = {leg: number; body0: number; body1: number; headR: number; headY: number; shoulderY: number; shoulderX: number; hipX: number;
  bodyR: number; neck: number; handK: number};
export const DIMS15: CardDims = {leg: LEG, body0: BODY0, body1: BODY1, headR: HEAD_R, headY: HEAD_Y, shoulderY: SHOULDER_Y, shoulderX: SHOULDER_X, hipX: HIP_X,
  bodyR: 0.235, neck: 0, handK: 1};
export const DIMS16: CardDims = {leg: 0.4, body0: 0.33, body1: 0.9, headR: 0.235, headY: 1.155, shoulderY: 0.8, shoulderX: 0.135, hipX: 0.065,
  bodyR: 0.15, neck: 0.024, handK: 0.8};
/** a pose height of the v15 body frame (every act and pose track is keyed on it) at the same landmark of body d:
 *  piecewise linear through the ground, the hips, the shoulders and the head, so a hand at the belly stays at the belly */
export function poseY(y: number, d: CardDims): number {
  if (d === DIMS15) return y;
  const a = [0, LEG, SHOULDER_Y, HEAD_Y], b = [0, d.leg, d.shoulderY, d.headY];
  for (let i = 1; i < a.length; i++) if (y <= a[i]) return b[i - 1] + (y - a[i - 1]) * (b[i] - b[i - 1]) / (a[i] - a[i - 1]);
  return d.headY + (y - HEAD_Y);
}
/** a v15 body-frame point (hands) on body d: x and z pulled in to the slimmer body, y by poseY */
export const posePt = (p: V3, d: CardDims): V3 => [p[0] * d.handK, poseY(p[1], d), p[2] * d.handK];
export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
/** a person's own rhythm (sway, breath, blink, the phase of every act), from the look's name. Until 2026-12-27 it came
 *  from where the user stood, so anyone riding a car or a ship got a new rhythm every frame and shook (video 23, the
 *  person: "the character is vibrating like crazy"; kit-docs 44 D2). Body (card.tsx) and joints (cardJoints) use this
 *  same default, so hands still meet their props. Two people with one look pass their own `seed`. */
export const nameSeed = (name: string) => [...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 997, 7) / 100;
export const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

export type CardAct = 'idle' | 'talk' | 'point' | 'cheer' | 'laugh' | 'heave' | 'throw' | 'whirl' | 'polish' | 'shrug' | 'binoculars' | 'worry'
  | 'wave' | 'lean' | 'carry' | 'tie' | 'pat' | 'jeer' | 'hips' | 'walk'
  | 'chuckle' | 'wag' | 'clap';   // walk (opt-in, video 21): the stage moves p, the act swings legs and arms

// ---------- poses: hands and feet in the body's own frame (x right, y up, z forward), then a three-beat blend ----------
export type Pose = {hL: V3; hR: V3; eL?: V3; eR?: V3; lean: number; bob: number; hopY: number; fL: V3; fR: V3; tilt: number} & PoseExtra;
/** (the reference Shorts fix round 2026-12-23, look/sz switch on; a pose track sets them, the acts never do)
 *  eL / eR  where the elbow points (a body-frame point: the arm's bend goes toward it)
 *  raw      hL, hR, eL, eR are final points in metres at scale 1 in the hips' frame (x right, y up from the ground,
 *           z ahead): they ride on the hips (sway, shift, bob) and are NOT leaned or rolled with the body (no posePt,
 *           no relaxed drop, no `fat`); a track builds them from the shoulders with hipFrame
 *  roll     the body leans sideways about the hips, radians, + toward +x (the picture's right from the front)
 *  shift    the hips slide sideways over planted feet, metres, + toward +x
 *  shrug    both shoulders rise, metres
 *  headRoll the head (hat, hair, face) rolls about the line to the lens, radians, + = its top to the picture's right
 *  bendMin  the least elbow bend this frame, radians (default ARM_BEND_MIN; a hit asks for less) */
export type PoseExtra = {raw?: boolean; roll?: number; shift?: number; shrug?: number; headRoll?: number; bendMin?: number};
/** opt-in (video 22 phase 6): one frame of a pose track (a pose sheet read by tools/pose_dots.py, mapped and smoothed):
 *  every field it names replaces the act's own for that frame; the rest stay the act's. Body frame as Pose. */
export type PoseKey = Partial<Pick<Pose, 'hL' | 'hR' | 'fL' | 'fR' | 'lean' | 'tilt' | 'hopY' | 'bob' | 'eL' | 'eR'>> & PoseExtra;
export const P0 = (): Pose => ({hL: [-0.27, 0.44, 0.06], hR: [0.27, 0.44, 0.06], lean: 0, bob: 0, hopY: 0, fL: [-0.1, 0, 0.04], fR: [0.1, 0, 0.04], tilt: 0});
// ---------- the reference Shorts study (kit-docs 43 section 22, change 12), with its switch: loops that move like weight ----------
/** the laugh's bob (m): a smooth sine with a 10-frame period between 0 and 2 x h. Before: |sin| x 0.05, a hard bounce
 *  every 4.5 frames. Its fastest step is 0.628 x h a frame (0.0157 m at h 0.025: under 16 px at a close shot). */
// (review 2026-12-25) NO FAST BOUNCE: the 10-frame laugh bob and the 15-frame cheer hop read as vibrating. A body bob is
// slow (about 1.3 s a cycle) and small, and nobody leaves the ground by an act; acting is in arms, lean and face.
export const SLOW = 0.16;   // radians a frame: one cycle in 39 frames
export const laughBob = (f: number, s: number, h = 0.025) => { const k = Math.min(h, 0.012); return k + k * Math.sin(f * SLOW + s * 3.1); };
/** the cheer's hop, 15 frames a hop: crouch 3 (the body sinks HOP_CROUCH on its legs), rise 4, hang 2, fall 4, contact 2
 *  (a small give of the knees). bob = the body on its legs (negative in the crouch), hopY = the whole person off the
 *  ground. Before: |sin| x 0.12 every 7.5 frames, a rigid hop with no crouch. */
export const HOP_PERIOD = 15, HOP_H = 0.12, HOP_CROUCH = 0.03;
export function hopCycle(f: number, s: number): {bob: number; hopY: number} {
  if (SLOW > 0) return {bob: 0.012 * Math.sin(f * SLOW + s * 4.7), hopY: 0};   // no hop: a slow rise on the legs
  const ph = (((f + s * 4.7) % HOP_PERIOD) + HOP_PERIOD) % HOP_PERIOD, sm = (t: number) => { t = cl(t); return t * t * (3 - 2 * t); };
  if (ph < 3) return {bob: -HOP_CROUCH * sm(ph / 3), hopY: 0};
  if (ph < 7) { const u = (ph - 3) / 4; return {bob: -HOP_CROUCH * (1 - sm(u * 2)), hopY: HOP_H * (1 - (1 - u) * (1 - u))}; }
  if (ph < 9) return {bob: 0, hopY: HOP_H};
  if (ph < 13) { const u = (ph - 9) / 4; return {bob: 0, hopY: HOP_H * (1 - u * u)}; }
  return {bob: -HOP_CROUCH * 0.6 * Math.sin(Math.PI * (ph - 13) / 2), hopY: 0};
}

export function actPose(a: CardAct, f: number, s: number, amp = 1): Pose {
  const p = P0(), w = (k: number) => amp * Math.sin(f * k + s * 3.1);   // amp 0 (calm): every act a held pose
  switch (a) {
    case 'idle': p.hL[1] += 0.01 * w(0.08); p.hR[1] += 0.01 * w(0.08); break;
    case 'talk': p.hR = [0.3 + 0.03 * w(0.31), 0.6 + 0.05 * w(0.23), 0.22]; p.tilt = 0.04 * w(0.17); break;
    case 'point': p.hR = [0.56, 0.78, 0.26]; p.lean = -0.04; break;
    case 'cheer': p.hL = [-0.38, 1.12 + 0.04 * w(0.2), 0.04]; p.hR = [0.38, 1.12 + 0.04 * w(0.2 + 0.05), 0.04];
      { const h = hopCycle(f, s); p.hopY = 0; p.bob = amp * h.bob; }
      break;
    case 'laugh': p.hL = [-0.2, 0.45, 0.24]; p.hR = [0.2, 0.45, 0.24]; p.bob = amp * laughBob(f, s); p.lean = 0.1 + 0.04 * w(0.14); break;
    case 'heave': p.hL = [-0.18, 0.5, 0.38]; p.hR = [0.18, 0.5, 0.38]; p.lean = 0.18 + 0.03 * w(0.5); p.fL = [-0.14, 0, -0.06]; p.fR = [0.1, 0, 0.12]; break;
    case 'throw': p.hR = [0.3, 1.05, -0.12]; p.hL = [-0.28, 0.62, 0.22]; p.lean = -0.1; break;
    case 'whirl': { const a2 = f * 0.55 + s; p.hR = [0.12 + 0.18 * Math.cos(a2), 1.22, 0.05 + 0.18 * Math.sin(a2)]; p.hL = [-0.26, 0.5, 0.1]; break; }
    case 'polish': { const a2 = f * 0.5; p.hR = [0.05 + 0.06 * Math.cos(a2), 0.5 + 0.05 * Math.sin(a2), 0.36]; p.hL = [-0.16, 0.56, 0.3]; p.lean = 0.12; break; }
    case 'shrug': p.hL = [-0.42, 0.62, 0.12]; p.hR = [0.42, 0.62, 0.12]; p.tilt = 0.08; break;
    case 'binoculars': p.hL = [-0.07, 1.0, 0.36]; p.hR = [0.07, 1.0, 0.36]; break;
    case 'worry': p.hL = [-0.18, 0.98, 0.26]; p.hR = [0.18, 0.98, 0.26]; break;
    // (look/sz switch on, review 2026-12-25) a slower wave and pat, a smaller walking bob; off = as older videos have them
    case 'wave': p.hR = [0.36 + 0.06 * w(SZ_ON ? 0.3 : 0.5), 1.12, 0.06]; break;
    case 'lean': p.hR = [0.36, 0.5, 0.1]; p.lean = -0.08; p.tilt = -0.12; break;
    case 'carry': p.hL = [-0.22, 0.6, 0.32]; p.hR = [0.22, 0.6, 0.32]; p.lean = -0.06; break;
    case 'tie': { const a2 = f * 0.4; p.hL = [-0.1, 0.42, 0.42]; p.hR = [0.12 + 0.05 * Math.cos(a2), 0.44 + 0.05 * Math.sin(a2), 0.44]; p.lean = 0.22; break; }
    case 'pat': p.hR = [0.42, 0.5 + 0.04 * Math.abs(w(SZ_ON ? 0.25 : 0.9)), 0.28]; break;
    case 'jeer': p.hR = [0.34, 0.86, 0.32]; p.hL = [-0.2, 0.45, 0.22]; p.bob = amp * laughBob(f, s, 0.01); p.lean = 0.06; break;
    case 'hips': p.hL = [-0.28, 0.4, -0.02]; p.hR = [0.28, 0.4, -0.02]; break;
    // (video 23, the user's 2026-12-23 notes: the 'laugh' and 'jeer' bounce at w(0.7) read as shaking) calm gloats, about 1 beat a second
    case 'chuckle': p.hL = [-0.16, 0.36, 0.26]; p.hR = [0.16, 0.36, 0.26]; p.bob = amp * laughBob(f, s, 0.011); p.lean = -0.05; p.tilt = 0.03 * w(0.11); break;
    case 'wag': p.hR = [0.26 + 0.05 * w(0.32), 0.96, 0.3]; p.hL = [-0.28, 0.4, -0.02]; p.tilt = 0.05 * w(0.16); break;
    case 'clap': { const c = 0.5 + 0.5 * Math.sin(f * 0.36 + s * 3.1); p.hL = [-0.04 - 0.12 * c, 0.6, 0.34]; p.hR = [0.04 + 0.12 * c, 0.6, 0.34]; p.lean = -0.03; break; }
    case 'walk': { const ph = f * 0.45 + s * 2, st = Math.sin(ph);   // ~2 steps a second; feet stride along the facing (+z), arms swing against them
      p.fL = [-0.1, Math.max(0, -Math.cos(ph)) * 0.06, 0.04 + 0.16 * st]; p.fR = [0.1, Math.max(0, Math.cos(ph)) * 0.06, 0.04 - 0.16 * st];
      p.hL = [-0.27, 0.44, 0.06 - 0.14 * st]; p.hR = [0.27, 0.44, 0.06 + 0.14 * st]; p.bob = Math.abs(Math.cos(ph)) * (SZ_ON ? 0.02 : 0.035); p.lean = 0.05; break; }
  }
  return p;
}
export function blendPose(a: Pose, b: Pose, k: number): Pose {
  return {hL: lerp3(a.hL, b.hL, k), hR: lerp3(a.hR, b.hR, k), lean: lerp(a.lean, b.lean, k), bob: lerp(a.bob, b.bob, k), hopY: lerp(a.hopY, b.hopY, k), fL: lerp3(a.fL, b.fL, k), fR: lerp3(a.fR, b.fR, k), tilt: lerp(a.tilt, b.tilt, k)};
}

/** the fields of a card person the pose reads */
export type PoseIn = {cact?: CardAct; cfrom?: {act: CardAct}; lf?: number; beat?: boolean; calm?: boolean; track?: PoseKey};
/** the pose of a card person at frame f (seed s): from the previous act to this one along three beats (or a plain
 *  ease); then the track's fields, when it has one. kRaw: the blend weight (the face's expression switches at 0.5). */
export function cardPose(c: PoseIn, f: number, s: number): {pose: Pose; kRaw: number} {
  const lf = c.lf ?? 99, a = c.cact ?? 'idle', pa = c.cfrom?.act ?? a;
  const kRaw = c.beat ? beatCurve((lf + BEAT_LEAD) / BEAT_FRAMES) : cl(lf / 6);
  const amp = c.calm ? 0 : 1;
  const pose = blendPose(actPose(pa, f, s, amp), actPose(a, f, s, amp), kRaw);
  if (!c.track) return {pose, kRaw};
  const T = c.track, cp = (v: V3 | undefined, d: V3): V3 => (v ? [v[0], v[1], v[2]] : d);
  const out: Pose = {...pose, hL: cp(T.hL, pose.hL), hR: cp(T.hR, pose.hR), fL: cp(T.fL, pose.fL), fR: cp(T.fR, pose.fR),
    lean: T.lean ?? pose.lean, tilt: T.tilt ?? pose.tilt, hopY: T.hopY ?? pose.hopY, bob: T.bob ?? pose.bob};
  if (!SZ_ON) return {pose: out, kRaw};
  // (fix round) the arm's bend, the sideways lean, the hips' slide, the shrug and the head's roll: only a track has them
  if (T.eL) out.eL = [T.eL[0], T.eL[1], T.eL[2]];
  if (T.eR) out.eR = [T.eR[0], T.eR[1], T.eR[2]];
  for (const k of ['roll', 'shift', 'shrug', 'headRoll', 'bendMin'] as const) if (T[k] !== undefined) out[k] = T[k];
  if (T.raw) out.raw = true;
  return {pose: out, kRaw};
}

// ---------- the reference Shorts fix round (2026-12-23), look/sz switch on: arms and legs of two bones with fixed lengths ----------
// The user: "what are the captain's hands doing". Before, an arm was a line from the shoulder to wherever
// the hand was, any length, its elbow the middle of that line. Now the upper arm and the forearm keep their lengths and
// the elbow is solved (two-bone IK) with a bend direction. card.tsx draws from cardLimbs and cardJoints returns the
// same joints, so a check reads what is drawn.
/** upper arm and forearm, metres at scale 1 (46 : 44, as the pose sheets' mannequin; 0.45 m in all = 1.125 x the
 *  0.40 m from hips to shoulders, the sheet's own ratio). The acts' hands are within it with a bent elbow: the hanging
 *  rest hand is 0.35 m from the shoulder, 'point' 0.37, 'cheer' 0.41, 'wave' 0.43 at most (fat 1). */
export const ARM_UP = 0.23, ARM_FORE = 0.22;
/** the least and the most an elbow bends (0 = a straight rod); a track may ask for less on one frame (PoseExtra bendMin) */
export const ARM_BEND_MIN = 12 * Math.PI / 180, ARM_BEND_MAX = 150 * Math.PI / 180;
/** where an elbow points when the pose gives no hint, in the body frame of the +x arm (the -x arm mirrors x): out,
 *  down and back. Square to a hanging arm that leaves out and back; square to a raised arm, out and down. */
export const ARM_POLE: V3 = [0.5, -0.6, -0.6];
/** the knee's forward offset in the standing rest pose, metres at scale 1 (what card.tsx drew before: 0.03) */
export const KNEE_REST = 0.03;
const v3 = {
  sub: (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], dot: (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: (a: V3) => Math.hypot(a[0], a[1], a[2]),
};
/** one solved limb: its middle joint, its end, the bend at the joint (radians, 0 = straight), how far the target lay
 *  beyond what the limb reaches with its least bend (`over`, metres, 0 = within reach) and how much the two bones were
 *  stretched to keep the end on a held target (`stretch`, 1 = none) */
export type Limb = {mid: V3; end: V3; bend: number; over: number; stretch: number; l1: number; l2: number};
/** two bones l1, l2 from root to target, the middle joint bent toward `pole` (a direction; its part square to the
 *  root-target line is used).
 *  A target beyond reach: a free end (a hand the pose places) stops at full reach, on the line to the target.
 *  A held end (a `grab` on a prop, a planted foot) never leaves its target: the limb first straightens past the least
 *  bend, then both bones stretch by the same share (`stretch` > 1, reported by the checks: the stage should keep a held
 *  point within reach). A target nearer than the most-bent limb: a free end is pushed out to it. */
export function twoBone(root: V3, target: V3, l1: number, l2: number, pole: V3, o: {bendMin?: number; bendMax?: number; held?: boolean} = {}): Limb {
  const reach = (b: number) => Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(b));
  const v = v3.sub(target, root), d0 = v3.len(v), dFree = reach(o.bendMin ?? ARM_BEND_MIN), dNear = reach(o.bendMax ?? ARM_BEND_MAX);
  let u: V3 = d0 > 1e-6 ? v3.mul(v, 1 / d0) : [0, -1, 0], d = d0, a = l1, b = l2, stretch = 1;
  const over = Math.max(0, d0 - dFree);
  if (o.held) { if (d > l1 + l2) { stretch = d / (l1 + l2); a *= stretch; b *= stretch; } d = Math.max(d, Math.abs(l1 - l2) + 1e-4); }
  else d = Math.min(dFree, Math.max(dNear, d));
  if (d0 <= 1e-6) u = [0, -1, 0];
  const along = (a * a - b * b + d * d) / (2 * d), perp = Math.sqrt(Math.max(0, a * a - along * along));
  let n = v3.sub(pole, v3.mul(u, v3.dot(pole, u)));
  if (v3.len(n) < 1e-4) { const alt: V3 = Math.abs(u[1]) < 0.9 ? [0, -1, 0] : [0, 0, -1]; n = v3.sub(alt, v3.mul(u, v3.dot(alt, u))); }
  n = v3.mul(n, 1 / v3.len(n));
  const mid = v3.add(v3.add(root, v3.mul(u, along)), v3.mul(n, perp)), end: V3 = o.held && d0 > 1e-6 ? [target[0], target[1], target[2]] : v3.add(root, v3.mul(u, d));
  const p = v3.sub(mid, root), q = v3.sub(end, mid), cb = v3.dot(p, q) / Math.max(1e-9, v3.len(p) * v3.len(q));
  return {mid, end, bend: Math.acos(Math.min(1, Math.max(-1, cb))), over, stretch, l1: a, l2: b};
}
/** a body-frame point after the body's sideways roll and its forward lean (both about the hips), before the hips' own
 *  moves (sway, shift, bob): x right, y up from the ground, z ahead, metres at scale 1 */
export const hipFrame = (lean: number, roll: number, d: CardDims) => {
  const cr = Math.cos(roll), sr = Math.sin(roll), cL = Math.cos(lean), sL = Math.sin(lean);
  return (x: number, y: number, z: number): V3 => { const yy = y - d.leg, x1 = x * cr + yy * sr, y1 = -x * sr + yy * cr;
    return [x1, d.leg + y1 * cL - z * sL, z * cL + y1 * sL]; };
};
/** the `fat` the card draws with: the v16 body takes 0.6 of a look's fat (card.tsx) */
export const cardFat = (fat: number | undefined, d: CardDims) => (d === DIMS15 ? fat ?? 1 : 1 + ((fat ?? 1) - 1) * 0.6);
/** a hand on its way to a point it will hold, or leaving one (card.tsx CardHist.grab) */
export type LimbHist = {L?: {at: V3; k: number}; R?: {at: V3; k: number}};
export type LimbsIn = {pose: Pose; d: CardDims; S: number; fat: number; face: number; p: V3; lift: number; sway: number; leanAdd: number;
  grab?: {L?: V3; R?: V3}; feet?: {L?: V3; R?: V3}; hist?: LimbHist};
export type Limbs = {B: (x: number, y: number, z: number) => V3; lean: number; roll: number; shL: V3; shR: V3; hipL: V3; hipR: V3; ftL: V3; ftR: V3;
  armL: Limb; armR: Limb; legL: Limb; legR: Limb};
/** a card person's limbs in the world (look/sz switch on): the body frame's transform B (the lean about the hips, then
 *  the sideways roll and the hips' slide of a track), shoulders, solved arms, hips, feet and solved legs. The legs'
 *  bones are as long as the standing leg with its old small knee bend, so nothing changes while a person stands; when
 *  the body sinks (a crouch, a hop's landing) the knees bend forward and the feet stay where they are. */
export function cardLimbs(a: LimbsIn): Limbs {
  const {pose, d, S, fat} = a, v16 = d !== DIMS15, lean = pose.lean + a.leanAdd, roll = pose.roll ?? 0, shift = pose.shift ?? 0;
  const cy = Math.cos(a.face), sy = Math.sin(a.face), base: V3 = [a.p[0], a.p[1] + a.lift + pose.hopY, a.p[2]];
  const yaw = (x: number, y: number, z: number): V3 => [x * cy + z * sy, y, -x * sy + z * cy];
  const hf = hipFrame(lean, roll, d);
  const world = (q: V3, bob: number): V3 => { const w = yaw((q[0] + a.sway + shift) * S, (q[1] + bob) * S, q[2] * S); return [w[0] + base[0], w[1] + base[1], w[2] + base[2]]; };
  const B = (x: number, y: number, z: number): V3 => world(hf(x, y, z), y > d.leg ? pose.bob : 0);
  const shY = d.shoulderY + (pose.shrug ?? 0), shL = B(-d.shoulderX * fat, shY, 0.02), shR = B(d.shoulderX * fat, shY, 0.02);
  const relax = (q: V3): V3 => (v16 && q[1] < d.shoulderY - 0.05 ? [q[0] * 1.06, q[1] - 0.045, q[2]] : q);
  const arm = (side: -1 | 1, sh: V3, hp: V3, hint: V3 | undefined, g: V3 | undefined, hh: {at: V3; k: number} | undefined): Limb => {
    const q = pose.raw ? hp : relax(posePt(hp, d)), free = pose.raw ? world(q, pose.bob) : B(q[0] * fat, q[1], q[2]);
    const going = !g && hh && hh.k > 0, target: V3 = g ? g : going ? lerp3(free, hh!.at, cl(hh!.k)) : free;
    const pole: V3 = hint ? v3.sub(pose.raw ? world(hint, pose.bob) : B(hint[0], hint[1], hint[2]), sh) : yaw(side * ARM_POLE[0], ARM_POLE[1], ARM_POLE[2]);
    return twoBone(sh, target, ARM_UP * S, ARM_FORE * S, pole, {bendMin: pose.bendMin, held: !!g || !!going});
  };
  const armL = arm(-1, shL, pose.hL, pose.eL, a.grab?.L, a.hist?.L), armR = arm(1, shR, pose.hR, pose.eR, a.grab?.R, a.hist?.R);
  const hipL = B(-d.hipX, d.leg + 0.02, 0), hipR = B(d.hipX, d.leg + 0.02, 0), FX = v16 ? 0.8 : 1;
  const foot = (o: V3 | undefined, q: V3): V3 => { if (o) return [o[0], o[1], o[2]]; const w = yaw(q[0] * FX * S, q[1] * S, q[2] * S); return [w[0] + base[0], w[1] + base[1], w[2] + base[2]]; };
  const ftL = foot(a.feet?.L, pose.fL), ftR = foot(a.feet?.R, pose.fR);
  const lb = Math.hypot(Math.hypot(0.1 * FX - d.hipX, d.leg + 0.02, 0.04) / 2, KNEE_REST) * S;
  const leg = (side: -1 | 1, hip: V3, ft: V3) => twoBone(hip, ft, lb, lb, yaw(side * 0.15, 0, 1), {bendMin: 0, held: true});
  return {B, lean, roll, shL, shR, hipL, hipR, ftL, ftR, armL, armR, legL: leg(-1, hipL, ftL), legR: leg(1, hipR, ftR)};
}

/** a card person's world joints at frame f seen from cam (checks only; the same transform as card.tsx) */
export type CardJointsIn = PoseIn & {card: {scale?: number; fat?: number; headK?: number; name?: string}; p: V3; face?: number; seed?: number;
  lift?: number; leanAdd?: number; grab?: {L?: V3; R?: V3}; feet?: {L?: V3; R?: V3}; hist?: LimbHist};
export type Joints = {head: V3; body: V3; hL: V3; hR: V3; fL: V3; fR: V3};
/** (look/sz switch on) the rest of the drawn limbs: shoulders, elbows, hips, knees, and how each arm was solved */
export type LimbJoints = {shL?: V3; shR?: V3; eL?: V3; eR?: V3; hipL?: V3; hipR?: V3; knL?: V3; knR?: V3; armL?: Limb; armR?: Limb;
  /** a body-frame point in the world, as the card places it (leaned, rolled, on the moving hips) */
  at?: (x: number, y: number, z: number) => V3; pose?: Pose};
export function cardJoints(c: CardJointsIn, f: number, cam: V3, d: CardDims = DIMS15): Joints & LimbJoints {
  const S = c.card.scale ?? 1, fat = c.card.fat ?? 1, s = c.seed ?? nameSeed(c.card.name ?? '');
  const face = c.face ?? Math.atan2(cam[0] - c.p[0], cam[2] - c.p[2]);
  // (the reference Shorts, as card.tsx) inside one frame's shutter the gesture moves: the sub-frame part of f is added to lf
  const fr = SZ_ON ? f - Math.round(f) : 0;
  const {pose} = cardPose(fr !== 0 && c.lf !== undefined && c.lf < 99 && Number.isInteger(c.lf) ? {...c, lf: c.lf + fr} : c, f, s);
  const br = c.calm ? Math.sin(f * 0.07 + s) : Math.sin(f * 0.13 + s), sway = c.calm ? 0 : 0.012 * Math.sin(f * 0.07 + s * 2);
  if (SZ_ON) {
    const R = cardLimbs({pose, d, S, fat: cardFat(c.card.fat, d), face, p: c.p, lift: c.lift ?? 0, sway, leanAdd: c.leanAdd ?? 0, grab: c.grab, feet: c.feet, hist: c.hist});
    const HK = c.card.headK ?? 1;
    return {head: R.B(0, d.headY + (HK - 1) * d.headR * 0.85 + (c.calm ? 0.003 : 0.006) * br, 0.02), body: R.B(0, (d.body0 + d.body1) / 2, 0),
      hL: R.armL.end, hR: R.armR.end, fL: R.ftL, fR: R.ftR, shL: R.shL, shR: R.shR, eL: R.armL.mid, eR: R.armR.mid,
      hipL: R.hipL, hipR: R.hipR, knL: R.legL.mid, knR: R.legR.mid, armL: R.armL, armR: R.armR, at: R.B, pose};
  }
  const yawM = new THREE.Matrix4().makeRotationY(face), lean = pose.lean + (c.leanAdd ?? 0), lift = c.lift ?? 0;
  const base = new THREE.Vector3(c.p[0], c.p[1] + lift + pose.hopY, c.p[2]);
  const B = (x: number, y: number, z: number) => {
    const yy = y - d.leg, v = new THREE.Vector3(x + sway, d.leg + yy * Math.cos(lean) - z * Math.sin(lean) + (y > d.leg ? pose.bob : 0), z * Math.cos(lean) + yy * Math.sin(lean));
    return v.multiplyScalar(S).applyMatrix4(yawM).add(base);
  };
  const H = (q: V3) => posePt(q, d);
  const foot = (o: V3 | undefined, q: V3) => o ? new THREE.Vector3(...o) : new THREE.Vector3(...q).multiplyScalar(S).applyMatrix4(yawM).add(base);
  const HK = c.card.headK ?? 1, arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
  const hl = H(pose.hL), hr = H(pose.hR);
  return {head: arr(B(0, d.headY + (HK - 1) * d.headR * 0.85 + (c.calm ? 0.003 : 0.006) * br, 0.02)), body: arr(B(0, (d.body0 + d.body1) / 2, 0)),
    hL: c.grab?.L ? [...c.grab.L] as V3 : arr(B(hl[0] * fat, hl[1], hl[2])),
    hR: c.grab?.R ? [...c.grab.R] as V3 : arr(B(hr[0] * fat, hr[1], hr[2])),
    fL: arr(foot(c.feet?.L, pose.fL)), fR: arr(foot(c.feet?.R, pose.fR))};
}
