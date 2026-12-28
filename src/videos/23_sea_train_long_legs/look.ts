// 23 light, story 3 ("train on stilts"). COLOUR SCRIPT: every part a bright day with the sun up, except one cool stretch.
//   hook, stake, rival, calm   day     the blue morning on the beach, the sun behind the beach lens and high
//   storm                      cool    a black squall under a low cold sun, slate sea
//   wreck                      cool    the clear blue dawn after it, the car on its side in the surf
//   rebuild                    golden  warm evening gold: he is building again
//   race .. truck              day     race day, a high bright afternoon (its sun stands out to sea on the west side,
//                                      because the cliffs would shade the whole shelf under the beach's landward sun)
//   (wade, ebb                         not used since voice take 5: the tide falls in 'stick', by day)
//   payoff                     golden  the tide has gone out: low gold sun over the bare sand
//   law, end                   day     the next morning
import type {Tod} from '../../engine/look/look';
import {SHOT_START} from './timeline';
import {T} from '../../engine/core/clock';
/** the look switch (kit-docs 45): this video was made with it on. A story's look.ts never imports engine/look/sz
 *  (sz reads this file, so that would be a circular import); it uses its own constant. */
export const SZ = true;
const SZ_ON = SZ;

type V3 = [number, number, number];
/** a direction th degrees right of straight out to sea (-z), el degrees up */
const dir = (th: number, el: number): V3 => { const a = th * Math.PI / 180, e = el * Math.PI / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; };
/** the low morning sun over the sea on the pier's side */
export const MORNING = dir(-43, 10);
// (stills review) the squall's cold sun at el 4, just under the cloud bank's edge
const SQUALL = dir(-10, 4), DAWN = dir(-58, 5), EVENING = dir(13, 11), AFTERNOON = dir(-60, 36);
// (real pictures) on the shelf the low suns out to sea threw the steamer's long shadow at the lens: the ground
// under the people was near black. There the sun stands along the coast in the west, higher: shadows fall sideways.
const EVENING_SIDE = dir(-80, 26), DAY_SIDE = dir(-80, 38);
/** the place-and-time of the story at real frame f. One continuous seaside town; a new part is a new moment, place or light:
 *  hook (the builder tightens a nut, the car rolls into the sea), stake (the ticket booth), rival (the captain and his
 *  steamer), calm (the builder says nothing), storm (the squall knocks the car over), wreck (dawn, the lifebelt),
 *  rebuild (longer legs), race (the start line), mile1 .. mile3 (the counted test), stick (the tide falls, the steamer
 *  runs aground), hull (the steamer's keel on the sand), truck (the car's wheels on the rail); wade and ebb are not used,
 *  payoff (the car passes the stuck steamer), law (the notice), end (the captain at the car's wheel) */
export type Part = 'hook' | 'stake' | 'rival' | 'calm' | 'storm' | 'wreck' | 'rebuild' | 'race' | 'mile1' | 'mile2' | 'mile3' | 'stick'
  | 'wade' | 'hull' | 'truck' | 'ebb' | 'payoff' | 'law' | 'end';
const S = (n: string) => SHOT_START[n] / 30;
/** n frames before a word: the picture changes in the breath before the phrase, never inside it */
const before = (t: number, n: number) => (Math.round(t * 30) - n) / 30;
/** each part's first second (a whole frame; the camera's joins land on it, beats/cam.ts opens) */
export const PART_START: [Part, number][] = [['hook', 0], ['stake', S('stake')], ['rival', S('rival')], ['calm', S('storm')],
  ['storm', before(T('storm', 'Six'), 2)], ['wreck', before(T('storm', 'and'), 2)], ['rebuild', S('rebuild')], ['race', S('race')],
  ['mile1', before(T('race', 'Mile', 1), 4)], ['mile2', before(T('race', 'Mile', 2), 4)], ['mile3', before(T('race', 'Mile', 3), 4)], ['stick', S('stick')],
  // (stick and turn builder, voice take 5) the wading aside is cut and the tide falls inside 'stick' now: 'wade' and 'ebb'
  // start nowhere (no frame is in them); 'hull' opens the turn beat, 'truck' comes in the breath before "A train" (its
  // whip is over when "train" is said)
  ['hull', S('turn')], ['truck', before(T('turn', 'train'), 11)],
  ['payoff', S('payoff')], ['law', S('karma')], ['end', before(T('karma', 'and', 3), 2)]];
export const partAt = (f: number): Part => { let p: Part = 'hook'; for (const [n, s] of PART_START) if (f >= s * 30 - 1e-6) p = n; return p; };
/** the light of a part: the kit's sky and squall, the sun, the haze, exposure and the cool grade */
type Fog = {color: string; near: number; far: number};
type Light = {sky: 'day' | 'golden' | 'dusk'; storm: number; sun: V3; fog: Fog; ev?: number; mood?: number; place: string};
const WARM: Fog = {color: '#f6e4c8', near: 70, far: 420}, CLEAR: Fog = {color: '#cfe6f7', near: 80, far: 460}, GOLD: Fog = {color: '#f8d9a8', near: 60, far: 400};
const MORN: Light = {sky: 'day', storm: 0, sun: MORNING, fog: WARM, place: 'morning'};
// (look/sz) the beach's sun stands BEHIND the beach camera and high (158 degrees right of straight out to sea, 35 up), so
// the car's seen walls, the people and the sand are lit. Its own place in sets/.../places.json keys the same sun.
export const MORNING_SZ = dir(158, 35);
const MORN_SZ: Light = {sky: 'day', storm: 0, sun: MORNING_SZ, fog: WARM, place: 'morning_sz'};
const EVE: Light = {sky: 'golden', storm: 0, sun: EVENING, fog: GOLD, place: 'gold'};
// (stills review, B12) a visibly cooler dawn than the morning: blue haze and a touch of the cool grade
// (stills review 04:38, f565) the cool grade 0.06 -> 0.14 and a bluer haze: at 0.06 it read as the sunny morning
// (stills 12:24, f565) mood 0.34, ev 0.9, a lower sun: at 0.24 the wreck still read as the sunny morning
const DAWNL: Light = {sky: 'day', storm: 0, sun: DAWN, fog: {color: '#8fb2e2', near: 30, far: 300}, ev: 0.86, mood: 0.46, place: 'dawn'};
const SQUALLL: Light = {sky: 'dusk', storm: 1, sun: SQUALL, fog: {color: '#7d92aa', near: 20, far: 200}, ev: 0.72, mood: 0.3, place: 'squall'};
const NOON: Light = {sky: 'day', storm: 0, sun: AFTERNOON, fog: CLEAR, place: 'afternoon'};
const EVE_SIDE: Light = {sky: 'golden', storm: 0, sun: EVENING_SIDE, fog: GOLD, place: 'gold_side'};
const DAY_SIDE_L: Light = {sky: 'day', storm: 0, sun: DAY_SIDE, fog: CLEAR, place: 'day_side'};
const BEACH: Light = SZ_ON ? MORN_SZ : MORN;
export const LIGHT: Record<Part, Light> = {
  hook: BEACH, stake: BEACH, rival: BEACH, calm: BEACH, storm: SQUALLL, wreck: DAWNL, rebuild: EVE,
  race: NOON, mile1: NOON, mile2: NOON, mile3: NOON, stick: NOON, wade: BEACH, hull: DAY_SIDE_L, truck: DAY_SIDE_L,
  ebb: EVE_SIDE, payoff: EVE_SIDE, law: DAY_SIDE_L, end: DAY_SIDE_L,
};
export const lightAt = (f: number): Light => LIGHT[partAt(f)];
/** [start seconds, tod]: read off the parts, one entry wherever the sky's colour changes */
export const TOD: [number, Tod][] = PART_START.map(([n, t]): [number, Tod] => [t, LIGHT[n].sky === 'golden' ? 'golden' : 'day'])
  .filter(([, tod], i, all) => i === 0 || all[i - 1][1] !== tod);
/** each part's subject (the shadow box follows it) and a point on the lens side (the faces' fill comes from there).
 *  The mile parts and the shelf parts sit where layout's car and steamer are in that part. */
const PART: Record<Part, {at: V3; lens: V3; fill: number}> = {
  hook: {at: [3, 1.6, -1], lens: [9, 4.5, 6], fill: 2.0},
  stake: {at: [8, 1.6, 0], lens: [12, 4.5, 7], fill: 1.8},
  rival: {at: [7, 1.6, 2], lens: [12, 4.5, 9], fill: 1.6},
  calm: {at: [5, 1.6, -3], lens: [10, 4.5, 4], fill: 1.8},
  storm: {at: [-1, 1.6, 0], lens: [-3, 4.5, 12], fill: 1.4},
  wreck: {at: [-2, 1.6, 0], lens: [1, 4.5, 9], fill: 1.8},
  rebuild: {at: [3, 0, -7], lens: [10, 4, 1], fill: 1.6},
  race: {at: [0, 1, -15], lens: [6, 6, 2], fill: 1.4},
  mile1: {at: [38, 0, -16], lens: [38, 5, 0], fill: 1.2},
  mile2: {at: [64, 0, -16], lens: [64, 5, -2], fill: 1.0},
  mile3: {at: [74, 0, -16], lens: [74, 5, -2], fill: 1.0},
  stick: {at: [82, 0, -18], lens: [86, 4, -8], fill: 1.0},
  wade: {at: [12, 0, -10], lens: [15, 4, -2], fill: 1.8},
  hull: {at: [82, 0, -18], lens: [84, 3, -6], fill: 1.0},
  truck: {at: [76, 0, -12], lens: [92, 3, -9], fill: 1.0},
  ebb: {at: [80, 0, -16], lens: [84, 6, 0], fill: 1.4},
  payoff: {at: [83, 1, -16], lens: [88, 6, -2], fill: 1.6},
  law: {at: [86, 0, -11], lens: [87, 3, -2], fill: 1.4},
  end: {at: [91, 6, -12.7], lens: [98, 8, -8], fill: 1.6},
};
export const partOf = (f: number) => PART[partAt(f)];

type Interior = {shots: string[]; centre: [number, number]; pool: V3; lamp: V3; lampPt: V3; cool: V3; warm: V3; lampGain?: number; fillGain?: number};
export const INTERIOR: Interior = {shots: [], centre: [0, 0], pool: [0, 0, 0], lamp: [0, 2.3, 0], lampPt: [0, 2.25, 0], cool: [0, 2.2, 0], warm: [0, 2.7, 0]};
/** outdoors all through: no lamp-lit room */
export const INTERIOR_AT = (_f: number): Interior | null => null;
/** never night: a touch of the cool grade in the squall only */
export const MOOD = (f: number) => lightAt(f).mood ?? 0;
export const FOG_AT = (f: number) => lightAt(f).fog;
export const EV_AT = (f: number) => lightAt(f).ev ?? 1;
/** the sun (offset toward it) */
export const SUN_OFF = (f: number): V3 => { const s = lightAt(f).sun; return [s[0] * 12, s[1] * 12, s[2] * 12]; };
/** the shadow box follows the part's subject */
export const SUN_AT = (f: number): [number, number] => { const p = partOf(f); return [p.at[0], p.at[2]]; };
/** the people's own face light comes from the lens side, so faces stay bright while the sun is in the picture */
// (the reference Shorts study, change 5) with the switch on the faces and the cloth are keyed from the real sun's side, so the
// people's shade side agrees with the set's shadows
export const FACE_SUN_OFF = (f: number): V3 => { if (SZ_ON) return SUN_OFF(f); const p = partOf(f); return [p.lens[0] - p.at[0] + 2, 6, p.lens[2] - p.at[2]]; };
export const SHADOW_RADIUS = 4;
export const LAMP_GLOWS = false;
/** the Blender library pieces (benches, stalls, crates, barrels, rope, the cafe table, the teacups) */
export const BLENDER_LIB = true;
/** the approved cast's card shaders (the look sample's) */
export const CARD_NAN_SAFE = true;
export const CARD_BOLD = false;

// ---- the reference Shorts study, change 5 (the people's grade and colours); all of it off with the switch ----
/** GRADE v12 for the people layer: a white point, the grade adds no saturation (sat [0.80, 1.10, 0.85], vibrance 0.12) */
export const GRADE_V12 = SZ_ON;
/** the cast's cloth colours as the card paints them (the colour a look names -> the colour painted), so that after
 *  the layer's tone map and grade they show as the study asks: the inventor's cap #e85a1e in the sun (was #ff5800, a
 *  pure hue), the captain's dark navy about #1e2f5e on the side turned from the sun (was #000b37, near black), his
 *  trim, trousers and cap band beside it, and the yellow dress off the pure hue. Solved through the layer's own
 *  tone map, vibrance and grade (scratch model; to be confirmed on a still: out/TESTPLAN_B.md test 2). */
export const CARD_RECOLOUR: Record<string, string> | null = SZ_ON ? {
  '#ff7a1a': '#cd7049',   // the Huh cap
  '#1e2842': '#5d6790',   // the captain's coat
  '#192238': '#57607f',   // its trim
  '#27304a': '#61667e',   // his trousers
  '#27375c': '#626d91',   // his cap's band
  '#f4d24a': '#ecd06a',   // the yellow dress
} : null;
/** the card's ink (line, limbs, hands): a blue-violet black, so the darkest pixels sit a little blue (B - R +5..+15) */
export const CARD_INK: string | null = SZ_ON ? '#241a2c' : null;
/** the bright look's limits (B44) */
export const LIGHT_LIMITS = {bg: 0.62, busy: 0.05};

// ---- the Blender set (kit-docs 41) ----
/** the light places of sets/23_sea_train_long_legs/places.json: morning, squall, dawn, gold, afternoon and morning_sz
 *  (the beach by day with the reference Shorts switch on) */
export const PLACE_AT = (f: number) => lightAt(f).place;
// BLENDER_TAKE (the car and the moving Meshy models per frame for set.py) is in blendertake.ts: this file must not
// import the seaside kit's .tsx modules (they read the engine's look while it is still loading this file).
