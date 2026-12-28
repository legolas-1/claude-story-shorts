// PROCESS GATES (kit-docs 32, acting and pace rules), run by gates.ts on every real frame, no render:
//   STILL      a visible person (face at least STILL_FACE of the width) holds perfectly still for more than STILL_MAX
//              frames: no keypoint (head, chin, cheeks, hands, feet, hips) moves STILL_PX pixels on screen from where the
//              stretch began (so a slow breath counts as moving), no blink,
//              no mouth shape, act or expression change. Measured from the rig's per-frame pose (charPts, computePose).
//   NOVELTY    more than NOVELTY_GAP seconds with nothing new: a cut, dissolve or camera travel, a kick, whip or flash,
//              a TOONS effect, a visible person who starts a new act or comes into view, or a production-table gag
//              (RICKS_GAGS, from production.json via ./ricks check).
//   THREEBEAT  a visible person starts a gesture (an act other than idle and walking) that is not keyed with
//              core/beats seq3 (anticipation, action, settle).
// Hard only for videos that run the process (rules.json "process": 1, RICKS_PROCESS=1 from ./ricks check); a warning
// for older videos. Also prints one EVENTS line (JSON) for the Sound step: cuts, kicks, whips, flashes, TOONS.
import * as THREE from 'three';
import {TOTAL, realOf} from '../core/clock';
import {stage, velocities} from '../core/staging';
import {camAt, applyCam, oldF, charPts, ASPECT, PICTURES, TRAVELS, KICKS, WHIPS, FLASHES, CUTS, viewOf} from '../camera/camera';
import {computePose, type PersonP} from '../chars/rig';
import type {Toon} from '../core/toon';
import * as STORY_STAGE from '@story/stage';

const ENV0 = ((globalThis as unknown as {process?: {env?: Record<string, string | undefined>}}).process?.env) ?? {};
/** STILL_PX may be raised for calibration only: RICKS_STILL_PX=2 ./ricks check <video> */
export const STILL_MAX = 12, STILL_PX = Number(ENV0.RICKS_STILL_PX ?? 0.5), STILL_FACE = 0.03, NOVELTY_GAP = 2.5;
const QUIET_ACTS = new Set(['idle', 'walk', 'tiredWalk']);
const ENV = ((globalThis as unknown as {process?: {env?: Record<string, string | undefined>}}).process?.env) ?? {};
export const PROCESS_ON = ENV.RICKS_PROCESS === '1';
const GAGS: number[] = (ENV.RICKS_GAGS ?? '').split(',').map(Number).filter((x) => Number.isFinite(x) && x > 0);
const TOONS: readonly Toon[] = (STORY_STAGE as unknown as {TOONS?: Toon[]}).TOONS ?? [];

export type ProcessIssue = {kind: 'STILL' | 'NOVELTY' | 'THREEBEAT'; key: string; f: number; msg: string};
type Seen = {pts: THREE.Vector3[]; sig: string; act: string; still: number; from: number};

const keyOf = (people: PersonP[], i: number) => `${people[i].who}#${people.slice(0, i).filter((q) => q.who === people[i].who).length}`;

export function processGates(): {issues: ProcessIssue[]; summary: string; events: string} {
  const issues: ProcessIssue[] = [];
  const cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80);
  const novel: {t: number; what: string}[] = [...PICTURES, ...TRAVELS.map(([a]) => ({t: a, what: 'camera travels'})),
    ...KICKS.map((k) => ({t: k.t, what: 'kick'})), ...WHIPS.map((w) => ({t: w.t, what: 'whip'})), ...FLASHES.map((x) => ({t: x.t, what: 'flash'})),
    ...TOONS.map((x) => ({t: realOf(x.t), what: `${x.kind} on ${x.who}`})), ...GAGS.map((t) => ({t, what: 'gag'}))];
  let seen = new Map<string, Seen>(), longest = {n: 0, who: '', f: 0}, gestures = 0, threeBeat = 0;
  for (let fr = 0; fr < TOTAL; fr++) {
    const rt = fr / 30, f = oldF(rt), st = stage(f), vel = velocities(f, st), c = camAt(rt); applyCam(cam, c);
    const next = new Map<string, Seen>();
    st.people.forEach((p, i) => {
      const q = charPts(p, f, c.p, vel[i]), n = q.head.clone().project(cam);
      if (n.z >= 1 || Math.abs(n.x) > 1 || Math.abs(n.y) > 1) return;
      const l = q.cheekL.clone().project(cam), r = q.cheekR.clone().project(cam);
      const up = q.head.clone().add(new THREE.Vector3(0, 0.1, 0)).project(cam), pxPerM = Math.abs(up.y - n.y) * 960 / 0.1;
      const face = Math.abs(r.x - l.x) / 2;
      const key = keyOf(st.people, i), was = seen.get(key);
      const {view, dir} = viewOf(p, c.p, vel[i]), pose = computePose(p, f, view, dir, c.p);
      const pts = [q.head, q.top, q.chin, q.cheekL, q.cheekR, q.handL, q.handR, q.footL, q.footR, q.hips];
      const sig = `${pose.blink}|${pose.vis}|${pose.expr}|${p.act ?? 'idle'}|${p.talk ? 1 : 0}`;
      const act = p.act ?? 'idle';
      if (!was) novel.push({t: rt, what: `${p.who} comes into view`});
      else if (was.act !== act) {
        novel.push({t: rt, what: `${p.who} starts ${act}`});
        if (!QUIET_ACTS.has(act)) {
          gestures++;
          if ((p as {beat?: boolean}).beat) threeBeat++;
          else issues.push({kind: 'THREEBEAT', key: p.who, f: fr, msg: `${p.who} starts '${act}' at ${rt.toFixed(2)} s with no anticipation and settle: key it with seq3 (core/beats.ts)`});
        }
      }
      let still = 0, from = fr;
      if (was && face >= STILL_FACE) {
        // measured against the pose where the still stretch began, so a slow breath that moves 0.1 px a frame still counts
        const moved = was.sig !== sig || pts.some((v, k) => v.distanceTo(was.pts[k]) * pxPerM >= STILL_PX);
        still = moved ? 0 : was.still + 1; from = moved ? fr : was.from;
        if (!moved) { next.set(key, {...was, act, still, from}); if (still === STILL_MAX + 1) issues.push({kind: 'STILL', key: p.who, f: from, msg: `${p.who} holds perfectly still from ${(from / 30).toFixed(2)} s for more than ${STILL_MAX} frames: breathe, sway, blink or move`}); if (still > longest.n) longest = {n: still, who: p.who, f: from}; return; }
        if (still === STILL_MAX + 1) issues.push({kind: 'STILL', key: p.who, f: from, msg: `${p.who} holds perfectly still from ${(from / 30).toFixed(2)} s for more than ${STILL_MAX} frames: breathe, sway, blink or move`});
        if (still > longest.n) longest = {n: still, who: p.who, f: from};
      }
      next.set(key, {pts: pts.map((v) => v.clone()), sig, act, still, from});
    });
    seen = next;
  }
  const end = TOTAL / 30, times = [...new Set(novel.map((x) => Math.round(x.t * 30) / 30).filter((t) => t >= 0 && t <= end))].sort((a, b) => a - b);
  let gap = {d: 0, a: 0};
  [...times, end].reduce((a, b) => {
    if (b - a > NOVELTY_GAP + 1e-6) issues.push({kind: 'NOVELTY', key: `${a.toFixed(1)}s`, f: Math.round(a * 30), msg: `nothing new from ${a.toFixed(2)} to ${b.toFixed(2)} s (${(b - a).toFixed(1)} s, want <= ${NOVELTY_GAP}): a new act, a gag, an effect, a cut or a move to a new thing`});
    if (b - a > gap.d) gap = {d: b - a, a};
    return b;
  }, 0);
  const summary = `PROCESS (${PROCESS_ON ? 'hard' : 'warnings only: no rules.json'}): longest still ${longest.n} frames (${longest.who || '-'} at ${(longest.f / 30).toFixed(1)} s, max ${STILL_MAX}); longest gap with nothing new ${gap.d.toFixed(1)} s at ${gap.a.toFixed(1)} s (max ${NOVELTY_GAP}); three-beat gestures ${threeBeat}/${gestures}`;
  const events = JSON.stringify({cuts: CUTS.map((t) => +t.toFixed(3)), kicks: KICKS.map((k) => ({t: +k.t.toFixed(3), a: k.a})),
    whips: WHIPS.map((w) => +w.t.toFixed(3)), flashes: FLASHES.map((x) => +x.t.toFixed(3)),
    toons: TOONS.map((x) => ({t: +realOf(x.t).toFixed(3), kind: x.kind, who: x.who})), end: +end.toFixed(3)});
  return {issues, summary, events};
}
