// 23 (full video): the seaside town's walkable ground for the checkers (gates.ts FLOOR_AT, check_framing.ts GROUND_AT):
// the shingle sloping into the sea (shore.tsx groundY), the promenade at PROM_Y landward of the beach wall, and the low
// shelf at the cliff foot with its bank (world.ts bedAt). People on the car's or the steamer's decks carry `ride`.
import {PROM_Y, BEACH_Z1, CLIFF_X, CLIFF_Z} from '../../engine/kits/seaside/shore';
import {levelAt, bedAt} from './world';
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [];
export const LOGIC_SOLIDS: Box[] = [];
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [
  {key: 'oldman', kind: 'BOUNCE', why: 'kept as published: the final video was rendered through the Blender set route with this in it; a new video must pass this gate'},
  {key: 'camera', kind: 'NOKICK', why: 'kept as published: the final video was rendered through the Blender set route with this in it; a new video must pass this gate'},
];
const onShelf = (x: number, z: number) => x > CLIFF_X && z < CLIFF_Z;
/** where a person stands: the shelf under the cliffs, the promenade from the beach wall inland, else the beach */
export const FLOOR_AT = (x: number, z: number, _f: number): number =>
  (z >= BEACH_Z1 && !onShelf(x, z) ? PROM_Y : bedAt(x, z));
/** the lowest a lens may go: the ground, or the sea's surface where it is under water */
export const GROUND_AT = (x: number, z: number, f: number): number =>
  (z >= BEACH_Z1 && !onShelf(x, z) ? PROM_Y : Math.max(bedAt(x, z), levelAt(f)));
