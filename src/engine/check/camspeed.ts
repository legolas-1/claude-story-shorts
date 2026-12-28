// CAMERA SPEED (dry run, no render): measures how much the camera moves, frame by frame, from the takes alone.
//   npx tsx --tsconfig src/videos/<id>/tsconfig.json src/engine/check/camspeed.ts [--frames]
// For every pair of real frames inside one take it unprojects a grid of points at 1x, 1.6x and 2.6x the focus distance
// (subject, mid set, back wall), projects them into the next frame's camera and fits a similarity transform, like the
// tracker in a frame tracker does on a finished video. Speed = |centre shift| + |zoom - 1| x half height,
// in % of the frame width per second (5-frame median). Prints the numbers of kit-docs/references/09_ALWAYS_MOVING_CAMERA.md
// next to their targets.
import * as THREE from 'three';
import {TOTAL} from '../core/clock';
import {camAt, applyCam, ASPECT, DISSOLVES, HARD_CUTS, TRAVELS} from '../camera/camera';

const W = 1080, H = 1920, FPS = 30;
const GX = 7, GY = 12, DEPTHS = [1, 1.6, 2.6];
const MOVING = 10, DRIFT = 2, FAST = 60;

type Sim = {dx: number; dy: number; s: number; rot: number};
function fitSim(a: number[][], b: number[][]): Sim {
  const n = a.length, ma = [0, 0], mb = [0, 0];
  for (let i = 0; i < n; i++) { ma[0] += a[i][0] / n; ma[1] += a[i][1] / n; mb[0] += b[i][0] / n; mb[1] += b[i][1] / n; }
  let nc = 0, ns = 0, den = 0;
  for (let i = 0; i < n; i++) {
    const ax = a[i][0] - ma[0], ay = a[i][1] - ma[1], bx = b[i][0] - mb[0], by = b[i][1] - mb[1];
    nc += ax * bx + ay * by; ns += ax * by - ay * bx; den += ax * ax + ay * ay;
  }
  const sc = nc / den, ss = ns / den, tx = mb[0] - (sc * ma[0] - ss * ma[1]), ty = mb[1] - (ss * ma[0] + sc * ma[1]);
  const cx = W / 2, cy = H / 2;
  return {dx: sc * cx - ss * cy + tx - cx, dy: ss * cx + sc * cy + ty - cy, s: Math.hypot(sc, ss), rot: Math.atan2(ss, sc) * 180 / Math.PI};
}

const camA = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 200), camB = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 200);
const toPx = (v: THREE.Vector3) => [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H];
const raw: number[] = [], rolls: number[] = [], cuts: number[] = [], shots: string[] = [];
let prev = camAt(0);
for (let fr = 1; fr < TOTAL; fr++) {
  const c = camAt(fr / FPS);
  shots.push(c.shot);
  if (c.shot !== prev.shot) { cuts.push(fr); raw.push(NaN); rolls.push(0); prev = c; continue; }
  applyCam(camA, prev); applyCam(camB, c);
  const a: number[][] = [], b: number[][] = [];
  for (const k of DEPTHS) for (let i = 0; i < GX; i++) for (let j = 0; j < GY; j++) {
    const ndc = new THREE.Vector3((i + 0.5) / GX * 2 - 1, (j + 0.5) / GY * 2 - 1, 0.5).unproject(camA);
    const dir = ndc.sub(camA.position).normalize();
    const fwd = new THREE.Vector3(); camA.getWorldDirection(fwd);
    const P = camA.position.clone().addScaledVector(dir, prev.focus * k / Math.max(0.2, dir.dot(fwd)));
    const pa = P.clone().project(camA), pb = P.clone().project(camB);
    if (pb.z > 1 || pb.z < -1) continue;
    a.push(toPx(pa)); b.push(toPx(pb));
  }
  const m = fitSim(a, b);
  raw.push((Math.hypot(m.dx, m.dy) + Math.abs(m.s - 1) * H / 2) * FPS / W * 100);
  rolls.push(m.rot);
  prev = c;
}
// 5-frame median, ignoring frames within 4 of a cut or dissolve (as analyze.py does)
const nearCut = raw.map((_, i) => cuts.some((c) => Math.abs(c - (i + 1)) <= 4));
const med = raw.map((_, i) => { const w = raw.slice(Math.max(0, i - 2), i + 3).filter((v, k) => !Number.isNaN(v) && !nearCut[Math.max(0, i - 2) + k]);
  if (!w.length || nearCut[i]) return NaN; w.sort((x, y) => x - y); return w[Math.floor(w.length / 2)]; });
const valid = med.filter((v) => !Number.isNaN(v));
const pct = (f: (v: number) => boolean) => 100 * valid.filter(f).length / valid.length;
const sorted = [...valid].sort((x, y) => x - y), q = (p: number) => sorted[Math.floor(p * (sorted.length - 1))];
// moves: runs >= 6 frames above MOVING; slow runs below MOVING
type Mv = {t0: number; t1: number; dur: number; peakPos: number; roll: number};
const moves: Mv[] = [], slow: number[] = [];
let i = 0;
while (i < med.length) {
  const mv = med[i] > MOVING;
  let j = i; while (j + 1 < med.length && (med[j + 1] > MOVING) === mv && !Number.isNaN(med[j + 1])) j++;
  const L = j - i + 1;
  if (!Number.isNaN(med[i])) {
    if (mv && L >= 6) { const seg = med.slice(i, j + 1); let pk = 0; seg.forEach((v, k) => { if (v > seg[pk]) pk = k; });
      moves.push({t0: (i + 1) / FPS, t1: (j + 1) / FPS, dur: L / FPS, peakPos: pk / Math.max(1, L - 1), roll: rolls.slice(i, j + 1).reduce((s, r) => s + r, 0)}); }
    if (!mv) slow.push(L / FPS);
  }
  i = j + 1;
}
const median = (x: number[]) => { if (!x.length) return 0; const s = [...x].sort((p, r) => p - r); return s[Math.floor(s.length / 2)]; };
const holds = moves.slice(1).map((m, k) => m.t0 - moves[k].t1);
const dur = TOTAL / FPS;
const rows: [string, string, string][] = [
  ['camera moving > 10 %/s', `${pct((v) => v > MOVING).toFixed(0)} %`, '>= 70 %'],
  ['median speed', `${q(0.5).toFixed(1)} %/s`, '>= 20 %/s'],
  ['speed 25th percentile', `${q(0.25).toFixed(1)} %/s`, '8-17 %/s'],
  ['fast > 60 %/s', `${pct((v) => v > FAST).toFixed(0)} %`, '25-46 %'],
  ['still < 2 %/s', `${pct((v) => v <= DRIFT).toFixed(0)} %`, '1-5 %'],
  ['slow stretches > 1 s', `${slow.filter((s) => s > 1).length}`, '<= 1 per 10 s'],
  ['longest slow stretch', `${Math.max(0, ...slow).toFixed(2)} s`, '<= 1.5 s'],
  ['moves per 10 s', `${(10 * moves.length / dur).toFixed(1)}`, '4-5'],
  ['median move length', `${median(moves.map((m) => m.dur)).toFixed(2)} s`, '1.0-1.5 s'],
  ['median hold', `${median(holds).toFixed(2)} s`, '0.2-0.5 s'],
  ['median speed-peak position', `${(100 * median(moves.map((m) => m.peakPos))).toFixed(0)} %`, '40-55 %'],
  ['speed peak inside planned travels', `${(100 * median(TRAVELS.map(([a, b]) => { const i0 = Math.ceil(a * FPS), i1 = Math.floor(b * FPS); let pk = i0; for (let i = i0; i <= i1; i++) if ((raw[i - 1] ?? 0) > (raw[pk - 1] ?? 0)) pk = i; return (pk - i0) / Math.max(1, i1 - i0); }))).toFixed(0)} %`, '45-60 (the render read 5-10 lower in one test)'],
  ['moves rolling > 2 deg', `${moves.filter((m) => Math.abs(m.roll) > 2).length} / ${moves.length}`, '>= 1 in 3'],
  ['hard cuts (take starts)', `${HARD_CUTS.length}`, `<= ${Math.floor(dur / 20)}`],
  ['dissolves (CAMERA.dissolve)', `${DISSOLVES.length}`, 'the other take starts'],
];
console.log(rows.map(([a, b, c]) => `${a.padEnd(28)} ${b.padStart(10)}   target ${c}`).join('\n'));
if (process.argv.includes('--frames')) console.log(JSON.stringify({med, raw, cuts, shots}));
