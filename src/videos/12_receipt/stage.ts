// "The Sign That Turned Shoppers Into Spies" staging: who / what is where per frame (identity timeline: old frame = real frame).
// One shop. The clerk works beside the register, customers queue left of it, the owner watches from the right.
// Flashback beats (tries, guard, mirror) are graded sepia by look.ts; their people are staged here like any beat.
import {TOTAL, shotAt, T, SHOT_REAL as R, type V3} from '../../engine/core/clock';
import {autoGaze, pathAt, type Key} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {OWNER, CLERK, GUARD, GRAN, KID, RANCHER, SHOP1, SHOP2, REG, SIGN_P, CLERK_P, OWNER_REG, CLERK_TW, CRATE, L, OWNER_SIGN, OWNER_RIGHT,
  OWNER_DOOR, OWNER_BOARD, GUARD_P, MIRROR, BOARD, ROOM_Z, CLERK_SEED} from './layout';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number};

/** local frame of the n-th `word` in `shot` */
export const w = (shot: string, word: string, n = 1) => Math.round((T(shot, word, n) - R[shot]) * 30);
const head = (p: V3, y = 1.5): V3 => [p[0], y, p[2]];
const SIGN_G: V3 = [SIGN_P[0], SIGN_P[1], SIGN_P[2]];
const REG_G: V3 = [REG[0], REG[1] + 0.25, REG[2]];
const DRAWER_G: V3 = [REG[0], REG[1] + 0.05, REG[2] + 0.3];
const MIRROR_G: V3 = [MIRROR[0], MIRROR[1], MIRROR[2]];
const BOARD_G: V3 = [BOARD[0], BOARD[1], BOARD[2]];
const SEAT: V3 = [CRATE[0], 0, CRATE[2] + 0.05];
/** the whole queue for the late beats: who stands at which spot */
const LINE = [GRAN, RANCHER, KID, SHOP1, SHOP2] as const;

function hook(lf: number, P: PersonP[]) {   // the owner tapes the sign to the register; the clerk can't believe it
  const no = w('hook', 'No'), free = w('hook', 'free');
  P.push({who: OWNER, p: OWNER_SIGN, ...seq(lf, [[0, 'present', 'neutral'], [no, 'point', 'happy'], [free, 'proud', 'smug']]), gaze: lf < free ? SIGN_G : 'cam'});
  P.push({who: CLERK, p: CLERK_P, ...seq(lf, [[0, 'idle', 'neutral'], [free, 'idle', 'surprised']]), gaze: SIGN_G});
}

function react(lf: number, P: PersonP[]) {   // he laughs so hard he has to sit down on the soda crate
  const sit = w('react', 'sit'), talk = w('react', "You're");
  // seed 0: the hop's phase is known, so the camera kicks land on his landings (takes.ts KICKS, rig bounceLandings)
  if (lf < sit) P.push({who: CLERK, p: CLERK_P, act: 'bounce', expr: 'grin', gaze: head(OWNER_SIGN), seed: CLERK_SEED});
  else P.push({who: CLERK, p: SEAT, sit: true, talk: lf >= talk, ...seq(lf - sit, [[0, 'bounce', 'grin'], [talk - sit, 'talk', 'grin']]), gaze: head(OWNER_SIGN), seed: CLERK_SEED});
  P.push({who: OWNER, p: OWNER_SIGN, ...seq(lf, [[0, 'idle', 'neutral'], [w('react', 'boss') - 4, 'cross', 'tired']]), gaze: head(lf < sit ? CLERK_P : SEAT, lf < sit ? 1.5 : 1.0)});
}

function sell(lf: number, P: PersonP[]) {   // the best seller in town takes a dollar, opens the drawer, never rings it up
  const but = w('sell', 'but'), cust = w('sell', 'customer'), hands = w('sell', 'hands'), smiles = w('sell', 'smiles'), never = w('sell', 'never');
  P.push({who: CLERK, p: CLERK_P, ...seq(lf, [[0, 'proud', 'smug'], [but, 'idle', 'neutral'], [cust, 'idle', 'happy'], [smiles, 'present', 'grin'], [never, 'wink', 'smug']]),
    gaze: lf < but ? 'cam' : lf < cust ? DRAWER_G : lf < never ? head(L[0]) : 'cam'});
  P.push({who: RANCHER, p: L[0], ...seq(lf, [[0, 'idle', 'happy'], [hands, 'present', 'happy'], [smiles + 8, 'idle', 'happy']]), gaze: head(CLERK_P)});
  P.push({who: SHOP2, p: L[1], act: 'idle', expr: 'neutral', gaze: REG_G});
  P.push({who: SHOP1, p: L[2], act: 'idle', expr: 'happy', gaze: head(L[1])});
}

function pocket(lf: number, P: PersonP[]) {   // ding, NO SALE, and the dollar goes in his apron pocket
  P.push({who: CLERK, p: CLERK_P, ...seq(lf, [[0, 'idle', 'smug'], [w('pocket', 'dollar'), 'proud', 'grin']]), gaze: 'cam'});
  P.push({who: RANCHER, p: L[0], act: 'idle', expr: 'happy', gaze: REG_G});
  P.push({who: SHOP2, p: L[1], act: 'idle', expr: 'neutral', gaze: REG_G});
}

function tries(lf: number, P: PersonP[]) {   // flashback: the owner watches from the door all day; that day every sale rings up
  const that = w('tries', 'That');
  P.push({who: OWNER, p: OWNER_DOOR, ...seq(lf, [[0, 'cross', 'neutral'], [w('tries', 'Watching'), 'cross', 'angry']]), gaze: head(CLERK_P)});
  P.push({who: CLERK, p: CLERK_P, ...seq(lf, [[0, 'idle', 'worried'], [that, 'present', 'fake'], [w('tries', 'perfectly'), 'proud', 'fake']]),
    gaze: lf < that ? head(OWNER_DOOR) : lf < w('tries', 'perfectly') ? head(L[0]) : head(OWNER_DOOR)});
  P.push({who: SHOP1, p: L[0], act: 'idle', expr: 'happy', gaze: head(CLERK_P)});
}

function guard(lf: number, P: PersonP[]) {   // flashback: the guard on his stool, asleep by lunch
  P.push({who: GUARD, p: GUARD_P, sit: true, ...seq(lf, [[0, 'idle', 'tired'], [w('guard', 'Asleep') - 3, 'slump', 'closed']]), gaze: head(CLERK_P)});
  P.push({who: CLERK, p: CLERK_P, act: 'idle', expr: 'smug', gaze: head(GUARD_P, 1.1)});
}

function mirror(lf: number, P: PersonP[]) {   // flashback: the big mirror; the clerk winks at it
  P.push({who: CLERK, p: CLERK_P, ...seq(lf, [[0, 'idle', 'neutral'], [w('mirror', 'winked') - 2, 'wink', 'smug']]), gaze: MIRROR_G});
}

function signBeat(lf: number, P: PersonP[]) {   // so now all he has left is one little sign
  P.push({who: OWNER, p: OWNER_RIGHT, ...seq(lf, [[0, 'idle', 'tired'], [w('sign', 'one'), 'shrug', 'worried']]), gaze: SIGN_G});
  P.push({who: CLERK, p: CLERK_P, act: 'idle', expr: 'smirk', gaze: head(OWNER_RIGHT)});
}

function fake(lf: number, P: PersonP[]) {   // the first customer never looks at the sign, nor the second; "nobody reads signs"
  const leave = w('fake', 'Neither') - 8, see = w('fake', 'See');
  const k1: Key[] = [[0, L[0][0], L[0][2]], [leave, L[0][0], L[0][2]], [leave + 14, L[0][0], ROOM_Z + 0.45], [leave + 40, L[0][0] - 2.4, ROOM_Z + 1.3]];   // out towards the door side first, clear of the next customer
  const k2: Key[] = [[0, L[1][0], L[1][2]], [leave + 16, L[1][0], L[1][2]], [leave + 36, L[0][0], L[0][2]]];
  const [x1, z1] = pathAt(k1, lf), [x2, z2] = pathAt(k2, lf);
  if (lf < leave + 40) P.push({who: SHOP1, p: [x1, 0, z1], act: lf < leave ? 'idle' : 'walk', expr: 'neutral', gaze: lf < leave ? head(CLERK_P) : undefined});
  P.push({who: SHOP2, p: [x2, 0, z2], act: lf > leave + 16 && lf < leave + 36 ? 'walk' : 'idle', expr: 'neutral', gaze: head(CLERK_P)});
  P.push({who: CLERK, p: CLERK_P, talk: lf >= see, ...seq(lf, [[0, 'idle', 'smug'], [see, 'shrug', 'grin']]), gaze: lf < see ? head(L[0]) : head(OWNER_RIGHT)});
  P.push({who: OWNER, p: OWNER_RIGHT, ...seq(lf, [[0, 'cross', 'tired'], [w('fake', 'Nobody'), 'cross', 'worried']]), gaze: head(CLERK_P)});
}

function grandma(lf: number, P: PersonP[]) {   // grandma reads it: "Young man. Where's my receipt?"
  const young = w('grandma', 'Young');
  P.push({who: GRAN, p: L[0], talk: lf >= young, ...seq(lf, [[0, 'think', 'surprised'], [young, 'present', 'angry']]), gaze: lf < young ? SIGN_G : head(CLERK_P)});
  P.push({who: RANCHER, p: L[1], act: 'idle', expr: 'neutral', gaze: SIGN_G});
  P.push({who: KID, p: L[2], act: 'idle', expr: 'happy', gaze: head(L[0], 1.3)});
  P.push({who: CLERK, p: CLERK_P, ...seq(lf, [[0, 'idle', 'smug'], [young + 6, 'idle', 'shock']]), sweat: lf >= w('grandma', 'receipt'), gaze: head(L[0], 1.4)});
  P.push({who: OWNER, p: OWNER_RIGHT, act: 'idle', expr: 'smirk', gaze: head(L[0], 1.4)});
}

function line(lf: number, P: PersonP[], turn: number, palms: number, exprs: PersonP['expr'][], act: PersonP['act'] = 'present') {   // the queue turns to the register, palms out (or the given act)
  LINE.forEach((who, i) => {
    const on = lf >= turn + i * 3, out = lf >= palms + i * 3;
    P.push({who, p: L[i], ...seq(lf, [[0, 'idle', 'neutral'], [palms + i * 3, act, exprs[i]]]), gaze: on || out ? REG_G : head(L[Math.min(4, i + 1)], 1.4)});
  });
}

function stare(lf: number, P: PersonP[]) {   // every customer stares at the register, a whole line of hands
  line(lf, P, w('stare', 'stares') - 6, w('stare', 'whole'), ['angry', 'smug', 'grin', 'smug', 'angry']);
  P.push({who: CLERK, p: CLERK_P, act: 'idle', expr: 'worried', sweat: true, gaze: head(L[1], 1.4)});
}

function ring(_lf: number, P: PersonP[]) {   // ring, ring, ring: every sale rung up
  line(99, P, 0, 0, ['smug', 'smug', 'grin', 'happy', 'smug']);
  P.push({who: CLERK, p: CLERK_P, act: 'push', expr: 'worried', sweat: true, gaze: REG_G});
}

function reveal(lf: number, P: PersonP[]) {   // the sign close, the owner's chalkboard, then guard caps land on the queue
  const board = w('reveal', 'cashier'), caps = w('reveal', 'free') - 8;
  if (lf >= board && lf < caps) {   // the chalkboard: only the owner (the queue and the clerk are off this side of the shop)
    P.push({who: OWNER, p: OWNER_BOARD, ...seq(lf - board, [[0, 'point', 'smug'], [w('reveal', 'sign') - board, 'present', 'happy'], [w('reveal', 'customer') - board, 'point', 'grin']]), gaze: BOARD_G});
    return;
  }
  if (lf >= caps) line(99, P, 0, 0, ['proud', 'smug', 'grin', 'proud', 'smug'], 'proud');   // in their guard caps: settled proud (lf 99 is past every turn)
  else line(99, P, 0, 0, ['smug', 'neutral', 'happy', 'neutral', 'smug']);
  P.push({who: CLERK, p: CLERK_P, act: 'idle', expr: 'worried', sweat: true, gaze: head(L[0], 1.4)});
}

function twist(lf: number, P: PersonP[]) {   // the drawer holds twice the cash; now the owner knows how much was missing
  const and = w('twist', 'and');
  P.push({who: OWNER, p: OWNER_REG, ...seq(lf, [[0, 'present', 'happy'], [w('twist', 'twice'), 'proud', 'grin'], [and, 'cross', 'smirk'], [w('twist', 'exactly'), 'cross', 'angry']]),
    gaze: lf < and ? DRAWER_G : head(CLERK_TW)});
  P.push({who: CLERK, p: CLERK_TW, ...seq(lf, [[0, 'idle', 'worried'], [w('twist', 'owner'), 'idle', 'shock']]), sweat: lf >= w('twist', 'owner'), gaze: lf < and ? DRAWER_G : head(OWNER_REG)});
}

const BEATS: Record<string, (lf: number, P: PersonP[]) => void> = {hook, react, sell, pocket, tries, guard, mirror, sign: signBeat, fake, grandma, stare, ring, reveal, twist};

export function stage(f: number): Stage {
  const s = shotAt(f), P: PersonP[] = [], Mt: MeterP[] = [];
  BEATS[s.name](s.lf, P);
  autoGaze(P, Mt);
  return {people: P, carts: [], extra: [], cars: [], meters: Mt, things: {}, clock: 10 + f / 30 / 120, nStoryCars: 0};
}
