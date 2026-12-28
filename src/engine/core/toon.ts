// ENGINE core/toon: cartoon effects on punch words (the reference Shorts study proposal 9, 2026-12-11). On "his face goes
// purple" their boss's white face fills with colour from the chin up in about 0.2 s and steam puffs from his ears.
// A story lists its effects in stage.ts:
//   export const TOONS: Toon[] = [{who: DEALER, kind: 'pop', t: T('turn', 'Tens')}, ...];
// kinds: 'flush' (the face fills with `col` from the chin up, holds, drains: anger red, sick green, cold blue),
// 'steam' (puffs from both sides of the head), 'sweat' (drops fly off the head), 'pop' (the eyes jump out and snap
// back). `t` is in seconds on the staging clock (T(...) on an identity timeline), `dur` how long it lasts.
// The full-light rig draws them (chars_full/rig.tsx); the lite rig ignores them.

export type ToonKind = 'flush' | 'steam' | 'sweat' | 'pop';
export type Toon = {who: string; kind: ToonKind; t: number; dur?: number; col?: string};
/** what one person shows at one moment: ages in seconds since the effect began, with its length */
export type ToonState = {flush?: {col: string; level: number}; steam?: {age: number; dur: number}; sweat?: {age: number; dur: number}; pop?: number};

export const TOON_COL = {anger: '#e2433b', sick: '#8cc63f', cold: '#7fb2e8', shame: '#e86f9a'} as const;
const DUR: Record<ToonKind, number> = {flush: 1.6, steam: 1.4, sweat: 1.5, pop: 0.6};
const FILL_S = 0.22, DRAIN_S = 0.4;   // the colour rises from the chin in 0.22 s (Ricks: ~0.2 s) and drains in 0.4 s

const smooth = (x: number) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };

/** the effects on person `who` at staging time `t` (seconds), or undefined when none is running */
export function toonAt(list: readonly Toon[], who: string, t: number): ToonState | undefined {
  let s: ToonState | undefined;
  for (const e of list) {
    if (e.who !== who) continue;
    const dur = e.dur ?? DUR[e.kind], age = t - e.t;
    if (age < 0 || age > dur + (e.kind === 'flush' ? DRAIN_S : 0)) continue;
    s = s ?? {};
    if (e.kind === 'flush') s.flush = {col: e.col ?? TOON_COL.anger, level: age < dur ? smooth(age / FILL_S) : 1 - smooth((age - dur) / DRAIN_S)};
    else if (e.kind === 'pop') s.pop = popAge(age, dur);
    else s[e.kind] = {age, dur};
  }
  return s;
}

/** a pop longer than its 0.6 s curve (`dur` > 0.6) holds the jittering bulge and snaps back in the last 0.3 s
 *  (2026-12-12, 19_canton: the 0.6 s pop was over before a still of the close-up showed it) */
const popAge = (age: number, dur: number) =>
  dur <= 0.6 || age < 0.3 ? age : age > dur - 0.3 ? age - (dur - 0.6) : 0.07 + ((age - 0.07) % 0.22);

/** eye scale of a pop at `age` s: out to 1.9x in 0.07 s, a jitter while held, back with a damped wobble by 0.6 s */
export function popScale(age: number): number {
  if (age < 0.07) return 1 + 0.9 * (age / 0.07);
  if (age < 0.3) return 1.9 + 0.05 * Math.sin(age * 60);
  if (age < 0.6) return 1 + 0.9 * Math.exp(-(age - 0.3) * 14) * Math.cos((age - 0.3) * 30);
  return 1;
}
