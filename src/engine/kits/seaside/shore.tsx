// Seaside kit (kit-docs 40): the shore of a bright Victorian seaside town. x runs along the coast, the sea is at -z.
// The beach top is y 0 from the bank's edge (z 2) to the sea wall (z 16); the bank slopes down to the seabed (y -3 at
// z -18). The promenade is 1.4 m up behind the wall with the painted house row behind it; the pier runs out to sea in the
// west (x -34); the chalk cliffs stand east of x 52 with a low sand shelf at their foot (y -2.2, the tide covers it).
// Everything time-driven takes t (seconds) or a state value, so the story decides what happens when.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {GlbSkyDome, type GlbSkyKind} from '../alpine/sketchfab';
import {GroundShade} from '../shade';
import {ChimneySmoke} from '../../fx/fx';
import {BOX, CYL, BALL, lam, flat, paint, rnd, shingle, wetSand, chalk, planks, stripes, paving, waves, foam, type V3} from './paint';
import {Meshy, HUT_HUES, REAL} from './meshy';

export const BEACH_Z0 = 2, BEACH_Z1 = 16, BANK_Z = -18, SEABED_Y = -3;
export const TIDE = {low: -2.4, high: -0.25};
export const PROM_Y = 1.4, PROM_Z1 = 24;
export const PIER_X = -34, PIER_Y = 1.7;
export const CLIFF_X = 52, CLIFF_Z = 3, SHELF_Y = -2.2, CLIFF_H = 15;
/** the ground under the beach and the bank at z (west of the cliffs) */
export const groundY = (z: number): number => (z >= BEACH_Z0 ? 0 : z <= BANK_Z ? SEABED_Y : SEABED_Y * (BEACH_Z0 - z) / (BEACH_Z0 - BANK_Z));
/** where the sea at this level meets the bank */
export const waterlineZ = (level: number): number => BEACH_Z0 + Math.max(SEABED_Y, Math.min(0, level)) * (BEACH_Z0 - BANK_Z) / -SEABED_Y;
/** the tide between low (0) and high (1); up to 1.3 a spring tide over the shingle's toe (video 23's "chest high":
 *  keep the beach out of those frames, the sea's plane ends at z 3) */
export const tideAt = (k: number): number => TIDE.low + (TIDE.high - TIDE.low) * Math.max(0, Math.min(1.3, k));
const QUIET = {inkOff: true};

/** a rod from a to b (radius r) */
export const Rod: React.FC<{a: V3; b: V3; r: number; m: THREE.Material; sh?: boolean}> = ({a, b, r, m, sh = true}) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return <mesh geometry={CYL} material={m} position={A.add(B).multiplyScalar(0.5)} quaternion={q} scale={[r, L, r]} castShadow={sh} />;
};

// ---------------------------------------------------------------- the sky: dome, drifting clouds, the sun's disc, the squall
const CLOUDS: [number, number, number, number][] = [[-170, 72, -250, 1.3], [-50, 88, -290, 1.0], [80, 70, -260, 1.5], [200, 92, -300, 1.1], [20, 60, -220, 0.8], [140, 64, 180, 1.2], [-120, 80, 200, 1.0]];
export const SeasideSky: React.FC<{t: number; sky?: GlbSkyKind; sun: V3; cam: THREE.Vector3; squall?: number}> = ({t, sky = 'day', sun, cam, squall = 0}) => {
  const white = useMemo(() => new THREE.MeshLambertMaterial({color: '#ffffff', emissive: '#d4dfee', fog: false}), []);
  const dark = useMemo(() => new THREE.MeshLambertMaterial({color: '#5f6d84', emissive: '#2b3447', fog: false}), []);
  const disc = useMemo(() => new THREE.MeshBasicMaterial({color: new THREE.Color(3.2, 2.9, 2.2), fog: false, toneMapped: false}), []);
  const halo = useMemo(() => new THREE.MeshBasicMaterial({color: '#fff1c4', fog: false, transparent: true, opacity: 0.16, depthWrite: false}), []);
  const s =new THREE.Vector3(...sun).normalize().multiplyScalar(270).add(new THREE.Vector3(cam.x, 0, cam.z));
  const cloudDrift = t * 1.6;   // the clouds drift slowly east
  return (<group userData={QUIET}>
    <GlbSkyDome x={0} sky={sky} />
    {squall < 0.5 && CLOUDS.map(([x, y, z, k], i) => <group key={i} position={[((x + cloudDrift * (0.7 + 0.3 * rnd(i)) + 300) % 600) - 300, y, z]} scale={k}>
      {[[-14, 0, 0, 12], [0, 4, 2, 16], [15, 0, -1, 12], [6, -4, 4, 10], [-6, -4, 3, 10]].map(([a, b, c, r], j) =>
        <mesh key={j} material={white} position={[a, b, c]} scale={[1, 0.6, 0.7]}><sphereGeometry args={[r, 14, 10]} /></mesh>)}</group>)}
    {/* the squall: a dark cloud bank rolling in from the sea (0 = none), the low sun still under its edge */}
    {/* (stills review 2026-12-23, B12/B42) low enough to fill the upper sky of a near-level MS (its base about 8 degrees
        up at 150 m): at 54 m and higher it sat above the frame and the storm read as a calm blue day */}
    {squall > 0.02 && Array.from({length: 39}, (_, i) => <mesh key={'q' + i} material={dark}
      position={[cam.x - 150 + (i % 13) * 25 + 8 * Math.sin(t * 0.3 + i), 70 - 40 * squall + 12 * rnd(i) + 14 * Math.floor(i / 13), cam.z - 150 + 30 * rnd(i + 4) - 40 * Math.floor(i / 13)]} scale={[1.5, 0.7, 1]}><sphereGeometry args={[20 + 8 * rnd(i + 8), 14, 10]} /></mesh>)}
    {/* the sun: a disc you can see, with a soft halo */}
    <mesh geometry={BALL} material={halo} position={s} scale={26} />
    <mesh geometry={BALL} material={disc} position={s} scale={9} />
  </group>);
};

// ---------------------------------------------------------------- the sea: surface, whitecaps, the surf line
const CAPS = Array.from({length: 70}, (_, i) => [-150 + rnd(i) * 300, -8 - rnd(i + 5) * 150, 1.4 + rnd(i + 9) * 2.4] as V3);
/** the sea plane's alpha down its length (canvas bottom = the shore at z 3, top = 1200 m out): 0.35 at the shore,
 *  opaque from 35 m out (119 rows of 4096) */
const shallowRamp = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  const band = Math.round(h * 35 / 1203), gr = g.createLinearGradient(0, h, 0, h - band);
  gr.addColorStop(0, 'rgb(89,89,89)'); gr.addColorStop(1, 'rgb(255,255,255)');
  g.fillStyle = gr; g.fillRect(0, h - band, w, band);
};
/** (video 23 round 3, B21 f268) the sea takes no shadow-map shadows: the pier's lay on it hard, as on a floor.
 *  clear false: an opaque sea (video 23 f1023: on the coast line the see-through water showed the seabed's trench and
 *  rails as a flat brown floor under the car) */
export const Sea: React.FC<{t: number; level: number; storm?: number; col?: string; clear?: boolean}> = ({t, level, storm = 0, col = '#19b6c9', clear = true}) => {
  // (video 23 stills review, B21 f268) see-through shallows: the alpha ramps from 0.45 at the shore (z 3) to opaque
  // 22 m out, so the rails, the stone blocks and the trucks' wheels show under the water near the beach (the opaque
  // plane hid every rail under the sea and the seaward trucks stood on a flat blue floor)
  const sea = useMemo(() => { const a = paint('seaShallow', 4, 4096, shallowRamp); a.colorSpace = THREE.NoColorSpace;
    a.wrapS = a.wrapT = THREE.ClampToEdgeWrapping;
    return new THREE.MeshLambertMaterial({map: paint('seaWaves', 512, 512, waves, [70, 35]), alphaMap: a, transparent: true}); }, []);
  const solid = useMemo(() => new THREE.MeshLambertMaterial({map: sea.map}), [sea]);
  const seaDrift = t * 0.012 * (1 + 3 * storm);   // the surface pattern slides shoreward
  sea.color.set(col).lerp(new THREE.Color('#3d5a68'), storm * 0.75); sea.map!.offset.set(seaDrift * 0.6, seaDrift);
  solid.color.copy(sea.color);
  // (f268) the foam painted at 4x (2048 x 256): at 512 x 64 its blobs read as stair-step blocks close to the lens
  const cap = useMemo(() => new THREE.MeshBasicMaterial({map: paint('seaCap4', 2048, 256, foam), transparent: true, depthWrite: false, opacity: 0.75}), []);
  const edge = useMemo(() => new THREE.MeshBasicMaterial({map: paint('seaEdge4', 2048, 256, foam, [26, 1]), transparent: true, depthWrite: false, opacity: 0.85}), []);
  const surf = 0.55 * Math.sin(t * 1.5) * (1 + storm);   // the surf line washes up the bank and back
  edge.map!.offset.x = t * 0.03;
  const wz = waterlineZ(level), n = storm > 0.3 ? CAPS.length : 26;
  return (<group userData={QUIET}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, level, -598.5]} material={clear ? sea : solid}><planeGeometry args={[2400, 1203]} /></mesh>
    {[0, 1.1, 2.4].map((d, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[(CLIFF_X - 200) / 2, level + 0.03 + i * 0.004, wz - d - 0.5 + surf * (1 - i * 0.3)]} material={edge} scale={[CLIFF_X + 200, 1.3 - i * 0.25 + 0.5 * storm, 1]}><planeGeometry args={[1, 1]} /></mesh>)}
    {/* foam at the cliff foot once the tide reaches it */}
    {level > SHELF_Y + 0.1 && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[CLIFF_X + 100, level + 0.03, CLIFF_Z - 0.7 + surf * 0.3]} material={edge} scale={[200, 1.3, 1]}><planeGeometry args={[1, 1]} /></mesh>}
    {CAPS.slice(0, n).map(([x, z, w], i) => { const caps = ((x + t * (1.2 + 3 * storm) * (0.6 + rnd(i))) % 300 + 300) % 300 - 150;   // whitecaps drift along the coast
      return <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} material={cap} position={[caps, level + 0.04, Math.round(z / 9) * 9 + rnd(i + 2) * 2]} scale={[0.6 * w * (1 + 0.8 * storm), 0.5 + 0.5 * storm, 1]}><planeGeometry args={[1, 1]} /></mesh>; })}
  </group>);
};

// ---------------------------------------------------------------- the beach, the bank, the seabed, the far headland
export const Beach: React.FC = () => {
  const top = lam('ssShingle', {map: paint('ssShingle', 512, 512, shingle, [90, 5])});
  const bank = lam('ssBank', {map: paint('ssBank', 256, 512, wetSand, [60, 1])});
  const bed = lam('ssBed', {color: '#b99a66'});
  const L = Math.hypot(BEACH_Z0 - BANK_Z, SEABED_Y), a = Math.atan2(-SEABED_Y, BEACH_Z0 - BANK_Z);
  return (<group userData={QUIET}>
    <mesh geometry={BOX} material={top} position={[(CLIFF_X - 260) / 2, -1.5, (BEACH_Z0 + BEACH_Z1) / 2]} scale={[CLIFF_X + 260, 3, BEACH_Z1 - BEACH_Z0]} receiveShadow />
    <mesh geometry={BOX} material={bank} position={[(CLIFF_X - 260) / 2, SEABED_Y / 2 - 0.2 * Math.cos(a), (BEACH_Z0 + BANK_Z) / 2 - 0.2 * Math.sin(a)]} rotation={[-a, 0, 0]} scale={[CLIFF_X + 260, 0.4, L]} receiveShadow />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SEABED_Y, -300]} material={bed} receiveShadow><planeGeometry args={[1400, 640]} /></mesh>
    {/* green headlands far out, so the sea never ends in an empty line */}
    {[[-240, -260, 50], [-110, -290, 34], [230, -250, 44]].map(([x, z, r], i) => <mesh key={i} material={flat('#86b09a')} position={[x, SEABED_Y - r * 0.8, z]} scale={[1.9, 1, 1]}><sphereGeometry args={[r, 20, 10]} /></mesh>)}
  </group>);
};

// ---------------------------------------------------------------- the chalk cliffs east of the town, the sand shelf at their foot
/** the Meshy chalk cliff section in model units: its width, and how far its rock face stands in front of its middle
 *  (the fallen rocks at its foot reach further); CLIFF_BASE is where its foot stands (just under the sand shelf) */
export const CLIFF_SEC = {w: 1.535, face: 0.29, n: 15}, CLIFF_BASE = SHELF_Y - 0.3;
/** the far headland: the coast curving out to sea east of the town, the same Meshy chalk sections 2.3 times as tall
 *  (40 m) on an arc round the bay (its middle, its radius, the sections' angles in degrees from due east round to the
 *  sea), their faces to the bay */
export const FAR_HEAD = {c:[130, -30] as [number, number], r: 135, deg: [-12, 0.7, 13.4, 26.1, 38.8, 51.5, 64.2, 76.9, 89.6, 102.3], s: 2.3};
export const Cliffs: React.FC<{t: number}> = ({t}) => {
  const face = lam('ssChalk', {map: paint('ssChalk', 512, 512, chalk, [9, 1]), emissive: '#8f949c', emissiveIntensity: 0.4});
  const grass = flat('#6fb24a'), sand = lam('ssShelf', {map: paint('ssBank', 256, 512, wetSand, [30, 1])});
  const millTurn = t * 0.9;   // the windmill's sails turn on the cliff top
  const u = REAL.cliff, pitch = CLIFF_SEC.w * u * 0.96, spur = 0.68, us = u * spur;
  return (<group userData={QUIET}>
    {/* the white wall: Meshy chalk cliff sections (sheer folded chalk, a grass cap, fallen rocks at the foot) side by
        side, their faces to the sea; the land behind them is one plain mass under a grass top */}
    {Array.from({length: CLIFF_SEC.n}, (_, i) => { const k = 1 + 0.07 * (rnd(i + 31) - 0.5);
      return <Meshy key={'cl' + i} k="cliff" p={[CLIFF_X + 9 + pitch * i, CLIFF_BASE, CLIFF_Z + CLIFF_SEC.face * u * k + 0.5 * rnd(i + 17)]} rotY={Math.PI} s={k} />; })}
    <mesh geometry={BOX} material={face} position={[CLIFF_X + 110, (CLIFF_H + SEABED_Y) / 2, CLIFF_Z + 33.5]} scale={[220, CLIFF_H - SEABED_Y, 55]} receiveShadow />
    <mesh geometry={BOX} material={grass} position={[CLIFF_X + 110, CLIFF_H + 0.15, CLIFF_Z + 33.4]} scale={[221, 0.7, 55.6]} receiveShadow />
    {/* the headland spur at the town end (two smaller sections, one facing the town, one the sea): it hides the step
        from the beach down to the shelf and leaves no way round at high tide */}
    <Meshy k="cliff" p={[CLIFF_X - 3.5 + CLIFF_SEC.face * us, CLIFF_BASE, -2.5]} rotY={-Math.PI / 2} s={spur} />
    <Meshy k="cliff" p={[CLIFF_X + 2.5, CLIFF_BASE, -8.2 + CLIFF_SEC.face * us]} rotY={Math.PI} s={spur} />
    <mesh geometry={BOX} material={face} position={[CLIFF_X + 3.2, (CLIFF_H * 0.6 + SEABED_Y) / 2, -1.5]} scale={[5, CLIFF_H * 0.6 - SEABED_Y, 9.4]} receiveShadow />
    {/* the west end: a grassy slope down to the town */}
    <mesh geometry={BOX} material={grass} position={[CLIFF_X - 6, CLIFF_H / 2 - 1.5, CLIFF_Z + 40]} rotation={[0, 0, 1.0]} scale={[22, 1, 38]} receiveShadow />
    {/* the sand shelf at the foot (the tide covers it) */}
    <mesh geometry={BOX} material={sand} position={[CLIFF_X + 110, SHELF_Y - 0.5, CLIFF_Z - 10]} scale={[220, 1, 22]} receiveShadow />
    {/* the far headland the coast curves out to */}
    {FAR_HEAD.deg.map((d, i) => { const f = d * Math.PI / 180, hx = FAR_HEAD.c[0] + FAR_HEAD.r * Math.cos(f), hz = FAR_HEAD.c[1] - FAR_HEAD.r * Math.sin(f);
      return <Meshy key={'fh' + i} k="cliff" p={[hx, CLIFF_BASE - 2, hz]} rotY={Math.atan2(FAR_HEAD.c[0] - hx, FAR_HEAD.c[1] - hz)} s={FAR_HEAD.s * (1 + 0.1 * (rnd(i + 41) - 0.5))} sh={false} />; })}
    {/* a white windmill on the top */}
    <group position={[CLIFF_X + 34, CLIFF_H + 0.6, CLIFF_Z + 14]}>
      <mesh material={flat('#f3ead8')} position={[0, 3.2, 0]} castShadow><cylinderGeometry args={[1.5, 2.3, 6.4, 10]} /></mesh>
      <mesh material={flat('#3f5f8a')} position={[0, 7.1, 0]} castShadow><coneGeometry args={[1.8, 1.6, 10]} /></mesh>
      <group position={[0, 6.2, -2.0]} rotation={[0, 0, millTurn]}>
        {[0, 1, 2, 3].map((k) => <mesh key={k} geometry={BOX} material={flat('#fff8e8')} rotation={[0, 0, k * Math.PI / 2]} position={[Math.cos(k * Math.PI / 2 + Math.PI / 2) * 2.6, Math.sin(k * Math.PI / 2 + Math.PI / 2) * 2.6, 0]} scale={[1.0, 5.0, 0.08]} />)}
      </group>
    </group>
  </group>);
};

// ---------------------------------------------------------------- the promenade: sea wall, paving, railing, lamps with bunting, the house row
const BUNT = ['#f2a03a', '#3f9fd8', '#f4d24a', '#5fbf7a', '#ef7fa6'];
/** a string of little flags between two points, fluttering */
export const Bunting: React.FC<{a: V3; b: V3; t: number; n?: number}> = ({a, b, t, n = 14}) => {
  const at = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 0.5 * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u];   // the string sags half a metre
  return (<group userData={QUIET}>
    {Array.from({length: 8}, (_, i) => <Rod key={'s' + i} a={at(i / 8)} b={at((i + 1) / 8)} r={0.012} m={flat('#f4efe4')} sh={false} />)}
    {Array.from({length: n}, (_, i) => { const q = at((i + 0.5) / n);
      return <mesh key={i} material={lam('bunt' + i % 5, {color: BUNT[i % 5], side: THREE.DoubleSide})} position={[q[0], q[1] - 0.15, q[2]]}
        rotation={[0.35 * Math.sin(t * 5 + i * 1.3), 0, Math.PI]} scale={[1, 1, 0.2]}><coneGeometry args={[0.13, 0.3, 3]} /></mesh>; })}
  </group>);
};
/** the seafront terrace: the Meshy terrace house (a three-storey stucco house with bow windows, a balcony under a
 *  striped canopy, a slate roof and brick chimneys; 12 m to its chimney tops) side by side, each a recoloured copy
 *  (pink, apricot, mint, sky blue, lilac) a little taller or shorter than its neighbour. In model units: its width
 *  and depth; the turn that puts its front door to the sea */
export const HOUSE = {w: 0.886, d: 1.001, yaw: Math.PI, n: 22, x0: -92};
export const HOUSE_ORDER = [0, 2, 1, 3, 4, 1, 0, 3, 2, 4];
/** where the cafe stands on the promenade (in front of the house row), and the turn that puts its front to the sea */
export const CAFE: V3 = [9.6, PROM_Y, PROM_Z1 - 2.0], CAFE_YAW = Math.PI;
export const LAMP_X = [-78, -66, -54, -42, -30, -18, -6, 6, 18, 30, 42];
/** where the steps go down from the promenade to the beach (the railing opens there) */
export const STEPS_X = 13.5;
export const Promenade: React.FC<{t: number}> = ({t}) => {
  const wall = lam('ssWall', {map: paint('ssWall', 256, 64, planks('#e2d3b6', '#d5c4a4'), [120, 2])});
  const deck = lam('ssPave', {map: paint('ssPave', 256, 256, paving, [70, 3])});
  const rail = flat('#2fa7a0'), X0 = -200, W = CLIFF_X - 4 - X0, XC = X0 + W / 2;
  let x = HOUSE.x0;
  const houses = Array.from({length: HOUSE.n}, (_, i) => { const s = 0.94 + 0.14 * rnd(i + 11), w = HOUSE.w * REAL.house * s, h = {k: 'house' + HOUSE_ORDER[i % HOUSE_ORDER.length], s, x: x + w / 2}; x += w - 0.05; return h; });
  return (<group>
    <group userData={QUIET}>
      <mesh geometry={BOX} material={wall} position={[XC, PROM_Y / 2 - 0.2, BEACH_Z1 + 0.3]} scale={[W, PROM_Y + 0.4, 0.6]} castShadow receiveShadow />
      <mesh geometry={BOX} material={flat('#f1e6cf')} position={[XC, PROM_Y + 0.06, BEACH_Z1 + 0.3]} scale={[W, 0.14, 0.8]} receiveShadow />
      <mesh geometry={BOX} material={deck} position={[XC, PROM_Y / 2, (BEACH_Z1 + 0.6 + 70) / 2]} scale={[W, PROM_Y, 70 - BEACH_Z1 - 0.6]} receiveShadow />
      {/* the railing along the wall, painted turquoise */}
      {([[X0, STEPS_X - 1.75], [STEPS_X + 1.75, X0 + W]] as [number, number][]).map(([a, b], i) => <group key={'r' + i}>
        <mesh geometry={BOX} material={rail} position={[(a + b) / 2, PROM_Y + 1.05, BEACH_Z1 + 0.3]} scale={[b - a, 0.08, 0.1]} castShadow />
        <mesh geometry={BOX} material={rail} position={[(a + b) / 2, PROM_Y + 0.6, BEACH_Z1 + 0.3]} scale={[b - a, 0.05, 0.06]} />
      </group>)}
      {Array.from({length: 84}, (_, i) => X0 + 2 + i * 3).filter((px) => Math.abs(px - STEPS_X) > 1.7).map((px) => <mesh key={px} geometry={BOX} material={rail} position={[px, PROM_Y + 0.55, BEACH_Z1 + 0.3]} scale={[0.09, 1.0, 0.09]} castShadow />)}
      {[-1.75, 1.75].map((dx) => <mesh key={dx} geometry={BOX} material={rail} position={[STEPS_X + dx, PROM_Y + 0.55, BEACH_Z1 + 0.3]} scale={[0.12, 1.1, 0.12]} castShadow />)}
      {/* steps down to the beach, through a gap in the railing */}
      {[0, 1, 2, 3, 4, 5].map((k) => <mesh key={'s' + k} geometry={BOX} material={flat('#e6d8bd')} position={[STEPS_X, 0.115 + k * 0.23, BEACH_Z1 - 0.2 - (5 - k) * 0.32]} scale={[3.3, 0.23, 0.36]} castShadow receiveShadow />)}
    </group>
    {/* cast-iron lamp posts (the Meshy lamp), bunting strung between them */}
    {LAMP_X.map((lx, i) => <Meshy key={'l' + i} k="lamp" p={[lx, PROM_Y, BEACH_Z1 + 1.3]} shade={[0.8, 0.8]} />)}
    {LAMP_X.slice(0, -1).map((lx, i) => <Bunting key={'b' + i} a={[lx, PROM_Y + 3.6, BEACH_Z1 + 1.3]} b={[LAMP_X[i + 1], PROM_Y + 3.6, BEACH_Z1 + 1.3]} t={t + i} />)}
    {/* the painted house row, its shops facing the sea */}
    {houses.map((h, i) => <Meshy key={'h' + i} k={h.k} p={[h.x, PROM_Y, PROM_Z1 + 0.6 + HOUSE.d * REAL.house / 2]} rotY={HOUSE.yaw} s={h.s} />)}
    {[-70, -31, 4, 33].map((hx, i) => <ChimneySmoke key={'c' + i} p={[hx, PROM_Y + 13.5, PROM_Z1 + 5]} t={t + i * 1.7} size={0.5} rise={3.4} seed={i + 2} />)}
    {/* the cafe (the Meshy model: striped awning on brass poles, a table and bentwood chairs), its front to the sea,
        a pennant on its roof */}
    <Meshy k="cafe" p={CAFE} rotY={CAFE_YAW} shade={[5.6, 5.0]} />
    <PierFlag p={[CAFE[0] - 1.2, CAFE[1] + 4.3, CAFE[2]]} t={t + 1.3} col="#f28a4a" h={1.6} />
  </group>);
};

// ---------------------------------------------------------------- the pier: deck on iron piles, railing, kiosks, a pavilion at its head, flags
/** a pennant on a pole (origin at the pole's foot), flying in the sea wind */
export const PierFlag: React.FC<{p: V3; t: number; col: string; h?: number; s?: number}> = ({p, t, col, h = 3, s = 1}) => (<group position={p} userData={QUIET}>
  <mesh geometry={CYL} material={flat('#f4efe4')} position={[0, h / 2, 0]} scale={[0.035, h, 0.035]} />
  <mesh geometry={BALL} material={flat('#f4c63a')} position={[0, h + 0.04, 0]} scale={0.06} />
  <group position={[0.02, h - 0.28 * s, 0]} rotation={[0, 0.3 * Math.sin(t * 2.2 + p[0] + p[2]), -0.08]} scale={[1.2 * s, 0.5 * s, 1]}><PennantCloth t={t + p[0]} col={col} amp={0.14 * s} /></group>
</group>);
const PENNANT_N = 8;
/** a pennant's cloth: a long tapering triangle (1 long, 1 high at its hoist on x 0) that ripples from hoist to tip */
export const PennantCloth: React.FC<{t: number; col: string; amp?: number}> = ({t, col, amp = 0.14}) => {
  const g = useMemo(() => { const geo = new THREE.BufferGeometry(), idx: number[] = [];
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((PENNANT_N + 1) * 6), 3));
    for (let i = 0; i < PENNANT_N; i++) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    geo.setIndex(idx); return geo; }, []);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i <= PENNANT_N; i++) { const u = i / PENNANT_N, flutter = amp * u * Math.sin(t * 6 - u * 5), half = 0.5 * (1 - 0.9 * u);   // the ripple runs out to the tip
    pos.setXYZ(2 * i, u, half, flutter); pos.setXYZ(2 * i + 1, u, -half, flutter); }
  pos.needsUpdate = true; g.computeVertexNormals();
  return <mesh geometry={g} material={lam('flag' + col, {color: col, side: THREE.DoubleSide})} />;
};
export const PIER_Z0 = -52, PAVILION_YAW = 0;
/** the Meshy pier section in model units: its length, and how high its deck's top stands above its feet */
export const PIER_SEC = {len: 1.903, top: 0.74, n: 7};
export const Pier: React.FC<{t: number}> = ({t}) => {
  const deck = lam('ssPier', {map: paint('ssPier', 256, 64, planks('#c9a678', '#b8935f'), [2, 30])});
  const iron = flat('#7d8894');
  const L = BEACH_Z1 + 1 - PIER_Z0, step = L / PIER_SEC.n, u = step / PIER_SEC.len;   // the sections are sized to meet end to end
  return (<group position={[PIER_X, 0, 0]}>
    {/* the walk: Meshy pier sections (plank deck, white cast-iron railings, iron legs) joined end to end */}
    {Array.from({length: PIER_SEC.n}, (_, i) => <Meshy key={'ps' + i} k="pier" p={[0, PIER_Y - PIER_SEC.top * u, BEACH_Z1 + 1 - step * (i + 0.5)]} rotY={Math.PI / 2} s={u / REAL.pier} />)}
    <group userData={QUIET}>
      {/* the pier head: a wider deck for the pavilion, on iron piles */}
      <mesh geometry={BOX} material={deck} position={[0, PIER_Y - 0.14, PIER_Z0 + 6]} scale={[10, 0.24, 10]} castShadow receiveShadow />
      {[[-4.4, -4.4], [4.4, -4.4], [-4.4, 4.4], [4.4, 4.4]].map(([px, pz], i) => <Rod key={i} a={[px, groundY(PIER_Z0 + 6 + pz), PIER_Z0 + 6 + pz]} b={[px, PIER_Y - 0.2, PIER_Z0 + 6 + pz]} r={0.16} m={iron} />)}
    </group>
    {/* the pavilion at the pier head, two striped kiosks half way out (Meshy models; bathing huts belong on the beach) */}
    <Meshy k="pavilion" p={[0, PIER_Y, PIER_Z0 + 6]} rotY={PAVILION_YAW} />
    <Meshy k="kiosk" p={[-1.6, PIER_Y, -8]} rotY={Math.PI / 2} s={0.8} /><Meshy k="kiosk" p={[1.6, PIER_Y, -24]} rotY={-Math.PI / 2} s={0.8} />
    <PierFlag p={[0, PIER_Y + 9.1, PIER_Z0 + 6]} t={t} col="#f4d24a" h={2.6} s={1.5} />
    {[-40, -30, -16, -2, 10].map((z, i) => <PierFlag key={i} p={[i % 2 ? 2.3 : -2.3, PIER_Y + 1, z]} t={t + i} col={BUNT[i % 5]} h={2.6} />)}
  </group>);
};

// ---------------------------------------------------------------- bathing huts, the rails into the sea
/** the turn that puts the Meshy hut's door to the sea (-z) */
export const HUT_YAW = 0;
/** a striped bathing hut (the Meshy model; v picks one of its recoloured copies), its door to the sea; origin on the shingle */
export const BathingHut: React.FC<{p: V3; v?: number; rotY?: number}> = ({p, v = 0, rotY = 0}) => (
  <Meshy k={'hut' + (v % HUT_HUES.length)} p={p} rotY={rotY + HUT_YAW} shade={[2.4, 2.8]} />);
export const HUT_X = [-25, -22, -19, -16, -13, 9.6, 17.4, 20.2, 23, 25.8];
export const Huts: React.FC = () => <>{HUT_X.map((hx, i) => <BathingHut key={i} p={[hx, 0, 12.4 + 0.5 * rnd(i)]} v={i} rotY={0.12 * (rnd(i + 3) - 0.5)} />)}</>;

export const RAIL_GAUGE = 3.4;
/** the coast line: level rails along the shore (world x) where the bank is as deep as the sand shelf under the cliffs */
export const COAST_Z = BEACH_Z0 + SHELF_Y * (BEACH_Z0 - BANK_Z) / -SEABED_Y;
/** the Meshy rail section (one steel rail bolted on three stone blocks, seaweed on them; its rail lies along the
 *  model's x): its length in metres, how deep its blocks sit in the shingle, where the rails begin on the shingle (the
 *  buffers; open beach landward of them), and the stretch of the coast line (world x) laid with it (the rest lies
 *  under the sea or far off: a plain steel bar) */
export const RAIL_SEC = {len: 1.904 * REAL.rail * 0.985, sink: 0.27, head: 9.4, coast: [56, 114]};
/** a buffer stop at the head of each rail (the Meshy model: a red and white timber beam on black iron posts, two steel
 *  buffers, a brass lantern; 1.7 m wide): the turn that puts its buffers to the sea, how far behind the rail's end it stands */
export const BUFFER = {yaw: Math.PI, back: 0.7};
/** the rail's top above the ground: the car's wheels run on it */
export const RAIL_TOP = 0.6;
/** the beach rails' sections [z, y, tilt] of their middles, from the buffers across the shingle and down the bank to
 *  the coast line: each section is the chord of the ground between its two ends, so the ends meet in one line (with
 *  level sections then sloped ones the first sloped section stood 0.15 m proud: the rail broke into steps) */
export const railSecs = (): [number, number, number][] => {
  const L = RAIL_SEC.len, out: [number, number, number][] = [];
  for (let z0 = RAIL_SEC.head; z0 > COAST_Z - 1;) {
    let z1 = z0 - L;
    for (let k = 0; k < 3; k++) z1 = z0 - L * Math.cos(Math.atan2(groundY(z0) - groundY(z1), z0 - z1));   // the chord's run
    const y0 = groundY(z0), y1 = groundY(z1);
    out.push([(z0 + z1) / 2, (y0 + y1) / 2, -Math.atan2(y0 - y1, z0 - z1)]);
    z0 = z1;
  }
  return out;
};
/** the two rails on stone blocks: across the shingle and down the bank (x 0), then the coast line east under the cliffs */
export const Rails: React.FC<{x?: number}> = ({x = 0}) => {
  const steel = flat('#8a929c'), L = RAIL_SEC.len, hw = RAIL_GAUGE / 2, Z0 = RAIL_SEC.head, secs = railSecs();
  const [c0, c1] = RAIL_SEC.coast, nCoast = Math.ceil((c1 - c0) / L), cEnd = c0 + nCoast * L;
  return (<group position={[x, 0, 0]} userData={QUIET}>
    {secs.map(([z, y, tilt], i) => [-1, 1].map((s) => <Meshy key={i + ':' + s} k="rail" p={[s * hw, y - RAIL_SEC.sink, z]} rotY={Math.PI / 2} rot={[0, 0, tilt]} />))}
    {/* the coast line: from the foot of the bank east, past the cliffs */}
    {Array.from({length: nCoast}, (_, i) => [-1, 1].map((s) => <Meshy key={'c' + i + ':' + s} k="rail" p={[c0 + (i + 0.5) * L - x, SHELF_Y - RAIL_SEC.sink, COAST_Z + s * hw]} sh={false} />))}
    {([[-1, c0], [cEnd, 252]] as [number, number][]).map(([x0, x1], i) => [-1, 1].map((s) => <mesh key={'cr' + i + ':' + s} geometry={BOX} material={steel} position={[(x0 + x1) / 2 - x, SHELF_Y + RAIL_TOP - 0.1, COAST_Z + s * hw]} scale={[x1 - x0, 0.2, 0.12]} />))}
    {/* buffers at the landward end */}
    {[-1, 1].map((s) => <Meshy key={'bf' + s} k="buffer" p={[s * hw, 0, Z0 + BUFFER.back]} rotY={BUFFER.yaw} shade={[1.9, 1.7]} />)}
  </group>);
};
