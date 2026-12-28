// India kit, outside (2026-12-10): a 1950s-built Indian government city and the airports and docks of the dealers'
// trade, in the room kit's manner (metres, toon materials, the engine's ink pass draws the outlines). Sized for the
// short-legged cast (a grown man is ~1.35 m to the top of his head): vehicles are about 3/4 of real size.
//   Pave         concrete slabs w x d (yard, quay, apron), top at p[1]
//   OfficeBlock  a plain raw-concrete government block: a deep sunshade grid (egg-crate brise-soleil) over dark windows,
//                a sign plate (texture) over a storeroom door; faces +z, p = ground point at the facade's centre
//   Airliner     the front half of a white airliner, nose towards +x, door on its +z side, panelled skin, a window row
//                up to the door, a made-up airline `name` + logo above the windows; AirStair  the boarding stair
//                down from that door (airStairY = the walkable height on it)
//   Terminal     a low terminal building with a glass band and a name plate; Board  a sign board on two posts
//   Lorry        an Indian goods lorry (cab towards +x, wooden painted body), `children` ride in its bed (bed floor at
//                LORRY.BED); Handcart  a flat two-wheeled cart (top at CART_TOP)
//   ShipHull     the side of a cargo ship moored along a quay (hull face at p[2], running along x; `gap` of water at
//                `waterY` in front): welded plates with rivets, a row of portholes, and where the shot needs them the
//                painted name and port, the load-line mark and draft marks (x along the hull, from p)
//                QuayEdge  the quay's edge: coping, safety line, bollards, wall down to the water; CraneHook  a crane rope
//                and hook from above down to p; Crate  a nailed wooden crate with a stencil (texture) on its front
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Piece, toon, solid, shiny, tiled} from '../room/room';
import {slabs, rawConcrete, hullPlates, shipName, loadLine, draftMarks, skinPanels, airlineName} from './paint';
import {PLANE_R, LAND, airStairY, LORRY, CART_TOP} from './sizes';
export {PLANE_R, LAND, airStairY, LORRY, CART_TOP};

type V3 = [number, number, number];
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 24);
const SPH = new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2);   // upper half sphere
const PLANE = new THREE.PlaneGeometry(1, 1);
const GX: V3 = [0, 0, Math.PI / 2];   // a cylinder lying along x
const GZ: V3 = [Math.PI / 2, 0, 0];   // a cylinder lying along z
const GLASS = '#2e4a66', WHITE = '#f2efe6', INKY = '#2a2a30';

/** w x d metres of concrete slabs centred at p (top at p[1]) */
export const Pave: React.FC<{p: V3; w: number; d: number; tone?: string}> = ({p, w, d, tone = '#b8b2a6'}) => {
  const m = useMemo(() => toon(`india-pave${tone}${w}${d}`, {map: tiled(slabs(tone), w / 2, d / 2)}), [tone, w, d]);
  return <Piece m={m} p={[p[0], p[1] - 0.05, p[2]]} s={[w, 0.1, d]} sh={false} />;
};

// ---------------------------------------------------------------- the government block
/** facade of a plain government office block (see the file head); w wide, h tall; sign = plate texture over the door */
export const OfficeBlock: React.FC<{p: V3; w: number; h?: number; sign?: THREE.Texture; door?: number; glass?: string}> = ({p, w, h = 4.6, sign, door = 0, glass = GLASS}) => {
  // glass: a grey-dark pane keeps the facade one colour field (the blue panes in the warm fin grid made BUSY's worst
  // pictures in 18 v7, kit-docs 20)
  const m = useMemo(() => ({
    wall: toon(`india-raw${w}${h}`, {map: tiled(rawConcrete(), w, h)}), fin: solid('#cfc8ba'), glass: solid(glass),
    door: solid('#5a6a5a'), sign: sign ? toon('india-sign' + sign.uuid, {map: sign}) : null,
  }), [w, h, sign, glass]);
  // ground floor (to GF) is plain wall with the door and the sign plate; the upper floors are glass behind the sunshade grid
  const GF = 2.2, top = h - 0.2, nx = Math.max(2, Math.round(w / 1.3)), cell = w / nx, rows = [GF, (GF + top) / 2, top];
  return (<group position={p}>
    <Piece m={m.wall} p={[0, h / 2, -0.6]} s={[w, h, 0.4]} />
    <Piece m={m.glass} p={[0, (GF + top) / 2, -0.39]} s={[w - 0.2, top - GF, 0.02]} sh={false} />
    {/* the sunshade grid casts no shadow: its grid of sun shadows on the dark glass shimmered on wide camera moves
        (18_chandigarh v2 truck pull back: flicker excess +15 %, +8 % without them); the ink still draws every fin */}
    {rows.map((y) => <Piece key={'h' + y} m={m.fin} p={[0, y, -0.15]} s={[w, 0.12, 0.5]} sh={false} />)}
    {Array.from({length: nx + 1}, (_, i) => <Piece key={'v' + i} m={m.fin} p={[-w / 2 + i * cell, (GF + top) / 2, -0.15]} s={[0.1, top - GF, 0.5]} sh={false} />)}
    <Piece m={m.door} p={[door, 0.85, -0.39]} s={[1.0, 1.7, 0.04]} />
    {m.sign && <Piece m={m.sign} g={PLANE} p={[door, 1.93, -0.385]} s={[2.0, 0.34, 1]} sh={false} />}
  </group>);
};

// ---------------------------------------------------------------- airport
/** the front half of a white airliner: fuselage axis along x at height y0 (p = ground point under the door), nose
 *  `nose` m towards +x from the door, tail cut off out of shot towards -x; door sill at doorY on the +z side.
 *  Skin in 1.5 m panels with seams and rivet rows, a window every 0.52 m from beside the door, and `name` (a made-up
 *  airline, never a real one) painted above the windows ahead of the door with its round logo */
const WIN_PITCH = 0.52, NAME_W = 3.2, NAME_H = 0.4, NAME_UP = 0.75;   // name centre 0.75 m above the axis
export const Airliner: React.FC<{p: V3; y0?: number; nose?: number; back?: number; doorY?: number; livery?: string; name?: string}> = ({p, y0 = 2.75, nose = 5.5, back = 12, doorY = 2.0, livery = '#2f5a9a', name}) => {
  const R = PLANE_R, L = nose + back, cx = (nose - back) / 2;
  const m = useMemo(() => ({white: toon(`india-skin${L}`, {map: tiled(skinPanels(WHITE), 8, L / 1.5)}, 0.6), nose: shiny(WHITE), band: solid(livery), red: solid('#c8302a'), glass: solid('#1e2a3a'), dark: solid('#20242a'), tyre: solid('#1a1a1e'), grey: shiny('#a8adb6'),
    name: name ? toon('india-airline' + name + livery, {map: airlineName(name, livery), transparent: true, alphaTest: 0.5}) : null}), [livery, L, name]);
  const win = (dx: number) => <Piece key={dx} m={m.glass} g={BOX} p={[dx, y0 + 0.35, R - 0.02]} s={[0.22, 0.3, 0.06]} sh={false} />;
  const wins = [...Array.from({length: Math.floor((nose - 2.1) / WIN_PITCH) + 1}, (_, i) => 0.75 + i * WIN_PITCH),
    ...Array.from({length: Math.floor((back - 2.0) / WIN_PITCH) + 1}, (_, i) => -0.75 - i * WIN_PITCH)];
  // the name is a flat cut-out tangent to the curved skin at its centre, 16 mm out (its top and bottom edges sit 5 mm
  // proud of the skin: the 0.4 m chord bows 10 mm), tilted back with the curve
  const th = Math.asin(NAME_UP / R), rn = R + 0.016;
  return (<group position={[p[0], 0, p[2] - R - 0.05]}>
    <Piece m={m.white} g={CYL} p={[cx, y0, 0]} s={[R, L, R]} r={GX} />
    <Piece m={m.nose} g={SPH} p={[nose, y0, 0]} s={[R, R * 1.7, R]} r={[0, 0, -Math.PI / 2]} />
    {m.name && <mesh geometry={PLANE} material={m.name} position={[0.7 + NAME_W / 2, y0 + rn * Math.sin(th), rn * Math.cos(th)]} rotation={[-th, 0, 0]} scale={[NAME_W, NAME_H, 1]} receiveShadow />}
    {/* livery stripe and cockpit windows */}
    <Piece m={m.band} g={BOX} p={[cx - 0.4, y0 - 0.25, R - 0.06]} s={[L - 0.8, 0.22, 0.14]} sh={false} />
    {/* a thin red pinstripe under the livery band (2026-12-11: the white side by the door read as a bare wall) */}
    <Piece m={m.red} g={BOX} p={[cx - 0.4, y0 - 0.43, R - 0.09]} s={[L - 0.8, 0.05, 0.14]} sh={false} />
    {[0.65, 1.2].map((dx) => { const rr = R * Math.sqrt(Math.max(0, 1 - (dx / (R * 1.7)) ** 2)), z = Math.sqrt(Math.max(0, rr * rr - 0.49));
      return <Piece key={dx} m={m.glass} g={BOX} p={[nose + dx, y0 + 0.7, z - 0.03]} s={[0.45, 0.3, 0.14]} r={[0, 0.35 + dx * 0.25, 0]} sh={false} />; })}
    {/* the window row runs right up to the door, as on a real airliner (the side by the door was bare) */}
    {wins.map(win)}
    {/* the open door: frame and a dark doorway at the sill height */}
    <Piece m={m.grey} g={BOX} p={[0, doorY + 0.78, R - 0.12]} s={[1.0, 1.66, 0.3]} />
    <Piece m={m.dark} g={BOX} p={[0, doorY + 0.75, R + 0.035]} s={[0.82, 1.5, 0.02]} sh={false} />
    {/* nose and main landing gear */}
    {([[nose - 1.0, 0.36], [-6.0, 0.48]] as [number, number][]).map(([x, rr]) => <group key={x}>
      <Piece m={m.grey} g={CYL} p={[x, (y0 - R + rr) / 2 + 0.2, 0]} s={[0.09, y0 - R - rr + 0.6, 0.09]} />
      {[-0.35, 0.35].map((dz) => <Piece key={dz} m={m.tyre} g={CYL} p={[x, rr, dz]} s={[rr, 0.28, rr]} r={GZ} />)}
    </group>)}
  </group>);
};

/** the boarding stair: landing at height h against the door, steps down towards +z, handrails, wheeled base */
export const AirStair: React.FC<{p: V3; h?: number; run?: number; w?: number}> = ({p, h = 2.0, run = 2.6, w = 1.1}) => {
  const m = useMemo(() => ({step: shiny('#c8ccd2'), rail: shiny('#e8e8ea'), base: solid('#d8a43a'), tyre: solid('#1a1a1e')}), []);
  const n = Math.max(4, Math.round(h / 0.2)), rise = h / n, tread = run / n, ang = Math.atan2(h, run), len = Math.hypot(h, run);
  return (<group position={p}>
    <Piece m={m.step} g={BOX} p={[0, h - 0.04, LAND / 2]} s={[w, 0.08, LAND]} />
    {Array.from({length: n - 1}, (_, i) => <Piece key={i} m={m.step} g={BOX} p={[0, h - rise * (i + 1) - 0.03, LAND + tread * (i + 0.5)]} s={[w, 0.06, tread + 0.02]} />)}
    {[-1, 1].map((sd) => <group key={sd}>
      {/* stringer under the steps and a handrail 0.75 m above them. The 4 cm rails and posts cast no shadow: their thin
          shadow lines across the steps shimmered as the camera moved (flicker gate, 18_chandigarh v2 frames 15 and 1460) */}
      {/* posts are 3 cm, the rails 4 cm: same-width posts shared the rails' side planes and z-fought where they meet */}
      <Piece m={m.rail} g={BOX} p={[sd * w / 2, h / 2 - 0.12, LAND + run / 2]} s={[0.06, 0.16, len]} r={[ang, 0, 0]} />
      <Piece m={m.rail} g={BOX} p={[sd * w / 2, h / 2 + 0.66, LAND + run / 2]} s={[0.04, 0.04, len]} r={[ang, 0, 0]} sh={false} />
      <Piece m={m.rail} g={BOX} p={[sd * w / 2, h + 0.38, LAND / 2]} s={[0.04, 0.04, LAND]} sh={false} />
      {[0.05, LAND + run * 0.5, LAND + run - 0.15].map((z, i) => { const y = airStairY(p[2] + z, p[2], h, run);
        return <Piece key={i} m={m.rail} g={BOX} p={[sd * w / 2, y + 0.38, z]} s={[0.03, 0.76, 0.03]} sh={false} />; })}
    </group>)}
    {/* the wheeled base under the landing */}
    <Piece m={m.base} g={BOX} p={[0, 0.45, LAND + 0.4]} s={[w + 0.3, 0.3, 1.4]} />
    <Piece m={m.base} g={BOX} p={[0, (h + 0.5) / 2, LAND * 0.5]} s={[0.5, h - 0.5, 0.3]} />
    {[[-1, 0.0], [1, 0.0], [-1, 1.0], [1, 1.0]].map(([sd, z], i) => <Piece key={i} m={m.tyre} g={CYL} p={[sd * (w / 2 + 0.1), 0.18, LAND + z]} s={[0.18, 0.12, 0.18]} r={GX} />)}
  </group>);
};

/** a low terminal building far behind the apron: facade w wide facing +z, a glass band, a name plate (texture) */
export const Terminal: React.FC<{p: V3; w: number; h?: number; sign?: THREE.Texture}> = ({p, w, h = 5, sign}) => {
  const m = useMemo(() => ({wall: toon(`india-term${w}${h}`, {map: tiled(rawConcrete('#d8d2c4'), w / 2, h / 2)}), glass: solid('#3a5a78'), roof: solid('#8a8478'),
    sign: sign ? toon('india-tsign' + sign.uuid, {map: sign}) : null}), [w, h, sign]);
  return (<group position={p}>
    <Piece m={m.wall} p={[0, h / 2, -1]} s={[w, h, 2]} />
    <Piece m={m.glass} p={[0, h * 0.42, 0.01]} s={[w - 1, h * 0.4, 0.04]} sh={false} />
    {/* mullions cast no shadow on the glass band (same shimmer as the office block's sunshade grid) */}
    {Array.from({length: Math.round(w / 2.5)}, (_, i) => <Piece key={i} m={m.roof} p={[-w / 2 + 1.25 + i * 2.5, h * 0.42, 0.06]} s={[0.12, h * 0.4, 0.08]} sh={false} />)}
    <Piece m={m.roof} p={[0, h + 0.15, -0.6]} s={[w + 0.6, 0.3, 3]} />
    {m.sign && <Piece m={m.sign} g={PLANE} p={[0, h * 0.82, 0.03]} s={[Math.min(w * 0.6, 7), 0.9, 1]} sh={false} />}
  </group>);
};

/** a sign board on two posts (an opaque inked board; the texture fills it): w x h board, its bottom edge at y */
export const Board: React.FC<{p: V3; rotY?: number; w: number; h: number; y?: number; tex: THREE.Texture; post?: string}> = ({p, rotY = 0, w, h, y = 1.0, tex, post = '#3a3e46'}) => {
  const m = useMemo(() => ({face: toon('india-board' + tex.uuid, {map: tex}), post: solid(post), back: solid('#4a4e56')}), [tex, post]);
  return (<group position={p} rotation={[0, rotY, 0]}>
    {[-1, 1].map((sd) => <Piece key={sd} m={m.post} g={BOX} p={[sd * (w / 2 - 0.08), (y + h) / 2, -0.05]} s={[0.07, y + h, 0.07]} />)}
    <Piece m={m.back} g={BOX} p={[0, y + h / 2, -0.03]} s={[w + 0.06, h + 0.06, 0.05]} />
    <Piece m={m.face} g={PLANE} p={[0, y + h / 2, 0.0]} s={[w, h, 1]} sh={false} />
  </group>);
};

// ---------------------------------------------------------------- vehicles and carts (LORRY, CART_TOP in sizes.ts)
/** an Indian goods lorry: cab towards +x, wooden body with painted boards, `children` placed in the bed (local frame:
 *  bed floor at y = LORRY.BED, centre x = LORRY.BX) */
export const Lorry: React.FC<{p: V3; rotY?: number; col?: string; children?: React.ReactNode}> = ({p, rotY = 0, col = '#d8702a', children}) => {
  const m = useMemo(() => ({cab: shiny(col), trim: solid('#2f6a9a'), wood: solid('#a8743e'), red: solid('#c8302a'), glass: solid('#2a3a4a'), tyre: solid('#1a1a1e'), hub: shiny('#c9ccd4'), chassis: solid('#2a2a30')}), [col]);
  const {BED, BX, BHX, BHZ, SIDE} = LORRY;
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m.chassis} g={BOX} p={[0.2, 0.5, 0]} s={[4.3, 0.2, 1.2]} />
    {/* bed floor and the painted wooden sides */}
    <Piece m={m.wood} g={BOX} p={[BX, BED - 0.04, 0]} s={[BHX * 2 + 0.1, 0.08, BHZ * 2 + 0.1]} />
    {[-1, 1].map((sd) => <group key={sd}>
      <Piece m={m.wood} g={BOX} p={[BX, BED + SIDE / 2, sd * (BHZ + 0.03)]} s={[BHX * 2 + 0.1, SIDE, 0.05]} />
      <Piece m={m.red} g={BOX} p={[BX, BED + SIDE - 0.06, sd * (BHZ + 0.06)]} s={[BHX * 2 + 0.1, 0.07, 0.02]} sh={false} />
      <Piece m={m.trim} g={BOX} p={[BX, BED + 0.1, sd * (BHZ + 0.06)]} s={[BHX * 2 + 0.1, 0.07, 0.02]} sh={false} />
    </group>)}
    <Piece m={m.wood} g={BOX} p={[BX - BHX - 0.03, BED + SIDE / 2, 0]} s={[0.05, SIDE, BHZ * 2 + 0.1]} />
    <Piece m={m.wood} g={BOX} p={[BX + BHX + 0.05, BED + SIDE + 0.15, 0]} s={[0.06, SIDE * 2 + 0.3, BHZ * 2 + 0.1]} />
    {/* cab */}
    <Piece m={m.cab} g={BOX} p={[1.5, 1.15, 0]} s={[1.2, 1.3, 1.7]} />
    <Piece m={m.cab} g={BOX} p={[2.0, 0.75, 0]} s={[0.5, 0.5, 1.7]} />
    <Piece m={m.glass} g={BOX} p={[2.11, 1.4, 0]} s={[0.04, 0.5, 1.4]} sh={false} />
    {[-1, 1].map((sd) => <Piece key={sd} m={m.glass} g={BOX} p={[1.55, 1.42, sd * 0.86]} s={[0.6, 0.42, 0.03]} sh={false} />)}
    <Piece m={m.trim} g={BOX} p={[1.5, 1.85, 0]} s={[1.3, 0.1, 1.76]} />
    {/* wheels */}
    {[1.5, -1.3].map((x) => [-1, 1].map((sd) => <group key={`${x}${sd}`}>
      <Piece m={m.tyre} g={CYL} p={[x, 0.38, sd * 0.78]} s={[0.38, 0.26, 0.38]} r={GZ} />
      <Piece m={m.hub} g={CYL} p={[x, 0.38, sd * 0.92]} s={[0.16, 0.02, 0.16]} r={GZ} />
    </group>))}
    <group position={[BX, BED, 0]}>{children}</group>
  </group>);
};

/** a flat two-wheeled hand cart (thela): deck 1.3 x 0.8 at CART_TOP, handles towards -x; `children` sit on the deck */
export const Handcart: React.FC<{p: V3; rotY?: number; children?: React.ReactNode}> = ({p, rotY = 0, children}) => {
  const m = useMemo(() => ({wood: solid('#9a6a3a'), dark: solid('#5a3a22'), tyre: solid('#1a1a1e'), iron: shiny('#5a5e66')}), []);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m.wood} g={BOX} p={[0, CART_TOP - 0.03, 0]} s={[1.3, 0.06, 0.8]} />
    {[-1, 1].map((sd) => <group key={sd}>
      <Piece m={m.dark} g={BOX} p={[-0.3, CART_TOP - 0.09, sd * 0.36]} s={[1.9, 0.06, 0.06]} />
      <Piece m={m.tyre} g={CYL} p={[0.1, 0.3, sd * 0.47]} s={[0.3, 0.06, 0.3]} r={GZ} />
      <Piece m={m.iron} g={CYL} p={[0.1, 0.3, sd * 0.5]} s={[0.08, 0.02, 0.08]} r={GZ} />
    </group>)}
    <Piece m={m.iron} g={CYL} p={[0.1, 0.3, 0]} s={[0.025, 0.96, 0.025]} r={GZ} />
    {[0.45, -0.45].map((x) => <Piece key={x} m={m.dark} g={BOX} p={[x, (CART_TOP - 0.06) / 2, 0]} s={[0.05, CART_TOP - 0.06, 0.05]} />)}
    <group position={[0, CART_TOP, 0]}>{children}</group>
  </group>);
};

// ---------------------------------------------------------------- the dock
/** a cargo ship's side moored along a quay: the hull face at p[2] (running along x, w long, h above the quay), water
 *  between the quay edge (p[2] + gap) and the hull */
type ShipName = {text: string; port: string; x: number; y: number; w: number};
type Decal = {x: number; y: number; w: number};
/** a ship's side along the quay. Dressing (2026-12-11, 18_chandigarh v2 stills review: half the frame was flat blue with
 *  two portholes): plate texture (hullPlates), portholes every 1.1 m, and the painted things a hull carries where the
 *  shot looks: `name` (centre x, centre y, width), `loadLine` (the Plimsoll mark mid-ship), `draft` (marks at the
 *  waterline). Decals are cut-out planes 6 mm proud of the plates (16 mm over the red band), never on a shared face. */
export const ShipHull: React.FC<{p: V3; w: number; h?: number; gap?: number; waterY?: number; name?: ShipName; loadLine?: Decal; draft?: Decal[]}> = ({p, w, h = 6, gap = 0.9, waterY = -0.6, name, loadLine: ll, draft = []}) => {
  const m = useMemo(() => {
    const decal = (key: string, map: THREE.Texture) => toon(key, {map, transparent: true, alphaTest: 0.5});
    return {hull: toon(`india-hull${w}${h}`, {map: tiled(hullPlates(), w / 4, h / 2)}), band: solid('#f2efe6'), red: solid('#a8302a'), water: solid('#2f5a7a'), port: solid('#1e2430'), rim: shiny('#c9ccd4'), deck: solid('#e8e2d2'),
      name: name ? decal('india-hullname' + name.text + name.port, shipName(name.text, name.port)) : null, ll: decal('india-loadline', loadLine()), draft: decal('india-draft', draftMarks())};
  }, [w, h, name?.text, name?.port]);   // eslint-disable-line react-hooks/exhaustive-deps
  const onRed = (y: number, hh: number) => y - hh / 2 < waterY + 0.4;   // a decal reaching down over the red band
  // gap = water between the hull face and the quay edge in front; waterY = the water's surface (a camera above a quay
  // only sees water a little below the edge: QuayEdge at the same waterY closes the quay wall down to it)
  return (<group position={p}>
    <Piece m={m.water} g={BOX} p={[0, waterY - 0.05, gap / 2]} s={[w, 0.1, gap + 0.2]} sh={false} />
    {/* the red waterline band stands 1 cm proud of the hull face: sharing that face, the two fought (jagged stripes) */}
    <Piece m={m.red} g={BOX} p={[0, waterY, -1.49]} s={[w, 0.8, 3]} />
    <Piece m={m.hull} g={BOX} p={[0, h / 2 - 0.4, -1.5]} s={[w, h, 3]} />
    <Piece m={m.band} g={BOX} p={[0, h - 1.1, 0.01]} s={[w, 0.25, 0.04]} sh={false} />
    {name && m.name && <mesh geometry={PLANE} material={m.name} position={[name.x, name.y, 0.006]} scale={[name.w, name.w / 4, 1]} receiveShadow />}
    {ll && <mesh geometry={PLANE} material={m.ll} position={[ll.x, ll.y, onRed(ll.y, ll.w / 1.4) ? 0.016 : 0.006]} scale={[ll.w, ll.w / 1.4, 1]} receiveShadow />}
    {draft.map((d, i) => <mesh key={i} geometry={PLANE} material={m.draft} position={[d.x, d.y, onRed(d.y, d.w * 4) ? 0.016 : 0.006]} scale={[d.w, d.w * 4, 1]} receiveShadow />)}
    {Array.from({length: Math.max(1, Math.floor(w / 1.1))}, (_, i) => { const x = -w / 2 + 0.55 + i * 1.1;
      return <group key={i}>
        <Piece m={m.rim} g={CYL} p={[x, h - 2.0, 0.02]} s={[0.24, 0.04, 0.24]} r={GZ} />
        <Piece m={m.port} g={CYL} p={[x, h - 2.0, 0.045]} s={[0.17, 0.02, 0.17]} r={GZ} />
      </group>; })}
    <Piece m={m.deck} g={BOX} p={[0, h - 0.35, -1.5]} s={[w, 0.1, 3.05]} />
  </group>);
};

/** a quay's edge running along x at p (the edge line; the quay is on its +z side, the water on its -z side): the stone
 *  coping, a yellow safety line, mooring bollards every `every` m, and the quay wall down to the water at waterY */
export const QuayEdge: React.FC<{p: V3; w: number; waterY?: number; every?: number}> = ({p, w, waterY = -0.6, every = 5}) => {
  const m = useMemo(() => ({stone: solid('#7e786c'), wall: solid('#5e594f'), line: solid('#e8b830'), post: shiny('#2a2a30')}), []);
  const n = Math.max(1, Math.floor(w / every));
  return (<group position={p}>
    <Piece m={m.wall} g={BOX} p={[0, (waterY - 0.3) / 2, -0.06]} s={[w, -(waterY - 0.3), 0.12]} sh={false} />
    <Piece m={m.stone} g={BOX} p={[0, 0.04, 0.2]} s={[w, 0.08, 0.4]} />
    <Piece m={m.line} g={BOX} p={[0, 0.006, 0.55]} s={[w, 0.012, 0.1]} sh={false} />
    {Array.from({length: n}, (_, i) => { const x = -w / 2 + every / 2 + i * every;
      return <group key={i}>
        <Piece m={m.post} g={CYL} p={[x, 0.08 + 0.15, 0.2]} s={[0.1, 0.3, 0.1]} />
        <Piece m={m.post} g={CYL} p={[x, 0.08 + 0.32, 0.2]} s={[0.14, 0.05, 0.14]} />
      </group>; })}
  </group>);
};

/** a crane rope from far above down to p (the hook's eye), the hook, and four sling ropes down to a load `drop` m below */
export const CraneHook: React.FC<{p: V3; drop?: number; hw?: number; hd?: number}> = ({p, drop = 0.55, hw = 0.4, hd = 0.35}) => {
  const m = useMemo(() => ({rope: solid('#3a3630'), hook: shiny('#d8a43a'), sling: solid('#c9a868')}), []);
  const up = 12;
  return (<group position={p}>
    <Piece m={m.rope} g={CYL} p={[0, up / 2 + 0.12, 0]} s={[0.025, up, 0.025]} />
    <Piece m={m.hook} g={BOX} p={[0, 0.06, 0]} s={[0.16, 0.14, 0.1]} />
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => { const dx = sx * hw, dz = sz * hd, len = Math.hypot(dx, drop, dz);
      const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-dx, drop, -dz).normalize()));
      return <Piece key={i} m={m.sling} g={CYL} p={[dx / 2, -drop / 2, dz / 2]} s={[0.012, len, 0.012]} r={[e.x, e.y, e.z]} />; })}
  </group>);
};

/** a nailed wooden crate w x h x d (p = the floor point under it, or under its bottom when it hangs) with a stencil
 *  texture on its +z face */
export const Crate: React.FC<{p: V3; rotY?: number; w?: number; h?: number; d?: number; tex?: THREE.Texture}> = ({p, rotY = 0, w = 0.8, h = 0.7, d = 0.7, tex}) => {
  const m = useMemo(() => ({wood: solid('#c09060'), slat: solid('#8a5e34'), face: tex ? toon('india-crate' + tex.uuid, {map: tex}) : null}), [tex]);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={m.wood} g={BOX} p={[0, h / 2, 0]} s={[w, h, d]} />
    {[-1, 1].map((sd) => <Piece key={sd} m={m.slat} g={BOX} p={[sd * (w / 2 - 0.04), h / 2, d / 2 + 0.012]} s={[0.07, h, 0.02]} />)}
    {[0.06, h - 0.06].map((y) => <Piece key={y} m={m.slat} g={BOX} p={[0, y, d / 2 + 0.012]} s={[w, 0.07, 0.02]} />)}
    {m.face && <Piece m={m.face} g={PLANE} p={[0, h / 2, d / 2 + 0.024]} s={[w - 0.16, h - 0.16, 1]} sh={false} />}
  </group>);
};

export {INKY};
