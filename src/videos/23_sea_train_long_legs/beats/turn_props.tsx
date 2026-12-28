// 23 beat turn's own marks: see-through water (the set's sea is an opaque plane, so the beat draws the clear water and
// what lies on the sand itself), the red measuring arrow, the dashed line of a water level that is not there.
import React from 'react';
import * as THREE from 'three';
import {paint, rnd} from '../../../engine/kits/seaside/paint';
import {SHELF_Y} from '../../../engine/kits/seaside/shore';
import {NOINK} from '../../../engine/look/ink';
import {cl, type V3} from '../world';

const RED = '#d92b2b', FLAT: V3 = [-Math.PI / 2, 0, 0];
type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
const had = new Map<string, THREE.Material>();
const mat = <M extends THREE.Material>(key: string, make: () => M): M => { const m = (had.get(key) as M) ?? make(); had.set(key, m); return m; };
const alphaTex = (key: string, w: number, h: number, draw: Draw) => { const a = paint(key, w, h, draw); a.colorSpace = THREE.NoColorSpace; a.wrapS = a.wrapT = THREE.ClampToEdgeWrapping; return a; };
const grey = (v: number) => { const c = Math.round(255 * cl(v)); return `rgb(${c},${c},${c})`; };

// ---------------------------------------------------------------- water you can see into
const ripples: Draw = (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { const x = rnd(i) * w, y = rnd(i + 9) * h, l = 18 + 60 * rnd(i + 4); g.fillStyle = i % 2 ? 'rgba(12,110,140,0.28)' : 'rgba(255,255,255,0.9)';
    for (const dx of [-w, 0, w]) { g.beginPath(); g.ellipse(x + dx, y, l, 2 + 3 * rnd(i + 2), 0, 0, 7); g.fill(); } } };
/** A block of clear sea cut open toward the lens (parts hull and truck: the same foot of water): its front face, its surface
 *  back to the horizon, a deep blue end, a bright line where the cut meets the surface. at: a point on the sand, yaw: the
 *  lens's direction from it (radians), front: metres from `at` to the cut */
export const CutSea: React.FC<{t: number; at: V3; yaw: number; level: number; front?: number}> = ({t, at, yaw, level, front = 5}) => {
  const h = level - SHELF_Y, W = 60, back = 260;
  const face = mat('turnFace', () => new THREE.MeshBasicMaterial({color: '#2fc0d2', alphaMap: alphaTex('turnFaceA', 4, 64, (g, w, q) => { const l = g.createLinearGradient(0, 0, 0, q); l.addColorStop(0, grey(0.42)); l.addColorStop(1, grey(0.3)); g.fillStyle = l; g.fillRect(0, 0, w, q); }), transparent: true, depthWrite: false, fog: false}));
  const deep = mat('turnDeep', () => new THREE.MeshBasicMaterial({color: '#1c8fae', transparent: true, opacity: 0.85, depthWrite: false, fog: false}));
  const top = mat('turnTop', () => new THREE.MeshBasicMaterial({color: '#35bfd0', map: paint('turnTopRip', 512, 256, ripples, [14, 60]), alphaMap: alphaTex('turnTopA', 4, 512, (g, w, q) => { const l = g.createLinearGradient(0, q, 0, q * 0.9); l.addColorStop(0, grey(0.5)); l.addColorStop(1, grey(1)); g.fillStyle = l; g.fillRect(0, 0, w, q); }), transparent: true, depthWrite: false, fog: false}));
  top.map!.offset.set(t * 0.02, t * 0.05);
  const lip = mat('turnLip', () => new THREE.MeshBasicMaterial({color: '#f4fdff', transparent: true, opacity: 0.9, depthWrite: false, fog: false}));
  return <group position={[at[0], 0, at[2]]} rotation={[0, yaw, 0]}>
    <mesh position={[0, SHELF_Y + h / 2, -15]} material={deep} renderOrder={-22}><planeGeometry args={[W * 2, h]} /></mesh>
    <mesh rotation={FLAT} position={[0, level, front - back / 2]} material={top} renderOrder={28}><planeGeometry args={[W * 3, back]} /></mesh>
    <mesh position={[0, SHELF_Y + h / 2, front]} material={face} renderOrder={30}><planeGeometry args={[W, h]} /></mesh>
    <mesh position={[0, level + 0.012 * Math.sin(t * 2), front]} material={lip} renderOrder={31}><planeGeometry args={[W, 0.035]} /></mesh>
  </group>;
};

// ---------------------------------------------------------------- the red measuring arrow
type SpanP = {f: number; on: number; a: V3; b: V3; cam: THREE.Vector3; r?: number; both?: boolean; line?: number};
/** A red hand-drawn arrow from a to b that draws itself in 7 frames. both: a head at each end (a gap is measured), else
 *  only at b. line: a red stroke this many metres wide under b (it stands ON something) */
export const SpanArrow: React.FC<SpanP> = ({f, on, a, b, cam, r = 0.035, both = false, line = 0}) => {
  const u = cl((f - Math.round(on) + 1) / 7);
  if (f < Math.round(on)) return null;
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), mid = A.clone().lerp(B, 0.5), d = B.clone().sub(A), len = d.length(), dir = d.clone().normalize();
  const side = cam.clone().sub(mid).normalize().cross(dir).normalize(), s0 = both ? 0.5 - u / 2 : 0, s1 = both ? 0.5 + u / 2 : u, N = 24, head = Math.min(len * 0.34, r * 8);
  const at = (s: number) => A.clone().addScaledVector(dir, len * s).addScaledVector(side, 0.02 * len * Math.sin(s * 9));
  const pts = Array.from({length: N + 1}, (_, i) => at(s0 + (s1 - s0) * i / N)), ink = <meshBasicMaterial color={RED} depthTest={false} transparent fog={false} toneMapped={false} />;
  const tube = (key: string, p: THREE.Vector3[], n: number) => <mesh key={key} layers={NOINK} renderOrder={58}><tubeGeometry args={[new THREE.CatmullRomCurve3(p), n, r, 8]} />{ink}</mesh>;
  const barbs = (tip: THREE.Vector3, sg: number, k: string) => [-1, 1].map((q) => tube(k + q, [tip.clone().addScaledVector(dir, -sg * head).addScaledVector(side, q * head * 0.7), tip], 1));
  const lu = cl((f - Math.round(on) - 4) / 5), foot = (k: number) => B.clone().addScaledVector(side, k * line / 2).addScaledVector(dir, 0.03 * Math.sin(k * 5) + r);
  return <>{tube('shaft', pts, N)}{u > 0.5 && barbs(pts[N], 1, 'b')}{both && u > 0.5 && barbs(pts[0], -1, 'a')}
    {line > 0 && lu > 0 && tube('foot', Array.from({length: 9}, (_, i) => foot(-1 + 2 * lu * i / 8)), 16)}</>;
};

// ---------------------------------------------------------------- a water level that is not there
type LevelP = {f: number; on: number; a: V3; b: V3; dash?: number; gap?: number; h?: number; col?: string};
const LEVEL_FRAMES = 8;
/** A dashed pale line from a to b, drawn over everything: the level the water would have to stand at. It draws itself
 *  from a toward b in LEVEL_FRAMES frames from `on`. dash, gap: a dash's length and the space after it; h: its height (m) */
export const LevelLine: React.FC<LevelP> = ({f, on, a, b, dash = 0.34, gap = 0.2, h = 0.07, col = '#c9f1fa'}) => {
  if (f < Math.round(on)) return null;
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), len = d.length(), dir = d.clone().normalize(), step = dash + gap;
  const n = Math.floor(len * cl((f - Math.round(on) + 1) / LEVEL_FRAMES) / step), turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
  return <>{Array.from({length: n}, (_, i) => <mesh key={i} position={A.clone().addScaledVector(dir, i * step + dash / 2)} quaternion={turn} layers={NOINK} renderOrder={57}>
    <boxGeometry args={[dash, h, 0.02]} /><meshBasicMaterial color={col} depthTest={false} transparent fog={false} toneMapped={false} /></mesh>)}</>;
};

// ---------------------------------------------------------------- what lies on the sand
let starGeo: THREE.ExtrudeGeometry | null = null;
const star = (): THREE.ExtrudeGeometry => { if (starGeo) return starGeo; const s = new THREE.Shape(); s.moveTo(0, 1);
  for (let i = 1; i <= 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.42 : 1; s.lineTo(r * Math.sin(a), r * Math.cos(a)); }
  starGeo = new THREE.ExtrudeGeometry(s, {depth: 0.12, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1, bevelSegments: 3}); return starGeo; };
const paintOf = (c: string) => mat('turnP' + c, () => new THREE.MeshStandardMaterial({color: c, roughness: 0.8}));
export const Starfish: React.FC<{p: V3; s?: number; yaw?: number; col?: string}> = ({p, s = 0.13, yaw = 0, col = '#d8604a'}) =>
  <mesh position={p} rotation={[-Math.PI / 2, 0, yaw]} scale={s} geometry={star()} material={paintOf(col)} userData={{inkHero: true}} />;
/** a flat beach stone lying on the sand at p, s metres long */
export const Stone: React.FC<{p: V3; s?: number; yaw?: number; col?: string}> = ({p, s = 0.3, yaw = 0, col = '#a9a79b'}) =>
  <mesh position={p} rotation={[0, yaw, 0]} scale={[s / 2, s * 0.16, s * 0.36]} material={paintOf(col)}><sphereGeometry args={[1, 14, 10]} /></mesh>;
/** a pool the tide left on the sand at p: l metres long, w metres wide; a rim of wet sand lies round the water */
export const Pool: React.FC<{p: V3; l: number; w: number; yaw?: number}> = ({p, l, w, yaw = 0}) => <group position={p} rotation={[-Math.PI / 2, 0, yaw]}>
  <mesh scale={[l / 2 + 0.07, w / 2 + 0.07, 1]} material={mat('turnPoolWet', () => new THREE.MeshStandardMaterial({color: '#b58f60', roughness: 0.85}))} receiveShadow><circleGeometry args={[1, 28]} /></mesh>
  <mesh position={[0, 0, 0.006]} scale={[l / 2, w / 2, 1]} material={mat('turnPool', () => new THREE.MeshStandardMaterial({color: '#8fdcea', roughness: 0.6, emissive: '#2a8fa6', emissiveIntensity: 0.35}))} receiveShadow><circleGeometry args={[1, 28]} /></mesh>
</group>;
