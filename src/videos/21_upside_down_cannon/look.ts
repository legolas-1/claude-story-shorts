// 21 light (rules V6, V12, S20): one low sun 20-30 degrees up, side-lit. COLOUR SCRIPT:
//    0.0   day       bright low side sun (the aerial takes it a little from the land side so the roofs are not flat)
//   16.4   golden    sunrise for "worse": warm, low, from the sea side
//   20.4   storm     dark cool storm (MOOD, EV down, slate fog) lit by the lighthouse lamp, lanterns and lightning
//   34.3   day       the sun breaks through on "see" (the storm ramps out over 0.7 s)
//   38.7   golden    golden morning for karma
//   43.0   day       bright day for the twist and the loop; the foundry insert is a warm workshop
import type {Tod} from '../../engine/look/look';
import {C, R, seg, stormAt, inFoundry} from './cues';

/** [start seconds, tod]: golden for the sunrise and karma, the workshop light for the foundry insert */
export const TOD: [number, Tod][] = [[0, 'day'], [R.worse, 'golden'], [C.then, 'day'], [R.karma, 'golden'], [R.twist + 0.15, 'day'], [C.cast, 'workshop'], [C.newPosts, 'day']];

type V3 = [number, number, number];
type Interior = {shots: string[]; centre: [number, number]; pool: V3; lamp: V3; lampPt: V3; cool: V3; warm: V3; lampGain?: number; fillGain?: number};
export const INTERIOR: Interior = {shots: [], centre: [0, 0], pool: [0, 0, 0], lamp: [0, 2.3, 0], lampPt: [0, 2.25, 0], cool: [0, 2.2, 0], warm: [0, 2.7, 0]};
export const INTERIOR_AT = (_f: number): Interior | null => null;
/** the storm stretch is dark and cool (V6) */
export const MOOD = (f: number) => 0.42 * stormAt(f / 30);
/** engine opt-in (chars_card/card.tsx): NaN-safe card shaders; a NaN pixel flashed a black rectangle over a card for one frame */
export const CARD_NAN_SAFE = true;
/** the haze: pushed back so the port stays clear; the storm closes in, dark slate; warm at sunrise and karma; the
 *  foundry's smoky dark */
export const FOG_AT = (f: number) => {
  const t = f / 30, s = stormAt(t);
  if (inFoundry(t)) return {color: '#2a1a12', near: 4, far: 26};
  const golden = (t >= R.worse && t < C.then) || (t >= R.karma && t < R.twist + 0.15);
  const base = golden ? {color: '#f5d9b8', near: 80, far: 340} : {color: '#c3d6ec', near: 70, far: 300};
  if (s <= 0) return base;
  const mixC = (a: string, b: string, k: number) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = (sh: number) => Math.round(((pa >> sh) & 255) * (1 - k) + ((pb >> sh) & 255) * k); return '#' + [16, 8, 0].map((sh) => ch(sh).toString(16).padStart(2, '0')).join(''); };
  return {color: mixC(base.color, '#2a3442', s), near: base.near + (25 - base.near) * s, far: base.far + (220 - base.far) * s};
};
/** the storm takes more than half the light; the foundry is a dark room lit by its iron */
export const EV_AT = (f: number) => { const t = f / 30; if (inFoundry(t)) return 0.55;
  const bino = seg(t, C.hits - 0.05, C.hits + 0.1) * (1 - seg(t, C.waves - 0.25, C.waves - 0.1));   // the binocular view is opened up so the wall reads
  const slam = (t >= C.slam - 0.3 && t < R.fake) || (t >= C.drift - 0.9 && t < R.hold) ? (t >= C.drift - 0.9 ? 0.27 : 0.2) : 0;   // the slam and the drift are opened up so the hulls read
  return 1 - (0.4 - slam) * stormAt(t) + 1.7 * bino; };
/** the sun's direction (offset from the target): 27 degrees up from the east and a little out to sea (Fable's frame 0
 *  sun); the aerial opening takes it a little from the land side; lower and more from the sea at sunrise; karma's
 *  golden morning from the east over the town side so the faces on the row are lit from the camera's side */
export const SUN_OFF = (f: number): [number, number, number] => {
  const t = f / 30;
  if (t < C.buries) { const k = 0.6 * (1 - seg(t, 0.9, C.buries)); return [10, 5.2, -2 + 5 * k]; }
  if (t >= R.worse && t < C.then) return [10, 4.0, -4.5];
  if (t >= R.karma && t < R.twist) return [10, 4.4, 2.5];
  return [10, 5.2, -2];
};
