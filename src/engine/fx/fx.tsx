// Story effects (kit-docs 23, contact effects): what the world does when two things touch, and the traces moving things
// leave. Every piece is a pure function of the voice clock (seconds) and a seed, so stills, renders and the flicker gate
// agree; nothing reads Math.random() or the wall clock. A piece draws nothing before its moment or after its life, so it
// can stay mounted for the whole beat. Place them in a video's SetAfter (it gets the camera position for the pieces that
// face the camera).
//   Puff          one burst of outlined cloud balls that pop, drift and shrink (dust, smoke, steam)
//   StepDust      a small puff at every step along a moving thing's path (hooves, feet, wheels)
//   Exhaust       dark puffs from a running engine's pipe
//   Impact        a star and a growing ring at a contact point, facing the camera
//   Chips         bits that fly out, spin and fall (wood, stone, gravel)
//   Sparks        a fan of bright streaks
//   Cracks        jagged cracks on the ground that grow and stay
//   Stars         stars circling a dazed head
//   Birds         a few birds crossing the sky
//   ChimneySmoke  slow puffs rising from a chimney
//   Snowfall      flakes falling through a box round the action
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Piece, solid, lit} from '../kits/room/room';
import {NOINK} from '../look/ink';
import type {V3} from '../core/clock';
import {SZ_ON} from '../look/sz';

const SPH = new THREE.SphereGeometry(1, 14, 10);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const RING = new THREE.RingGeometry(0.84, 1, 44);
const FLAKE = new THREE.SphereGeometry(1, 6, 4);
/** a flat star with `n` spikes (outer radius 1, inner `inner`), in the xy plane */
const starGeo = (n: number, inner: number) => {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, r = i % 2 ? inner : 1; if (i) s.lineTo(Math.sin(a) * r, Math.cos(a) * r); else s.moveTo(Math.sin(a) * r, Math.cos(a) * r); }
  s.closePath();
  return new THREE.ShapeGeometry(s);
};
const BURST = starGeo(8, 0.36), STAR5 = starGeo(5, 0.45);
const X_AXIS = new THREE.Vector3(1, 0, 0);

/** a fixed pseudo-random number 0..1 for (seed, i) */
export const rnd = (seed: number, i: number) => { const x = Math.sin(seed * 127.1 + i * 311.7 + 0.5) * 43758.5453; return x - Math.floor(x); };
const cl = (x: number) => Math.max(0, Math.min(1, x));
const easeOut = (u: number) => 1 - (1 - u) ** 3;

/** the colour of a puff (flat, unlit: a puff is soft haze, never a shaded ball) */
export const PUFF_COLS = {dust: '#e4d6b4', smoke: '#f2efe8', exhaust: '#4c4c56', snow: '#dfe8fa', steam: '#f6f8ff'} as const;
export type PuffCol = keyof typeof PUFF_COLS;
const PUFF_BALL = new THREE.SphereGeometry(1, 24, 16);
/** a puff ball has no edge: its opacity falls to nothing where the ball turns away from the camera (a flat see-through
 *  ball reads as a disc, a lens mark) */
const soften = (sh: {vertexShader: string; fragmentShader: string}) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vRim;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvRim = max(0.0, dot(normalize(normalMatrix * normal), normalize(-mvPosition.xyz)));');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRim;')
    .replace('#include <opaque_fragment>', 'diffuseColor.a *= smoothstep(0.05, 0.85, vRim);\n#include <opaque_fragment>');
};
const softKey = () => 'puffSoft';
// ---- the reference Shorts study, change 11 (look/sz switch on): puffs are lit, warm and soft ----
/** the puff colours of the study (steam, smoke and dust measured in section 22.1; the dark and the snow ones kept) */
export const PUFF_LIT: Record<PuffCol, string> = {dust: '#cab9a7', smoke: '#d3c5b9', steam: '#e0d8d1', exhaust: '#4c4c56', snow: '#dfe8fa'};
/** a lit puff ball: most of its colour is its own (LIT_BASE, so the shade side never goes grey) and the layer's lights
 *  (PeopleLights: the warm sun, the sky fill, the rim) add the rest on the side they reach (LIT_SUN): about 12-50
 *  levels of light and dark inside one puff */
const LIT_BASE = 0.84, LIT_SUN = 0.09;
const litCache = new Map<string, {c: THREE.Color; e: THREE.Color}>();
const litCol = (hex: string, k: number) => { const key = hex + Math.round(k * 50); let v = litCache.get(key);
  if (!v) { const c = new THREE.Color(hex); v = {c: c.clone().multiplyScalar(LIT_SUN * k), e: c.clone().multiplyScalar(LIT_BASE * k)}; litCache.set(key, v); }
  return v; };
/** the lit ball's edge is wider and softer than the flat one's: its opacity falls away over most of its radius */
const softenLit = (sh: {vertexShader: string; fragmentShader: string}) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vRim;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvRim = max(0.0, dot(normalize(normalMatrix * normal), normalize(-mvPosition.xyz)));');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRim;')
    // (render phase) the fall-off squared: with the plain ramp a ball alone against the sky read as a pale disc with a rim
    .replace('#include <opaque_fragment>', 'float szRim = smoothstep(0.0, 0.96, vRim);\ndiffuseColor.a *= szRim * szRim;\n#include <opaque_fragment>');
};
const softLitKey = () => 'puffSoftLit2';
/** the material of one puff ball (ball i of its puff): the flat soft one, or with the look/sz switch the lit one */
export const PuffMaterial: React.FC<{col: PuffCol; opacity: number; i?: number}> = ({col, opacity, i = 0}) => {
  if (!SZ_ON) return <meshBasicMaterial color={PUFF_COLS[col]} transparent opacity={opacity} depthWrite={false} onBeforeCompile={soften} customProgramCacheKey={softKey} />;
  const L = litCol(PUFF_LIT[col], 0.96 + 0.08 * rnd(17, i));
  return <meshLambertMaterial color={L.c} emissive={L.e} transparent opacity={Math.min(1, opacity)} depthWrite={false} onBeforeCompile={softenLit} customProgramCacheKey={softLitKey} />;
};

/** a lit soft ball of any colour (the look/sz effects' water and foam, fx/sz.tsx): `sun` is the share of its colour
 *  that the layer's lights add (the rest is its own), opacity falls away to nothing at its rim */
export const SoftLit: React.FC<{hex: string; opacity: number; sun?: number; k?: number}> = ({hex, opacity, sun = 0.2, k = 1}) => {
  const key = hex + '|' + Math.round(sun * 100) + '|' + Math.round(k * 50); let v = litCache.get(key);
  if (!v) { const c = new THREE.Color(hex); v = {c: c.clone().multiplyScalar(sun * k), e: c.clone().multiplyScalar((1 - sun - 0.07) * k)}; litCache.set(key, v); }
  return <meshLambertMaterial color={v.c} emissive={v.e} transparent opacity={Math.min(1, Math.max(0, opacity))} depthWrite={false} onBeforeCompile={softenLit} customProgramCacheKey={softLitKey} />;
};

type PuffP = {p: V3; age: number; n?: number; size?: number; col?: PuffCol; dir?: V3; spread?: number; life?: number; seed?: number; alpha?: number};
/** one burst of soft cloud: overlapping see-through balls with no ink line (19 v2 stills: inked, shaded balls read as
 *  eggs and boulders). Each pops to full size in about 3 frames, drifts out along `dir` and up, swells and fades.
 *  size is the cloud's rough radius in metres; life the seconds until the last ball is gone; alpha its densest opacity */
export const Puff: React.FC<PuffP> = ({p, age, n = 6, size = 0.3, col = 'dust', dir = [0, 1, 0], spread = 1, life = 0.75, seed = 1, alpha = 0.62}) => {
  if (age < 0 || age > life + 0.15) return null;
  return (<>{Array.from({length: n}, (_, i) => {
    const d = rnd(seed, i) * 0.12, L = life * (0.7 + 0.3 * rnd(seed, i + 40)), u = (age - d) / L;
    if (u <= 0 || u >= 1) return null;
    const pop = u < 0.14 ? Math.sqrt(u / 0.14) : 1 + 0.35 * (u - 0.14) / 0.86;   // pops, then keeps swelling as it thins
    const r = size * (0.4 + 0.24 * rnd(seed, i + 80)) * pop, op = alpha * (u < 0.3 ? 1 : (1 - (u - 0.3) / 0.7) ** 1.4);
    const a = i * 2.4 + rnd(seed, i + 120) * 1.5, out = size * spread * (0.12 + 0.5 * rnd(seed, i + 160)) * easeOut(u);
    const up = size * (0.15 + 0.7 * rnd(seed, i + 200)) * u;
    return (<mesh key={i} geometry={PUFF_BALL} layers={NOINK} renderOrder={12} scale={[r, r * 0.78, r]}
      position={[p[0] + Math.cos(a) * out * 0.8 + dir[0] * (out + up), p[1] + r * 0.55 + Math.abs(Math.sin(a * 1.7)) * out * 0.35 + dir[1] * up, p[2] + Math.sin(a) * out * 0.6 + dir[2] * (out + up)]}>
      <PuffMaterial col={col} opacity={op * 1.25} i={i} />
    </mesh>);
  })}</>);
};

type TrailP = {at: (t: number) => V3; t: number; from: number; to: number; every?: number; size?: number; col?: PuffCol; n?: number; jitter?: [number, number]; dir?: V3; life?: number; seed?: number; on?: (te: number) => boolean; alpha?: number};
/** a puff at every step of a moving thing: `at(time)` is the ground point under it at that time, steps fall every
 *  `every` seconds between `from` and `to` (voice-clock seconds); jitter spreads the steps along x and z (four hooves);
 *  `on(time)` false skips that step (the thing stood still) */
export const StepDust: React.FC<TrailP> = ({at, t, from, to, every = 0.3, size = 0.16, col = 'dust', n = 3, jitter = [0, 0], dir = [0, 0.6, 0], life = 0.6, seed = 1, on, alpha}) => {
  if (t < from || t > to + life + 0.2) return null;
  const k1 = Math.floor((Math.min(t, to) - from) / every), k0 = Math.max(0, Math.ceil((t - life - 0.2 - from) / every));
  return (<>{Array.from({length: Math.max(0, k1 - k0 + 1)}, (_, j) => {
    const k = k0 + j, te = from + k * every;
    if (on && !on(te)) return null;
    const q = at(te);
    return <Puff key={k} p={[q[0] + (rnd(seed, k) - 0.5) * 2 * jitter[0], q[1], q[2] + (rnd(seed, k + 500) - 0.5) * 2 * jitter[1]]} age={t - te} n={n} size={size} col={col} dir={dir} life={life} seed={seed + k} alpha={alpha} />;
  })}</>);
};
/** dark puffs from an engine's pipe: `at(time)` is the pipe's end at that time; the puffs rise and trail behind */
export const Exhaust: React.FC<Omit<TrailP, 'col'> & {col?: PuffCol}> = (o) => <StepDust every={0.16} size={0.13} n={2} life={0.7} dir={[-0.5, 1, 0]} col="exhaust" {...o} />;

/** yaw and pitch that turn a flat xy shape at p to face the camera */
const face = (p: V3, cam: THREE.Vector3): [number, number] => {
  const dx = cam.x - p[0], dy = cam.y - p[1], dz = cam.z - p[2];
  return [Math.atan2(dx, dz), -Math.atan2(dy, Math.hypot(dx, dz))];
};
const basic = (col: string) => new THREE.MeshBasicMaterial({color: col, transparent: true, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide});

type ImpactP = {p: V3; age: number; cam: THREE.Vector3; size?: number; col?: string; ring?: boolean; life?: number; seed?: number; water?: boolean};
/** (the reference Shorts, change 11) the hit star's frames with the look/sz switch on: full for 2 frames, 0.3 on the third,
 *  then gone (the window opens 0.3 of a frame early so a sub-frame picture of the first frame is inside it) */
const HIT_FULL = 2, HIT_LAST = 0.3, HIT_EARLY = 0.3;
/** the hit frame of a contact: a spiky star that flashes for 4-5 frames and a white ring that grows and fades over
 *  `life` (about 10 frames), both facing the camera and drawn over the scene. size is the ring's final radius */
export const Impact: React.FC<ImpactP> = ({p, age, cam, size = 0.4, col = '#ffd84a', ring = true, life = 0.36, seed = 1, water = false}) => {
  const m = useMemo(() => ({ring: basic('#ffffff'), star: basic(col), core: basic('#ffffff'), dash: basic('#ffffff')}), [col]);
  if (SZ_ON) {
    // the star alone for its three frames at one size; the ring and the dashes keep their life, but never over water
    const fr = age * 30 + HIT_EARLY, on = fr >= 0 && fr < HIT_FULL + 1, k = fr < HIT_FULL ? 1 : HIT_LAST;
    const rest = !water && age >= 0 && age <= life;
    if (!on && !rest) return null;
    const u = cl(age / life), [yaw, pitch] = face(p, cam), ss = size * 0.62 * 1.1, rot = rnd(seed, 1) * 0.8, rr = size * (0.35 + 0.65 * easeOut(u));
    m.star.opacity = k; m.core.opacity = k; m.ring.opacity = 0.95 * (1 - u) ** 1.2; m.dash.opacity = 0.9 * (1 - u);
    return (<group position={p} rotation={[0, yaw, 0]}><group rotation={[pitch, 0, 0]}>
      {rest && ring && <mesh geometry={RING} material={m.ring} scale={[rr, rr, 1]} layers={NOINK} renderOrder={20} />}
      {on && <mesh geometry={BURST} material={m.star} scale={[ss, ss, 1]} rotation={[0, 0, rot]} layers={NOINK} renderOrder={21} />}
      {on && <mesh geometry={BURST} material={m.core} scale={[ss * 0.55, ss * 0.55, 1]} rotation={[0, 0, rot + 0.39]} layers={NOINK} renderOrder={22} />}
      {rest && Array.from({length: 6}, (_, i) => { const a = i * Math.PI / 3 + rot, d = size * (0.9 + 0.5 * easeOut(u));
        return <mesh key={i} geometry={BOX} material={m.dash} position={[Math.sin(a) * d, Math.cos(a) * d, 0]} rotation={[0, 0, -a]} scale={[size * 0.035, size * 0.2 * (1 - u), 0.001]} layers={NOINK} renderOrder={20} />; })}
    </group></group>);
  }
  if (age < 0 || age > life) return null;
  const u = age / life, [yaw, pitch] = face(p, cam), su = cl(age / (life * 0.5));
  m.ring.opacity = 0.95 * (1 - u) ** 1.2; m.dash.opacity = 0.9 * (1 - u);
  m.star.opacity = 1 - su ** 2; m.core.opacity = 1 - su ** 2;
  const rr = size * (0.35 + 0.65 * easeOut(u)), ss = size * 0.62 * (0.7 + 0.5 * easeOut(su)), rot = rnd(seed, 1) * 0.8 + u * 0.4;
  return (<group position={p} rotation={[0, yaw, 0]}><group rotation={[pitch, 0, 0]}>
    {ring && <mesh geometry={RING} material={m.ring} scale={[rr, rr, 1]} layers={NOINK} renderOrder={20} />}
    {su < 1 && <mesh geometry={BURST} material={m.star} scale={[ss, ss, 1]} rotation={[0, 0, rot]} layers={NOINK} renderOrder={21} />}
    {su < 1 && <mesh geometry={BURST} material={m.core} scale={[ss * 0.55, ss * 0.55, 1]} rotation={[0, 0, rot + 0.39]} layers={NOINK} renderOrder={22} />}
    {Array.from({length: 6}, (_, i) => { const a = i * Math.PI / 3 + rot, d = size * (0.9 + 0.5 * easeOut(u));
      return <mesh key={i} geometry={BOX} material={m.dash} position={[Math.sin(a) * d, Math.cos(a) * d, 0]} rotation={[0, 0, -a]} scale={[size * 0.035, size * 0.2 * (1 - u), 0.001]} layers={NOINK} renderOrder={20} />; })}
  </group></group>);
};

type ChipsP = {p: V3; age: number; n?: number; col?: string; size?: number; speed?: number; dir?: V3; floor?: number; life?: number; seed?: number};
/** debris from a hit: `n` bits fly out round `dir` at about `speed` m/s, spin, fall, and lie on the ground at y `floor`
 *  until `life` ends, where they shrink away. col is the broken material's colour */
export const Chips: React.FC<ChipsP> = ({p, age, n = 8, col = '#8a5a34', size = 0.05, speed = 2.2, dir = [0, 1, 0], floor = 0, life = 1.1, seed = 1}) => {
  if (age < 0 || age > life) return null;
  const m = solid(col), G = 7.5, fade = cl((life - age) / 0.2);
  return (<>{Array.from({length: n}, (_, i) => {
    const a = rnd(seed, i) * Math.PI * 2, v = speed * (0.5 + 0.7 * rnd(seed, i + 30)), s = size * (0.6 + 0.8 * rnd(seed, i + 60)) * fade;
    const vx = Math.cos(a) * v * 0.6 + dir[0] * v, vy = v * (0.5 + 0.6 * rnd(seed, i + 90)) * (0.4 + dir[1]), vz = Math.sin(a) * v * 0.6 + dir[2] * v;
    const y = p[1] + vy * age - 0.5 * G * age * age, landed = y <= floor + s / 2;
    const tl = landed ? (vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, p[1] - floor))) / G : age;   // the moment it lands
    const spin = tl * (5 + 9 * rnd(seed, i + 120));
    return <Piece key={i} m={m} sh={false} p={[p[0] + vx * tl, landed ? floor + s / 2 : y, p[2] + vz * tl]} s={[s * 1.6, s * 0.6, s]} r={[spin, spin * 0.7, spin * 1.3]} />;
  })}</>);
};

type SparksP = {p: V3; age: number; n?: number; col?: string; size?: number; dir?: V3; life?: number; seed?: number};
/** a fan of bright streaks from a point round `dir`: each flies out about `size` metres, shortens and dies in `life` */
export const Sparks: React.FC<SparksP> = ({p, age, n = 24, col = '#ffe07a', size = 0.9, dir = [0, 1, 0], life = 0.4, seed = 1}) => {
  const m = useMemo(() => new THREE.MeshBasicMaterial({color: col, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending}), [col]);
  if (age < 0 || age > life) return null;
  const u = age / life; m.opacity = 1 - u * u;
  return (<>{Array.from({length: n}, (_, i) => {
    const d = new THREE.Vector3(dir[0] + (rnd(seed, i) - 0.5) * 1.6, dir[1] + (rnd(seed, i + 50) - 0.5) * 1.6, dir[2] + (rnd(seed, i + 100) - 0.5) * 1.6).normalize();
    const reach = size * (0.4 + 0.6 * rnd(seed, i + 150)), at = reach * easeOut(u), len = reach * 0.45 * (1 - u) + 0.02;
    const q = new THREE.Quaternion().setFromUnitVectors(X_AXIS, d);
    return <mesh key={i} geometry={BOX} material={m} quaternion={q} position={[p[0] + d.x * at, p[1] + d.y * at - 1.2 * age * age, p[2] + d.z * at]} scale={[len, 0.014, 0.014]} layers={NOINK} renderOrder={18} />;
  })}</>);
};

/** jagged cracks on flat ground round p: `arms` cracks of about `r` metres; k 0..1 grows them (keep k at 1 after the
 *  hit so the cracks stay in every later shot of the place) */
export const Cracks: React.FC<{p: V3; k: number; r?: number; arms?: number; col?: string; seed?: number}> = ({p, k, r = 0.9, arms = 7, col = '#241810', seed = 1}) => {
  if (k <= 0) return null;
  const m = solid(col), SEG = 3;
  return (<group position={[p[0], p[1] + 0.012, p[2]]}>{Array.from({length: arms}, (_, i) => {
    let a = i * Math.PI * 2 / arms + (rnd(seed, i) - 0.5) * 0.6, x = 0, z = 0;
    const len = r * (0.6 + 0.4 * rnd(seed, i + 20)) * cl(k) / SEG;
    return Array.from({length: SEG}, (_, j) => {
      a += (rnd(seed, i * 7 + j + 40) - 0.5) * 1.1;
      const mx = x + Math.cos(a) * len / 2, mz = z + Math.sin(a) * len / 2, w = 0.035 * (1 - j / (SEG + 0.5));
      x += Math.cos(a) * len; z += Math.sin(a) * len;
      return <Piece key={`${i}-${j}`} m={m} sh={false} p={[mx, 0, mz]} s={[len * 1.06, 0.006, w]} r={[0, -a, 0]} />;
    });
  })}</group>);
};

/** stars circling above a dazed head at p (the head's top) for `dur` seconds */
export const Stars: React.FC<{p: V3; age: number; cam: THREE.Vector3; dur?: number; n?: number; r?: number; col?: string}> = ({p, age, cam, dur = 2, n = 4, r = 0.28, col = '#ffd84a'}) => {
  const m = useMemo(() => basic(col), [col]);
  if (age < 0 || age > dur) return null;
  m.opacity = cl(age / 0.1) * cl((dur - age) / 0.25);
  const [yaw] = face(p, cam);
  return (<>{Array.from({length: n}, (_, i) => { const a = age * 5 + i * Math.PI * 2 / n;
    return <mesh key={i} geometry={STAR5} material={m} position={[p[0] + Math.cos(a) * r, p[1] + 0.08 + Math.sin(a * 2) * 0.03, p[2] + Math.sin(a) * r * 0.5]} rotation={[0, yaw, age * 3 + i]} scale={[0.07, 0.07, 1]} layers={NOINK} renderOrder={19} />; })}</>);
};

/** a few birds crossing the sky: area = [x0, x1, y, z] (they fly from x0 to x1 and come round again), each on its own
 *  height, speed and wing phase */
export const Birds: React.FC<{area: [number, number, number, number]; t: number; n?: number; size?: number; col?: string; seed?: number}> = ({area, t, n = 4, size = 0.3, col = '#2a2a34', seed = 1}) => {
  const m = useMemo(() => new THREE.MeshBasicMaterial({color: col, fog: false, side: THREE.DoubleSide}), [col]);
  const [x0, x1, y, z] = area, span = x1 - x0;
  return (<>{Array.from({length: n}, (_, i) => {
    const sp = 1.6 + 1.4 * rnd(seed, i), u = (t * sp / Math.abs(span) + rnd(seed, i + 10)) % 1;
    const flap = Math.sin(t * (9 + 4 * rnd(seed, i + 20)) + i * 2) * 0.7, s = size * (0.7 + 0.6 * rnd(seed, i + 30));
    return (<group key={i} position={[x0 + span * u, y + 3 * rnd(seed, i + 40) + Math.sin(t * 0.8 + i) * 0.3, z - 6 * rnd(seed, i + 50)]} scale={[span < 0 ? -1 : 1, 1, 1]}>
      {[-1, 1].map((w) => <group key={w} rotation={[w * flap, 0, 0]}><mesh geometry={BOX} material={m} position={[0, 0, w * s * 0.5]} scale={[s * 0.45, 0.01, s]} layers={NOINK} /></group>)}
    </group>);
  })}</>);
};

/** slow puffs rising from a chimney top at p, drifting with the wind (+x) */
export const ChimneySmoke: React.FC<{p: V3; t: number; n?: number; size?: number; rise?: number; drift?: number; col?: PuffCol; seed?: number}> = ({p, t, n = 5, size = 0.32, rise = 2.6, drift = 1.2, col = 'smoke', seed = 1}) => {
  const c = PUFF_COLS[col];
  return (<>{Array.from({length: n}, (_, i) => {
    const u = (t * 0.22 + i / n + rnd(seed, i) * 0.05) % 1, r = size * (0.45 + 0.75 * u) * cl(u / 0.08);
    return (<mesh key={i} geometry={PUFF_BALL} layers={NOINK} renderOrder={12} scale={[r, r * 0.85, r]}
      position={[p[0] + drift * u * u + Math.sin(u * 7 + i) * 0.08, p[1] + rise * u, p[2] + Math.cos(u * 5 + i) * 0.06]}>
      {SZ_ON ? <PuffMaterial col={col} opacity={(0.3 + 0.5 * (1 - u)) * cl((1 - u) / 0.12)} i={i} />
        : <meshBasicMaterial color={c} transparent opacity={0.7 * cl((1 - u) / 0.6)} depthWrite={false} />}
    </mesh>);
  })}</>);
};

/** snow falling through a box round `centre` (w wide along x, d deep along z, h high): each flake has its own speed,
 *  sway and phase */
export const Snowfall: React.FC<{centre: V3; t: number; n?: number; w?: number; d?: number; h?: number; size?: number; seed?: number}> = ({centre, t, n = 90, w = 9, d = 6, h = 5, size = 0.022, seed = 1}) => {
  const m = useMemo(() => new THREE.MeshBasicMaterial({color: '#f4f8ff', transparent: true, opacity: 0.9, depthWrite: false, fog: false}), []);
  return (<>{Array.from({length: n}, (_, i) => {
    const u = (t * (0.16 + 0.14 * rnd(seed, i)) + rnd(seed, i + 300)) % 1, s = size * (0.7 + 0.9 * rnd(seed, i + 600));
    return <mesh key={i} geometry={FLAKE} material={m} layers={NOINK} scale={[s, s, s]}
      position={[centre[0] + (rnd(seed, i + 900) - 0.5) * w + Math.sin(t * 1.3 + i) * 0.12 - u * 0.5, centre[1] + h * (1 - u), centre[2] + (rnd(seed, i + 1200) - 0.5) * d]} />;
  })}</>);
};
