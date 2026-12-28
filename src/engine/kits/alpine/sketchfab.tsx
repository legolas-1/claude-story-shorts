// Sketchfab scene parts (2026-12-13, the user's picks from a numbered sheet: T4, M4, W1, S2), all CC BY 4.0 - the
// video's description must credit each maker (public/models/CREDITS.md). On when the story's look.ts exports
// SCENE_GLB = true (video 19), or with exp 'glbscene'; exp 'noglbscene' brings back the kit's own pines, walls and
// painted sky. Each model is loaded once (R3F useLoader suspends, Remotion waits) and its meshes are shared.
//   GlbPine       a low-poly pine of alpha-cut branch cards ("Pine Tree - PS1 Low Poly", 1,180 triangles)
//   GlbStoneWall  a dry stone wall of w metres: the "Stone wall" kit's low wall piece (238 triangles) repeated
//   GlbSkyDome    the "SkyBox Anime Sky" sphere (3,968 triangles), unlit, round a place, tinted for dusk and night
//   GlbMountains  a ring of the "Low Poly Mountain Free" peak (5,137 triangles) behind a place, in the fog's haze
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useLoader} from '@react-three/fiber';
import {staticFile} from 'remotion';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as STORY_LOOK from '@story/look';
import {X} from '../../look/look';
import {NOINK} from '../../look/ink';
import {toon} from '../room/room';
import {GroundShade} from '../shade';

type V3 = [number, number, number];
export const SCENE_GLB = ((STORY_LOOK as unknown as {SCENE_GLB?: boolean}).SCENE_GLB === true || X('glbscene')) && !X('noglbscene');

const PINE_URL = 'models/nature/pine_wersaus33/pine.glb', WALL_URL = 'models/buildings/stonewall_stefanwr/wall.glb';
const SKY_URL = 'models/sky/sky_paul/sky.glb', MOUNTAIN_URL = 'models/nature/mountain_lowpolyartwork/mountain.glb';

/** one mesh of a model with its world transform baked into a copy of its geometry (the Sketchfab wrappers carry
 *  axis swaps and centimetre scales), so a part can be placed in metres with no wrapper nodes */
type Part = {geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial; box: THREE.Box3};
const parts = (scene: THREE.Object3D): Map<string, Part> => {
  scene.updateMatrixWorld(true);
  const out = new Map<string, Part>();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
    geo.computeBoundingBox();
    out.set(m.name, {geo, mat: m.material as THREE.MeshStandardMaterial, box: geo.boundingBox!.clone()});
  });
  return out;
};
const partCache = new WeakMap<object, Map<string, Part>>();
const useParts = (url: string) => {
  const gltf = useLoader(GLTFLoader, staticFile(url));
  let p = partCache.get(gltf);
  if (!p) { p = parts(gltf.scene); partCache.set(gltf, p); }
  return p;
};
const only = (p: Map<string, Part>, key: string): Part => {
  const hit = [...p.entries()].find(([n]) => n.includes(key));
  if (!hit) throw new Error(`sketchfab.tsx: no mesh named like '${key}' (has ${[...p.keys()].join(', ')})`);
  return hit[1];
};

// ---------------------------------------------------------------- pine
/** the model's trunk foot sits at y -3.33 and its top at 12.37 (its own units); the kit's pine is ~3.6 m tall at s = 1 */
const PINE_FOOT = -3.33, PINE_H = 15.7, PINE_M = 3.6 / PINE_H;
export const GlbPine: React.FC<{p: V3; s?: number; col?: string}> = ({p, s = 1, col = '#2f5236'}) => {
  const all = useParts(PINE_URL), part = [...all.values()][0];
  // night and pass pines (a darker col in the set) get a cool tint over the texture's green
  const night = col !== '#2f5236';
  const mat = useMemo(() => toon('glbpine' + (night ? 'n' : 'd'), {map: part.mat.map, color: night ? '#8ea4b4' : '#ffffff',
    alphaTest: part.mat.alphaTest || 0.49, side: THREE.DoubleSide}), [part, night]);
  // each tree turns and stretches a little by where it stands, so a row of them is not a row of copies
  const q = Math.abs(Math.sin(p[0] * 12.9898 + p[2] * 78.233) * 43758.5453) % 1, k = s * PINE_M, tall = 0.9 + q * 0.3;
  return (<group position={p} rotation={[0, q * 6.28, 0]}>
    <mesh geometry={part.geo} material={mat} position={[0, -PINE_FOOT * k * tall, 0]} scale={[k, k * tall, k]} castShadow receiveShadow />
    <GroundShade p={[0, 0, 0]} w={1.9 * s} d={1.9 * s} a={0.75} />
  </group>);
};

// ---------------------------------------------------------------- stone wall
/** depth of the wall (m), as the kit's own DryStoneWall */
const WALL_DEPTH = 0.45;
export const GlbStoneWall: React.FC<{p: V3; rotY?: number; w: number; h?: number}> = ({p, rotY = 0, w, h = 0.8}) => {
  const piece = only(useParts(WALL_URL), 'wall_stone_low_stone');
  const mat = useMemo(() => toon('glbwall', {map: piece.mat.map, color: '#d6d2c8'}), [piece]);
  const size = piece.box.getSize(new THREE.Vector3()), c = piece.box.getCenter(new THREE.Vector3());
  // whole pieces end to end, stretched a little to fill w exactly; every other one turned round so the gaps differ
  // the model is in centimetres: one piece is 1.6 m long, 0.77 m high and 0.22 m deep
  const PIECE_M = 1.6, n = Math.max(1, Math.round(w / PIECE_M)), sx = w / n / size.x, sy = h / size.y, sz = WALL_DEPTH / size.z;
  return (<group position={p} rotation={[0, rotY, 0]}>
    <GroundShade p={[0, 0, 0.1]} w={w + 0.5} d={1.0} a={0.7} />
    {Array.from({length: n}, (_, i) => <group key={i} position={[-w / 2 + (i + 0.5) * w / n, 0, 0]} rotation={[0, i % 2 ? Math.PI : 0, 0]}>
      <mesh geometry={piece.geo} material={mat} position={[-c.x * sx, -piece.box.min.y * sy, -c.z * sz]} scale={[sx, sy, sz]} castShadow receiveShadow />
    </group>)}
  </group>);
};

// ---------------------------------------------------------------- sky
export type GlbSkyKind = 'day' | 'golden' | 'dusk' | 'night';
const SKY_TINT: Record<GlbSkyKind, string> = {day: '#ffffff', golden: '#ffe0c4', dusk: '#a8a4c8', night: '#3c4878'};
/** radius of the dome (m): inside the camera's far plane (450 m) and behind the mountain ring */
const SKY_R = 300;
export const GlbSkyDome: React.FC<{x: number; y?: number; sky: GlbSkyKind; turn?: number}> = ({x, y = 0, sky, turn = 0}) => {
  const dome = [...useParts(SKY_URL).values()][0];
  const mat = useMemo(() => new THREE.MeshBasicMaterial({map: dome.mat.map, color: SKY_TINT[sky], side: THREE.BackSide, fog: false, depthWrite: false}), [dome, sky]);
  const r = dome.box.getSize(new THREE.Vector3()).x / 2;
  // the picture's horizon (its sea and hills) sits a little under the place's ground, so the mountains stand on it
  return <mesh geometry={dome.geo} material={mat} position={[x, y - SKY_R * 0.08, 0]} rotation={[0, turn, 0]} scale={SKY_R / r} renderOrder={-10} layers={NOINK} />;
};

// ---------------------------------------------------------------- mountains
/** [x offset, z, height m, turn] of each peak round a place (the camera looks along -z, and along x on the travels).
 *  Far out (about 200 m) so the sky shows above them; the first try at ~100 m filled the whole sky behind the car. */
const RING: [number, number, number, number][] = [
  [-120, -190, 42, 0.3], [-20, -220, 58, 2.1], [90, -200, 48, 4.0], [190, -150, 40, 1.2],
  [-200, -90, 44, 5.1], [215, -40, 46, 3.3], [-205, 80, 38, 0.8], [200, 110, 42, 2.7],
];
/** past the fog's far end the fog would paint them flat, so they skip the fog and carry their own haze colour */
export const GlbMountains: React.FC<{x: number; y?: number; snowy?: boolean}> = ({x, y = 0, snowy = true}) => {
  const all = useParts(MOUNTAIN_URL), rock = only(all, 'Mountain_A'), snow = only(all, 'Mountain_B');
  const mats = useMemo(() => [toon('glbrock', {color: '#8a9ab8', fog: false}), toon('glbsnow' + snowy, {color: snowy ? '#eef2fa' : '#98a4b8', fog: false})], [snowy]);
  const h0 = rock.box.max.y, c = rock.box.getCenter(new THREE.Vector3());
  return (<group position={[x, y, 0]}>
    {RING.map(([dx, z, h, turn], i) => { const k = h / h0;
      return <group key={i} position={[dx, -1, z]} rotation={[0, turn, 0]} scale={k}>
        <group position={[-c.x, 0, -c.z]}>
          <mesh geometry={rock.geo} material={mats[0]} />
          <mesh geometry={snow.geo} material={mats[1]} />
        </group>
      </group>; })}
  </group>);
};
