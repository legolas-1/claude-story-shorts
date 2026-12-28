// Blender library GLBs loaded BEFORE the scene draws (opt-in: a video uses it through its useSetData; nothing changes
// for videos that load with napoleonic/blend useBlend). Why: useBlend suspends inside the canvas, and Remotion's canvas
// draws a frame only when the frame number changes. A still or a render that starts on frame 0 with a large GLB still
// loading comes out black (video 22: the 22 MB station), and frame 0 is the picture that matters most.
//   useBlendLibrary(models)  call it outside the canvas (in the story's useSetData): loads every GLB once, holds the
//                            render (delayRender) until all are loaded AND drawn; returns {nodes, drawn}. `models`
//                            maps the story's own key to a library name, or to {file, o} for a copy with engineMat
//                            options (haze, tint, sky)
//   LibraryDrawn             put it inside the canvas (SetBefore): draws the frame again once the models are in the
//                            scene, then lets the render go on
//   LibModel / LibPart       draw a loaded model, as BlendModel / BlendPart do
// The nodes are built exactly as useBlend builds them (engineMat: the look's toon or satin metal per baked material).
import React, {useEffect, useState} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import {GLTFLoader, type GLTFLoaderPlugin} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {engineMat, BlendPart, type BlendNode, type BlendMesh, type BlendOpts} from './napoleonic/blend';
import {GroundShade} from './shade';

type V3 = [number, number, number];
export type BlendLibrary = {nodes: Record<string, BlendNode[]> | null; drawn: () => void};

/** pbr: keep the model's own physical material (its colour, normal, roughness and metal maps) instead of the engine's
 *  toon material; env = how strongly it mirrors the story's environment (setRichEnv); v = a tag for a second copy
 *  that is dressed on its own */
export type PbrOpts = {env?: number; v?: string};
/** a story's models: its own key -> the library name, or {file, o} for a copy with engineMat options, or
 *  {file, pbr} for a copy with its physical material */
export type LibrarySpec = Record<string, string | {file: string; o?: BlendOpts; pbr?: PbrOpts}>;
type Entry = {file: string; o: BlendOpts; pbr?: PbrOpts; id: string};
const entryOf = (v: LibrarySpec[string]): Entry => {
  const file = typeof v === 'string' ? v : v.file, o = typeof v === 'string' ? {} : v.o ?? {}, pbr = typeof v === 'string' ? undefined : v.pbr;
  return {file, o, pbr, id: file + JSON.stringify(o) + (pbr ? 'pbr' + JSON.stringify(pbr) : '')};
};

// ---- physical materials (opt-in per model: LibrarySpec pbr)
const richMats = new Set<THREE.MeshStandardMaterial>();
let richEnv: THREE.Texture | null = null;
/** the environment every physical material mirrors (a story sets it once, from inside its canvas) */
export const setRichEnv = (t: THREE.Texture): void => { richEnv = t; for (const m of richMats) { m.envMap = t; m.needsUpdate = true; } };
/** a physical material of the story's own (ground, snow, glass) that mirrors the same environment */
const ownMats = new Map<string, THREE.MeshStandardMaterial>();
export function richStd(key: string, make: () => THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  let m = ownMats.get(key);
  if (!m) { m = make(); m.name = key; if (richEnv) m.envMap = richEnv; richMats.add(m); ownMats.set(key, m); }
  return m;
}
function richMat(key: string, src: THREE.MeshStandardMaterial, p: PbrOpts): THREE.Material {
  const m = src.clone();
  m.name = key;
  for (const t of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap, m.emissiveMap]) if (t) t.anisotropy = 8;
  m.envMapIntensity = p.env ?? 1;
  if (richEnv) m.envMap = richEnv;
  richMats.add(m);
  return m;
}

const loaded = new Map<string, BlendNode[]>();
const pending = new Map<string, Promise<BlendNode[]>>();
const files = new Map<string, Promise<THREE.Object3D>>();

function nodesOf(e: Entry, scene: THREE.Object3D): BlendNode[] {
  scene.updateMatrixWorld(true);
  const rich = new Map<THREE.Material, THREE.Material>();
  return scene.children.map((top) => {
    const inv = new THREE.Matrix4().copy(top.matrixWorld).invert();
    const meshes: BlendMesh[] = [];
    top.traverse((ob) => {
      const me = ob as THREE.Mesh;
      if (!me.isMesh) return;
      const geo = me.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, me.matrixWorld));
      const src = me.material as THREE.MeshStandardMaterial;
      let mat: THREE.Material;
      if (e.pbr) { mat = rich.get(src) ?? richMat(`${e.file}:${src.name}`, src, e.pbr); rich.set(src, mat); }
      else mat = engineMat(`${e.file}:${src.name}`, src, e.o);
      meshes.push({geo, src, mat});
    });
    const box = new THREE.Box3();
    for (const m of meshes) { m.geo.computeBoundingBox(); box.union(m.geo.boundingBox!); }
    return {name: top.name, pos: top.position.clone(), quat: top.quaternion.clone(), meshes, box};
  });
}

/** The people layer (tools/blender_set_kit/layer) draws the set only as a depth holdout, so it loads the models
 *  without their textures: video 23's 213 MB of Meshy textures timed out the layer's 240 s delayRender. */
let withTextures = true;
export const setLibraryTextures = (on: boolean): void => { withTextures = on; };
const NO_TEXTURES = {name: 'holdout_no_textures', loadTexture: () => Promise.resolve(null)} as unknown as GLTFLoaderPlugin;

const fileOf = (file: string): Promise<THREE.Object3D> => {
  let p = files.get(file);
  // a Meshy model (kit-docs 39; `meshy/<video>/<name>`, copied to public/models/meshy) or a Blender library name
  const url = file.startsWith('meshy/') ? `models/${file}.glb` : `models/blender/${file}.glb`;
  if (!p) {
    const loader = new GLTFLoader();
    if (!withTextures) loader.register(() => NO_TEXTURES);
    p = loader.loadAsync(staticFile(url)).then((gltf) => gltf.scene);
    files.set(file, p);
  }
  return p;
};

function load(e: Entry): Promise<BlendNode[]> {
  const had = loaded.get(e.id);
  if (had) return Promise.resolve(had);
  let p = pending.get(e.id);
  if (!p) {
    p = fileOf(e.file).then((scene) => { const nodes = nodesOf(e, scene); loaded.set(e.id, nodes); return nodes; });
    pending.set(e.id, p);
  }
  return p;
}

const pick = (spec: LibrarySpec): Record<string, BlendNode[]> | null => {
  const es = Object.entries(spec).map(([k, v]) => [k, entryOf(v)] as const);
  return es.every(([, e]) => loaded.has(e.id)) ? Object.fromEntries(es.map(([k, e]) => [k, loaded.get(e.id)!])) : null;
};

/** every model of the spec, loaded once per page; nodes is null while loading. The render waits until `drawn` is
 *  called (LibraryDrawn does it). */
export function useBlendLibrary(spec: LibrarySpec): BlendLibrary {
  const [nodes, setNodes] = useState(() => pick(spec));
  const [handle] = useState(() => delayRender(`blender library: ${Object.keys(spec).join(', ')}`, {timeoutInMilliseconds: 240000}));
  const [drawn] = useState(() => () => continueRender(handle));
  useEffect(() => {
    if (nodes) return undefined;
    let live = true;
    Promise.all(Object.values(spec).map((v) => load(entryOf(v)))).then(() => { if (live) setNodes(pick(spec)); }, (err: unknown) => cancelRender(err));
    return () => { live = false; };
  // the spec is fixed per video
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return {nodes, drawn};
}

/** inside the canvas: once the library is in the scene, draw the frame again and let the render go on */
export const LibraryDrawn: React.FC<{lib: BlendLibrary}> = ({lib}) => {
  const advance = useThree((s) => s.advance);
  const ready = !!lib.nodes;
  useEffect(() => {
    if (!ready) return;
    advance(performance.now());
    lib.drawn();
  }, [ready, advance, lib]);
  return null;
};

export const libNode = (nodes: BlendNode[], name: string): BlendNode => {
  const n = nodes.find((q) => q.name === name);
  if (!n) throw new Error(`preload: no node '${name}' (has ${nodes.map((q) => q.name).join(', ')})`);
  return n;
};
export {BlendPart as LibPart};
type LibModelP = {nodes: BlendNode[]; p?: V3; rotY?: number; s?: number | V3; sh?: boolean; ink?: boolean; shade?: [number, number]; children?: React.ReactNode};
/** a whole loaded model at p (turned rotY, scaled s); ink: a story prop that takes the line; shade: contact shade w x d */
export const LibModel: React.FC<LibModelP> = ({nodes, p = [0, 0, 0], rotY = 0, s = 1, sh = true, ink = false, shade, children}) => (
  <group position={p} rotation={[0, rotY, 0]} scale={s} userData={ink ? {inkHero: true, inkGroup: true} : {inkOff: true}}>
    {nodes.map((n) => <BlendPart key={n.name} n={n} sh={sh} />)}
    {children}
    {shade && <GroundShade p={[0, 0, 0]} w={shade[0]} d={shade[1]} a={0.9} />}
  </group>);
