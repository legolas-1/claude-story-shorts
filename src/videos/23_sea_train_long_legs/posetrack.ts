// 22 phase 6 acting: a pose sheet (reference/pose_sheets_22/B*.svg, read by tools/pose_dots.py into poses_B*.json here)
// becomes a card person's pose track (card.tsx `track`, chars_card/pose.ts PoseKey).
//  1 the 30 drawn poses: a light low-pass over neighbouring poses (dot noise), then a centripetal Catmull-Rom through
//    them, so the path between drawings curves like the drawings do (no straight tweens)
//  2 a time warp: named poses land on spoken words (anchors [pose n, seconds]); between two anchors the poses spread with
//    an ease in and out, so the figure slows into each key pose and leaves it again (the drawn anticipation, overshoot and
//    follow-through stay where the sheet put them)
//  3 the mapping to the card: the sheet is the figure's own left/right; seen front on, the picture's x is the body's x
//    (the figure's own left hand is on the picture's right = the card's +x hand, `hR`); in a side view the picture's x
//    is the body's forward z. Scale: the sheet's standing height (1) = the card's head-to-feet (HEAD_Y). Depth (z front,
//    x side) comes from the act's own pose. Lean from the head-to-belly line, tilt from the head's side offset, hop from
//    the belly's height over the floor (or none, where the stage moves the body: the ladder climb).
//  4 the track eases in from the act's pose and back out to it over EDGE frames at the beat's ends.
import {cardPose, HEAD_Y, BODY0, BODY1, lerp, type Pose, type PoseKey, type PoseIn, type V3} from '../../engine/chars_card/pose';

type XY = [number, number];
export type SheetJoint = 'head' | 'body' | 'handL' | 'handR' | 'footL' | 'footR';
export type SheetPose = {n: number; cell?: number[]; joints: Record<SheetJoint, XY>; h?: number; lift?: number; bellyH?: number; missing: string[]};
export type Sheet = {sheet: string; poses: SheetPose[]; source?: string; grid?: string; refHeight?: number; floorFromCellTop?: number | null; missing?: unknown[]};
export type TrackSpec = {
  sheet: Sheet;
  /** 'front' (front or three-quarter) or 'side' (facing: 1 = the figure faces the picture's right) */
  view: 'front' | 'side'; facing?: 1 | -1;
  /** [pose n, seconds]: the drawn pose n is reached at that time (first and last anchors bound the track) */
  anchors: [number, number][];
  /** the body's height comes from the sheet (hop / crouch) or stays the stage's (false: the stage moves the body) */
  hop?: boolean;
  /** sign of the forward lean read from a shortened head line, per pose n (default forward, +1) */
  leanSign?: (n: number) => 1 | -1;
  /** the card lean the track may reach, radians [back, forward] (default [-0.45, 0.7]) */
  leanRange?: [number, number];
};

const K = HEAD_Y, BELLY = (BODY0 + BODY1) / 2;
/** frames the track eases in from the act's pose and back out to it */
export const EDGE = 6;
const JOINTS: SheetJoint[] = ['head', 'body', 'handL', 'handR', 'footL', 'footR'];
const sm = (u: number) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** a light low-pass over the drawn poses (1-2-1 on each joint, the first and last kept), for dot noise */
function lowPass(ps: SheetPose[]): SheetPose[] {
  return ps.map((p, i) => {
    if (i === 0 || i === ps.length - 1) return p;
    const a = ps[i - 1], b = ps[i + 1], j = {} as Record<SheetJoint, XY>;
    for (const k of JOINTS) j[k] = [0, 1].map((d) => 0.2 * a.joints[k][d] + 0.6 * p.joints[k][d] + 0.2 * b.joints[k][d]) as XY;
    const s = (f: (q: SheetPose) => number | undefined) => { const v = [a, p, b].map(f); return v.every((x) => x !== undefined) ? 0.2 * v[0]! + 0.6 * v[1]! + 0.2 * v[2]! : f(p); };
    return {...p, joints: j, h: s((q) => q.h), lift: s((q) => q.lift), bellyH: s((q) => q.bellyH)};
  });
}

/** centripetal Catmull-Rom (alpha 0.5) between p1 and p2, u 0..1 (Barry-Goldman), for points of any length */
export function catmullRom(p0: number[], p1: number[], p2: number[], p3: number[], u: number): number[] {
  const d = (a: number[], b: number[]) => Math.max(1e-4, Math.sqrt(Math.hypot(...a.map((v, i) => v - b[i]))));
  const t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), t = t1 + (t2 - t1) * u;
  const L = (a: number[], b: number[], ta: number, tb: number) => a.map((v, i) => (tb - t) / (tb - ta) * v + (t - ta) / (tb - ta) * b[i]);
  const A1 = L(p0, p1, 0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
  const B1 = L(A1, A2, 0, t2), B2 = L(A2, A3, t1, t3);
  return L(B1, B2, t1, t2);
}

/** the lean (forward +) and tilt of one drawn pose, from its head line: side on, the head line's angle is the lean;
 *  front on, a head line shorter than a standing one leans toward or away from us (leanSign), and its sideways angle
 *  is the tilt (the card turns its body by 0.4 x tilt) */
function leanTilt(p: SheetPose, spec: TrackSpec): [number, number] {
  const hd = p.joints.head, fc = spec.facing ?? 1, L0 = 0.5;
  if (spec.view === 'side') return [Math.atan2(hd[0] * fc, hd[1]), 0];
  return [Math.acos(clamp(Math.hypot(hd[0], hd[1]) / L0, 0, 1)) * (spec.leanSign?.(p.n) ?? 1), -Math.atan2(hd[0], hd[1]) / 0.4];
}
/** one drawn pose as a flat vector (joints relative to the belly, then h, bellyH, lean, tilt): the lean is signed per
 *  drawing before the curve runs, so it passes through zero instead of flipping */
const vec = (p: SheetPose, spec: TrackSpec) => [...JOINTS.flatMap((k) => p.joints[k]), p.h ?? 1, p.bellyH ?? 0.57, ...leanTilt(p, spec)];
const unvec = (v: number[]): {j: Record<SheetJoint, XY>; h: number; bellyH: number; lean: number; tilt: number} => {
  const j = {} as Record<SheetJoint, XY>; JOINTS.forEach((k, i) => { j[k] = [v[2 * i], v[2 * i + 1]]; });
  return {j, h: v[12], bellyH: v[13], lean: v[14], tilt: v[15]};
};

export type Track = {spec: TrackSpec; t0: number; t1: number; bellyRest: number; at: (t: number) => {j: Record<SheetJoint, XY>; h: number; bellyH: number; lean: number; tilt: number; n: number}};
/** the smoothed, time-warped track of a sheet */
export function makeTrack(spec: TrackSpec): Track {
  const ps = lowPass(spec.sheet.poses.filter((p) => p.missing.length === 0));
  const byN = (n: number) => Math.max(0, ps.findIndex((p) => p.n >= n));
  const V = ps.map((p) => vec(p, spec)), A = spec.anchors.map(([n, t]) => [byN(n), t] as [number, number]);
  const t0 = A[0][1], t1 = A[A.length - 1][1];
  const bh = ps.map((p) => p.bellyH ?? 0.57).sort((a, b) => a - b), bellyRest = bh[Math.floor(bh.length / 2)];
  const at = (t: number) => {
    // the time warp: which drawn pose (fractional index) at t; an ease in and out between two anchors
    let i = 0; while (i + 1 < A.length - 1 && t >= A[i + 1][1]) i++;
    const [ia, ta] = A[i], [ib, tb] = A[Math.min(i + 1, A.length - 1)];
    const u = tb > ta ? clamp((t - ta) / (tb - ta), 0, 1) : 1, x = ia + (ib - ia) * lerp(u, sm(u), 0.8);
    const k = Math.min(V.length - 2, Math.max(0, Math.floor(x))), f = x - k;
    const v = catmullRom(V[Math.max(0, k - 1)], V[k], V[k + 1], V[Math.min(V.length - 1, k + 2)], f);
    return {...unvec(v), n: ps[Math.round(x)]?.n ?? 0};
  };
  return {spec, t0, t1, bellyRest, at};
}

/** the card pose key of a track at t for a person (their act gives the depths), eased in and out at the track's ends;
 *  null outside the track */
export function trackKey(tr: Track, t: number, c: PoseIn, f: number, seed: number): PoseKey | null {
  const e = EDGE / 30;
  if (t < tr.t0 - e || t > tr.t1 + e) return null;
  const w = t < tr.t0 ? sm((t - (tr.t0 - e)) / e) : t > tr.t1 ? sm(((tr.t1 + e) - t) / e) : 1;
  const base = cardPose({...c, track: undefined}, f, seed).pose, s = tr.at(clamp(t, tr.t0, tr.t1)), sp = tr.spec;
  const side = sp.view === 'side', fc = sp.facing ?? 1;
  // the hop: the belly over the floor against the sheet's usual belly height (a crouch is negative); a foot keeps its
  // own height over the floor, so the feet stay down while the body drops
  const hop = sp.hop === false ? 0 : K * (s.bellyH - tr.bellyRest);
  // a sheet point (belly-relative) in the body frame, y from the base (which the hop lifts)
  const pt = (q: XY, d: V3, foot: boolean): V3 => {
    const y = foot && sp.hop !== false ? K * (s.bellyH + q[1]) - hop : BELLY + K * q[1];
    return side ? [d[0], foot ? Math.max(0, y) : y, K * q[0] * fc] : [K * q[0], foot ? Math.max(0, y) : y, d[2]];
  };
  const lean = s.lean, tilt = s.tilt;
  const key: Required<Pick<Pose, 'hL' | 'hR' | 'fL' | 'fR' | 'lean' | 'tilt' | 'hopY' | 'bob'>> = {
    hR: pt(s.j.handL, base.hR, false), hL: pt(s.j.handR, base.hL, false),   // the figure's own left = the card's +x side
    fR: pt(s.j.footL, base.fR, true), fL: pt(s.j.footR, base.fL, true),
    lean: clamp(lean, ...(sp.leanRange ?? [-0.45, 0.7]) as [number, number]), tilt: clamp(tilt, -0.6, 0.6), hopY: hop, bob: 0};
  if (w >= 1) return key;
  const l3 = (a: V3, b: V3): V3 => [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)];
  return {hL: l3(base.hL, key.hL), hR: l3(base.hR, key.hR), fL: l3(base.fL, key.fL), fR: l3(base.fR, key.fR),
    lean: lerp(base.lean, key.lean, w), tilt: lerp(base.tilt, key.tilt, w), hopY: lerp(base.hopY, key.hopY, w), bob: lerp(base.bob, 0, w)};
}

/** two pose keys mixed, w 0..1 (fields either lacks are taken from the other) */
export function mixKey(a: PoseKey, b: PoseKey, w: number): PoseKey {
  const o: PoseKey = {};
  for (const k of ['hL', 'hR', 'fL', 'fR'] as const) { const x = a[k], y = b[k]; o[k] = x && y ? [lerp(x[0], y[0], w), lerp(x[1], y[1], w), lerp(x[2], y[2], w)] : (x ?? y); }
  for (const k of ['lean', 'tilt', 'hopY', 'bob'] as const) { const x = a[k], y = b[k]; o[k] = x !== undefined && y !== undefined ? lerp(x, y, w) : (x ?? y); }
  return o;
}
/** a chain of tracks of one person in time order: inside a track its key; in a short gap between two (under 0.5 s)
 *  the last drawn pose of one blends straight into the first of the next (no stop in the act's pose between them);
 *  else a track's own ease in or out */
export function chainKey(trs: Track[], t: number, c: PoseIn, f: number, seed: number): PoseKey | null {
  for (const tr of trs) if (t >= tr.t0 && t <= tr.t1) return trackKey(tr, t, c, f, seed);
  for (let i = 0; i + 1 < trs.length; i++) { const a = trs[i], b = trs[i + 1];
    if (t > a.t1 && t < b.t0 && b.t0 - a.t1 < 0.5) return mixKey(trackKey(a, a.t1, c, f, seed)!, trackKey(b, b.t0, c, f, seed)!, sm((t - a.t1) / (b.t0 - a.t1))); }
  for (const tr of trs) { const k = trackKey(tr, t, c, f, seed); if (k) return k; }
  return null;
}
