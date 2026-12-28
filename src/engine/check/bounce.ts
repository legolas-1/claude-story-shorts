// BOUNCE and WHIPLEN gates (kit-docs 44 D1 and E2; the maths and the limits are in bounce_math.ts), run by gates.ts on
// every real frame, no render:
//   BOUNCE   a card person in view whose body goes up and down (the act's bob and hop, a keyed track included) in a
//            cycle shorter than BOUNCE_PERIOD frames, BOUNCE_CYCLES times in a row. Walking is left out. Measured on
//            the pose itself, so someone riding a car or a ship is judged by their own move, not the vehicle's.
//   WHIPLEN  a whip key whose travel is not WHIP_MIN-WHIP_MAX frames (set `dur` on the key, or CAMERA.whipDur).
//   NOKICK   a camera kick in KICKS (kit-docs 44 E3): on a hit the thing shakes, with what stands on it; the camera
//            answers with one fast eased move at most. No reference Short shakes its camera on a hit.
// Hard for videos that run the process (rules.json), warnings for older videos, like STILL / NOVELTY / THREEBEAT.
import {TOTAL} from '../core/clock';
import {camAt, oldF, WHIP_KEYS, KICKS} from '../camera/camera';
import {stage} from '@story/stage';
import {cardJoints, cardPose, nameSeed, type CardJointsIn, type V3} from '../chars_card/pose';
import {project, inFrame} from './check_motion_track';
import {bounceRuns, whipLenIssues, BOUNCE_PERIOD, WHIP_MIN, WHIP_MAX} from './bounce_math';

export type BounceIssue = {kind: 'BOUNCE' | 'WHIPLEN' | 'NOKICK'; key: string; f: number; msg: string};
type CardPerson = CardJointsIn & {who: string};
const WALKS = new Set(['walk']);

export function bounceGates(): {issues: BounceIssue[]; summary: string} {
  const lifts = new Map<string, (number | null)[]>();
  for (let fr = 0; fr < TOTAL; fr++) {
    const rt = fr / 30, f = oldF(rt), c = camAt(rt), cam: V3 = [c.p.x, c.p.y, c.p.z], seen = new Map<string, number>();
    for (const p of stage(f).people as unknown as CardPerson[]) {
      if (!p.card) continue;
      const n = seen.get(p.who) ?? 0; seen.set(p.who, n + 1);
      const id = n ? `${p.who}#${n}` : p.who;
      if (!lifts.has(id)) lifts.set(id, new Array<number | null>(TOTAL).fill(null));
      if (WALKS.has(p.cact ?? 'idle')) continue;
      const J = cardJoints(p, f, cam);
      if (!inFrame(project(c, J.body)) && !inFrame(project(c, J.head))) continue;
      const {pose} = cardPose(p, f, p.seed ?? nameSeed(p.card.name ?? ''));
      lifts.get(id)![fr] = pose.bob + pose.hopY;
    }
  }
  const issues: BounceIssue[] = [];
  let worst = {period: Infinity, who: '', f: 0};
  for (const [who, lift] of lifts) for (const b of bounceRuns(lift)) {
    if (b.period < worst.period) worst = {period: b.period, who, f: b.from};
    issues.push({kind: 'BOUNCE', key: who, f: b.from, msg: `${who} bounces from ${(b.from / 30).toFixed(2)} to ${(b.to / 30).toFixed(2)} s: up and down ` +
      `${(b.amp * 100).toFixed(1)} cm every ${b.period.toFixed(1)} frames (want a cycle of ${BOUNCE_PERIOD} frames or more, or none): act with an arm, a lean, the head or a prop`});
  }
  const whips = whipLenIssues(WHIP_KEYS);
  for (const w of whips) issues.push({kind: 'WHIPLEN', key: w.shot, f: w.f, msg: `the whip at ${(w.f / 30).toFixed(2)} s in take ${w.shot} travels ${w.frames} frames ` +
    `(want ${WHIP_MIN}-${WHIP_MAX}, 18 by default): set dur on the key or CAMERA.whipDur 0.6`});
  for (const k of KICKS) issues.push({kind: 'NOKICK', key: 'camera', f: Math.round(k.t * 30), msg: `a camera kick at ${k.t.toFixed(2)} s: ` +
    'shake the thing that is hit and what stands on it, not the camera (take the entry out of KICKS)'});
  const summary = `BOUNCE: ${issues.filter((i) => i.kind === 'BOUNCE').length} fast bounce(s)` +
    `${Number.isFinite(worst.period) ? ` (fastest ${worst.period.toFixed(1)} frames, ${worst.who} at ${(worst.f / 30).toFixed(1)} s)` : ''}; ` +
    `WHIPLEN: ${whips.length} of ${WHIP_KEYS.length} whip(s) outside ${WHIP_MIN}-${WHIP_MAX} frames; NOKICK: ${KICKS.length} camera kick(s)`;
  return {issues, summary};
}
