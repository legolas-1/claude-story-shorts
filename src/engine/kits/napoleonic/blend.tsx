// Napoleonic kit, the Blender library (v14 hybrid, kit-docs 30; on with the story's BLENDER_LIB / exp blib). Every
// object here is modelled in Blender (tools/blender/lib_objects.py), its colour, wear, normal and gloss baked into
// textures, exported to public/models/blender/<name>.glb and listed in index.json. The engine keeps the look: every
// GLB material becomes the look's toon (the baked map, its normal map, gloss from its roughness and a per-texel gloss
// map where the roughness varies) or the look's satin metal (lookMetal) when it is metal, so the grade, the light, the
// sun cookie, AO, haze and the gates all work as before. Large set pieces carry no ink line; hand props and story props
// get theirs from the story's inkHero groups.
//   useBlend / BlendModel   any library GLB (nodes keep their pivots), cached per file
//   BlendBarrel BlendStraw BlendFuseMat   the bridge charges;  BlendCannon  the field gun (barrel elevation, wheels)
//   BlendDeck   the bridge, tiled 8 m bays;  BlendYard  the gun park's ground;  BlendSky  the painted sky dome
//   BlendTorch BlendMusket BlendKerchief BlendFlag BlendSentence   things in hands and on the court's table
//   BlendCourt  the court's floor and walls;  BlendPoplar BlendBarge BlendTown  the background
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useLoader} from '@react-three/fiber';
import {staticFile} from 'remotion';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {LOOK_RAMP, lookMetal, METAL13, HAZE13, HORIZON13, CHAR14} from '../../look/look';
import {patchToon} from '../../look/premium';
import {NOINK} from '../../look/ink';
import {GroundShade} from '../shade';
import {Sprite} from '../room/room';

type V3 = [number, number, number];
export type BlendMesh = {geo: THREE.BufferGeometry; mat: THREE.Material; src: THREE.MeshStandardMaterial};
export type BlendNode = {name: string; pos: THREE.Vector3; quat: THREE.Quaternion; meshes: BlendMesh[]; box: THREE.Box3};
export type BlendOpts = {haze?: number; tint?: string; sky?: boolean};

const url = (name: string) => staticFile(`models/blender/${name}.glb`);
const matCache = new Map<string, THREE.Material>();
const HAZE_COL = new THREE.Color(HORIZON13);

/** the look's material for one baked glTF material: metal -> satin metal (band from its roughness), else the toon with
 *  the baked map and normal map, gloss from the roughness (tar, wax, varnish shine; dry wood and cloth do not) */
export function engineMat(key: string, src: THREE.MeshStandardMaterial, o: BlendOpts = {}): THREE.Material {
  const k = key + (o.haze ?? 0) + (o.tint ?? '') + (o.sky ? 's' : '');
  let m = matCache.get(k);
  if (m) return m;
  const map = src.map ?? undefined;
  if (map) map.anisotropy = 8;
  if (o.sky) {
    m = new THREE.MeshBasicMaterial({map: src.emissiveMap ?? map, side: THREE.BackSide, fog: false, depthWrite: false});
  } else {
    const col = new THREE.Color(o.tint ?? '#ffffff');
    // black iron baked near black (#262627) turns to a black blob in the satin shade: lift it as lookColor lifts every
    // authored dark colour (its value floor), bronze and brass keep their own colour
    if (/iron|shot|steel/.test(key)) col.multiplyScalar(1.6);
    else if (/brass|gilt|gold/.test(key)) col.multiplyScalar(1.15);
    if (o.haze) col.lerp(HAZE13 ? HAZE_COL : new THREE.Color('#b8d4ec'), o.haze);
    const base: THREE.MeshToonMaterialParameters = {map, color: col};
    // hazed background (town, skyline, far poplars): the haze is the tint toward the horizon colour alone, no fog on
    // top, so the far shapes keep about 2:1 contrast and still read (doc 29), not fog boxes
    if (o.haze) base.fog = false;
    if (src.normalMap) { base.normalMap = src.normalMap; base.normalScale = src.normalScale.clone(); }
    if (src.emissiveMap) { base.emissive = new THREE.Color('#ffffff'); base.emissiveMap = src.emissiveMap; }
    const rough = src.roughness ?? 1, metalness = src.metalness ?? 0;
    // only bronze and copper (the gun, the domes) take the satin metal; black iron, brass and gilt stay the toon with
    // a gloss: the satin shade side (3.5-7.5 % of the colour) turned a backlit shot pile and the court's brass
    // chandelier into black blobs
    const satin = /bronze|copper/.test(key);
    if (metalness >= 0.5 && METAL13 && satin) m = lookMetal(base, Math.min(0.75, Math.max(0.25, 0.85 - rough)));
    else {
      const gm = src.roughnessMap ?? undefined;
      // gloss from the roughness, at most 0.45 (water and glass at 0.6 went white with the sky's fresnel)
      let gloss = gm ? 0.6 : metalness >= 0.5 ? 0.6 : rough < 0.5 ? Math.min(0.45, (0.5 - rough) * 1.6) : 0;
      if (CHAR14 && key.startsWith('hat_') && /felt|leather/.test(key)) gloss = Math.max(gloss, 0.35);   // CHAR v14: hats with a soft shine
      m = patchToon(new THREE.MeshToonMaterial({...base, gradientMap: LOOK_RAMP}), gloss, undefined, gm);
    }
  }
  m.name = key;
  matCache.set(k, m);
  return m;
}

const nodeCache = new WeakMap<object, Map<string, BlendNode[]>>();
/** a library GLB's nodes: geometry in node space, the node's pivot as pos/quat, engine materials (cached) */
export function useBlend(name: string, o: BlendOpts = {}): BlendNode[] {
  const gltf = useLoader(GLTFLoader, url(name));
  let byOpts = nodeCache.get(gltf);
  if (!byOpts) { byOpts = new Map(); nodeCache.set(gltf, byOpts); }
  const ok = JSON.stringify(o);
  let nodes = byOpts.get(ok);
  if (!nodes) {
    nodes = [];
    gltf.scene.updateMatrixWorld(true);
    for (const top of gltf.scene.children) {
      const meshes: BlendMesh[] = [];
      const inv = new THREE.Matrix4().copy(top.matrixWorld).invert();
      top.traverse((ob) => {
        const me = ob as THREE.Mesh;
        if (!me.isMesh) return;
        const geo = me.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, me.matrixWorld));
        const src = me.material as THREE.MeshStandardMaterial;
        meshes.push({geo, src, mat: engineMat(`${name}:${src.name}`, src, o)});
      });
      const box = new THREE.Box3();
      for (const mm of meshes) { mm.geo.computeBoundingBox(); box.union(mm.geo.boundingBox!); }
      nodes.push({name: top.name, pos: top.position.clone(), quat: top.quaternion.clone(), meshes, box});
    }
    byOpts.set(ok, nodes);
  }
  return nodes;
}
export const blendNode = (nodes: BlendNode[], name: string): BlendNode => {
  const n = nodes.find((q) => q.name === name);
  if (!n) throw new Error(`napoleonic/blend: no node '${name}' (has ${nodes.map((q) => q.name).join(', ')})`);
  return n;
};
/** one node's meshes at the node's pivot (children: things that turn with it) */
export const BlendPart: React.FC<{n: BlendNode; sh?: boolean; rot?: V3; children?: React.ReactNode; layers?: number}> = ({n, sh = true, rot, children, layers}) => (
  <group position={n.pos} quaternion={n.quat}>
    <group rotation={rot}>
      {n.meshes.map((m, i) => <mesh key={i} geometry={m.geo} material={m.mat} castShadow={sh} receiveShadow layers={layers} />)}
      {children}
    </group>
  </group>);
/** a whole library GLB at p (turned rotY, scaled s) */
export const BlendModel: React.FC<{name: string; p?: V3; rotY?: number; s?: number | V3; sh?: boolean; o?: BlendOpts; ink?: boolean; shade?: [number, number]}> = ({name, p = [0, 0, 0], rotY = 0, s = 1, sh = true, o, ink = false, shade}) => {
  const nodes = useBlend(name, o);
  return (<group position={p} rotation={[0, rotY, 0]} scale={s} userData={ink ? undefined : {inkOff: true}}>
    {nodes.map((n) => <BlendPart key={n.name} n={n} sh={sh} />)}
    {shade && <GroundShade p={[0, 0, 0]} w={shade[0]} d={shade[1]} a={0.9} />}
  </group>);
};

// ---------------------------------------------------------------- the charges
/** the tar barrel (Blender: 18 staves, iron hoops, tar run down from the lid, glossy where wet), radius r, height h */
export const BlendBarrel: React.FC<{p: V3; rotY?: number; r?: number; h?: number; shade?: boolean}> = ({p, rotY = 0, r = 0.24, h = 0.62, shade = true}) => (
  <group position={p} rotation={[0, rotY, 0]} userData={{inkOff: true}}>
    <BlendModel name="tar_barrel" s={[r / 0.24, h / 0.62, r / 0.24]} />
    {shade && <GroundShade p={[0, 0, 0]} w={r * 3.4} d={r * 3.4} a={0.9} />}
  </group>);
/** a bundle of pale gold straw lying along local x (len long, radius r), two hemp lashings; one lying on the ground
 *  (p[1] under 5 cm) gets its contact shade, one stacked on others none */
export const BlendStraw: React.FC<{p: V3; rotY?: number; len?: number; r?: number}> = ({p, rotY = 0, len = 0.9, r = 0.19}) => (
  <group position={p} rotation={[0, rotY, 0]}><BlendModel name="straw_bundle" s={[len / 1.0, r / 0.17, r / 0.17]} ink />
    {p[1] < 0.05 && <GroundShade p={[0, 0, 0]} w={len * 1.15} d={r * 3.2} a={0.9} />}</group>);
/** the tarred fuse cord's baked texture, for a tube laid along any curve (u along the cord, `len` m long) */
export function useFuseMat(len: number): THREE.Material {
  const n = useBlend('fuse_cord');
  return useMemo(() => {
    const src = n[0].meshes[0].src, t = src.map!.clone();
    t.wrapS = THREE.RepeatWrapping; t.repeat.set(len, 1); t.needsUpdate = true;
    return patchToon(new THREE.MeshToonMaterial({map: t, gradientMap: LOOK_RAMP}), 0.25);
  }, [n, len]);
}

// ---------------------------------------------------------------- the gun
/** the field gun (muzzle along local +x, p = the ground under the axle, wheels 1.12 m at s 1): dark aged bronze, dark
 *  weathered wood, black iron; elev lifts the barrel on its trunnions (rad), roll turns the wheels (rad) */
export const BlendCannon: React.FC<{p: V3; rotY?: number; s?: number; elev?: number; roll?: number}> = ({p, rotY = 0, s = 1, elev = 0, roll = 0}) => {
  const nodes = useBlend('cannon');
  return (<group position={p} rotation={[0, rotY, 0]} scale={s} userData={{inkOff: true}}>
    <BlendPart n={blendNode(nodes, 'carriage')} />
    <BlendPart n={blendNode(nodes, 'barrel')} rot={[0, 0, elev]} />
    <BlendPart n={blendNode(nodes, 'wheel_L')} rot={[0, 0, -roll]} />
    <BlendPart n={blendNode(nodes, 'wheel_R')} rot={[0, 0, -roll]} />
    <GroundShade p={[-0.3, 0, 0]} w={2.4} d={1.4} a={0.7} />
  </group>);
};

// ---------------------------------------------------------------- the bridge, the yard, the sky
/** the plank bridge from z0 to z1 (deck top at y 0, w 4.0 at x), tiled from the 8 m Blender bay (planks, stringers,
 *  rails, a pile bent per bay down into the water at -2.6) */
export const BlendDeck: React.FC<{x: number; z0: number; z1: number}> = ({x, z0, z1}) => {
  const n = Math.max(1, Math.round((z0 - z1) / 8)), k = (z0 - z1) / (n * 8);
  return (<group position={[x, 0, 0]} userData={{inkOff: true}}>
    {Array.from({length: n}, (_, i) => <BlendModel key={i} name="bridge_bay" p={[0, 0, z0 - (i + 0.5) * 8 * k]} s={[1, 1, k]} />)}
  </group>);
};
/** the gun park's ground: 13 x 16 m of trodden earth with wheel ruts and grass at its edges, the cobbled apron at
 *  its bridge end (local z -6.7), centred at p */
export const BlendYard: React.FC<{p: V3}> = ({p}) => <BlendModel name="yard_ground" p={p} sh={false} />;
/** the painted sky dome (radius R, centred at x, z): turned so its lit cloud sides face the sun (sun = offset toward it) */
export const BlendSky: React.FC<{sun: V3; x?: number; z?: number; R?: number}> = ({sun, x = 0, z = 0, R = 400}) => {
  const nodes = useBlend('sky_dome', {sky: true});
  // painted with the sun at Blender azimuth 200 deg = three.js angle 200 deg from +x toward -z
  const rot = Math.atan2(-sun[2], sun[0]) - 200 * Math.PI / 180;
  return (<group position={[x, -2, z]} rotation={[0, rot, 0]} scale={R}>
    {nodes[0].meshes.map((m, i) => <mesh key={i} geometry={m.geo} material={m.mat} renderOrder={-10} layers={NOINK} />)}
  </group>);
};

// ---------------------------------------------------------------- held props
/** a pitch torch in the hand (the engine's flame goes on its head at 0.47 x s, see bridge.tsx Torch) */
export const BlendTorch: React.FC<{s?: number}> = ({s = 1.35}) => <BlendModel name="torch" s={s} ink />;
/** a musket from base (butt plate) to top (the muzzle end); the model's length to its muzzle is 1.44 m */
export const BlendMusket: React.FC<{base: V3; top: V3}> = ({base, top}) => {
  const d = new THREE.Vector3(top[0] - base[0], top[1] - base[1], top[2] - base[2]), L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return <group position={base} quaternion={q}><BlendModel name="musket" s={L / 1.44} ink /></group>;
};
/** the white handkerchief hanging from a hand, turned to the camera, swaying */
export const BlendKerchief: React.FC<{hand: V3; cam: THREE.Vector3; t?: number}> = ({hand, cam, t = 0}) => {
  const yaw = Math.atan2(cam.x - hand[0], cam.z - hand[2]), sway = Math.sin(t * 5) * 0.12;
  return <group position={hand} rotation={[0, yaw, sway]}><BlendModel name="handkerchief" s={1.1} ink /></group>;
};
/** the white flag on its pole (foot at p), the cloth toward local +x */
export const BlendFlag: React.FC<{p: V3; rotY?: number; s?: number}> = ({p, rotY = 0, s = 1}) => <BlendModel name="white_flag" p={p} rotY={rotY} s={s} ink />;
/** the sentence sheet with its red seal lying on a table at p (w wide), tilt lifts its top edge (rad) */
export const BlendSentence: React.FC<{p: V3; rotY?: number; w?: number; tilt?: number}> = ({p, rotY = 0, w = 0.3, tilt = 0}) => (
  <group position={p} rotation={[0, rotY, 0]}><group rotation={[-tilt, 0, 0]}><BlendModel name="sentence" s={w / 0.3} ink /></group></group>);

// ---------------------------------------------------------------- the court
/** the court room by day in the CourtShell layout (x = the room's centre): parquet floor, wainscot, white plaster,
 *  cornice, three open windows on the +x wall with red velvet curtains, the ceiling */
export const BlendCourt: React.FC<{x: number}> = ({x}) => (<group userData={{inkOff: true}}>
  <BlendModel name="court_floor" p={[x, 0, 0]} sh={false} />
  <BlendModel name="court_walls" p={[x, 0, 0]} />
</group>);

/** the judges' table (3.0 x 0.85 x 0.62, green baize with a short drop, turned legs) with a contact shade under each
 *  leg; front toward +z */
export const BlendTable: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => (<group position={p} rotation={[0, rotY, 0]}>
  <BlendModel name="court_table" />
  {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <GroundShade key={`${sx}${sz}`} p={[sx * 1.38, 0, sz * 0.325]} w={0.42} d={0.42} a={1} />))}
  {/* the shade a table throws on the floor all round under it (sky light blocked by the top and the baize), a little
      wider than the top, so the floor darkens toward the table as it does under real furniture */}
  {CHAR14 && <GroundShade p={[0, 0, 0.05]} w={3.3} d={1.25} a={0.8} />}
</group>);

/** the court's brass chandelier hanging from p (its ceiling cup): two tiers of candles, each flame with a warm glow
 *  (lib_objects.py CHAND: 8 on r 0.78, 6 on r 0.46) */
const CH = {r1: 0.78, y1: -1.02 + 0.05 + 0.16 + 0.03, n1: 8, r2: 0.46, y2: -0.7 + 0.05 + 0.16 + 0.03, n2: 6};
export const BlendChandelier: React.FC<{p: V3}> = ({p}) => {
  const flames: V3[] = [];
  for (let k = 0; k < CH.n1; k++) { const a = Math.PI * 2 * k / CH.n1; flames.push([CH.r1 * Math.cos(a), CH.y1, -CH.r1 * Math.sin(a)]); }
  for (let k = 0; k < CH.n2; k++) { const a = Math.PI * 2 * (k + 0.5) / CH.n2; flames.push([CH.r2 * Math.cos(a), CH.y2, -CH.r2 * Math.sin(a)]); }
  return (<group position={p}>
    <BlendModel name="chandelier" />
    {flames.map((f, i) => <Sprite key={i} p={f} size={0.32} col="#ffb860" opacity={0.55} />)}
    <Sprite p={[0, -0.85, 0]} size={2.4} col="#ffcf8a" opacity={0.12} />
  </group>);
};

// ---------------------------------------------------------------- the background
/** a slim Lombardy poplar (three Blender trees, a / b / c by seed, 11-13 m, drawn at 0.8 so they stand ~10 m);
 *  haze lifts it toward the horizon colour */
export const BlendPoplar: React.FC<{p: V3; s?: number; seed?: number; haze?: number}> = ({p, s = 1, seed = 0, haze = 0}) => (
  <BlendModel name={(['poplar_a', 'poplar_b', 'poplar_c'] as const)[seed % 3]} p={p} rotY={seed * 1.7} s={s * 0.8}
    o={haze ? {haze: Math.round(haze * 10) / 10} : undefined} sh={haze < 0.3} />);
/** a 7 m river barge along local x (waterline at p), bobbing with t */
export const BlendBarge: React.FC<{p: V3; rotY?: number; t?: number; L?: number}> = ({p, rotY = 0, t = 0, L = 7}) => {
  const bob = Math.sin(t * 1.6) * 0.03;
  return <BlendModel name="barge" p={[p[0], p[1] + bob, p[2]]} rotY={rotY} s={L / 7} />;
};
/** Vienna's waterfront across the river (quay wall, four rows of baroque houses, a domed church), in thin haze */
export const BlendTown: React.FC<{p: V3; s?: number; haze?: number}> = ({p, s = 1, haze = 0.3}) => (
  <BlendModel name="far_vienna" p={p} s={s} sh={false} o={{haze: Math.round(haze * 10) / 10}} />);
/** the skyline behind it (St Stephen's spire, the great dome, palaces), 0.55 of its size at ~250 m, more haze */
export const BlendSkyline: React.FC<{p: V3; rotY?: number; s?: number; haze?: number}> = ({p, rotY = 0, s = 0.55, haze = 0.45}) => (
  <BlendModel name="vienna_skyline" p={p} rotY={rotY} s={s} sh={false} o={{haze: Math.round(haze * 10) / 10}} />);
