// 21 town (rules V17-V19): the canal-house town behind the quay, dense enough for a close aerial. Front row facing the
// quay road (z 24.5) with shops, an opening onto a square (x 4..26) with the clock tower, a tree-lined canal behind the
// front row (z 38..46), then rows behind rows to z ~100. Blender pieces from tools/blender/lib_town21.py
// (public/models/blender: canal21_*, shop21_*, tree21_*, carriage21, wagon21, clocktower21, stall21, roofblock21_*);
// horses are the video 19 Sketchfab horse (kits/georgian/horse_glb). Houses face +z in their own frame (origin at the
// front-bottom-centre); rotY = PI turns a facade to the quay (-z).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BlendModel} from '../../engine/kits/napoleonic/blend';
import {HorseGlb} from '../../engine/kits/georgian/horse_glb';
import {vehiclesAt} from './townsfolk';
import {Asset} from './harbour';

type V3 = [number, number, number];
/** pieces baked so far (lib_town21 fills in the rest; add a name here when its GLB lands) */
export const TOWN_HAVE = new Set(['canal21_a', 'canal21_b', 'canal21_c', 'canal21_d', 'canal21_e', 'canal21_f', 'canal21_g', 'canal21_h',
  'shop21_baker', 'shop21_fish', 'shop21_chandler', 'shop21_cloth', 'shop21_tavern', 'tree21_a', 'tree21_b', 'tree21_c', 'carriage21',
  'wagon21', 'stall21', 'bench21', 'flowerbox21', 'roofblock21_a', 'roofblock21_b', 'roofblock21_c', 'clocktower21']);
const have = (n: string) => TOWN_HAVE.has(n);
/** facade widths (m), from index.json */
const W: Record<string, number> = {canal21_a: 6, canal21_b: 5.5, canal21_c: 6.5, canal21_d: 5, canal21_e: 7, canal21_f: 6, canal21_g: 5.5, canal21_h: 6,
  shop21_baker: 6, shop21_fish: 5.5, shop21_chandler: 6, shop21_tavern: 5.5, shop21_cloth: 6.5};
const HOUSES = ['canal21_a', 'canal21_c', 'canal21_b', 'canal21_f', 'canal21_d', 'canal21_h', 'canal21_e', 'canal21_g'];
const SHOPS = ['shop21_baker', 'shop21_fish', 'shop21_chandler', 'shop21_tavern', 'shop21_cloth'];
const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };

/** a row of houses along x from x0 to x1 with its facades on line z, facing +z (face 1) or -z (face -1); gaps [x0, x1]
 *  stay open; shopEvery: every n-th house is a shop */
function row(x0: number, x1: number, z: number, face: 1 | -1, seed: number, gaps: [number, number][] = [], shopEvery = 0) {
  const out: {name: string; x: number}[] = []; let x = x0, i = 0;
  while (x < x1) {
    const shop = shopEvery > 0 && i % shopEvery === 2 ? SHOPS.filter(have)[(i / shopEvery | 0) % Math.max(1, SHOPS.filter(have).length)] : undefined;
    const name = shop ?? HOUSES[Math.floor(rnd(seed + i) * HOUSES.length)], w = W[name] ?? 6;
    const g = gaps.find(([a, b]) => x + w > a && x < b);
    if (g) { x = g[1]; i++; continue; }
    out.push({name, x: x + w / 2}); x += w; i++;
  }
  return out.map((h) => ({...h, z, rotY: face > 0 ? 0 : Math.PI}));
}
const SQUARE: [number, number] = [4, 26];
/** window rows painted on a gable wall that a gap or a corner leaves in view (transparent but for frames and glass) */
let sideWinM: THREE.MeshBasicMaterial | null = null;
function sideWinMat() {
  if (sideWinM) return sideWinM;
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d')!;
  g.clearRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const x = 30 + k * 76, y = 22 + r * 60; g.fillStyle = '#f4f1ea'; g.fillRect(x - 4, y - 4, 44, 52); g.fillStyle = '#2b3a4a'; g.fillRect(x, y, 36, 44); g.fillStyle = '#f4f1ea'; g.fillRect(x + 16, y, 4, 44); g.fillRect(x, y + 20, 36, 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (sideWinM = new THREE.MeshBasicMaterial({map: t, transparent: true, alphaTest: 0.5, toneMapped: false}));
}
/** the front-row houses at the square's edges: their side walls face into the opening */
const CORNERS = () => { const w = FRONT.filter((h) => h.x < SQUARE[0]).sort((a, b) => b.x - a.x)[0], e = FRONT.filter((h) => h.x > SQUARE[1]).sort((a, b) => a.x - b.x)[0];
  return [{x: w.x + (W[w.name] ?? 6) / 2 + 0.05, rotY: Math.PI / 2}, {x: e.x - (W[e.name] ?? 6) / 2 - 0.05, rotY: -Math.PI / 2}]; };
const CANAL = {z0: 38, z1: 46};
const FRONT = row(-130, 130, 24.5, -1, 1, [SQUARE], 4);
const CANAL_N = row(-80, 110, CANAL.z1 + 4, -1, 40, [SQUARE], 5);        // across the canal, facing it
// every row faces the harbour (-z), so the aerial from the quay sees gabled fronts, never plain backs
const BACK2 = row(-80, 110, 66, -1, 80);
const BACK3 = row(-80, 110, 82, -1, 120);
/** the last rows: joined blocks of 3-4 houses (simpler, ~21 m long), only seen from above */
const BLOCKS = (z: number, face: 1 | -1, s: number) => Array.from({length: 9}, (_, i) => ({name: ['roofblock21_a', 'roofblock21_b', 'roofblock21_c'][(i + s) % 3], x: -70 + i * 21.5, z, rotY: face > 0 ? 0 : Math.PI}));
const BACK3B = row(-80, 110, 98, -1, 200);
const BACK4 = [...BLOCKS(116, -1, 0), ...BLOCKS(130, -1, 1)];
const TREES: {name: string; p: V3}[] = [
  ...[-60, -44, -28, 46, 60, 74, 88].map((x, i) => ({name: i % 2 ? 'tree21_b' : 'tree21_a', p: [x, 0, 12.4] as V3})),
  ...Array.from({length: 16}, (_, i) => ({name: i % 3 === 2 ? 'tree21_b' : 'tree21_a', p: [-76 + i * 12 + (i > 6 ? 18 : 0), 0, CANAL.z0 - 1.6 + (i % 2) * (CANAL.z1 - CANAL.z0 + 3.2)] as V3})),
  {name: 'tree21_a', p: [3.2, 0, 36.6]}, {name: 'tree21_b', p: [27, 0, 36.6]}, {name: 'tree21_c', p: [8, 0, 44.5]}, {name: 'tree21_c', p: [22, 0, 44.5]},
];

/** the trees' green, toned down ~25 % in saturation and ~15 % darker (they read neon from above) */
const TREE_TONE = {tint: '#c2cbb4'};
const lam = new Map<string, THREE.MeshLambertMaterial>();
const mat = (k: string, c: string) => { let m = lam.get(k); if (!m) { m = new THREE.MeshLambertMaterial({color: c}); lam.set(k, m); } return m; };
const BOX = new THREE.BoxGeometry(1, 1, 1);
let settsM: THREE.MeshLambertMaterial | null = null;
/** the square's setts (painted): small grey-brown stones in running bond */
function settsMat() {
  if (settsM) return settsM;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!;
  g.fillStyle = '#8f8576'; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++) for (let k = 0; k < 9; k++) { g.fillStyle = ['#c9bda8', '#b8ab95', '#d2c5ad', '#ab9d88'][(r * 7 + k * 3) % 4]; g.fillRect(k * 32 - (r % 2) * 16 + 2, r * 16 + 2, 28, 12); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 4);
  return (settsM = new THREE.MeshLambertMaterial({map: t}));
}

const Houses: React.FC<{list: {name: string; x: number; z: number; rotY: number}[]}> = ({list}) => (<>
  {list.filter((h) => have(h.name)).map((h, i) => <BlendModel key={i} name={h.name} p={[h.x, 0, h.z]} rotY={h.rotY} />)}
</>);

/** the canal behind the front row: water, stone banks, cobbled quays on both sides */
const Canal: React.FC = () => (<group userData={{inkOff: true}}>
  <mesh geometry={BOX} material={mat('canalwater', '#3d7f9a')} position={[0, -1.4, (CANAL.z0 + CANAL.z1) / 2]} scale={[420, 0.1, CANAL.z1 - CANAL.z0]} receiveShadow />
  {[CANAL.z0, CANAL.z1].map((z, i) => <mesh key={i} geometry={BOX} material={mat('canalbank', '#b5a892')} position={[0, -0.7, z + (i ? 0.25 : -0.25)]} scale={[420, 1.4, 0.5]} receiveShadow />)}
  <mesh geometry={BOX} material={mat('lane', '#a89c88')} position={[0, -0.02, (34.5 + CANAL.z0) / 2]} scale={[420, 0.04, CANAL.z0 - 34.5]} receiveShadow />
  <mesh geometry={BOX} material={mat('lane', '#a89c88')} position={[0, -0.02, (CANAL.z1 + CANAL.z1 + 4) / 2]} scale={[420, 0.04, 4]} receiveShadow />
  {/* the square: setts from the quay road to the canal, a bridge over the canal behind it */}
  <mesh geometry={BOX} material={settsMat()} position={[(SQUARE[0] + SQUARE[1]) / 2, -0.01, 31]} scale={[SQUARE[1] - SQUARE[0] + 10, 0.03, 14]} receiveShadow />
  <mesh geometry={BOX} material={mat('bridge', '#c2b49a')} position={[(SQUARE[0] + SQUARE[1]) / 2, 0.15, (CANAL.z0 + CANAL.z1) / 2]} scale={[10, 0.4, CANAL.z1 - CANAL.z0 + 1]} castShadow receiveShadow />
  {/* the square goes on across the bridge round the clock tower */}
  <mesh geometry={BOX} material={settsMat()} position={[(SQUARE[0] + SQUARE[1]) / 2, -0.01, 56]} scale={[SQUARE[1] - SQUARE[0] + 2, 0.03, 12]} receiveShadow />
  {/* the ground under the back rows */}
  <mesh geometry={BOX} material={mat('background', '#a89c88')} position={[0, -0.03, 92.5]} scale={[420, 0.04, 85]} receiveShadow />
</group>);

/** horse-drawn traffic on the quay road */
const Traffic: React.FC<{t: number}> = ({t}) => (<>
  {vehiclesAt(t).filter((v) => have(v.kind)).map((v, i) => (<group key={i} position={v.p} rotation={[0, v.rotY, 0]}>
    <BlendModel name={v.kind} />
    <HorseGlb p={[3.9, 0, 0]} walk={v.walk} coat={i % 2 ? 'grey' : 'bay'} />
  </group>))}
</>);

export const Town21: React.FC<{t: number}> = ({t}) => (<group>
  <Houses list={FRONT} /><Houses list={CANAL_N} /><Houses list={BACK2} /><Houses list={BACK3} /><Houses list={BACK3B} /><Houses list={BACK4} />
  {CORNERS().map((c, i) => <mesh key={'sw' + i} material={sideWinMat()} position={[c.x, 7, 29.5]} rotation={[0, c.rotY, 0]}><planeGeometry args={[9, 11]} /></mesh>)}
  {/* two houses turned to face across the square, so its sides are fronts, not blank gable walls */}
  <BlendModel name="shop21_tavern" p={[SQUARE[0] - 0.2, 0, 29.6]} rotY={Math.PI / 2} />
  <BlendModel name="canal21_c" p={[SQUARE[1] + 0.2, 0, 29.6]} rotY={-Math.PI / 2} />
  <Canal />
  {TREES.filter((tr) => have(tr.name)).map((tr, i) => <BlendModel key={i} name={tr.name} p={tr.p} rotY={rnd(i) * 6} o={TREE_TONE} />)}
  {have('clocktower21') && <BlendModel name="clocktower21" p={[15, 0, 52]} rotY={Math.PI} />}
  {have('stall21') && [[8.5, 0, 29], [13, 0, 27.6], [18, 0, 28.2], [22, 0, 30.4], [10.5, 0, 33.4]].map((p, i) => <BlendModel key={i} name="stall21" p={p as V3} rotY={Math.PI + [-0.3, 0.1, 0.2, 0.5, -0.1][i]} />)}
  {/* the well in the middle of the square, handcarts and barrels about it */}
  <group position={[16, 0, 32.6]}>
    <mesh material={mat('wellstone', '#b5a892')} position={[0, 0.45, 0]} castShadow receiveShadow><cylinderGeometry args={[1.1, 1.2, 0.9, 20]} /></mesh>
    <mesh material={mat('wellwater', '#2d5f78')} position={[0, 0.88, 0]}><cylinderGeometry args={[0.85, 0.85, 0.04, 20]} /></mesh>
    {[-0.95, 0.95].map((x) => <mesh key={x} material={mat('wellwood', '#7a4f2a')} position={[x, 1.5, 0]} castShadow><boxGeometry args={[0.14, 1.4, 0.14]} /></mesh>)}
    <mesh material={mat('wellroof', '#b8452e')} position={[0, 2.35, 0]} rotation={[0, 0, Math.PI / 4]} castShadow><boxGeometry args={[1.1, 1.1, 1.6]} /></mesh>
  </group>
  {[[6.5, 0, 26.8, 0.4], [24.5, 0, 34.5, 2.6]].map(([x, y, z, r], i) => <Asset key={'hc' + i} file="cart" p={[x, y, z]} rotY={r} s={1.2} />)}
  {[[12.2, 0, 30.6], [12.9, 0, 30.9], [20.6, 0, 33.6], [7.4, 0, 31.8]].map((p, i) => <Asset key={'bl' + i} file="barrel" p={p as V3} rotY={i} />)}
  {have('bench21') && [[7, 0, 36.6, 0], [23, 0, 36.6, 0], [-20, 0, 13.2, Math.PI], [50, 0, 13.2, Math.PI]].map(([x, y, z, r], i) => <BlendModel key={'b' + i} name="bench21" p={[x, y, z]} rotY={r} />)}
  <Traffic t={t} />
  {/* a carriage waiting outside the shops, its horse standing */}
  {have('carriage21') && <group position={[-4.5, 0, 20.9]}><BlendModel name="carriage21" /><HorseGlb p={[3.9, 0, 0]} coat="chestnut" /></group>}
</group>);
