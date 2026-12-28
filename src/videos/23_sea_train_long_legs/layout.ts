// 23 layout, story 3: where things stand in the seaside town (engine/kits/seaside), and the town's Meshy models as data
// for the Blender set (dump_take.ts carries this file's number and array exports to set.py as ctx.L). What MOVES is in
// world.ts, re-exported here. Only places that more than one beat uses live here; a beat's own places live in its file.
import {groundY, PROM_Y, CLIFF_X, SHELF_Y} from '../../engine/kits/seaside/shore';
import {seasideStatic, seasideBoards, type MeshyPlace} from '../../engine/kits/seaside/places';
import {SEASIDE_MODELS, realOf} from '../../engine/kits/seaside/meshy';
import {trainParts} from '../../engine/kits/seaside/train';
import {LEGS, LEGS2, type V3} from './world';
export * from './world';
export {STEAMER_BOX, STEAMER_FILE} from './steamer';

// ---- the people's shared places ----
/** the builder at the water's edge east of the car's legs, clear of the line from the beach lenses to the trucks */
export const HERO_SHORE: V3 = [5.2, 0, -4.4];
/** the captain on the shingle, 2.9 m from the opening's lens, left of the ticket booth as it sees them */
export const CAPT_L: V3 = [9.3, 0, 5.5];
/** the passengers on the car's upper deck (the car's own frame: x across, z along, the front at -z) */
export const RIDERS: [number, number][] = [[-0.7, -1.2], [0.6, 0.6], [0.8, -0.4]];
/** the cafe's tables (placements.ts) */
export const TABLE_P: V3 = [11.3, PROM_Y, 18.0];
export const CAFE_TABLES: V3[] = [[11.55, PROM_Y, 20.95], [10.25, PROM_Y, 20.75]];
/** a place given with y 0 set down on the beach's own ground (the shelf's people carry y SHELF_Y already) */
export const groundAt = (p: V3): V3 => [p[0], p[1] === 0 ? groundY(p[2]) : p[1], p[2]];

// ---- the Blender set (kit-docs 41): plain data the take carries to set.py ----
/** spare track sections stacked at the cliff foot by the coast line */
export const RAIL_STACK: MeshyPlace[] = ([[56.05, 0, 1.15, 0], [58.15, 0, 1.2, 0.03], [57.1, 1, 1.15, -0.08]] as const).map(([x, layer, z, turn], i) => ({
  id: `rail_stack_${i}`, file: (SEASIDE_MODELS.rail as {file: string}).file, hue: 0,
  p: [x, SHELF_Y - 0.27 + 0.6 * layer, z] as V3, rotY: Math.PI / 2 + turn, rot: [0, 0, 0] as V3, s: realOf('rail')}));
/** every Meshy model of the town that stands still, and the poster boards' lettering */
export const MESHY_STATIC = [...seasideStatic(), ...RAIL_STACK];
export const BOARDS = seasideBoards();
/** the car on its first legs and on the longer ones (set.py parks the one not in use) */
export const TRAIN_PARTS = [trainParts(LEGS), trainParts(LEGS2)];
/** set.py builds the old story's beach coach here; blendertake.ts parks it under the world on every frame */
export const COACH_HOME: V3 = [CLIFF_X + 17, SHELF_Y, -6];
