// MOTION TRACK check (video 22 phase 6, the user: "the motion is jerky"): reads the composition frame by frame - the
// camera (camAt) and every card person's head, body, hands and feet (stage + chars_card/pose cardJoints) - and reports
//  - camera snaps: the screen motion of the point the camera aims at changes too much in one frame (a kick that jumps,
//    a key that starts or stops dead, a shake that flips direction every frame)
//  - character snaps: the same for each joint of each person in the picture, on screen, the user's own motion only
//    (both frames seen through one camera, so a camera kick or whip is not counted twice)
// Snaps inside a whip edit (+-0.3 s) are counted apart as `whip` (a whip is meant to be fast).
//  - holds: stretches inside a take where neither the camera nor anyone in the picture moves
// Hard cuts are skipped (a cut may restage). A measure with targets, not a gate: a calm hold can be meant.
//   VIDEO=<v> npx tsx --tsconfig src/videos/<v>/tsconfig.json src/engine/check/check_motion_track.ts [from to] [--json out.json]
import * as THREE from 'three';
import fs from 'fs';
import {TOTAL} from '../core/clock';
import {camAt, CUTS, WHIP_EDITS, type Cam} from '../camera/camera';
import {stage} from '@story/stage';
import {cardJoints, type CardJointsIn, type Joints, type V3} from '../chars_card/pose';

/** px of a 1920-px-high frame: a snap is a change of screen velocity of at least SNAP_PX in one frame that is also at
 *  least SNAP_K of the speed itself (a smooth ease changes its speed by a smaller share per frame) */
export const SNAP_PX = 40, SNAP_K = 0.7;
/** a hold: everything in the picture moves under HOLD_EPS px a frame for more than HOLD_MAX frames */
export const HOLD_EPS = 0.6, HOLD_MAX = 45;
const H = 1920, W = 1080, JOINTS: (keyof Joints)[] = ['head', 'body', 'hL', 'hR', 'fL', 'fR'];

type Px = [number, number] | null;
const UP = new THREE.Vector3(0, 1, 0);
export function project(c: Cam, X: V3): Px {
  const f = c.l.clone().sub(c.p).normalize(), r = f.clone().cross(UP).normalize(), u = r.clone().cross(f), d = new THREE.Vector3(...X).sub(c.p);
  const z = d.dot(f); if (z < 0.05) return null;
  const k = H / 2 / Math.tan(c.fov * Math.PI / 360);
  return [W / 2 + d.dot(r) / z * k, H / 2 - d.dot(u) / z * k];
}
export const inFrame = (p: Px) => !!p && p[0] > -0.05 * W && p[0] < 1.05 * W && p[1] > -0.05 * H && p[1] < 1.05 * H;
const sub = (a: [number, number], b: [number, number]): [number, number] => [a[0] - b[0], a[1] - b[1]];
const len = (v: [number, number]) => Math.hypot(v[0], v[1]);

export type Snap = {f: number; what: string; a: number; v: number};
export type Hold = {f0: number; f1: number};
export type MotionReport = {frames: [number, number]; camSnaps: Snap[]; charSnaps: Snap[]; whipSnaps: Snap[]; holds: Hold[]; camKickMaxPx: number};

export function motionTrack(f0 = 0, f1 = TOTAL - 1): MotionReport {
  const cuts = CUTS.map((t) => Math.ceil(t * 30 - 1e-6));   // the first frame of the new take
  const sameTake = (a: number, b: number) => !cuts.some((c) => c > Math.min(a, b) && c <= Math.max(a, b));
  const cams: Cam[] = [], pts: Map<string, V3>[] = [];
  for (let f = f0; f <= f1; f++) {
    const c = camAt(f / 30); cams.push(c);
    const m = new Map<string, V3>(), cam: V3 = [c.p.x, c.p.y, c.p.z], seen = new Map<string, number>();
    m.set('cam', [c.l.x, c.l.y, c.l.z]);
    for (const p of stage(f).people as unknown as (CardJointsIn & {who: string})[]) {
      if (!p.card) continue;
      const n = seen.get(p.who) ?? 0; seen.set(p.who, n + 1);
      const J = cardJoints(p, f, cam), id = n ? `${p.who}#${n}` : p.who;
      if (!inFrame(project(c, J.body)) && !inFrame(project(c, J.head))) continue;
      for (const j of JOINTS) m.set(`${id}.${j}`, J[j]);
    }
    pts.push(m);
  }
  const camSnaps: Snap[] = [], charSnaps: Snap[] = [], whipSnaps: Snap[] = [], holds: Hold[] = [];
  const inWhip = (f: number) => WHIP_EDITS.some((w) => Math.abs(f / 30 - w) <= 0.3);
  let holdFrom = -1, camKickMaxPx = 0;
  const vel = (i: number, key: string, camOnly: boolean): [number, number] | null => {
    if (i < 1 || !sameTake(f0 + i - 1, f0 + i)) return null;
    if (camOnly) {   // the screen motion of last frame's aim point seen by this frame's camera
      const c0 = cams[i - 1], a = project(cams[i], [c0.l.x, c0.l.y, c0.l.z]); return a ? sub([W / 2, H / 2], a) : null; }
    const a = pts[i].get(key), b = pts[i - 1].get(key); if (!a || !b) return null;
    const pa = project(cams[i], a), pb = project(cams[i], b); return pa && pb ? sub(pa, pb) : null;
  };
  /** what the viewer sees move: this frame's picture against the last one's (camera and person together) */
  const seenMove = (i: number, key: string) => { const a = pts[i].get(key), b = pts[i - 1]?.get(key); if (!a || !b) return 0;
    const pa = project(cams[i], a), pb = project(cams[i - 1], b); return pa && pb ? len(sub(pa, pb)) : 0; };
  for (let i = 2; i < cams.length; i++) {
    const f = f0 + i;
    let moving = false;
    const keys = [...pts[i].keys()];
    for (const key of keys) {
      const cam = key === 'cam', v1 = vel(i, key, cam), v0 = vel(i - 1, key, cam);
      if (!v1 || !v0) continue;
      if (seenMove(i, key) >= HOLD_EPS) moving = true;
      const a = len(sub(v1, v0)), v = Math.max(len(v1), len(v0));
      if (cam) camKickMaxPx = Math.max(camKickMaxPx, a);
      if (a >= SNAP_PX && a >= SNAP_K * v) (inWhip(f) ? whipSnaps : cam ? camSnaps : charSnaps).push({f, what: key, a: Math.round(a), v: Math.round(v)});
    }
    // a push, pull or roll keeps the aim point still: also watch a point off the centre (a quarter of the frame up-left)
    if (sameTake(f - 1, f)) { const c0 = cams[i - 1], fw = c0.l.clone().sub(c0.p), d = fw.length(), F = fw.normalize(), R = F.clone().cross(UP).normalize(), U = R.clone().cross(F);
      const tn = Math.tan(c0.fov * Math.PI / 360) * d * 0.5, X = c0.p.clone().addScaledVector(F, d).addScaledVector(R, -tn * 9 / 16).addScaledVector(U, tn);
      const a = project(c0, [X.x, X.y, X.z]), b = project(cams[i], [X.x, X.y, X.z]); if (a && b && len(sub(a, b)) >= HOLD_EPS) moving = true; }
    if (!sameTake(f - 1, f) || moving) { if (holdFrom >= 0 && f - holdFrom > HOLD_MAX) holds.push({f0: holdFrom, f1: f - 1}); holdFrom = -1; }
    else if (holdFrom < 0) holdFrom = f - 1;
  }
  if (holdFrom >= 0 && f1 - holdFrom > HOLD_MAX) holds.push({f0: holdFrom, f1});
  return {frames: [f0, f1], camSnaps, charSnaps, whipSnaps, holds, camKickMaxPx: Math.round(camKickMaxPx)};
}

/** snaps of one person/joint on neighbouring frames count once (the worst frame) */
function events(s: Snap[]): Snap[] {
  const out: Snap[] = [];
  for (const x of [...s].sort((a, b) => a.what.localeCompare(b.what) || a.f - b.f)) {
    const last = out[out.length - 1];
    if (last && last.what === x.what && x.f - last.f <= 3) { if (x.a > last.a) Object.assign(last, x); } else out.push({...x});
  }
  return out.sort((a, b) => a.f - b.f);
}

if (process.argv[1]?.endsWith('check_motion_track.ts')) {
  const args = process.argv.slice(2), ji = args.indexOf('--json'), json = ji >= 0 ? args.splice(ji, 2)[1] : null;
  const f0 = args[0] ? +args[0] : 0, f1 = args[1] ? +args[1] : TOTAL - 1;
  const r = motionTrack(f0, f1), cs = events(r.camSnaps), ch = events(r.charSnaps);
  const who = (s: Snap) => s.what.split('.')[0];
  console.log(`MOTION ${process.env.VIDEO ?? ''} frames ${f0}-${f1}: camera snaps ${cs.length} (worst ${Math.max(0, ...cs.map((s) => s.a))} px/f2), ` +
    `character snaps ${ch.length} in ${new Set(ch.map(who)).size} people (worst ${Math.max(0, ...ch.map((s) => s.a))} px/f2), ` +
    `in whips ${events(r.whipSnaps).length} (excused), holds over ${HOLD_MAX} f: ${r.holds.length} (longest ${Math.max(0, ...r.holds.map((h) => h.f1 - h.f0 + 1))} f)`);
  for (const s of cs.slice(0, 20)) console.log(`  cam  f${s.f}  accel ${s.a} px/f2 at speed ${s.v}`);
  for (const s of [...ch].sort((a, b) => b.a - a.a).slice(0, 25)) console.log(`  char f${s.f}  ${s.what}  accel ${s.a} px/f2 at speed ${s.v}`);
  for (const h of r.holds) console.log(`  hold f${h.f0}-${h.f1} (${h.f1 - h.f0 + 1} f)`);
  if (json) fs.writeFileSync(json, JSON.stringify({...r, camEvents: cs, charEvents: ch}, null, 1));
}
