// 21 story pieces the table needs that the harbour world (harbour.tsx) does not have: a moving gun and the heap of old
// guns, the worm, the apple core, ropes and the thrown loop, a camera-held binocular mask, the storm wall, laugh and
// tension lines, a shine glint, the weight icon, the foundry corner and a phone. Simple shapes in the card look
// (flat Lambert, story props carry userData.inkHero so they get the 0.7 % ink line, S17).
import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {BlendModel} from '../../engine/kits/napoleonic/blend';
import {NOINK} from '../../engine/look/ink';

type V3 = [number, number, number];
const HERO = {inkHero: true}, QUIET = {inkOff: true};
const rnd = (i: number) => { const s = Math.sin(i * 91.7) * 43758.5453; return s - Math.floor(s); };
const mats = new Map<string, THREE.Material>();
const lam = (c: string, o: THREE.MeshLambertMaterialParameters = {}) => { const k = c + JSON.stringify(o); let m = mats.get(k); if (!m) { m = new THREE.MeshLambertMaterial({color: c, ...o}); mats.set(k, m); } return m as THREE.MeshLambertMaterial; };
const basic = (c: string, o: THREE.MeshBasicMaterialParameters = {}) => { const k = 'b' + c + JSON.stringify(o); let m = mats.get(k); if (!m) { m = new THREE.MeshBasicMaterial({color: c, ...o}); mats.set(k, m); } return m as THREE.MeshBasicMaterial; };
const BOX = new THREE.BoxGeometry(1, 1, 1), BALL = new THREE.SphereGeometry(1, 16, 12);

// ---------------------------------------------------------------- guns
/** an old gun anywhere: origin = the cobble line point of the model (1.15 m below the knob, along its axis) */
export type GunPose = {p: V3; rotY: number; rotZ: number; rotX?: number};
export const Gun: React.FC<{g: GunPose; pitted?: boolean}> = ({g, pitted}) => (
  <group position={g.p} rotation={[g.rotX ?? 0, g.rotY, g.rotZ]} userData={HERO}><BlendModel name={pitted ? 'cannon21_pitted' : 'cannon21_old'} /></group>);
/** the heap of spare guns lying on the quay (n of them, the top ones first to go) */
export const HEAP0: [number, number] = [10.2, 3.4];
export const heapPose = (i: number): GunPose => ({p: [HEAP0[0] + (i % 2) * 0.8, 0.38 + Math.floor(i / 2) * 0.6, HEAP0[1] + i * 0.35], rotY: 0.3 * i, rotZ: Math.PI / 2});
export const Heap: React.FC<{n: number}> = ({n}) => <>{Array.from({length: n}, (_, i) => <Gun key={i} g={heapPose(i)} />)}</>;

// ---------------------------------------------------------------- the worm
/** a pink worm poking out of the cobbles at p: up 0..1 how far out, look -1..1 (head tipped up toward the iron) */
export const Worm: React.FC<{p: V3; up: number; look: number; t: number}> = ({p, up, look, t}) => {
  if (up <= 0.01) return null;
  const n = 6, seg = 0.045;
  return (<group position={p} userData={HERO}>
    {Array.from({length: n}, (_, i) => { const k = i / (n - 1), h = (i * seg) * up, sway = Math.sin(t * 6 + i) * 0.006 * i;
      return <mesh key={i} geometry={BALL} material={lam(i % 2 ? '#f08a9a' : '#e97a8c')} position={[sway - look * 0.02 * k * k, h, -look * 0.035 * k * k]} scale={0.028 - 0.003 * k} castShadow />; })}
    <group position={[-look * 0.02, n * seg * up, -look * 0.035]} rotation={[-look * 0.7, 0, 0]}>
      <mesh geometry={BALL} material={lam('#f58fa0')} position={[0, 0.01, 0]} scale={0.036} castShadow />
      <mesh geometry={BOX} material={basic('#5a1a24')} position={[0, -0.004, 0.034]} rotation={[0, 0, 0]} scale={[0.016, 0.004, 0.002]} layers={NOINK} />
      {[-1, 1].map((s) => <group key={s} position={[s * 0.013, 0.02, 0.03]}>
        <mesh geometry={BALL} material={basic('#ffffff')} scale={0.011} layers={NOINK} />
        <mesh geometry={BALL} material={basic('#111111')} position={[0, 0.003 * (1 + look), 0.008]} scale={0.005} layers={NOINK} /></group>)}
    </group>
    <mesh geometry={BALL} material={lam('#6b4a2e')} scale={[0.05, 0.012, 0.05]} receiveShadow />
  </group>);
};

// ---------------------------------------------------------------- the apple core
export const AppleCore: React.FC<{p: V3; spin: number; whole?: boolean; s?: number}> = ({p, spin, whole, s = 0.9}) => (
  <group position={p} rotation={[spin, spin * 0.7, 0]} scale={s} userData={HERO}>
    {whole ? <mesh geometry={BALL} material={lam('#d8322c')} scale={0.045} castShadow /> : <>
      <mesh geometry={BALL} material={lam('#f6ecc8')} scale={[0.02, 0.036, 0.02]} castShadow />
      <mesh geometry={BALL} material={lam('#b8873e')} position={[0.012, 0.0, 0.004]} scale={[0.006, 0.026, 0.012]} />
      <mesh geometry={BALL} material={lam('#9c3a24')} position={[0, 0.032, 0]} scale={[0.03, 0.01, 0.03]} />
      <mesh geometry={BALL} material={lam('#9c3a24')} position={[0, -0.032, 0]} scale={[0.028, 0.009, 0.028]} /></>}
    <mesh geometry={BOX} material={lam('#5a3a1e')} position={[0, whole ? 0.05 : 0.05, 0]} scale={[0.006, 0.025, 0.006]} />
  </group>);

// ---------------------------------------------------------------- ropes
let hempTex: THREE.CanvasTexture | null = null;
/** tan hemp with a twist (diagonal strands), so a rope reads as rope even in lamp light */
const hemp = () => { if (!hempTex) { const c = document.createElement('canvas'); c.width = 64; c.height = 16; const g = c.getContext('2d')!;
  g.fillStyle = '#d2b07a'; g.fillRect(0, 0, 64, 16); g.fillStyle = 'rgba(90,60,30,0.55)';
  for (let i = -16; i < 64; i += 8) { g.beginPath(); g.moveTo(i, 16); g.lineTo(i + 16, 0); g.lineTo(i + 19, 0); g.lineTo(i + 3, 16); g.fill(); }
  hempTex = new THREE.CanvasTexture(c); hempTex.colorSpace = THREE.SRGBColorSpace; hempTex.wrapS = hempTex.wrapT = THREE.RepeatWrapping; hempTex.repeat.set(24, 1); }
  if (!hempMat) hempMat = new THREE.MeshLambertMaterial({map: hempTex}); return hempMat; };
let hempMat: THREE.MeshLambertMaterial | null = null;
/** a rope through the points (a smooth curve), 5 cm thick */
export const RopeCurve: React.FC<{pts: V3[]; r?: number}> = ({pts, r = 0.045}) => {
  const key = pts.map((q) => q.map((v) => v.toFixed(3)).join(',')).join(';');
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), Math.max(8, pts.length * 6), r, 7, false), [key, r]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={hemp()} castShadow userData={HERO} />;
};
/** a rope from a to b sagging `sag` m in the middle */
export const sagPts = (a: V3, b: V3, sag: number, n = 14): V3[] => Array.from({length: n + 1}, (_, i) => { const u = i / n;
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u] as V3; });
export const Rope21: React.FC<{a: V3; b: V3; sag: number}> = ({a, b, sag}) => <RopeCurve pts={sagPts(a, b, sag)} />;
const LOOP = new THREE.TorusGeometry(1, 0.13, 8, 24);
/** the rope loop: a ring of rope at p, radius r, tipped by rx / rz */
/** a closed ring of rope (no loose ends): `wob` > 0 lets it wobble out of round while it flies, 0 keeps it round where
 *  it is cinched on iron */
export const Loop: React.FC<{p: V3; r: number; rx: number; rz: number; t?: number; wob?: number}> = ({p, r, rx, rz, t = 0, wob = 1}) => {
  const key = [p, r, rx, rz, wob ? t : 0, wob].map((v) => JSON.stringify(v)).join('|');
  const geo = useMemo(() => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz));
    const pts = Array.from({length: 24}, (_, i) => { const a = i / 24 * Math.PI * 2, k = 1 + wob * (0.08 * Math.sin(3 * a + t * 5) + 0.04 * Math.sin(5 * a + 1.3));
      return new THREE.Vector3(Math.cos(a) * r * k, Math.sin(a) * r * k, wob * 0.05 * r * Math.sin(2 * a + t * 3)).applyQuaternion(q).add(new THREE.Vector3(...p)); });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 48, Math.min(0.03, Math.max(0.018, r * 0.1)), 7, true); }, [key]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={hemp()} castShadow userData={HERO} />; };
void LOOP;

// ---------------------------------------------------------------- strokes that face the camera
const faceCam = (p: V3, cam: THREE.Vector3): [number, number] => { const dx = cam.x - p[0], dy = cam.y - p[1], dz = cam.z - p[2]; return [Math.atan2(dx, dz), -Math.atan2(dy, Math.hypot(dx, dz))]; };
/** laugh lines: short dark strokes fanning out on both sides of a head, shaking with the laugh */
export const LaughLines: React.FC<{p: V3; cam: THREE.Vector3; t: number; k?: number}> = ({p, cam, t, k = 1}) => {
  const [yaw, pitch] = faceCam(p, cam), m = basic('#1d1a22', {transparent: true, depthWrite: false});
  return (<group position={p} rotation={[0, yaw, 0]}><group rotation={[pitch, 0, 0]}>
    {[-1, 1].flatMap((s) => [0, 1, 2].map((i) => { const a = (i - 1) * 0.5, d = 0.36 + 0.04 * Math.sin(t * 20 + i);
      return <mesh key={s + '' + i} geometry={BOX} material={m} position={[s * Math.cos(a) * d, Math.sin(a) * d, 0]} rotation={[0, 0, s * a]} scale={[0.1 * k, 0.016, 0.001]} layers={NOINK} renderOrder={21} />; }))}
  </group></group>);
};
/** tension lines along a taut rope: short white strokes beside it that flicker */
export const TensionLines: React.FC<{a: V3; b: V3; t: number; k: number}> = ({a, b, t, k}) => {
  if (k <= 0.01) return null;
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize());
  const m = basic('#ffffff', {transparent: true, opacity: 0.9 * k, depthWrite: false});
  return (<>{Array.from({length: 8}, (_, i) => { const u = 0.15 + 0.7 * rnd(i + Math.floor(t * 12)), off = (i % 2 ? 1 : -1) * 0.14, at = A.clone().addScaledVector(d, u).add(new THREE.Vector3(0, off, 0));
    return <mesh key={i} geometry={BOX} material={m} position={at} quaternion={q} scale={[L * 0.08, 0.02, 0.02]} layers={NOINK} renderOrder={20} />; })}</>);
};
/** a four-point shine glint on iron */
export const Glint: React.FC<{p: V3; cam: THREE.Vector3; k: number; t: number}> = ({p, cam, k, t}) => {
  if (k <= 0.01) return null;
  const [yaw, pitch] = faceCam(p, cam), m = basic('#fffbe8', {transparent: true, opacity: Math.min(1, k * 1.2), depthWrite: false, blending: THREE.AdditiveBlending, fog: false}), s = 0.07 + 0.2 * k;
  return (<group position={p} rotation={[0, yaw, 0]}><group rotation={[pitch, 0, t * 2]}>
    <mesh geometry={BOX} material={m} scale={[s, s * 0.08, 0.001]} layers={NOINK} renderOrder={22} />
    <mesh geometry={BOX} material={m} scale={[s * 0.08, s, 0.001]} layers={NOINK} renderOrder={22} />
    <mesh geometry={BALL} material={m} scale={[s * 0.15, s * 0.15, 0.001]} layers={NOINK} renderOrder={22} />
  </group></group>);
};
/** a long loaf (the baker's sword): from the hand p along direction d */
export const Loaf: React.FC<{p: V3; d: V3}> = ({p, d}) => {
  const D = new THREE.Vector3(...d).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D);
  return (<group position={p} quaternion={q} userData={HERO}>
    <mesh geometry={BALL} material={lam('#d99a4a')} position={[0, 0.36, 0]} scale={[0.055, 0.42, 0.055]} castShadow />
    {[0.15, 0.3, 0.45, 0.6].map((y) => <mesh key={y} geometry={BOX} material={lam('#f2d69a')} position={[0.045, y, 0]} rotation={[0, 0, 0.5]} scale={[0.012, 0.05, 0.03]} />)}
  </group>);
};
/** the rag in the polishing hand */
export const Rag: React.FC<{p: V3; t: number}> = ({p, t}) => (
  <group position={p} rotation={[0.3 * Math.sin(t * 9), t * 3, 0.5]} userData={HERO}>
    <mesh geometry={BOX} material={lam('#e3d6b8')} scale={[0.16, 0.03, 0.12]} castShadow />
    <mesh geometry={BOX} material={lam('#c8382e')} position={[0, 0.017, 0]} scale={[0.16, 0.002, 0.025]} />
  </group>);
/** the cartoon weight that lands on the cannon: an iron block with a ring handle */
export const Weight: React.FC<{p: V3; k: number}> = ({p, k}) => {
  if (k <= 0) return null;
  const s = k < 1 ? 0.6 + 0.4 * k : 1 + 0.12 * Math.exp(-(k - 1) * 6) * Math.sin((k - 1) * 30);
  return (<group position={p} scale={s} userData={HERO}>
    <mesh material={lam('#2b2d33')} position={[0, 0.16, 0]} castShadow><cylinderGeometry args={[0.22, 0.32, 0.32, 4]} /></mesh>
    <mesh material={lam('#2b2d33')} position={[0, 0.38, 0]}><torusGeometry args={[0.08, 0.025, 8, 16]} /></mesh>
    <mesh material={textMat('1 T', '#ffd21f', '#2b2d33')} position={[0, 0.17, 0.27]} rotation={[-0.32, 0, 0]}><planeGeometry args={[0.3, 0.18]} /></mesh>
  </group>);
};
/** a phone in a hand */
export const Phone: React.FC<{p: V3; rotY: number}> = ({p, rotY}) => (
  <group position={p} rotation={[-0.5, rotY, 0]} userData={HERO}>
    <mesh geometry={BOX} material={lam('#dfe4ec')} scale={[0.075, 0.14, 0.012]} />
    <mesh geometry={BOX} material={basic('#d9f2ff')} position={[0, 0, 0.007]} scale={[0.064, 0.12, 0.001]} />
  </group>);

// ---------------------------------------------------------------- the binocular view: a black card with two round holes held in front of the lens
/** the black card outside two overlapping round lenses (centres +-0.27, radius 0.36), built row by row as quads */
const BINO_CX = 0.27, BINO_R = 0.36;
const BINO_GEO = (() => { const W = 0.8 * 1.6, H = 1.6, N = 900, pos: number[] = [];
  const quad = (x0: number, x1: number, y0: number, y1: number) => { if (x1 - x0 < 1e-5) return; pos.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y0, 0, x1, y1, 0, x0, y1, 0); };
  for (let j = 0; j < N; j++) { const y0 = -H + 2 * H * j / N, y1 = y0 + 2 * H / N, y = (y0 + y1) / 2, spans: [number, number][] = [];
    for (const c of [-BINO_CX, BINO_CX]) if (Math.abs(y) < BINO_R) { const d = Math.sqrt(BINO_R * BINO_R - y * y); spans.push([c - d, c + d]); }
    spans.sort((p, q) => p[0] - q[0]); const merged: [number, number][] = [];
    for (const sp of spans) { const m = merged[merged.length - 1]; if (m && sp[0] <= m[1]) m[1] = Math.max(m[1], sp[1]); else merged.push([...sp]); }
    let x = -W; for (const [a, b] of merged) { quad(x, a, y0, y1); x = b; } quad(x, W, y0, y1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g; })();
const BINO_MAT = new THREE.MeshBasicMaterial({color: '#05070a', fog: false, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide});   // drawn last, over the storm wall and the rain
export const BinoMask: React.FC<{p: V3; l: V3; k: number; fov: number}> = ({p, l, k, fov}) => {
  if (k <= 0.01) return null;
  const P = new THREE.Vector3(...p), F = new THREE.Vector3(...l).sub(P).normalize(), at = P.clone().addScaledVector(F, 1.2);
  const o = new THREE.Object3D(); o.position.copy(at); o.lookAt(P);
  const halfW = 1.2 * Math.tan(fov * Math.PI / 360) * 9 / 16, s = 2 * halfW * 0.95 / (2 * (BINO_CX + BINO_R)) / Math.min(1, k);   // the two lenses span the frame's width; it grows in from big as it comes on
  return <mesh geometry={BINO_GEO} material={BINO_MAT} position={at} quaternion={o.quaternion} scale={[s, s, 1]} renderOrder={1000} frustumCulled={false} layers={NOINK} />;
};

// ---------------------------------------------------------------- the storm wall racing in (the keeper's binocular view)
let wallTex: THREE.CanvasTexture | null = null;
const wallMap = () => { if (wallTex) return wallTex;
  const W = 1024, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  const top = (x: number) => H * (0.3 + 0.08 * Math.sin(x * 0.02) + 0.05 * Math.sin(x * 0.051 + 1));
  g.fillStyle = '#0d1017'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, top(x) + 10); g.lineTo(W, H); g.closePath(); g.fill();
  for (let x = 0; x < W; x += 44) { const r = 26 + 10 * Math.sin(x * 0.13); g.fillStyle = '#0d1017'; g.beginPath(); g.arc(x + 22, top(x + 22) + r * 0.5, r, 0, 7); g.fill();
    g.strokeStyle = '#c9d2e4'; g.lineWidth = 5; g.beginPath(); g.arc(x + 22, top(x + 22) + r * 0.5, r - 2, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  wallTex = new THREE.CanvasTexture(c); wallTex.colorSpace = THREE.SRGBColorSpace; return wallTex; };
/** a wall of black cloud standing on the sea, centred on c, `d` m out along -z, `h` m tall, `w` wide; flash lights it */
export const StormWall: React.FC<{c: V3; d: number; h: number; w: number; flash: number}> = ({c, d, h, w, flash}) => {
  const m = useMemo(() => new THREE.MeshBasicMaterial({map: wallMap(), transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide}), []);
  m.color.set('#ffffff').multiplyScalar(1.8 + 1.5 * flash);
  return <mesh material={m} position={[c[0], c[1] + h / 2 - 2, c[2] - d]} layers={NOINK} userData={QUIET} renderOrder={-4}><planeGeometry args={[w, h]} /></mesh>;
};

// ---------------------------------------------------------------- sun rays when the sun breaks through
export const SunRays: React.FC<{k: number; at: V3}> = ({k, at}) => {
  const m = useMemo(() => new THREE.MeshBasicMaterial({color: '#fff2c4', transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide}), []);
  if (k <= 0.01) return null;
  m.opacity = 0.28 * k;
  return (<group position={at} userData={QUIET}>{[-0.5, -0.2, 0.1, 0.35, 0.6].map((a, i) => (
    <mesh key={i} material={m} position={[Math.sin(a) * 6, -20, 6 + i * 2]} rotation={[0.35, 0, a * 0.5]} layers={NOINK}><coneGeometry args={[2.5 + i * 0.6, 44, 12, 1, true]} /></mesh>))}</group>);
};

// ---------------------------------------------------------------- the foundry corner (twist, "cast"): far from the harbour
export const FOUNDRY: V3 = [300, 0, 300];
/** the post's silhouette from the side (x along its 1.3 m, y half-width): flange, column, ring, dome, ball */
const POST_SIDE = (() => { const pr: [number, number][] = [[0, 0.29], [0.08, 0.29], [0.1, 0.23], [0.7, 0.23], [0.72, 0.262], [0.78, 0.262], [0.8, 0.22], [0.95, 0.18], [0.98, 0.07], [1.02, 0.15], [1.14, 0.165], [1.26, 0.12], [1.3, 0]];
  const s = new THREE.Shape(); s.moveTo(0, -pr[0][1]); pr.forEach(([x, y]) => s.lineTo(x, -y)); [...pr].reverse().forEach(([x, y]) => s.lineTo(x, y)); s.closePath(); return new THREE.ShapeGeometry(s, 12); })();
const molten = new THREE.MeshBasicMaterial({color: '#ffb23a', fog: false});
const MOULD_LATHE = (() => { const pr: [number, number][] = [[0.001, 0], [0.22, 0.02], [0.24, 0.2], [0.26, 0.22], [0.26, 0.3], [0.23, 0.32], [0.21, 0.9], [0.23, 0.92], [0.23, 1.0], [0.2, 1.02], [0.16, 1.15], [0.07, 1.2], [0.05, 1.26], [0.06, 1.3], [0.001, 1.32]];
  return new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), 28); })();
/** fill 0..1 (the mould filling from the pour end), pour 0..1 (the stream), t seconds */
export const Foundry: React.FC<{fill: number; pour: number; t: number}> = ({fill, pour, t}) => {
  const F = FOUNDRY, brick = lam('#6a3a2a'), dark = lam('#2e2622'), sand = lam('#c9a46a');
  const lip: V3 = [F[0] - 0.45, 1.25, F[2] + 0.05], hit: V3 = [F[0] - 0.45, 0.62, F[2] + 0.05];
  return (<group>
    {/* the room: floor, three walls and a roof so no sky gets in */}
    <mesh geometry={BOX} material={lam('#4a3a30')} position={[F[0], -0.05, F[2]]} scale={[14, 0.1, 14]} receiveShadow />
    <mesh geometry={BOX} material={brick} position={[F[0], 3, F[2] - 4]} scale={[14, 6, 0.4]} receiveShadow />
    <mesh geometry={BOX} material={brick} position={[F[0] - 5, 3, F[2]]} scale={[0.4, 6, 14]} receiveShadow />
    <mesh geometry={BOX} material={brick} position={[F[0] + 5, 3, F[2]]} scale={[0.4, 6, 14]} receiveShadow />
    <mesh geometry={BOX} material={dark} position={[F[0], 6, F[2]]} scale={[14, 0.3, 14]} />
    <mesh geometry={BOX} material={brick} position={[F[0], 3, F[2] + 6]} scale={[14, 6, 0.4]} />
    {/* the furnace with its glowing mouth, behind */}
    <mesh geometry={BOX} material={dark} position={[F[0] - 1.6, 1.4, F[2] - 3]} scale={[2.2, 2.8, 1.6]} castShadow receiveShadow />
    <mesh geometry={BOX} material={molten} position={[F[0] - 1.6, 0.9, F[2] - 2.19]} scale={[0.9, 0.7, 0.02]} />
    {/* the moulding flask: an iron frame of sand, the post's shape pressed in, filling with molten iron */}
    <group position={[F[0], 0, F[2]]} userData={HERO}>
      <mesh geometry={BOX} material={lam('#3b3f47')} position={[0, 0.27, 0]} scale={[1.9, 0.54, 1.0]} castShadow receiveShadow />
      <mesh geometry={BOX} material={sand} position={[0, 0.545, 0]} scale={[1.75, 0.02, 0.86]} receiveShadow />
    </group>
    {/* the mould: the old guns' shape lying half sunk in the sand, dark where it is empty, glowing where it has filled */}
    <group position={[F[0] - 0.7, 0.54, F[2]]} rotation={[0, 0, -Math.PI / 2]}>
      <mesh geometry={MOULD_LATHE} material={lam('#2a1e16')} scale={[1, 1, 0.6]} />
      {fill > 0 && <mesh geometry={MOULD_LATHE} material={molten} scale={[1.02, Math.min(1, fill), 0.62]} />}
    </group>
    <mesh geometry={BOX} material={sand} position={[F[0], 0.53, F[2] + 0.36]} scale={[1.75, 0.04, 0.14]} />
    <mesh geometry={BOX} material={sand} position={[F[0], 0.53, F[2] - 0.36]} scale={[1.75, 0.04, 0.14]} />
    {/* the ladle tipping on its long handle */}
    <group position={[F[0] - 0.75, 1.32, F[2] + 0.05]} rotation={[0, 0, -0.5 - 0.35 * pour]} userData={HERO}>
      <mesh material={dark} castShadow><cylinderGeometry args={[0.28, 0.22, 0.4, 20, 1, true]} /></mesh>
      <mesh material={dark} position={[0, -0.2, 0]}><cylinderGeometry args={[0.22, 0.22, 0.03, 20]} /></mesh>
      <mesh material={molten} position={[0, 0.12, 0]}><cylinderGeometry args={[0.26, 0.26, 0.02, 20]} /></mesh>
      <mesh geometry={BOX} material={lam('#4a4e57')} position={[-0.9, 0.05, 0]} scale={[1.5, 0.05, 0.05]} />
    </group>
    {pour > 0.05 && <mesh material={molten} position={[(lip[0] + hit[0]) / 2, (lip[1] + hit[1]) / 2, lip[2]]}><cylinderGeometry args={[0.035, 0.05, lip[1] - hit[1], 10]} /></mesh>}
    <pointLight position={[hit[0], 1.0, hit[2] + 0.4]} color="#ff8a2a" intensity={10 + 3 * Math.sin(t * 13)} distance={9} decay={1.4} />
    <pointLight position={[F[0] - 1.6, 1.2, F[2] - 1.4]} color="#ff6a1a" intensity={5} distance={7} decay={1.5} />
  </group>);
};

// ---------------------------------------------------------------- lettering on a card (the weight's "1 T", the chalk "0")
const textMats = new Map<string, THREE.MeshBasicMaterial>();
export function textMat(text: string, fg: string, bg: string | null): THREE.MeshBasicMaterial {
  const k = text + fg + bg; let m = textMats.get(k); if (m) return m;
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d')!;
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 256, 160); }
  g.fillStyle = fg; g.font = 'bold 120px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 86);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  m = new THREE.MeshBasicMaterial({map: t, transparent: !bg, depthWrite: !!bg}); textMats.set(k, m); return m;
}

// ---------------------------------------------------------------- a hit: thin radial lines and one small star, on for about 4 frames
export const HitLines: React.FC<{p: V3; age: number; cam: THREE.Vector3; size?: number}> = ({p, age, cam, size = 0.3}) => {
  if (age < 0 || age > 0.14) return null;
  const [yaw, pitch] = faceCam(p, cam), m = basic('#ffffff', {transparent: true, depthTest: false, depthWrite: false, fog: false}), st = basic('#ffd84a', {transparent: true, depthTest: false, depthWrite: false, fog: false});
  const u = age / 0.14, d = size * (0.55 + 0.6 * u);
  return (<group position={p} rotation={[0, yaw, 0]}><group rotation={[pitch, 0, 0]}>
    {Array.from({length: 8}, (_, i) => { const a = i * Math.PI / 4 + 0.2; return <mesh key={i} geometry={BOX} material={m} position={[Math.sin(a) * d, Math.cos(a) * d, 0]} rotation={[0, 0, -a]} scale={[size * 0.025, size * 0.45 * (1 - u * 0.6), 0.001]} layers={NOINK} renderOrder={21} />; })}
    <mesh geometry={STAR} material={st} scale={[size * 0.15, size * 0.15, 1]} layers={NOINK} renderOrder={22} />
  </group></group>);
};
const STAR = (() => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.42 : 1, a = i * Math.PI / 5; if (i) sh.lineTo(Math.sin(a) * r, Math.cos(a) * r); else sh.moveTo(0, r); } sh.closePath(); return new THREE.ShapeGeometry(sh); })();
/** small round dust puffs strung along the ground round p (6-8 of them, quick) */
export const GroundPuffs: React.FC<{p: V3; age: number; r?: number; n?: number; k?: number}> = ({p, age, r = 0.45, n = 7, k = 1}) => {
  const life = 0.27; if (age < 0 || age > life) return null;
  const u = age / life, m = basic('#e8dcc0', {transparent: true, opacity: 0.75 * (1 - u) ** 1.3, depthWrite: false});
  return (<>{Array.from({length: n}, (_, i) => { const a = i / n * Math.PI * 2 + 0.4, d = r * (0.6 + 0.7 * u), s = 0.15 * k * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.6)));
    return <mesh key={i} geometry={BALL} material={m} position={[p[0] + Math.cos(a) * d, p[1] + s * 0.6, p[2] + Math.sin(a) * d]} scale={[s, s * 0.8, s]} layers={NOINK} renderOrder={12} />; })}</>);
};

// ---------------------------------------------------------------- the slam's wave: a navy swell with a white foam lip at the hull, droplets, foam over the kerb
export const WaveCrest: React.FC<{x0: number; x1: number; z: number; k: number; t: number}> = ({x0, x1, z, k, t}) => {
  if (k <= 0.01) return null;
  const L = x1 - x0, h = 2.7 * k, navy = lam('#2a5a86', {transparent: true, opacity: 0.85}), foam = basic('#f4f8ff');
  return (<group userData={QUIET}>
    <mesh material={navy} position={[(x0 + x1) / 2, -2 + h / 2, z]} scale={[L, h, 0.5]}><cylinderGeometry args={[0.5, 0.5, 1, 18, 1, false, 0, Math.PI]} /></mesh>
    {Array.from({length: 7}, (_, i) => <mesh key={i} geometry={BALL} material={foam} position={[x0 + (i + 0.5) * L / 7, -2 + h + 0.05, z + 0.1 * Math.sin(i * 2 + t * 8)]} scale={[L / 7 * 0.62, 0.16 + 0.05 * Math.sin(i + t * 9), 0.32]} layers={NOINK} />)}
    {Array.from({length: 26}, (_, i) => { const a = rnd(i) * L, v = 2 + 2.5 * rnd(i + 9), age = k * 0.6, y = -2 + h + v * age - 4.9 * age * age;
      return <mesh key={'d' + i} geometry={BOX} material={foam} position={[x0 + a, y, z + 0.5 + (rnd(i + 3) - 0.3) * 1.6 * age]} rotation={[rnd(i) * 3, rnd(i + 1) * 3, rnd(i + 2) * 3]} scale={[0.05 + 0.07 * rnd(i + 5), 0.02 + 0.03 * rnd(i + 6), 0.04 + 0.05 * rnd(i + 7)]} layers={NOINK} />; })}
    <mesh material={basic('#f4f8ff', {transparent: true, opacity: 0.85 * Math.min(1, k * 1.4), depthWrite: false})} rotation={[-Math.PI / 2, 0, 0]} position={[(x0 + x1) / 2, 0.14, 0.35]} scale={[L * 0.8, 0.6 * k + 0.1, 1]} layers={NOINK}><circleGeometry args={[0.6, 20]} /></mesh>
  </group>);
};

// ---------------------------------------------------------------- the binocular view's far ships and lightning fork
export const TinyShips: React.FC<{t: number}> = ({t}) => { const d = lam('#0b0e14');
  return (<group userData={QUIET}>{[[62, -150, 1], [78, -162, 0.8], [88, -140, 0.9]].map(([x, z, s], i) => <group key={i} position={[x, -2 + 0.2 * Math.sin(t * 2 + i), z]} rotation={[0.15 * Math.sin(t * 2.2 + i), 0, 0]} scale={s}>
    <mesh geometry={BOX} material={d} position={[0, 0.5, 0]} scale={[5, 1.0, 1.4]} /><mesh geometry={BOX} material={d} position={[0.2, 3, 0]} scale={[0.15, 5, 0.15]} />
    <mesh geometry={BOX} material={d} position={[-1.2, 2.4, 0]} scale={[0.12, 3.8, 0.12]} /></group>)}</group>); };
export const LightningFork: React.FC<{p: V3; k: number; seed: number}> = ({p, k, seed}) => {
  if (k <= 0.05) return null;
  const m = basic('#f4f6ff', {fog: false, transparent: true, opacity: Math.min(1, k)}), pts: V3[] = [[0, 0, 0]];
  for (let i = 1; i <= 7; i++) pts.push([pts[i - 1][0] + (rnd(seed * 13 + i) - 0.5) * 7, -i * 5.5, 0]);
  return (<group position={p} userData={QUIET}>{pts.slice(1).map((q, i) => { const a = pts[i], dx = q[0] - a[0], dy = q[1] - a[1], L = Math.hypot(dx, dy);
    return <mesh key={i} geometry={BOX} material={m} position={[(a[0] + q[0]) / 2, (a[1] + q[1]) / 2, 0]} rotation={[0, 0, Math.atan2(dy, dx)]} scale={[L, 0.5, 0.5]} layers={NOINK} />; })}</group>);
};

// ---------------------------------------------------------------- today: the post painted and lit, a parked car
const POST_LATHE = (() => { const pr: [number, number][] = [[0.28, 0], [0.28, 0.05], [0.262, 0.07], [0.255, 0.36], [0.272, 0.37], [0.272, 0.44], [0.25, 0.45], [0.245, 0.72], [0.26, 0.73], [0.26, 0.79], [0.24, 0.8], [0.22, 0.9], [0.17, 0.98], [0.09, 1.02], [0.06, 1.04]];
  return new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), 32); })();   // the old guns' silhouette above the setts: base ring, two bands, the breech
export const ModernPost: React.FC<{p: V3}> = ({p}) => (<group position={p} userData={HERO}>
  <mesh geometry={POST_LATHE} material={lam('#3a3f4a')} castShadow receiveShadow />
  <mesh material={lam('#3a3f4a')} position={[0, 1.1, 0]} castShadow><sphereGeometry args={[0.085, 32, 24]} /></mesh>
  <mesh material={lam('#ffd21f')} position={[0, 0.58, 0]}><cylinderGeometry args={[0.252, 0.252, 0.12, 32]} /></mesh>
  <pointLight position={[0.9, 1.6, 1.2]} color="#fff2d8" intensity={2.5} distance={3.5} decay={1.5} />
  <pointLight position={[-0.6, 1.8, -1.0]} color="#a9c8ff" intensity={1.6} distance={3} decay={1.5} />
</group>);
export const Car: React.FC<{p: V3; rotY: number; col: string}> = ({p, rotY, col}) => (<group position={p} rotation={[0, rotY, 0]} userData={HERO}>
  <mesh geometry={BOX} material={lam(col)} position={[0, 0.55, 0]} scale={[3.9, 0.62, 1.7]} castShadow />
  <mesh geometry={BOX} material={lam(col)} position={[-0.2, 1.08, 0]} scale={[2.1, 0.5, 1.55]} castShadow />
  <mesh geometry={BOX} material={lam('#9fd4ff')} position={[-0.2, 1.08, 0]} scale={[2.0, 0.42, 1.57]} />
  {[[-1.25, 0.82], [1.25, 0.82], [-1.25, -0.82], [1.25, -0.82]].map(([x, z], i) => <mesh key={i} material={lam('#1d1f26')} position={[x, 0.32, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.32, 0.32, 0.22, 18]} /></mesh>)}
</group>);

// ---------------------------------------------------------------- rain close to the lens (the harbour's rain skips the 6 m round the camera)
const RAIN_GEO = new THREE.BoxGeometry(0.01, 0.5, 0.01);
export const RainNear: React.FC<{c: V3; t: number; k: number; cam?: THREE.Vector3}> = ({c, t, k, cam}) => { if (k <= 0.02) return null;
  const m = basic('#d6e2f0', {transparent: true, opacity: 0.45 * k, depthWrite: false});
  return (<group userData={QUIET}>{Array.from({length: 260}, (_, i) => { const y = ((rnd(i + 3) * 6 - t * 11 * (0.8 + 0.4 * rnd(i))) % 6 + 6) % 6;
    const q: V3 = [c[0] + (rnd(i) - 0.5) * 9 + y * 0.2, c[1] + y - 1, c[2] + (rnd(i + 1) - 0.5) * 9];
    if (cam && Math.hypot(q[0] - cam.x, q[1] - cam.y, q[2] - cam.z) < 3.2) return null;   // no streak near the lens
    return <mesh key={i} geometry={RAIN_GEO} material={m} position={q} rotation={[0, 0, 0.2]} layers={NOINK} />; })}</group>); };
/** a torn wooden post bobbing in the water at p, tipped over */
export const FloatPost: React.FC<{p: V3; t: number; seed: number}> = ({p, t, seed}) => (
  <group position={[p[0], p[1] + 0.08 * Math.sin(t * 2.4 + seed), p[2]]} rotation={[Math.PI / 2 - 0.25 + 0.12 * Math.sin(t * 1.7 + seed), seed, 0.1 * Math.sin(t * 2 + seed)]} userData={HERO}>
    <BlendModel name="post21_wood" p={[0, -0.6, 0]} /></group>);
