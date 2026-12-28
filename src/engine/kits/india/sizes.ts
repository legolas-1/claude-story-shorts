// India kit sizes (metres): plain numbers with no React or three.js, so a video's solids.ts, place.ts and takes.ts
// (loaded by the node-side checkers) can use them without pulling in the drawn pieces. The .tsx files re-export these.

/** cane chair: seat top, back top, half width, half depth; one chair stacked seat-on-seat adds PAIR_H */
export const CHAIR = {SEAT: 0.45, TOP: 0.86, HW: 0.26, HD: 0.25};
export const PAIR_H = 0.9;
/** the junk heap's half sizes */
export const HEAP_HALF: [number, number, number] = [1.45, 0.95, 0.8];

/** airliner fuselage radius */
export const PLANE_R = 1.9;
/** walkable height on an AirStair whose landing's door-side edge is at zTop (landing LAND deep, then `run` m of steps
 *  down towards +z); 0 off the stair */
export const LAND = 0.5;
export const airStairY = (z: number, zTop: number, h: number, run: number) => {
  if (z < zTop - 0.05) return 0;
  if (z <= zTop + LAND) return h;
  const u = (z - zTop - LAND) / run;
  return u >= 1 ? 0 : h * (1 - u);
};
/** lorry (local): bed floor height, bed inner half sizes and its centre x, side board height */
export const LORRY = {BED: 0.82, BX: -0.75, BHX: 1.35, BHZ: 0.82, SIDE: 0.5};
/** hand cart deck height */
export const CART_TOP = 0.52;

/** desk top, workbench top, rostrum front height, axe length */
export const DESK_H = 0.74;
export const BENCH_H = 0.58;
export const ROSTRUM_H = 0.82;
export const AXE_LEN = 0.72;
type D3 = [number, number, number];
const yawed = (v: D3, yaw: number): D3 => [v[0] * Math.cos(yaw) + v[2] * Math.sin(yaw), v[1], -v[0] * Math.sin(yaw) + v[2] * Math.cos(yaw)];
/** the kit Axe's handle direction (d) and blade direction (b) in the world, for checks and held-prop boxes: the same
 *  rotations as the Axe (twist about the handle, swing out, pitch back, then yaw). Pass the holder's billboard yaw
 *  (people always face the camera) so "out" is beside the holder on screen and "back" is away from the lens */
export function axeAxes(swing: number, pitch: number, twist = 0, yaw = 0): {d: D3; b: D3} {
  const cs = Math.cos(swing), ss = Math.sin(swing), cp = Math.cos(pitch), sp = Math.sin(pitch), ct = Math.cos(twist), st = Math.sin(twist);
  const d: D3 = [ss, cs * cp, -cs * sp];
  const b: D3 = [ct * cs, -ct * ss * cp - st * sp, ct * ss * sp - st * cp];
  return {d: yawed(d, yaw), b: yawed(b, yaw)};
}
