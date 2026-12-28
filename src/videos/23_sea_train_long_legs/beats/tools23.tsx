// 23 the builder's tools: the Meshy wrench, hex nut and hex bolt (public/models/meshy/23_sea_train_long_legs/; notes not shipped: TOOLS_README.md)
// drawn by the people layer as real steel. The layer has no environment, and a metal without one is a flat dark grey, so
// this file brings its own: a photographer's tent (a grey sky, a dark floor, narrow strip lights all round), dim
// because the layer's exposure is high: the steel is mid grey and only the strips on it are bright. The set's
// library loads without textures in the layer, so the tools load here, with theirs; the frame waits until they are drawn.
//   <SteelWrench p rot s />   as lib's Spanner: the jaw at the origin, the handle down -y, the flats to z
//   <HexNut p rot s />        the hole along z, sits in the wrench's jaw unturned at the same scale
//   <HexBolt p rot s />       0.16 m along y, the head up
//   <Steel color rough />     the same steel as the material of a small part a beat draws itself
import React, {useEffect, useState} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

type V3 = [number, number, number];
type ToolP = {p?: V3; rot?: V3; s?: number};
type Tool = {geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial};
const DIR = 'models/meshy/23_sea_train_long_legs/', NAMES = ['wrench', 'hex_nut', 'hex_bolt'] as const;
type Name = (typeof NAMES)[number];
const LOAD_MS = 120000;
/** the marks test runs in node: nothing to load or draw there */
const IN_BROWSER = typeof window !== 'undefined';

// ---------------------------------------------------------------- the files
let tools: Record<Name, Tool> | null = null, loading: Promise<void> | null = null;
/** the flat faces' shading made slightly round, as a forged and polished tool's are: a dead flat face mirrors one point of
 *  the lights and looks like grey card. [strength, half width, half length] */
const CUSHION: Partial<Record<Name, [number, number, number]>> = {wrench: [0.3, 0.1, 0.45], hex_nut: [0.2, 0.05, 0.05]};
function cushion(geo: THREE.BufferGeometry, [k, hw, hl]: [number, number, number]): void {
  const p = geo.getAttribute('position'), n = geo.getAttribute('normal'), v = new THREE.Vector3(), mid = hl > 0.1 ? -0.25 : 0;
  for (let i = 0; i < n.count; i++) {
    v.fromBufferAttribute(n, i);
    if (Math.abs(v.z) < 0.85) continue;
    v.x += k * p.getX(i) / hw; v.y += 0.6 * k * (p.getY(i) - mid) / hl; v.normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  n.needsUpdate = true;
}
const loadOne = async (n: Name): Promise<[Name, Tool]> => {
  const g = await new GLTFLoader().loadAsync(staticFile(`${DIR}${n}.glb`));
  let tool: Tool | null = null;
  g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !tool) tool = {geo: m.geometry, mat: m.material as THREE.MeshStandardMaterial}; });
  if (!tool) throw new Error(`tools23: no mesh in ${n}.glb`);
  for (const t of [(tool as Tool).mat.map, (tool as Tool).mat.normalMap, (tool as Tool).mat.roughnessMap]) if (t) t.anisotropy = 8;
  if (CUSHION[n]) cushion((tool as Tool).geo, CUSHION[n] as [number, number, number]);
  return [n, tool];
};
// One load and one hold per page, kept in the module and not in a component: when a neighbour suspends (the kits'
// useLoader) React throws the first render away and its effects never run, so a hold a component owns is never let go.
const REDRAW_MS = 120;   // after the load: time for the waiting tools to mount and draw before the frame is taken
const waiting = new Set<() => void>();
let redraw: (() => void) | null = null;
const loadTools = (): Promise<void> => {
  if (loading) return loading;
  const handle = delayRender('tools23: wrench, nut, bolt', {timeoutInMilliseconds: LOAD_MS});
  loading = Promise.all(NAMES.map(loadOne)).then((all) => {
    tools = Object.fromEntries(all) as Record<Name, Tool>;
    waiting.forEach((tell) => tell());
    setTimeout(() => { try { redraw?.(); } finally { continueRender(handle); } }, REDRAW_MS);
  }).catch((e: unknown) => { console.error('tools23: the tools did not load', e); continueRender(handle); cancelRender(e); });
  return loading;
};
/** true once the files are in; until then the frame is held, and it is drawn again with them */
function useTools(): boolean {
  const advance = useThree((q) => q.advance);
  const [ready, setReady] = useState(tools !== null);
  if (!tools) void loadTools();
  useEffect(() => {
    const draw = () => advance(performance.now()), tell = () => setReady(true);
    redraw = draw; waiting.add(tell);
    if (tools) tell();   // they came in between the render and this effect
    return () => { waiting.delete(tell); if (redraw === draw) redraw = null; };
  }, [advance]);
  useEffect(() => { if (ready) advance(performance.now()); }, [ready, advance]);
  return ready;
}

// ---------------------------------------------------------------- what the steel mirrors
const STRIPS = 8, STRIP_I = 4, STRIP_W = 0.11;   // soft lights round the tent, their strength, their half width (radians)
function tent(): THREE.Scene {
  const s = new THREE.Scene(), c = document.createElement('canvas'); c.width = 16; c.height = 256;
  const g = c.getContext('2d')!, gr = g.createLinearGradient(0, 0, 0, 256);
  ([[0, '#93a6bc'], [0.3, '#6d7c8f'], [0.47, '#4c5561'], [0.53, '#302e2c'], [0.75, '#37322b'], [1, '#2a261f']] as [number, string][]).forEach(([t, col]) => gr.addColorStop(t, col));
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({map, side: THREE.BackSide})));
  const light = new THREE.MeshBasicMaterial({color: new THREE.Color(STRIP_I, STRIP_I * 0.96, STRIP_I * 0.88), side: THREE.DoubleSide});
  for (let i = 0; i < STRIPS; i++) s.add(new THREE.Mesh(new THREE.CylinderGeometry(40, 40, 60, 12, 1, true, i * 2 * Math.PI / STRIPS - STRIP_W, STRIP_W * 2), light));
  return s;
}
const envs = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
const envOf = (gl: THREE.WebGLRenderer): THREE.Texture => {
  let t = envs.get(gl);
  if (!t) { const pm = new THREE.PMREMGenerator(gl); t = pm.fromScene(tent(), 0.02).texture; pm.dispose(); envs.set(gl, t); }
  return t;
};
/** how much of the tool's turn the lights take: the strips run along the flat face as the wrench swings */
const SWEEP = 0.9;
function dress(src: THREE.MeshStandardMaterial, env: THREE.Texture, look: Look): THREE.MeshStandardMaterial {
  const m = src.clone();
  m.envMap = env; m.envMapIntensity = look.env;
  if (look.metal !== undefined) m.metalness = look.metal;
  if (look.rough !== undefined) m.roughness = look.rough;
  if (look.color) m.color.set(look.color);
  return m;
}
type Look = {env: number; metal?: number; rough?: number; color?: string};
const LOOKS: Record<Name, Look> = {wrench: {env: 1, color: '#c3c7ce'}, hex_nut: {env: 1, color: '#9a9ea6'}, hex_bolt: {env: 2.6}};

const Model: React.FC<ToolP & {n: Name}> = ({n, p = [0, 0, 0], rot = [0, 0, 0], s = 1}) => {
  const ready = useTools(), gl = useThree((q) => q.gl);
  const [box] = useState<{mat: THREE.MeshStandardMaterial | null}>(() => ({mat: null}));
  if (!ready || !tools) return null;
  box.mat ??= dress(tools[n].mat, envOf(gl), LOOKS[n]);
  box.mat.envMapRotation.set(0, SWEEP * rot[0], 0);
  return <group position={p} rotation={rot} scale={s} userData={{inkOff: true}} dispose={null}><mesh geometry={tools[n].geo} material={box.mat} castShadow /></group>;
};
const tool = (n: Name): React.FC<ToolP> => (props) => (IN_BROWSER ? <Model n={n} {...props} /> : null);
export const SteelWrench = tool('wrench'), HexNut = tool('hex_nut'), HexBolt = tool('hex_bolt');

const SteelMat: React.FC<{color: string; rough: number}> = ({color, rough}) => {
  const gl = useThree((q) => q.gl);
  return <meshStandardMaterial color={color} metalness={0.88} roughness={rough} envMap={envOf(gl)} envMapIntensity={1} />;
};
/** the same steel on a shape a beat draws itself: <mesh><boxGeometry /><Steel color="#4a5568" /></mesh> */
export const Steel: React.FC<{color?: string; rough?: number}> = ({color = '#b9bcc4', rough = 0.3}) => (IN_BROWSER ? <SteelMat color={color} rough={rough} /> : <meshStandardMaterial color={color} />);
