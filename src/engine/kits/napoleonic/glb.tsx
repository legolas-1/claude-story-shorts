// Napoleonic kit, Sketchfab pieces (2026-12-13, video 20's look sample, after "still wood do not have the texture, walls
// are straight up solid clean no texture"). Eleven CC BY 4.0 models cut by tools/glb/models.py into public/models/<maker>
// (credits: public/models/CREDITS.md - the video's description must name every maker). Colour maps only (no normal,
// roughness or metal maps), flattened and toned to the kit's palette; scenery carries no ink, story props get theirs from
// the story's inkHero group. Models load once through R3F useLoader (Remotion waits for the Suspense).
//   useNapTex      the tiling maps: deck planks (woodpack), court floor (woodfloor), beams (bridge kit), plaster red/yellow
//   tileBox        a box whose UVs count real tiles, so a map keeps its size on any member (no stretching)
//   GlbDeck        BridgeDeck with real wood: planks 0.22 m wide (two plank maps, +-8 % per board), textured stringers,
//                  rails, posts and pile bents, foam where the piles meet the water
//   GlbStraw / GlbBarrel / GlbCharge   the charge from the hay roll and the cut barrel (tar on the lid and down the side)
//   FuseCord       a tarred cord from charge to charge along the deck
//   GlbCannon      the framed field gun (bronze, ochre, black iron; spokes drawn 1.5x thick), same frame as Cannon
//   GlbTownhouse / FarTown   the far bank's townhouses in two rows with a green dome and a spire, hazed
//   GlbInn         the riverside inn;  GlbProp  handcart, fence, crate, crate stack, bales, haystack
//   GlbChandelier  the brass chandelier, candles unlit;  PlasterHouse  the guardhouse in Habsburg yellow plaster
//   Lantern        a post lantern for the bridge end;  CourtShell  the court's plaster walls, wood floor and wainscot
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useLoader} from '@react-three/fiber';
import {staticFile} from 'remotion';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {Piece, toon, solid, shiny, metal} from '../room/room';
import {NOINK} from '../../look/ink';
import {GroundShade} from '../shade';
import {folds} from '../room/paint';
import {BRONZE, AU_OCHRE, AU_BLACK, AU_YELLOW} from './bridge';
import {HAZE13, HORIZON13, BLIB} from '../../look/look';
import {BlendBarrel, BlendStraw, BlendCannon, BlendDeck, BlendCourt, BlendTown, BlendModel, BlendChandelier, useFuseMat} from './blend';

type V3 = [number, number, number];
const SPH = new THREE.SphereGeometry(1, 16, 10);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 16);
const CONE = new THREE.ConeGeometry(1, 1, 16);
const PYR = new THREE.CylinderGeometry(0, 1, 1, 4);
const TORUS = new THREE.TorusGeometry(1, 0.09, 8, 32);
const GX: V3 = [0, 0, Math.PI / 2];
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
/** invisible to the camera, still drawn into the sun's shadow map */
const SHADOW_ONLY = new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false});
/** dried tar on the planks */
const TAR_STAIN = new THREE.MeshBasicMaterial({color: '#1c1614', transparent: true, opacity: 0.85, depthWrite: false, fog: false});
const CHAFF = new THREE.MeshBasicMaterial({color: '#d4b45c', fog: false});

// ---------------------------------------------------------------- tiling maps
const TEX = {
  plank0: 'textures/wood/plank0.jpg', plank1: 'textures/wood/plank1.jpg',
  floor: 'textures/floor/wood_floor.jpg', beam: 'textures/wood/beam.jpg',
  red: 'textures/wall/plaster_red.jpg', yellow: 'textures/wall/plaster_yellow.jpg',
  // the GRADE v12 palette (kit-docs 27): weathered grey boards and beams, white plaster
  plank0g: 'textures/wood/plank0_grey.jpg', plank1g: 'textures/wood/plank1_grey.jpg',
  beamg: 'textures/wood/beam_grey.jpg', white: 'textures/wall/plaster_white.jpg',
  // DETAIL v12 (kit-docs 28 rule 4): the grey boards with a quarter of the grain contrast, for a calm floor
  plank0c: 'textures/wood/plank0_calm.jpg', plank1c: 'textures/wood/plank1_calm.jpg',
  leaf: 'textures/foliage/leaf_detail.jpg',
} as const;
export type NapTex = Record<keyof typeof TEX, THREE.Texture>;
const TEX_KEYS = Object.keys(TEX) as (keyof typeof TEX)[];
/** the plaster sheet is not tileable: its repeat is mirrored so the seams meet themselves */
const MIRRORED = new Set<string>(['red', 'yellow', 'white']);
let texCache: NapTex | null = null;
/** every tiling map, loaded (suspends until they are) */
export function useNapTex(): NapTex {
  const list = useLoader(THREE.TextureLoader, TEX_KEYS.map((k) => staticFile(TEX[k]))) as THREE.Texture[];
  if (texCache && texCache.plank0 === list[0]) return texCache;
  const o = {} as NapTex;
  TEX_KEYS.forEach((k, i) => {
    const t = list[i];
    t.colorSpace = k === 'leaf' ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = MIRRORED.has(k) ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
    o[k] = t;
  });
  texCache = o;
  return o;
}

const boxCache = new Map<string, THREE.BufferGeometry>();
/** a sx x sy x sz box whose UVs count tiles of tu (across) by tv (up) metres on every face: u runs along x on the
 *  +-y and +-z faces and along z on the +-x faces, so a texture keeps its real size whatever the box's shape */
export function tileBox(sx: number, sy: number, sz: number, tu: number, tv = tu): THREE.BufferGeometry {
  const k = [sx, sy, sz, tu, tv].map((v) => v.toFixed(3)).join(',');
  let g = boxCache.get(k);
  if (g) return g;
  g = new THREE.BoxGeometry(sx, sy, sz);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor(i / 4);
    const [su, sv] = face < 2 ? [sz / tu, sy / tv] : face < 4 ? [sx / tu, sz / tv] : [sx / tu, sy / tv];
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
  boxCache.set(k, g);
  return g;
}
/** a textured box at p (no scaling, the UVs carry the real size) */
const TB: React.FC<{m: THREE.Material; p: V3; s: V3; tile: number; tv?: number; r?: V3; sh?: boolean}> = ({m, p, s, tile, tv, r, sh = true}) => (
  <mesh geometry={tileBox(s[0], s[1], s[2], tile, tv ?? tile)} material={m} position={p} rotation={r} castShadow={sh} receiveShadow />
);

// ---------------------------------------------------------------- models
type Part = {geo: THREE.BufferGeometry; map: THREE.Texture | null; box: THREE.Box3};
const partCache = new WeakMap<object, Map<string, Part>>();
function useModel(url: string): Map<string, Part> {
  const gltf = useLoader(GLTFLoader, staticFile(url));
  let p = partCache.get(gltf);
  if (!p) {
    p = new Map();
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
      geo.computeBoundingBox();
      const map = (m.material as THREE.MeshStandardMaterial).map ?? null;
      if (map) map.anisotropy = 8;
      p!.set(m.name, {geo, map, box: geo.boundingBox!.clone()});
    });
    partCache.set(gltf, p);
  }
  return p;
}
const part = (all: Map<string, Part>, name: string): Part => {
  const hit = all.get(name);
  if (!hit) throw new Error(`napoleonic/glb: no part '${name}' (has ${[...all.keys()].join(', ')})`);
  return hit;
};
const mapMat = (key: string, pt: Part, color = '#ffffff', extra: THREE.MeshToonMaterialParameters = {}) =>
  toon('nglb' + key + color, {map: pt.map ?? undefined, color, ...extra});

// ---------------------------------------------------------------- the deck
const BOARD = 0.22, GAP = 0.016, BOARD_T = 0.07;
/** BridgeDeck with real wood (same props and layout: deck top at y 0 from z0 to z1 at x, w wide, rails both sides,
 *  a pile bent every `bay` m down to the water at `water`) */
export const GlbDeck: React.FC<{x: number; z0: number; z1: number; w?: number; water?: number; bay?: number; grey?: boolean; calm?: boolean}> = (props) => {
  // v14 (kit-docs 30): the Blender bay (w 4.0, water -2.6) tiled along the deck
  if (BLIB) return <BlendDeck x={props.x} z0={props.z0} z1={props.z1} />;
  return <GlbDeckKit {...props} />;
};
const GlbDeckKit: React.FC<{x: number; z0: number; z1: number; w?: number; water?: number; bay?: number; grey?: boolean; calm?: boolean}> = ({x, z0, z1, w = 4.4, water = -1.6, bay = 8, grey = false, calm = false}) => {
  const tex = useNapTex();
  // grey: weathered grey boards and beams (the GRADE v12 palette's neutral field), else honey boards and chocolate beams;
  // calm (implies grey): a quarter of the grain contrast and the grain twice as long (kit-docs 28: floors under 6 detail units)
  const g = calm ? 'c' : grey ? 'g' : '', P0 = calm ? tex.plank0c : grey ? tex.plank0g : tex.plank0, P1 = calm ? tex.plank1c : grey ? tex.plank1g : tex.plank1;
  const BM = grey || calm ? tex.beamg : tex.beam, gr = grey || calm;
  const L = z0 - z1, zc = (z0 + z1) / 2;
  const boards = useMemo(() => {
    // two instanced sets of boards across the deck, one per plank map, each board a little lighter or darker (+-8 %)
    const n = Math.floor(L / (BOARD + GAP));
    const geo = tileBox(w, BOARD_T, BOARD, calm ? 4.0 : 2.0, BOARD);
    return [0, 1].map((set) => {
      const mat = toon('nglbdeck' + g + set, {map: set ? P1 : P0, color: '#ece2d8'});
      const ids = Array.from({length: n}, (_, i) => i).filter((i) => (Math.sin(i * 91.7) > 0 ? 1 : 0) === set);
      const im = new THREE.InstancedMesh(geo, mat, ids.length);
      const M = new THREE.Matrix4(), c = new THREE.Color();
      ids.forEach((i, k) => {
        const q = Math.sin(i * 12.9898) * 43758.5453 % 1;
        M.makeTranslation(x + Math.sin(i * 3.1) * 0.03, -BOARD_T / 2 - Math.abs(q) * 0.006, z0 - (i + 0.5) * (BOARD + GAP));
        im.setMatrixAt(k, M);
        im.setColorAt(k, c.setScalar(0.92 + Math.abs(Math.sin(i * 7.77)) * 0.16));
      });
      im.castShadow = true; im.receiveShadow = true;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      return im;
    });
  }, [tex, x, z0, w, L, g]);
  const m = useMemo(() => ({beam: toon('nglbbeam' + (gr ? 'g' : ''), {map: BM, color: gr ? '#e0dcd8' : '#c8a894'}), dark: toon('nglbbeamd' + (gr ? 'g' : ''), {map: BM, color: gr ? '#a8a4a0' : '#8c7666'}),
    wet: toon('nglbbeamw' + (gr ? 'g' : ''), {map: BM, color: gr ? '#848078' : '#6e5a4c'}), gap: solid(gr ? '#26241f' : '#2c1e16'), foam: solid('#f2fbff')}), [tex, gr]);
  const posts: number[] = []; for (let z = z0 - 0.4; z > z1; z -= 2.5) posts.push(z);
  const bents: number[] = []; for (let z = z0 - 3; z > z1 + 1; z -= bay) bents.push(z);
  const piles = [-0.42, -0.14, 0.14, 0.42].map((k) => k * w);
  const pileH = -0.62 - water + 0.6, braceL = Math.hypot(w * 0.84, -0.62 - water), braceA = Math.atan2(w * 0.84, -0.62 - water);
  return (<group>
    {boards.map((b, i) => <primitive key={i} object={b} />)}
    {/* the dark under the boards shows in the gaps between them */}
    <Piece m={m.gap} p={[x, -BOARD_T - 0.02, zc]} s={[w - 0.05, 0.03, L]} sh={false} />
    <group position={[x, 0, 0]}>
      {[-1, 1].map((s) => <TB key={'st' + s} m={m.dark} p={[s * (w / 2 - 0.25), -0.28, zc]} s={[0.26, 0.34, L]} tile={1.6} tv={0.8} sh={false} />)}
      {[-1, 1].map((s) => <group key={'r' + s}>
        {posts.map((z) => <TB key={z} m={m.beam} p={[s * (w / 2 - 0.06), 0.5, z]} s={[0.1, 1.0, 0.1]} tile={0.8} tv={1.6} />)}
        <TB m={m.beam} p={[s * (w / 2 - 0.06), 1.0, zc]} s={[0.12, 0.09, L]} tile={1.6} tv={0.8} />
        <TB m={m.beam} p={[s * (w / 2 - 0.06), 0.55, zc]} s={[0.06, 0.07, L]} tile={1.6} tv={0.8} sh={false} />
      </group>)}
      {bents.map((z) => <group key={'b' + z}>
        <TB m={m.dark} p={[0, -0.62, z]} s={[w + 0.6, 0.2, 0.32]} tile={1.6} tv={0.8} sh={false} />
        {piles.map((px) => <group key={px}>
          <TB m={m.wet} p={[px, (water - 0.6 - 0.62) / 2, z]} s={[0.24, pileH, 0.24]} tile={0.8} tv={1.6} sh={false} />
          {/* white water where the current breaks on the pile (it runs to +x) */}
          <mesh geometry={SPH} material={m.foam} position={[px + 0.14, water + 0.01, z]} scale={[0.42, 0.02, 0.2]} layers={NOINK} />
          <mesh geometry={SPH} material={m.foam} position={[px + 0.55, water + 0.008, z]} scale={[0.3, 0.015, 0.09]} layers={NOINK} />
        </group>)}
        {[-1, 1].map((s) => <TB key={s} m={m.dark} p={[0, (water - 0.62) / 2, z]} s={[0.1, braceL, 0.1]} tile={0.8} tv={1.6} r={[0, 0, s * braceA]} sh={false} />)}
      </group>)}
    </group>
  </group>);
};

// ---------------------------------------------------------------- the charges
/** a tied straw roll lying along local x (len m long, radius r), from the hay pack */
export const GlbStraw: React.FC<{p: V3; rotY?: number; len?: number; r?: number; bands?: boolean}> = (props) =>
  BLIB ? <BlendStraw p={props.p} rotY={props.rotY} len={props.len} r={props.r} /> : <GlbStrawKit {...props} />;
const GlbStrawKit: React.FC<{p: V3; rotY?: number; len?: number; r?: number; bands?: boolean}> = ({p, rotY = 0, len = 0.9, r = 0.19, bands = false}) => {
  const pt = part(useModel('models/props/hay_polyone/hay.glb'), 'roll');
  const size = pt.box.getSize(new THREE.Vector3());
  return (<group position={p} rotation={[0, rotY, 0]}>
    <mesh geometry={pt.geo} material={mapMat('straw', pt)} scale={[len / size.x, 2 * r / size.y, 2 * r / size.z]} castShadow receiveShadow />
    {/* bands: two tarred rope bands binding the roll, a quarter of its length in from each end */}
    {/* the roll's body is 0.85 of its bounding radius a quarter in from each end (the ends flare), so the band sits there */}
    {bands && [-0.25, 0.25].map((k) => <Piece key={k} m={solid('#6a5236')} g={TORUS} p={[k * len, r, 0]} s={[r * 0.85, r * 0.85, r * 0.85]} r={[0, Math.PI / 2, 0]} sh={false} />)}
  </group>);
};
/** the cut barrel's stave radius (share of r) at height share u, measured on the cut model: rims 0.75, belly 0.93; the
 *  iron hoops stand out to 1.0 at u 0.30-0.40 and 0.60-0.70 */
const STAVE: [number, number][] = [[0, 0.749], [0.2, 0.893], [0.4, 0.928], [0.6, 0.928], [0.8, 0.893], [1, 0.749]];
const staveR = (u: number) => { for (let i = 1; i < STAVE.length; i++) { const [u0, r0] = STAVE[i - 1], [u1, r1] = STAVE[i];
  if (u <= u1) return r0 + (r1 - r0) * (u - u0) / (u1 - u0); } return STAVE[STAVE.length - 1][1]; };
/** finish drips: [angle round the barrel, length as a share of its height]; all end on or above the upper hoop (u 0.70) */
const DRIPS: [number, number][] = [[0.3, 0.12], [1.1, 0.27], [1.7, 0.07], [2.5, 0.2], [3.3, 0.15], [4.4, 0.26], [5.4, 0.1]];
const Y_AXIS = new THREE.Vector3(0, 1, 0);
/** one tar drip on the staves: a streak from the rim down to u1 that follows the stave's slope, and a bead at its end */
const Drip: React.FC<{r: number; h: number; u1: number; m: THREE.Material}> = ({r, h, u1, m}) => {
  const u0 = 0.99, knots = u1 < 0.8 ? [u0, 0.8, u1] : [u0, u1];
  const at = (u: number, out = 0) => new THREE.Vector3(0, u * h, staveR(u) * r + out);
  return (<>
    {knots.slice(1).map((u, i) => {
      const a = at(knots[i], 0.004), b = at(u, 0.004), len = a.distanceTo(b), w = 0.015 - i * 0.003;
      const q = new THREE.Quaternion().setFromUnitVectors(Y_AXIS, b.clone().sub(a).normalize());
      return <mesh key={i} geometry={SPH} material={m} position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q} scale={[w, len / 2 + 0.006, 0.006]} layers={NOINK} />;
    })}
    <mesh geometry={SPH} material={m} position={at(u1, 0.006)} scale={[0.014, 0.016, 0.009]} layers={NOINK} />
  </>);
};
const HOOP_URL = staticFile('textures/metal/barrel_hoop.jpg');
/** the cut barrel (radius r, height h) with tar pooled on its lid and running down its side */
export const GlbBarrel: React.FC<{p: V3; rotY?: number; r?: number; h?: number; finish?: boolean; shade?: boolean; blender?: boolean}> = ({p, rotY = 0, r = 0.24, h = 0.62, finish = false, shade = true, blender = false}) => {
  if (BLIB) return <BlendBarrel p={p} rotY={rotY} r={r} h={h} shade={shade} />;   // v14: the tar is baked in (glossy runs)
  if (blender) return <BlenderBarrel p={p} rotY={rotY} r={r} h={h} finish={finish} shade={shade} />;
  return <CutBarrel p={p} rotY={rotY} r={r} h={h} finish={finish} shade={shade} />;
};
/** kit-docs 29 row 5: the powder barrel modelled in Blender (tools/blender/powder_barrel.py: 18 separate bulged staves,
 *  bevelled hoops with rivets, chime and lid; 3,660 triangles, r 0.24 h 0.62 at scale 1), tar on the lid and down the side
 *  as the cut barrel's finish; no ink line */
const BlenderBarrel: React.FC<{p: V3; rotY: number; r: number; h: number; finish: boolean; shade: boolean}> = ({p, rotY, r, h, finish, shade}) => {
  const tar = toon('nglbbarreltar', {color: '#1e120a'});
  return (<group position={p} rotation={[0, rotY, 0]} userData={{inkOff: true}}>
    <group scale={[r / 0.24, h / 0.62, r / 0.24]}><BlenderModel url="models/blender/powder_barrel.glb" painted={false} /></group>
    <Piece m={tar} g={SPH} p={[r * 0.12, h * 0.975, -r * 0.1]} s={[r * 0.6, 0.02, r * 0.48]} sh={false} />
    {finish && DRIPS.map(([a, l]) => <group key={'d' + a} rotation={[0, a, 0]}><Drip r={r * 1.03} h={h} u1={0.99 - l} m={tar} /></group>)}
    {finish && <mesh geometry={CYL} material={TAR_STAIN} position={[r * 0.55, 0.003, r * 0.7]} rotation={[0, 0.6, 0]} scale={[r * 1.1, 0.002, r * 0.7]} layers={NOINK} receiveShadow />}
    {shade && <GroundShade p={[0, 0, 0]} w={r * 3.4} d={r * 3.4} a={0.9} />}
  </group>);
};
const CutBarrel: React.FC<{p: V3; rotY: number; r: number; h: number; finish: boolean; shade: boolean}> = ({p, rotY, r, h, finish, shade}) => {
  const pt = part(useModel('models/props/barrels_riper/barrel.glb'), 'barrel');
  const hoopSrc = useLoader(THREE.TextureLoader, HOOP_URL);
  const tar = shiny('#141012');
  const d = pt.box.getSize(new THREE.Vector3());
  // finish (kit-docs 28 tier A): the map with a pale edge on each iron hoop, the lid's tar and the drips in the barrel's
  // own dark brown (the shiny near-black read as purple beads), a tar stain on the planks, a contact shadow
  const fin = useMemo(() => {
    if (!finish) return null;
    const t = hoopSrc.clone(); const src = pt.map;
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = src?.wrapS ?? THREE.RepeatWrapping; t.wrapT = src?.wrapT ?? THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true;
    return {body: toon('nglbbarrelfin', {map: t, color: '#d8c0b0'}), tar: toon('nglbbarreltar', {color: '#1e120a'})};
  }, [finish, hoopSrc, pt]);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <mesh geometry={pt.geo} material={fin ? fin.body : mapMat('barrel', pt, '#d8c0b0')} scale={[2 * r / d.x, h, 2 * r / d.z]} castShadow receiveShadow />
    <Piece m={fin ? fin.tar : tar} g={SPH} p={[r * 0.12, h * 0.985, -r * 0.1]} s={[r * 0.62, 0.025, r * 0.5]} sh={false} />
    {fin && DRIPS.map(([a, l]) => <group key={'d' + a} rotation={[0, a, 0]}><Drip r={r} h={h} u1={0.99 - l} m={fin.tar} /></group>)}
    {fin && <mesh geometry={CYL} material={TAR_STAIN} position={[r * 0.55, 0.003, r * 0.7]} rotation={[0, 0.6, 0]} scale={[r * 1.1, 0.002, r * 0.7]} layers={NOINK} receiveShadow />}
    {shade && <GroundShade p={[0, 0, 0]} w={r * 3.4} d={r * 3.4} a={0.9} />}
    {/* short drips over the lid rim (the old look; finish draws its own) */}
    {!fin && [[0.4, 0.07], [1.5, 0.1], [2.4, 0.05], [3.6, 0.09], [5.0, 0.06]].map(([a, l]) => <Piece key={a} m={tar} g={SPH}
      p={[Math.sin(a) * r * 0.9, h * 0.985 - l / 2, Math.cos(a) * r * 0.9]} s={[0.022, l / 2, 0.022]} r={[0, a, 0]} sh={false} />)}
  </group>);
};
/** the lashed charge: two straw rolls along local x either side of a tar barrel, a third on top, roped to deck rings */
export const GlbCharge: React.FC<{p: V3; rotY?: number; finish?: boolean; blender?: boolean}> = ({p, rotY = 0, finish = false, blender = false}) => {
  const rope = solid('#b89858');
  // finish (kit-docs 28 tier A): rope bands on the rolls, the tar barrel's drips and stain, straw chaff on the planks
  const chaff = useMemo(() => Array.from({length: finish ? 16 : 0}, (_, i) => {
    const a = i * 2.39996, d = 0.55 + (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * 0.5;
    return {p: [Math.cos(a) * d * 1.2, 0.004, Math.sin(a) * d * 0.8] as V3, r: i * 1.7};
  }), [finish]);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <GlbStraw p={[-0.5, 0, 0.04]} rotY={0.05} len={0.9} bands={finish} />
    <GlbStraw p={[0.52, 0, -0.03]} rotY={-0.06} len={0.92} bands={finish} />
    <GlbStraw p={[0.02, 0.34, 0.02]} rotY={0.02} len={1.5} r={0.17} bands={finish} />
    <GlbBarrel p={[0.05, 0, -0.46]} rotY={0.7} finish={finish} shade={false} blender={blender} />
    {chaff.map((c, i) => <mesh key={'c' + i} geometry={UNIT_BOX} material={CHAFF} position={c.p} rotation={[0, c.r, 0]} scale={[0.11, 0.006, 0.012]} layers={NOINK} />)}
    {/* the rolls come tied; a lashing rope runs from each end of the stack to an iron ring in the planks */}
    {[-0.62, 0.62].map((x) => <group key={x}>
      <Piece m={rope} g={CYL} p={[x, 0.27, 0.22]} s={[0.018, 0.56, 0.018]} r={[0.45, 0, 0]} sh={false} />
      <Piece m={solid('#2e2c30')} g={TORUS} p={[x, 0.01, 0.34]} s={[0.05, 0.05, 0.12]} r={[Math.PI / 2, 0, 0]} sh={false} />
    </group>)}
    <GroundShade p={[0, 0, -0.1]} w={2.0} d={1.3} a={0.8} />
  </group>);
};
/** a tarred fuse cord lying on the deck through the points (each [x, z]), sagging a little between them */
export const FuseCord: React.FC<{pts: [number, number][]; y?: number; burnt?: boolean}> = (props) => BLIB ? <FuseCordBlend {...props} /> : <FuseCordKit {...props} />;
/** v14: the same cord with the Blender fuse's baked texture (three tarred strands) along its length */
const FuseCordBlend: React.FC<{pts: [number, number][]; y?: number; burnt?: boolean}> = ({pts, y = 0.012, burnt = false}) => {
  const len = useMemo(() => pts.reduce((a, q, i) => i ? a + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0, 0), [pts]);
  const mat = useFuseMat(Math.max(1, Math.round(len)));
  const geo = useMemo(() => {
    const v: THREE.Vector3[] = [];
    pts.forEach(([x, z], i) => { v.push(new THREE.Vector3(x, y, z)); const n = pts[i + 1]; if (n) v.push(new THREE.Vector3((x + n[0]) / 2 + Math.sin(i * 2.7) * 0.12, y, (z + n[1]) / 2)); });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v), v.length * 6, 0.013, 6, false);
  }, [pts, y]);
  if (!burnt || pts.length < 2) return <mesh geometry={geo} material={mat} castShadow />;
  const [[ax, az], [bx, bz]] = pts, dl = Math.hypot(bx - ax, bz - az), ux = (ax - bx) / dl, uz = (az - bz) / dl;
  return (<group>
    <mesh geometry={geo} material={mat} castShadow />
    <Piece m={solid('#121010')} g={SPH} p={[ax + ux * 0.03, y + 0.004, az + uz * 0.03]} s={[0.03, 0.018, 0.03]} sh={false} />
    {[0.06, 0.1, 0.13].map((k, i) => <Piece key={i} m={solid(i ? '#8a8682' : '#5a5652')} g={SPH} p={[ax + ux * k + (i - 1) * 0.015, 0.004, az + uz * k]} s={[0.022 - i * 0.004, 0.003, 0.016]} sh={false} />)}
  </group>);
};
const FuseCordKit: React.FC<{pts: [number, number][]; y?: number; burnt?: boolean}> = ({pts, y = 0.012, burnt = false}) => {
  const geo = useMemo(() => {
    const v: THREE.Vector3[] = [];
    pts.forEach(([x, z], i) => {
      v.push(new THREE.Vector3(x, y, z));
      const n = pts[i + 1];
      if (n) v.push(new THREE.Vector3((x + n[0]) / 2 + Math.sin(i * 2.7) * 0.12, y, (z + n[1]) / 2));
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v), v.length * 6, 0.012, 5, false);
  }, [pts, y]);
  if (!burnt || pts.length < 2) return <mesh geometry={geo} material={solid('#3a2a1e')} castShadow />;
  // burnt (kit-docs 28): the first end is charred and frayed, with a little grey ash on the planks before it
  const [[ax, az], [bx, bz]] = pts, dl = Math.hypot(bx - ax, bz - az), ux = (ax - bx) / dl, uz = (az - bz) / dl;
  return (<group>
    <mesh geometry={geo} material={solid('#3a2a1e')} castShadow />
    <Piece m={solid('#121010')} g={SPH} p={[ax + ux * 0.03, y + 0.004, az + uz * 0.03]} s={[0.03, 0.018, 0.03]} sh={false} />
    {[0.06, 0.1, 0.13].map((k, i) => <Piece key={i} m={solid(i ? '#8a8682' : '#5a5652')} g={SPH} p={[ax + ux * k + (i - 1) * 0.015, 0.004, az + uz * k]} s={[0.022 - i * 0.004, 0.003, 0.016]} sh={false} />)}
  </group>);
};

// ---------------------------------------------------------------- the framed gun
/** the Sketchfab field gun, same frame as the kit Cannon (muzzle along local +x, p = the ground under the axle; wheels
 *  1.12 m across at s 1): bronze barrel, ochre carriage and wheels, black iron; each spoke set is drawn three times
 *  turned a little about the axle so the spokes read 1.5x as thick */
export const GlbCannon: React.FC<{p: V3; rotY?: number; s?: number}> = ({p, rotY = 0, s = 1}) => {
  const all = useModel('models/props/cannon_menofmena/cannon.glb');
  const m = useMemo(() => ({bronze: shiny(BRONZE), wood: solid(AU_OCHRE), iron: shiny('#2a2a2e'), bore: solid('#141012')}), []);
  const items = [...all.entries()];
  return (<group position={p} rotation={[0, rotY, 0]} scale={s}>
    {items.map(([name, pt]) => {
      const kind = name.split('_')[0] as 'bronze' | 'wood' | 'iron' | 'bore' | 'spokes';
      if (kind !== 'spokes') return <mesh key={name} geometry={pt.geo} material={m[kind]} castShadow receiveShadow />;
      const c = pt.box.getCenter(new THREE.Vector3());
      return [-0.03, 0, 0.03].map((a) => <group key={name + a} position={c} rotation={[0, 0, a]}>
        <mesh geometry={pt.geo} material={m.wood} position={[-c.x, -c.y, -c.z]} castShadow={a === 0} />
      </group>);
    })}
    <GroundShade p={[-0.3, 0, 0]} w={2.4} d={1.4} a={0.7} />
  </group>);
};

// ---------------------------------------------------------------- the Blender models (kit-docs 29 row 5, tools/blender)
const BORE = new THREE.MeshBasicMaterial({color: '#120e0c', side: THREE.DoubleSide});
/** a Blender model's material by its object-name prefix: bronze and iron satin (lookMetal), the carriage's paint a
 *  softer satin, raw wood the toon with its baked map (AO and edge wear are in every baked map) */
function blenderMat(url: string, name: string, pt: Part, paintedWood: boolean): THREE.Material {
  const kind = name.split('_')[0], map = pt.map ?? undefined;
  if (kind === 'bore') return BORE;
  if (kind === 'bronze') return metal(url + name, {map, color: '#a8a096'}, 0.75);   // the baked map read as yellow paint: toned to bronze
  if (kind === 'iron') return metal(url + name, {map}, 0.35);
  return paintedWood ? metal(url + name, {map}, 0.3) : toon('nb13' + url + name, {map});
}
const BlenderModel: React.FC<{url: string; painted: boolean}> = ({url, painted}) => {
  const all = useModel(url);
  return <>{[...all.entries()].map(([name, pt]) => <mesh key={name} geometry={pt.geo} material={blenderMat(url, name, pt, painted)}
    castShadow={!name.startsWith('bore')} receiveShadow />)}</>;
};
/** METAL v13 + kit-docs 29 row 5: the field gun modelled in Blender (tools/blender/cannon.py: reinforce rings, muzzle swell,
 *  cascabel, trunnions, carriage cheeks with iron straps and bolts, spoked wheels with hubs, iron tyres and nails; 9,972
 *  triangles, baked AO + edge wear). Same frame as GlbCannon (muzzle along local +x, p = the ground under the axle, wheels
 *  1.12 m at s 1); drawn without the ink line (a large prop told by its surface). */
export const BlenderCannon: React.FC<{p: V3; rotY?: number; s?: number}> = ({p, rotY = 0, s = 1}) => BLIB ? <BlendCannon p={p} rotY={rotY} s={s} /> : (
  <group position={p} rotation={[0, rotY, 0]} scale={s} userData={{inkOff: true}}>
    <BlenderModel url="models/blender/cannon.glb" painted />
    <GroundShade p={[-0.3, 0, 0]} w={2.4} d={1.4} a={0.7} />
  </group>);

// ---------------------------------------------------------------- the far town
/** HAZE v13 (kit-docs 29 Part 3): the far town hazes toward the painted sky's horizon colour, 0.5 instead of 0.35 */
const HAZE_COL = HAZE13 ? HORIZON13 : '#b8d4ec';
/** one of the two townhouses ('yellow' or 'cream'), facade toward local +z, ~8.5 m tall at s 1; `haze` (0-1) lifts it
 *  toward the far sky so it sits back in the air */
export const GlbTownhouse: React.FC<{p: V3; kind: 'yellow' | 'cream'; rotY?: number; s?: number; haze?: number}> = ({p, kind, rotY = 0, s = 1, haze = 0}) => {
  const pt = part(useModel('models/buildings/townhouses_xsaevy/townhouses.glb'), kind);
  const col = '#' + new THREE.Color('#ffffff').lerp(new THREE.Color(HAZE_COL), haze).getHexString();
  // the file's facades face +x: a quarter turn puts them on +z
  return (<group position={p} rotation={[0, rotY - Math.PI / 2, 0]} scale={s}>
    <mesh geometry={pt.geo} material={mapMat('town' + kind, pt, col)} />
  </group>);
};
/** the far bank's town: two rows of townhouses (alternating kinds and turns), a green dome church and a spire, behind
 *  the far bank's poplars; centred at p, facing +z */
export const FarTown: React.FC<{p: V3; haze?: number}> = ({p, haze = HAZE13 ? 0.5 : 0.35}) => {
  if (BLIB) return <BlendTown p={[p[0], p[1], p[2] - 4]} />;   // v14: Blender Vienna's waterfront (houses, quay, a church)
  const row = (z: number, xs: number[], s: number, k0: number) => xs.map((x, i) => <GlbTownhouse key={`${z}${x}`} p={[x, 0, z]}
    kind={(i + k0) % 2 ? 'cream' : 'yellow'} s={s * (0.92 + ((i * 37) % 10) / 60)} rotY={(i % 3 - 1) * 0.12} haze={haze} />);
  const hz = (c: string) => '#' + new THREE.Color(c).lerp(new THREE.Color(HAZE_COL), haze).getHexString();
  return (<group position={p}>
    {row(0, [-26, -17, 15, 24], 1.0, 0)}
    {row(-12, [-35, -9, -3, 9, 33], 1.15, 1)}
    {/* the dome church and a spire over the roofs */}
    <Piece m={solid(hz('#efe2c4'))} p={[0, 6, -22]} s={[10, 12, 10]} sh={false} />
    <Piece m={solid(hz('#4aa078'))} g={SPH} p={[0, 12, -22]} s={[4.6, 5.2, 4.6]} sh={false} />
    <Piece m={solid(hz('#e8c86a'))} g={CYL} p={[0, 18, -22]} s={[0.5, 2.2, 0.5]} sh={false} />
    <Piece m={solid(hz('#efe2c4'))} p={[-18, 9, -20]} s={[3.2, 18, 3.2]} sh={false} />
    <Piece m={solid(hz('#4a7a8a'))} g={CONE} p={[-18, 22.5, -20]} s={[2.0, 9, 2.0]} sh={false} />
  </group>);
};

// ---------------------------------------------------------------- the inn and the bank's clutter
/** the riverside inn (gable facade toward local +z), 13.6 m tall at s 1 */
export const GlbInn: React.FC<{p: V3; rotY?: number; s?: number}> = ({p, rotY = 0, s = 0.6}) => {
  const pt = part(useModel('models/buildings/house_milekhin/inn.glb'), 'inn');
  const sz = pt.box.getSize(new THREE.Vector3());
  return (<group position={p} rotation={[0, rotY, 0]} scale={s}>
    <mesh geometry={pt.geo} material={mapMat('inn', pt)} castShadow receiveShadow />
    <GroundShade p={[0, 0, 0]} w={sz.x + 2} d={sz.z + 2} a={0.6} />
  </group>);
};
export type GlbPropName = 'handcart' | 'fence' | 'crate' | 'stack' | 'bales' | 'haystack';
/** one piece of the bank's clutter (the medieval props pack, the hay pack's stack), file size at s 1, centred, foot on 0 */
export const GlbProp: React.FC<{name: GlbPropName; p: V3; rotY?: number; s?: number}> = (q) => {
  // v14 second pass: crates, the fence and the handcart from the Blender library (bales and the haystack stay)
  if (BLIB && q.name === 'crate') return <BlendModel name="crate" p={q.p} rotY={q.rotY} s={q.s} shade={[0.95, 0.75]} />;
  if (BLIB && q.name === 'stack') return (<group position={q.p} rotation={[0, q.rotY ?? 0, 0]}>
    <BlendModel name="crate" p={[-0.4, 0, 0]} shade={[0.95, 0.75]} /><BlendModel name="crate" p={[0.42, 0, 0.05]} rotY={0.1} shade={[0.95, 0.75]} />
    <BlendModel name="crate" p={[0.0, 0.47, 0.02]} rotY={-0.15} /></group>);
  if (BLIB && q.name === 'fence') return <BlendModel name="fence" p={q.p} rotY={q.rotY} shade={[2.6, 0.5]} />;
  if (BLIB && q.name === 'handcart') return <BlendModel name="handcart" p={q.p} rotY={q.rotY} shade={[1.6, 1.0]} />;
  return <GlbPropKit {...q} />;
};
const GlbPropKit: React.FC<{name: GlbPropName; p: V3; rotY?: number; s?: number}> = ({name, p, rotY = 0, s = 1}) => {
  const props = useModel('models/props/medievalprops_richmond/props.glb'), hay = useModel('models/props/hay_polyone/hay.glb');
  const pt = name === 'haystack' ? part(hay, 'stack') : part(props, name);
  const sz = pt.box.getSize(new THREE.Vector3());
  return (<group position={p} rotation={[0, rotY, 0]} scale={s}>
    <mesh geometry={pt.geo} material={mapMat('prop' + name, pt)} castShadow receiveShadow />
    <GroundShade p={[0, 0, 0]} w={sz.x + 0.4} d={sz.z + 0.4} a={0.6} />
  </group>);
};

// ---------------------------------------------------------------- the court's chandelier
/** the brass chandelier hanging from p (its cup at the ceiling), len m long; the candles are unlit wax by day */
export const GlbChandelier: React.FC<{p: V3; len?: number}> = ({p, len = 1.1}) => {
  if (BLIB) return <BlendChandelier p={p} />;
  const pt = part(useModel('models/props/chandelier_vyacheslav/chandelier.glb'), 'chandelier');
  return <mesh geometry={pt.geo} material={mapMat('chand', pt, '#ffffff', {})} position={p} scale={len} castShadow />;
};

// ---------------------------------------------------------------- the guardhouse in plaster, the bridge lantern
/** Guardhouse with real plaster: Habsburg yellow walls (mirrored 3 m tiles) on a grey stone base, black-yellow shutters
 *  by the windows, a dark eave band under the red roof; faces +z */
export const PlasterHouse: React.FC<{p: V3; rotY?: number; w?: number; d?: number; white?: boolean}> = ({p, rotY = 0, w = 4.2, d = 3.2, white = false}) => {
  // v14: the Blender guardhouse (6 x 4 m: stone plinth, pale plaster, tile roof, shutters, a bench), fitted to w x d
  if (BLIB) return <BlendModel name="guardhouse" p={p} rotY={rotY} s={[w / 6, Math.min(w / 6, d / 4) * 1.05, d / 4]} shade={[w + 0.8, d + 0.8]} />;
  const tex = useNapTex();
  // white: white plaster under a deep tile roof (the GRADE v12 palette's near-white), else Habsburg yellow under red tile
  const m = useMemo(() => ({wall: white ? toon('nglbwhite', {map: tex.white}) : toon('nglbyellow', {map: tex.yellow}), base: solid('#a8a294'),
    roof: solid(white ? '#8e4434' : '#c8442a'), eave: solid('#5a3c2c'),
    chimney: toon('nglbred', {map: tex.red, color: '#e8b8a8'}), door: solid('#2f6a4a'), glass: solid('#2a3a4a'), frame: solid('#f4ecd8')}), [tex, white]);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <TB m={m.wall} p={[0, 1.4, 0]} s={[w, 2.4, d]} tile={3} />
    <Piece m={m.base} p={[0, 0.2, 0]} s={[w + 0.08, 0.4, d + 0.08]} />
    <Piece m={m.eave} p={[0, 2.56, 0]} s={[w + 0.02, 0.12, d + 0.02]} sh={false} />
    <Piece m={m.roof} g={PYR} p={[0, 3.25, 0]} s={[w * 0.8, 1.3, d * 0.8]} r={[0, Math.PI / 4, 0]} />
    <TB m={m.chimney} p={[w * 0.28, 3.7, -d * 0.1]} s={[0.36, 1.1, 0.36]} tile={1.5} />
    <Piece m={m.door} p={[0, 0.95, d / 2 + 0.02]} s={[0.8, 1.7, 0.05]} sh={false} />
    <Piece m={m.frame} p={[0, 1.83, d / 2 + 0.025]} s={[0.92, 0.08, 0.05]} sh={false} />
    {[-1, 1].map((s) => <group key={s}>
      <Piece m={m.frame} p={[s * w * 0.3, 1.6, d / 2 + 0.02]} s={[0.68, 0.78, 0.04]} sh={false} />
      <Piece m={m.glass} p={[s * w * 0.3, 1.6, d / 2 + 0.03]} s={[0.56, 0.66, 0.04]} sh={false} />
      {[-1, 1].map((k) => <group key={k}>
        <Piece m={solid(AU_BLACK)} p={[s * w * 0.3 + k * 0.44, 1.6, d / 2 + 0.045]} s={[0.2, 0.78, 0.03]} sh={false} />
        <Piece m={solid(AU_YELLOW)} p={[s * w * 0.3 + k * 0.44, 1.6, d / 2 + 0.06]} s={[0.2, 0.12, 0.02]} r={[0, 0, k * 0.7]} sh={false} />
      </group>)}
    </group>)}
    <GroundShade p={[0, 0, 0]} w={w + 0.8} d={d + 0.8} />
  </group>);
};
/** a lantern on a post (glass unlit by day), standing at p */
export const Lantern: React.FC<{p: V3; h?: number}> = ({p, h = 1.6}) => (<group position={p}>
  <Piece m={solid('#3a2a20')} p={[0, h / 2, 0]} s={[0.08, h, 0.08]} />
  <Piece m={solid('#3a2a20')} p={[0.12, h - 0.04, 0]} s={[0.3, 0.05, 0.05]} sh={false} />
  <group position={[0.24, h - 0.24, 0]}>
    <Piece m={shiny('#2a2a2e')} p={[0, 0.17, 0]} s={[0.17, 0.03, 0.17]} sh={false} />
    <Piece m={shiny('#2a2a2e')} g={PYR} p={[0, 0.23, 0]} s={[0.12, 0.1, 0.12]} r={[0, Math.PI / 4, 0]} sh={false} />
    <Piece m={solid('#f4e8c0')} p={[0, 0.03, 0]} s={[0.13, 0.26, 0.13]} sh={false} />
    {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => <Piece key={`${a}${b}`} m={shiny('#2a2a2e')} p={[a * 0.07, 0.03, b * 0.07]} s={[0.02, 0.28, 0.02]} sh={false} />)}
    <Piece m={shiny('#2a2a2e')} p={[0, -0.11, 0]} s={[0.15, 0.03, 0.15]} sh={false} />
  </group>
</group>);

// ---------------------------------------------------------------- the court's shell
/** the court room's surfaces in real materials (for CourtRoom's layout: back wall at z 0, left wall at x - w/2, the
 *  window wall at x + w/2 + 0.1 with openings `windows` (centre z) win wide between sill and top): red plaster in
 *  mirrored 3 m tiles with a darker foot band over a 1 m wood wainscot and a chair rail, a honey wood floor in 2 m
 *  tiles, a cream cornice under the ceiling; the window frames and mullions cast their bars into the sun patches */
export const CourtShell: React.FC<{x: number; w?: number; d?: number; h?: number; windows?: number[]; win?: number; sill?: number; top?: number; front?: boolean; white?: boolean}> = ({x, w = 9, d = 10, h = 4.2, windows = [1.6, 4.2, 6.8], win = 1.3, sill = 0.55, top = 3.85, front = false, white = false}) => {
  if (BLIB) return (<group><BlendCourt x={x} />
    {front && <mesh geometry={UNIT_BOX} material={SHADOW_ONLY} position={[x + 0.05, h / 2, d + 1.45]} scale={[w + 0.3, h + 0.2, 0.1]} castShadow />}</group>);
  const tex = useNapTex();
  // white: white plaster walls with a stone-grey foot band and deep red curtains (the GRADE v12 palette), else red plaster
  const m = useMemo(() => ({wall: white ? toon('nglbwhite', {map: tex.white}) : toon('nglbred', {map: tex.red}),
    foot: white ? toon('nglbwhitefoot', {map: tex.white, color: '#a8a49c'}) : toon('nglbredfoot', {map: tex.red, color: '#b89a9a'}),
    wood: toon('nglbfloor', {map: tex.floor}), panel: toon('nglbpanel', {map: tex.floor, color: '#d8c4b0'}), rail: solid('#6a3e24'),
    cornice: solid('#f2e6c8'), gold: shiny('#d9a441'), ceil: solid('#efe2c8'), frame: solid('#f2e6c8'), stone: solid('#d8ccb0'),
    curtain: toon('nglbcurtain' + (white ? 'd' : ''), {map: folds(white ? '#741a20' : '#a8262a')})}), [tex, white]);
  const R = x + w / 2 + 0.1, WAIN = 1.0, FOOT = 0.16, wallH = h - WAIN;
  const edges = windows.flatMap((z) => [z - win / 2, z + win / 2]);
  const piers: [number, number][] = []; { let z0 = -0.1; for (let i = 0; i < edges.length; i += 2) { piers.push([z0, edges[i]]); z0 = edges[i + 1]; } piers.push([z0, d + 1.5]); }
  // a wall run from y0 up: wainscot, chair rail, darker foot band, plaster
  const Run: React.FC<{p: V3; len: number; along: 'x' | 'z'; y0?: number; y1?: number; t?: number}> = ({p: q, len, along, y0 = 0, y1 = h, t = 0.1}) => {
    const S = (hh: number): V3 => (along === 'x' ? [len, hh, t] : [t, hh, len]);
    const wainTop = Math.min(WAIN, y1), plasterFrom = Math.max(y0, WAIN);
    return (<group position={q}>
      {y0 < WAIN && <TB m={m.panel} p={[0, (y0 + wainTop) / 2, 0]} s={S(wainTop - y0)} tile={2} />}
      {y0 < WAIN && y1 > WAIN && <Piece m={m.rail} p={[0, WAIN, 0]} s={along === 'x' ? [len, 0.07, t + 0.06] : [t + 0.06, 0.07, len]} />}
      {y1 > plasterFrom && plasterFrom < WAIN + FOOT && <TB m={m.foot} p={[0, (plasterFrom + Math.min(y1, WAIN + FOOT)) / 2, 0]} s={S(Math.min(y1, WAIN + FOOT) - plasterFrom)} tile={3} />}
      {y1 > WAIN + FOOT && <TB m={m.wall} p={[0, (Math.max(plasterFrom, WAIN + FOOT) + y1) / 2, 0]} s={S(y1 - Math.max(plasterFrom, WAIN + FOOT))} tile={3} />}
    </group>);
  };
  return (<group>
    <TB m={m.wood} p={[x, -0.05, (d + 4) / 2 - 0.5]} s={[w + 2, 0.1, d + 4]} tile={2} sh={false} />
    <Run p={[x, 0, -0.05]} len={w + 0.2} along="x" />
    <Run p={[x - w / 2 - 0.05, 0, d / 2]} len={d} along="z" />
    <Piece m={m.ceil} p={[x + 0.1, h + 0.05, d / 2 + 0.75]} s={[w + 0.4, 0.1, d + 1.5]} />
    {/* the cornice: a cream moulding with a gold fillet along the back and left walls */}
    <Piece m={m.cornice} p={[x, h - 0.12, 0.08]} s={[w + 0.2, 0.24, 0.16]} sh={false} />
    <Piece m={m.gold} p={[x, h - 0.27, 0.05]} s={[w + 0.2, 0.04, 0.1]} sh={false} />
    <Piece m={m.cornice} p={[x - w / 2 + 0.08, h - 0.12, d / 2]} s={[0.16, 0.24, d]} sh={false} />
    <Piece m={m.gold} p={[x - w / 2 + 0.05, h - 0.27, d / 2]} s={[0.1, 0.04, d]} sh={false} />
    {/* the window wall: piers between the windows, a sill under and a lintel over them, a mullion cross in each */}
    {piers.map(([a, b]) => <Run key={a} p={[R, 0, (a + b) / 2]} len={b - a} along="z" t={0.2} />)}
    <Run p={[R, 0, d / 2 + 0.7]} len={d + 1.6} along="z" y1={sill} t={0.2} />
    <Run p={[R, 0, d / 2 + 0.7]} len={d + 1.6} along="z" y0={top} t={0.2} />
    {windows.map((z) => <group key={z}>
      <Piece m={m.frame} p={[R, (sill + top) / 2, z]} s={[0.08, top - sill, 0.07]} />
      <Piece m={m.frame} p={[R, sill + (top - sill) * 0.62, z]} s={[0.08, 0.07, win]} />
      {[-1, 1].map((k) => <Piece key={k} m={m.frame} p={[R, (sill + top) / 2, z + k * win / 4]} s={[0.05, top - sill, 0.04]} />)}
      <Piece m={m.stone} p={[R - 0.16, sill - 0.03, z]} s={[0.2, 0.06, win + 0.1]} sh={false} />
      {/* red velvet curtains tied back each side, a gold pelmet over them */}
      {[-1, 1].map((k) => <Piece key={'c' + k} m={m.curtain} p={[R - 0.16, (sill + top + 0.25) / 2, z + k * (win / 2 + 0.16)]} s={[0.06, top - sill + 0.25, 0.34]} />)}
      <Piece m={m.gold} p={[R - 0.17, top + 0.14, z]} s={[0.08, 0.16, win + 0.8]} sh={false} />
    </group>)}
    {/* the wall behind the camera, drawn only into the shadow map (the camera may stand past it): with it the sun
        reaches the room only through the windows, so the lit patches carry the windows' mullion bars */}
    {front && <mesh geometry={UNIT_BOX} material={SHADOW_ONLY} position={[x + 0.05, h / 2, d + 1.45]} scale={[w + 0.3, h + 0.2, 0.1]} castShadow />}
  </group>);
};
