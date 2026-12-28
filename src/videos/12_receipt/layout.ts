// Story layout for "The Sign That Turned Shoppers Into Spies": one corner shop, built from the engine room kit.
// The shop stands far behind the (unused) town, open towards +z like the Martian rooms: back wall at BACK, side walls
// at x +-ROOM_HW. Shelves of stock fill the back wall behind a long counter; the brass register sits on the counter's
// right half with the sign taped to its front; customers queue in front of the counter, left of the register.
// The door is in the right wall (owner leans there, the guard dozes by it), the round mirror hangs high in the right
// back corner, the owner's chalkboard hangs on the left wall behind the queue.
import type {V3} from '../../engine/core/clock';

/** cast: who plays whom */
export const OWNER = 'oldman', CLERK = 'goldman', GUARD = 'cop';
/** the clerk's act seed while he laughs: fixes the phase of his hop, so the camera kicks land on his landings */
export const CLERK_SEED = 0;
export const GRAN = 'grandma', KID = 'kid', RANCHER = 'rancher', SHOP1 = 'shopper', SHOP2 = 'shopper2';

/** the shop (room kit): 7.2 m wide, ceiling 3.2 m, back wall's inner face at BACK */
export const SHOP_X = 0, ROOM_Z = -40, BACK = ROOM_Z - 3.0;
export const ROOM_HW = 3.6, ROOM_D = 12, ROOM_H = 3.2;
export const LEFT = SHOP_X - ROOM_HW, RIGHT = SHOP_X + ROOM_HW;

/** the counter (floor point under its centre) and the register on it (counter-top point under the register's centre) */
export const COUNTER: V3 = [SHOP_X + 0.2, 0, ROOM_Z - 1.3];
export const COUNTER_W = 3.4, COUNTER_D = 0.62, COUNTER_H = 0.74;   // waist-high on the short-legged FACES rig (eyes at ~1.08 m); 0.95 hid the clerk behind the register
export const REG: V3 = [SHOP_X + 1.0, COUNTER_H, ROOM_Z - 1.45];
/** the sign taped flat on the register's front panel, above the keys and inside the panel's edges (2026-12-09: the
 *  v1 card stood out of the register and its words ran past it): centre and half size (camera prop) */
export const SIGN_P: V3 = [REG[0], REG[1] + 0.31, REG[2] + 0.08];
export const SIGN_HALF: V3 = [0.2, 0.07, 0.02];
/** the desk calendar on the counter left of the register (MON 21 all week, flips to FRI 25 in the twist) */
export const DESK_CAL: V3 = [REG[0] - 0.47, COUNTER_H, REG[2] + 0.06];
/** the "No. 1 SELLER" award over the right shelves (camera tilts up to it on "sells more than anyone in town") */
export const AWARD: V3 = [SHOP_X + 2.55, 2.6, ROOM_Z - 3.0 + 0.03];
export const AWARD_W = 0.56, AWARD_H = 0.5;
/** the drawer slides out towards the customers by DRAWER_OUT at most */
export const DRAWER_OUT = 0.24;

/** behind the counter: the clerk at the register, the shelves against the back wall */
export const CLERK_P: V3 = [REG[0] + 0.55, 0, ROOM_Z - 2.05];   // beside the register (its crank side), so it never hides his face
/** twist: the owner counts the drawer on the register's left, the clerk squeezed in on its right */
export const OWNER_REG: V3 = [REG[0] - 0.55, 0, ROOM_Z - 2.05];
export const CLERK_TW: V3 = [REG[0] + 0.62, 0, ROOM_Z - 2.05];
export const SHELF_X0 = SHOP_X - 1.5, SHELF_X1 = RIGHT - 0.15;
/** the soda crate right of the counter the clerk drops onto (seat top ~0.45) */
export const CRATE: V3 = [SHOP_X + 2.5, 0, ROOM_Z - 1.6];

/** the queue in front of the counter, left of the register (L[0] pays) */
export const L: V3[] = [[SHOP_X + 0.2, 0, ROOM_Z - 0.5], [SHOP_X - 0.55, 0, ROOM_Z - 0.45], [SHOP_X - 1.3, 0, ROOM_Z - 0.4], [SHOP_X - 2.05, 0, ROOM_Z - 0.35], [SHOP_X - 2.75, 0, ROOM_Z - 0.3]];
/** the owner: taping the sign (front of the counter), watching from the right, by the door, at the chalkboard */
export const OWNER_SIGN: V3 = [SHOP_X + 0.05, 0, ROOM_Z - 0.75];
export const OWNER_RIGHT: V3 = [SHOP_X + 2.25, 0, ROOM_Z - 0.6];
export const OWNER_DOOR: V3 = [RIGHT - 0.55, 0, ROOM_Z - 0.85];
export const OWNER_BOARD: V3 = [LEFT + 0.5, 0, ROOM_Z - 1.12];   // beside the board's left edge (the board faces +x)

/** the door in the right wall (floor point on the wall), the guard's stool beside it, the clock above it */
export const DOOR: V3 = [RIGHT, 0, ROOM_Z + 0.1];
export const GUARD_P: V3 = [RIGHT - 0.7, 0, ROOM_Z - 0.45];
export const CLOCK: V3 = [RIGHT, 2.62, ROOM_Z + 0.1];
/** the round convex mirror high in the right back corner (on the right wall, facing into the shop) */
export const MIRROR: V3 = [RIGHT - 0.02, 2.45, ROOM_Z - 2.35];
export const MIRROR_R = 0.36;
/** the owner's chalkboard on the left wall behind the queue: centre and size */
export const BOARD: V3 = [LEFT + 0.03, 1.72, ROOM_Z - 1.9];
export const BOARD_W = 1.3, BOARD_H = 0.92;
