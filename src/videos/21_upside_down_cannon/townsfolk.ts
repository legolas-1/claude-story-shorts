// 21 townsfolk and traffic (rule V17): people walking about the quay, the road and the square, and horse-drawn
// vehicles on the road, all looping so any moment of the video finds the town busy. Pure functions of time (seconds):
// the stage turns walkers into card people, the set draws the vehicles.
import type {CardLook} from '../../engine/chars_card/card';

type V3 = [number, number, number];
const rnd = (i: number) => { const s = Math.sin(i * 91.7 + 7.3) * 43758.5453; return s - Math.floor(s); };

/** townsfolk: simple bright dress (V13), no red knit cap (that is the hero's), no sailor or captain hats (those are roles) */
const COATS = ['#e8a33a', '#5b8fd9', '#d9534f', '#6cbf6a', '#b07ad9', '#f2d14b', '#4fb3b3', '#e07a5f', '#8fa3b8', '#c9a27e', '#ffffff', '#3f6fb5'];
const HATS: CardLook['hat'][] = ['flatcap', 'scarf', 'none', 'toque', 'flatcap', 'scarf', 'none', 'flatcap'];
export const TOWNSFOLK: CardLook[] = Array.from({length: 16}, (_, i) => ({
  name: 'folk' + i, coat: COATS[i % COATS.length], trim: COATS[(i + 5) % COATS.length], pants: ['#2f4a7a', '#4a3a2a', '#2a2a40', '#5a6a8a'][i % 4],
  hat: HATS[i % HATS.length], hatCol: ['#8a4a2a', '#e8336a', '#6a6a78', '#2f86f2', '#f2b632'][i % 5],
  costume: ([['apron'], ['vest', 'pockets'], ['buttons'], ['scarf'], ['belt'], ['collar', 'buttons']] as CardLook['costume'][])[i % 6],
  scale: i % 7 === 3 ? 0.74 : 0.92 + rnd(i) * 0.12, fat: 0.95 + rnd(i + 3) * 0.25,
  ...(i % 3 === 0 ? {moustache: '#3a2a1e'} : {}),
}));

/** a walking lane: from a to b and back (ping-pong), speed m/s */
type Lane = {a: [number, number]; b: [number, number]; v: number};
const LANES: Lane[] = [
  {a: [-60, 23.3], b: [70, 23.3], v: 1.2}, {a: [70, 23.9], b: [-60, 23.9], v: 1.05},   // the pavement in front of the houses
  {a: [-40, 12.4], b: [60, 12.4], v: 1.1}, {a: [55, 11.6], b: [-45, 11.6], v: 0.95},   // the inner quay, under the trees
  {a: [-30, 6.5], b: [-8, 6.5], v: 1.0}, {a: [36, 7.0], b: [58, 7.0], v: 1.15},        // the outer quay, away from the story's cannons
  {a: [6, 26], b: [6, 37], v: 1.0}, {a: [22, 37], b: [22, 26], v: 0.9}, {a: [8, 36], b: [20, 28], v: 0.8}, {a: [5, 30], b: [25, 33], v: 1.1}, {a: [24, 27], b: [7, 35], v: 0.95}, {a: [6, 52], b: [24, 52], v: 1.0}, {a: [24, 60], b: [8, 58], v: 0.9},   // the square and round the tower
];
export type Walker = {look: CardLook; p: V3; face: number; seed: number};
/** the walkers at time t (s); `avoid` drops anyone within its radius of a point (keeps a story group clear) */
export function walkersAt(t: number, avoid: [number, number, number][] = []): Walker[] {
  const out: Walker[] = [];
  LANES.forEach((L, li) => {
    const n = li < 2 ? 11 : li < 4 ? 5 : li >= 6 ? 3 : 2, len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]);
    for (let k = 0; k < n; k++) {
      // one speed per lane and even spacing, so walkers in a lane never catch each other up; on the long lanes everyone
      // walks one way (the paired lane carries the other way) and comes round again off at the far end
      const s = li * 10 + k, v = L.v, oneWay = li < 6, ring = oneWay ? len : 2 * len, d = ((t * v + (k + 0.3 * rnd(s + 1)) / n * ring) % ring + ring) % ring;
      const back = !oneWay && d > len, u = (back ? 2 * len - d : d) / len;
      const x = L.a[0] + (L.b[0] - L.a[0]) * u, z = L.a[1] + (L.b[1] - L.a[1]) * u;
      const dx = (L.b[0] - L.a[0]) * (back ? -1 : 1), dz = (L.b[1] - L.a[1]) * (back ? -1 : 1);
      if (avoid.some(([ax, az, r]) => Math.hypot(x - ax, z - az) < r)) continue;
      out.push({look: TOWNSFOLK[s % TOWNSFOLK.length], p: [x, 0, z], face: Math.atan2(dx, dz), seed: s});
    }
  });
  return out;
}

/** horse-drawn vehicles on the road (two lanes, opposite ways), looping over x -120..120 */
export type Vehicle = {kind: 'carriage21' | 'wagon21'; p: V3; rotY: number; walk: number};
const ROAD: {z: number; dir: 1 | -1; v: number; kind: Vehicle['kind']; off: number}[] = [
  {z: 16.6, dir: 1, v: 2.4, kind: 'wagon21', off: 0}, {z: 16.6, dir: 1, v: 2.4, kind: 'carriage21', off: 95},
  {z: 19.6, dir: -1, v: 2.8, kind: 'carriage21', off: 40}, {z: 19.6, dir: -1, v: 2.6, kind: 'wagon21', off: 150},
];
export function vehiclesAt(t: number): Vehicle[] {
  return ROAD.map((r) => { const x = ((r.off + t * r.v) % 240 + 240) % 240 - 120;
    return {kind: r.kind, p: [r.dir * x, 0, r.z] as V3, rotY: r.dir > 0 ? 0 : Math.PI, walk: t * r.v * 1.9}; });
}
