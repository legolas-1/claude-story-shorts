// 23 (the reference Shorts): the ticket stall and the shore's dressing as the people layer needs them. They are
// built in Blender (sets/23_sea_train_long_legs/booth23.py, shore23.py, set.py dressing()); here each is the same
// size and place in simple solids, so the layer's holdout (tools/blender_set_kit/layer) cuts a person who stands
// behind one. Places are read from the set's own files: places.json "booth" and shore23.json, so a move there moves
// both. Sizes: keep booth23.py's numbers and BOOTH below the same.
import React from 'react';
import {Meshy} from '../../engine/kits/seaside/meshy';
import {BlendModel} from '../../engine/kits/napoleonic/blend';
import {lam, signMat} from '../../engine/kits/seaside/paint';
import {groundY} from '../../engine/kits/seaside/shore';
// @ts-ignore (JSON, read by the bundler)
import PLACES from '../../../sets/23_sea_train_long_legs/places.json';
// @ts-ignore (JSON, read by the bundler)
import SHORE from '../../../sets/23_sea_train_long_legs/shore23.json';

type V3 = [number, number, number];
type Item = {id: string; kind: string; x?: number; z?: number; y?: number; yaw?: number; s?: number; v?: number; name?: string; model?: string; hue?: number; tilt?: V3};
/** the stall's sizes (booth23.py): post centres, counter, awning (half width, front and back edge, front height, rise per metre), sign */
export const BOOTH = {postX: 1.05, postFZ: 0.41, postBZ: -0.80, post: 0.10, postTop: 3.10, counterY: 0.62, topZ: [0.21, 0.63] as [number, number], frontZ: 0.55,
  wallY: 0.60, awnX: 1.27, awnZF: 1.12, awnZB: -0.92, awnYF: 2.07, awnK: 0.30, valance: 0.22, sign: {y: 2.745, z: 0.485, w: 1.90, h: 0.55, d: 0.045}};
/** where the stall stands (places.json "booth"): its middle on the sand and its turn; +z of its own frame is its front */
export const BOOTH_AT: {x: number; z: number; yaw: number} = {x: PLACES.booth.x, z: PLACES.booth.z, yaw: PLACES.booth.yaw ?? 0};
const boothPoint = (lx: number, lz: number): V3 => { const c = Math.cos(BOOTH_AT.yaw), s = Math.sin(BOOTH_AT.yaw);
  const z = BOOTH_AT.z - lx * s + lz * c; return [BOOTH_AT.x + lx * c + lz * s, groundY(z), z]; };
/** where the clerk stands behind the counter, and the first customer in front of it (world, each on the sand at its own place) */
export const BOOTH_CLERK: V3 = boothPoint(0, -0.15), BOOTH_CUSTOMER: V3 = boothPoint(0, 0.95);
/** the turn (rotY) of someone who faces the counter from the front, and of the clerk who faces them */
export const BOOTH_FACE_IN = BOOTH_AT.yaw + Math.PI, BOOTH_FACE_OUT = BOOTH_AT.yaw;

const M = {wood: () => lam('shore23wood', {color: '#6e4a30'}), red: () => lam('shore23red', {color: '#9c2c2c'}), cream: () => lam('shore23cream', {color: '#efe3c6'}),
  iron: () => lam('shore23iron', {color: '#474c55'}), sand: () => lam('shore23sand', {color: '#c9a970'}), white: () => lam('shore23white', {color: '#efe9da'})};
const Box: React.FC<{p: V3; s: V3; r?: V3; m?: keyof typeof M}> = ({p, s, r, m = 'wood'}) => <mesh position={p} rotation={r} material={M[m]()}><boxGeometry args={s} /></mesh>;

/** the ticket stall: posts, the boarded counter and its top, the awning with its valance, the sign board */
export const BoothSolid: React.FC = () => {
  const B = BOOTH, a = Math.atan(B.awnK), zc = (B.awnZF + B.awnZB) / 2, yc = B.awnYF + (B.awnZF - zc) * B.awnK;
  const yBack = B.awnYF + (B.awnZF - B.postBZ) * B.awnK;
  const wallZ = (B.frontZ + B.postBZ) / 2, wallD = B.frontZ - B.postBZ;
  return (<group position={[BOOTH_AT.x, groundY(BOOTH_AT.z), BOOTH_AT.z]} rotation={[0, BOOTH_AT.yaw, 0]} userData={{inkOff: true}}>
    {[-1, 1].map((sx) => <React.Fragment key={sx}>
      <Box p={[sx * B.postX, B.postTop / 2, B.postFZ]} s={[B.post, B.postTop, B.post]} />
      <Box p={[sx * B.postX, yBack / 2, B.postBZ]} s={[B.post, yBack, B.post]} />
      <Box p={[sx * B.postX, B.wallY / 2, wallZ]} s={[0.05, B.wallY, wallD]} m="red" />
    </React.Fragment>)}
    <Box p={[0, B.wallY / 2, B.frontZ]} s={[2 * B.postX, B.wallY, 0.05]} m="red" />
    <Box p={[0, B.wallY / 2, B.postBZ]} s={[2 * B.postX, B.wallY, 0.05]} m="red" />
    <Box p={[0, B.counterY - 0.03, (B.topZ[0] + B.topZ[1]) / 2]} s={[2 * B.postX + 0.2, 0.06, B.topZ[1] - B.topZ[0]]} />
    <Box p={[0, yc + 0.015, zc]} s={[2 * B.awnX, 0.03, (B.awnZF - B.awnZB) / Math.cos(a)]} r={[a, 0, 0]} m="cream" />
    <Box p={[0, B.awnYF + 0.03 - B.valance / 2, B.awnZF]} s={[2 * B.awnX, B.valance, 0.02]} m="red" />
    {/* the word is painted here too: a render without Blender shows this board, not booth23.py's */}
    <mesh position={[0, B.sign.y, B.sign.z]} material={signMat('booth23', ['TICKETS'], '#9c2c2c', '#efe3c6', 1024, 296)}><boxGeometry args={[B.sign.w, B.sign.h, B.sign.d]} /></mesh>
  </group>);
};

// ---- the shore's pieces: one simple solid each (kept inside the real piece, so nothing is cut that should show) ----
const SOLID: Record<string, (it: Item) => React.ReactNode> = {
  deck_chair: () => <><Box p={[0, 0.62, -0.2]} s={[0.5, 0.02, 0.75]} r={[-1.05, 0, 0]} m="red" /><Box p={[0, 0.33, 0.25]} s={[0.5, 0.02, 0.5]} r={[0.25, 0, 0]} m="red" /></>,
  windbreak: () => <>{[-0.86, 0, 0.86].map((x, i) => <Box key={x} p={[x, 0.6, 0]} s={[0.88, 0.94, 0.02]} r={[0, i % 2 ? -0.23 : 0.23, 0]} m="cream" />)}</>,
  lobster_pot: () => <Box p={[0, 0.11, 0]} s={[0.6, 0.2, 0.4]} />,
  net_rack: () => <>{[-1.5, 0, 1.5].map((x) => <Box key={x} p={[x, 1.0, 0]} s={[0.07, 2.0, 0.07]} />)}<Box p={[0, 1.9, 0.045]} s={[3.3, 0.06, 0.06]} /></>,
  anchor: () => <Box p={[0, 0.06, 0]} s={[1.0, 0.1, 0.1]} m="iron" />,
  lifebuoy: () => <><Box p={[0, 0.86, 0]} s={[0.1, 1.72, 0.1]} m="white" /><Box p={[0, 1.25, 0.065]} s={[0.78, 0.78, 0.03]} m="white" /></>,
  sandcastle: () => <><mesh position={[0, 0.05, 0]} material={M.sand()}><cylinderGeometry args={[0.5, 0.62, 0.1, 16]} /></mesh>
    <mesh position={[0, 0.2, 0]} material={M.sand()}><cylinderGeometry args={[0.18, 0.21, 0.2, 12]} /></mesh></>,
  hamper: () => <Box p={[-0.2, 0.16, -0.1]} s={[0.5, 0.3, 0.3]} r={[0, 0.3, 0]} />,
  oars: () => null,
};
const LIB_BOX: Record<string, V3> = {handcart: [1.2, 0.6, 0.7]};
const MESHY_KEY: Record<string, (hue: number) => string> = {
  rowing_boat: (h) => 'boat' + Math.max(0, [0, 100, 200, 300].indexOf(h)), beach_chairs: (h) => 'chairs' + Math.max(0, [0, 140, 230].indexOf(h)),
  bathing_hut: (h) => 'hut' + Math.max(0, [0, 45, 150, 210, 290].indexOf(h))};

/** the stall and every piece of shore23.json (lines such as the tide mark and the bunting hide nobody: left out) */
export const ShoreSolids: React.FC = () => (<>
  <BoothSolid />
  {(SHORE.items as Item[]).filter((it) => it.x !== undefined && it.z !== undefined).map((it) => {
    const p: V3 = [it.x!, groundY(it.z!) + (it.y ?? 0), it.z!], rotY = it.yaw ?? 0;
    if (it.kind === 'meshy') return <Meshy key={it.id} k={MESHY_KEY[it.model!](it.hue ?? 0)} p={p} rotY={rotY} rot={it.tilt} sh={false} />;
    if (it.kind === 'lib') return LIB_BOX[it.name!]
      ? <group key={it.id} position={p} rotation={[0, rotY, 0]}><Box p={[0, LIB_BOX[it.name!][1] / 2 + 0.2, 0]} s={LIB_BOX[it.name!]} /></group>
      : <BlendModel key={it.id} name={it.name!} p={p} rotY={rotY} s={it.s ?? 1} />;
    const solid = SOLID[it.kind];
    return solid ? <group key={it.id} position={p} rotation={[0, rotY, 0]} scale={it.s ?? 1} userData={{inkOff: true}}>{solid(it)}</group> : null;
  })}
</>);
