// ENGINE GATES: a version may only be rendered / sent when every gate is 0 (or explicitly waived by the story with a reason).
//   npx tsx --tsconfig src/videos/<id>/tsconfig.json src/engine/check/gates.ts        (./ricks check runs it)
// Gates
//   LOGIC     people through people / cars / buildings / meters / tables (check_logic: PP PCAR CC PS PM PT)
//   FLOOR     a standing person, cart or car not on the floor (sunk or floating); a carried basket below the floor
//   CAMIN     camera inside set geometry, a car or a cart, or under the floor (check_framing)
//   CAMFACE   camera closer than 0.5 m to any character's head that is in view (camera inside / grazing a face)
//   CROP      the subject's face cut by the frame (unless the setup is marked ecu)
//   CROPMV    during a move, a face of someone the move travels to sitting across the frame edge for >= 6 frames
//             (hard only for stories that export CAMERA from takes.ts; a warning for the others)
//   OCCL      the subject hidden behind set geometry / a car / a person for >= 5 frames
//   SHAKE     camera wobble nobody planned (check_shake): the framed point reverses twice and comes back > 6 px in 1 s
//             outside kicks and whips - a move, roll or shake must come from the story (a word, a hit, a landing)
//   FGBLOCK   a non-subject in the foreground covering the subject
//   TAKES     a take that starts at or before the take listed ahead of it (it never shows)
//   HELD      a held axe / paddle / pole crossing its holder's head on screen (story HELD_LINES)
//   PACE      three picture changes inside 2 s: cuts, dissolves and quick travels to a new subject (camera.ts PICTURES)
//   CUE       a word cue T(shot, word) for a word the shot says more than once, without saying which one
//             (PACE and CUE are hard only for stories that export CAMERA, like CROPMV)
// Soft warnings (printed, never block): EDGE, EDGEMV, OFFC, SIZE, HANDS, FEET, HEADROOM, CAPT, SIGN, MISS,
//   SMALL     LOOK v7: the biggest face in frame under 15 % of the frame width for more than 1.5 s (the reference Shorts sits close on faces)
//   SCRIPT    LIGHT v10 colour script (kit-docs 19): the light must change temperature at least twice (warm sun or lamps, neutral
//             day, cool night) and show at least two kinds of light. Hard for stories whose look.ts exports INTERIOR_AT (the v10
//             pattern, in the template); a warning for older stories. The light per 0.5 s is printed as LIGHT.
//   FRAME0    (2026-12-11, the reference Shorts study proposal 8) frame 0 is the act, close, with the danger in view: warns when the
//             first key is wider than MCU and the biggest face at frame 0 is under 25 % of the width
//   HERO      (proposal 7) the odd object as hero: warns when no key in the first 3 s frames a prop at CU / ECU
//   DISSWORD  (proposal 10) a dissolve that does not start on a spoken word (within 0.2 s of a word's start)
//   STILL     (kit-docs 32) a visible person holds perfectly still over 12 frames          } hard for videos with rules.json
//   NOVELTY   (kit-docs 32) over 2.5 s with nothing new (cut, travel, act, effect, gag)    } (process on, RICKS_PROCESS=1),
//   THREEBEAT (kit-docs 32) a gesture not keyed with seq3 (anticipation, action, settle)   } warnings for older videos
//   BOUNCE    (kit-docs 44 D1) a person's body goes up and down faster than once a second } (check/bounce.ts,
//   WHIPLEN   (kit-docs 44 E2) a whip key that does not travel 12-25 frames                } check/bounce_math.ts)
//   NOKICK    (kit-docs 44 E3) a camera kick: the thing that is hit shakes, not the camera }
// Also printed: FACES, the biggest face per frame (median, share of small-face frames, longest small stretch).
import * as THREE from 'three';
import {TOTAL, LOOSE_CUES} from '../core/clock';
import {stage, velocities} from '../core/staging';
import {camAt, applyCam, oldF, charPts, ASPECT, setupAt, PICTURES, LOST_TAKES} from '../camera/camera';
import {check} from './check_framing';
import {logic} from './check_logic';
import {shake} from './check_shake';
import {GATE_WAIVERS} from '@story/solids';
import * as STORY_SOLIDS from '@story/solids';
import * as STORY_TAKES from '@story/takes';
import * as STORY_LOOK from '@story/look';
import {todAt} from '../look/look';
import {WORDS_REAL} from '@story/timeline';
import {processGates, PROCESS_ON} from './process';
import {bounceGates} from './bounce';
const CAMERA_ON = !!(STORY_TAKES as unknown as {CAMERA?: object}).CAMERA;
/** optional story floor (2026-12-09, Georgian kit): solids.ts may export FLOOR_AT(x, z, oldFrame) = the walkable ground
 *  height there (a road of bundles, a raised boardwalk); absent = flat floor at 0 */
const FLOOR_AT = (STORY_SOLIDS as unknown as {FLOOR_AT?: (x: number, z: number, f: number) => number}).FLOOR_AT ?? (() => 0);
/** optional story moving props (2026-12-09, Blind Jack v1: a held coat dipped into the road, a steam engine drove into the
 *  camera): solids.ts may export PROP_BOXES(oldFrame, pts) = boxes [x0 x1 y0 y1 z0 z1 name] of the props that move or are
 *  carried at that moment (pts(who) gives a person's hands, as the set places held things). Every frame:
 *    FLOOR  a box bottom below the ground under it (FLOOR_AT at its centre and corners) by more than 2 cm
 *    CAMIN  the camera inside a box or within PROP_CLEAR of it (touching it; a prop that close fills the frame) */
type PBox = [number, number, number, number, number, number, string];
type HandPts = {handL: THREE.Vector3; handR: THREE.Vector3};
const PROP_BOXES = (STORY_SOLIDS as unknown as {PROP_BOXES?: (f: number, pts: (who: string) => HandPts | null) => PBox[]}).PROP_BOXES;
const PROP_CLEAR = 0.6;
/** optional story held lines (2026-12-11, 18_chandigarh v1: the axe handle ran across the woodcutter's eyebrow and its
 *  head stuck out of his turban; the paddles floated over the bidders' hair, their sticks going into the heads):
 *  solids.ts may export HELD_LINES(oldFrame, pts) = the long held things as segments {who (the holder), a, b, name}.
 *    HELD  a segment, seen from the camera, inside HELD_IN of its holder's head oval (hat included), in front or behind;
 *          or its gripped end `a` (the hand; grip: false for a line that starts elsewhere) inside HELD_GRIP of the oval -
 *          a hand against the hair hides the arm, and the prop seems to float with its stick in the head */
type HLine = {who: string; a: [number, number, number]; b: [number, number, number]; name: string; grip?: boolean};
const HELD_LINES = (STORY_SOLIDS as unknown as {HELD_LINES?: (f: number, pts: (who: string) => HandPts | null) => HLine[]}).HELD_LINES;
/** 2026-12-11 v2: at 0.85 the axe handle over the edge of his cheek and the blade against the side of his turban passed;
 *  a held line may not touch the head outline at all */
const HELD_IN = 1.08, HELD_GRIP = 1.3;
const toPx = (v: THREE.Vector3, cm: THREE.Camera) => { const n = v.clone().project(cm); return {x: (n.x + 1) * 540, y: (1 - n.y) * 960, z: n.z}; };
const groundUnder = (b: PBox, f: number) => Math.max(...[[b[0], b[4]], [b[1], b[4]], [b[0], b[5]], [b[1], b[5]], [(b[0] + b[1]) / 2, (b[4] + b[5]) / 2]].map(([x, z]) => FLOOR_AT(x, z, f)));
const nearBox = (p: THREE.Vector3, b: PBox, m: number) => p.x > b[0] - m && p.x < b[1] + m && p.y > b[2] - m && p.y < b[3] + m && p.z > b[4] - m && p.z < b[5] + m;

const HARD = ['LOGIC', 'FLOOR', 'CAMIN', 'CAMFACE', 'CROP', ...(CAMERA_ON ? ['CROPMV', 'PACE', 'CUE'] : []), 'OCCL', 'FGBLOCK', 'SHAKE', 'TAKES', 'HELD',
  ...((STORY_LOOK as {INTERIOR_AT?: unknown}).INTERIOR_AT ? ['SCRIPT'] : []),
  ...(PROCESS_ON ? ['STILL', 'NOVELTY', 'THREEBEAT', 'BOUNCE', 'WHIPLEN', 'NOKICK'] : [])];   // kit-docs 32: hard for videos with rules.json (process on)
type G = {kind: string; key: string; f: number; msg: string};
const out: G[] = [];

// ---- LOGIC ----
for (const i of logic()) out.push({kind: 'LOGIC', key: i.shot, f: i.f, msg: i.msg});

// ---- FLOOR + CAMFACE (every real frame) ----
const cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80);
const SMALL_FACE = 0.15, SMALL_RUN = 1.5, bigFace: number[] = [];   // biggest face width per frame, as a fraction of the frame width
for (let fr = 0; fr < TOTAL; fr++) {
  const rt = fr / 30, f = oldF(rt), st = stage(f), vel = velocities(f, st), c = camAt(rt); applyCam(cam, c);
  let big = 0;
  st.people.forEach((p, i) => {
    const fy = FLOOR_AT(p.p[0], p.p[2], f), dy = p.p[1] - fy;
    if (!p.inCar && !p.sit && !p.ride && Math.abs(dy) > 0.02) out.push({kind: 'FLOOR', key: c.key, f: fr, msg: `${p.who} ${dy > 0 ? 'floating' : 'sunk'} y=${p.p[1].toFixed(2)} (floor ${fy.toFixed(2)})`});
    if (p.bg && Math.abs(p.p[0] - c.p.x) > 32) return;
    const q = charPts(p, f, c.p, vel[i]);
    if (q.basket && q.basket.y < -0.04) out.push({kind: 'FLOOR', key: c.key, f: fr, msg: `${p.who} basket sinks into the floor (bottom y=${q.basket.y.toFixed(2)})`});   // q.basket = basket bottom; <= 4 cm graze is invisible
    const d = q.head.distanceTo(c.p), n = q.head.clone().project(cam);
    if (d < 0.5 && n.z < 1 && Math.abs(n.x) < 1.3 && Math.abs(n.y) < 1.3) out.push({kind: 'CAMFACE', key: c.key, f: fr, msg: `camera ${d.toFixed(2)} m from ${p.who}'s head`});
    if (n.z < 1 && Math.abs(n.x) < 1 && Math.abs(n.y) < 1) { const l = q.cheekL.clone().project(cam), r = q.cheekR.clone().project(cam); big = Math.max(big, Math.abs(r.x - l.x) / 2); }
  });
  const sub = setupAt(rt).s.sub, people = sub.some((x) => !x.includes(':') || x.startsWith('arms:') || x.startsWith('hand:'));
  bigFace.push(people ? big : -1);   // -1: a shot of a thing with nobody in it (not counted)
  const pts = (who: string) => { const i = st.people.findIndex((p) => p.who === who); return i < 0 ? null : charPts(st.people[i], f, c.p, vel[i]); };
  if (HELD_LINES) for (const l of HELD_LINES(f, pts)) {
    const q = pts(l.who); if (!q) continue;
    const hc = toPx(q.head, cam); if (hc.z >= 1 || hc.x < 0 || hc.x > 1080 || hc.y < 0 || hc.y > 1920) continue;   // head not in view
    const cL = toPx(q.cheekL, cam), cR = toPx(q.cheekR, cam), tp = toPx(q.top, cam), ch = toPx(q.chin, cam);
    const rx = Math.max(1, Math.hypot(cR.x - cL.x, cR.y - cL.y) / 2), ry = Math.max(1, Math.abs(ch.y - tp.y) / 2), cx = (tp.x + ch.x) / 2, cy = (tp.y + ch.y) / 2;
    const oval = (P: {x: number; y: number}) => Math.sqrt(((P.x - cx) / rx) ** 2 + ((P.y - cy) / ry) ** 2);
    let inside = false;
    for (let k = 0; k <= 24 && !inside; k++) { const u = k / 24, P = toPx(new THREE.Vector3(l.a[0] + (l.b[0] - l.a[0]) * u, l.a[1] + (l.b[1] - l.a[1]) * u, l.a[2] + (l.b[2] - l.a[2]) * u), cam);
      if (P.z < 1 && oval(P) < HELD_IN) inside = true; }
    const grip = toPx(new THREE.Vector3(...l.a), cam), hidden = l.grip !== false && grip.z < 1 && oval(grip) < HELD_GRIP;
    if (inside) out.push({kind: 'HELD', key: c.key, f: fr, msg: `the ${l.name} crosses ${l.who}'s head on screen (rest it beside the head, raise the hand clear of it)`});
    else if (hidden) out.push({kind: 'HELD', key: c.key, f: fr, msg: `the hand holding the ${l.name} is against ${l.who}'s head (hair, outline): the ${l.name} seems to float - hold it clear of the head`});
  }
  if (PROP_BOXES) {
    for (const b of PROP_BOXES(f, pts)) {
      const g = groundUnder(b, f);
      if (b[2] < g - 0.02) out.push({kind: 'FLOOR', key: c.key, f: fr, msg: `${b[6]} goes into the ground (bottom y=${b[2].toFixed(2)}, ground ${g.toFixed(2)})`});
      if (nearBox(c.p, b, PROP_CLEAR)) out.push({kind: 'CAMIN', key: c.key, f: fr, msg: `camera inside or within ${PROP_CLEAR} m of the ${b[6]}`});
    }
  }
  st.carts.forEach((k, j) => { if (Math.abs(k.p[1]) > 0.02) out.push({kind: 'FLOOR', key: c.key, f: fr, msg: `cart ${j} y=${k.p[1].toFixed(2)}`}); });
  st.cars.forEach((k, j) => { if (Math.abs(k.p[1]) > 0.02) out.push({kind: 'FLOOR', key: c.key, f: fr, msg: `car ${j} y=${k.p[1].toFixed(2)}`}); });
}

{ let a = 0; for (let fr = 0; fr <= TOTAL; fr++) { const small = fr < TOTAL && bigFace[fr] >= 0 && bigFace[fr] < SMALL_FACE; if (small) continue;
    if ((fr - a) / 30 > SMALL_RUN) out.push({kind: 'SMALL', key: camAt(a / 30).key, f: a, msg: `biggest face under ${SMALL_FACE * 100} % of the width for ${((fr - a) / 30).toFixed(1)} s (to f${fr - 1})`}); a = fr + 1; } }

// ---- SHAKE (every real frame) ----
for (const i of shake()) out.push(i);

// ---- framing (every 2nd real frame) ----
for (const i of check(2, 0, TOTAL)) out.push({kind: i.kind, key: i.key, f: i.f, msg: i.msg});

// ---- PACE: three picture changes inside PACE_WIN seconds (2026-12-11, 18_chandigarh v1: "three shots in 1.6 s", "four
// cuts in 2.4 s" - a cut, a dissolve, or a quick travel to a new subject each count; the travels were < 1 s) ----
const PACE_WIN = 2.0;
for (let i = 0; i + 2 < PICTURES.length; i++) {
  const a = PICTURES[i], c = PICTURES[i + 2];
  if (c.t - a.t < PACE_WIN - 1e-6) out.push({kind: 'PACE', key: setupAt(a.t + 1e-3).shot, f: Math.round(a.t * 30), msg: `3 picture changes in ${(c.t - a.t).toFixed(2)} s (want >= ${PACE_WIN}): ${[a, PICTURES[i + 1], c].map((p) => `${p.t.toFixed(2)} ${p.what}`).join('; ')} - one take with longer travels`});
}
// ---- TAKES: a take that starts at or before the take ahead of it never shows ----
for (const l of LOST_TAKES) out.push({kind: 'TAKES', key: l.name, f: Math.round(l.t0 * 30), msg: `take ${l.name} starts at ${l.t0.toFixed(2)} s, not after ${l.prev} (${l.prevT0.toFixed(2)} s): it never shows (a word cue or switch time is wrong)`});
// ---- CUE: a word cue that does not say which of a repeated word it means (read last: stagers call T while the frames run) ----
for (const m of LOOSE_CUES) out.push({kind: 'CUE', key: m.split(' ')[0], f: 0, msg: m});

// ---- SCRIPT: the colour script (LIGHT v10, 2026-12-11 the reference Shorts study, kit-docs 18-19). Ricks changes the light on the story's
// turns (day, dusk, a lamp-lit room, night); our videos before v10 sat in one warm day light from start to end. ----
const LK = STORY_LOOK as unknown as {MOOD?: (f: number) => number; INTERIOR_AT?: (f: number) => unknown};
const lightAt = (f: number) => {
  if ((LK.MOOD?.(f) ?? 0) > 0.5) return {name: 'night', temp: 'cool'};
  const tod = todAt(f), lamp = LK.INTERIOR_AT ? !!LK.INTERIOR_AT(f) : tod === 'workshop';
  if (lamp) return {name: 'lamp', temp: 'warm'};
  return {name: tod, temp: tod === 'golden' ? 'warm' : 'neutral'};
};
const SCRIPT_TURNS = 2, SCRIPT_KINDS = 2;
{ const runs: {t: number; name: string; temp: string}[] = [];
  for (let f = 0; f < TOTAL; f += 15) { const l = lightAt(f); if (!runs.length || runs[runs.length - 1].name !== l.name) runs.push({t: f / 30, ...l}); }
  const turns = runs.filter((r, i) => i > 0 && r.temp !== runs[i - 1].temp).length, kinds = new Set(runs.map((r) => r.temp)).size;
  console.log(`LIGHT: ${runs.map((r) => `${r.t.toFixed(1)} ${r.name}`).join(' | ')}  (temperature turns ${turns}, kinds ${kinds})`);
  if (turns < SCRIPT_TURNS || kinds < SCRIPT_KINDS) out.push({kind: 'SCRIPT', key: 'light', f: 0, msg: `colour script: ${turns} temperature turns, ${kinds} kinds of light (want >= ${SCRIPT_TURNS} turns on story beats and >= ${SCRIPT_KINDS} kinds: day, golden sun or lamp, night) - set TOD / MOOD / INTERIOR_AT in look.ts`}); }

// ---- FRAME0 / HERO / DISSWORD (2026-12-11, the reference Shorts study proposals 7, 8, 10; kit-docs 20): soft warnings ----
{ const TK0 = (STORY_TAKES as unknown as {TAKES: {name: string; keys: {at: number; sub: string[]; size: string}[]}[]}).TAKES;
  const first = TK0[0]?.keys[0], close = (z: string) => z === 'ECU' || z === 'CU' || z === 'MCU';
  if (first && !close(first.size) && (bigFace[0] ?? -1) < 0.25) out.push({kind: 'FRAME0', key: TK0[0].name, f: 0, msg: `frame 0 is a ${first.size} with the biggest face at ${((bigFace[0] ?? 0) * 100).toFixed(0)} % of the width: open on the act, close (head ~1/3 of the width), with the danger in view`});
  const hero = TK0.some((t) => t.keys.some((k) => k.at < 3 && (k.size === 'CU' || k.size === 'ECU') && k.sub.some((x) => x.startsWith('prop:'))));
  if (!hero) out.push({kind: 'HERO', key: 'hook', f: 0, msg: 'no close-up (CU / ECU) of a prop in the first 3 s: show the odd object as the hero, macro with blur behind it, pushed to on its word'});
  for (const pc of PICTURES) {
    if (!pc.what.startsWith('dissolve')) continue;
    const near = WORDS_REAL.some((w) => Math.abs(w[1] - pc.t) <= 0.2);
    if (!near) out.push({kind: 'DISSWORD', key: pc.what.split(' ').pop() ?? '', f: Math.round(pc.t * 30), msg: `${pc.what} at ${pc.t.toFixed(2)} s is not on a spoken word: put scene changes on a story word (then, so, meanwhile, but, now)`});
  } }

// ---- STILL / NOVELTY / THREEBEAT (kit-docs 32, check/process.ts) and the EVENTS line for the Sound step ----
const PROC = processGates();
for (const i of PROC.issues) out.push(i);
// ---- BOUNCE / WHIPLEN / NOKICK (kit-docs 44, check/bounce.ts) ----
const BOUNCE = bounceGates();
for (const i of BOUNCE.issues) out.push(i);

// ---- report ----
const waived = (g: G) => GATE_WAIVERS.some((w) => w.key === g.key && w.kind === g.kind);
const groups = new Map<string, G[]>();
for (const g of out) { const k = `${g.kind} ${g.key}`; if (!groups.has(k)) groups.set(k, []); groups.get(k)!.push(g); }
let hard = 0, soft = 0, wv = 0;
const lines: string[] = [];
for (const [k, l] of groups) {
  const g = l[0], isHard = HARD.includes(g.kind), w = isHard && waived(g);
  if (isHard && !w) hard += l.length; else if (w) wv += l.length; else soft += l.length;
  lines.push(`${isHard ? (w ? 'WAIVED' : 'FAIL  ') : 'warn  '} ${k.padEnd(22)} x${String(l.length).padStart(3)}  f${l[0].f}-${l[l.length - 1].f}  ${g.msg}`);
}
lines.sort();
console.log(lines.join('\n'));
{ const ppl = bigFace.filter((w) => w >= 0), s = [...ppl].sort((p, q) => p - q), md = s[Math.floor(s.length / 2)], sm = ppl.filter((w) => w < SMALL_FACE).length / ppl.length;
  let run = 0, best = 0; for (const w of bigFace) { run = w >= 0 && w < SMALL_FACE ? run + 1 : 0; best = Math.max(best, run); }
  console.log(`\nFACES (shots with people, ${(ppl.length / 30).toFixed(1)} s): biggest face per frame median ${(md * 100).toFixed(0)} % of the width (target >= 30), under ${SMALL_FACE * 100} % on ${(sm * 100).toFixed(0)} % of frames, longest such stretch ${(best / 30).toFixed(1)} s (target <= ${SMALL_RUN})`); }
console.log(PROC.summary);
console.log(BOUNCE.summary);
console.log(`EVENTS ${PROC.events}`);
console.log(`\nGATES: ${hard === 0 ? 'PASS' : 'FAIL'}  hard=${hard}  waived=${wv}  warnings=${soft}`);
process.exit(hard === 0 ? 0 : 1);
