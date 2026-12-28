// Self-test of the BOUNCE and WHIPLEN maths and of the kit's acts (kit-docs 44 D1, D2, E2). No video needed:
//   VIDEO=_template npx tsx --tsconfig src/videos/_template/tsconfig.json src/engine/check/bounce_selftest.ts
// ends "BOUNCE SELFTEST: PASS" or exits 1 (./ricks selftest runs it with the look switch as the template has it, off and
// on: the acts must pass either way, and the switch must follow the rule in look/sz.ts).
import {bounceRuns, whipLenIssues, BOUNCE_PERIOD} from './bounce_math';
import {actPose, cardPose, nameSeed, twoBone, ARM_UP, ARM_FORE, ARM_BEND_MIN, type CardAct} from '../chars_card/pose';
import {SZ_ON} from '../look/sz';
import * as STORY_LOOK from '@story/look';

const fails: string[] = [];
const ok = (name: string, cond: boolean, got?: unknown) => { if (!cond) fails.push(`${name}${got === undefined ? '' : `: got ${JSON.stringify(got)}`}`); };
const series = (n: number, fn: (f: number) => number) => Array.from({length: n}, (_, f) => fn(f));

// ---- the maths ----
{ const fast = series(90, (f) => Math.abs(Math.sin(f * 0.7)) * 0.05);             // the old laugh: a bob every 4.5 frames
  const r = bounceRuns(fast);
  ok('the old laugh bob is a bounce', r.length === 1 && r[0].period < 6 && r[0].amp > 0.04, r); }
{ const slow = series(150, (f) => 0.012 + 0.012 * Math.sin(f * 0.16));            // one cycle in 39 frames
  ok('a slow bob passes', bounceRuns(slow).length === 0, bounceRuns(slow)); }
{ const tiny = series(150, (f) => 0.002 * Math.sin(f * 0.9));                     // a breath: fast but under the band
  ok('a movement under the band passes', bounceRuns(tiny).length === 0); }
{ const hop = series(60, (f) => (f >= 20 && f < 32 ? 0.2 * Math.sin((f - 20) / 12 * Math.PI) : 0));
  ok('one jump is not a bounce', bounceRuns(hop).length === 0, bounceRuns(hop)); }
{ const split: (number | null)[] = series(90, (f) => Math.abs(Math.sin(f * 0.7)) * 0.05);
  for (let f = 0; f < 90; f += 8) split[f] = null;                                // never three peaks in view in a row
  ok('a gap ends a stretch', bounceRuns(split).length === 0, bounceRuns(split)); }
{ const late: (number | null)[] = [...series(40, () => 0), ...series(60, (f) => Math.abs(Math.sin(f * 0.42)) * 0.12)];
  const r = bounceRuns(late);
  ok('the frames of a bounce are those of the series', r.length === 1 && r[0].from >= 40 && r[0].to < 100, r); }
ok('a 9-frame whip fails', whipLenIssues([{shot: 'a', ts: 1, te: 1.3}]).length === 1);
ok('an 18-frame whip passes', whipLenIssues([{shot: 'a', ts: 1, te: 1.6}]).length === 0);
ok('a 30-frame whip fails', whipLenIssues([{shot: 'a', ts: 1, te: 2}])[0]?.frames === 30);

// ---- the kit's own acts: none may bounce ----
const ACTS: CardAct[] = ['idle', 'talk', 'point', 'cheer', 'laugh', 'heave', 'throw', 'whirl', 'polish', 'shrug', 'binoculars', 'worry',
  'wave', 'lean', 'carry', 'tie', 'pat', 'jeer', 'hips', 'chuckle', 'wag', 'clap'];
for (const act of ACTS) for (const s of [0, 1.7, 4.2]) {
  const lift = series(300, (f) => { const p = actPose(act, f, s); return p.bob + p.hopY; });
  const r = bounceRuns(lift);
  ok(`act '${act}' (seed ${s}) has no bob or hop faster than ${BOUNCE_PERIOD} frames`, r.length === 0, r[0]);
  ok(`act '${act}' never leaves the ground`, lift.every((y, f) => actPose(act, f, s).hopY === 0));
}
{ const lift = series(120, (f) => { const p = cardPose({cact: 'cheer', cfrom: {act: 'laugh'}, lf: f}, f, 2).pose; return p.bob + p.hopY; });
  ok('a change from laugh to cheer does not bounce', bounceRuns(lift).length === 0, bounceRuns(lift)[0]); }

// ---- a person's rhythm comes from their look's name, never from where they stand ----
ok('the same name gives the same seed', nameSeed('captain') === nameSeed('captain'));
ok('two names give two seeds', nameSeed('captain') !== nameSeed('builder'));
ok('a seed is a small positive number', nameSeed('captain') >= 0 && nameSeed('captain') < 10 && nameSeed('') >= 0);

// ---- the look switch: the environment wins, else the story's look.ts, else off (look/sz.ts) ----
{ const env = process.env.SZ, story = (STORY_LOOK as unknown as {SZ?: boolean}).SZ === true;
  ok('the look switch follows the environment, then the story', SZ_ON === (env === '1' ? true : env === '0' ? false : story), {SZ_ON, env, story}); }

// ---- an arm has two bones of fixed length (the look switch's limbs; the maths is the same with it off) ----
{ const len = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const near = twoBone([0, 1, 0], [0.2, 0.9, 0.1], ARM_UP, ARM_FORE, [0.5, -0.6, -0.6]);
  ok('a hand within reach is met, the bones keep their lengths', len(near.end, [0.2, 0.9, 0.1]) < 1e-6 && Math.abs(len([0, 1, 0], near.mid) - ARM_UP) < 1e-6 && Math.abs(len(near.mid, near.end) - ARM_FORE) < 1e-6, near);
  const far = twoBone([0, 1, 0], [2, 1, 0], ARM_UP, ARM_FORE, [0.5, -0.6, -0.6]);
  ok('a free hand beyond reach stops at full reach, the elbow still a little bent', far.over > 1.5 && far.stretch === 1 && Math.abs(far.bend - ARM_BEND_MIN) < 1e-6 && len([0, 1, 0], far.end) < ARM_UP + ARM_FORE, far);
  const held = twoBone([0, 1, 0], [2, 1, 0], ARM_UP, ARM_FORE, [0.5, -0.6, -0.6], {held: true});
  ok('a held hand never leaves its prop: the arm stretches and says so', len(held.end, [2, 1, 0]) < 1e-6 && held.stretch > 4, held); }

if (fails.length) { console.log(fails.map((f) => `FAIL  ${f}`).join('\n')); console.log(`BOUNCE SELFTEST: FAIL (${fails.length})`); process.exit(1); }
console.log('BOUNCE SELFTEST: PASS');
