// "The Sign" has one place, the corner shop; the flashback beats (tries, guard, mirror) are graded faded sepia.
import {shotAt} from '../../engine/core/clock';
import {SHOP_X, ROOM_Z} from './layout';

/** the room centre [x, z] (always the shop) */
export const roomAt = (_f: number): [number, number] => [SHOP_X, ROOM_Z];
/** flashback beats: the owner's past tries */
const PAST = new Set(['tries', 'guard', 'mirror']);
export const isPast = (f: number) => PAST.has(shotAt(f).name);
