// 21 word cues (voice seconds) for every gag of the production table, read once: stage.ts, takes.ts, look.ts and
// set.tsx all time their changes from these, so a gag lands on its word everywhere at once.
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R, END_REAL} from './timeline';
export {R, END_REAL};
export const C = {
  drags: T('hook', 'drags'), cannon: T('hook', 'cannon'), buries: T('hook', 'buries'), down0: T('hook', 'down'),
  sailors: T('laugh', "sailor's"), howl: T('laugh', 'howl'), careful: T('laugh', 'Careful'), shoot: T('laugh', 'shoot'), worm: T('laugh', 'worm'),
  buries2: T('again', 'buries'), another: T('again', 'another'), four: T('again', 'four'), nose: T('again', 'nose'), all: T('again', 'all'), way: T('again', 'way'),
  now: T('mock', 'Now'), whole: T('mock', 'whole'), port: T('mock', 'port'), laugh: T('mock', 'laugh'), guns: T('mock', 'Guns'), genius: T('mock', 'Genius!'),
  polishes: T('worse', 'polishes'), captains: T('worse', 'captains'), throw: T('worse', 'throw'), apple: T('worse', 'apple'), him: T('worse', 'him'),
  then: T('storm', 'Then'), storm: T('storm', 'storm'), hits: T('storm', 'hits'), waves: T('storm', 'Waves'), slam: T('storm', 'slam'), dock: T('storm', 'dock'),
  crack: T('fake', 'Crack!'), posts: T('fake', 'posts'), tear: T('fake', 'tear'), out: T('fake', 'out'), drift: T('fake', 'drift'), away: T('fake', 'away'),
  one: T('hold', 'One'), throws: T('hold', 'throws'), over: T('hold', 'over'), snaps: T('hold', 'snaps'), tight: T('hold', 'tight'), stops: T('hold', 'stops'), dead: T('hold', 'dead'),
  upside: T('hold', 'upside'), see: T('turn', 'see'), half: T('turn', 'half'), iron: T('turn', 'iron'), holds: T('turn', 'holds'), rock: T('turn', 'rock'),
  morning: T('karma', 'morning'), every: T('karma', 'every'), laughed: T('karma', 'laughed'), tying: T('karma', 'tying'), kcannons: T('karma', 'cannons'),
  ports: T('twist', 'ports'), out2: T('twist', 'out'), foundries: T('twist', 'foundries'), cast: T('twist', 'cast'), newPosts: T('twist', 'posts'), shaped: T('twist', 'shaped'),
  today: T('loop', 'today'), lguns: T('loop', 'Guns'), dock2: T('loop', 'dock'), look: T('loop', 'look'), down1: T('loop', 'down', 1), down2: T('loop', 'down', 2),
};
/** 0..1 as t goes from a to b */
export const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export const sm = (u: number) => u * u * (3 - 2 * u);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const lerp3 = (a: [number, number, number], b: [number, number, number], k: number): [number, number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
/** the storm stretch (V6): from the flight to the keeper until the sun breaks through on "see" */
export const STORM_IN: [number, number] = [C.then - 0.2, C.then + 0.25];
export const STORM_OUT: [number, number] = [C.see - 0.22, C.see - 0.02];   // inside the whip to the cheer, so no shot turns from night to day
export const stormAt = (t: number) => sm(seg(t, STORM_IN[0], STORM_IN[1])) * (1 - sm(seg(t, STORM_OUT[0], STORM_OUT[1])));
/** the foundry insert (twist, "cast"): from the hard cut on "cast" to the hard cut on "posts" */
export const inFoundry = (t: number) => t >= C.cast && t < C.newPosts;
/** the match cut on "today": the modern dock from here */
export const isModern = (t: number) => t >= C.today;
/** the camera's position at a time, registered by takes.ts (so stage.ts can keep walkers off the lens without
 *  importing takes.ts, which imports stage.ts) */
export const CAMREF: {at: null | ((rt: number) => [number, number, number])} = {at: null};
