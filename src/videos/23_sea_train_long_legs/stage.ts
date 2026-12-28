// 23 staging: collects the beats. Each beat file (beats/<beat>.tsx) puts its own people; here only the choice of the beat,
// the town's state (seasideAt) and what the engine asks for. Do not stage anybody in this file.
import {TOTAL, shotAt} from '../../engine/core/clock';
import type {PersonP} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import type {Toon} from '../../engine/core/toon';
import type {SeasideState} from '../../engine/kits/seaside/town';
import {partAt, partOf, lightAt} from './look';
import {carAt, tideK} from './world';
import {BEATS, type BeatName} from './beats';
import type {Put} from './beats/kit';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number};
/** the card people take no TOONS (their faces change by their acts) */
export const TOONS: Toon[] = [];

/** the beat of frame f (timeline.ts SHOT_START names them) */
export const beatAt = (f: number) => BEATS[shotAt(f).name as BeatName];
export function stage(f: number): Stage {
  const people: PersonP[] = [], put: Put = (look, who, p, o) => { people.push({card: look, who, p, ...o} as unknown as PersonP); };
  beatAt(f).people(f, put);
  return {people, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 9, nStoryCars: 0};
}

/** the car at frame f as the seaside kit draws it (`rise` is the Blender twin's only) */
export const trainAt = (f: number) => { const {rise: _r, ...c} = carAt(f); return {...c, roll: (6.5 + c.z) * -1}; };
/** the town at frame f (set.tsx draws it): the tide, the light and the weather of each part, the car. No coach: it
 *  belonged to the old story. */
export function seasideAt(f: number): SeasideState {
  const p = partOf(f), L = lightAt(f);
  return {t: f / 30, tide: tideK(f), storm: L.storm, sky: L.sky, sun: L.sun, train: trainAt(f), coach: null, parasols: [], pipe: null,
    // see-through shallows on the beach; opaque on the coast line, where the seabed and rails read as a flat brown floor
    clearSea: !carAt(f).coast || partAt(f) === 'wade',
    fill: p.fill > 0 ? {from: p.lens, at: p.at, k: p.fill} : undefined};
}
