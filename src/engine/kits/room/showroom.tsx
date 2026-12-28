// Showroom kit (2026-12-11, 18_chandigarh v2 review: "show his small Paris furniture shop ... polished design chairs on
// show"): chairs a dealer polishes and prices, and the low plinth with a price card they stand on. Original shapes,
// no real designer's chair copied: a moulded shell seat on steel legs, a white pedestal chair, a leather club chair.
//   DesignChair  kind 'shell' | 'tulip' | 'club', col = shell / leather colour (seat height 0.45 m, faces +z at rotY 0)
//   ShowPlinth   a low white plinth (h, default 0.12) with a price card on a brass stand at its front right corner
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Piece, shiny, toon} from './room';

type V3 = [number, number, number];
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 24);
const SPH = new THREE.SphereGeometry(1, 22, 14);
const PLANE = new THREE.PlaneGeometry(1, 1);
const STEEL = '#c9ccd4';

export type DesignKind = 'shell' | 'tulip' | 'club';
const UP = new THREE.Vector3(0, 1, 0);
/** a round rod from a to b (position, scale, rotation for a unit CYL) */
function rod(a: V3, b: V3, r: number): {p: V3; s: V3; r: V3} {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), len = d.length();
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
  return {p: A.addScaledVector(d, 0.5).toArray() as V3, s: [r, len, r], r: [e.x, e.y, e.z]};
}
/** a polished design chair standing on p (its seat front towards +z at rotY 0). The shell chair's four steel legs meet
 *  under the seat on a round steel mount and splay out to the floor (2026-12-11 stills review: tilted the other way,
 *  their tops stood out at the seat's rim and their feet in, and they read as poles around a pedestal). Legs are thin:
 *  no shadow (kit-docs 10). */
export const DesignChair: React.FC<{p: V3; kind: DesignKind; col: string; rotY?: number}> = ({p, kind, col, rotY = 0}) => {
  const m = shiny(col), steel = shiny(STEEL);
  return (<group position={p} rotation={[0, rotY, 0]}>
    {kind === 'shell' && <>
      <Piece m={m} g={SPH} p={[0, 0.45, 0.02]} s={[0.24, 0.045, 0.22]} />
      <Piece m={m} g={SPH} p={[0, 0.66, -0.17]} s={[0.23, 0.2, 0.045]} r={[-0.25, 0, 0]} />
      <Piece m={steel} g={CYL} p={[0, 0.405, 0.02]} s={[0.1, 0.03, 0.1]} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => { const L = rod([sx * 0.07, 0.4, 0.02 + sz * 0.06], [sx * 0.2, 0, 0.02 + sz * 0.18], 0.013);
        return <Piece key={i} m={steel} g={CYL} p={L.p} s={L.s} r={L.r} sh={false} />; })}
    </>}
    {kind === 'tulip' && <>
      <Piece m={m} g={CYL} p={[0, 0.015, 0]} s={[0.24, 0.03, 0.24]} />
      <Piece m={m} g={CYL} p={[0, 0.22, 0]} s={[0.035, 0.4, 0.035]} />
      <Piece m={m} g={SPH} p={[0, 0.44, 0]} s={[0.25, 0.06, 0.24]} />
      <Piece m={m} g={SPH} p={[0, 0.66, -0.16]} s={[0.24, 0.22, 0.06]} r={[-0.2, 0, 0]} />
      <Piece m={shiny('#c8302a')} g={CYL} p={[0, 0.5, 0.02]} s={[0.19, 0.03, 0.18]} />
    </>}
    {kind === 'club' && <>
      <Piece m={m} p={[0, 0.22, 0]} s={[0.78, 0.3, 0.7]} />
      <Piece m={m} p={[0, 0.42, 0.04]} s={[0.54, 0.1, 0.56]} />
      <Piece m={m} p={[0, 0.66, -0.29]} s={[0.78, 0.56, 0.14]} />
      {[-1, 1].map((sx) => <Piece key={sx} m={m} p={[sx * 0.33, 0.5, 0.02]} s={[0.13, 0.26, 0.68]} />)}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => <Piece key={i} m={shiny('#2a1d18')} g={CYL} p={[sx * 0.33, 0.035, sz * 0.29]} s={[0.025, 0.07, 0.025]} />)}
    </>}
  </group>);
};

/** a low white plinth (top at h) with a price card on a small brass stand at its front right corner */
export const ShowPlinth: React.FC<{p: V3; w: number; d: number; h?: number; rotY?: number; price: THREE.Texture}> = ({p, w, d, h = 0.12, rotY = 0, price}) => {
  const card = useMemo(() => toon('price' + price.uuid, {map: price}), [price]);
  return (<group position={p} rotation={[0, rotY, 0]}>
    <Piece m={shiny('#f2efe6')} p={[0, h / 2, 0]} s={[w, h, d]} />
    <Piece m={shiny('#c9a24a')} g={CYL} p={[w / 2 - 0.12, h + 0.08, d / 2 - 0.08]} s={[0.008, 0.16, 0.008]} />
    <Piece m={card} g={PLANE} p={[w / 2 - 0.12, h + 0.19, d / 2 - 0.07]} s={[0.17, 0.1, 1]} r={[-0.3, 0, 0]} sh={false} />
  </group>);
};
