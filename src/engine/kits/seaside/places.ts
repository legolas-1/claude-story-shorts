// Seaside kit (kit-docs 40, 41): the town's Meshy models as data, at the very places shore.tsx, town.tsx and props.tsx
// draw them, so a Blender set (sets/<video>/set.py, through the take's `layout`) builds the same town.
//   seasideStatic()          every model that stands still (huts, houses, lamps, cafe, pier, cliffs, rails, boats ashore)
//   seasideMovers(t, ...)    the ones that move (boats afloat, fishing boats under sail, gulls), with stable ids
//   SEASIDE_LIB              the Blender library pieces of the town (benches, stalls, crates, barrels, rope), as placements
// Keep these loops the same as the components' (the component draws, this list builds the Blender twin).
import {rnd, type V3} from './paint';
import {SEASIDE_MODELS, HUE_OF, REAL, realOf} from './meshy';
import {HUT_X, HOUSE, HOUSE_ORDER, PROM_Y, PROM_Z1, BEACH_Z1, CAFE, CAFE_YAW, LAMP_X, PIER_X, PIER_Y, PIER_SEC, PIER_Z0, PAVILION_YAW,
  CLIFF_X, CLIFF_Z, CLIFF_SEC, CLIFF_BASE, FAR_HEAD, RAIL_SEC, RAIL_GAUGE, BUFFER, BEACH_Z0, BANK_Z, SEABED_Y, SHELF_Y, COAST_Z, groundY, waterlineZ, railSecs} from './shore';
import {BOATS, CHAIRS, MACHINE_1} from './town';
import type {Placement} from '../blenderset/placements';

/** one model: its id, the GLB (public/models/<file>.glb), the hue turn of a recoloured copy (degrees), the place, the
 *  yaw, a tilt applied inside the yaw (Euler XYZ) and the scale in metres per model unit */
export type MeshyPlace = {id: string; file: string; hue: number; p: V3; rotY: number; rot: V3; s: number};
const one = (id: string, k: string, p: V3, rotY = 0, s = 1, rot: V3 = [0, 0, 0]): MeshyPlace =>
  ({id, file: SEASIDE_MODELS[k] && typeof SEASIDE_MODELS[k] === 'object' ? (SEASIDE_MODELS[k] as {file: string}).file : k, hue: HUE_OF[k] ?? 0, p, rotY, rot, s: realOf(k) * s});

/** the Meshy models that stand still */
export function seasideStatic(): MeshyPlace[] {
  const out: MeshyPlace[] = [];
  // bathing huts along the shingle, two bathing machines down by the water
  HUT_X.forEach((hx, i) => out.push(one(`hut_${i}`, 'hut' + (i % 5), [hx, 0, 12.4 + 0.5 * rnd(i)], 0.12 * (rnd(i + 3) - 0.5))));
  out.push(one('machine_0', 'hut3', [16, groundY(0.8) + 0.02, 0.8], 0.1), one('machine_1', 'hut1', [MACHINE_1.x, groundY(MACHINE_1.z) + 0.02, MACHINE_1.z], MACHINE_1.rotY));
  // the promenade: lamps, the house row, the cafe
  LAMP_X.forEach((lx, i) => out.push(one(`lamp_${i}`, 'lamp', [lx, PROM_Y, BEACH_Z1 + 1.3])));
  let x = HOUSE.x0;
  for (let i = 0; i < HOUSE.n; i++) { const s = 0.94 + 0.14 * rnd(i + 11), w = HOUSE.w * REAL.house * s;
    out.push(one(`house_${i}`, 'house' + HOUSE_ORDER[i % HOUSE_ORDER.length], [x + w / 2, PROM_Y, PROM_Z1 + 0.6 + HOUSE.d * REAL.house / 2], HOUSE.yaw, s)); x += w - 0.05; }
  out.push(one('cafe', 'cafe', CAFE, CAFE_YAW));
  // the pier
  const L = BEACH_Z1 + 1 - PIER_Z0, step = L / PIER_SEC.n, u = step / PIER_SEC.len;
  for (let i = 0; i < PIER_SEC.n; i++) out.push(one(`pier_${i}`, 'pier', [PIER_X, PIER_Y - PIER_SEC.top * u, BEACH_Z1 + 1 - step * (i + 0.5)], Math.PI / 2, u / REAL.pier));
  out.push(one('pavilion', 'pavilion', [PIER_X, PIER_Y, PIER_Z0 + 6], PAVILION_YAW));
  out.push(one('pierkiosk_0', 'kiosk', [PIER_X - 1.6, PIER_Y, -8], Math.PI / 2, 0.8), one('pierkiosk_1', 'kiosk', [PIER_X + 1.6, PIER_Y, -24], -Math.PI / 2, 0.8));
  // the chalk cliffs, the spur, the far headland
  const uc = REAL.cliff, pitch = CLIFF_SEC.w * uc * 0.96, spur = 0.68, us = uc * spur;
  for (let i = 0; i < CLIFF_SEC.n; i++) { const k = 1 + 0.07 * (rnd(i + 31) - 0.5);
    out.push(one(`cliff_${i}`, 'cliff', [CLIFF_X + 9 + pitch * i, CLIFF_BASE, CLIFF_Z + CLIFF_SEC.face * uc * k + 0.5 * rnd(i + 17)], Math.PI, k)); }
  out.push(one('spur_0', 'cliff', [CLIFF_X - 3.5 + CLIFF_SEC.face * us, CLIFF_BASE, -2.5], -Math.PI / 2, spur), one('spur_1', 'cliff', [CLIFF_X + 2.5, CLIFF_BASE, -8.2 + CLIFF_SEC.face * us], Math.PI, spur));
  FAR_HEAD.deg.forEach((d, i) => { const f = d * Math.PI / 180, hx = FAR_HEAD.c[0] + FAR_HEAD.r * Math.cos(f), hz = FAR_HEAD.c[1] - FAR_HEAD.r * Math.sin(f);
    out.push(one(`farhead_${i}`, 'cliff', [hx, CLIFF_BASE - 2, hz], Math.atan2(FAR_HEAD.c[0] - hx, FAR_HEAD.c[1] - hz), FAR_HEAD.s * (1 + 0.1 * (rnd(i + 41) - 0.5)))); });
  // the rails across the shingle and down the bank, the coast line, the buffer stops
  const Lr = RAIL_SEC.len, hw = RAIL_GAUGE / 2, Z0 = RAIL_SEC.head, secs = railSecs();
  secs.forEach(([z, y, tilt], i) => [-1, 1].forEach((s) => out.push(one(`rail_${i}_${s > 0 ? 'r' : 'l'}`, 'rail', [s * hw, y - RAIL_SEC.sink, z], Math.PI / 2, 1, [0, 0, tilt]))));
  const [c0, c1] = RAIL_SEC.coast, nCoast = Math.ceil((c1 - c0) / Lr);
  for (let i = 0; i < nCoast; i++) [-1, 1].forEach((s) => out.push(one(`coast_${i}_${s > 0 ? 'r' : 'l'}`, 'rail', [c0 + (i + 0.5) * Lr, SHELF_Y - RAIL_SEC.sink, COAST_Z + s * hw])));
  [-1, 1].forEach((s) => out.push(one(`buffer_${s > 0 ? 'r' : 'l'}`, 'buffer', [s * hw, 0, Z0 + BUFFER.back], BUFFER.yaw)));
  // the head of the rails: the ticket kiosk, the two poster boards (their lettering: seasideBoards)
  out.push(one('ticket_kiosk', 'kiosk', [4.2, 0, 11.4], -Math.PI / 2));
  seasideBoards().forEach((b, i) => out.push(one(`board_${i}`, 'board', b.p, b.rotY, b.s)));
  // boats pulled up on the shingle (heeled over), the beach sets
  BOATS.forEach(([bx, bz, , r], i) => out.push(one(`boat_${i}`, 'boat' + (i % 4), [bx, 0, bz], r + Math.PI / 2, 1, [0.1, 0, 0])));
  CHAIRS.forEach(([cx, cz, r], i) => out.push(one(`chairs_${i}`, 'chairs' + (i % 3), [cx, 0, cz], r)));
  return out;
}

/** the poster boards of the town (props.tsx Hoarding, town.tsx): place, turn, size and lettering */
export function seasideBoards(): {p: V3; rotY: number; s: number; lines: string[]; bg: string; ink: string}[] {
  return [{p: [13.35, PROM_Y, BEACH_Z1 + 3.6], rotY: Math.PI, s: 0.9, lines: ['DADDY', 'LONG', 'LEGS'], bg: '#f4d24a', ink: '#2b2d36'},
    {p: [-9.5, 0, 12.8], rotY: Math.PI, s: 1, lines: ['TO THE SEA', 'TRAIN DAILY'], bg: '#8fd8c4', ink: '#2b2d36'}];
}

/** the Meshy models that move at time t (stable ids): boats afloat, fishing boats under sail, gulls (props.tsx) */
export function seasideMovers(t: number, level: number, storm = 0): MeshyPlace[] {
  const out: MeshyPlace[] = [], wz = waterlineZ(level), calm = storm < 0.3;
  [-17, -24, 21, 36].forEach((x, i) => { const p: V3 = [x, level, wz - 5 - 3 * (i % 2)], tt = t * (1 + storm);
    const boatBob = 0.07 * Math.sin(tt * 1.5 + p[0]), boatRock = 0.08 * Math.sin(tt * 1.1 + p[2]);
    out.push(one(`afloat_${i}`, 'boat' + ((i + 1) % 4), [p[0], p[1] + boatBob - 0.3, p[2]], 0.6 + i + Math.PI / 2, 1, [boatRock, 0, 0])); });
  const nSail = 6;
  for (let i = 0; i < nSail; i++) { const sail = ((-120 + i * 47 + t * (0.5 + 0.3 * rnd(i))) % 280 + 280) % 280 - 140, z = -60 - rnd(i + 3) * 80, on = calm || i < 2;
    out.push(one(`sail_${i}`, 'sail' + (i % 3), [sail, on ? level - 0.7 + 0.1 * Math.sin(t * 1.3 + i) : -40, z], Math.PI, 0.85 + 0.4 * rnd(i + 5), [0.05 * Math.sin(t * 0.9 + i), 0, 0])); }
  const flock = (tag: string, at: V3, t0: number, n: number, r: number) => { for (let i = 0; i < n; i++) {
    const gull = t0 * (0.5 + 0.2 * rnd(i)) + i * 2.1, rr = r * (0.5 + 0.7 * rnd(i + 2)), bank = 0.3 + 0.2 * Math.sin(t0 * 1.6 + i * 1.7);
    out.push(one(`gull_${tag}${i}`, 'gull', [at[0] + Math.cos(gull) * rr, at[1] + 1.2 * Math.sin(t0 * 0.8 + i) + i * 0.5, at[2] + Math.sin(gull) * rr * 0.6], -gull, 1, [0.08 * Math.sin(t0 * 2.3 + i), 0, bank])); } };
  flock('a', [-4, 8, -8], t, 6, 9); flock('b', [PIER_X, 11, -40], t + 3, 5, 8); flock('c', [CLIFF_X + 20, 9, -8], t + 7, 5, 10);
  flock('d', [CLIFF_X + 12, SHELF_Y + 2.6, COAST_Z - 1], t + 11, 2, 3);   // low over the shelf's rails (town.tsx)
  return out;
}

/** the town's Blender library pieces (town.tsx), as placements for a story's placements.ts */
export const SEASIDE_LIB: Placement[] = [
  ...[-22, -2, 24].map((x, i): Placement => ({name: 'bench21', id: `bench_${i}`, p: [x, PROM_Y, BEACH_Z1 + 2.2], rotY: Math.PI})),
  {name: 'stall21', id: 'stall_0', p: [-12, PROM_Y, BEACH_Z1 + 5.4], rotY: Math.PI}, {name: 'stall21', id: 'stall_1', p: [25, PROM_Y, BEACH_Z1 + 5.6], rotY: Math.PI + 0.15},
  ...[[-22.6, 7.2], [-23.4, 6.4], [28.4, 6.6]].map(([x, z], i): Placement => ({name: 'crate21', id: `crate_${i}`, p: [x, 0, z], rotY: i * 0.7})),
  ...[[-25.8, 9.2], [29.6, 7.4]].map(([x, z], i): Placement => ({name: 'tar_barrel', id: `barrel_${i}`, p: [x, 0, z], rotY: i})),
  {name: 'rope_coil', id: 'rope_0', p: [-19.6, 0, 7.6]}, {name: 'rope_coil', id: 'rope_1', p: [26.2, 0, 8.2], rotY: 1},
];
