// 21 harbour: the one continuous world of video 21 (SETS.md). The quay top is y 0 with its edge at z 0, the sea at
// y -2; x runs along the quay. Pieces: Sketchfab models cut by tools/glb/harbour21.py (public/models/kits/harbour21,
// credits in public/models/CREDITS.md), Blender library objects (BlendModel: cannon21_*, house21_*, lighthouse21,
// post21_wood, derrick21, crate21) and code (quay, cobbles, sea, road, sky pieces, sails, storm).
// Everything time-driven takes the story's state (HarbourState) so the stage decides what happens when.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {NOINK} from '../../engine/look/ink';
import {useLoader} from '@react-three/fiber';
import {staticFile, getInputProps} from 'remotion';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {BlendModel} from '../../engine/kits/napoleonic/blend';
import {GroundShade} from '../../engine/kits/shade';
import {GlbSkyDome, type GlbSkyKind} from '../../engine/kits/alpine/sketchfab';
import {Hole, StormLine, Gulls} from './frame0';
import {Town21} from './town21';

type V3 = [number, number, number];
export const SEA_Y = -2;
export const CX = [20, 14, 8, 2, -4, -10];          // the hero's cannons along the quay edge
export const POSTX = [26, 32, 38, 44];               // the wooden posts, later the new cast posts
export const LIGHTHOUSE: V3 = [72, 0.2, -33];
export const SHIP0: V3 = [4, SEA_Y, -8.2];
/** ship.glb (manifest.json): keel on y 0, waterline 0.74, main deck 2.14 amidships, hull x -17..13, beam 9.9 */
export const SHIP_WATER = 0.74;
export const DECK_Y = SEA_Y - SHIP_WATER + 2.14;

/** what the story shows at a moment (all 0..1 unless said) */
export type HarbourState = {
  t: number;                    // seconds, for the idle motion (waves, flags, gulls, smoke)
  cannons: number[];            // per cannon: 0 hidden, 0..1 dropping in, 1 in place (CX order)
  cannon0?: {x: number; y: number; z: number; rotZ: number; rotY?: number};   // the first cannon while it lies on the cart and tips (rotY: turned in plan after the tip)
  posts: number[];              // per wooden post: 0 standing, 0..1 tearing out, >= 1 gone
  newPosts: number[];           // per new cast post: 0 hidden, 0..1 dropping, the glow fading after
  ship: {dz: number; roll: number; bob: number; dx?: number; yaw?: number; yawEast?: number};   // dx: moored further along the quay (m, default 0); yaw / yawEast: the main / east ship turning as they drift (rad)
  boats: number;                // 0 tied at the east quay, 0..1 drifting out
  karmaBoats: boolean;          // the boats tied along the row of cannons
  storm: number;                // 0 calm, 1 full storm (sky, sea, rain, wind)
  flash: number;                // lightning 0..1
  beam: number;                 // the lighthouse lamp on 0..1
  heap: number;                 // spare guns left on the heap (0..3)
  cutaway: boolean;             // the turn's section through the quay
  modern: boolean;              // the match cut: a modern dock
  modernPosts?: boolean;        // the story draws its own painted posts: no new posts and no stumps here
  binoculars?: {p: V3; rotY: number};   // the keeper's binoculars (harbour21 binoculars.glb, forward +x), held at his eyes
  ropes?: [V3, V3, number][];   // mooring lines [from, to, sag m]: thick hemp, nearly taut when they hold
  sky: GlbSkyKind;
  // ---- frame 0 (all opt-in; frame0.tsx): absent = the harbour as before
  hole?: {x: number; z: number; from?: number; heap?: [number, number]; bar?: [number, number, number]; spade?: [number, number, number, number, number]; wall?: [number, number]};   // the hole dug for the first cannon: lifted setts, earth heap + spade, crowbar
  cart?: {x: number; z: number; rotY: number; tip: number};   // the hand cart on its own spot (tip: radians about the axle, tail down); absent = level under cannon0
  stormLine?: number;           // the stake: a dark storm line far out on the horizon, 0..1
  gulls?: [number, number, number, number][];   // gulls: the point each circles [x, y, z] and its radius
};

// ---------------------------------------------------------------- Sketchfab pieces (public/models/kits/harbour21)
const flatMats = new Map<string, THREE.Material>();
/** rope and mast materials get a warm glow so spars and stays never go black against the sky */
function flatOf(m: THREE.Material): THREE.Material {
  const s = m as THREE.MeshStandardMaterial; const k = (s.map?.uuid ?? '') + s.color?.getHexString() + s.name;
  let f = flatMats.get(k);
  if (!f) { f = new THREE.MeshLambertMaterial({map: s.map ?? null, color: /rope/i.test(s.name) ? new THREE.Color('#8a6a44') : s.color ?? new THREE.Color('#ffffff'), name: s.name,
    emissive: /glass/i.test(s.name) ? new THREE.Color('#ffcf7a') : /rope|mast/i.test(s.name) ? new THREE.Color('#5a4128') : new THREE.Color('#000000'), emissiveIntensity: /rope|mast/i.test(s.name) ? 1 : 0}); flatMats.set(k, f); }
  return f;
}
/** the ship model's standing rigging shares the 'iron' material with its guns: move the triangles high in the masts or out
 *  over the bowsprit (centre above y 8.6, above 5 forward of midships, or past x 13.2, model space) out: they drew as thick black bars across
 *  the sky in every ship shot; the rope and mast materials still carry the rigging */
const STAY_MAT = new THREE.MeshLambertMaterial({color: '#7a5c3a', name: 'stays'});
function splitStays(o: THREE.Object3D) {
  const adds: [THREE.Object3D, THREE.Mesh][] = [];
  o.traverse((n) => { const m = n as THREE.Mesh; if (!m.isMesh || Array.isArray(m.material) || !/iron/i.test(m.material.name)) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, pos = g.attributes.position, keep: number[] = [], stay: number[] = [];
    for (let i = 0; i < pos.count; i += 3) { let x = 0, y = 0; for (let k = 0; k < 3; k++) { x += pos.getX(i + k) / 3; y += pos.getY(i + k) / 3; }
      (y > 8.6 || (y > 5.0 && x > 2) || x > 13.2 ? stay : keep).push(i); }
    if (!stay.length) return;
    const part = (idx: number[]) => { const out = new THREE.BufferGeometry();
      for (const name of Object.keys(g.attributes)) { const a = g.attributes[name] as THREE.BufferAttribute, w = a.itemSize, arr = new Float32Array(idx.length * 3 * w);
        idx.forEach((i, j) => { for (let k = 0; k < 3 * w; k++) arr[j * 3 * w + k] = (a.array as ArrayLike<number>)[i * w + k]; });
        out.setAttribute(name, new THREE.BufferAttribute(arr, w)); }
      return out; };
    m.geometry = part(keep);
    const r = new THREE.Mesh(part(stay), STAY_MAT); r.position.copy(m.position); r.quaternion.copy(m.quaternion); r.scale.copy(m.scale); r.layers.set(NOINK);
    if (m.parent) adds.push([m.parent, r]); });
  void adds;   // dropped: at any distance they drew as thick black bars across the sky (Fable v8 item 11)
}
/** a harbour21 model: flat (Lambert) materials, no shine (rule V14), shadows on; glass materials can glow (glow 0..1) */
/** drop the triangles whose centre lies inside any box [min, max] (model space): parts of a download we don't want */
function cutBoxes(o: THREE.Object3D, boxes: [V3, V3][]) {
  const bx = boxes.map(([a, b]) => new THREE.Box3(new THREE.Vector3(...a), new THREE.Vector3(...b))), c = new THREE.Vector3();
  o.traverse((n) => { const m = n as THREE.Mesh; if (!m.isMesh) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), pos = g.attributes.position, keep: number[] = [];
    for (let i = 0; i < pos.count; i += 3) { c.set(0, 0, 0); for (let k = 0; k < 3; k++) c.add(new THREE.Vector3(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k)));
      c.multiplyScalar(1 / 3).applyMatrix4(m.matrix); if (!bx.some((b) => b.containsPoint(c))) keep.push(i); }
    if (keep.length * 3 === pos.count) return;
    const out = new THREE.BufferGeometry();
    for (const name of Object.keys(g.attributes)) { const a = g.attributes[name] as THREE.BufferAttribute, w = a.itemSize, arr = new Float32Array(keep.length * 3 * w);
      keep.forEach((i, j) => { for (let k = 0; k < 3 * w; k++) arr[j * 3 * w + k] = (a.array as ArrayLike<number>)[i * w + k]; });
      out.setAttribute(name, new THREE.BufferAttribute(arr, w)); }
    m.geometry = out; });
}
export const Asset: React.FC<{file: string; p?: V3; rotY?: number; s?: number; glow?: number; hero?: boolean; cut?: [V3, V3][]}> = ({file, p = [0, 0, 0], rotY = 0, s = 1, glow = 0, hero = false, cut}) => {
  const g = useLoader(GLTFLoader, staticFile(`models/kits/harbour21/${file}.glb`));
  const obj = useMemo(() => {
    const o = g.scene.clone(true);
    o.traverse((n) => { const m = n as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true;
      m.material = Array.isArray(m.material) ? m.material.map(flatOf) : flatOf(m.material);
      if (!Array.isArray(m.material) && /rope|mast/i.test(m.material.name)) m.layers.set(NOINK); } });   // rigging and spars (the mast material holds the stays too): no black ink outline
    if (cut) { o.updateMatrixWorld(true); cutBoxes(o, cut); }
    if (file === 'ship') splitStays(o);
    return o;
  }, [g, cut, file]);
  obj.traverse((n) => { const m = n as THREE.Mesh; if (m.isMesh) { const mt = m.material as THREE.MeshLambertMaterial; if (/glass/i.test(mt.name)) mt.emissiveIntensity = glow * 1.6; } });
  return <group position={p} rotation={[0, rotY, 0]} scale={s} userData={hero ? {inkHero: true} : {inkOff: true}}><primitive object={obj} /></group>;
};

// ---------------------------------------------------------------- painted textures (cobbles, granite, setts, earth)
const texCache = new Map<string, THREE.CanvasTexture>();
function paint(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number]) {
  let t = texCache.get(key);
  if (!t) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; texCache.set(key, t); }
  t.repeat.set(rep[0], rep[1]); return t;
}
const rnd = (i: number) => { const s = Math.sin(i * 91.7) * 43758.5453; return s - Math.floor(s); };
const cobbles = (g: CanvasRenderingContext2D) => {
  g.fillStyle = '#8f8576'; g.fillRect(0, 0, 512, 512);
  const tones = ['#c9bda8', '#b8ab95', '#d6c9b0', '#a99b86', '#c2b49a'];
  for (let row = 0; row < 16; row++) for (let col = 0; col < 12; col++) {
    const x = col * 43 + (row % 2) * 21 + rnd(row * 31 + col) * 6, y = row * 32 + rnd(col * 17 + row) * 4, i = row * 12 + col;
    g.fillStyle = tones[i % tones.length]; g.beginPath(); g.ellipse(x, y, 19, 13, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.ellipse(x - 4, y - 4, 10, 5, 0, 0, 7); g.fill();
  }
};
const granite = (g: CanvasRenderingContext2D) => {
  g.fillStyle = '#b5a892'; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 4; i++) { g.fillStyle = ['#c4b8a2', '#ad9f88', '#bdb099', '#b2a58e'][i]; g.fillRect(i * 128 + 3, 3, 122, 122); }
  g.fillStyle = 'rgba(0,0,0,0.06)'; for (let i = 0; i < 600; i++) g.fillRect(rnd(i) * 512, rnd(i + 7) * 128, 2, 2);
};
const setts = (g: CanvasRenderingContext2D) => {
  g.fillStyle = '#6a6662'; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++) for (let c = 0; c < 8; c++) { g.fillStyle = ['#8a8580', '#7e7a75', '#95908a'][(r + c) % 3]; g.fillRect(c * 32 + (r % 2) * 16 + 2, r * 16 + 2, 28, 12); }
};
const earth = (g: CanvasRenderingContext2D) => {
  g.fillStyle = '#7a5434'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) { g.fillStyle = y % 64 ? '#6e4b2e' : '#86603c'; g.fillRect(0, y, 256, 14); }
  for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(40,25,15,0.35)'; g.beginPath(); g.arc(rnd(i) * 256, rnd(i + 3) * 256, 2 + rnd(i + 9) * 4, 0, 7); g.fill(); }
};
const lam = (k: string, o: THREE.MeshLambertMaterialParameters) => { let m = lamCache.get(k) as THREE.MeshLambertMaterial; if (!m) { m = new THREE.MeshLambertMaterial(o); lamCache.set(k, m); } return m; };
const lamCache = new Map<string, THREE.Material>();
const BOX = new THREE.BoxGeometry(1, 1, 1);

// ---------------------------------------------------------------- the day sky's clouds and the far headlands on the horizon
const CLOUDS: [number, number, number, number][] = [[-160, 70, -260, 1.3], [-40, 85, -300, 1.0], [90, 75, -270, 1.5], [210, 90, -310, 1.1], [30, 64, -230, 0.8]];
const DaySky: React.FC<{storm: number}> = ({storm}) => {
  const white = useMemo(() => new THREE.MeshLambertMaterial({color: '#ffffff', emissive: '#c9d8ea', fog: false}), []);
  const land = useMemo(() => new THREE.MeshLambertMaterial({color: '#7f9aa6'}), []);
  return (<group userData={{inkOff: true}}>
    {storm < 0.3 && CLOUDS.map(([x, y, z, s], i) => <group key={i} position={[x, y, z]} scale={s}>
      {[[-14, 0, 0, 12], [0, 4, 2, 16], [15, 0, -1, 12], [6, -4, 4, 10], [-6, -4, 3, 10]].map(([a, b, c, r], j) =>
        <mesh key={j} material={white} position={[a, b, c]} scale={[1, 0.62, 0.7]}><sphereGeometry args={[r, 16, 12]} /></mesh>)}</group>)}
    {/* headlands far out, low on the horizon, so the sea doesn't end in an empty line */}
    {[[-200, -250, 50], [-90, -270, 34], [150, -260, 46], [240, -230, 40]].map(([x, z, r], i) => <mesh key={i} material={land} position={[x, SEA_Y - r * 0.82, z]} scale={[1.8, 1, 1]}><sphereGeometry args={[r, 24, 12]} /></mesh>)}
  </group>);
};

// ---------------------------------------------------------------- the quay, road and pavement
const Quay: React.FC<{cut: boolean; storm: number}> = ({cut, storm}) => {
  const top = lam('cob', {map: paint('cob', 512, 512, cobbles, [196, 7])});
  top.color.set('#ffffff').lerp(new THREE.Color('#7a7f8c'), storm);   // wet and dark in the storm (the lanterns pool on it)
  const edge = lam('gran', {map: paint('gran', 512, 128, granite, [104, 1])});
  const road = lam('setts', {map: paint('setts', 256, 256, setts, [112, 2])});
  const dirt = lam('earth', {map: paint('earth', 256, 256, earth, [84, 1])});
  return (<group userData={{inkOff: true}}>
    {!cut && <mesh geometry={BOX} material={top} position={[0, -1.15, 7]} scale={[420, 2.3, 14]} receiveShadow />}
    {cut && <>{/* the turn's cutaway: the quay sliced through the cannon line (z 1), earth in layers, cobbles on top */}
      <mesh geometry={BOX} material={dirt} position={[0, -1.25, 7.5]} scale={[420, 2.2, 13]} receiveShadow />
      <mesh geometry={BOX} material={top} position={[0, -0.075, 7.5]} scale={[420, 0.15, 13]} receiveShadow /></>}
    {!cut && <mesh geometry={BOX} material={edge} position={[0, -1.0, 0.35]} scale={[420, 2.25, 0.7]} receiveShadow castShadow />}
    {/* the land behind the town, out to the hills: it starts at z 135, in front of that is the town's own ground (so the canal shows) */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 335]} material={lam('land', {color: '#8fbc74'})} receiveShadow><planeGeometry args={[2400, 400]} /></mesh>
    <mesh geometry={BOX} material={road} position={[0, -0.02, 18]} scale={[420, 0.06, 8]} receiveShadow />
    <mesh geometry={BOX} material={lam('kerb', {color: '#e6ddcc'})} position={[0, 0.04, 22.2]} scale={[420, 0.12, 0.35]} receiveShadow />
    <mesh geometry={BOX} material={lam('pave', {color: '#c9bfae'})} position={[0, 0.02, 23.4]} scale={[420, 0.08, 2.1]} receiveShadow />
  </group>);
};
const RING = new THREE.TorusGeometry(1, 0.18, 8, 20);

// ---------------------------------------------------------------- the sea
const CAPS = Array.from({length: 260}, (_, i) => [-140 + rnd(i) * 300, -3 - rnd(i + 5) * 170, 1.4 + rnd(i + 9) * 2.4] as V3);
/** the sea's surface pattern: soft wave bands with thin bright crests (multiplied with the sea colour) */
const waves = (g: CanvasRenderingContext2D) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 46; i++) { const y = rnd(i * 5) * 512, w = 40 + rnd(i + 3) * 200, x = rnd(i + 7) * 512, h = 4 + rnd(i + 11) * 9;
    for (const dx of [-512, 0, 512]) { g.fillStyle = 'rgba(20,60,90,0.13)'; g.beginPath(); g.ellipse(x + dx, y, w / 2, h, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(x + dx - w * 0.05, y - h, w * 0.28, 1.4, 0, 0, 7); g.fill(); } }
};
/** foam: a ragged white band, transparent at its edges (alpha map along v) */
const foamTex = (g: CanvasRenderingContext2D) => {
  g.clearRect(0, 0, 512, 64);
  // flat white streaks with a scalloped top edge (round-ended lines, no marbling)
  for (let i = 0; i < 34; i++) { const x = rnd(i) * 512, y = 18 + rnd(i + 1) * 28, L = 30 + rnd(i + 2) * 70, h = 4 + rnd(i + 3) * 4;
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.ellipse(x, y, L / 2, h / 2, 0, 0, 7); g.fill();
    for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x - L / 3 + k * L / 3, y - h / 2, h * 0.7, Math.PI, 0); g.fill(); } }
};
const Sea: React.FC<{t: number; storm: number}> = ({t, storm}) => {
  const c = new THREE.Color('#3a8fb5').lerp(new THREE.Color('#2a3a3c'), storm);
  const sea = useMemo(() => { const m = paint('waves', 512, 512, waves, [70, 35]); return new THREE.MeshLambertMaterial({color: '#2b8fbf', map: m}); }, []);
  sea.color.copy(c); sea.map!.offset.set(t * 0.01 * (1 + 3 * storm), t * 0.02 * (1 + 3 * storm));
  const cap = useMemo(() => new THREE.MeshBasicMaterial({map: paint('capfoam', 512, 64, foamTex, [1, 1]), transparent: true, depthWrite: false}), []); cap.opacity = 0.7;
  const foam = useMemo(() => new THREE.MeshBasicMaterial({map: paint('foam', 512, 64, foamTex, [30, 1]), transparent: true, depthWrite: false}), []);
  foam.opacity = 0.3 + 0.1 * storm; foam.map!.offset.x = t * 0.05;
  return (<group userData={{inkOff: true}}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SEA_Y, -599]} material={sea} receiveShadow><planeGeometry args={[2400, 1202]} /></mesh>
    {/* foam where the water meets the quay wall and the breakwater */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SEA_Y + 0.03, -0.5 - 0.4 * storm]} material={foam} scale={[150, 0.6 + 0.3 * storm, 1]}><planeGeometry args={[1, 1]} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[66, SEA_Y + 0.03, -36.4]} material={foam} scale={[36, 1.2 + storm, 1]}><planeGeometry args={[1, 1]} /></mesh>
    {/* whitecaps: ragged foam crests in loose rows, many and big in the storm */}
    {CAPS.slice(0, storm > 0.3 ? CAPS.length : 50).map(([x, z, w], i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} material={cap}
      position={[((x + t * (1.2 + 3 * storm) * (0.6 + rnd(i))) % 300 + 300) % 300 - 150, SEA_Y + 0.04, Math.round(z / 9) * 9 + rnd(i + 2) * 2]} scale={[0.6 * w * (1 + 0.6 * storm), 0.5 + 0.4 * storm, 1]}><planeGeometry args={[1, 1]} /></mesh>)}
  </group>);
};

// ---------------------------------------------------------------- the tall ship: the model plus our cloth sails and flags
/** a flag: a plane with a little wave */
const SAIL = (() => { const g = new THREE.PlaneGeometry(1, 1, 8, 6); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, 0.08 * Math.sin(x * 6)); } g.computeVertexNormals(); return g; })();
/** a furled sail: canvas rolled along a yard (unit length along z), lumpy, thicker in the middle, with gaskets */
const FURL = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 10, 16); g.rotateX(Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = (0.55 + 0.45 * (1 - (2 * z) ** 2)) * (1 + 0.12 * Math.sin(z * 37) + 0.05 * Math.sin(Math.atan2(p.getY(i), p.getX(i)) * 3 + z * 11));
    p.setX(i, p.getX(i) * k); p.setY(i, p.getY(i) * k); } g.computeVertexNormals(); return g; })();
const GASKET = new THREE.TorusGeometry(1, 0.08, 6, 14);
/** the ship's hold, open in the download (the sea showed through): a planked hatch cover over it */
const SHIP_HOLD: [V3, V3] = [[0.5, 1.9, -1.25], [3.8, 2.6, 1.4]];
/** the download's striped deck chair (not of the period): cut out of the model */
const SHIP_CUT: [V3, V3][] = [[[-5.7, 2.0, 3.3], [-4.1, 3.3, 4.7]]];
export type ShipRig = {masts: {x: number; yards: number[]; w: number[]; top: number}[]};
const hullFoamMat = new THREE.MeshBasicMaterial({transparent: true, opacity: 0.45, depthWrite: false});
export const Ship: React.FC<{st: HarbourState; rig: ShipRig; at?: {dx: number; dz: number; rotY?: number}}> = ({st, rig, at}) => {
  const sail = lam('sailfurl', {color: '#efe4c8', emissive: '#2e2a22'});
  sail.color.set(st.storm > 0.3 ? '#6e695d' : '#efe4c8'); sail.emissive.set(st.storm > 0.3 ? '#000000' : '#2e2a22');   // furled canvas: never glowing white in the storm lights, never grey in sun
  const gasket = lam('gasket', {color: '#8a6a44'});
  const hatch = lam('hatch', {map: paint('hatch', 256, 256, (gg) => { gg.fillStyle = '#7a4f2a'; gg.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) { gg.fillStyle = i % 2 ? '#a06a38' : '#94612f'; gg.fillRect(i * 32 + 2, 0, 28, 256); } }, [1, 1])});
  const flag = lam('flag', {color: '#e3242b', side: THREE.DoubleSide});
  const wind = 1 + 2.5 * st.storm;
  if (!hullFoamMat.map) hullFoamMat.map = paint('foamhull', 512, 64, foamTex, [3, 1]);
  hullFoamMat.opacity = 0.6 + 0.2 * st.storm;
  return (<group position={[SHIP0[0] + (st.ship.dx ?? 0) + (at?.dx ?? 0), SHIP0[1] - SHIP_WATER + st.ship.bob, SHIP0[2] + st.ship.dz + (at?.dz ?? 0)]} rotation={[st.ship.roll, (at?.rotY ?? 0) + (at ? (at.rotY ? st.ship.yawEast ?? 0 : 0) : st.ship.yaw ?? 0), 0]}>
    <Asset file="ship" cut={SHIP_CUT} />
    {[-1, 1].map((s) => <mesh key={s} rotation={[-Math.PI / 2, 0, 0]} position={[-2.5, SHIP_WATER + 0.03, s * 4.7]} material={hullFoamMat} scale={[24, 0.9 + st.storm, 1]}><planeGeometry args={[1, 1]} /></mesh>)}
    <mesh geometry={BOX} material={hatch} position={[(SHIP_HOLD[0][0] + SHIP_HOLD[1][0]) / 2, 2.28, (SHIP_HOLD[0][2] + SHIP_HOLD[1][2]) / 2]} scale={[SHIP_HOLD[1][0] - SHIP_HOLD[0][0] + 0.2, 0.16, SHIP_HOLD[1][2] - SHIP_HOLD[0][2] + 0.2]} castShadow receiveShadow />
    {rig.masts.map((m, i) => <group key={i}>
      {m.yards.map((y, j) => { const L = m.w[j] * 2 * 0.86, r = 0.16 + 0.03 * m.w[j]; return <group key={j} position={[m.x + 0.12, y + r * 0.7, 0]}>
        <mesh geometry={FURL} material={sail} scale={[r, r, L]} castShadow receiveShadow />
        {(() => { const ng = Math.max(2, Math.round(L / 1.6)); return Array.from({length: ng}, (_, q) => <mesh key={q} geometry={GASKET} material={gasket} position={[0, 0, -L / 2 + (q + 0.5) * L / ng]} scale={r * 0.95} />); })()}
      </group>; })}
      <mesh geometry={SAIL} material={flag} position={[m.x, m.top - 0.6, 0.8]} rotation={[0, Math.sin(st.t * 4 * wind + i) * 0.4, 0]} scale={[1.6, 0.9, 1]} />
    </group>)}
  </group>);
};

// ---------------------------------------------------------------- the town behind the road
const HOUSES = ['house21_a', 'house21_b', 'house21_c', 'house21_d', 'house21_e'];
const Town: React.FC<{st: HarbourState}> = ({st}) => (<group userData={{inkOff: true}}>
  {/* the canal-house town (V17-V18): rows behind rows, shops, a square, a canal, trees, traffic */}
  <Town21 t={st.t} />
  {/* the church tower and the far hills: simple shapes in haze (detail budget) */}
  {[[-120, 180, 70], [-20, 210, 90], [90, 190, 80], [200, 230, 100]].map(([x, z, r], i) => <mesh key={i} position={[x, -2, z]} scale={[1, 0.42, 1]} material={lam('hill' + i, {color: ['#7fb06a', '#8fbc74', '#7aa866', '#95c07c'][i]})}><sphereGeometry args={[r, 24, 12]} /></mesh>)}
  {/* lamp posts along the road, glowing in the storm */}
  {Array.from({length: 22}, (_, i) => <Asset key={i} file="lamp" p={[-126 + i * 12, 0, 14.6]} glow={st.storm} />)}
</group>);

// ---------------------------------------------------------------- the lighthouse on its breakwater
const Lighthouse: React.FC<{st: HarbourState}> = ({st}) => (<group>
  <mesh geometry={BOX} material={lam('bw', {map: paint('gran', 512, 128, granite, [8, 1])})} position={[66, -0.9, -33]} scale={[34, 2.2, 6]} receiveShadow castShadow />
  <BlendModel name="lighthouse21" p={LIGHTHOUSE} sh o={st.storm > 0.3 ? {tint: '#6f7488'} : undefined} />
  {st.beam > 0.01 && <pointLight position={[LIGHTHOUSE[0], LIGHTHOUSE[1] + 17.7, LIGHTHOUSE[2]]} color="#ffb347" intensity={14 * st.beam} distance={14} decay={1.5} />}
  {/* the beam: a cone with its tip at the lamp, sweeping round (it filled the keeper's shot when centred on the lamp) */}
  {st.beam > 0.01 && <group position={[LIGHTHOUSE[0], LIGHTHOUSE[1] + 17.7, LIGHTHOUSE[2]]} rotation={[0, Math.PI / 2 + 0.35 * Math.sin(st.t * 0.9), 0]}>
    <mesh position={[31.2, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={BEAM}><coneGeometry args={[4, 60, 16, 1, true]} /></mesh></group>}
  {/* the lamp lit: a warm glowing core inside the lantern glass */}
  {st.beam > 0.01 && <mesh position={[LIGHTHOUSE[0], LIGHTHOUSE[1] + 17.7, LIGHTHOUSE[2]]} material={LAMP_CORE}><cylinderGeometry args={[1.02, 1.02, 1.4, 20]} /></mesh>}
</group>);
const LAMP_CORE = new THREE.MeshBasicMaterial({color: '#ffd27a', fog: false});
const BEAM = new THREE.MeshBasicMaterial({color: '#ffe9a8', transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false});

// ---------------------------------------------------------------- the storm: low dark clouds rolling in, rain streaks
const RAIN_N = 1800;
const RAIN = Array.from({length: RAIN_N}, (_, i) => [rnd(i * 3) * 160 - 40, rnd(i * 3 + 1) * 40, rnd(i * 3 + 2) * 120 - 90, 0.6 + rnd(i * 7) * 0.8] as [number, number, number, number]);
const RAIN_GEO = new THREE.BoxGeometry(0.018, 1.3, 0.018);
/** lanterns on posts along the quay edge (lit in the storm: the practical warm light, rule V6) */
const LANTERNS: V3[] = [[11, 0, 3.0], [24.5, 0, 3.4], [47, 0, 3.0], [-8, 0, 3.1]];
const Storm: React.FC<{st: HarbourState; cam?: THREE.Vector3}> = ({st, cam}) => {
  const cloud = useMemo(() => new THREE.MeshLambertMaterial({color: '#232c38', emissive: '#141a22', transparent: true, opacity: 1, fog: false}), []);
  const skyMat = useMemo(() => new THREE.MeshBasicMaterial({color: '#1a2230', side: THREE.BackSide, transparent: true, fog: false, depthWrite: false}), []);
  const rainMat = useMemo(() => new THREE.MeshBasicMaterial({color: '#c9d6e2', transparent: true, opacity: 0.5, depthWrite: false}), []);
  const rain = useMemo(() => { const m = new THREE.InstancedMesh(RAIN_GEO, rainMat, RAIN_N); m.frustumCulled = false; return m; }, [rainMat]);
  if (st.storm < 0.02) return null;
  cloud.opacity = Math.min(1, st.storm * 1.2); rainMat.opacity = 0.45 * st.storm;
  cloud.emissive.set('#141a22').lerp(new THREE.Color('#8fa4c8'), st.flash);   // lightning lights the cloud ceiling skyMat.opacity = Math.min(1, st.storm);
  const o = new THREE.Object3D(), NEAR2 = 6 * 6;
  RAIN.forEach(([x, y, z, v], i) => { const yy = ((y - st.t * 22 * v) % 40 + 40) % 40;
    o.position.set(x + yy * 0.25, yy, z); o.rotation.set(0, 0, 0.25);
    o.scale.setScalar(cam && o.position.distanceToSquared(cam) < NEAR2 ? 0 : 1);   // no streak right on the lens (read as a white bar)
    o.updateMatrix(); rain.setMatrixAt(i, o.matrix); });
  rain.instanceMatrix.needsUpdate = true;
  const roll = 40 * (1 - Math.min(1, st.storm));   // the bank rolls in from the sea
  return (<group userData={{inkOff: true}}>
    <mesh material={skyMat} position={[20, 0, -20]} renderOrder={-9}><sphereGeometry args={[260, 32, 16]} /></mesh>
    {/* the cloud ceiling: lumps over the whole port and out to sea, low enough to fill the top of every shot */}
    {Array.from({length: 48}, (_, i) => <mesh key={i} material={cloud} position={[-140 + (i % 12) * 30 + rnd(i) * 14, 42 + rnd(i + 2) * 12, -180 + Math.floor(i / 12) * 70 + rnd(i + 4) * 20 - roll]} scale={[1, 0.32, 0.9]}><sphereGeometry args={[18 + rnd(i + 6) * 14, 14, 10]} /></mesh>)}
    <primitive object={rain} />
    {LANTERNS.map((p, i) => <group key={i}><Asset file="lamp" p={p} glow={st.storm} />
      <pointLight position={[p[0], 3.0, p[2]]} color="#ffb347" intensity={9 * st.storm} distance={12} decay={1.5} /></group>)}
  </group>);
};

// ---------------------------------------------------------------- the story props on the quay
const Cannons: React.FC<{st: HarbourState}> = ({st}) => (<group userData={{inkHero: true}}>
  {CX.map((x, i) => { const k = st.cannons[i] ?? 0; if (k <= 0 && !(i === 0 && st.cannon0)) return null;
    if (i === 0 && st.cannon0) { const c = st.cannon0; return <group key={i} position={[c.x, c.y, c.z]} rotation={[0, c.rotY ?? 0, c.rotZ]}><BlendModel name="cannon21_old" /></group>; }   // swinging in: the plain gun (the pitted one's pale pits flash as a white stripe while it turns)
    const y = (1 - (1 - Math.min(1, k)) ** 3) * 0 + (1 - Math.min(1, k)) * 1.8;
    return <group key={i} position={[x, y, 1.0]}><BlendModel name={i === 0 ? 'cannon21_pitted' : 'cannon21_old'} />
      {k >= 1 && <GroundShade p={[0, 0.01, 0]} w={1.2} d={1.2} a={0.8} />}</group>; })}
</group>);
const Posts: React.FC<{st: HarbourState}> = ({st}) => (<group>
  {POSTX.map((x, i) => { const k = st.posts[i] ?? 0; if (k >= 1.5) return null; const u = Math.min(1, k);
    return <group key={'w' + i} position={[x + u * 0.3, u * 0.9 - u * u * 0.5, 0.85 - u * 0.9]} rotation={[-u * 1.1, 0, 0]} userData={{inkHero: true}}><BlendModel name="post21_wood" /></group>; })}
  {/* what the storm left: a snapped stump in a ring of torn-up setts */}
  {!st.modernPosts && POSTX.map((x, i) => (st.posts[i] ?? 0) >= 1 && (st.newPosts[i] ?? 0) <= 0 && <group key={'s' + i} position={[x, 0, 0.85]} userData={{inkHero: true}}>
    <group scale={[1, 0.22, 1]} rotation={[0.12, i, 0]}><BlendModel name="post21_wood" /></group>
    {Array.from({length: 5}, (_, q) => <mesh key={q} geometry={BOX} material={lam('splinter', {color: '#a87a4a'})} position={[Math.cos(q * 1.3 + i) * 0.22, 0.3 + rnd(q + i) * 0.08, Math.sin(q * 1.3 + i) * 0.22]} rotation={[0.3 * q, q, 0.5]} scale={[0.05, 0.22, 0.04]} />)}
    {Array.from({length: 4}, (_, q) => <mesh key={'c' + q} geometry={BOX} material={lam('sett', {color: '#8a8580'})} position={[Math.cos(q * 1.7 + 0.4) * 0.6, 0.05, Math.sin(q * 1.7 + 0.4) * 0.6]} rotation={[0.4, q, 0.3]} scale={[0.22, 0.1, 0.14]} />)}
  </group>)}
  {!st.modernPosts && POSTX.map((x, i) => { const k = st.newPosts[i] ?? 0; if (k <= 0) return null; const u = Math.min(1, k * 5);
    const heat = k < 1 ? 1 - k : 0;
    return <group key={'n' + i} position={[x, (1 - u) * 1.8, 0.85]} userData={{inkHero: true}}><BlendModel name="cannon21_old" />
      {heat > 0 && <HotPost heat={heat} t={st.t + i} />}</group>; })}
</group>);
/** a new cast post still hot from the foundry: the iron glows (white-yellow -> orange -> dull red as it cools), lights the
 *  cobbles round it and steams */
const HOT_STOPS = ['#8a1f0a', '#ff7a1a', '#fff1a8'].map((c) => new THREE.Color(c));
const hotCol = (h: number) => { const x = Math.min(1.999, h * 2), i = Math.floor(x); return HOT_STOPS[i].clone().lerp(HOT_STOPS[i + 1], x - i); };
const steamTex = (g: CanvasRenderingContext2D) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, 'rgba(255,255,255,0.55)'); r.addColorStop(0.5, 'rgba(255,255,255,0.18)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); };
const HotPost: React.FC<{heat: number; t: number}> = ({heat, t}) => {
  const g = useLoader(GLTFLoader, staticFile('models/blender/cannon21_old.glb'));
  const mat = useMemo(() => new THREE.MeshBasicMaterial({transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, vertexColors: true}), []);
  // the glow fades out toward the foot (vertex colours, black adds nothing): the top cools last, the base sits in cold cobbles
  const glow = useMemo(() => { const o = g.scene.clone(true); o.traverse((n) => { const m = n as THREE.Mesh; if (!m.isMesh) return;
    const geo = m.geometry.clone(), p = geo.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const y = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m.matrixWorld).y, k = THREE.MathUtils.smoothstep(y, -0.05, 0.12); col.set([k, k, k], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); m.geometry = geo; m.material = mat; }); return o; }, [g, mat]);
  const steam = useMemo(() => new THREE.SpriteMaterial({map: paint('steam', 128, 128, steamTex, [1, 1]), transparent: true, depthWrite: false}), []);
  const c = hotCol(heat); mat.color.copy(c); mat.opacity = 0.9 * Math.min(1, heat * 1.5); steam.opacity = 0.8 * heat;
  return (<group>
    <group scale={1.01}><primitive object={glow} /></group>
    <pointLight position={[0, 0.7, -0.3]} color={c} intensity={6 * heat} distance={4} decay={1.5} />
    {Array.from({length: 6}, (_, q) => { const a = (t * 0.5 + q / 6) % 1; return <sprite key={q} material={steam} position={[Math.sin(q * 2.1) * 0.12 + a * 0.4, 1.35 + a * 1.6, Math.cos(q * 2.1) * 0.12]} scale={0.35 + a * 0.9} />; })}
  </group>);
};

/** cart.glb scaled 1.6: its axle line [x, y] (manifest: wheel centre x -0.58, diameter 0.6) */
const CART_AXLE: [number, number] = [-0.93, 0.48];
/** dressing on the quay: barrels, crates, rope coils, an anchor, the heap of spare guns, the derrick, boats */
const Dressing: React.FC<{st: HarbourState}> = ({st}) => (<group>
  {[[23, 3.9], [29, 4.2], [37.5, 6.5], [-6, 4.0], [4, 4.6]].map(([x, z], i) => <Asset key={'b' + i} file="barrel" p={[x, 0, z]} rotY={i} />)}
  {[[24.2, 4.4], [41, 4.1], [-7.3, 4.6], [48, 3.5]].map(([x, z], i) => <BlendModel key={'c' + i} name="crate21" p={[x, 0, z]} rotY={i * 0.7} />)}
  {[[27.5, 2.2], [-1, 2.4], [45, 2.0]].map(([x, z], i) => <Asset key={'r' + i} file="rope" p={[x, 0, z]} rotY={i} />)}
  {/* the hand cart: on its own spot, tipped about its axle (frame 0), else level under the lying cannon */}
  {st.cart ? <group position={[st.cart.x, 0, st.cart.z]} rotation={[0, st.cart.rotY, 0]}><group position={[CART_AXLE[0], CART_AXLE[1], 0]} rotation={[0, 0, st.cart.tip]}>
      <Asset file="cart" p={[-CART_AXLE[0], -CART_AXLE[1], 0]} s={1.6} hero /></group></group>
    : st.cannon0 && <Asset file="cart" p={[st.cannon0.x, 0, st.cannon0.z]} s={1.6} />}
  <Asset file="anchor" p={[52, 0, 3.0]} rotY={0.6} />
  <BlendModel name="derrick21" p={[-38, 0, 3]} rotY={0.4} />
  {Array.from({length: st.heap}, (_, i) => <group key={'h' + i} position={[-12.2 + (i % 2) * 0.8, 0.38 + Math.floor(i / 2) * 0.6, 3.7 + i * 0.35]} rotation={[0, 0.3 * i, Math.PI / 2]} userData={{inkHero: true}}><BlendModel name="cannon21_old" /></group>)}
  {/* small boats: two tied at the east quay early on, four along the row of cannons at karma */}
  {!st.karmaBoats && ['rowboat_orange', 'rowboat_green'].map((f, i) => <Asset key={f} file={f} p={[32 + i * 12 + st.boats * 8 * (i + 1), SEA_Y + 0.15 + Math.sin(st.t * (1.4 + 2 * st.storm) + i) * (0.08 + 0.3 * st.storm), -2.6 - st.boats * 20 * (i + 1)]} />)}
  {st.karmaBoats && ['rowboat_orange', 'rowboat_green', 'rowboat_yellow', 'rowboat_purple'].map((f, i) => <Asset key={f} file={f} p={[CX[i + 2] + 0.6, SEA_Y + 0.15 + Math.sin(st.t * 1.4 + i) * 0.06, -2.6]} />)}
</group>);

/** a mooring line from a to b, sagging `sag` m at its middle (hemp, 6 cm thick) */
const Rope: React.FC<{a: V3; b: V3; sag: number}> = ({a, b, sag}) => {
  const geo = useMemo(() => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), pts = Array.from({length: 17}, (_, i) => { const u = i / 16;
    return A.clone().lerp(B, u).add(new THREE.Vector3(0, -sag * 4 * u * (1 - u), 0)); });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.05, 8, false); }, [a, b, sag]);
  return <mesh geometry={geo} material={lam('hemp', {color: '#d2b07a', emissive: '#4a3820', map: paint('twist', 64, 16, (gg) => { gg.fillStyle = '#ffffff'; gg.fillRect(0, 0, 64, 16);
    gg.fillStyle = 'rgba(60,40,20,0.45)'; for (let i = -16; i < 64; i += 8) { gg.beginPath(); gg.moveTo(i, 16); gg.lineTo(i + 16, 0); gg.lineTo(i + 20, 0); gg.lineTo(i + 4, 16); gg.fill(); } }, [30, 1])})} castShadow userData={{inkHero: true}} />;
};

// ---------------------------------------------------------------- the whole harbour
/** input prop skip: parts left out of a test render (e.g. while their Blender models are still being made) */
const SKIP: string[] = ((getInputProps() as {skip?: string[]}).skip) ?? [];
/** the other tall ships in the port (the same model, moved): one west by the derrick, one east by the wooden posts;
 *  in the storm the east one drifts off its torn posts */
const MORE_SHIPS = [{dx: -40, dz: -0.6}, {dx: 38, dz: -1.4, rotY: Math.PI}];
export const Harbour: React.FC<{st: HarbourState; rig: ShipRig; cam?: THREE.Vector3}> = ({st, rig, cam}) => (<>
  <GlbSkyDome x={0} sky={st.sky} />
  <Sea t={st.t} storm={st.storm} />
  <DaySky storm={st.storm} />
  <Quay cut={st.cutaway} storm={st.storm} />
  {!SKIP.includes('town') && <Town st={st} />}
  {!SKIP.includes('lighthouse') && <Lighthouse st={st} />}
  <Ship st={st} rig={rig} />
  {!st.hole && MORE_SHIPS.map((m, i) => <Ship key={i} st={st} rig={rig} at={i === 1 ? {...m, dz: m.dz - 4 * st.boats} : m} />)}
  <Cannons st={st} />
  <Posts st={st} />
  <Dressing st={st} />
  <Storm st={st} cam={cam} />
  {st.binoculars && <Asset file="binoculars" p={st.binoculars.p} rotY={st.binoculars.rotY} s={2.2} hero />}
  {st.modern && <Asset file="bicycle" p={[25.2, 0, 1.6]} rotY={-0.4} />}
  {st.hole && <Hole {...st.hole} />}
  {st.ropes?.map(([a, b, sag], i) => <Rope key={i} a={a} b={b} sag={sag} />)}
  {(st.stormLine ?? 0) > 0.01 && <StormLine k={st.stormLine ?? 0} x={CX[0]} y={SEA_Y} />}
  {st.gulls && st.storm < 0.3 && <Gulls t={st.t} at={st.gulls} />}
</>);
