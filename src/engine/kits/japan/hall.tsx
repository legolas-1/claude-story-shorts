// Japan kit (2026-12-09, first used by 16_nose_hair_lord): Edo-period (1600s) castle rooms, corridors and grounds in the
// room kit's manner (metres; ink lines come from the engine's ink pass; materials cached by key).
//   JapanRoom   a tatami hall or a plank corridor: sliding-door walls (gold pine fusuma / plain / shoji) under a lintel,
//               plaster above, dark posts, a coffered ceiling
//   Dais        the raised tatami platform a lord or the shogun kneels on;  Alcove  the tokonoma with a hanging scroll and a vase
//   Andon       a paper floor lamp that glows;  Byobu  a gold folding screen;  Cushion, Armrest, LowDesk, Tray
//   HandMirror, Tweezers, Koban (oval gold coin), OpenScroll (a document in two hands)
//   SignPost    a wooden notice board on a post under a little roof (texture = the story's sign)
//   CastleWall  a battered stone base, a white plaster wall, a tiled roof cap;  Turret  a two-roof tower;  Scaffold  bamboo poles
//   RiceBale, BaleStack, PineTree, StoneLantern, Ground (gravel / paddy / dirt), Backdrop (sky and far hills)
// A wall item's p is the point on the wall it hangs from and rotY turns it to face into the room; a floor item's p is the
// point on the floor under its centre (same as the room kit).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Piece, Glow, Sprite, toon, solid, shiny, lit, tiled, additive} from '../room/room';
import {planks, glow} from '../room/paint';
import {tatami, panel, plaster, coffer, stones, roofTiles, paddy, gravel, inkScroll, sky, docLines, ranma, type PanelStyle} from './paint';

type V3 = [number, number, number];
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 24);
const SPH = new THREE.SphereGeometry(1, 18, 12);
const PLANE = new THREE.PlaneGeometry(1, 1);
const PYR = new THREE.CylinderGeometry(0.0001, 1, 1, 4, 1);   // square pyramid (rotate y by PI/4 to square it to the walls)
const DARK = '#3e2c22', LACQUER = '#1e1a1c', GOLD = '#d8a640';

// ---------------------------------------------------------------- rooms
type WallP = {len: number; h: number; doorH: number; style: PanelStyle; plasterCol: string; wood: string};
/** one wall along local x (centre 0), its face towards +z: door panels under a lintel, plaster above, posts */
const Wall: React.FC<WallP> = ({len, h, doorH, style, plasterCol, wood}) => {
  const m = useMemo(() => ({
    doors: toon(`jdoor${style}${doorH}${len}`, {map: tiled(panel(style, doorH), len / 0.9, 1)}),
    up: toon(`jplas${plasterCol}${len}${h - doorH}`, {map: tiled(plaster(plasterCol), len, h - doorH)}),
    ranma: toon(`jranma${len}`, {map: tiled(ranma(0.2), len / 0.9, 1)}),
  }), [style, doorH, len, h, plasterCol]);
  const posts = Math.max(1, Math.round(len / 1.8)), w = solid(wood);
  return (<group>
    <Piece m={m.doors} p={[0, doorH / 2, -0.03]} s={[len, doorH, 0.06]} />
    <Piece m={m.up} p={[0, doorH + (h - doorH) / 2, -0.05]} s={[len, h - doorH, 0.1]} />
    <Piece m={w} p={[0, doorH + 0.045, 0.02]} s={[len, 0.09, 0.08]} />
    <Piece m={m.ranma} g={PLANE} p={[0, doorH + 0.19, 0.003]} s={[len, 0.2, 1]} sh={false} />
    <Piece m={w} p={[0, doorH + 0.32, 0.015]} s={[len, 0.07, 0.06]} />
    <Piece m={w} p={[0, 0.02, 0.0]} s={[len, 0.04, 0.08]} sh={false} />
    {Array.from({length: posts + 1}, (_, i) => <Piece key={i} m={w} p={[-len / 2 + (i * len) / posts, h / 2, 0.02]} s={[0.12, h, 0.1]} />)}
  </group>);
};
export type JapanRoomP = {
  x: number; back: number; w: number; d: number; h?: number;   // centre x, z of the back wall face, inner width, side wall depth
  floor?: 'tatami' | 'boards'; back_?: PanelStyle; sides?: PanelStyle | [PanelStyle, PanelStyle];
  doorH?: number; plasterCol?: string; wood?: string; ceiling?: boolean;
};
/** a tatami hall (floor 'tatami') or a castle corridor (floor 'boards', narrow w) opening towards +z */
export const JapanRoom: React.FC<JapanRoomP> = ({x, back, w, d, h = 2.9, floor = 'tatami', back_ = 'pine', sides = 'shoji', doorH = 1.8, plasterCol = '#f1e8d4', wood = DARK, ceiling = true}) => {
  const depth = d + 8, [sl, sr] = Array.isArray(sides) ? sides : [sides, sides];
  const m = useMemo(() => ({
    floor: floor === 'tatami' ? toon(`jtat${w}${depth}`, {map: tiled(tatami(), (w + 2) / 2.7, depth / 1.8)}) : toon(`jbrd${w}${depth}`, {map: tiled(planks('#b88a58', {n: 8}), (w + 2) / 2, depth / 2)}),
    ceil: toon(`jcof${w}${d}`, {map: tiled(coffer(), (w + 0.2) / 0.9, d / 0.9)}),
  }), [floor, w, d, depth]);
  const wp = {h, doorH, plasterCol, wood};
  return (<group>
    <Piece m={m.floor} p={[x, -0.05, back + depth / 2 - 0.5]} s={[w + 2, 0.1, depth]} sh={false} />
    <group position={[x, 0, back]}><Wall len={w} style={back_} {...wp} /></group>
    <group position={[x - w / 2, 0, back + d / 2]} rotation={[0, Math.PI / 2, 0]}><Wall len={d} style={sl} {...wp} /></group>
    <group position={[x + w / 2, 0, back + d / 2]} rotation={[0, -Math.PI / 2, 0]}><Wall len={d} style={sr} {...wp} /></group>
    {ceiling && <Piece m={m.ceil} p={[x, h + 0.05, back + d / 2]} s={[w + 0.2, 0.1, d]} sh={false} />}
  </group>);
};
/** the raised tatami platform (jodan) for the lord or the shogun: lacquer sides, gold corner fittings, tatami top */
export const Dais: React.FC<{p: V3; w: number; d: number; h?: number}> = ({p, w, d, h = 0.18}) => {
  const top = useMemo(() => toon(`jdais${w}${d}`, {map: tiled(tatami(), w / 2.7, d / 1.8)}), [w, d]);
  return (<group position={p}>
    <Piece m={shiny(LACQUER)} p={[0, (h - 0.02) / 2, 0]} s={[w + 0.04, h - 0.02, d + 0.04]} />
    <Piece m={top} p={[0, h - 0.01, 0]} s={[w, 0.02, d]} sh={false} />
    {[-1, 1].map((sx) => <Piece key={sx} m={shiny(GOLD)} p={[sx * (w / 2 + 0.005), h * 0.55, d / 2 + 0.025]} s={[0.07, h * 0.5, 0.01]} />)}
  </group>);
};
/** the tokonoma alcove against a wall: two posts (one natural log), a raised board, a lintel, a hanging scroll and a vase */
export const Alcove: React.FC<{p: V3; rotY?: number; w?: number; h?: number; vase?: boolean}> = ({p, rotY = 0, w = 1.5, h = 2.1, vase = true}) => {
  const scroll = useMemo(() => toon('jscroll', {map: inkScroll()}), []);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={solid('#a8784a')} g={CYL} p={[-w / 2, h / 2, 0.06]} s={[0.065, h, 0.065]} />
    <Piece m={solid(DARK)} p={[w / 2, h / 2, 0.06]} s={[0.11, h, 0.11]} />
    <Piece m={solid(DARK)} p={[0, h - 0.05, 0.06]} s={[w, 0.1, 0.08]} />
    <Piece m={shiny('#6a3a22')} p={[0, 0.06, 0.28]} s={[w - 0.1, 0.12, 0.5]} />
    <Piece m={scroll} g={PLANE} p={[0, 1.25, 0.012]} s={[0.5, 1.3, 1]} sh={false} />
    <Piece m={solid('#3a2a20')} g={CYL} p={[0, 1.91, 0.02]} s={[0.012, 0.6, 0.012]} r={[0, 0, Math.PI / 2]} />
    {vase && <group position={[w * 0.28, 0.12, 0.3]}>
      <Piece m={shiny('#2f5a6a')} g={SPH} p={[0, 0.12, 0]} s={[0.09, 0.13, 0.09]} />
      <Piece m={solid('#5a3a22')} g={CYL} p={[0.04, 0.38, 0]} s={[0.008, 0.36, 0.008]} r={[0, 0, -0.35]} />
      <Piece m={solid('#d85a6a')} g={SPH} p={[0.1, 0.55, 0]} s={[0.05, 0.04, 0.05]} />
    </group>}
  </group>);
};

// ---------------------------------------------------------------- furniture
/** a paper floor lamp on four legs; the paper glows (no light of its own: pair it with the shot's practical light) */
export const Andon: React.FC<{p: V3; h?: number; col?: string}> = ({p, h = 0.78, col = '#ffd890'}) => (
  <group position={p}>
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <Piece key={i} m={solid(DARK)} p={[a * 0.13, h / 2, b * 0.13]} s={[0.025, h, 0.025]} />)}
    <Piece m={lit('#fff3d6', '#f0b860')} p={[0, h * 0.62, 0]} s={[0.24, h * 0.5, 0.24]} />
    <Piece m={solid(DARK)} p={[0, h + 0.01, 0]} s={[0.3, 0.025, 0.3]} />
    <Sprite p={[0, h * 0.62, 0]} size={0.9} col={col} opacity={0.5} />
  </group>
);
/** a gold folding screen standing in a zigzag (panels x pw wide, h tall) */
export const Byobu: React.FC<{p: V3; rotY?: number; panels?: number; pw?: number; h?: number; style?: PanelStyle}> = ({p, rotY = 0, panels = 6, pw = 0.5, h = 1.5, style = 'pine'}) => {
  const face = useMemo(() => toon(`jbyobu${style}${h}`, {map: tiled(panel(style, h, false), pw / 0.9, 1)}), [style, h, pw]);
  const a = 0.35, step = pw * Math.cos(a);
  return (<group position={p} rotation={[0, rotY, 0]}>
    {Array.from({length: panels}, (_, i) => <Piece key={i} m={[solid(LACQUER), solid(LACQUER), solid(LACQUER), solid(LACQUER), face, solid(LACQUER)]}
      p={[(i - (panels - 1) / 2) * step, h / 2 + 0.02, (i % 2) * pw * Math.sin(a) * 0.5]} s={[pw, h, 0.025]} r={[0, i % 2 ? a : -a, 0]} />)}
  </group>);
};
/** a flat square floor cushion (zabuton) a kneeling person sits on */
export const Cushion: React.FC<{p: V3; col?: string}> = ({p, col = '#8a2a3a'}) => (
  <group position={p}><Piece m={solid(col)} p={[0, 0.035, 0]} s={[0.56, 0.07, 0.56]} /></group>
);
/** a low armrest (kyosoku) set beside a kneeling lord */
export const Armrest: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny(LACQUER)} p={[0, 0.27, 0]} s={[0.5, 0.04, 0.1]} />
    {[-1, 1].map((sx) => <Piece key={sx} m={shiny(LACQUER)} p={[sx * 0.2, 0.13, 0]} s={[0.04, 0.26, 0.16]} />)}
  </group>
);
/** a low lacquer writing desk (top at h) */
export const LowDesk: React.FC<{p: V3; rotY?: number; w?: number; d?: number; h?: number; col?: string}> = ({p, rotY = 0, w = 0.8, d = 0.38, h = 0.3, col = '#3a1e18'}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny(col)} p={[0, h - 0.02, 0]} s={[w, 0.04, d]} />
    {[-1, 1].map((sx) => <Piece key={sx} m={shiny(col)} p={[sx * (w / 2 - 0.05), (h - 0.04) / 2, 0]} s={[0.04, h - 0.04, d - 0.04]} />)}
  </group>
);
/** a red lacquer tray on short legs (top at 0.12); children sit on it at y = 0 of the given group */
export const Tray: React.FC<{p: V3; rotY?: number; w?: number; col?: string; children?: React.ReactNode}> = ({p, rotY = 0, w = 0.38, col = '#9b2a22', children}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny(col)} p={[0, 0.1, 0]} s={[w, 0.02, w]} />
    {[[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b], i) => <Piece key={i} m={shiny(col)} p={[a * (w / 2 - 0.006), 0.125, b * (w / 2 - 0.006)]} s={[a ? 0.012 : w, 0.03, b ? 0.012 : w]} />)}
    <Piece m={shiny(LACQUER)} p={[0, 0.045, 0]} s={[w * 0.7, 0.09, w * 0.7]} />
    <group position={[0, 0.11, 0]}>{children}</group>
  </group>
);

// ---------------------------------------------------------------- small story props
/** a round bronze hand mirror: face up on a tray (up) or held upright (face towards +z) */
export const HandMirror: React.FC<{p: V3; rotY?: number; up?: boolean; r?: number}> = ({p, rotY = 0, up = true, r = 0.085}) => (
  <group position={p} rotation={up ? [-Math.PI / 2, 0, rotY] : [0, rotY, 0]}>
    <Piece m={shiny('#8a6a3a')} g={CYL} p={[0, r, 0]} s={[r, 0.014, r]} r={[Math.PI / 2, 0, 0]} />
    <Piece m={lit('#cfe0e6', '#4a5a66')} g={CYL} p={[0, r, 0.008]} s={[r * 0.86, 0.004, r * 0.86]} r={[Math.PI / 2, 0, 0]} sh={false} />
    <Piece m={solid('#5a3a22')} p={[0, -0.05, 0]} s={[0.024, 0.11, 0.016]} />
  </group>
);
/** metal tweezers lying flat (tips towards +x) */
export const Tweezers: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {[-1, 1].map((s) => <Piece key={s} m={shiny('#b8bcc4')} p={[0, 0.004, s * 0.006]} s={[0.11, 0.004, 0.006]} r={[0, s * 0.06, 0]} />)}
  </group>
);
/** an oval gold coin (koban), lying flat or (stand) upright facing +z */
export const Koban: React.FC<{p: V3; rotY?: number; stand?: boolean; s?: number}> = ({p, rotY = 0, stand = false, s = 1}) => (
  <group position={p} rotation={stand ? [Math.PI / 2, 0, rotY] : [0, rotY, 0]} scale={s}>
    <Piece m={shiny(GOLD)} g={CYL} p={[0, 0.003, 0]} s={[0.036, 0.006, 0.058]} />
    {[-1, 0, 1].map((k) => <Piece key={k} m={solid('#b07a28')} p={[0, 0.0065, k * 0.022]} s={[0.05, 0.001, 0.004]} sh={false} />)}
  </group>
);
/** an unrolled document held open between two rollers (face towards +z, centre at p); open = 0..1 unrolls it sideways */
export const OpenScroll: React.FC<{p: V3; rotY?: number; w?: number; h?: number; open?: number}> = ({p, rotY = 0, w = 0.56, h = 0.3, open = 1}) => {
  const doc = useMemo(() => toon('jdoc', {map: docLines()}), []), ow = Math.max(0.02, w * open);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={doc} g={PLANE} p={[0, 0, 0]} s={[ow, h, 1]} sh={false} />
    {[-1, 1].map((sx) => <Piece key={sx} m={solid('#5a3a22')} g={CYL} p={[sx * ow / 2, 0, 0.01]} s={[0.014, h + 0.06, 0.014]} />)}
  </group>);
};
/** a wooden notice board on a post under a little gable roof; tex is the story's sign (w x h metres, match its aspect) */
export const SignPost: React.FC<{p: V3; rotY?: number; tex: THREE.Texture; w?: number; h?: number; top?: number}> = ({p, rotY = 0, tex, w = 0.62, h = 0.44, top = 1.75}) => {
  const face = useMemo(() => toon('jsign' + tex.uuid, {map: tex}), [tex]), wood = solid('#7a5232');
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={wood} p={[0, (top - h) / 2, -0.03]} s={[0.09, top - h, 0.09]} />
    <Piece m={wood} p={[0, top - h / 2, -0.02]} s={[w + 0.06, h + 0.06, 0.04]} />
    <Piece m={face} g={PLANE} p={[0, top - h / 2, 0.002]} s={[w, h, 1]} sh={false} />
    {[-1, 1].map((sx) => <Piece key={sx} m={solid('#4a4e56')} p={[sx * (w / 2 + 0.06) / 2, top + 0.09, -0.02]} s={[(w + 0.2) / 2 / Math.cos(0.4), 0.025, 0.2]} r={[0, 0, -sx * 0.4]} />)}
  </group>);
};

// ---------------------------------------------------------------- castle and grounds
/** a castle wall seen from outside: battered stone base (baseH), white plaster wall with a dark lower band, a tiled roof cap.
 *  p = floor point at the centre of the stone base's front face; the wall runs along local x, facing +z */
export const CastleWall: React.FC<{p: V3; rotY?: number; w: number; baseH?: number; wallH?: number}> = ({p, rotY = 0, w, baseH = 2.4, wallH = 1.5}) => {
  const m = useMemo(() => ({
    stone: toon(`jstone${w}${baseH}`, {map: tiled(stones(), w / 1.5, baseH / 1.5)}),
    plas: toon(`jcw${w}${wallH}`, {map: tiled(plaster('#f4f1ea'), w, wallH)}),
    roof: toon(`jroof${w}`, {map: tiled(roofTiles(), w, 1)}),
  }), [w, baseH, wallH]);
  const lean = 0.14, top = baseH, back = -baseH * Math.tan(lean);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m.stone} p={[0, baseH / 2, back / 2 - 0.6]} s={[w, baseH / Math.cos(lean), 1.2]} r={[-lean, 0, 0]} />
    <Piece m={m.plas} p={[0, top + wallH / 2, back - 0.3]} s={[w, wallH, 0.3]} />
    <Piece m={solid('#2e2a2a')} p={[0, top + 0.25, back - 0.14]} s={[w, 0.5, 0.04]} />
    {[-1, 1].map((sz) => <Piece key={sz} m={m.roof} p={[0, top + wallH + 0.1, back - 0.3 + sz * 0.22]} s={[w + 0.3, 0.06, 0.52]} r={[sz * 0.42, 0, 0]} />)}
  </group>);
};
/** a castle tower: an optional stone base (base m), a plaster body and two tiled pyramid roofs (p = floor point under its centre) */
export const Turret: React.FC<{p: V3; w?: number; h?: number; base?: number}> = ({p, w = 4, h = 3, base = 0}) => {
  const m = useMemo(() => ({plas: toon(`jtur${w}${h}`, {map: tiled(plaster('#f4f1ea'), w, h)}), roof: toon('jtroof', {map: tiled(roofTiles(), 4, 2)}),
    stone: toon(`jturb${w}${base}`, {map: tiled(stones(), (w + 0.6) / 1.5, Math.max(base, 0.1) / 1.5)})}), [w, h, base]);
  return (<group position={p}>
    {base > 0 && <Piece m={m.stone} p={[0, base / 2, 0]} s={[w + 0.6, base, w + 0.6]} />}
    <group position={[0, base, 0]}>
    <Piece m={m.plas} p={[0, h / 2, 0]} s={[w, h, w]} />
    <Piece m={m.roof} g={PYR} p={[0, h + 0.35, 0]} s={[w * 0.95, 0.7, w * 0.95]} r={[0, Math.PI / 4, 0]} />
    <Piece m={m.plas} p={[0, h + 1.1, 0]} s={[w * 0.6, 1.2, w * 0.6]} />
    <Piece m={m.roof} g={PYR} p={[0, h + 2.1, 0]} s={[w * 0.62, 0.9, w * 0.62]} r={[0, Math.PI / 4, 0]} />
  </group></group>);
};
/** bamboo scaffolding against a wall (along local x, w wide, h tall), with two plank decks */
export const Scaffold: React.FC<{p: V3; rotY?: number; w: number; h: number}> = ({p, rotY = 0, w, h}) => {
  const pole = solid('#b89a52'), n = Math.max(2, Math.round(w / 0.9)), rows = Math.max(2, Math.round(h / 0.8));
  return (<group position={p} rotation={[0, rotY, 0]}>
    {Array.from({length: n + 1}, (_, i) => [0, 0.6].map((z) => <Piece key={`${i}${z}`} m={pole} g={CYL} p={[-w / 2 + (i * w) / n, h / 2, z]} s={[0.03, h, 0.03]} />))}
    {Array.from({length: rows}, (_, j) => [0, 0.6].map((z) => <Piece key={`h${j}${z}`} m={pole} g={CYL} p={[0, (j + 1) * (h / (rows + 0.3)), z]} s={[0.025, w, 0.025]} r={[0, 0, Math.PI / 2]} />))}
    {[0.42, 0.8].map((k) => <Piece key={k} m={solid('#9a7040')} p={[0, h * k, 0.3]} s={[w, 0.04, 0.5]} />)}
  </group>);
};
/** a straw rice bale (tawara) lying along local x, with three rope bands */
export const RiceBale: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => (
  <group position={[p[0], p[1] + 0.21, p[2]]} rotation={[0, rotY, 0]}>
    <Piece m={solid('#d8bc6a')} g={CYL} p={[0, 0, 0]} s={[0.21, 0.62, 0.21]} r={[0, 0, Math.PI / 2]} />
    {[-0.2, 0, 0.2].map((x) => <Piece key={x} m={solid('#8a6a32')} g={CYL} p={[x, 0, 0]} s={[0.216, 0.03, 0.216]} r={[0, 0, Math.PI / 2]} sh={false} />)}
    {[-1, 1].map((s) => <Piece key={s} m={solid('#b89a4a')} g={CYL} p={[s * 0.31, 0, 0]} s={[0.17, 0.02, 0.17]} r={[0, 0, Math.PI / 2]} sh={false} />)}
  </group>
);
/** a pyramid of rice bales: `base` bales on the bottom row, one fewer per row up to `rows` rows (count = how many show, for a growing stack) */
export const BaleStack: React.FC<{p: V3; rotY?: number; base?: number; rows?: number; count?: number}> = ({p, rotY = 0, base = 4, rows = 4, count = 999}) => {
  const out: V3[] = [];
  for (let r = 0; r < rows; r++) for (let i = 0; i < base - r; i++) out.push([0, r * 0.38, (i - (base - r - 1) / 2) * 0.44]);
  return (<group position={p} rotation={[0, rotY, 0]}>{out.slice(0, count).map((q, i) => <RiceBale key={i} p={q} />)}</group>);
};
/** a garden pine: a leaning trunk and flat green pads (s = scale; 1 = about 2.4 m) */
export const PineTree: React.FC<{p: V3; s?: number; rotY?: number}> = ({p, s = 1, rotY = 0}) => (
  <group position={p} scale={s} rotation={[0, rotY, 0]}>
    <Piece m={solid('#5a3a26')} g={CYL} p={[0.15, 0.9, 0]} s={[0.09, 1.9, 0.09]} r={[0, 0, -0.18]} />
    {[[0.35, 1.8, 0, 0.75], [-0.25, 1.45, 0.1, 0.55], [0.6, 1.3, -0.1, 0.45], [0.25, 2.25, 0, 0.5]].map(([x, y, z, r], i) =>
      <Piece key={i} m={solid('#3f6a3a')} g={SPH} p={[x, y, z]} s={[r, r * 0.32, r * 0.8]} />)}
  </group>
);
/** a stone garden lantern (toro) */
export const StoneLantern: React.FC<{p: V3}> = ({p}) => {
  const st = solid('#9a968c');
  return (<group position={p}>
    <Piece m={st} p={[0, 0.06, 0]} s={[0.36, 0.12, 0.36]} /><Piece m={st} g={CYL} p={[0, 0.4, 0]} s={[0.07, 0.56, 0.07]} />
    <Piece m={st} p={[0, 0.72, 0]} s={[0.34, 0.08, 0.34]} /><Piece m={lit('#f4e0b0', '#a07030')} p={[0, 0.88, 0]} s={[0.24, 0.24, 0.24]} />
    <Piece m={st} g={PYR} p={[0, 1.12, 0]} s={[0.36, 0.24, 0.36]} r={[0, Math.PI / 4, 0]} />
  </group>);
};
/** outdoor ground: raked gravel, a rice field (green or gold at harvest) or packed dirt; w x d metres centred at p */
export const Ground: React.FC<{p: V3; w: number; d: number; kind?: 'gravel' | 'paddy' | 'harvest' | 'dirt'}> = ({p, w, d, kind = 'gravel'}) => {
  const m = useMemo(() => kind === 'dirt' ? solid('#b89a72')
    : kind === 'gravel' ? toon(`jgrav${w}${d}`, {map: tiled(gravel(), w, d)})
    : toon(`jpad${kind}${w}${d}`, {map: tiled(paddy(kind === 'harvest' ? 'gold' : 'green'), w / 2, d / 2)}), [kind, w, d]);
  return <Piece m={m} p={[p[0], p[1] - 0.05, p[2]]} s={[w, 0.1, d]} sh={false} />;
};
/** a far sky with hills (outdoor backdrop): a big self-lit plane facing +z */
export const Backdrop: React.FC<{p: V3; rotY?: number; w?: number; h?: number}> = ({p, rotY = 0, w = 40, h = 20}) => {
  const m = useMemo(() => { const t = sky(); return toon('jbackdrop', {map: t, emissiveMap: t, emissive: '#c8c8c8'}); }, []);
  return <group position={p} rotation={[0, rotY, 0]}><Piece m={m} g={PLANE} p={[0, h / 2, 0]} s={[w, h, 1]} sh={false} /></group>;
};
/** a soft warm wash on a wall or floor (an andon's light): use beside Andon */
export const Wash: React.FC<{p: V3; r?: V3; s?: V3; col?: string; opacity?: number}> = ({p, r, s = [1.4, 1.4, 1], col = '#ffd890', opacity = 0.25}) =>
  <Glow m={additive('jwash' + col + opacity, glow(), col, opacity)} p={p} r={r} s={s} />;
