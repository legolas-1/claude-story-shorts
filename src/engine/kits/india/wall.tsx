// India kit, wall dressing (2026-12-11, 18_chandigarh v2 review "again the walls are empty, designs are not there"):
// the things that make a wall in an Indian office, workshop, storeroom or on a concrete block read lived in, so no shot
// shows a bare flat colour (kit-docs 10, "Every wall dressed"). Room kit conventions: metres; a wall item's p is the
// point on the wall surface it hangs from and rotY turns it to face into the room (0 = faces +z); a floor item's p is
// the floor point at the wall (it stands out towards +z).
//   GrillWindow  a window behind a painted iron grill, a sill and a sunshade lip over it (inside or outside walls)
//   Pipe         a painted water / drain pipe from p along `to` on the wall, clamps along it, round joints at the ends
//   WallAC       a window air conditioner box sticking out of the wall
//   FlagStand    the flag of India on a floor stand: base, pole, gold finial, the cloth hanging in soft folds
//   FileRack     an open steel rack of government files: bundles tied in red tape and box files (seeded)
//   TinShelf     a plank on two brackets with tins, jars, paint cans and boxes (seeded)
//   Peel         a patch of worn-off paint showing the brick (a cut-out decal)
//   Portrait     a framed painted portrait (a made-up elderly official) with a marigold garland over its top corners
//   ToolBoard    a pegboard of hand tools (saw, hammer, mallet, chisels, a coil of cane)
//   CeilingBeams exposed timber joists under a plain ceiling (a low camera sees the ceiling as one more wall)
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Piece, toon, solid, shiny} from '../room/room';
import {rng, tone} from '../room/paint';
import {tricolour, brickPeel, elderPortrait} from './paint';

type V3 = [number, number, number];
type WallItem = {p: V3; rotY?: number};
const CYL = new THREE.CylinderGeometry(1, 1, 1, 20);
const SPH = new THREE.SphereGeometry(1, 14, 10);
const PLANE = new THREE.PlaneGeometry(1, 1);
const RING = new THREE.TorusGeometry(1, 0.18, 8, 24);
const fine = {inkFine: true};
const range = (n: number) => Array.from({length: n}, (_, k) => k);

// ---------------------------------------------------------------- windows, pipes, AC
/** a window behind an iron grill: frame, dark glass, a mullion and transom, vertical bars and three flat straps 6 cm
 *  proud of the glass, a sill under it and a sunshade lip over it (no two faces share a plane) */
export const GrillWindow: React.FC<WallItem & {w: number; h: number; frame?: string; grill?: string; glass?: string; lip?: string}> = ({p, rotY = 0, w, h, frame = '#5a7a6a', grill = '#2f3a36', glass = '#3a5468', lip = '#cfc8ba'}) => {
  const n = Math.max(3, Math.round(w / 0.12));
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={solid(tone(frame, -0.08))} p={[0, 0, 0.02]} s={[w + 0.12, h + 0.12, 0.04]} />
    <Piece m={solid(glass)} p={[0, 0, 0.045]} s={[w, h, 0.01]} sh={false} />
    <group userData={fine}>
      <Piece m={solid(frame)} p={[0, 0, 0.058]} s={[0.04, h, 0.016]} sh={false} />
      <Piece m={solid(frame)} p={[0, h * 0.2, 0.06]} s={[w, 0.035, 0.016]} sh={false} />
      {range(n).map((k) => <Piece key={k} m={shiny(grill)} g={CYL} p={[-w / 2 + (w * (k + 0.5)) / n, 0, 0.1]} s={[0.009, h, 0.009]} sh={false} />)}
      {[-0.36, 0, 0.36].map((y) => <Piece key={y} m={shiny(grill)} p={[0, y * h, 0.112]} s={[w, 0.022, 0.008]} sh={false} />)}
    </group>
    <Piece m={solid(lip)} p={[0, -h / 2 - 0.09, 0.09]} s={[w + 0.24, 0.06, 0.18]} />
    <Piece m={solid(lip)} p={[0, h / 2 + 0.14, 0.22]} s={[w + 0.4, 0.06, 0.44]} />
  </group>);
};

/** a painted pipe on the wall from p along `to` = [dx, dy] (wall-local metres), held by clamps; joints = round elbows at
 *  both ends (where two runs meet). A pipe under 5 cm radius casts no shadow: thin shadow lines shimmer (flicker gate) */
export const Pipe: React.FC<WallItem & {to: [number, number]; r?: number; col?: string; joints?: boolean}> = ({p, rotY = 0, to, r = 0.035, col = '#8a8e86', joints = true}) => {
  const [dx, dy] = to, len = Math.hypot(dx, dy), ang = Math.atan2(dx, dy), z = r + 0.03, n = Math.max(2, Math.round(len / 0.8));
  const cd = z + r + 0.01, clamp = solid(tone(col, -0.2));
  return (<group position={p} rotation={[0, rotY, 0]} userData={fine}>
    <Piece m={shiny(col)} g={CYL} p={[dx / 2, dy / 2, z]} s={[r, len, r]} r={[0, 0, -ang]} sh={r >= 0.05} />
    {range(n).map((k) => { const t = (k + 0.5) / n;
      return <Piece key={k} m={clamp} p={[dx * t, dy * t, cd / 2 - 0.003]} s={[r * 2.6, 0.035, cd]} r={[0, 0, -ang]} sh={false} />; })}
    {joints && [[0, 0], [dx, dy]].map(([x, y], k) => <Piece key={'j' + k} m={shiny(col)} g={SPH} p={[x, y, z]} s={[r * 1.3, r * 1.3, r * 1.3]} sh={r >= 0.05} />)}
  </group>);
};

/** a window air conditioner sticking out of the wall: box, louvred grille, a control strip, an angle bracket under it */
export const WallAC: React.FC<WallItem & {col?: string}> = ({p, rotY = 0, col = '#e8e4d8'}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny(col)} p={[0, 0, 0.22]} s={[0.66, 0.42, 0.44]} />
    <group userData={fine}>
      {range(6).map((k) => <Piece key={k} m={solid(tone(col, -0.28))} p={[0.08, -0.13 + k * 0.05, 0.447]} s={[0.42, 0.018, 0.01]} sh={false} />)}
      <Piece m={solid('#5a5e66')} p={[-0.24, 0, 0.447]} s={[0.1, 0.3, 0.01]} sh={false} />
    </group>
    <Piece m={solid('#3a3e46')} p={[0, -0.235, 0.2]} s={[0.56, 0.03, 0.4]} />
  </group>
);

// ---------------------------------------------------------------- office things
/** the flag of India on a floor stand (p = floor point under the pole): the cloth hangs from the pole top to its right
 *  in soft folds that droop towards the free end */
export const FlagStand: React.FC<{p: V3; rotY?: number; h?: number; w?: number}> = ({p, rotY = 0, h = 2.0, w = 0.66}) => {
  const cloth = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1, 1, 12, 1), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const u = pos.getX(i) + 0.5; pos.setZ(i, Math.sin(u * Math.PI * 2.4) * 0.05 * u); pos.setY(i, pos.getY(i) - 0.07 * u * u); }
    geo.computeVertexNormals();
    return {geo, m: toon('india-flagcloth', {map: tricolour(), side: THREE.DoubleSide})};
  }, []);
  const fh = (w * 2) / 3, wood = shiny('#3a2a20');
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={wood} g={CYL} p={[0, 0.03, 0]} s={[0.2, 0.06, 0.2]} />
    <Piece m={wood} g={CYL} p={[0, 0.11, 0]} s={[0.06, 0.1, 0.06]} />
    <Piece m={shiny('#d8c8a0')} g={CYL} p={[0, h / 2, 0]} s={[0.016, h, 0.016]} />
    <Piece m={shiny('#c9a24a')} g={SPH} p={[0, h + 0.04, 0]} s={[0.035, 0.05, 0.035]} />
    <mesh geometry={cloth.geo} material={cloth.m} position={[w / 2 + 0.018, h - 0.05 - fh / 2, 0]} scale={[w, fh, 1]} castShadow receiveShadow />
  </group>);
};

type FileItem = {kind: 'bundle' | 'box'; x: number; y: number; w: number; h: number; col: string; layers: number};
/** an open steel rack of government files standing against the wall: bundles of buff folders tied in red tape lying
 *  flat, rows of coloured box files standing up, a few gaps; `rows` shelves over h, d deep */
export const FileRack: React.FC<WallItem & {w?: number; h?: number; rows?: number; d?: number; seed?: number; col?: string}> = ({p, rotY = 0, w = 1.0, h = 2.0, rows = 5, d = 0.4, seed = 1, col = '#7a847c'}) => {
  const gap = (h - 0.12) / rows;
  const files = useMemo(() => {
    const r = rng(seed * 31 + 7), out: FileItem[] = [], boxes = ['#9b2f2a', '#2f5a7a', '#3f6a4a', '#c08a2e', '#6a5a4a'];
    for (let row = 0; row < rows; row++) {
      const y = 0.1 + row * gap + 0.012; let x = -w / 2 + 0.05;
      while (x < w / 2 - 0.1) {
        const k = r();
        if (k < 0.45) { const bw = Math.min(w / 2 - 0.04 - x, 0.26 + r() * 0.06); if (bw < 0.18) break;
          out.push({kind: 'bundle', x: x + bw / 2, y, w: bw, h: Math.min(gap - 0.06, 0.1 + r() * 0.12), col: r() < 0.5 ? '#e2cf9a' : '#d8c08a', layers: 2 + Math.floor(r() * 3)}); x += bw + 0.025; }
        else if (k < 0.88) { const c = boxes[Math.floor(r() * boxes.length)];
          for (let j = 0, m = 2 + Math.floor(r() * 4); j < m && x < w / 2 - 0.1; j++) { out.push({kind: 'box', x: x + 0.035, y, w: 0.07, h: Math.min(gap - 0.05, 0.27 + r() * 0.04), col: c, layers: 1}); x += 0.075; }
          x += 0.02; }
        else x += 0.06 + r() * 0.08;
      }
    }
    return out;
  }, [w, rows, gap, seed]);
  const steel = shiny(col), tape = solid('#c0302a'), fd = d * 0.78;
  return (<group position={p} rotation={[0, rotY, 0]}>
    {[-1, 1].map((sx) => [0.03, d - 0.03].map((z) => <Piece key={`${sx}${z}`} m={steel} p={[sx * (w / 2), h / 2, z]} s={[0.035, h, 0.035]} />))}
    {range(rows + 1).map((k) => <Piece key={k} m={steel} p={[0, 0.1 + k * gap, d / 2]} s={[w, 0.022, d - 0.01]} />)}
    {files.map((f, i) => f.kind === 'box'
      ? <group key={i} userData={fine}>
          <Piece m={solid(f.col)} p={[f.x, f.y + f.h / 2, fd / 2 + 0.03]} s={[f.w - 0.006, f.h, fd]} />
          <Piece m={solid('#f4ecd8')} p={[f.x, f.y + f.h * 0.72, fd + 0.034]} s={[f.w * 0.6, 0.05, 0.006]} sh={false} />
          <Piece m={solid(tone(f.col, -0.2))} g={CYL} p={[f.x, f.y + f.h * 0.3, fd + 0.034]} s={[0.012, 0.006, 0.012]} r={[Math.PI / 2, 0, 0]} sh={false} />
        </group>
      : <group key={i} userData={fine}>
          {range(f.layers).map((l) => { const lh = f.h / f.layers;
            return <Piece key={l} m={solid(tone(f.col, (l % 2) * -0.06))} p={[f.x + (l % 2 ? 0.008 : -0.006), f.y + lh * (l + 0.5), fd / 2 + 0.03]} s={[f.w - (l % 2) * 0.01, lh - 0.003, fd - (l % 2) * 0.01]} />; })}
          <Piece m={tape} p={[f.x, f.y + f.h / 2, fd / 2 + 0.03]} s={[0.016, f.h + 0.008, fd + 0.012]} sh={false} />
          <Piece m={tape} p={[f.x, f.y + f.h * 0.5, fd / 2 + 0.03]} s={[f.w + 0.014, 0.014, fd + 0.016]} sh={false} />
        </group>)}
  </group>);
};

type Good = {kind: 'tin' | 'jar' | 'can' | 'box'; x: number; w: number; h: number; col: string};
/** a wall shelf (p = the plank's top at the wall) with tins, jars, paint cans and cardboard boxes on it */
export const TinShelf: React.FC<WallItem & {w: number; seed?: number; wood?: string; d?: number}> = ({p, rotY = 0, w, seed = 1, wood = '#6e4a2a', d = 0.24}) => {
  const goods = useMemo(() => {
    const r = rng(seed * 17 + 3), out: Good[] = [], tins = ['#c0302a', '#2f6aa8', '#e8b23a', '#3f7a4a', '#d8d2c4'];
    let x = -w / 2 + 0.05;
    while (x < w / 2 - 0.08) {
      const k = r();
      if (k < 0.12) { x += 0.06 + r() * 0.08; continue; }
      const kind: Good['kind'] = k < 0.45 ? 'tin' : k < 0.62 ? 'jar' : k < 0.8 ? 'can' : 'box';
      const gw = kind === 'box' ? 0.14 + r() * 0.08 : kind === 'can' ? 0.13 : 0.08 + r() * 0.04;
      if (x + gw > w / 2 - 0.03) break;
      const gh = kind === 'box' ? 0.1 + r() * 0.1 : kind === 'can' ? 0.14 : 0.1 + r() * 0.08;
      out.push({kind, x: x + gw / 2, w: gw, h: gh, col: kind === 'box' ? '#c8a878' : kind === 'jar' ? '#cfd8c0' : tins[Math.floor(r() * tins.length)]});
      x += gw + 0.02;
    }
    return out;
  }, [w, seed]);
  const wm = solid(wood), z = d / 2;
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={wm} p={[0, -0.015, z]} s={[w, 0.03, d]} />
    {[-1, 1].map((sd) => <group key={sd} userData={fine}>
      <Piece m={solid('#3a3e46')} p={[sd * (w / 2 - 0.12), -0.11, 0.008]} s={[0.025, 0.19, 0.016]} />
      <Piece m={solid('#3a3e46')} p={[sd * (w / 2 - 0.12), -0.04, z - 0.01]} s={[0.025, 0.02, d - 0.04]} />
    </group>)}
    {goods.map((q, i) => <group key={i} userData={fine}>
      {q.kind === 'box'
        ? <><Piece m={solid(q.col)} p={[q.x, q.h / 2, z]} s={[q.w, q.h, d * 0.7]} /><Piece m={solid('#8a6a3a')} p={[q.x, q.h / 2, z]} s={[q.w + 0.004, 0.012, d * 0.7 + 0.004]} sh={false} /></>
        : <><Piece m={q.kind === 'jar' ? shiny(q.col) : solid(q.col)} g={CYL} p={[q.x, q.h / 2, z]} s={[q.w / 2, q.h, q.w / 2]} />
            <Piece m={q.kind === 'jar' ? solid('#c0302a') : shiny('#c9ccd2')} g={CYL} p={[q.x, q.h + 0.008, z]} s={[q.w / 2 + 0.003, 0.016, q.w / 2 + 0.003]} />
            {q.kind !== 'jar' && <Piece m={solid('#f4ecd8')} g={CYL} p={[q.x, q.h * 0.5, z]} s={[q.w / 2 + 0.002, q.h * 0.4, q.w / 2 + 0.002]} sh={false} />}
          </>}
    </group>)}
  </group>);
};

/** a patch of worn paint showing the brick under it, w wide (a cut-out card just off the wall) */
export const Peel: React.FC<WallItem & {w: number; seed?: number}> = ({p, rotY = 0, w, seed = 1}) => {
  const m = useMemo(() => toon('india-peel' + seed, {map: brickPeel(seed), transparent: true, alphaTest: 0.5}), [seed]);
  return <group position={p} rotation={[0, rotY, 0]}><mesh geometry={PLANE} material={m} position={[0, 0, 0.004]} scale={[w, w / 1.6, 1]} receiveShadow /></group>;
};

/** a framed painted portrait of an elderly official (elderPortrait, w:h about 0.78) with a marigold garland hung over
 *  its top corners, the loop below the frame */
export const Portrait: React.FC<WallItem & {w: number; h: number; frame?: string; garland?: boolean}> = ({p, rotY = 0, w, h, frame = '#5a3220', garland = true}) => {
  const beads = useMemo(() => range(29).map((k): V3 => { const t = k / 28;
    return [(t - 0.5) * w * 1.02, h / 2 - 0.02 - Math.pow(Math.sin(t * Math.PI), 0.5) * h * 1.05, 0.075]; }), [w, h]);
  const pic = useMemo(() => toon('india-elder', {map: elderPortrait()}), []), b = Math.min(w, h) * 0.09;
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny(frame)} p={[0, 0, 0.022]} s={[w, h, 0.044]} />
    <Piece m={pic} g={PLANE} p={[0, 0, 0.046]} s={[w - 2 * b, h - 2 * b, 1]} sh={false} />
    {garland && <group userData={fine}>{beads.map((q, k) => <Piece key={k} m={solid(k % 2 ? '#f29a1e' : '#f6c234')} g={SPH} p={q} s={[0.028, 0.028, 0.028]} sh={false} />)}</group>}
  </group>);
};

/** exposed timber joists under a plain ceiling (storerooms, sheds; a low camera sees the ceiling as one more bare
 *  wall): beams every `every` m across w running from the back wall towards +z for d, a bearer along the back wall */
export const CeilingBeams: React.FC<{x: number; back: number; w: number; d: number; h: number; every?: number; col?: string}> = ({x, back, w, d, h, every = 0.7, col = '#7a5432'}) => {
  const n = Math.max(2, Math.floor(w / every));
  return (<group>
    {range(n).map((k) => <Piece key={k} m={solid(k % 2 ? col : tone(col, -0.04))} p={[x - w / 2 + ((k + 0.5) * w) / n, h - 0.08, back + d / 2]} s={[0.09, 0.16, d]} sh={false} />)}
    <Piece m={solid(tone(col, -0.08))} p={[x, h - 0.22, back + 0.1]} s={[w, 0.12, 0.2]} sh={false} />
  </group>);
};

/** a pegboard of hand tools on the workshop wall: saw, hammer, mallet, three chisels, a coil of cane strand */
export const ToolBoard: React.FC<WallItem & {w?: number; h?: number}> = ({p, rotY = 0, w = 0.9, h = 0.6}) => {
  const iron = shiny('#8a8e96'), wood = solid('#a8743e'), dark = solid('#5a3420');
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={solid('#b8946a')} p={[0, 0, 0.012]} s={[w, h, 0.024]} />
    <group userData={fine}>
      <Piece m={iron} p={[-w * 0.28, 0.02, 0.032]} s={[0.12, 0.34, 0.006]} r={[0, 0, 0.12]} />
      <Piece m={wood} p={[-w * 0.26, 0.22, 0.04]} s={[0.1, 0.09, 0.02]} r={[0, 0, 0.12]} />
      <Piece m={wood} p={[-w * 0.03, 0.0, 0.036]} s={[0.026, 0.3, 0.02]} />
      <Piece m={iron} p={[-w * 0.03, 0.15, 0.04]} s={[0.13, 0.04, 0.03]} />
      <Piece m={dark} p={[w * 0.12, 0.08, 0.04]} s={[0.1, 0.07, 0.06]} />
      <Piece m={wood} p={[w * 0.12, -0.08, 0.036]} s={[0.022, 0.24, 0.02]} />
      {[0, 1, 2].map((k) => <group key={k}>
        <Piece m={wood} p={[w * (0.26 + k * 0.06), 0.1, 0.036]} s={[0.024, 0.1, 0.02]} />
        <Piece m={iron} p={[w * (0.26 + k * 0.06), -0.03, 0.034]} s={[0.014 + k * 0.004, 0.16, 0.008]} />
      </group>)}
      <Piece m={solid('#d6ae62')} g={RING} p={[w * 0.36, -h * 0.3, 0.045]} s={[0.08, 0.08, 0.08]} />
    </group>
  </group>);
};
