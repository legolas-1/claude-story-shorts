// Seaside kit (kit-docs 40): the Meshy models of video 23 (kit-docs 39). Each is a finished, hand-painted game asset
// made in Meshy, imported with `./ricks meshy import` (models_src/meshy/23_sea_train_long_legs, index.json) and
// copied to public/models/meshy/23_sea_train_long_legs. They keep their own physical materials (colour, normal,
// roughness and metal maps: metal parts shine from the environment below), carry no ink line, and are drawn at their
// real size (REAL: metres per model unit; every import is about 1.9 units on its longest side).
//   useSeasideModels()   outside the canvas (the story's useSetData): loads them all and holds the render until drawn
//   SeasideModels        inside the canvas, round the town: the environment the metal mirrors, the recoloured copies
//   Meshy                one model at a place; null while loading
import React, {createContext, useContext, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {useBlendLibrary, LibraryDrawn, LibModel, setRichEnv, type BlendLibrary, type LibrarySpec} from '../preload';
import type {BlendNode} from '../napoleonic/blend';

type V3 = [number, number, number];
const DIR = 'meshy/23_sea_train_long_legs/';
const pbr = (name: string, env: number, v?: string) => ({file: DIR + name, pbr: {env, ...(v ? {v} : {})}});
/** the recoloured copies: degrees the painted colours are turned round the colour wheel (0 = as painted) */
export const HUT_HUES = [0, 45, 150, 210, 290], BOAT_HUES = [0, 100, 200, 300], CHAIR_HUES = [0, 140, 230];
/** the lady's parasol is painted pink: as painted, turned to yellow, turned to turquoise; the sailing boat's rust-red sails and blue hull, twice turned */
export const PARASOL_HUES = [0, 90, 225], SAIL_HUES = [0, 40, 325];
/** the terrace house is painted pink: as painted, then turned to apricot yellow, mint, sky blue and lilac */
export const HOUSE_HUES = [0, 55, 150, 215, 280];
export const HUE_OF: Record<string, number> = {
  ...Object.fromEntries(HUT_HUES.map((h, i) => ['hut' + i, h])), ...Object.fromEntries(BOAT_HUES.map((h, i) => ['boat' + i, h])),
  ...Object.fromEntries(CHAIR_HUES.map((h, i) => ['chairs' + i, h])),
  ...Object.fromEntries(PARASOL_HUES.map((h, i) => ['parasol' + i, h])), ...Object.fromEntries(SAIL_HUES.map((h, i) => ['sail' + i, h])),
  ...Object.fromEntries(HOUSE_HUES.map((h, i) => ['house' + i, h])),
};
export const SEASIDE_MODELS: LibrarySpec = {
  train: pbr('sea_train_body', 1.1), coach: pbr('beach_coach', 1.1), pavilion: pbr('pier_pavilion', 0.8),
  kiosk: pbr('ticket_kiosk', 0.7), cafe: pbr('seaside_cafe', 0.7), lamp: pbr('promenade_lamp', 1.1), board: pbr('poster_board', 0.6),
  wheel: pbr('ship_wheel', 1.0), pier: pbr('pier_section', 0.8), cliff: pbr('chalk_cliff', 0.6),
  rail: pbr('rail_track', 1.1), gull: pbr('seagull', 0.6), truck: pbr('wheel_truck', 1.2), buffer: pbr('buffer_stop', 1.0),
  ...Object.fromEntries(HOUSE_HUES.map((_, i) => ['house' + i, pbr('terrace_house', 0.5, 't' + i)])),
  ...Object.fromEntries(PARASOL_HUES.map((_, i) => ['parasol' + i, pbr('parasol', 0.7, 'p' + i)])),
  ...Object.fromEntries(SAIL_HUES.map((_, i) => ['sail' + i, pbr('sailing_boat', 0.6, 's' + i)])),
  ...Object.fromEntries(HUT_HUES.map((_, i) => ['hut' + i, pbr('bathing_hut', 0.7, 'h' + i)])),
  ...Object.fromEntries(BOAT_HUES.map((_, i) => ['boat' + i, pbr('rowing_boat', 0.7, 'b' + i)])),
  ...Object.fromEntries(CHAIR_HUES.map((_, i) => ['chairs' + i, pbr('beach_chairs', 0.7, 'c' + i)])),
};
/** metres per model unit: the real size of each (the car body 6.8 m long, the coach 4 m, a hut 2.7 m to its ridge,
 *  the pavilion 9 m to its finial, a boat 3.4 m, the kiosk 3.4 m high, the cafe 5.3 m wide, a lamp 4.2 m, a poster
 *  board 2.6 m high, a ship's wheel on its stand 1.25 m, the beach set's parasol 2.3 m, a pier section 9.9 m long,
 *  a chalk cliff section 17.6 m high and 14 m wide, a rail section 2.1 m long, a gull 1.3 m across its wings, a lady's
 *  parasol 1.05 m from handle to tip, a fishing boat under sail 9 m long, a terrace house 12 m to its chimney tops
 *  and 5.6 m wide, a wheel truck 1.6 m long, a buffer stop 1.7 m wide and 1.3 m to its lantern's top) */
export const REAL: Record<string, number> = {train: 3.57, coach: 2.1, pavilion: 4.7, hut: 1.42, boat: 1.79, kiosk: 1.8, cafe: 2.8, lamp: 2.2, board: 1.35, wheel: 0.66, chairs: 1.55, pier: 5.18, cliff: 9.24,
  rail: 1.1, gull: 0.68, parasol: 0.55, sail: 4.7, house: 6.3, truck: 0.84, buffer: 0.9};
export const realOf = (k: string): number => REAL[k.replace(/\d+$/, '')] ?? 1;

export const useSeasideModels = (): BlendLibrary => useBlendLibrary(SEASIDE_MODELS);

/** turn a painted material's colours round the colour wheel (a recoloured copy keeps its stripes, wood and shading) */
function turnHue(m: THREE.MeshStandardMaterial, deg: number): void {
  if (!deg || m.userData.hue === deg) return;
  const a = (deg * Math.PI / 180).toFixed(4);
  m.userData.hue = deg;
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 k = vec3(0.57735); float hc = cos(${a}), hs = sin(${a});
        diffuseColor.rgb = clamp(diffuseColor.rgb * hc + cross(k, diffuseColor.rgb) * hs + k * dot(k, diffuseColor.rgb) * (1.0 - hc), 0.0, 1.0); }`);
  };
  m.customProgramCacheKey = () => 'hue' + deg;
  m.needsUpdate = true;
}
/** what the physical materials mirror: a summer sky paling to a warm horizon, turquoise sea and pale sand below it,
 *  and a broad warm glow in the sun's quarter */
function envScene(): THREE.Scene {
  const s = new THREE.Scene(), c = document.createElement('canvas'); c.width = 16; c.height = 256;
  const g = c.getContext('2d')!, gr = g.createLinearGradient(0, 0, 0, 256);
  [[0, '#2f7fe0'], [0.3, '#74b4f2'], [0.46, '#d6ebfa'], [0.5, '#fff0d8'], [0.53, '#39c2cf'], [0.7, '#e8d6a6'], [1, '#d9c08a']].forEach(([t, col]) => gr.addColorStop(t as number, col as string));
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({map: tex, side: THREE.BackSide})));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(8, 16, 12), new THREE.MeshBasicMaterial({color: new THREE.Color(5, 4.1, 2.9)}));
  glow.position.set(-20, 16, -38); s.add(glow);
  return s;
}

const Ctx = createContext<Record<string, BlendNode[]> | null>(null);
/** round the town, inside the canvas */
export const SeasideModels: React.FC<{lib: BlendLibrary | null; children: React.ReactNode}> = ({lib, children}) => {
  const gl = useThree((q) => q.gl), nodes = lib?.nodes ?? null;
  useMemo(() => { const pm = new THREE.PMREMGenerator(gl); setRichEnv(pm.fromScene(envScene(), 0.03).texture); pm.dispose(); }, [gl]);
  useMemo(() => {
    if (!nodes) return;
    for (const [k, deg] of Object.entries(HUE_OF)) for (const n of nodes[k] ?? []) for (const m of n.meshes) turnHue(m.mat as THREE.MeshStandardMaterial, deg);
  }, [nodes]);
  return (<Ctx.Provider value={nodes}>{lib && <LibraryDrawn lib={lib} />}{children}</Ctx.Provider>);
};
/** is the model there (loaded and in this story's library)? */
export const useMeshy = (k: string): BlendNode[] | null => useContext(Ctx)?.[k] ?? null;

type MeshyP = {k: string; p?: V3; rotY?: number; rot?: V3; s?: number; sh?: boolean; shade?: [number, number]; children?: React.ReactNode};
/** one Meshy model at p, its ground at p's height, turned rotY (rot: a tilt on top), at its real size times s */
export const Meshy: React.FC<MeshyP> = ({k, p = [0, 0, 0], rotY = 0, rot, s = 1, sh = true, shade, children}) => {
  const nodes = useMeshy(k);
  if (!nodes) return null;
  const real = realOf(k) * s;
  return (<group position={p} rotation={[0, rotY, 0]}><group rotation={rot}>
    <LibModel nodes={nodes} s={real} sh={sh} shade={shade ? [shade[0] / real, shade[1] / real] : undefined} />
    {children}
  </group></group>);
};
