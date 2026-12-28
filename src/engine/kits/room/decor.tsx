// Room kit dressing (LOOK v9, 2026-12-08): the things that make a reference Shorts room look lived in and on-story - prints
// on the walls (posters, signs, notice boards, calendars, front pages, charts, maps: painters in ./posters.ts), lit signs,
// doors, pendant lamps, filing cabinets, a coat rack with hats, potted plants, a side table with a candlestick phone,
// newspaper bundles, a typewriter, a waste bin, a water cooler, a switchboard and stage drapes.
// Same conventions as ./room.tsx: metres; a wall item's p is the point on the wall it hangs from and rotY turns it to
// face into the room; a floor item's p is the point on the floor under its centre.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Piece, Glow, Sprite, toon, solid, shiny, lit, additive} from './room';
import {glow, beam, folds, tone} from './paint';
import {doorFace, switchFace} from './posters';
import {ShelfStock} from './products';

type V3 = [number, number, number];
type WallItem = {p: V3; rotY?: number};
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 24);
const POT = new THREE.CylinderGeometry(1, 0.72, 1, 24);
const SHADE = new THREE.CylinderGeometry(0.18, 1, 1, 28, 1, true);
const BIN = new THREE.CylinderGeometry(1, 0.8, 1, 20, 1, true);
const SPH = new THREE.SphereGeometry(1, 18, 12);
const LUMP = new THREE.IcosahedronGeometry(1, 0);
const CONE = new THREE.ConeGeometry(1, 1, 16);
const PLANE = new THREE.PlaneGeometry(1, 1);
const BEAM = new THREE.CylinderGeometry(0.03, 1, 1, 32, 1, true);
const fine = {inkFine: true};

/** a texture on the front face of a box, plain colour on its edges */
const faced = (key: string, tex: THREE.Texture, edge: string, emissive = false) =>
  [solid(edge), solid(edge), solid(edge), solid(edge), toon(key, emissive ? {map: tex, emissiveMap: tex, emissive: '#ffffff'} : {map: tex}), solid(edge)];

// ---------------------------------------------------------------- wall prints
/** a print on the wall: a poster / sign / board texture on a thin backing (frame = colour of a wood or metal frame
 *  around it, null for a bare poster). w x h in metres should match the painter's aspect. */
export const Print: React.FC<WallItem & {w: number; h: number; tex: THREE.Texture; frame?: string | null; d?: number; tilt?: number}> = ({p, rotY = 0, w, h, tex, frame = null, d = 0.012, tilt = 0}) => {
  const b = frame ? Math.min(w, h) * 0.06 : 0;
  const face = useMemo(() => faced('print' + tex.uuid, tex, frame ? tone(frame, -0.1) : '#e9dfc6'), [tex, frame]);
  return (<group position={p} rotation={[0, rotY, tilt]}>
    {frame && <Piece m={shiny(frame)} p={[0, 0, 0.02]} s={[w, h, 0.04]} />}
    <Piece m={face} p={[0, 0, frame ? 0.04 + d / 2 : d / 2]} s={[w - 2 * b, h - 2 * b, d]} sh={false} />
  </group>);
};
/** a sign box that glows (APPLAUSE, ON AIR, EXIT): the texture lights itself when `on` */
export const LitSign: React.FC<WallItem & {w: number; h: number; tex: THREE.Texture; on?: boolean; col?: string}> = ({p, rotY = 0, w, h, tex, on = true, col = '#ff6a50'}) => {
  const face = useMemo(() => faced('lit' + tex.uuid + on, tex, '#2e2a33', on), [tex, on]);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={face} p={[0, 0, 0.04]} s={[w, h, 0.08]} sh={false} />
    {on && <Glow m={additive('signwash' + col, glow(), col, 0.28)} p={[0, 0, 0.004]} s={[w * 1.8, h * 2.6, 1]} />}
  </group>);
};
/** a door in its frame on a wall: painted face (panels or wired glass, a sign plate), knob, trim */
export const Door: React.FC<WallItem & {w?: number; h?: number; col?: string; label?: string | null; glass?: boolean; trim?: string}> = ({p, rotY = 0, w = 0.9, h = 2.05, col = '#4f7a8a', label = null, glass = false, trim = '#f2e3c0'}) => {
  const face = useMemo(() => faced('door' + col + label + glass, doorFace(col, label, glass), tone(col, -0.12)), [col, label, glass]);
  const t = solid(trim), f = 0.08;
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={face} p={[0, h / 2, 0.02]} s={[w, h, 0.04]} />
    <Piece m={t} p={[-w / 2 - f / 2, h / 2 + f / 2, 0.03]} s={[f, h + f, 0.06]} /><Piece m={t} p={[w / 2 + f / 2, h / 2 + f / 2, 0.03]} s={[f, h + f, 0.06]} />
    <Piece m={t} p={[0, h + f / 2, 0.03]} s={[w + 2 * f, f, 0.06]} />
    <Piece m={shiny('#c9a24a')} p={[w / 2 - 0.1, h * 0.47, 0.05]} s={[0.05, 0.14, 0.02]} />
    <Piece m={shiny('#c9a24a')} g={SPH} p={[w / 2 - 0.1, h * 0.47, 0.085]} s={[0.035, 0.035, 0.035]} />
  </group>);
};
/** stage drapes on a wall: a curtain of folds `w` wide and `h` tall, gathered by a gold tie */
export const Drape: React.FC<WallItem & {w: number; h: number; col?: string}> = ({p, rotY = 0, w, h, col = '#9a2a2a'}) => {
  const m = useMemo(() => toon('drape' + col + w, {map: (() => { const t = folds(col).clone(); t.repeat.set(w / 0.5, 1); t.needsUpdate = true; return t; })()}), [col, w]);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m} p={[0, h / 2, 0.08]} s={[w, h, 0.12]} />
    <Piece m={shiny('#c9a24a')} p={[0, h * 0.42, 0.15]} s={[w * 0.75, 0.06, 0.04]} />
  </group>);
};

// ---------------------------------------------------------------- lights
/** a pendant lamp from the ceiling: cord, open shade (green enamel by default), glowing bulb, soft beam */
export const PendantLamp: React.FC<{p: V3; top: number; shade?: string; r?: number; beamOpacity?: number; col?: string}> = ({p, top, shade = '#2f6a4a', r = 0.22, beamOpacity = 0.08, col = '#ffe0a0'}) => {
  const len = top - p[1], sm = useMemo(() => { const m = toon('shade' + shade, {color: shade, side: THREE.DoubleSide}, 0.6); return m; }, [shade]);
  return (<group>
    <Piece m={solid('#2a2420')} g={CYL} p={[p[0], p[1] + len / 2 + 0.1, p[2]]} s={[0.008, len - 0.2, 0.008]} sh={false} />
    <Piece m={sm} g={SHADE} p={[p[0], p[1] + 0.08, p[2]]} s={[r, r * 0.7, r]} sh={false} />
    <Piece m={shiny(tone(shade, -0.15))} g={CYL} p={[p[0], p[1] + 0.08 + r * 0.38, p[2]]} s={[r * 0.2, 0.05, r * 0.2]} sh={false} />
    <Piece m={lit('#fff6d8', '#ffd070')} g={SPH} p={[p[0], p[1] + 0.02, p[2]]} s={[r * 0.22, r * 0.25, r * 0.22]} sh={false} />
    <Sprite p={[p[0], p[1], p[2]]} size={r * 3} col={col} opacity={0.6} />
    {beamOpacity > 0 && <Glow m={additive('pbeam' + col + beamOpacity, beam(), col, beamOpacity)} g={BEAM} p={[p[0], (p[1] - 0.05) / 2, p[2]]} s={[r * 3.5, p[1] - 0.05, r * 3.5]} />}
  </group>);
};

// ---------------------------------------------------------------- furniture
/** a metal filing cabinet of `n` drawers (handles and label cards) standing against a wall */
export const FileCabinet: React.FC<WallItem & {n?: number; col?: string; w?: number; d?: number}> = ({p, rotY = 0, n = 4, col = '#6f7f74', w = 0.48, d = 0.6}) => {
  const dh = 0.32, h = n * dh + 0.04;
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny(col)} p={[0, h / 2, d / 2]} s={[w, h, d]} />
    {Array.from({length: n}, (_, i) => <group key={i} position={[0, 0.02 + dh * (i + 0.5), d]} userData={fine}>
      <Piece m={solid(tone(col, 0.04))} p={[0, 0, 0.008]} s={[w - 0.04, dh - 0.03, 0.016]} />
      <Piece m={shiny('#c9ccd2')} p={[0, -0.04, 0.03]} s={[0.14, 0.025, 0.03]} />
      <Piece m={solid('#f6efdc')} p={[0, 0.06, 0.018]} s={[0.09, 0.05, 0.004]} sh={false} />
    </group>)}
  </group>);
};
/** a bentwood coat rack with hats on its hooks and a coat hanging (hats = crown colours) */
export const CoatRack: React.FC<{p: V3; hats?: string[]; coat?: string | null}> = ({p, hats = ['#3a3a44', '#7a5a3a'], coat = '#6a4a3a'}) => (
  <group position={p}>
    <Piece m={shiny('#5a3220')} g={CYL} p={[0, 0.9, 0]} s={[0.025, 1.8, 0.025]} />
    {[0, 1, 2].map((k) => <Piece key={k} m={shiny('#5a3220')} p={[Math.cos(k * 2.1) * 0.15, 0.03, Math.sin(k * 2.1) * 0.15]} s={[0.32, 0.03, 0.04]} r={[0, -k * 2.1, 0]} />)}
    <Piece m={shiny('#5a3220')} g={SPH} p={[0, 1.82, 0]} s={[0.04, 0.04, 0.04]} />
    {hats.map((c, k) => { const a = k * 2.4 + 0.5, x = Math.cos(a) * 0.15, z = Math.sin(a) * 0.15;
      return <group key={k} position={[x, 1.72, z]} rotation={[0.25 * Math.sin(a), 0, -0.25 * Math.cos(a)]}>
        <Piece m={solid(c)} g={CYL} p={[0, 0.06, 0]} s={[0.1, 0.11, 0.09]} />
        <Piece m={solid(tone(c, -0.08))} g={CYL} p={[0, 0.005, 0]} s={[0.16, 0.012, 0.15]} />
        <Piece m={solid('#2a2420')} g={CYL} p={[0, 0.03, 0]} s={[0.102, 0.02, 0.092]} sh={false} />
      </group>; })}
    {coat && <Piece m={solid(coat)} p={[0, 1.2, 0.09]} s={[0.36, 0.75, 0.08]} r={[0.08, 0, 0]} />}
  </group>
);
/** a potted plant: clay pot, leaves fanned out round the stem (size ~ height in metres) */
export const Plant: React.FC<{p: V3; size?: number; pot?: string; leaf?: string}> = ({p, size = 0.9, pot = '#b8583a', leaf = '#4f8a4a'}) => {
  const leaves = useMemo(() => Array.from({length: 11}, (_, k) => ({a: k * 2.4, t: 0.35 + (k % 4) * 0.17, l: 0.24 + (k % 3) * 0.06})), []);
  const ph = size * 0.32, s = size;
  return (<group position={p}>
    <Piece m={solid(pot)} g={POT} p={[0, ph / 2, 0]} s={[ph * 0.55, ph, ph * 0.55]} />
    <Piece m={solid(tone(pot, -0.1))} g={CYL} p={[0, ph - 0.02, 0]} s={[ph * 0.6, 0.05, ph * 0.6]} />
    {leaves.map((q, k) => <Piece key={k} m={solid(k % 2 ? leaf : tone(leaf, 0.06))} g={SPH}
      p={[Math.cos(q.a) * q.l * s * 0.45, ph + q.t * s * 0.7, Math.sin(q.a) * q.l * s * 0.45]} s={[0.05 * s, 0.018 * s, q.l * s * 0.5]}
      r={[0.5 + q.t, -q.a + Math.PI / 2, 0]} />)}
  </group>);
};
/** a round side table; with `phone` a candlestick telephone stands on it */
export const SideTable: React.FC<{p: V3; top?: string; h?: number; phone?: boolean}> = ({p, top = '#6e3b22', h = 0.7, phone = true}) => (
  <group position={p}>
    <Piece m={shiny(top)} g={CYL} p={[0, h - 0.02, 0]} s={[0.26, 0.04, 0.26]} />
    <Piece m={solid(tone(top, -0.1))} g={CYL} p={[0, h / 2, 0]} s={[0.03, h - 0.04, 0.03]} />
    <Piece m={solid(tone(top, -0.1))} g={CYL} p={[0, 0.02, 0]} s={[0.18, 0.04, 0.18]} />
    {phone && <CandlePhone p={[0, h, 0]} />}
  </group>
);
/** a candlestick telephone (its earpiece hangs on the hook) */
export const CandlePhone: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => (
  <group position={p} rotation={[0, rotY, 0]} userData={fine}>
    <Piece m={shiny('#2a2a30')} g={CYL} p={[0, 0.015, 0]} s={[0.065, 0.03, 0.065]} />
    <Piece m={shiny('#2a2a30')} g={CYL} p={[0, 0.16, 0]} s={[0.018, 0.27, 0.018]} />
    <Piece m={shiny('#2a2a30')} g={CONE} p={[0, 0.31, 0.03]} s={[0.04, 0.06, 0.04]} r={[-1.2, 0, 0]} />
    <Piece m={shiny('#2a2a30')} g={CYL} p={[0.06, 0.2, 0]} s={[0.022, 0.12, 0.022]} />
  </group>
);
/** stacks of newspapers tied with string, `n` stacks in a row along x */
export const PaperBundles: React.FC<{p: V3; n?: number; rotY?: number}> = ({p, n = 3, rotY = 0}) => (
  <group position={p} rotation={[0, rotY, 0]} userData={fine}>
    {Array.from({length: n}, (_, k) => { const hgt = 0.22 + (k % 2) * 0.12, x = (k - (n - 1) / 2) * 0.46;
      return <group key={k} position={[x, 0, (k % 2) * 0.06]} rotation={[0, (k - 1) * 0.12, 0]}>
        <Piece m={solid(k % 2 ? '#ece2c8' : '#e2d6b8')} p={[0, hgt / 2, 0]} s={[0.4, hgt, 0.3]} />
        <Piece m={solid('#6a4a2a')} p={[0, hgt / 2, 0]} s={[0.41, hgt + 0.006, 0.02]} sh={false} />
        <Piece m={solid('#6a4a2a')} p={[0, hgt / 2, 0]} s={[0.02, hgt + 0.006, 0.31]} sh={false} />
      </group>; })}
  </group>
);
/** an office typewriter with a sheet in the roller */
export const Typewriter: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => (
  <group position={p} rotation={[0, rotY, 0]} userData={fine}>
    <Piece m={shiny('#24242a')} p={[0, 0.05, 0]} s={[0.36, 0.1, 0.28]} />
    <Piece m={shiny('#24242a')} p={[0, 0.06, 0.13]} s={[0.34, 0.05, 0.12]} r={[0.35, 0, 0]} />
    {[0, 1, 2].map((row) => <Piece key={row} m={solid('#e9e2d2')} p={[0, 0.088 + row * 0.012, 0.17 - row * 0.03]} s={[0.28 - row * 0.02, 0.01, 0.018]} r={[0.35, 0, 0]} sh={false} />)}
    <Piece m={shiny('#3a3a42')} g={CYL} p={[0, 0.13, -0.08]} s={[0.035, 0.42, 0.035]} r={[0, 0, Math.PI / 2]} />
    <Piece m={solid('#fbf6e8')} p={[0, 0.22, -0.1]} s={[0.22, 0.2, 0.004]} r={[-0.2, 0, 0]} sh={false} />
  </group>
);
/** a wire waste bin with crumpled paper on top */
export const WasteBin: React.FC<{p: V3}> = ({p}) => {
  const m = useMemo(() => toon('bin', {color: '#5a5e66', side: THREE.DoubleSide}), []);
  return (<group position={p}>
    <Piece m={m} g={BIN} p={[0, 0.17, 0]} s={[0.15, 0.34, 0.15]} />
    {[[0, 0.33, 0], [0.06, 0.36, 0.03], [-0.05, 0.35, -0.04], [0.12, 0.02, 0.24]].map((q, k) => <Piece key={k} m={solid('#f4ecd8')} g={LUMP} p={q as V3} s={[0.055, 0.05, 0.055]} r={[k, k * 2, 0]} />)}
  </group>);
};
/** an office water cooler: cabinet, a blue glass bottle upside down, a tap and paper cups */
export const WaterCooler: React.FC<{p: V3; rotY?: number}> = ({p, rotY = 0}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny('#e9e6dc')} p={[0, 0.48, 0]} s={[0.34, 0.96, 0.34]} />
    <Piece m={lit('#8ec6e8', '#2a6a9a')} g={CYL} p={[0, 1.15, 0]} s={[0.15, 0.38, 0.15]} />
    <Piece m={lit('#8ec6e8', '#2a6a9a')} g={SPH} p={[0, 1.34, 0]} s={[0.15, 0.08, 0.15]} />
    <Piece m={shiny('#3a3a42')} p={[0, 0.82, 0.19]} s={[0.05, 0.05, 0.05]} />
    <Piece m={solid('#f6efdc')} g={CYL} p={[0.21, 0.82, 0]} s={[0.035, 0.18, 0.035]} />
  </group>
);
/** a telephone switchboard against a wall: jack panel, a desk ledge, cords looping from plugs to the jacks */
export const Switchboard: React.FC<WallItem & {w?: number}> = ({p, rotY = 0, w = 1.2}) => {
  const face = useMemo(() => faced('swf', switchFace(3), '#4a2a18'), []);
  const cords = [[-0.4, 0.3], [-0.15, 0.55], [0.1, 0.2], [0.35, 0.45]];
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny('#5a3420')} p={[0, 0.375, 0.25]} s={[w, 0.75, 0.5]} />
    <Piece m={shiny('#6a3c24')} p={[0, 0.77, 0.3]} s={[w + 0.06, 0.04, 0.6]} />
    <Piece m={face} p={[0, 1.25, 0.06]} s={[w, 0.9, 0.12]} />
    <Piece m={shiny('#5a3420')} p={[0, 1.73, 0.08]} s={[w + 0.06, 0.06, 0.16]} />
    {cords.map(([x, y], k) => { const x0 = x * w, z0 = 0.5, y0 = 0.8, x1 = x * w * 0.8 + 0.05, y1 = 0.95 + y * 0.8, z1 = 0.13;
      const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, len = Math.hypot(dx, dy, dz);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize()), e = new THREE.Euler().setFromQuaternion(q);
      return <group key={k} userData={fine}>
        <Piece m={solid(['#c0302a', '#2a2a30', '#2f6aa8', '#c0302a'][k])} g={CYL} p={[(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]} s={[0.008, len, 0.008]} r={[e.x, e.y, e.z]} sh={false} />
        <Piece m={shiny('#c9a24a')} g={CYL} p={[x0, y0, z0]} s={[0.015, 0.05, 0.015]} sh={false} />
      </group>; })}
  </group>);
};

// ---------------------------------------------------------------- shop pieces (2026-12-08, "The Sign" corner shop)
/** shop wall shelving full of branded goods (products.tsx: made-up 1950s brands, one kind of goods per shelf, blocks of
 *  facings with a price tag on the shelf edge). p = floor point at the wall; the unit stands out towards +z (rotY turns it
 *  to face into the room). No two pieces share a face plane (2026-12-09 flicker fix): the uprights stand 2 cm proud of
 *  the boards, the plinth is recessed, the top board overhangs - coplanar fronts z-fought and broke their ink lines. */
export const StockShelf: React.FC<WallItem & {w: number; h?: number; rows?: number; d?: number; seed?: number; wood?: string}> = ({p, rotY = 0, w, h = 2.1, rows = 4, d = 0.36, seed = 1, wood = '#7a4a2a'}) => {
  const base = 0.3, gap = (h - base - 0.08) / rows;
  const wm = solid(wood), wd = solid(tone(wood, -0.1)), lip = solid(tone(wood, -0.05)), z = d / 2, iw = w - 0.08;
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={wd} p={[0, h / 2, 0.02]} s={[w, h, 0.04]} />
    <Piece m={solid(tone(wood, -0.18))} p={[0, base / 2, (d - 0.03) / 2]} s={[iw, base, d - 0.03]} />
    {[-1, 1].map((sd) => <Piece key={sd} m={wm} p={[sd * (w / 2 - 0.02), h / 2, (d + 0.02) / 2]} s={[0.04, h, d + 0.02]} />)}
    <Piece m={wm} p={[0, h - 0.025, (d + 0.03) / 2]} s={[w + 0.02, 0.06, d + 0.03]} />
    {Array.from({length: rows}, (_, i) => <group key={i}>
      <Piece m={wm} p={[0, base + i * gap, z]} s={[iw, 0.03, d]} />
      <Piece m={lip} p={[0, base + i * gap - 0.01, d + 0.005]} s={[iw, 0.05, 0.01]} />
    </group>)}
    <ShelfStock w={iw} rows={rows} base={base} gap={gap} d={d} seed={seed} />
  </group>);
};
/** a shop counter: wood top with a lip, panelled front (towards +z), dark kick plinth. p = floor point under its centre. */
export const ShopCounter: React.FC<{p: V3; w: number; h?: number; d?: number; rotY?: number; wood?: string; top?: string}> = ({p, w, h = 0.95, d = 0.62, rotY = 0, wood = '#8a5530', top = '#5a3220'}) => {
  const n = Math.max(2, Math.round(w / 0.7)), pw = w / n;
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny(top)} p={[0, h - 0.03, 0.02]} s={[w + 0.08, 0.06, d + 0.08]} />
    <Piece m={solid(wood)} p={[0, (h - 0.06) / 2, 0]} s={[w, h - 0.06, d]} />
    <Piece m={solid(tone(wood, -0.16))} p={[0, 0.05, d / 2 + 0.005]} s={[w, 0.1, 0.02]} />
    {Array.from({length: n}, (_, i) => <Piece key={i} m={solid(tone(wood, 0.05))} p={[-w / 2 + pw * (i + 0.5), h * 0.5, d / 2 + 0.008]} s={[pw - 0.12, h - 0.42, 0.016]} />)}
  </group>);
};
/** a tilted wooden produce crate on the floor heaped with fruit (fruit colours `cols`) */
export const ProduceCrate: React.FC<{p: V3; rotY?: number; cols?: string[]; w?: number}> = ({p, rotY = 0, cols = ['#c8302a', '#d84a2a'], w = 0.6}) => {
  const fruit = useMemo(() => { const out: [number, number, number][] = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) out.push([-w / 2 + 0.09 + i * (w - 0.18) / 3, 0.0, -0.12 + j * 0.12]); return out; }, [w]);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={solid('#5a3a22')} p={[0, 0.2, -0.05]} s={[w - 0.04, 0.4, 0.3]} />
    <group position={[0, 0.48, 0.05]} rotation={[0.35, 0, 0]}>
      <Piece m={solid('#b07a45')} p={[0, 0, 0]} s={[w, 0.04, 0.42]} />
      {[-1, 1].map((sd) => <Piece key={sd} m={solid('#b07a45')} p={[sd * (w / 2 - 0.015), 0.06, 0]} s={[0.03, 0.12, 0.42]} />)}
      <Piece m={solid('#9a6a3a')} p={[0, 0.06, 0.2]} s={[w, 0.12, 0.025]} />
      <group userData={fine}>{fruit.map((q, i) => <Piece key={i} m={shiny(cols[i % cols.length])} g={SPH} p={[q[0], 0.08, q[2]]} s={[0.055, 0.052, 0.055]} />)}</group>
    </group>
  </group>);
};
