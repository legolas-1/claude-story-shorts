// "The Sign That Turned Shoppers Into Spies" camera: keys name a subject + size + angle, the engine solves the framing.
// Always-moving camera (kit-docs/references/09_ALWAYS_MOVING_CAMERA.md, same CAMERA style as 05_martian): a key about
// every 1.5-2 s, travels that peak on the word, linear creep between keys, Dutch roll on reactions, sizes in and out.
// v2 (2026-12-09, kit-docs/references/11_MOTIVATED_CAMERA_AND_PROPS.md): every travel goes TO the thing the voice names
// on that word ("sells more than anyone" -> up to his award, "dollar" -> the bill in the hand, "opens the drawer" -> the
// drawer, "never rings it up" -> the register, "door" -> the door and its clock, "lunch" -> up to the clock, "Friday" ->
// the desk calendar); the camera never follows the clerk's hop (track 32), it kicks on his landings instead.
// Takes dissolve in over 6 frames; each picture of a dissolve keeps its own staging, so beat changes never pop.
import {K, type Take, type Kick, type Whip, type Flash, type Props, type CamStyle} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {bounceLandings} from '../../engine/chars/bounce';
import {SHOT_REAL as R} from './timeline';
import {REG, SIGN_P, SIGN_HALF, DRAWER_OUT, BOARD, BOARD_W, BOARD_H, MIRROR, MIRROR_R, CLOCK, CRATE, AWARD, AWARD_W, AWARD_H, DESK_CAL, DOOR, RIGHT, CLERK_SEED} from './layout';

/** a cut lands on the first staging frame of its beat (staging frames are rounded from the voice clock) */
const cut = (x: number) => Math.round(x * 30) / 30 - 1e-4;
const QUEUE = ['grandma', 'rancher', 'kid', 'shopper', 'shopper2'];
export const PROPS: Props = {
  sign: [SIGN_P, SIGN_HALF],
  register: [[REG[0], REG[1] + 0.3, REG[2]], [0.3, 0.32, 0.25]],
  drawer: [[REG[0], REG[1] + 0.08, REG[2] + DRAWER_OUT], [0.26, 0.1, 0.22]],
  flag: [[REG[0], REG[1] + 0.62, REG[2] - 0.06], [0.16, 0.08, 0.06]],
  board: [BOARD, [0.05, BOARD_H / 2 + 0.04, BOARD_W / 2 + 0.04]],
  mirror: [MIRROR, [0.2, MIRROR_R, MIRROR_R]],
  clock: [CLOCK, [0.05, 0.16, 0.16]],
  crate: [[CRATE[0], 0.3, CRATE[2]], [0.25, 0.3, 0.2]],
  award: [AWARD, [AWARD_W / 2 + 0.04, AWARD_H / 2 + 0.04, 0.03]],
  cal: [[DESK_CAL[0], DESK_CAL[1] + 0.1, DESK_CAL[2]], [0.09, 0.1, 0.06]],
  door: [[RIGHT - 0.03, 1.05, DOOR[2]], [0.05, 1.05, 0.5]],
};
/** v2 camera style: long travels peaking on the word, holds that keep creeping, takes that open moving, animated roll */
export const CAMERA: CamStyle = {creepCap: 0.4, arcDrift: 5, dur: 1.15, leadFrac: 0.47, holdEase: 'lin', settle: [0.14, 0.9], rollAnim: true, movePow: 1.0, settleEase: 'glide', dissolve: 6};
export const TAKES: Take[] = [
  {name: 'hook', why: 'the owner tapes the sign; push in on it on "No receipt"; out to the proud owner on "free"', keys: [
    K(cut(R.hook), ['oldman', 'prop:sign'], 'MS', 4, 6, 42, {smooth: 0, push: 1.07}),
    K(T('hook', 'No') - 0.05, 'prop:sign', 'MS', 26, 3, 40, {dur: 1.0, push: 1.06}),
    K(T('hook', 'free'), ['oldman', 'prop:sign'], 'MS', 6, 5, 42, {move: 'pullpush', dur: 0.9, roll: -6, roll1: -3, push: 1.05})]},
  {name: 'laugh', why: 'the clerk laughs at the register, the owner unamused in front of the counter', keys: [
    K(cut(R.react), ['goldman', 'oldman'], 'MS', 6, 14, 42, {smooth: 0, push: 1.07, roll: 6, roll1: 3, track: 32})]},
  {name: 'sit', why: 'he has to sit down: on the soda crate; in to him on "You\'re giving the store away"', keys: [
    K(cut(T('react', 'sit')), 'goldman', 'MS', -8, 8, 42, {smooth: 0, push: 1.06, track: 32}),
    K(T('react', "You're"), 'goldman', 'MCU', -16, 6, 40, {dur: 1.0, push: 1.06, track: 32})]},
  {name: 'sell', why: 'the best seller: up to his No. 1 award on "sells"; down to the short drawer; the customer; the dollar in his hand', keys: [
    K(cut(R.sell), 'goldman', 'MCU', 16, 4, 40, {smooth: 0, push: 1.07}),
    K(T('sell', 'sells') - 0.05, ['prop:award', 'goldman'], 'MS', 10, 2, 42, {dur: 1.1, push: 1.04}),
    K(T('sell', 'drawer'), ['prop:drawer', 'goldman'], 'MS', 10, 16, 42, {dur: 1.1, push: 1.06}),
    K(T('sell', 'customer'), ['rancher', 'goldman'], 'MS', 14, 9, 42, {dur: 1.0, push: 1.05}),
    K(T('sell', 'dollar') - 0.1, ['hand:rancher', 'rancher'], 'MS', 18, 8, 40, {dur: 0.8, push: 1.04})]},
  {name: 'smile', why: 'cut to his smile (the reaction: travelling there passed through the customer\'s face); down to the drawer he opens; up to the register that never rings; DING (NO SALE pops in this frame)', keys: [
    K(cut(T('sell', 'smiles')), 'goldman', 'MS', 12, 6, 40, {smooth: 0, push: 1.06}),
    K(T('sell', 'opens') - 0.05, ['prop:drawer', 'goldman'], 'MS', 14, 16, 40, {dur: 0.8, push: 1.05}),
    K(T('sell', 'never'), ['prop:register', 'goldman'], 'MS', 12, 6, 40, {dur: 0.9, push: 1.05})]},
  {name: 'pocket', why: 'cut down the counter aisle to his side on "in his pocket" (a shopper walks through that view until "goes"): the bill goes into his apron pocket (the v2 orbit there swung through the customer\'s face)', keys: [
    K(cut(T('pocket', 'in')), ['hand:goldman', 'goldman'], 'MS', -88, 12, 42, {smooth: 0, push: 1.06, arc: -8})]},
  {name: 'tries', why: 'flashback (sepia): the owner leans by the door, arms folded; across to the clerk ringing up perfectly; his fake smile', keys: [
    K(cut(R.tries), 'oldman', 'MS', -22, 6, 42, {smooth: 0, push: 1.07}),
    K(T('tries', 'Watching') - 0.05, ['oldman', 'prop:door', 'prop:clock'], 'MS', -30, 6, 46, {dur: 1.0, push: 1.04}),
    K(T('tries', 'That'), ['goldman', 'prop:register'], 'MS', 26, 8, 42, {dur: 1.1, push: 1.05}),
    K(T('tries', 'perfectly'), 'goldman', 'MCU', 2, 9, 40, {dur: 0.9, roll: 6, roll1: 3, push: 1.06})]},
  {name: 'guard', why: 'flashback: the guard on his stool; in as he nods off; up to the clock sweeping to twelve on "lunch"', keys: [
    K(cut(R.guard), 'cop', 'MS', -26, 6, 42, {smooth: 0, push: 1.06}),
    K(T('guard', 'Asleep') - 0.1, 'cop', 'MCU', -14, 8, 40, {dur: 0.6, push: 1.05}),
    K(T('guard', 'lunch') - 0.2, ['prop:clock', 'cop'], 'MS', -20, 0, 44, {dur: 0.7, push: 1.04})]},
  {name: 'mirror', why: 'flashback: the big round mirror high in the corner; then from the mirror\'s side the clerk winks up at it', keys: [
    K(cut(R.mirror), 'prop:mirror', 'MS', -55, -6, 40, {smooth: 0, push: 1.08}),
  ]},
  {name: 'wink', why: 'flashback: cut to the clerk from the mirror\'s side, winking up at it', keys: [
    K(cut(T('mirror', 'cashier')), 'goldman', 'MCU', 30, 10, 40, {smooth: 0, roll: 8, roll1: 4, push: 1.06})]},
  {name: 'sign', why: 'colour returns: the owner and the clerk at the counter; pull back wide on "one little sign" so the sign is tiny', keys: [
    K(cut(R.sign), ['oldman', 'goldman', 'prop:sign'], 'MS', 8, 6, 42, {smooth: 0, push: 1.05}),
    K(T('sign', 'one'), ['oldman', 'goldman', 'prop:register'], 'WS', -4, 12, 46, {move: 'pullpush', dur: 1.15, push: 1.03})]},
  {name: 'fake', why: 'the first customer pays without a glance at the sign; the second steps up, same; the clerk shrugs at the owner', keys: [
    K(cut(R.fake), ['shopper', 'shopper2', 'goldman', 'prop:sign'], 'MS', 10, 8, 42, {smooth: 0, push: 1.06}),
    K(T('fake', 'Neither'), ['shopper2', 'goldman'], 'MS', 12, 6, 42, {dur: 1.1, push: 1.05}),
  ]},
  {name: 'shrug', why: '"See?": cut to the clerk shrugging at the owner; in to him on "Nobody"', keys: [
    K(cut(T('fake', 'See')), ['goldman', 'oldman'], 'MS', 4, 9, 42, {smooth: 0, push: 1.05}),
    K(T('fake', 'Nobody'), 'goldman', 'MCU', -6, 10, 40, {dur: 0.9, roll: -5, roll1: -2, push: 1.06})]},
  {name: 'grandma', why: 'grandma peers at the sign; in to her palm-out "Young man"; whip to the clerk going pale on "receipt"', keys: [
    K(cut(R.grandma), ['grandma', 'prop:sign'], 'MS', -16, 4, 42, {smooth: 0, push: 1.07}),
    K(T('grandma', 'Young'), 'grandma', 'MCU', 14, 3, 40, {dur: 0.9, push: 1.05}),
    K(T('grandma', 'receipt'), 'goldman', 'MCU', -4, 9, 40, {move: 'whip', dur: 0.45, lead: 0.2, roll: 6, roll1: 3, push: 1.05})]},
  {name: 'stare', why: 'the whole queue turns to the register; down the line of open palms; the clerk sweating', keys: [
    K(cut(R.stare), ['grandma', 'kid', 'rancher'], 'MS', 18, 7, 44, {smooth: 0, push: 1.05}),
  ]},
  {name: 'line', why: 'a whole line of hands: down the queue from the register end; the clerk sweating on "paper"', keys: [
    K(cut(T('stare', 'whole')), ['grandma', 'rancher', 'kid'], 'MS', 55, 8, 55, {smooth: 0, push: 1.05}),
    K(T('stare', 'paper'), 'goldman', 'MCU', 12, 9, 40, {dur: 0.9, roll: 7, roll1: 3, push: 1.06})]},
  {name: 'ring', why: 'ring ring ring: the clerk at the register with kicks on each ring; the drawer slamming and the receipts curling; his sweat', keys: [
    K(cut(R.ring), ['goldman', 'prop:register'], 'MS', 14, 8, 42, {smooth: 0, roll: -8, roll1: -4, push: 1.07}),
    K(T('ring', 'He'), ['prop:register', 'goldman'], 'MS', -14, 16, 40, {dur: 0.9, roll: 4, roll1: 2, push: 1.06}),
    K(T('ring', 'every'), 'goldman', 'MCU', 4, 10, 40, {dur: 0.6, roll: 8, roll1: 5, push: 1.06})]},
  {name: 'reveal', why: 'real stores hang signs like this: close on the sign; out to the register and the queue on "reason"', keys: [
    K(cut(R.reveal), 'prop:sign', 'MS', 18, 4, 40, {smooth: 0, push: 1.08}),
    K(T('reveal', 'reason'), ['prop:register', 'grandma', 'rancher'], 'MS', 14, 6, 42, {dur: 1.0, push: 1.05})]},
  {name: 'board', why: 'the owner\'s chalkboard draws the cheat (dollar to pocket), crosses it out, then customer eye to receipt to drawer', keys: [
    K(cut(T('reveal', 'cashier')), ['prop:board', 'oldman'], 'MS', 80, 4, 50, {smooth: 0, push: 1.05}),
    K(T('reveal', 'sign'), 'prop:board', 'MS', 92, 3, 40, {dur: 1.15, push: 1.04})]},
  {name: 'caps', why: 'free security guards: guard caps drop onto the queue one by one', keys: [
    K(cut(T('reveal', 'free') - 0.27), ['grandma', 'kid', 'rancher'], 'MS', 16, 6, 42, {smooth: 0, push: 1.06}),
  ]},
  {name: 'guards', why: 'the whole queue in guard caps, down the line from the register end', keys: [
    K(cut(T('reveal', 'security')), QUEUE, 'MS', 34, 8, 62, {smooth: 0, push: 1.05})]},
  {name: 'twist', why: 'by Friday: the desk calendar flips to FRIDAY; down to the stuffed drawer on "drawer"; out as the owner turns to the clerk; the clerk\'s shock', keys: [
    K(cut(R.twist), ['prop:cal', 'oldman'], 'MS', -14, 10, 40, {smooth: 0, push: 1.06}),
    K(T('twist', 'drawer'), ['prop:drawer', 'oldman', 'goldman'], 'MS', 0, 22, 42, {dur: 0.9, push: 1.05}),
    K(T('twist', 'and'), ['oldman', 'goldman'], 'MS', 8, 14, 42, {dur: 0.8, push: 1.05}),
    K(T('twist', 'exactly'), 'goldman', 'MCU', 6, 9, 40, {move: 'dolly', dur: 0.8, roll: 6, roll1: 3, push: 1.06})]},
  {name: 'loop', why: 'cut back to the sign on "missing" (the end loops into the hook)', hard: true, keys: [
    K(cut(T('twist', 'missing') - 0.05), 'prop:sign', 'MS', -6, 3, 40, {smooth: 0, push: 1.1})]},
];
/** small kicks on the three rings, the DING, and every landing of the laughing clerk's hop (the camera does not follow the
 *  hop itself) */
const HOP: Kick[] = bounceLandings(CLERK_SEED, Math.ceil(R.react * 30) + 3, Math.round(T('react', "You're") * 30) + 4).map((f) => ({t: f / 30, a: 1.1, z: 0.008}));
export const KICKS: Kick[] = [...HOP,
  {t: T('ring', 'Ring'), a: 2.2, z: 0.02}, {t: T('ring', 'ring', 2), a: 2.2, z: 0.02}, {t: T('ring', 'ring', 3), a: 2.6, z: 0.025},
  {t: T('pocket', 'Ding'), a: 1.6, z: 0.015},
];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
