// MOTOR CAR v2 (2026-12-12, after the user's review of 19 v3: "this car and horse - make them look amazingly good").
// The first car was rounded boxes: a crate on four thin wheels. This one is a c. 1908 touring car built the way the
// real ones were: wooden artillery wheels with fat tyres and a tread; one black wing each side that sweeps over the
// front wheel, runs back as the running board and rises over the rear wheel; a coach-built tub whose sides flare out
// to a tulip back, with a padded leather roll round the top; a tapered bonnet with a brass hinge and louvres; an
// arched brass radiator with a tubed core; big brass headlamps with chimneys, side lamps, a bulb horn, a raked
// steering wheel, pleated buttoned benches, a folded hood, a trunk strapped on behind, leaf springs under it all.
// Same footprint as the first car (wheels R 0.34 at x +-0.72, z +-0.54; seat, steering wheel, crank and rope points
// unchanged), so the driver, the tow ropes and the camera of a story built on the first car still fit. Faces local +x.
import React from 'react';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {Piece, Sprite, toon, solid, shiny, lit} from '../room/room';
import {GroundShade, ONE} from '../shade';
import {loft, type Ring} from '../loft';
import {canvas, memo} from '../room/paint';
import {usePhotoTextures, photoParams} from '../../look/photo';

type V3 = [number, number, number];
const S1: V3 = [1, 1, 1], AX: V3 = [0, 0, Math.PI / 2], AZ: V3 = [Math.PI / 2, 0, 0], FWD: V3 = [0, 0, -Math.PI / 2];
const SPH = new THREE.SphereGeometry(1, 18, 12);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 28);
const CONE = new THREE.ConeGeometry(1, 1, 16);
const BRASS = '#b49a34', WING = '#171315', WOOD = '#7a5232';
const R = 0.34, TYRE = 0.048, WX = 0.72, WZ = 0.54, HALF = 0.44;
const cache = new Map<string, THREE.BufferGeometry>();
const G = (k: string, make: () => THREE.BufferGeometry) => { let g = cache.get(k); if (!g) { g = make(); cache.set(k, g); } return g; };
const rbox = (w: number, h: number, d: number, r: number) => G(`rb${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, r));
const place = (g: THREE.BufferGeometry, p: V3, r: V3 = [0, 0, 0], s: V3 = S1) => { const c = g.index ? g.toNonIndexed() : g.clone();
  c.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s))); return c; };
const join = (gs: THREE.BufferGeometry[]) => { const g = mergeGeometries(gs.map((x) => (x.index ? x.toNonIndexed() : x))); if (!g) throw new Error('car: parts do not merge'); return g; };
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** a paint darker than the look's value floor allows: black wings and tyres read grey-violet in sunlight otherwise */
const deepSeen = new Set<string>();
export const deep = (col: string, gloss = 0) => { const key = `acarDeep${col}${gloss}`, m = toon(key, {color: col}, gloss) as THREE.MeshToonMaterial;
  if (!deepSeen.has(key)) { deepSeen.add(key); m.color.set(col); } return m; };
const turn = (n: number) => Array.from({length: n}, (_, i) => (i / n) * Math.PI * 2);

// ---------------------------------------------------------------- wheels (axis z, centre at the origin)
/** the tyre: a fat smooth tube (beaded-edge tyres of the time had no tread to speak of) */
const rubber = () => G('rubber', () => new THREE.TorusGeometry(R - TYRE, TYRE, 14, 56));
/** the wooden wheel: a felloe, twelve tapered spokes, a hub */
const woodwork = () => G('woodwork', () => join([place(new THREE.TorusGeometry(R - 2 * TYRE - 0.014, 0.022, 8, 36), [0, 0, 0], [0, 0, 0], [1, 1, 1.5]),
  ...turn(12).map((a) => place(new THREE.CylinderGeometry(0.012, 0.02, 0.17, 8), [Math.cos(a) * 0.142, Math.sin(a) * 0.142, 0], [0, 0, a - Math.PI / 2], [1, 1, 1.35])),
  place(new THREE.CylinderGeometry(0.064, 0.064, 0.11, 16), [0, 0, 0], AZ)]));
/** the brass: a flange and a hub cap each side */
const hubBrass = () => G('hub', () => join([-1, 1].flatMap((s) => [place(new THREE.CylinderGeometry(0.078, 0.078, 0.014, 18), [0, 0, s * 0.056], AZ),
  place(new THREE.CylinderGeometry(0.034, 0.04, 0.05, 14), [0, 0, s * 0.085], [s * Math.PI / 2, 0, 0]), place(new THREE.SphereGeometry(0.034, 12, 8), [0, 0, s * 0.108], [0, 0, 0], [1, 1, 0.6])])));
/** a wheel's lines are drawn at half width: twelve spokes with a full line each close up to ragged holes at a distance */
const FINE = {inkFine: true};
const Wheel: React.FC<{p: V3; spin: number; tyre: THREE.Material; wood: THREE.Material; brass: THREE.Material}> = ({p, spin, tyre, wood, brass}) => (
  <group position={p} rotation={[0, 0, -spin]} userData={FINE}>
    <Piece m={tyre} g={rubber()} p={[0, 0, 0]} s={S1} />
    <Piece m={wood} g={woodwork()} p={[0, 0, 0]} s={S1} />
    <Piece m={brass} g={hubBrass()} p={[0, 0, 0]} s={S1} sh={false} />
  </group>
);

// ---------------------------------------------------------------- wings, body, bonnet
/** one side's wing: up over the front wheel, down to the running board, along it, up over the rear wheel (centred on z 0) */
const wing = () => G('wing', () => { const arc = (cx: number, deg: number, w: number, h = 0.013): Ring => [cx + 0.425 * Math.cos(deg * Math.PI / 180), R + 0.425 * Math.sin(deg * Math.PI / 180), h, w, 1, 5];
  return loft([arc(WX, 30, 0.05, 0.005), arc(WX, 38, 0.088, 0.011), arc(WX, 52, 0.104), arc(WX, 75, 0.108), arc(WX, 108, 0.108), arc(WX, 138, 0.108),
    [0.33, 0.49, 0.013, 0.108, 1, 5], [0.22, 0.385, 0.014, 0.11, 1, 5], [0.08, 0.36, 0.015, 0.11, 1, 5], [-0.14, 0.36, 0.015, 0.11, 1, 5], [-0.27, 0.385, 0.014, 0.11, 1, 5],
    [-0.36, 0.5, 0.013, 0.108, 1, 5], arc(-WX, 42, 0.108), arc(-WX, 75, 0.108), arc(-WX, 108, 0.108), arc(-WX, 136, 0.104), arc(-WX, 148, 0.088, 0.011), arc(-WX, 156, 0.05, 0.005)], 6, 16); });
/** a leaf spring, centred on x 0 */
const spring = () => G('spring', () => loft([[-0.27, 0.045, 0.008, 0.02, 1, 5], [-0.13, 0.012, 0.015, 0.022, 1, 5], [0, 0, 0.02, 0.022, 1, 5], [0.13, 0.012, 0.015, 0.022, 1, 5], [0.27, 0.045, 0.008, 0.02, 1, 5]], 4, 8));
/** scuttle and bonnet as one skin: wide and tall at the dashboard, tapering to the radiator, the top narrower than the sides */
const bonnet = () => G('bonnet', () => loft([[0.2, 0.655, 0.2, 0.46, 0.92, 4], [0.27, 0.66, 0.205, 0.46, 0.9, 4], [0.33, 0.654, 0.2, 0.4, 0.88, 4.2], [0.4, 0.646, 0.196, 0.34, 0.86, 4.6],
  [0.55, 0.643, 0.196, 0.326, 0.86, 4.6], [0.75, 0.64, 0.197, 0.31, 0.86, 4.6], [0.93, 0.638, 0.198, 0.296, 0.86, 4.6]], 8, 44));
const bonnetW = (x: number) => 0.34 + (0.296 - 0.34) * ((x - 0.4) / 0.53);

type Path = [x: number, z: number, nx: number, nz: number][];
/** the tub's plan: a rounded rectangle, tight corners at the dashboard, a round back */
const PLAN: Path = (() => { const xb = -1.08, xf = 0.27, rb = 0.24, rf = 0.05, out: Path = [];
  const corner = (cx: number, cz: number, r: number, a0: number) => { for (let i = 0; i <= 8; i++) { const a = a0 + (i / 8) * Math.PI / 2; out.push([cx + r * Math.cos(a), cz + r * Math.sin(a), Math.cos(a), Math.sin(a)]); } };
  const edge = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number) => { for (let i = 1; i < 14; i++) out.push([x0 + (x1 - x0) * i / 14, z0 + (z1 - z0) * i / 14, nx, nz]); };
  corner(xf - rf, HALF - rf, rf, 0); edge(xf - rf, HALF, xb + rb, HALF, 0, 1);
  corner(xb + rb, HALF - rb, rb, Math.PI / 2); edge(xb, HALF - rb, xb, -(HALF - rb), -1, 0);
  corner(xb + rb, -(HALF - rb), rb, Math.PI); edge(xb + rb, -HALF, xf - rf, -HALF, 0, -1);
  corner(xf - rf, -(HALF - rf), rf, Math.PI * 1.5); edge(xf, -(HALF - rf), xf, HALF - rf, 1, 0);
  return out; })();
/** a wall swept round the plan: prof(x) lists [out from the plan line, height] across the wall */
function sweep(prof: (x: number) => [number, number][]): THREE.BufferGeometry {
  const n = PLAN.length, pos: number[] = [], idx: number[] = []; let m = 0;
  PLAN.forEach(([x, z, nx, nz]) => { const pr = prof(x); m = pr.length; pr.forEach(([o, y]) => pos.push(x + nx * o, y, z + nz * o)); });
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = a + 1, c = j * m + k, d = c + 1; idx.push(a, c, b, b, c, d); } }
  // make the first face of the wall look outward; flip every face if it does not
  const v = (i: number) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), fn = new THREE.Vector3().crossVectors(v(m).sub(v(0)), v(1).sub(v(0)));
  if (fn.x * PLAN[0][2] + fn.z * PLAN[0][3] < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** the top of the tub's side at x: higher round the back seat and at the scuttle, a dip where the back door is */
const tubTop = (x: number) => 0.78 + 0.13 * ss(-0.6, -1.0, x) + 0.06 * ss(0.0, 0.27, x) - 0.04 * Math.exp(-(((x + 0.5) / 0.13) ** 2));
/** how far the side leans out at its top: a little at the front, a tulip at the back */
const flare = (x: number) => 0.022 + 0.055 * ss(-0.4, -1.05, x);
const wallOut = (x: number, y: number) => { const fl = flare(x), t = tubTop(x); return y < 0.62 ? fl * 0.5 * (y - 0.47) / 0.15 : fl * 0.5 + fl * 0.5 * (y - 0.62) / (t - 0.62); };
const tub = () => G('tub', () => sweep((x) => { const fl = flare(x), t = tubTop(x); return [[-0.02, 0.41], [0, 0.47], [fl * 0.5, 0.62], [fl, t], [fl - 0.042, t], [fl * 0.5 - 0.045, 0.62], [-0.045, 0.46]]; }));
/** the padded roll round the top of the tub */
const coaming = () => G('coam', () => sweep((x) => { const fl = flare(x) - 0.018, t = tubTop(x) + 0.006; return turn(8).concat(0).map((a) => [fl + 0.03 * Math.cos(a), t + 0.026 * Math.sin(a)] as [number, number]); }));
/** a thin line round the tub at height y (a pinstripe, a moulding) */
const bead = (y: number, h: number, d: number) => G(`bead${y},${h},${d}`, () => sweep((x) => { const o = wallOut(x, y); return [[o, y - h], [o + d, y - h * 0.5], [o + d, y + h * 0.5], [o, y + h]]; }));

// ---------------------------------------------------------------- radiator, lamps, horn
const arch = (w: number, h: number, r: number) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(-w, h - r); s.absarc(-w + r, h - r, r, Math.PI, Math.PI / 2, true);
  s.lineTo(w - r, h); s.absarc(w - r, h - r, r, Math.PI / 2, 0, true); s.lineTo(w, 0); s.closePath(); return s; };
/** the radiator shell: an arch 0.6 wide, 0.42 high, standing on y 0, its face toward +x */
const shell = () => G('shell', () => { const g = new THREE.ExtrudeGeometry(arch(0.3, 0.42, 0.11), {depth: 0.07, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 3, curveSegments: 12}); g.rotateY(Math.PI / 2); return g; });
const coreFace = () => G('core', () => { const w = 0.25, h = 0.355, g = new THREE.ShapeGeometry(arch(w, h, 0.075), 12), p = g.getAttribute('position'), uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w) / (2 * w), p.getY(i) / h); g.rotateY(Math.PI / 2); return g; });
/** the core's tubes: where they stand across the radiator, and how tall each is under the arch */
const CORE_Z = Array.from({length: 13}, (_, i) => Math.round((-0.216 + i * 0.036) * 1000) / 1000);
const coreH = (z: number) => { const e = Math.abs(z) - 0.175; return 0.33 - (e > 0 ? 0.075 - Math.sqrt(Math.max(0, 0.075 * 0.075 - e * e)) : 0); };
const lathe = (k: string, pts: [number, number][]) => G(k, () => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 40));
/** a headlamp's body, lens end toward +y: a domed back, a drum, a rolled bezel */
const lampBody = () => lathe('lamp', [[0.001, -0.118], [0.036, -0.11], [0.07, -0.088], [0.092, -0.052], [0.1, -0.012], [0.1, 0.03], [0.113, 0.036], [0.12, 0.05], [0.113, 0.064], [0.1, 0.067]]);
const hornBell = () => lathe('bell', [[0.012, 0], [0.013, 0.1], [0.02, 0.17], [0.038, 0.22], [0.066, 0.25], [0.08, 0.258], [0.083, 0.266]]);

/** a headlamp's centre (x, y, |z|) */
const LAMP: V3 = [1.1, 0.745, 0.405];
export type CarScheme = {wing: string; wheel: string; tyre: string; hide: string; stripe: string; canvas: string};
export const CAR_SCHEME: CarScheme = {wing: WING, wheel: '#efe6d2', tyre: '#1c1a1c', hide: '#3a2420', stripe: '#d8b45c', canvas: '#b5a27c'};
export type MotorCarFineP = {p: V3; rotY?: number; spin?: number; col?: string; frost?: number; bob?: number; lamps?: number; sw?: number; scheme?: Partial<CarScheme>; children?: React.ReactNode};

/** a pleated, buttoned bench: cushion centre at [x, 0.6], w wide, its back `back` high and leaning */
const Bench: React.FC<{x: number; w: number; back: number; m: THREE.Material; dark: THREE.Material}> = ({x, w, back, m, dark}) => { const n = Math.round(w / 0.135), dz = w / n;
  return (<group position={[x, 0.6, 0]}>
    <Piece m={m} g={rbox(0.4, 0.13, w, 0.055)} p={[0, 0, 0]} s={S1} />
    <group position={[-0.2, 0.05, 0]} rotation={[0, 0, 0.14]}>
      {Array.from({length: n}, (_, i) => <Piece key={i} m={m} g={rbox(0.13, back, dz + 0.012, 0.055)} p={[0, back / 2, -w / 2 + dz * (i + 0.5)]} s={S1} />)}
      <Piece m={m} g={CYL} p={[0.0, back, 0]} s={[0.058, w + 0.02, 0.058]} r={AZ} />
      {Array.from({length: n - 1}, (_, i) => [0.3, 0.68].map((f) => <Piece key={`${i}${f}`} m={dark} g={SPH} p={[0.058, back * f, -w / 2 + dz * (i + 1)]} s={[0.012, 0.02, 0.02]} sh={false} />))}
    </group>
  </group>);
};

// ---------------------------------------------------------------- the ignition switch on the dashboard
const PLANE = new THREE.PlaneGeometry(1, 1);
/** where the switch sits on the dashboard's face (car-local): between the dials and the steering column */
export const CAR_SWITCH: V3 = [0.182, 0.775, 0.03];
const SW_W = 0.085, SW_H = 0.18;
/** the switch's enamel face: ON over the pivot, OFF under it (the lever is a pointer that turns from one to the other) */
const switchFace = () => memo('acar-switch2', false, () => {
  const W = 340, H = 720, [c, g] = canvas(W, H);
  g.fillStyle = '#efe6cc'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#2a1d18'; g.lineWidth = 7; g.strokeRect(20, 20, W - 40, H - 40);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 96px Georgia, "Times New Roman", serif';
  g.fillStyle = '#2a1d18'; g.fillText('ON', W / 2, 80);
  g.fillStyle = '#a3261c'; g.fillText('OFF', W / 2, H - 76);
  g.strokeStyle = '#8a7a50'; g.lineWidth = 5; g.beginPath(); g.arc(W / 2, H / 2, 150, 0, Math.PI * 2); g.stroke();
  return c;
});
/** the ignition switch: a brass plate with an enamel face and a pointer lever; `sw` 0 = the lever points up at ON,
 *  1 = down at OFF (it swings round the driver's side; values past 1 are the overshoot of a snap) */
const Switch: React.FC<{sw: number; brass: THREE.Material}> = ({sw, brass}) => {
  const face = React.useMemo(() => toon('acarSwitch', {map: switchFace()}), []);
  const [x, y, z] = CAR_SWITCH;
  return (<group>
    <Piece m={brass} g={rbox(0.012, SW_H + 0.014, SW_W + 0.014, 0.005)} p={[x + 0.005, y, z]} s={S1} sh={false} />
    <Piece m={face} g={PLANE} p={[x - 0.0025, y, z]} s={[SW_W, SW_H, 1]} r={[0, -Math.PI / 2, 0]} sh={false} />
    <Piece m={brass} g={CYL} p={[x - 0.008, y, z]} s={[0.015, 0.012, 0.015]} r={AX} sh={false} />
    <group position={[x - 0.011, y, z]} rotation={[sw * Math.PI, 0, 0]}>
      <Piece m={brass} g={CYL} p={[0, 0.013, 0]} s={[0.0062, 0.026, 0.0062]} sh={false} />
      <Piece m={deep('#1a1414', 0.8)} g={SPH} p={[0, 0.027, 0]} s={[0.0105, 0.0105, 0.0105]} sh={false} />
      <Piece m={brass} g={SPH} p={[-0.003, 0, 0]} s={[0.0095, 0.0095, 0.0095]} sh={false} />
    </group>
  </group>);
};

export const MotorCarFine: React.FC<MotorCarFineP> = ({p, rotY = 0, spin = 0, col = '#3a1b1e', frost = 0, bob = 0, lamps = 0, sw = 0, scheme, children}) => {
  const k = {...CAR_SCHEME, ...scheme};
  const photoTex = usePhotoTextures();
  const body = toon('acarBody' + col, {color: col}, 0.35), wingM = deep(k.wing, 0.6), dark = solid('#241e20'), brass = toon('acarBrass', {color: BRASS}, 1.3), hide = shiny(k.hide), gold = solid(k.stripe), tyre = deep(k.tyre),
    wood = photoTex ? toon('acarWoodPhoto' + k.wheel, {color: k.wheel, ...photoParams(photoTex, 'wood', 1, 1, 0.6)}) : solid(k.wheel);   // exp 'photo': painted wood with grain
  const crank = shiny(frost > 0.5 ? '#e8f0f8' : '#5a5a62'), tube = solid('#9a8a5a'), glass = lamps > 0 ? lit('#fff6d8', '#ffd27a') : lit('#fff4d8', '#8a7a50');
  return (<group position={p} rotation={[0, rotY, 0]}>
    <GroundShade p={[-0.1, 0, 0]} w={3.2} d={1.75} />
    <group position={[0, bob, 0]} userData={ONE}>
    {[[WX, 1], [WX, -1], [-WX, 1], [-WX, -1]].map(([x, s]) => <Wheel key={`${x}${s}`} p={[x, R, s * WZ]} spin={spin} tyre={tyre} wood={wood} brass={brass} />)}
    {/* chassis: two rails, an undertray, axles, a leaf spring over each wheel */}
    {[-1, 1].map((s) => <Piece key={'rl' + s} m={dark} g={rbox(2.16, 0.06, 0.05, 0.015)} p={[-0.02, 0.41, s * 0.3]} s={S1} />)}
    <Piece m={dark} p={[-0.1, 0.4, 0]} s={[1.6, 0.03, 0.6]} />
    <Piece m={dark} g={CYL} p={[WX, R, 0]} s={[0.022, WZ * 2, 0.022]} r={AZ} />
    <Piece m={dark} g={CYL} p={[-WX, R, 0]} s={[0.03, WZ * 2, 0.03]} r={AZ} />
    <Piece m={dark} g={SPH} p={[-WX, R, 0]} s={[0.09, 0.09, 0.08]} />
    {[WX, -WX].map((x) => [-1, 1].map((s) => <Piece key={`sp${x}${s}`} m={dark} g={spring()} p={[x, R + 0.02, s * 0.36]} s={S1} sh={false} />))}
    {/* the wings and running boards: one black sweep each side, a brass edge, a ribbed mat */}
    {[-1, 1].map((s) => <group key={'wg' + s}>
      <Piece m={wingM} g={wing()} p={[0, 0, s * WZ]} s={S1} />
      <Piece m={brass} p={[-0.03, 0.362, s * (WZ + 0.111)]} s={[0.36, 0.022, 0.008]} sh={false} />
      {[-2, -1, 0, 1, 2].map((i) => <Piece key={i} m={dark} p={[-0.03, 0.377, s * (WZ + i * 0.036)]} s={[0.3, 0.006, 0.016]} sh={false} />)}
    </group>)}
    {/* the tub: flared sides and a tulip back, a padded leather roll round the top, a gold line, a dark moulding, a floor */}
    <Piece m={body} g={tub()} p={[0, 0, 0]} s={S1} />
    <Piece m={hide} g={coaming()} p={[0, 0, 0]} s={S1} />
    <Piece m={gold} g={bead(0.675, 0.007, 0.004)} p={[0, 0, 0]} s={S1} sh={false} />
    <Piece m={dark} g={bead(0.5, 0.012, 0.007)} p={[0, 0, 0]} s={S1} sh={false} />
    <Piece m={dark} g={rbox(1.3, 0.06, 0.84, 0.02)} p={[-0.41, 0.47, 0]} s={S1} />
    {[-0.3, -0.76].map((x) => [-1, 1].map((s) => <Piece key={`dh${x}${s}`} m={brass} g={CYL} p={[x, 0.71, s * (HALF + wallOut(x, 0.71) + 0.012)]} s={[0.011, 0.07, 0.011]} r={AX} sh={false} />))}
    <Bench x={-0.85} w={0.8} back={0.46} m={hide} dark={dark} />
    <Bench x={-0.2} w={0.8} back={0.4} m={hide} dark={dark} />
    {/* scuttle and bonnet: a brass hinge down the middle, louvres, catches; the wooden dashboard with two brass dials */}
    <Piece m={body} g={bonnet()} p={[0, 0, 0]} s={S1} />
    <Piece m={brass} g={CYL} p={[0.665, 0.839, 0]} s={[0.009, 0.53, 0.009]} r={[0, 0, Math.PI / 2 - 0.011]} sh={false} />
    {[0.47, 0.52, 0.57, 0.62, 0.67, 0.72, 0.77, 0.82].map((x) => [-1, 1].map((s) => <Piece key={`lv${x}${s}`} m={dark} p={[x, 0.62, s * (bonnetW(x) - 0.002)]} s={[0.018, 0.15, 0.01]} r={[0, s * 0.09, 0]} sh={false} />))}
    {[0.5, 0.82].map((x) => [-1, 1].map((s) => <Piece key={`ct${x}${s}`} m={brass} g={SPH} p={[x, 0.49, s * (bonnetW(x) - 0.012)]} s={[0.022, 0.03, 0.012]} sh={false} />))}
    <Piece m={deep('#3c2618')} g={rbox(0.045, 0.4, 0.84, 0.02)} p={[0.215, 0.725, 0]} s={S1} />
    <Piece m={brass} g={rbox(0.05, 0.016, 0.85, 0.007)} p={[0.215, 0.927, 0]} s={S1} sh={false} />
    {[-0.1, -0.3].map((z) => <group key={'dl' + z}>
      <Piece m={brass} g={CYL} p={[0.187, 0.8, z]} s={[0.05, 0.02, 0.05]} r={AX} sh={false} />
      <Piece m={solid('#efe6cc')} g={CYL} p={[0.178, 0.8, z]} s={[0.04, 0.008, 0.04]} r={AX} sh={false} />
    </group>)}
    {/* the radiator: an arched brass shell, a core of upright tubes, a cap with wings */}
    <Piece m={brass} g={shell()} p={[0.915, 0.415, 0]} s={S1} />
    <Piece m={solid('#2c282e')} g={coreFace()} p={[1.002, 0.44, 0]} s={S1} sh={false} />
    {CORE_Z.map((z) => { const h = coreH(z); return <Piece key={'ct' + z} m={tube} g={CYL} p={[1.004, 0.452 + h / 2, z]} s={[0.0075, h, 0.0075]} sh={false} />; })}
    <Piece m={brass} g={SPH} p={[1.0, 0.8, 0]} s={[0.005, 0.027, 0.053]} sh={false} />
    <Piece m={solid('#1e3a6a')} g={SPH} p={[1.002, 0.8, 0]} s={[0.006, 0.02, 0.045]} sh={false} />
    <Piece m={brass} g={CYL} p={[0.95, 0.855, 0]} s={[0.03, 0.05, 0.03]} />
    <Piece m={brass} g={SPH} p={[0.95, 0.89, 0]} s={[0.022, 0.016, 0.07]} sh={false} />
    {/* headlamps on a brass bar: a domed drum, a rolled bezel, a lens, a chimney */}
    {[-1, 1].map((s) => <group key={'hl' + s}>
      <Piece m={brass} g={lampBody()} p={[LAMP[0], LAMP[1], s * LAMP[2]]} s={S1} r={FWD} />
      <Piece m={glass} g={SPH} p={[LAMP[0] + 0.062, LAMP[1], s * LAMP[2]]} s={[0.03, 0.09, 0.09]} sh={false} />
      <Piece m={brass} g={G('bezel', () => new THREE.TorusGeometry(0.097, 0.012, 8, 40))} p={[LAMP[0] + 0.064, LAMP[1], s * LAMP[2]]} s={S1} r={[0, Math.PI / 2, 0]} sh={false} />
      <Piece m={lit('#ffffff', '#c8c0a0')} g={SPH} p={[LAMP[0] + 0.083, LAMP[1] + 0.032, s * LAMP[2] - 0.03]} s={[0.005, 0.022, 0.03]} sh={false} />
      {lamps > 0 && <Sprite p={[LAMP[0] + 0.12, LAMP[1], s * LAMP[2]]} size={0.6 * lamps} col="#ffd27a" opacity={0.7} />}
      <Piece m={brass} g={CYL} p={[LAMP[0] - 0.02, LAMP[1] + 0.12, s * LAMP[2]]} s={[0.028, 0.05, 0.028]} />
      <Piece m={brass} g={CONE} p={[LAMP[0] - 0.02, LAMP[1] + 0.162, s * LAMP[2]]} s={[0.042, 0.035, 0.042]} sh={false} />
      {/* its bracket: an arm out of the radiator shell's side, a boss where it meets the lamp's back */}
      <Piece m={brass} g={CYL} p={[0.985, LAMP[1], s * (0.3 + LAMP[2]) / 2]} s={[0.014, LAMP[2] - 0.29, 0.014]} r={AZ} />
      <Piece m={brass} g={SPH} p={[0.985, LAMP[1], s * LAMP[2]]} s={[0.03, 0.03, 0.03]} sh={false} />
      {/* a side lamp on the scuttle's flank */}
      <Piece m={brass} g={rbox(0.06, 0.085, 0.06, 0.014)} p={[0.3, 0.84, s * 0.475]} s={S1} />
      <Piece m={glass} g={SPH} p={[0.332, 0.84, s * 0.475]} s={[0.008, 0.026, 0.022]} sh={false} />
      <Piece m={brass} g={CONE} p={[0.3, 0.9, s * 0.475]} s={[0.03, 0.04, 0.03]} sh={false} />
    </group>)}
    {children}
    {/* the starting crank at the front, low: a shaft out under the radiator and a handle bent up */}
    <Piece m={dark} g={CYL} p={[1.0, 0.372, 0]} s={[0.024, 0.46, 0.024]} r={AZ} />
    <Switch sw={sw} brass={brass} />
    <Piece m={brass} g={CYL} p={[1.03, 0.372, 0]} s={[0.036, 0.03, 0.036]} r={AX} sh={false} />
    <Piece m={crank} g={CYL} p={[1.09, 0.372, 0]} s={[0.014, 0.14, 0.014]} r={AX} />
    <Piece m={crank} g={SPH} p={[1.155, 0.372, 0]} s={[0.018, 0.018, 0.018]} sh={false} />
    <Piece m={crank} g={CYL} p={[1.155, 0.452, 0]} s={[0.014, 0.16, 0.014]} />
    <Piece m={crank} g={SPH} p={[1.155, 0.532, 0]} s={[0.018, 0.018, 0.018]} sh={false} />
    <Piece m={solid('#4a3222')} g={CYL} p={[1.155, 0.532, 0.045]} s={[0.021, 0.09, 0.021]} r={AZ} />
    {frost > 0 && <Piece m={solid('#f4f8fc')} g={SPH} p={[1.155, 0.556, 0.04]} s={[0.03 * frost, 0.01, 0.05]} sh={false} />}
    {/* the driver's side (the right): a raked column and a wooden wheel with brass spokes, low at his chest so it never
        crosses his mouth; a bulb horn; the brake lever outside the body */}
    <Piece m={dark} g={CYL} p={[0.12, 0.76, 0.2]} s={[0.02, 0.44, 0.02]} r={[0, 0, 0.9]} />
    <group position={[0.0, 0.9, 0.2]} rotation={[0, 0, 0.9]}>
      <Piece m={solid('#4a3222')} g={G('rim', () => new THREE.TorusGeometry(0.16, 0.018, 8, 28))} p={[0, 0, 0]} s={S1} r={AZ} />
      {[0, 1].map((i) => <Piece key={i} m={brass} p={[0, 0, 0]} s={[0.31, 0.012, 0.016]} r={[0, i * Math.PI / 2 + 0.6, 0]} sh={false} />)}
      <Piece m={brass} g={SPH} p={[0, 0.006, 0]} s={[0.03, 0.018, 0.03]} sh={false} />
    </group>
    <Piece m={brass} g={hornBell()} p={[0.2, 0.9, 0.53]} s={S1} r={[0, 0, -1.4]} />
    {/* the bell's dark throat (the bell is a one-sided shell: without it the mouth is a hoop you see through) */}
    <Piece m={deep('#3a2c12')} g={CYL} p={[0.2 + 0.246 * Math.sin(1.4), 0.9 + 0.246 * Math.cos(1.4), 0.53]} s={[0.064, 0.01, 0.064]} r={[0, 0, -1.4]} sh={false} />
    <Piece m={deep('#1c1408')} g={CYL} p={[0.2 + 0.25 * Math.sin(1.4), 0.9 + 0.25 * Math.cos(1.4), 0.53]} s={[0.03, 0.01, 0.03]} r={[0, 0, -1.4]} sh={false} />
    <Piece m={solid('#1e1a1a')} g={SPH} p={[0.15, 0.89, 0.53]} s={[0.05, 0.05, 0.05]} />
    <Piece m={brass} g={CYL} p={[-0.02, 0.68, 0.535]} s={[0.011, 0.36, 0.011]} r={[0, 0, -0.22]} />
    <Piece m={dark} g={SPH} p={[0.02, 0.86, 0.535]} s={[0.022, 0.03, 0.022]} sh={false} />
    {/* behind: the folded hood on its irons, a trunk strapped to a rack, a red tail lamp */}
    <Piece m={solid(k.canvas)} g={rbox(0.2, 0.15, 0.98, 0.065)} p={[-1.25, 0.97, 0]} s={S1} />
    {[-0.3, 0, 0.3].map((z) => <Piece key={'hs' + z} m={dark} g={rbox(0.215, 0.165, 0.036, 0.012)} p={[-1.25, 0.97, z]} s={S1} sh={false} />)}
    {[-1, 1].map((s) => <Piece key={'hi' + s} m={dark} g={CYL} p={[-1.0, 0.92, s * 0.53]} s={[0.012, 0.52, 0.012]} r={[0, 0, 1.36]} sh={false} />)}
    <Piece m={dark} p={[-1.26, 0.43, 0]} s={[0.26, 0.02, 0.56]} />
    <Piece m={shiny('#5e3a22')} g={rbox(0.24, 0.24, 0.6, 0.03)} p={[-1.27, 0.56, 0]} s={S1} />
    {[-0.17, 0.17].map((z) => <group key={'ts' + z}>
      <Piece m={solid('#c8a878')} g={rbox(0.25, 0.25, 0.04, 0.008)} p={[-1.27, 0.56, z]} s={S1} sh={false} />
      <Piece m={brass} p={[-1.396, 0.6, z]} s={[0.006, 0.03, 0.03]} sh={false} />
    </group>)}
    <Piece m={brass} g={CYL} p={[-1.17, 0.5, -0.4]} s={[0.03, 0.04, 0.03]} r={AX} sh={false} />
    <Piece m={lit('#c8281e', lamps > 0 ? '#ff4030' : '#5a1410')} g={SPH} p={[-1.195, 0.5, -0.4]} s={[0.01, 0.026, 0.026]} sh={false} />
    </group>
  </group>);
};
