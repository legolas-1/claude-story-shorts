// Room kit shop goods (2026-12-09): one package per brand (labels.ts) - cans and coffee tins with wrap-round labels,
// jars with coloured lids, soda / ketchup / milk bottles, cereal, soap, cracker, tea boxes and flour sacks with a printed
// front - and ShelfStock, which fills shop shelves the way a real grocer does: one kind of goods per shelf (big things at
// the bottom, cans, jars and bottles in the middle, boxes on top), each product in a block of 2-5 facings, no product
// next to itself, a price tag on the shelf edge under every block. Front faces +z; p = floor point under the package.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Piece, solid, shiny, toon} from './room';
import {BRANDS, brand, label, priceTag, sideOf, type Brand, type GoodsKind} from './labels';
import {rng, tone} from './paint';

type V3 = [number, number, number];
const CYL = new THREE.CylinderGeometry(1, 1, 1, 24);
const WRAPG = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true, Math.PI);   // label band: canvas centre (u = 0.5) faces +z
const SHOULDER = new THREE.CylinderGeometry(0.42, 1, 1, 20);
const PLANE = new THREE.PlaneGeometry(1, 1);
const fine = {inkFine: true};

/** package size: [width along the shelf, height, depth] in metres */
export const GOODS_SIZE: Record<GoodsKind, V3> = {
  can: [0.1, 0.12, 0.1], tin: [0.14, 0.17, 0.14], jar: [0.096, 0.15, 0.096], soda: [0.064, 0.25, 0.064], tall: [0.076, 0.26, 0.076],
  milk: [0.09, 0.24, 0.09], cereal: [0.17, 0.27, 0.07], soap: [0.2, 0.14, 0.07], crackers: [0.14, 0.2, 0.08], tea: [0.12, 0.09, 0.08], sack: [0.17, 0.24, 0.1],
};
const labelMat = (b: Brand) => toon('label' + b.id, {map: label(b)});
/** a box: printed front, brand colour on the other faces */
const boxMats = (b: Brand) => { const s = solid(sideOf(b)); return [s, s, s, s, labelMat(b), s]; };

/** one package of brand `id` standing on p */
export const Goods: React.FC<{id: string; p: V3; rotY?: number}> = ({id, p, rotY = 0}) => {
  const b = brand(id), [w, h, d] = GOODS_SIZE[b.kind], r = w / 2;
  const box = useMemo(() => boxMats(b), [b]);
  const body = (() => {
    switch (b.kind) {
      case 'can': case 'tin': return (<>
        <Piece m={shiny('#c9ccd2')} g={CYL} p={[0, h / 2, 0]} s={[r, h, r]} />
        <Piece m={labelMat(b)} g={WRAPG} p={[0, h / 2, 0]} s={[r * 1.012, h * 0.76, r * 1.012]} sh={false} />
        <Piece m={shiny(b.lid ?? '#c9ccd2')} g={CYL} p={[0, h + 0.004, 0]} s={[r * 0.93, 0.008, r * 0.93]} sh={false} />
      </>);
      case 'jar': return (<>
        <Piece m={shiny(b.fill ?? tone(b.bg, -0.15))} g={CYL} p={[0, (h - 0.03) / 2, 0]} s={[r, h - 0.03, r]} />
        <Piece m={labelMat(b)} g={WRAPG} p={[0, (h - 0.03) * 0.48, 0]} s={[r * 1.012, (h - 0.03) * 0.62, r * 1.012]} sh={false} />
        <Piece m={shiny(b.lid ?? '#c9a24a')} g={CYL} p={[0, h - 0.016, 0]} s={[r * 0.9, 0.032, r * 0.9]} />
      </>);
      case 'soda': case 'tall': case 'milk': {
        const bh = h * (b.kind === 'milk' ? 0.66 : 0.58), sh = h * 0.14, nh = h - bh - sh - 0.012, nr = r * (b.kind === 'milk' ? 0.62 : 0.4);
        const glass = b.fill ?? tone(b.bg, -0.2);
        return (<>
          <Piece m={shiny(glass)} g={CYL} p={[0, bh / 2, 0]} s={[r, bh, r]} />
          <Piece m={labelMat(b)} g={WRAPG} p={[0, bh * 0.52, 0]} s={[r * 1.015, bh * 0.66, r * 1.015]} sh={false} />
          <Piece m={shiny(glass)} g={SHOULDER} p={[0, bh + sh / 2, 0]} s={[r, sh, r]} />
          <Piece m={shiny(glass)} g={CYL} p={[0, bh + sh + nh / 2, 0]} s={[nr, nh, nr]} />
          <Piece m={shiny(b.lid ?? '#c9ccd2')} g={CYL} p={[0, h - 0.006, 0]} s={[nr * 1.15, 0.014, nr * 1.15]} sh={false} />
        </>);
      }
      case 'sack': return (<>
        <Piece m={box} p={[0, h * 0.45, 0]} s={[w, h * 0.9, d]} />
        <Piece m={solid(sideOf(b))} p={[0, h * 0.95, 0]} s={[w * 0.9, h * 0.1, d * 0.55]} />
      </>);
      default: return <Piece m={box} p={[0, h / 2, 0]} s={[w, h, d]} />;
    }
  })();
  return <group position={p} rotation={[0, rotY, 0]} userData={fine}>{body}</group>;
};

// ---------------------------------------------------------------- shelf filling
/** the shop's goods by shelf: one group per shelf (bottom to top) */
const AISLES: Record<string, string[]> = {
  floor: ['belle', 'suds', 'drip', 'mutt'],
  cans: ['redhen', 'harvest', 'prairie', 'oldbarn', 'mutt'],
  jars: ['pips', 'bee', 'dill', 'ruby', 'maple'],
  drinks: ['glacier', 'cherry', 'moo', 'ruby'],
  boxes: ['sunny', 'crackle', 'moon', 'snappy', 'tophat'],
};
/** which group goes on which shelf: the bottom is always the heavy goods, the top the boxes */
const ROW_PLANS = [['floor', 'cans', 'jars', 'boxes'], ['floor', 'drinks', 'cans', 'boxes'], ['floor', 'jars', 'drinks', 'boxes'], ['floor', 'cans', 'drinks', 'boxes']];
export type Facing = {id: string; x: number; n: number; w: number};
/** the blocks of facings on one shelf `len` metres long: products in a seeded order, 2-5 facings each, none twice in a row */
export function planShelf(ids: string[], len: number, seed: number): Facing[] {
  const r = rng(seed * 7919 + ids.length), order = [...ids].sort(() => r() - 0.5), out: Facing[] = [];
  let x = -len / 2 + 0.04, i = 0, guard = 0;
  while (guard++ < 200) {
    const id = order[i % order.length], [w] = GOODS_SIZE[brand(id).kind], gap = 0.012;
    const want = (w < 0.09 ? 4 : w < 0.13 ? 3 : 2) + Math.floor(r() * 2), room = Math.floor((len / 2 - 0.03 - x + gap) / (w + gap));
    const n = Math.min(want, room);
    if (n < 1) break;
    out.push({id, x: x + (n * (w + gap) - gap) / 2, n, w});
    x += n * (w + gap) - gap + 0.035; i++;
  }
  return out;
}
/** everything on a StockShelf: rows of goods standing on the boards and a price tag on each board edge.
 *  base = top of the plinth, gap = board spacing, d = shelf depth (front edge at z = d) */
export const ShelfStock: React.FC<{w: number; rows: number; base: number; gap: number; d: number; seed: number}> = ({w, rows, base, gap, d, seed}) => {
  const plan = useMemo(() => {
    const groups = ROW_PLANS[seed % ROW_PLANS.length];
    return Array.from({length: rows}, (_, row) => {
      const g = groups[Math.min(row, groups.length - 1)], ids = AISLES[g].filter((id) => GOODS_SIZE[brand(id).kind][1] < gap - 0.06);
      return planShelf(ids.length ? ids : AISLES.cans, w - 0.1, seed * 31 + row);
    });
  }, [w, rows, gap, seed]);
  return (<group>
    {plan.map((row, ri) => { const y = base + ri * gap + 0.015;
      return row.map((f) => { const b = brand(f.id), z = d - 0.06 - GOODS_SIZE[b.kind][2] / 2;
        return <group key={`${ri}-${f.x.toFixed(3)}`}>
          {Array.from({length: f.n}, (_, k) => <Goods key={k} id={f.id} p={[f.x - (f.n - 1) * (f.w + 0.012) / 2 + k * (f.w + 0.012), y, z]} />)}
          <Piece m={toon('price' + b.price, {map: priceTag(b.price)})} g={PLANE} p={[f.x, y - 0.026, d + 0.0105]} s={[0.07, 0.042, 1]} sh={false} />
        </group>; }); })}
  </group>);
};
/** all brand ids (for stories that place goods by hand: a bag of groceries, a bottle on the counter) */
export const GOODS_IDS = BRANDS.map((b) => b.id);
