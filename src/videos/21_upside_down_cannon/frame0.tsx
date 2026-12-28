// 21 frame 0 pieces, all opt-in through HarbourState (hole, stormLine, gulls): the hole dug for the first cannon with
// its lifted setts, earth heap, spade and crowbar; the storm line far out on the horizon (the stake); gulls over the
// harbour. Built in code from simple shapes (SETS.md detail budget: near the lens gets detail, far things are flat).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {NOINK} from '../../engine/look/ink';

type V3 = [number, number, number];
const rnd = (i: number) => { const s = Math.sin(i * 91.7) * 43758.5453; return s - Math.floor(s); };
const mats = new Map<string, THREE.Material>();
const lam = (c: string, o: THREE.MeshLambertMaterialParameters = {}) => { const k = c + JSON.stringify(o); let m = mats.get(k); if (!m) { m = new THREE.MeshLambertMaterial({color: c, ...o}); mats.set(k, m); } return m; };

// ---------------------------------------------------------------- the hole in the cobbles
const RIM_N = 26;
/** a flat disc with a ragged rim (the pit's mouth, the bare earth round it) */
const ragged = (seed: number, amp: number) => { const g = new THREE.CircleGeometry(1, RIM_N); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 1; i < p.count; i++) { const k = 1 + (rnd(seed + ((i - 1) % RIM_N)) - 0.5) * amp; p.setXY(i, p.getX(i) * k, p.getY(i) * k); } return g; };
const PIT = ragged(3, 0.2), EARTH = ragged(11, 0.28);
const PIT_MAT = new THREE.MeshBasicMaterial({color: '#120b07'});
const STONE = new THREE.SphereGeometry(1, 10, 7);
/** the earth heap: half a ball with a lumpy skin (the lumps follow the position, so the seam stays closed) */
const HEAP = (() => { const g = new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.09 * Math.sin(x * 9.1 + z * 7.3) + 0.07 * Math.sin(x * 17 - z * 13 + y * 5);
    p.setXYZ(i, x * k, y * (0.92 + 0.12 * Math.sin(x * 6 + z * 4)), z * k); }
  g.computeVertexNormals(); return g; })();
const COBBLE = ['#9a8f7e', '#857b6b', '#a49885', '#7d7364', '#91866f'];   // the quay's cobble tones, two steps darker: lifted setts show their dirty sides
const SHAFT = new THREE.CylinderGeometry(0.019, 0.021, 1, 10), BAR = new THREE.CylinderGeometry(0.017, 0.017, 1, 8);
const GRIP = new THREE.TorusGeometry(0.055, 0.015, 8, 16), BOXG = new THREE.BoxGeometry(1, 1, 1);
const HERO = {inkHero: true}, QUIET = {inkOff: true};

/** the hole for the first cannon at (x, z): `from` = the plan direction the cannon comes in from (its rim stays clear),
 *  `heap` = where the dug-out earth lies (offset from the hole), with the spade in it (`spade` = [turn, lean, x, z, roll]:
 *  radians, it leans toward -x of its own turn, from the blade tip at x, z on the heap's ground, rolled about its shaft;
 *  a lean over 0.8 lays it on the heap); `bar` = the crowbar's
 *  offset [x, z] and turn; `wall` = the side the pit is looked into from [x, z]: the far wall shows as a rim of earth */
export const Hole: React.FC<{x: number; z: number; from?: number; heap?: [number, number]; bar?: [number, number, number]; spade?: [number, number, number, number, number] | null; wall?: [number, number]}> = ({x, z, from, heap = [0.75, -0.5], bar, spade = [0.5, 0.24, -0.06, 0.02, 0], wall}) => {
  const ring = useMemo(() => Array.from({length: 13}, (_, i) => { const a = (i + rnd(i + 2) * 0.5) / 13 * Math.PI * 2, r = 0.5 + rnd(i + 20) * 0.13;
    return {a, p: [Math.cos(a) * r, 0.035 + rnd(i + 7) * 0.04, Math.sin(a) * r] as V3, rot: [(rnd(i + 30) - 0.5) * 1.1, rnd(i + 50) * 3, (rnd(i + 40) - 0.5) * 1.1] as V3, c: COBBLE[i % 5]}; }), []);
  // loose setts kicked a little further out
  const loose = useMemo(() => Array.from({length: 7}, (_, i) => { const a = rnd(i + 70) * Math.PI * 2, r = 0.8 + rnd(i + 80) * 0.55;
    return {a, p: [Math.cos(a) * r, 0.04, Math.sin(a) * r] as V3, rot: [0, rnd(i + 90) * 3, (rnd(i + 95) - 0.5) * 0.5] as V3, c: COBBLE[(i + 2) % 5]}; }), []);
  const clear = (a: number) => from === undefined || Math.abs(Math.atan2(Math.sin(a - from), Math.cos(a - from))) > 0.62;
  const hx = heap[0], hz = heap[1];
  return (<group position={[x, 0, z]}>
    <group userData={QUIET}>
      <mesh geometry={EARTH} material={lam('#6b4a2e')} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} scale={0.66} receiveShadow />
      {wall && <mesh geometry={PIT} material={lam('#4b321f')} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.011, 0]} scale={0.49} receiveShadow />}
      <mesh geometry={PIT} material={PIT_MAT} rotation={[-Math.PI / 2, 0, 0]} position={wall ? [wall[0] * 0.09, 0.014, wall[1] * 0.09] : [0, 0.012, 0]} scale={wall ? 0.43 : 0.47} />
      {[...ring, ...loose].filter((s) => clear(s.a)).map((s, i) => <mesh key={i} geometry={BOXG} material={lam(s.c)} position={s.p} rotation={s.rot} scale={[0.13 + 0.03 * rnd(i + 5), 0.065, 0.09]} castShadow receiveShadow />)}
    </group>
    {/* the dug-out earth, a few setts on it, the spade stuck in */}
    <group position={[hx, 0, hz]}>
      <mesh geometry={HEAP} material={lam('#57453a')} scale={[0.46, 0.3, 0.4]} castShadow receiveShadow userData={HERO} />
      <group userData={QUIET}>
        {[[0.3, 0.16, 0.2], [-0.34, 0.12, 0.18], [0.08, 0.3, -0.12], [-0.12, 0.2, 0.3], [0.4, 0.05, -0.2]].map(([a, b, c], i) =>
          <mesh key={i} geometry={i % 2 ? STONE : BOXG} material={lam(i % 2 ? '#553720' : COBBLE[i])} position={[a * 0.88, b * 0.88, c * 0.88]} rotation={[i, i * 2, 0.4]} scale={i % 2 ? [0.07, 0.05, 0.06] : [0.15, 0.075, 0.1]} castShadow />)}
      </group>
      {spade && <group position={[spade[2], spade[1] > 0.8 ? 0.05 : 0.14, spade[3]]} rotation={[0, spade[0], spade[1]]} userData={{inkHero: true, inkGroup: true}}>
        <group rotation={[0, spade[4], 0]}>
          <mesh geometry={SHAFT} material={lam('#d9a35c')} position={[0, 0.62, 0]} scale={[1, 0.86, 1]} castShadow />
          <mesh geometry={GRIP} material={lam('#d9a35c')} position={[0, 1.09, 0]} castShadow />
          <mesh geometry={BOXG} material={lam('#6d7580')} position={[0, 0.1, 0]} scale={[0.2, 0.26, 0.016]} castShadow />
        </group>
      </group>}
    </group>
    {/* the crowbar he prised the setts up with, lying by the hole */}
    {bar && <group position={[bar[0], 0.03, bar[1]]} rotation={[0, bar[2], 0]} userData={{inkHero: true, inkGroup: true}}>
      <mesh geometry={BAR} material={lam('#3b3f47')} rotation={[0, 0, Math.PI / 2]} castShadow />
      <mesh geometry={BAR} material={lam('#3b3f47')} position={[0.535, 0.035, 0]} rotation={[0, 0, Math.PI / 2 - 0.7]} scale={[1, 0.13, 1]} castShadow />
    </group>}
  </group>);
};

// ---------------------------------------------------------------- the storm line on the horizon (the stake)
const STORM_R = 380, STORM_H = 34, STORM_A0 = Math.PI / 2 - 0.25, STORM_AL = Math.PI + 0.5;   // an arc round the seaward half
const STORM_GEO = new THREE.CylinderGeometry(STORM_R, STORM_R, STORM_H, 96, 1, true, STORM_A0, STORM_AL);
let stormTex: THREE.CanvasTexture | null = null;
/** the painted bank: a flat dark foot on the horizon, cauliflower tops, tallest off the bow (north-west), down to
 *  nothing at both ends of the arc; hazed blue-grey because it is far away */
function stormMap(): THREE.CanvasTexture {
  if (stormTex) return stormTex;
  const W = 2048, H = 192, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  const top = (x: number) => { const u = x / W, e = Math.max(0, Math.min(1, (u - 0.03) / 0.94)), env = Math.pow(Math.sin(Math.PI * Math.pow(e, 1.3)), 0.7);
    return H * env * (0.34 + 0.18 * Math.sin(u * 23) + 0.12 * Math.sin(u * 61 + 1) + 0.06 * Math.sin(u * 140 + 2)); };
  const puffs = Array.from({length: 360}, (_, i) => { const x = rnd(i) * W, t = top(x); return {x, y: H - t, r: 6 + rnd(i + 3) * 0.2 * t}; }).filter((p) => H - p.y > 8);
  g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 4) g.lineTo(x, H - top(x)); g.lineTo(W, H); g.closePath(); g.fill();
  for (const p of puffs) { g.beginPath(); g.arc(p.x, p.y + p.r * 0.3, p.r, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-atop';
  // the body, column by column from its own top: grey heads, a dark slate belly, a paler veil of rain along the foot
  for (let x = 0; x < W; x += 4) { const t = top(x) + 16, gr = g.createLinearGradient(0, H - t, 0, H);
    gr.addColorStop(0, '#8f95a3'); gr.addColorStop(0.3, '#5d6374'); gr.addColorStop(0.6, '#3d4152'); gr.addColorStop(0.86, '#383c4c'); gr.addColorStop(1, '#575c6c');
    g.fillStyle = gr; g.fillRect(x, 0, 4, H); }
  // each puff a ball lit by the low sun (the east: smaller u, the canvas's left)
  for (const p of puffs) { const cy = p.y + p.r * 0.3, rg = g.createRadialGradient(p.x - p.r * 0.4, cy - p.r * 0.45, p.r * 0.08, p.x, cy, p.r);
    rg.addColorStop(0, 'rgba(206,211,221,0.8)'); rg.addColorStop(0.55, 'rgba(140,147,163,0.3)'); rg.addColorStop(1, 'rgba(56,60,76,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(p.x, cy, p.r, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(128,135,152,0.5)'; g.lineWidth = 1.5;
  for (let i = 0; i < 420; i++) { const x = rnd(i + 500) * W, t = top(x); if (t < 20) continue; const y0 = H - t * (0.1 + 0.25 * rnd(i + 600)); g.beginPath(); g.moveTo(x, y0); g.lineTo(x + 6, H); g.stroke(); }
  g.globalCompositeOperation = 'source-over';
  stormTex = new THREE.CanvasTexture(c); stormTex.colorSpace = THREE.SRGBColorSpace; stormTex.anisotropy = 8; return stormTex;
}
/** k 0..1 = how much of it shows; (x, y) = the arc's centre on the quay line and the sea level */
export const StormLine: React.FC<{k: number; x: number; y: number}> = ({k, x, y}) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({map: stormMap(), transparent: true, depthWrite: false, fog: false, side: THREE.BackSide}), []);
  mat.opacity = Math.min(1, k);
  return <mesh geometry={STORM_GEO} material={mat} position={[x, y + STORM_H / 2 - 0.4, 0]} renderOrder={-5} layers={NOINK} userData={QUIET} />;
};

// ---------------------------------------------------------------- gulls
const WING = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.065); s.lineTo(0.3, -0.055); s.lineTo(0.56, 0.035); s.lineTo(0.3, 0.075); s.lineTo(0, 0.06); s.closePath();
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g; })();
const GULL_WHITE = new THREE.MeshLambertMaterial({color: '#ffffff', side: THREE.DoubleSide, emissive: '#8f9aa8', emissiveIntensity: 0.35});
const GULL_SIZE = 1.5;   // drawn half as big again as a real gull, so they read on a phone
const GULL_BODY = new THREE.SphereGeometry(1, 8, 6);
/** gulls wheeling over the water: each circles its own point `at[i]` (r = at[i][3] metres), gliding with slow wing beats */
export const Gulls: React.FC<{t: number; at: [number, number, number, number][]}> = ({t, at}) => (<group userData={QUIET}>
  {at.map(([x, y, z, r], i) => { const a = t * (0.55 + 0.2 * rnd(i + 1)) * (i % 2 ? -1 : 1) + i * 2.1, flap = 0.22 + 0.4 * Math.sin(t * (5.5 + i) + i * 1.7);
    const dir = i % 2 ? -1 : 1;
    return (<group key={i} position={[x + Math.cos(a) * r, y + 0.25 * Math.sin(a * 2 + i), z + Math.sin(a) * r]} rotation={[0, -a + (dir > 0 ? 0 : Math.PI), 0]} scale={GULL_SIZE}>
      <group rotation={[0, 0, 0.3 * dir]}>
        <mesh geometry={GULL_BODY} material={GULL_WHITE} scale={[0.07, 0.06, 0.2]} layers={NOINK} />
        <mesh geometry={WING} material={GULL_WHITE} rotation={[0, 0, flap]} layers={NOINK} />
        <mesh geometry={WING} material={GULL_WHITE} rotation={[0, 0, -flap]} scale={[-1, 1, 1]} layers={NOINK} />
      </group>
    </group>); })}
</group>);
