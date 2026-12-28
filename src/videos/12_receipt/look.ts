// "The Sign" light: daytime, one shop with a ceiling far behind the town; the sun's shadow box sits in the shop.
// FLASHBACK (engine hook): the owner's past tries play in faded sepia with a soft dark edge; colour returns on "So now".
import type {Tod} from '../../engine/look/look';
import {roomAt, isPast} from './place';
export const TOD: [number, Tod][] = [[0, 'day']];
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, 2.45, 0] as [number, number, number], lampPt: [0, 2.3, 0] as [number, number, number],
  cool: [0, 1.9, 0] as [number, number, number], warm: [0, 2.7, 0] as [number, number, number]};
/** night mood 0..1 (0 = none) */
export const MOOD = (_f: number) => 0;
/** shadow-box centre [x, z] for a frame */
export const SUN_AT = (f: number): [number, number] | null => { const r = roomAt(f); return [r[0], r[1] - 0.8]; };
/** flashback grade 0..1 per frame (each flashback beat is its own take, so the dissolve blends the grade in and out) */
export const FLASHBACK = (f: number) => (isPast(f) ? 1 : 0);
