// 21 card cast (CARD v15): one look per person. Rule V13 (2026-12-14): simple bright colours, a different dress per role,
// the hero's cap bright red; darker only where a costume needs it (a military uniform would be dark khaki).
import type {CardLook} from '../../engine/chars_card/card';
export const CAST: Record<string, CardLook> = {
  hero: {name: 'hero', coat: '#36a852', trim: '#24803a', pants: '#2f5fb0', hat: 'beanie', hatCol: '#e3242b', costume: ['patch', 'rope', 'belt', 'pockets'], boots: '#3a2418'},
  captain: {name: 'captain', coat: '#2b56c4', trim: '#f2b632', pants: '#1f3a8a', hat: 'captain', hatCol: '#2b56c4', hatCol2: '#ffffff', costume: ['collar', 'lapels', 'buttons', 'braid', 'belt', 'pockets'], moustache: '#3a2a1e', fat: 1.12},
  young: {name: 'young', coat: '#ffffff', trim: '#2f86f2', pants: '#2f5fb0', hat: 'sailor', costume: ['stripes'], scale: 0.95},
  sailorA: {name: 'sailorA', coat: '#ffffff', trim: '#ec3434', pants: '#3a4a6a', hat: 'sailor', costume: ['stripes']},
  sailorB: {name: 'sailorB', coat: '#3aa6f2', trim: '#ffd21f', pants: '#2a3f7a', hat: 'sailor', costume: ['scarf'], moustache: '#3a2a1e'},
  keeper: {name: 'keeper', coat: '#ffd21f', trim: '#c89a10', pants: '#2f5fb0', hat: 'souwester', hatCol: '#ffd21f', costume: ['collar', 'buttons', 'belt', 'pockets'], moustache: '#ffffff', fat: 1.08},
  baker: {name: 'baker', coat: '#ffffff', trim: '#ff8fb0', pants: '#4a7ad8', hat: 'toque', costume: ['apron', 'buttons'], fat: 1.18, moustache: '#3a2a1e'},
  fishwife: {name: 'fishwife', coat: '#ff7a24', trim: '#ffffff', hat: 'scarf', hatCol: '#e8336a', costume: ['apron']},
  kid: {name: 'kid', coat: '#ffc61a', pants: '#2f6fe0', hat: 'flatcap', hatCol: '#8a4a2a', scale: 0.72, costume: ['buttons']},
  dockerA: {name: 'dockerA', coat: '#3f86e0', trim: '#a8622e', pants: '#3a3a52', hat: 'flatcap', hatCol: '#6a6a78', costume: ['vest', 'pockets'], fat: 1.1},
  dockerB: {name: 'dockerB', coat: '#2fb38a', trim: '#e3242b', pants: '#2a2a40', hat: 'flatcap', hatCol: '#a8622e', costume: ['scarf']},
};
/** kept for the cap row of the test video: the hero in his bright red cap */
export const HERO_CAPS: CardLook[] = [CAST.hero];

// ---- video 21 additions (the real video): the other captains who laughed (V8: the same peaked cap, other coats), the
// captain red-faced at karma, the foundryman, and people of today for the match cut (no period hats)
const captainAs = (name: string, coat: string, trim: string, extra: Partial<CardLook> = {}): CardLook =>
  ({...CAST.captain, name, coat, trim, hatCol: coat, moustache: undefined, fat: 1.04, ...extra});
export const CAPTAINS: CardLook[] = [
  captainAs('captain2', '#c8382e', '#ffd21f', {beard: '#5a3a22'}),
  captainAs('captain3', '#2f9a5a', '#ffffff'),
  captainAs('captain4', '#7a4ab8', '#f2b632', {moustache: '#2a2024', fat: 1.15}),
];
/** the captain from the rail at karma: his face red with shame */
export const CAPTAIN_RED: CardLook = {...CAST.captain, name: 'captainRed', skin: '#ff8f84'};
export const FOUNDRYMAN: CardLook = {name: 'foundryman', coat: '#8a5a34', trim: '#3a2418', pants: '#3a3a52', hat: 'flatcap', hatCol: '#3a3a40', costume: ['apron', 'belt'], moustache: '#2a1f1a', fat: 1.12};
export const MODERN: CardLook[] = [
  {name: 'modern1', coat: '#ff6fa8', trim: '#ffffff', pants: '#2f5fb0', hat: 'none', hair: '#3a2a1e', costume: ['pockets']},
  {name: 'modern2', coat: '#ffd21f', trim: '#2f86f2', pants: '#2a2a40', hat: 'none', hair: '#e0a040', costume: ['collar']},
  {name: 'modern3', coat: '#2fb3a8', trim: '#ffffff', pants: '#4a4a5a', hat: 'none', hair: '#1e1612', costume: ['buttons'], scale: 0.8},
  {name: 'modern4', coat: '#5a6ae0', trim: '#ff8f3a', pants: '#2a3f7a', hat: 'none', hair: '#6a4a2a', costume: ['scarf'], fat: 1.1},
];
