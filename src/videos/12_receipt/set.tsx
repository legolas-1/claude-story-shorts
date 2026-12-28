// "The Sign That Turned Shoppers Into Spies" set: the corner shop (rooms.tsx) and the story props, timed to the voice -
// the sign slapped onto the register, the drawer (short, open, slamming, stuffed), the NO SALE and amount flags, the
// receipt strip, the dollar passing hand to hand into the apron pocket, the clock jumping to twelve, snore Zs, the
// mirror, the chalkboard drawing itself, and guard caps dropping onto the queue.
import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {shotAt, T, cl, pop, SHOT_REAL as R, type V3} from '../../engine/core/clock';
import {charPts} from '../../engine/camera/camera';
import {WallClock} from '../../engine/kits/room/room';
import type {Stage} from './stage';
import {isPast} from './place';
import {useStoryMats, Register, Bill, GuardCap, Snore, Mirror, Chalkboard, SodaCrate, Stool, DeskCalendar, type StoryMats, type RegisterP} from './props';
import type {BoardState} from './textures';
import {ShopRoom} from './rooms';
import {CRATE, GUARD_P, CLOCK} from './layout';

export const AUDIO: {voice: string | null; bed: string | null} = {voice: '12_receipt/voice.wav', bed: null};
export const useSetData = () => ({s: useStoryMats()});
type D = {s: StoryMats};
type P = {d: D; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};

const prog = (t: number, a: number, b: number) => cl((t - a) / Math.max(1e-3, b - a));
/** a quick open-hold-shut pulse after time a (drawer slam, flag pop) */
const pulse = (t: number, a: number, up = 0.07, hold = 0.12, down = 0.08) => {
  const d = t - a; if (d < 0) return 0; if (d < up) return d / up; if (d < up + hold) return 1; return Math.max(0, 1 - (d - up - hold) / down);
};

/** the ring beat's hits: the three spoken rings, then fast ones through "He has to ring up every sale" */
const ringHits = () => {
  const a = T('ring', 'He'), b = T('ring', 'sale') + 0.2, out = [T('ring', 'Ring'), T('ring', 'ring', 2), T('ring', 'ring', 3)];
  for (let x = a; x < b; x += 0.3) out.push(x);
  return out;
};
let HITS: number[] | null = null;

/** the register's state for a moment of the story */
function registerAt(name: string, t: number, past: boolean): Omit<RegisterP, 'm'> {
  const r: Omit<RegisterP, 'm'> = {open: 0, cash: 0.3, flagK: 0, flagKind: 'nosale', receipt: 0, signK: past ? 0 : 1, crank: 0};
  if (name === 'hook') return {...r, signK: pop(prog(t, 0.0, 0.35))};
  if (name === 'sell') {
    const peek = prog(t, T('sell', 'drawer') - 0.1, T('sell', 'drawer') + 0.2) * (1 - prog(t, T('sell', 'customer') - 0.5, T('sell', 'customer') - 0.2));
    return {...r, open: Math.max(peek, prog(t, T('sell', 'opens') - 0.05, T('sell', 'opens') + 0.25))};
  }
  if (name === 'pocket') return {...r, open: 1 - prog(t, T('pocket', 'pocket') + 0.1, T('pocket', 'pocket') + 0.3), flagK: pop(prog(t, R.pocket - 0.03, R.pocket + 0.2))};
  if (name === 'tries') return {...r, cash: 0.8, open: prog(t, T('tries', 'every') - 0.05, T('tries', 'every') + 0.2) * (1 - prog(t, T('tries', 'perfectly') + 0.3, T('tries', 'perfectly') + 0.5)),
    flagK: pop(prog(t, T('tries', 'rang') - 0.03, T('tries', 'rang') + 0.2)), flagKind: 'amount', crank: pulse(t, T('tries', 'rang') - 0.1, 0.08, 0.1, 0.15)};
  if (name === 'ring') {
    HITS = HITS ?? ringHits();
    const k = HITS.reduce((m, h) => Math.max(m, pulse(t, h)), 0), n = HITS.filter((h) => h <= t).length;
    return {...r, cash: 0.9, open: k, flagK: k, flagKind: 'amount', crank: k, receipt: Math.min(1, 0.12 + n * 0.09)};
  }
  if (name === 'reveal' || name === 'stare') return {...r, cash: 0.9, receipt: name === 'reveal' ? 1 : 0};
  if (name === 'twist') return {...r, open: 1, cash: 2.4};
  return r;
}

/** the chalkboard's drawing for a moment (nothing new on it before the reveal, all of it afterwards) */
function boardAt(name: string, t: number): BoardState {
  if (name === 'twist') return {title: 1, row1: 1, cross: 1, row2: [1, 1, 1]};
  if (name !== 'reveal') return {title: 0, row1: 0, cross: 0, row2: [0, 0, 0]};
  return {
    title: prog(t, T('reveal', 'cashier') - 0.1, T('reveal', 'cashier') + 0.4),
    row1: prog(t, T('reveal', 'skip'), T('reveal', 'cash') + 0.2),
    cross: prog(t, T('reveal', 'sign') - 0.15, T('reveal', 'sign') + 0.2),
    row2: [prog(t, T('reveal', 'turns') - 0.05, T('reveal', 'every')), prog(t, T('reveal', 'every'), T('reveal', 'customer') + 0.25), prog(t, T('reveal', 'customer') + 0.25, T('reveal', 'free') - 0.3)],
  };
}

/** the clock over the door: its hands sweep "all day" (9 to 5) while the owner watches the door, and from nine to
 *  twelve between "Asleep" and "lunch" while the guard dozes (the camera tilts up to it on "lunch"); 5-minute steps */
function clockAt(name: string, t: number): [number, number] {
  const at = (h: number): [number, number] => { const m = Math.round(h * 12) * 5; return [Math.floor(m / 60), m % 60]; };
  if (name === 'tries') return at(9 + 8 * prog(t, T('tries', 'Watching'), T('tries', 'day') + 0.25));
  if (name === 'guard') return at(9 + 3 * prog(t, T('guard', 'Asleep'), T('guard', 'lunch') + 0.1));
  return isPast(Math.round(t * 30)) ? [9, 0] : [10, 15];
}

/** the desk calendar: Monday the 21st all week; in the twist its pages flip to Friday the 25th on "By Friday" */
const deskDay = (name: string, t: number) => name === 'twist' ? 4 * prog(t, R.twist + 0.05, T('twist', 'Friday') + 0.1) : name === 'loop' ? 4 : 0;

export const SetBefore: React.FC<P> = () => <ShopRoom />;

export const SetAfter: React.FC<P> = ({d, f, st, cam, vel}) => {
  const s = d.s, t = f / 30, name = shotAt(f).name, past = isPast(f);
  const pts = (who: string) => { const i = st.people.findIndex((p) => p.who === who); return i < 0 ? null : charPts(st.people[i], f, cam, vel[i]); };
  const v3 = (q: THREE.Vector3): V3 => [q.x, q.y, q.z];
  s.drawBoard(boardAt(name, t));
  const [hh, mm] = clockAt(name, t);
  // the dollar: in the rancher's hand, then the clerk's, then into the apron pocket
  let bill: React.ReactNode = null;
  if (name === 'sell' && t >= T('sell', 'hands')) {
    const q = t < T('sell', 'smiles') ? pts('rancher')?.handR : pts('goldman')?.handR;
    if (q) bill = <Bill m={s} p={v3(q)} cam={cam} k={pop(prog(t, T('sell', 'hands'), T('sell', 'hands') + 0.25))} tilt={0.3} />;
  }
  if (name === 'pocket') {
    const c = pts('goldman');
    // the apron pocket is on his front, and he always faces the camera: aim the pocket point at the camera, not at a fixed
    // world side (the v2 side view looked down the counter aisle and the bill went behind him)
    if (c) { const toCam = cam.clone().sub(c.hips).setY(0).normalize(), pocket = c.hips.clone().addScaledVector(toCam, 0.12).add(new THREE.Vector3(0, 0.01, 0));
      const u = prog(t, T('pocket', 'dollar'), T('pocket', 'pocket')), q = c.handR.clone().lerp(pocket, u);
      bill = <Bill m={s} p={v3(q)} cam={cam} k={1 - prog(t, T('pocket', 'pocket') - 0.05, T('pocket', 'pocket') + 0.25)} tilt={0.3 + u} />; }
  }
  const caps = name === 'reveal' && t >= T('reveal', 'free') - 0.3
    ? ['grandma', 'rancher', 'kid', 'shopper', 'shopper2'].map((who, i) => { const c = pts(who); if (!c) return null;
      return <GuardCap key={who} m={s} top={v3(c.top)} cam={cam} pop={prog(t, T('reveal', 'security') - 0.2 + i * 0.12, T('reveal', 'security') + 0.15 + i * 0.12)} s={who === 'kid' ? 0.85 : 1} />; })
    : null;
  const guard = name === 'guard' ? pts('cop') : null;
  return (<>
    <Register m={s} {...registerAt(name, t, past)} />
    <DeskCalendar m={s} day={deskDay(name, t)} />
    <SodaCrate m={s} p={CRATE} />
    {name === 'guard' && <Stool m={s} p={GUARD_P} />}
    {guard && t >= T('guard', 'Asleep') - 0.1 && <Snore m={s} top={v3(guard.top)} cam={cam} t={t} />}
    <WallClock p={CLOCK} rotY={-Math.PI / 2} r={0.17} hh={hh} mm={mm} />
    <Mirror m={s} />
    <Chalkboard m={s} />
    {bill}
    {caps}
  </>);
};
