// Room kit (LOOK v7, 2026-12-07): interiors dressed the reference Shorts way - patterned plank floors, wallpaper over panelling,
// a low ceiling, and walls full of things (framed pictures, sconces with a warm wash, shelves of books, a clock, a window
// with curtains, a hanging bulb with a light beam). Painters live in ./paint.ts. All sizes in metres; a wall item's p is
// the point on the wall surface it hangs from, rotY turns it to face into the room (0 = faces +z).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lookToon, lookMetal} from '../../look/look';
import {NOINK} from '../../look/ink';
import {wallTex, planks, braidRug, borderRug, art, clockFace, glow, beam, folds, ceilTiles, type WallStyle, type Art} from './paint';

export type {WallStyle, Art} from './paint';
type V3 = [number, number, number];

const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 28);
const CONE = new THREE.ConeGeometry(1, 1, 20);
const SPH = new THREE.SphereGeometry(1, 20, 14);
const PLANE = new THREE.PlaneGeometry(1, 1);
const BEAM = new THREE.CylinderGeometry(0.03, 1, 1, 32, 1, true);   // open cone, narrow at the top

// materials are cached by key: the same colour / texture is one material for every room
const mats = new Map<string, THREE.Material>();
export const toon = (key: string, o: THREE.MeshToonMaterialParameters, gloss = 0) => { let m = mats.get(key); if (!m) { m = lookToon(o, gloss); mats.set(key, m); } return m; };
export const solid = (col: string) => toon('c' + col, {color: col});
/** METAL v13 (kit-docs 29 row 4): satin metal or paint (look.ts lookMetal); the old shiny toon when METAL13 is off */
export const metal = (key: string, o: THREE.MeshToonMaterialParameters, k = 0.5) => { let m = mats.get('m13' + key); if (!m) { m = lookMetal(o, k); mats.set('m13' + key, m); } return m; };
/** LOOK v8: small varnished / metal pieces (frames, sconces, clock rims, rods) get a toon glint */
export const shiny = (col: string) => toon('g' + col, {color: col}, 0.6);
export const lit = (col: string, glowCol: string) => toon(`e${col}${glowCol}`, {color: col, emissive: glowCol});
/** a texture copy with its own repeat (the painted canvas and its GPU upload are shared) */
export const tiled = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };
export const additive = (key: string, map: THREE.Texture, col: string, opacity: number) => {
  let m = mats.get(key); if (!m) { m = new THREE.MeshBasicMaterial({map, color: col, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide}); mats.set(key, m); }
  return m;
};

type BP = {m: THREE.Material | THREE.Material[]; p: V3; s: V3; r?: V3; g?: THREE.BufferGeometry; sh?: boolean};
/** a solid piece: casts and receives shadow, gets ink lines */
export const Piece: React.FC<BP> = ({m, p, s, r, g = BOX, sh = true}) => <mesh geometry={g} material={m} position={p} scale={s} rotation={r} castShadow={sh} receiveShadow />;
/** light that is not a solid: no ink, no shadow, no AO */
export const Glow: React.FC<{m: THREE.Material; p: V3; s: V3; r?: V3; g?: THREE.BufferGeometry}> = ({m, p, s, r, g = PLANE}) => <mesh geometry={g} material={m} position={p} scale={s} rotation={r} layers={NOINK} renderOrder={5} />;
export const Sprite: React.FC<{p: V3; size: number; col: string; opacity: number}> = ({p, size, col, opacity}) => {
  const m = useMemo(() => new THREE.SpriteMaterial({map: glow(), color: col, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false}), [col, opacity]);
  return <sprite material={m} position={p} scale={[size, size, 1]} layers={NOINK} renderOrder={6} />;
};

// ---------------------------------------------------------------- the shell
export type RoomProps = {
  x: number; back: number;      // room centre x; z of the back wall's inner face (the room opens towards +z)
  w: number; d: number;         // inner width; how far the side walls run towards +z
  h?: number;                   // wall height = ceiling (default 3.0)
  wall: WallStyle; floor: string; floorN?: number; ceiling?: string | null;
  tiles?: boolean;              // LOOK v9: ceiling of 0.6 m acoustic tiles in a T-bar grid (offices, studios)
};
/** floor (planks), back + side walls (wallpaper over panelling), ceiling */
export const RoomShell: React.FC<RoomProps> = ({x, back, w, d, h = 3.0, wall, floor, floorN = 12, ceiling = '#efe4cf', tiles = false}) => {
  const m = useMemo(() => {
    const wt = wallTex(wall, h), fl = planks(floor, {n: floorN}), depth = d + 8;
    return {
      back: toon(`wallB${JSON.stringify(wall)}${w}`, {map: tiled(wt, w + 0.2, 1)}),
      side: toon(`wallS${JSON.stringify(wall)}${d}`, {map: tiled(wt, d, 1)}),
      floor: toon(`floor${floor}${floorN}${w}`, {map: tiled(fl, (w + 2) / 2, depth / 2)}), depth,
      ceil: ceiling && tiles ? toon(`ceilT${ceiling}${w}${d}`, {map: tiled(ceilTiles(ceiling), (w + 0.2) / 0.6, d / 0.6)}) : ceiling ? solid(ceiling) : null,
    };
  }, [wall, floor, floorN, w, d, h, ceiling, tiles]);
  return (<group>
    <Piece m={m.floor} p={[x, -0.05, back + m.depth / 2 - 0.5]} s={[w + 2, 0.1, m.depth]} sh={false} />
    <Piece m={m.back} p={[x, h / 2, back - 0.05]} s={[w + 0.2, h, 0.1]} />
    {[-1, 1].map((sd) => <Piece key={sd} m={m.side} p={[x + sd * (w / 2 + 0.05), h / 2, back + d / 2]} s={[0.1, h, d]} />)}
    {m.ceil && <Piece m={m.ceil} p={[x, h + 0.05, back + d / 2]} s={[w + 0.2, 0.1, d]} sh={false} />}
  </group>);
};

// ---------------------------------------------------------------- floor things
/** braided round rug (cols = ring colours, outside in) or a bordered rectangular rug; rx / rz half sizes */
export const Rug: React.FC<{p: V3; rx: number; rz: number; kind?: 'braid' | 'border'; cols: string[]}> = ({p, rx, rz, kind = 'braid', cols}) => {
  const m = useMemo(() => toon(`rug${kind}${cols.join()}`, {map: kind === 'braid' ? braidRug(cols) : borderRug(cols[0], cols[1] ?? cols[0], cols[2] ?? cols[0])}), [kind, cols]);
  return kind === 'braid' ? <Piece m={m} g={CYL} p={[p[0], p[1] + 0.006, p[2]]} s={[rx, 0.012, rz]} sh={false} />
    : <Piece m={m} p={[p[0], p[1] + 0.006, p[2]]} s={[rx * 2, 0.012, rz * 2]} sh={false} />;
};

// ---------------------------------------------------------------- wall things
type WallItem = {p: V3; rotY?: number};
/** a framed picture: wood frame + painted canvas */
export const Frame: React.FC<WallItem & {w: number; h: number; art: Art; frame?: string}> = ({p, rotY = 0, w, h, art: kind, frame = '#5a3220'}) => {
  const b = Math.min(w, h) * 0.09;
  const pic = useMemo(() => toon(`art${kind}${(w - 2 * b) / (h - 2 * b)}`, {map: art(kind, +((w - 2 * b) / (h - 2 * b)).toFixed(2))}), [kind, w, h, b]);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny(frame)} p={[0, 0, 0.022]} s={[w, h, 0.044]} />
    <Piece m={pic} g={PLANE} p={[0, 0, 0.046]} s={[w - 2 * b, h - 2 * b, 1]} sh={false} />
  </group>);
};
/** a wall lamp: brass plate and arm, a glowing tulip shade, a soft warm wash on the wall above it */
export const Sconce: React.FC<WallItem & {col?: string; wash?: number}> = ({p, rotY = 0, col = '#ffd890', wash = 0.32}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny('#8a6a3a')} p={[0, 0, 0.012]} s={[0.09, 0.17, 0.024]} />
    <Piece m={shiny('#8a6a3a')} p={[0, -0.03, 0.08]} s={[0.022, 0.022, 0.13]} />
    <Piece m={lit('#fff0c8', '#e8a850')} g={CONE} p={[0, 0.04, 0.15]} s={[0.075, 0.13, 0.075]} r={[Math.PI, 0, 0]} sh={false} />
    <Glow m={additive('wash' + col + wash, glow(), col, wash)} p={[0, 0.16, 0.014]} s={[0.95, 1.25, 1]} />
    <Sprite p={[0, 0.03, 0.17]} size={0.42} col={col} opacity={0.55} />
  </group>
);
/** books on wall shelves: `rows` planks `gap` apart from p (the lowest plank) upwards */
/** pal: the book colours (BIG FIELDS, 2026-12-11: two or three tones that belong to the room's colour fields, not a rainbow) */
export const BookShelf: React.FC<WallItem & {w: number; rows?: number; gap?: number; seed?: number; wood?: string; pal?: string[]}> = ({p, rotY = 0, w, rows = 2, gap = 0.36, seed = 1, wood = '#6e3b22', pal: palIn}) => {
  const books = useMemo(() => {
    let s = seed * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const pal = palIn ?? ['#9b2f2a', '#2f5a7a', '#c08a2e', '#3f6a4a', '#6a3a5a', '#d9cfb4', '#24303e'];
    const out: {x: number; y: number; w: number; h: number; c: string; lean: number}[] = [];
    for (let row = 0; row < rows; row++) { let x = -w / 2 + 0.03;
      while (x < w / 2 - 0.08) { if (r() < 0.08) { x += 0.08 + r() * 0.1; continue; }
        const bw = 0.03 + r() * 0.035, bh = 0.17 + r() * 0.1, lean = x > w / 2 - 0.2 && r() < 0.5 ? -0.22 : 0;
        out.push({x: x + bw / 2, y: row * gap + 0.015, w: bw, h: bh, c: pal[Math.floor(r() * pal.length)], lean}); x += bw + 0.004; } }
    return out;
  }, [w, rows, gap, seed, palIn]);
  return (<group position={p} rotation={[0, rotY, 0]}>
    {Array.from({length: rows}, (_, i) => <React.Fragment key={i}>
      <Piece m={solid(wood)} p={[0, i * gap, 0.13]} s={[w, 0.03, 0.26]} />
      {[-1, 1].map((sd) => <Piece key={sd} m={solid(wood)} p={[sd * (w / 2 - 0.08), i * gap - 0.06, 0.06]} s={[0.025, 0.1, 0.12]} />)}
    </React.Fragment>)}
    {books.map((b, i) => <Piece key={i} m={solid(b.c)} p={[b.x, b.y + b.h / 2, 0.14]} s={[b.w, b.h, 0.19]} r={[0, 0, b.lean]} />)}
  </group>);
};
/** a round wall clock (hands fixed at hh:mm) */
export const WallClock: React.FC<WallItem & {r?: number; hh?: number; mm?: number; rim?: string}> = ({p, rotY = 0, r = 0.17, hh = 8, mm = 10, rim = '#6e3b22'}) => {
  const face = useMemo(() => toon(`clock${hh}${mm}`, {map: clockFace(hh, mm), transparent: true, alphaTest: 0.5}), [hh, mm]);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny(rim)} g={CYL} p={[0, 0, 0.025]} s={[r, 0.05, r]} r={[Math.PI / 2, 0, 0]} />
    <Piece m={face} g={PLANE} p={[0, 0, 0.052]} s={[r * 1.86, r * 1.86, 1]} sh={false} />
  </group>);
};
/** a light switch plate */
export const Switch: React.FC<WallItem> = ({p, rotY = 0}) => (<group position={p} rotation={[0, rotY, 0]}>
  <Piece m={solid('#efe6d2')} p={[0, 0, 0.006]} s={[0.075, 0.12, 0.012]} sh={false} />
  <Piece m={solid('#3a2a22')} p={[0, 0.01, 0.016]} s={[0.012, 0.03, 0.012]} sh={false} />
</group>);
/** a window: sky panes, cross bars, sill, and curtains on a rod (curtain = null for none) */
export const Window: React.FC<WallItem & {w: number; h: number; trim?: string; sky?: string; curtain?: string | null; view?: THREE.Texture | null}> = ({p, rotY = 0, w, h, trim = '#f2e3c0', sky = '#9fd0ea', curtain = '#b8483a', view = null}) => {
  // LOOK v9: `view` paints what is behind the glass (a control room, a street) instead of flat sky
  const pane = useMemo(() => (view ? toon('view' + view.uuid, {map: view, emissiveMap: view, emissive: '#9a9a9a'}) : toon('sky' + sky, {color: sky, emissive: new THREE.Color(sky).multiplyScalar(0.7)})), [sky, view]);
  const cm = useMemo(() => (curtain ? toon('curt' + curtain, {map: tiled(folds(curtain), 1, 1)}) : null), [curtain]);
  const t = solid(trim), f = 0.06;
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={pane} p={[0, 0, 0.005]} s={[w, h, 0.01]} sh={false} />
    <Piece m={t} p={[0, h / 2 + f / 2, 0.03]} s={[w + 2 * f, f, 0.05]} /><Piece m={t} p={[0, -h / 2 - f / 2, 0.03]} s={[w + 2 * f, f, 0.05]} />
    {[-1, 1].map((sd) => <Piece key={sd} m={t} p={[sd * (w / 2 + f / 2), 0, 0.03]} s={[f, h, 0.05]} />)}
    <Piece m={t} p={[0, 0, 0.025]} s={[0.035, h, 0.03]} /><Piece m={t} p={[0, 0, 0.025]} s={[w, 0.035, 0.03]} />
    <Piece m={t} p={[0, -h / 2 - f, 0.07]} s={[w + 0.24, 0.045, 0.14]} />
    {cm && <>
      <Piece m={shiny('#6e4a2a')} g={CYL} p={[0, h / 2 + 0.16, 0.1]} s={[0.014, w + 0.7, 0.014]} r={[0, 0, Math.PI / 2]} />
      {[-1, 1].map((sd) => <Piece key={sd} m={cm} p={[sd * (w / 2 + 0.08), -0.04, 0.1]} s={[w * 0.34, h + 0.38, 0.05]} />)}
      <Piece m={cm} p={[0, h / 2 + 0.08, 0.12]} s={[w + 0.6, 0.2, 0.05]} />
    </>}
  </group>);
};
/** a bare bulb on a cord from the ceiling, with a glow and a soft beam down to the floor */
export const HangingBulb: React.FC<{p: V3; top: number; col?: string; beamR?: number; beamOpacity?: number}> = ({p, top, col = '#ffe0a0', beamR = 0.9, beamOpacity = 0.16}) => {
  const len = top - p[1], bl = p[1] - 0.05;
  return (<group>
    <Piece m={solid('#2a2420')} g={CYL} p={[p[0], p[1] + 0.07 + len / 2, p[2]]} s={[0.007, len - 0.1, 0.007]} sh={false} />
    <Piece m={shiny('#8a6a3a')} g={CYL} p={[p[0], p[1] + 0.075, p[2]]} s={[0.026, 0.06, 0.026]} sh={false} />
    <Piece m={lit('#fff6d8', '#ffd070')} g={SPH} p={p} s={[0.05, 0.068, 0.05]} sh={false} />
    <Sprite p={p} size={0.7} col={col} opacity={0.7} />
    <Glow m={additive('beam' + col + beamOpacity, beam(), col, beamOpacity)} g={BEAM} p={[p[0], bl / 2, p[2]]} s={[beamR, bl, beamR]} />
  </group>);
};
