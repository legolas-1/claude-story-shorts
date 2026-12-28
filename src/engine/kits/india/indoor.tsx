// India kit, inside (2026-12-10): the offices, workshops and auction rooms of the chair trade, in the room kit's manner
// (metres, toon materials, the engine's ink pass draws the outlines), sized for the short-legged cast.
//   CeilingFan     an Indian office ceiling fan on a down-rod (spin = blade angle)
//   OfficeDesk     a government desk (top at DESK_H) with a green leather top and drawer pedestals; DeskFlag  the flag of
//                  India on a desk stand; DeskPhone  a beige push-button desk telephone
//   DrawingBoard   an architect's drafting table, the board tilted towards +z (texture = the drawing on it)
//   Workbench      a carpenter's bench (top at BENCH_H); CaneRoll  a coil of new cane; GluePot; Clamp  a red F-clamp
//   Rostrum        an auctioneer's wooden lectern (top at ROSTRUM_H); Plinth  a velvet stand for lots (top at h);
//   Chandelier     brass ring of candle bulbs hanging from the ceiling
//   held things    Axe, Gavel, Paddle (bidding paddle, texture = its number), Card (a flat card / letter facing the
//                  camera); each is drawn at a hand point
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Piece, Sprite, toon, solid, shiny, lit} from '../room/room';
import {tricolour} from './paint';
import {DESK_H, BENCH_H, ROSTRUM_H, AXE_LEN} from './sizes';
export {DESK_H, BENCH_H, ROSTRUM_H, AXE_LEN};

type V3 = [number, number, number];
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 20);
const PLANE = new THREE.PlaneGeometry(1, 1);
const RING = new THREE.TorusGeometry(1, 0.22, 10, 32);
const GX: V3 = [0, 0, Math.PI / 2];
const GZ: V3 = [Math.PI / 2, 0, 0];
const yawTo = (p: V3, cam: THREE.Vector3) => Math.atan2(cam.x - p[0], cam.z - p[2]);

/** an office ceiling fan: down-rod from the ceiling (top) to the motor at p, three blades */
export const CeilingFan: React.FC<{p: V3; top: number; spin?: number; col?: string}> = ({p, top, spin = 0, col = '#e8e2d2'}) => {
  const m = useMemo(() => ({body: shiny(col), blade: solid('#d8d0bc')}), [col]);
  return (<group position={p}>
    <Piece m={m.body} g={CYL} p={[0, (top - p[1]) / 2, 0]} s={[0.02, top - p[1], 0.02]} />
    <Piece m={m.body} g={CYL} p={[0, 0, 0]} s={[0.12, 0.1, 0.12]} />
    <group rotation={[0, spin, 0]}>
      {[0, 1, 2].map((i) => <Piece key={i} m={m.blade} g={BOX} p={[Math.cos(i * 2.094) * 0.42, -0.02, Math.sin(i * 2.094) * 0.42]} s={[0.62, 0.012, 0.11]} r={[0.08, -i * 2.094, 0]} />)}
    </group>
  </group>);
};

/** a government desk w x d, top at DESK_H, the sitter on its -z side; pedestals with drawers face the room (+z) */
export const OfficeDesk: React.FC<{p: V3; rotY?: number; w?: number; d?: number; top?: string}> = ({p, rotY = 0, w = 1.5, d = 0.75, top = '#3f6a4a'}) => {
  // top: the leather inlay; default green, a room's own tone where green would add a colour field (big colour fields, kit-docs 20)
  const m = useMemo(() => ({wood: shiny('#7a4a2a'), dark: solid('#4e2e1a'), top: solid(top), brass: shiny('#c9a24a')}), [top]);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m.wood} g={BOX} p={[0, DESK_H - 0.03, 0]} s={[w, 0.06, d]} />
    <Piece m={m.top} g={BOX} p={[0, DESK_H + 0.003, 0]} s={[w - 0.16, 0.01, d - 0.14]} sh={false} />
    {[-1, 1].map((sd) => <group key={sd}>
      <Piece m={m.wood} g={BOX} p={[sd * (w / 2 - 0.22), (DESK_H - 0.06) / 2, 0]} s={[0.42, DESK_H - 0.06, d - 0.04]} />
      {[0.18, 0.4, 0.58].map((y) => <group key={y}>
        <Piece m={m.dark} g={BOX} p={[sd * (w / 2 - 0.22), y, d / 2 - 0.015]} s={[0.36, 0.16, 0.01]} sh={false} />
        <Piece m={m.brass} g={BOX} p={[sd * (w / 2 - 0.22), y, d / 2 - 0.005]} s={[0.08, 0.02, 0.02]} sh={false} />
      </group>)}
    </group>)}
    <Piece m={m.wood} g={BOX} p={[0, DESK_H * 0.6, d / 2 - 0.05]} s={[w - 0.84, DESK_H * 0.5, 0.03]} />
  </group>);
};

/** the flag of India on a small chrome desk stand (pole height 0.42) */
export const DeskFlag: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => {
  const m = useMemo(() => ({pole: shiny('#c9ccd4'), flag: toon('india-flagmat', {map: tricolour(), side: THREE.DoubleSide})}), []);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m.pole} g={CYL} p={[0, 0.01, 0]} s={[0.06, 0.02, 0.06]} />
    <Piece m={m.pole} g={CYL} p={[0, 0.22, 0]} s={[0.006, 0.42, 0.006]} />
    <Piece m={m.flag} g={PLANE} p={[0.12, 0.34, 0]} s={[0.24, 0.16, 1]} sh={false} />
  </group>);
};

/** a beige push-button desk telephone with its handset on top */
export const DeskPhone: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => {
  const m = useMemo(() => ({body: shiny('#e2d8c0'), dark: solid('#5a5650'), key: solid('#f4efe2')}), []);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m.body} g={BOX} p={[0, 0.035, 0]} s={[0.2, 0.07, 0.22]} r={[0.12, 0, 0]} />
    <Piece m={m.body} g={BOX} p={[0, 0.09, -0.02]} s={[0.22, 0.04, 0.06]} />
    {[-1, 1].map((sd) => <Piece key={sd} m={m.body} g={BOX} p={[sd * 0.09, 0.09, -0.02]} s={[0.05, 0.06, 0.07]} />)}
    {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <Piece key={r * 3 + c} m={m.key} g={BOX} p={[-0.045 + c * 0.045, 0.075 + r * 0.004, 0.06 - r * 0.035]} s={[0.03, 0.01, 0.025]} sh={false} />))}
    <Piece m={m.dark} g={CYL} p={[0.12, 0.03, 0.05]} s={[0.006, 0.12, 0.006]} r={[0.4, 0, 1.2]} sh={false} />
  </group>);
};

/** an architect's drafting table: an iron stand and a board (w x h) tilted towards +z, its centre at y; tex = drawing */
export const DrawingBoard: React.FC<{p: V3; rotY?: number; w?: number; h?: number; y?: number; tex: THREE.Texture}> = ({p, rotY = 0, w = 1.0, h = 0.7, y = 0.85, tex}) => {
  const m = useMemo(() => ({stand: shiny('#3a3e46'), board: solid('#d8c8a0'), paper: toon('india-dwg' + tex.uuid, {map: tex}), ruler: shiny('#2f6a9a')}), [tex]);
  const tilt = -0.95;   // board leans back ~35 deg from upright (faces up and towards +z)
  return (<group position={p} rotation={[0, rotY, 0]}>
    {[-1, 1].map((sd) => <group key={sd}>
      <Piece m={m.stand} g={BOX} p={[sd * (w / 2 - 0.08), (y - 0.1) / 2, -0.05]} s={[0.04, y - 0.1, 0.04]} />
      <Piece m={m.stand} g={BOX} p={[sd * (w / 2 - 0.08), 0.02, -0.05]} s={[0.05, 0.04, 0.55]} />
    </group>)}
    <group position={[0, y, 0]} rotation={[tilt, 0, 0]}>
      <Piece m={m.board} g={BOX} p={[0, 0, -0.015]} s={[w, h, 0.03]} />
      <Piece m={m.paper} g={PLANE} p={[0, 0, 0.002]} s={[w - 0.1, h - 0.1, 1]} sh={false} />
      <Piece m={m.ruler} g={BOX} p={[0, -h / 2 + 0.12, 0.01]} s={[w - 0.04, 0.03, 0.012]} />
    </group>
  </group>);
};

/** a carpenter's workbench w x d, top at BENCH_H, a shelf of tools underneath */
export const Workbench: React.FC<{p: V3; rotY?: number; w?: number; d?: number}> = ({p, rotY = 0, w = 1.6, d = 0.7}) => {
  const m = useMemo(() => ({top: shiny('#b8844a'), leg: solid('#6e4626'), tool: shiny('#8a8e96')}), []);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m.top} g={BOX} p={[0, BENCH_H - 0.04, 0]} s={[w, 0.08, d]} />
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <Piece key={i} m={m.leg} g={BOX} p={[a * (w / 2 - 0.06), (BENCH_H - 0.08) / 2, b * (d / 2 - 0.06)]} s={[0.07, BENCH_H - 0.08, 0.07]} />)}
    <Piece m={m.leg} g={BOX} p={[0, 0.14, 0]} s={[w - 0.1, 0.03, d - 0.1]} />
    <Piece m={m.tool} g={BOX} p={[-0.3, 0.17, 0.05]} s={[0.3, 0.05, 0.12]} />
  </group>);
};

/** a coil of new cane (r = coil radius), lying flat */
export const CaneRoll: React.FC<{p: V3; r?: number}> = ({p, r = 0.16}) => {
  const m = useMemo(() => shiny('#e2bc70'), []);
  return (<group position={p}>
    {[0, 1, 2].map((i) => <mesh key={i} geometry={RING} material={m} position={[0, 0.03 + i * 0.045, 0]} rotation={[Math.PI / 2, 0, i * 0.7]} scale={[r - i * 0.012, r - i * 0.012, r * 0.7]} castShadow receiveShadow />)}
  </group>);
};

/** a glue tin with a brush standing in it */
export const GluePot: React.FC<{p: V3}> = ({p}) => {
  const m = useMemo(() => ({tin: shiny('#c9ccd4'), label: solid('#c8302a'), brush: solid('#a8743e'), glue: solid('#e8d8a8')}), []);
  return (<group position={p}>
    <Piece m={m.tin} g={CYL} p={[0, 0.06, 0]} s={[0.06, 0.12, 0.06]} />
    <Piece m={m.label} g={CYL} p={[0, 0.06, 0]} s={[0.062, 0.05, 0.062]} sh={false} />
    <Piece m={m.glue} g={CYL} p={[0, 0.121, 0]} s={[0.055, 0.004, 0.055]} sh={false} />
    <Piece m={m.brush} g={BOX} p={[0.015, 0.16, 0]} s={[0.018, 0.2, 0.012]} r={[0, 0, -0.25]} />
  </group>);
};

/** a red F-clamp gripping something `gap` m thick at p (bar along y, jaws along x, screw handle on the -x side) */
export const Clamp: React.FC<{p: V3; rotY?: number; gap?: number}> = ({p, rotY = 0, gap = 0.05}) => {
  const m = useMemo(() => ({bar: shiny('#9aa0a8'), jaw: shiny('#c8302a'), handle: solid('#d8a43a')}), []);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m.bar} g={BOX} p={[gap / 2 + 0.03, 0, 0]} s={[0.015, 0.26, 0.03]} />
    <Piece m={m.jaw} g={BOX} p={[0.0, 0.11, 0]} s={[gap + 0.08, 0.035, 0.04]} />
    <Piece m={m.jaw} g={BOX} p={[0.0, -0.11, 0]} s={[gap + 0.08, 0.035, 0.04]} />
    <Piece m={m.handle} g={CYL} p={[-gap / 2 - 0.06, -0.11, 0]} s={[0.018, 0.1, 0.018]} r={GX} />
  </group>);
};

/** an auctioneer's lectern: panelled wooden front, a slanted top (ROSTRUM_H at the front), brass plate */
export const Rostrum: React.FC<{p: V3; rotY?: number; w?: number}> = ({p, rotY = 0, w = 0.7}) => {
  const m = useMemo(() => ({wood: shiny('#6e3b22'), panel: solid('#8a5030'), brass: shiny('#d8b04a')}), []);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m.wood} g={BOX} p={[0, ROSTRUM_H / 2, 0]} s={[w, ROSTRUM_H, 0.45]} />
    <Piece m={m.panel} g={BOX} p={[0, ROSTRUM_H * 0.45, 0.228]} s={[w - 0.14, ROSTRUM_H * 0.6, 0.01]} sh={false} />
    <Piece m={m.wood} g={BOX} p={[0, ROSTRUM_H + 0.02, -0.02]} s={[w + 0.06, 0.04, 0.52]} r={[0.18, 0, 0]} />
    <Piece m={m.brass} g={BOX} p={[0, ROSTRUM_H * 0.82, 0.23]} s={[0.26, 0.07, 0.01]} sh={false} />
  </group>);
};

/** a lot stand: a low box covered in deep red velvet with a gold edge, top at h */
export const Plinth: React.FC<{p: V3; rotY?: number; w?: number; d?: number; h?: number}> = ({p, rotY = 0, w = 1.6, d = 0.8, h = 0.3}) => {
  const m = useMemo(() => ({velvet: toon('india-velvet', {color: '#7a1e24'}, 0.3), gold: shiny('#d8b04a')}), []);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m.velvet} g={BOX} p={[0, h / 2, 0]} s={[w, h, d]} />
    <Piece m={m.gold} g={BOX} p={[0, h - 0.015, d / 2 + 0.005]} s={[w + 0.01, 0.03, 0.01]} sh={false} />
    <Piece m={m.gold} g={BOX} p={[0, 0.02, d / 2 + 0.005]} s={[w + 0.01, 0.04, 0.01]} sh={false} />
  </group>);
};

/** a brass chandelier: a ring of candle bulbs hanging on a chain from the ceiling (top) to the ring at p */
export const Chandelier: React.FC<{p: V3; top: number; r?: number; n?: number}> = ({p, top, r = 0.4, n = 8}) => {
  const m = useMemo(() => ({brass: shiny('#c9a24a'), bulb: lit('#fff4d8', '#ffd890')}), []);
  return (<group position={p}>
    <Piece m={m.brass} g={CYL} p={[0, (top - p[1]) / 2, 0]} s={[0.012, top - p[1], 0.012]} />
    <mesh geometry={RING} material={m.brass} rotation={[Math.PI / 2, 0, 0]} scale={[r, r, r * 0.25]} castShadow />
    <Piece m={m.brass} g={CYL} p={[0, -0.05, 0]} s={[0.07, 0.18, 0.07]} />
    {Array.from({length: n}, (_, i) => { const a = i / n * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
      return <group key={i}>
        <Piece m={m.bulb} g={CYL} p={[x, 0.08, z]} s={[0.018, 0.1, 0.018]} sh={false} />
        <Sprite p={[x, 0.15, z]} size={0.22} col="#ffd890" opacity={0.55} />
      </group>; })}
  </group>);
};

// ---------------------------------------------------------------- things held in a hand
/** an axe held at a hand point: the handle runs along the group's +y from 0.15 m below the hand, the head at the top;
 *  swing = rotation about the facing axis (0 = upright, + = chopping forward and down); pitch = the top tipped back away
 *  from the camera (an axe resting on the shoulder lies back over it, its head behind the holder); twist = turn about
 *  the handle (+ turns the blade back away from the camera). Pass yaw = the holder's billboard yaw so the pose reads the
 *  same from every camera. Handle and blade directions: `axeAxes` in sizes.ts */
export const Axe: React.FC<{hand: V3; yaw?: number; swing?: number; pitch?: number; twist?: number}> = ({hand, yaw = 0, swing = 0, pitch = 0, twist = 0}) => {
  const m = useMemo(() => ({handle: shiny('#b8844a'), head: shiny('#6e727a'), edge: shiny('#d8dce2')}), []);
  return (<group position={hand} rotation={[0, yaw, 0]}><group rotation={[-pitch, 0, -swing]}><group rotation={[0, twist, 0]}>
    <Piece m={m.handle} g={CYL} p={[0, AXE_LEN / 2 - 0.15, 0]} s={[0.022, AXE_LEN, 0.022]} />
    <Piece m={m.head} g={BOX} p={[0.06, AXE_LEN - 0.2, 0]} s={[0.16, 0.08, 0.035]} />
    <Piece m={m.edge} g={BOX} p={[0.15, AXE_LEN - 0.2, 0]} s={[0.04, 0.14, 0.03]} />
  </group></group></group>);
};

/** an auctioneer's gavel held at a hand point: handle along the group's +y, the head across its top */
export const Gavel: React.FC<{hand: V3; yaw?: number; swing?: number}> = ({hand, yaw = 0, swing = 0}) => {
  const m = useMemo(() => ({wood: shiny('#6e3b22'), band: shiny('#d8b04a')}), []);
  return (<group position={hand} rotation={[0, yaw, 0]}><group rotation={[0, 0, -swing]}>
    <Piece m={m.wood} g={CYL} p={[0, 0.1, 0]} s={[0.014, 0.26, 0.014]} />
    <Piece m={m.wood} g={CYL} p={[0, 0.23, 0]} s={[0.04, 0.16, 0.04]} r={GX} />
    {[-1, 1].map((sd) => <Piece key={sd} m={m.band} g={CYL} p={[sd * 0.05, 0.23, 0]} s={[0.042, 0.015, 0.042]} r={GX} sh={false} />)}
  </group></group>);
};

/** a bidding paddle held up at a hand point, its face (texture = the number) turned to the camera */
export const Paddle: React.FC<{hand: V3; cam: THREE.Vector3; tex: THREE.Texture}> = ({hand, cam, tex}) => {
  const m = useMemo(() => ({face: toon('india-paddle' + tex.uuid, {map: tex, side: THREE.DoubleSide}), stick: shiny('#a8743e')}), [tex]);
  return (<group position={hand} rotation={[0, yawTo(hand, cam), 0]}>
    <Piece m={m.stick} g={BOX} p={[0, 0.1, 0]} s={[0.02, 0.24, 0.015]} />
    <Piece m={m.face} g={PLANE} p={[0, 0.3, 0.01]} s={[0.22, 0.2, 1]} sh={false} />
  </group>);
};

/** a flat card (letter, photo, tag) at a point, turned to the camera; k = 0..1 grows it in */
export const Card: React.FC<{p: V3; cam: THREE.Vector3; tex: THREE.Texture; w: number; h: number; k?: number; tilt?: number}> = ({p, cam, tex, w, h, k = 1, tilt = 0}) => {
  const m = useMemo(() => toon('india-card' + tex.uuid, {map: tex, side: THREE.DoubleSide}), [tex]);
  return k <= 0.01 ? null : <Piece m={m} g={PLANE} p={p} s={[w * k, h * k, 1]} r={[0, yawTo(p, cam), tilt]} sh={false} />;
};

export {GZ as INDIA_GZ};
