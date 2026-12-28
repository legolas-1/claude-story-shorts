// TEMPLATE light story (LIGHT v10, kit-docs 19). Write the colour script first, one light per story beat, and change it on
// the turns: the reference Shorts moves from day to dusk to a lamp-lit room to night as the story turns. The SCRIPT gate
// (./ricks check) fails until the light changes temperature at least twice (warm sun or lamp, neutral day, cool night).
//
// COLOUR SCRIPT (fill in, one line per beat):
//   0.0  day       the set-up
//   ...  golden    the first turn (warm, long shadows)
//   ...  lamp      a lamp-lit room (INTERIOR_AT below)
//   ...  night     the low point (MOOD = 1)
import type {Tod} from '../../engine/look/look';

/** The reference Shorts look (kit-docs 45; src/engine/look/sz.ts), on for every new video: 18-frame whips that may hide
 *  a change of place (Setup.jump), a punch-in instead of a camera kick (Setup.punch), arms and legs with elbows and
 *  knees, lit puffs, and in the Blender set render (./ricks render with a blender_set.json) true motion blur, deep
 *  sky-coloured shade, distance haze, the sharpen and the 1-2 word captions. `./ricks`, render.sh and the Blender set
 *  kit read this very line, so keep it as it is; `false` (or SZ=0 before a command) renders the older look.
 *  This file must not import src/engine/look/sz.ts. */
export const SZ = true;

/** [start seconds, 'day' | 'golden' | 'workshop' | 'indoor']: the light changes on a cut. */
export const TOD: [number, Tod][] = [[0, 'day']];

type V3 = [number, number, number];
type Interior = {shots: string[]; centre: [number, number]; pool: V3; lamp: V3; lampPt: V3; cool: V3; warm: V3; lampGain?: number; fillGain?: number};
/** the old single lamp-lit interior (listed by shot name); INTERIOR_AT below replaces it for v10 stories */
export const INTERIOR: Interior = {shots: [], centre: [0, 0], pool: [0, 0, 0], lamp: [0, 2.3, 0], lampPt: [0, 2.25, 0], cool: [0, 2.2, 0], warm: [0, 2.7, 0]};

/** LIGHT v10: the lamp rig for the room on screen at frame f, or null outside lamp-lit rooms. A warm spot lamp over the
 *  speaker (pool of light, falloff into darker corners), a cool fill from the window side, lamp and fill strength per room.
 *  Example (18_chandigarh): look up the place at f, return null for daylight places, else place the rig around the
 *  place's centre [x, z]:
 *    return {shots: [], centre: [x, z], pool: [x, 0, z + 0.2], lamp: [x + 0.5, 2.5, z + 1.3], lampPt: [x, 2.3, z + 0.5],
 *            cool: [x + 2.6, 1.9, z + 2.4], warm: [x, 2.7, z], lampGain: 1, fillGain: 1};
 *  A dark room (deep red, wood) needs more lamp and fill (18's auction room: 3 and 5); a pale room less lamp (0.5). */
export const INTERIOR_AT = (_f: number): Interior | null => null;

/** night mood 0..1 (0 = none): blue light, blue fog, night grade. Use it for the low point of the story. */
export const MOOD = (_f: number) => 0;
