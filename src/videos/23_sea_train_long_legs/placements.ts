// The static set built in Blender AND drawn by three.js (kit-docs 41): the seaside town's Blender library pieces
// (benches, stalls, crates, barrels, rope; engine/kits/seaside/places.ts SEASIDE_LIB) and the promenade cafe's bistro
// table at the bet. set.tsx draws them with <KitPlacements items={PLACEMENTS} />; ./ricks blenderset take carries
// them to Blender (bsk/stage.py). The Meshy town and the moving pieces go in set.tsx and sets/<video>/set.py.
import type {Placement} from '../../engine/kits/blenderset/placements';
import {SEASIDE_LIB} from '../../engine/kits/seaside/places';
import {groundY} from '../../engine/kits/seaside/shore';
import {TABLE_P, CAFE_TABLES} from './layout';
import {SZ_ON} from '../../engine/look/sz';
/** (the reference Shorts camera round 3, look/sz switch on) the rope coil and the bucket of the laugh shot stand beside the
 *  ticket stall's west wall: at [6.3, 2.0] and [8.0, 2.3] they lay on the line of sight from the "Sunday" lens
 *  (9.9, 5.3) to the car's trucks, 3.6 and 4.9 m from it, and would fill the bottom of the zoom to the wheels */
const COIL_L: [number, number] = SZ_ON ? [8.05, -2.5] : [6.3, 2.0], BUCKET_L: [number, number] = SZ_ON ? [7.75, -1.9] : [8.0, 2.3];
const DRESS: [string, number, number, number][] = [
  // (stills review, B31) the crate off frame 0's line to the car (at [8.6, 1.2] it hid the wheels in the surf)
  ['crate21', 13.0, 6.5, 0.4],['rope_coil', COIL_L[0], COIL_L[1], 0], ['bucket', BUCKET_L[0], BUCKET_L[1], 0],
  ['tar_barrel', -3.6, 2.0, 0.6], ['rope_coil', -1.4, 2.4, 1.2], ['bucket', -4.0, 0.2, 0], ['crate21', -8.8, 0.6, -0.3],
  // (round 3, B37 f113) the sand in front of the ticket queue (the lens looks seaward from landward of it)
  ['crate21', -1.9, 7.7, 0.5], ['rope_coil', -3.9, 8.1, 0.3], ['bucket', -2.6, 8.4, 0],
];
export const PLACEMENTS: Placement[] = [
  ...SEASIDE_LIB,
  {name: 'cafe_table23', id: 'bet_table', p: TABLE_P, rotY: 0.3},
  ...CAFE_TABLES.map((p, i): Placement => ({name: 'cafe_table23', id: `cafe_table_${i}`, p, rotY: 1.1 + i})),
  // (session 16, stills review: bare sand behind the captain f143, f465, f1385) the fishermen's gear on the shingle,
  // clear of everyone's marks and walks (laugh FISH_L, storm RUN_S, wreck FISH_W, karma WATCH_K)
  ...DRESS.map(([name, x, z, rotY], i): Placement => ({name, id: `dress_${i}`, p: [x, groundY(z), z], rotY})),
];
