// SHAKE gate (2026-12-09): camera wobble nobody planned. The 12_receipt v1 camera half-followed a bouncing clerk and
// bobbed with his 17-frame hop; the user called it "camera shake for no reason". Every move, roll and kick must come
// from the story (a key landing on a word, a kick on a hit, a whip edit); anything else that shakes is a fault.
// Measure: per frame, how far the point the camera frames (the previous frame's subject anchor, held still) moves on
// screen, in pixels of a 1920-px-high frame - an orbit that keeps the subject in place scores 0. Over a 1 s window inside
// the take: shake = the frame reverses direction at least twice (a bob, a jitter, a lurch that comes back) and its
// back-and-forth (path length - net travel) / 2 is over SHAKE_PX. One move, or one move then the next key going the other
// way, is not shake. Kicks (+ 0.4 s), whip edits (+-0.3 s) and whip moves are excused.
import * as THREE from 'three';
import {TOTAL} from '../core/clock';
import {camAt, KICKS, WHIP_EDITS} from '../camera/camera';

export const SHAKE_PX = 6, SHAKE_RUN = 6, SHAKE_W = 15, SHAKE_DEAD = 0.4;
type Issue = {kind: string; key: string; f: number; msg: string};

export function shake(): Issue[] {
  const H = 1920, cams = Array.from({length: TOTAL}, (_, fr) => camAt(fr / 30));
  const excused = (fr: number) => { const rt = fr / 30, c = cams[fr];
    return KICKS.some((k) => rt >= k.t - 1 / 30 && rt <= k.t + 0.4) || WHIP_EDITS.some((w) => Math.abs(rt - w) <= 0.3) || (c.key.endsWith('~') && c.setup.move === 'whip'); };
  // screen position (px) of a world point in a camera
  const UP = new THREE.Vector3(0, 1, 0);
  const screen = (c: typeof cams[0], X: THREE.Vector3): [number, number] => {
    const f = c.l.clone().sub(c.p).normalize(), r = f.clone().cross(UP).normalize(), u = r.clone().cross(f), d = X.clone().sub(c.p);
    const z = Math.max(0.05, d.dot(f)), k = H / 2 / Math.tan(c.fov * Math.PI / 360);
    return [d.dot(r) / z * k, d.dot(u) / z * k];
  };
  const v: [number, number][] = cams.map((c, fr) => {
    if (fr === 0 || cams[fr - 1].shot !== c.shot || excused(fr)) return [0, 0];
    const X = cams[fr - 1].anchor, a0 = screen(cams[fr - 1], X), a1 = screen(c, X);
    return [a1[0] - a0[0], a1[1] - a0[1]];
  });
  const px: number[] = cams.map((c, fr) => {
    let tv = 0, nx = 0, ny = 0, flips = 0, last: [number, number] | null = null;
    for (let i = fr - SHAKE_W; i <= fr + SHAKE_W; i++) {
      if (i < 1 || i >= TOTAL || cams[i].shot !== c.shot) continue;
      const w = v[i], m = Math.hypot(w[0], w[1]);
      tv += m; nx += w[0]; ny += w[1];
      if (m < SHAKE_DEAD) continue;
      if (last && w[0] * last[0] + w[1] * last[1] < 0) flips++;
      last = w;
    }
    return flips >= 2 ? (tv - Math.hypot(nx, ny)) / 2 : 0;
  });
  const rg = (process.env.SHAKE_RANGE ?? '').split('-').map(Number);   // SHAKE_RANGE=a-b prints the per-frame score there
  if (rg.length === 2) for (let f = rg[0]; f <= rg[1]; f++) console.log(f, cams[f].key, px[f].toFixed(1));
  const out: Issue[] = [];
  let a = -1;
  for (let fr = 0; fr <= TOTAL; fr++) {
    const bad = fr < TOTAL && px[fr] > SHAKE_PX;
    if (bad && a < 0) a = fr;
    if (!bad && a >= 0) {
      if (fr - a >= SHAKE_RUN) { const pk = Math.max(...px.slice(a, fr));
        out.push({kind: 'SHAKE', key: cams[a].key, f: a, msg: `camera goes back and forth (2+ reversals) ${pk.toFixed(1)} px within 1 s (> ${SHAKE_PX}) for ${fr - a} frames (to f${fr - 1}): a move / kick must come from the story`}); }
      a = -1;
    }
  }
  return out;
}
/** run directly (npx tsx ... check_shake.ts) to print the issues; SHAKE_RANGE=a-b also prints per-frame scores */
export const SHAKE_DEBUG = process.argv.some((x) => x.endsWith('check_shake.ts'));
if (SHAKE_DEBUG) for (const i of shake()) console.log(`${i.kind} f${i.f} ${i.key}: ${i.msg}`);
