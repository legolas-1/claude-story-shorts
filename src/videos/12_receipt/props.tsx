// Story props for "The Sign That Turned Shoppers Into Spies": the brass cash register (drawer that slides out with the
// cash in it, pop-up flags, crank, a receipt strip that curls out, the taped sign), the dollar bill, guard caps,
// snore Zs, the round convex mirror, the owner's chalkboard, the soda crate and the guard's stool.
// Flat toon materials; the engine's ink pass draws the outlines.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lookToon} from '../../engine/look/look';
import {cl, type V3} from '../../engine/core/clock';
import {receiptSign, bill, flag, snoreZ, mirrorFace, boardCanvas, deskPage} from './textures';
import {REG, DRAWER_OUT, MIRROR, MIRROR_R, BOARD, BOARD_W, BOARD_H, DESK_CAL} from './layout';

const BOX = new THREE.BoxGeometry(1, 1, 1);
const PLANE = new THREE.PlaneGeometry(1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 20);
const CAP = new THREE.CylinderGeometry(1.18, 1, 1, 22);   // police cap crown: wider at the top
const BALL = new THREE.SphereGeometry(1, 16, 10);
const DISC = new THREE.CircleGeometry(1, 40);
const RING = new THREE.TorusGeometry(1, 0.08, 10, 40);
const VISOR = new THREE.CylinderGeometry(1, 1, 1, 22, 1, false, -Math.PI / 2, Math.PI);   // half disc

export function useStoryMats() {
  return useMemo(() => {
    const t = (o: THREE.MeshToonMaterialParameters) => lookToon(o, 0.6);   // LOOK v8: props get a toon glint
    const cut = (map: THREE.Texture) => lookToon({map, alphaTest: 0.5, side: THREE.DoubleSide});
    const flat = (map: THREE.Texture, emissive = '#000000') => lookToon({map, emissive, side: THREE.DoubleSide});
    const board = boardCanvas();
    return {
      sign: flat(receiptSign()), bill: flat(bill()), noSale: flat(flag('NO SALE')), amount: flat(flag('$ 1.00', '#2a1d18')), z: cut(snoreZ()),
      mirror: lookToon({map: mirrorFace(), emissive: '#3a4248'}), board: lookToon({map: board.tex, emissive: '#18241e'}), drawBoard: board.draw,
      brass: t({color: '#c9a24a'}), brassD: t({color: '#8a6a2a'}), keyW: t({color: '#f3ecd6'}), keyR: t({color: '#c8302a'}), glass: t({color: '#2a2e36'}),
      tray: t({color: '#3a2a22'}), green: t({color: '#7aa86a'}), greenD: t({color: '#4f7a4a'}), coin: t({color: '#d9c27a'}), paper: t({color: '#fbf4e2'}),
      tape: t({color: '#e9dcb0'}), chrome: t({color: '#c9ccd4'}), wood: t({color: '#a86f3e'}), woodD: t({color: '#6e3b22'}), frame: t({color: '#7a4a2a'}),
      pages: [['MONDAY', 21], ['TUESDAY', 22], ['WEDNESDAY', 23], ['THURSDAY', 24], ['FRIDAY', 25]].map(([d, n]) => flat(deskPage(d as string, n as number))),
      navy: t({color: '#26324e'}), navyD: t({color: '#1a2238'}), gold: t({color: '#e2b84a'}), crate: t({color: '#c0503a'}), bottle: t({color: '#3f7a4a'}),
    };
  }, []);
}
export type StoryMats = ReturnType<typeof useStoryMats>;

type BP = {m: THREE.Material | THREE.Material[]; p: V3; s: V3; r?: V3; g?: THREE.BufferGeometry; sh?: boolean};
export const B: React.FC<BP> = ({m, p, s, r, g = BOX, sh = true}) =>
  <mesh geometry={g} material={m} position={p} scale={s} rotation={r} castShadow={sh} receiveShadow />;
const yawTo = (p: V3, cam: THREE.Vector3) => Math.atan2(cam.x - p[0], cam.z - p[2]);

/** the cash in the drawer: four bill stacks and a coin tray; cash 0..1 normal (0.3 = short), > 1 stuffed and spilling */
const Cash: React.FC<{m: StoryMats; cash: number}> = ({m, cash}) => {
  const h = 0.006 + 0.03 * Math.min(cash, 1) + 0.03 * Math.max(0, cash - 1);
  return (<group position={[0, 0.03, 0.06]}>
    {[-0.16, -0.055, 0.055, 0.16].map((x, i) => <group key={x}>
      <B m={m.greenD} p={[x, h / 2, 0.02]} s={[0.095, h, 0.13]} />
      <B m={m.bill} g={PLANE} p={[x, h + 0.001, 0.02]} s={[0.095, 0.13, 1]} r={[-Math.PI / 2, 0, i % 2 ? 0.08 : -0.06]} sh={false} />
    </group>)}
    {[-0.15, -0.05, 0.05, 0.15].map((x) => <B key={x} m={m.coin} g={CYL} p={[x, 0.008, -0.1]} s={[0.035, 0.016, 0.035]} />)}
    {cash > 1.4 && [[-0.11, 0.3], [0.1, -0.4], [0.0, 0.9]].map(([x, a], i) =>   // loose bills on top of a stuffed drawer
      <B key={i} m={m.bill} g={PLANE} p={[x, h + 0.012 + i * 0.006, 0.0]} s={[0.15, 0.065, 1]} r={[-Math.PI / 2 + 0.15, 0, a]} sh={false} />)}
  </group>);
};

/** the receipt strip curling out of the register's top: `len` 0..1 of its full length, rolled into a curl at the tip */
const Receipt: React.FC<{m: StoryMats; len: number}> = ({m, len}) => {
  const n = Math.round(cl(len) * 14);
  if (n === 0) return null;
  const seg = 0.035, out: React.ReactNode[] = [];
  let y = 0, z = 0, a = 0.15;
  for (let i = 0; i < n; i++) {
    const c = a; out.push(<B key={i} m={m.paper} p={[0, y + Math.cos(c) * seg / 2, z - Math.sin(c) * seg / 2]} s={[0.055, seg + 0.004, 0.004]} r={[-c, 0, 0]} sh={false} />);
    y += Math.cos(c) * seg; z -= Math.sin(c) * seg; a += 0.32;   // each segment bends further: the strip curls back over the register (never across the sign)
  }
  return <group position={[-0.12, 0.42, -0.04]}>{out}</group>;
};

export type RegisterP = {m: StoryMats; open: number; cash: number; flagK: number; flagKind: 'nosale' | 'amount'; receipt: number; signK: number; crank: number};
/** the brass cash register on the counter (open 0..1 slides the drawer out towards the customers) */
export const Register: React.FC<RegisterP> = ({m, open, cash, flagK, flagKind, receipt, signK, crank}) => (
  <group position={REG}>
    <B m={m.brassD} p={[0, 0.065, 0]} s={[0.52, 0.13, 0.44]} />
    <group position={[0, 0, open * DRAWER_OUT]}>
      <B m={m.tray} p={[0, 0.03, 0.0]} s={[0.47, 0.02, 0.4]} />
      {[-1, 1].map((sd) => <B key={sd} m={m.tray} p={[sd * 0.23, 0.06, 0]} s={[0.012, 0.07, 0.4]} />)}
      <Cash m={m} cash={cash} />
      <B m={m.brass} p={[0, 0.065, 0.215]} s={[0.5, 0.11, 0.025]} />
      <B m={m.brassD} p={[0, 0.07, 0.232]} s={[0.12, 0.025, 0.015]} />
    </group>
    <B m={m.brass} p={[0, 0.26, -0.07]} s={[0.44, 0.26, 0.28]} />
    <B m={m.brassD} p={[0, 0.2, 0.072]} s={[0.44, 0.03, 0.01]} sh={false} />
    <B m={m.brassD} p={[0, 0.405, -0.07]} s={[0.47, 0.03, 0.31]} />
    <B m={m.glass} p={[0, 0.465, -0.06]} s={[0.3, 0.1, 0.1]} />
    {flagK > 0.02 && <B m={flagKind === 'nosale' ? m.noSale : m.amount} g={PLANE} p={[0, 0.45 + 0.13 * flagK, -0.008]} s={[0.26, 0.095, 1]} sh={false} />}
    {<group position={[0, 0.17, 0.14]} rotation={[0.45, 0, 0]}>   {/* keys on a slanted bed in front of the panel (below the sign) */}
      <B m={m.brassD} p={[0, 0, 0]} s={[0.42, 0.035, 0.16]} />
      {[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => <B key={r * 5 + c} m={r === 0 && c === 4 ? m.keyR : m.keyW} g={CYL} p={[-0.16 + c * 0.08, 0.03, -0.05 + r * 0.05]} s={[0.018, 0.03, 0.018]} />))}
    </group>}
    <group position={[0.25, 0.25, -0.06]} rotation={[crank * 1.6, 0, 0]}>
      <B m={m.brassD} g={CYL} p={[0.02, 0, 0]} s={[0.025, 0.05, 0.025]} r={[0, 0, Math.PI / 2]} />
      <B m={m.brassD} p={[0.05, -0.06, 0]} s={[0.02, 0.13, 0.025]} />
      <B m={m.keyW} g={BALL} p={[0.07, -0.125, 0]} s={[0.025, 0.025, 0.025]} />
    </group>
    <Receipt m={m} len={receipt} />
    {signK > 0.01 && <group position={[0, 0.31, 0.078]} rotation={[0, 0, 0.02]} scale={0.6 + 0.4 * signK}>   {/* flat on the front panel (x +-0.22, y 0.13-0.39): an opaque inked card, nothing sticks out */}
      <B m={m.sign} g={PLANE} p={[0, 0, 0]} s={[0.4, 0.138, 1]} sh={false} />
      {signK > 0.6 && [[-0.18, 0.062, 0.55], [0.18, 0.062, -0.55]].map(([x, y, a], i) =>
        <B key={i} m={m.tape} p={[x, y, 0.003]} s={[0.07, 0.024, 0.003]} r={[0, 0, a]} sh={false} />)}
    </group>}
  </group>
);

/** a dollar bill at a world point, facing the camera */
/** the dollar in a hand, 1.4x a real bill so it reads on "dollar" */
export const Bill: React.FC<{m: StoryMats; p: V3; cam: THREE.Vector3; k?: number; tilt?: number}> = ({m, p, cam, k = 1, tilt = 0}) =>
  k <= 0.01 ? null : <B m={m.bill} g={PLANE} p={p} s={[0.22 * k, 0.095 * k, 1]} r={[0, yawTo(p, cam), tilt]} sh={false} />;

/** a guard's peaked cap sitting on a head top (pop 0..1 drops it on with a little bounce), visor towards the camera */
export const GuardCap: React.FC<{m: StoryMats; top: V3; cam: THREE.Vector3; pop: number; s?: number}> = ({m, top, cam, pop, s = 1}) => {
  if (pop <= 0.01) return null;
  const drop = (1 - cl(pop * 1.4)) * 0.35, sq = pop < 0.85 ? 1 : 1 + 0.15 * Math.sin((pop - 0.85) / 0.15 * Math.PI);
  return (<group position={[top[0], top[1] - 0.03 + drop, top[2]]} rotation={[0, yawTo(top, cam), 0]} scale={[s * sq, s / sq, s * sq]}>
    <B m={m.navy} g={CAP} p={[0, 0.05, 0]} s={[0.11, 0.1, 0.11]} />
    <B m={m.navyD} g={CYL} p={[0, 0.012, 0]} s={[0.112, 0.03, 0.112]} />
    <B m={m.navyD} g={VISOR} p={[0, 0.0, 0.09]} s={[0.11, 0.012, 0.075]} r={[0.12, 0, 0]} />
    <B m={m.gold} p={[0, 0.06, 0.122]} s={[0.04, 0.045, 0.01]} sh={false} />
  </group>);
};

/** three snore Zs rising from a head and drifting right (looping), facing the camera */
export const Snore: React.FC<{m: StoryMats; top: V3; cam: THREE.Vector3; t: number}> = ({m, top, cam, t}) => (<group>
  {[0, 1, 2].map((i) => { const u = (t * 0.55 + i / 3) % 1, sc = 0.06 + 0.11 * u, p: V3 = [top[0] + 0.1 + u * 0.25, top[1] + 0.05 + u * 0.45, top[2]];
    return <B key={i} m={m.z} g={PLANE} p={p} s={[sc, sc, 1]} r={[0, yawTo(p, cam), 0.15]} sh={false} />; })}
</group>);

/** the round convex security mirror on a wall bracket, angled down at the counter */
export const Mirror: React.FC<{m: StoryMats}> = ({m}) => (
  <group position={MIRROR} rotation={[0, -Math.PI / 2, 0]}>
    <B m={m.chrome} p={[0, 0, 0.12]} s={[0.04, 0.04, 0.24]} />
    <group position={[0, 0, 0.26]} rotation={[0.32, 0.3, 0]}>
      <B m={m.mirror} g={DISC} p={[0, 0, 0.012]} s={[MIRROR_R, MIRROR_R, 1]} sh={false} />
      <B m={m.chrome} g={RING} p={[0, 0, 0.012]} s={[MIRROR_R, MIRROR_R, MIRROR_R * 1.3]} />
      <B m={m.navyD} g={CYL} p={[0, 0, -0.01]} s={[MIRROR_R * 0.97, 0.03, MIRROR_R * 0.97]} r={[Math.PI / 2, 0, 0]} />
    </group>
  </group>
);

/** the owner's chalkboard on the left wall (wood frame, chalk ledge) */
export const Chalkboard: React.FC<{m: StoryMats}> = ({m}) => (
  <group position={BOARD} rotation={[0, Math.PI / 2, 0]}>
    <B m={m.frame} p={[0, 0, 0.015]} s={[BOARD_W + 0.08, BOARD_H + 0.08, 0.03]} />
    <B m={m.board} g={PLANE} p={[0, 0, 0.032]} s={[BOARD_W - 0.02, BOARD_H - 0.02, 1]} sh={false} />
    <B m={m.frame} p={[0, -BOARD_H / 2 - 0.04, 0.06]} s={[BOARD_W, 0.03, 0.08]} />
    <B m={m.paper} p={[0.3, -BOARD_H / 2 - 0.015, 0.06]} s={[0.07, 0.02, 0.02]} />
  </group>
);

/** a red soda crate with bottle caps showing (seat top ~0.45) */
export const SodaCrate: React.FC<{m: StoryMats; p: V3}> = ({m, p}) => (<group position={p}>
  <B m={m.crate} p={[0, 0.2, 0]} s={[0.46, 0.4, 0.34]} />
  <B m={m.woodD} p={[0, 0.41, 0]} s={[0.48, 0.03, 0.36]} />
  {[-0.15, -0.05, 0.05, 0.15].map((x) => [-0.08, 0.08].map((z) => <B key={`${x}${z}`} m={m.bottle} g={CYL} p={[x, 0.37, z]} s={[0.025, 0.06, 0.025]} />))}
</group>);

/** the desk calendar on the counter: wood easel, today's page; `day` 0..4 = MON..FRI, a page flips up while day
 *  moves between two whole days (flip 0..1 of the page in between) */
export const DeskCalendar: React.FC<{m: StoryMats; day: number}> = ({m, day}) => {
  const d = Math.max(0, Math.min(4, day)), i = Math.floor(d), u = d - i, W = 0.13, H = 0.155;
  return (<group position={DESK_CAL} rotation={[0, 0.3, 0]}>
    <group rotation={[-0.22, 0, 0]}>
      <B m={m.woodD} p={[0, H / 2 + 0.02, -0.012]} s={[W + 0.03, H + 0.04, 0.02]} />
      <B m={m.pages[Math.min(4, u > 0.5 ? i + 1 : i)]} g={PLANE} p={[0, H / 2 + 0.02, 0.0]} s={[W, H, 1]} sh={false} />
      {u > 0.02 && u < 0.98 && <group position={[0, H + 0.02, 0.004]} rotation={[-Math.PI * u, 0, 0]}>   {/* the page flipping up over the top */}
        <B m={m.pages[i]} g={PLANE} p={[0, -H / 2, 0]} s={[W, H, 1]} sh={false} />
      </group>}
      <B m={m.chrome} g={CYL} p={[0, H + 0.025, 0.0]} s={[0.006, W + 0.02, 0.006]} r={[0, 0, Math.PI / 2]} />
    </group>
    <B m={m.woodD} p={[0, 0.006, 0.02]} s={[W + 0.04, 0.012, 0.1]} />
  </group>);
};

/** a plain stool (seat top 0.47) */
export const Stool: React.FC<{m: StoryMats; p: V3}> = ({m, p}) => (<group position={[p[0], 0, p[2] - 0.05]}>
  <B m={m.woodD} p={[0, 0.45, 0]} s={[0.42, 0.04, 0.38]} />
  {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <B key={i} m={m.woodD} p={[a * 0.17, 0.22, b * 0.15]} s={[0.035, 0.44, 0.035]} />)}
</group>);
