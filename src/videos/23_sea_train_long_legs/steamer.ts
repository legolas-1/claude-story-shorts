// 23 the paddle steamer: its model, size and own frame. ONE place for the numbers both renderers read: set.tsx draws it
// for the stills and the gates, blendertake.ts hands it to sets/23_sea_train_long_legs/set.py as a mover.
export type V3 = [number, number, number];
/** the Meshy paddle steamer (public/models/<file>.glb): 1.905 units long, 1.03 wide over the paddle boxes, 1.111 high,
 *  its lowest point (the wheels' bottom) at height 0, its BOW toward the model's -x, the funnel amidships */
export const STEAMER_FILE = 'meshy/23_sea_train_long_legs/steamer';
/** false = the file is missing: set.tsx draws the plain stand-in and does not ask the loader for the model (a missing
 *  GLB stops the whole render). set.py looks for the file itself. */
export const STEAMER_READY = true;
/** THE length scale: metres per model unit. 7.9 makes her 15 m long and 8.8 m to the mast's top */
export const STEAMER_SCALE = 7.9;
/** THE waterline: the top of the red band on the hull, model units above the lowest point (1.1 m at the scale above) */
export const STEAMER_WATERLINE = 0.14;
/** metres of hull under the sea while she floats */
export const STEAMER_DRAFT = STEAMER_WATERLINE * STEAMER_SCALE;
/** the depth the story paints on her side (NEEDS 6 FT). In shallower water she begins to drag and slow (world.ts); her
 *  keel really touches the sand at STEAMER_DRAFT, so she still floats at 5 ft and ploughs the sand at 2 ft */
export const STEAMER_NEEDS = 1.83;
/** her sizes in metres: overall length, half beam of the hull and over the paddle boxes, the main deck and the low
 *  bulwark round it, the bridge deck between the paddle boxes, the funnel's top */
export const STEAMER = {len: 15.0, hullHalf: 2.4, boxHalf: 4.07, deck: 2.57, bulwark: 3.0, bridge: 4.2, funnelTop: 8.7} as const;
/** clear standing places on the open foredeck and the bridge, in her own frame [ahead, up, side] */
export const FOREDECK: V3 = [4.6, STEAMER.deck, 0.9], BRIDGE: V3 = [-2.0, STEAMER.bridge, 1.0], FUNNEL: V3 = [0, STEAMER.funnelTop, 0];
/** the stand-in used while the file is missing: hull 14 x 3.2 x 4 m, funnel 4 m (set.py builds the same two solids) */
export const STEAMER_BOX: number[] = [14, 4, 3.2, 0.5, 4];
